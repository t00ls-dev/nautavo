import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import {
  CookieJar,
  device,
  mockTurnstile,
  patchSyncState,
  syncState,
} from './account-browser';
import {
  count,
  env,
  resetAccounts,
  sent,
  startAccounts,
  stopAccounts,
} from './account-harness';
import { libraryEntry } from './app-helpers';
import { record } from './library-fixture';

// The optional account in Settings, on the real Worker with a local D1:
// signing in with a code by email, the sync it turns on, the export, the
// sign-out and the deletion, and what each refusal says.

test.beforeAll(startAccounts);
test.afterAll(stopAccounts);
test.beforeEach(resetAccounts);

const ADDRESS = 'ana@example.com';
const LONG_ADDRESS = 'maria.fernanda.albuquerque@example.com';

/** Opens Settings at the account's section. */
async function openAccount(page: Page) {
  await page.locator('#open-settings').click();
  await expect(page.locator('.account-section')).toBeVisible();
  await page.locator('.account-section').scrollIntoViewIfNeeded();
}

/** The code of the last email sent. */
const lastCode = () => /\b(\d{6})\b/.exec(sent.at(-1)!.text)![1];

/** Opens the sign-in sheet from the account's row: no field takes the
 * focus, so no keyboard comes up by itself. */
async function openSignIn(page: Page) {
  await page.locator('#account-open').click();
  await expect(page.locator('#account-sign-in-dialog')).toBeVisible();
  await expect(page.locator('#account-email')).not.toBeFocused();
}

/** Takes the deletion's sheet past its first step and types the word. */
async function confirmDeletion(page: Page, word = 'DELETE') {
  await page.locator('#account-delete').click();
  await expect(page.locator('#account-delete-intro')).toBeVisible();
  await expect(page.locator('#account-delete-confirm')).toBeHidden();
  await page.locator('#account-delete-next').click();
  await expect(page.locator('#account-delete-confirm')).toBeDisabled();
  await page.locator('#account-delete-word').fill(word);
}

/** Counts the account's requests by path, as the Worker gets them. */
function requests() {
  const paths: string[] = [];
  return {
    seen: (path: string) => paths.push(path),
    count: (end: string) => paths.filter((path) => path.endsWith(end)).length,
  };
}

/** Signs in through Settings with a code sent to `address`. */
async function signIn(page: Page, address = ADDRESS) {
  await openSignIn(page);
  await page.locator('#account-email').fill(address);
  await page.locator('#account-send').click();
  await expect(page.locator('#account-code-step')).toBeVisible();
  await page.locator('#account-otp').fill(lastCode());
  await page.locator('#account-sign-in').click();
  await expect(page.locator('#account-in')).toBeVisible();
}

test('sign in with a code, sync the routes here, then sign out keeping them', async ({
  browser,
}) => {
  const page = await device(browser, {
    rows: { routes: [record()] },
    language: 'pt',
  });
  const turnstile = await mockTurnstile(page);
  await page.reload();
  await openAccount(page);
  await expect(page.locator('#account-out')).toBeVisible();
  // Turnstile loads with the sheet, never with the page, and its widget
  // shows and checks at once.
  expect(await page.evaluate(() => 'turnstile' in window)).toBe(false);
  await openSignIn(page);
  await expect(
    page.locator('#account-out-check .turnstile-stub'),
  ).toBeVisible();
  await expect.poll(() => turnstile.asked).toBe(1);
  await page.locator('#account-email').fill(ADDRESS);
  await page.locator('#account-send').click();
  await expect(page.locator('#account-sheet-title')).toHaveText(
    'Digite o código',
  );
  await expect(page.locator('#account-code-email')).toHaveText(ADDRESS);
  await expect(page.locator('#account-otp')).toBeFocused();
  // The pass ready on opening sent the code; the widget gets a fresh one.
  await expect.poll(() => turnstile.asked).toBe(2);
  // The email speaks the page's language.
  expect(sent[0].subject).toMatch(/código/i);
  await page.locator('#account-otp').fill(lastCode());
  await page.locator('#account-sign-in').click();
  await expect(page.locator('#account-sign-in-dialog')).toBeHidden();
  await expect(page.locator('#account-in-email')).toHaveText(ADDRESS);
  await expect(page.locator('#account-initial')).toHaveText('A');
  await expect(page.locator('#account-synced')).toContainText(
    'Sincronizado às',
  );
  expect(await count('sync_entry')).toBe(1);
  expect(await syncState(page)).toMatchObject({
    active: true,
    email: ADDRESS,
  });

  await page.locator('#account-sign-out').click();
  await expect(page.locator('#account-status')).toHaveText(
    'Você saiu. As rotas continuam neste aparelho.',
  );
  await expect(page.locator('#account-open-title')).toHaveText('Entrar');
  await openSignIn(page);
  await expect(page.locator('#account-email')).toHaveValue(ADDRESS);
  await expect.poll(() => count('session')).toBe(0);
  const state = await syncState(page);
  expect(state?.active).toBe(false);
  expect(state?.signedInAt).toBeUndefined();
  expect(await libraryEntry(page, 'routes')).toHaveLength(1);
});

test('say why a code or a sign-in was refused', async ({ browser }) => {
  const page = await device(browser);
  await mockTurnstile(page, 'forged');
  await page.reload();
  await openAccount(page);
  await openSignIn(page);
  await page.locator('#account-email').fill('not an address');
  await page.locator('#account-send').click();
  await expect(page.locator('#account-sheet-error')).toHaveText(
    'Enter a valid email address.',
  );
  await page.locator('#account-email').fill(ADDRESS);
  await page.locator('#account-send').click();
  await expect(page.locator('#account-sheet-error')).toHaveText(
    'The check did not pass. Try again.',
  );
  expect(sent).toHaveLength(0);

  const passing = await device(browser);
  await mockTurnstile(passing);
  await passing.reload();
  await openAccount(passing);
  await openSignIn(passing);
  await passing.locator('#account-email').fill(ADDRESS);
  await passing.locator('#account-send').click();
  await passing.locator('#account-otp').fill('000000');
  await passing.locator('#account-sign-in').click();
  await expect(passing.locator('#account-sheet-error')).toHaveText(
    'Wrong code. Check it and try again.',
  );
  // Three codes an address in 15 minutes: the fourth waits.
  for (let i = 0; i < 2; i++) {
    await passing.locator('#account-resend').click();
    await expect(passing.locator('#account-sheet-status')).toHaveText(
      'We sent a new code.',
    );
    await expect(passing.locator('#account-sheet-error')).toBeHidden();
  }
  await passing.locator('#account-resend').click();
  await expect(passing.locator('#account-sheet-status')).toBeHidden();
  await expect(passing.locator('#account-sheet-error')).toHaveText(
    /^Too many attempts\. Try again in 1[45] min\.$/,
  );
});

test('export the account as a readable backup', async ({ browser }) => {
  const page = await device(browser, { rows: { routes: [record()] } });
  await mockTurnstile(page);
  await page.reload();
  await openAccount(page);
  await signIn(page);
  await expect(page.locator('#account-synced')).toContainText('Synced at');
  const download = page.waitForEvent('download');
  await page.locator('#account-export').click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(
    /^nautavo-account-\d{4}-\d{2}-\d{2}\.json$/,
  );
  const data = JSON.parse(await readFile(await file.path(), 'utf8')) as {
    format: string;
    account: { email: string };
    routes: { name: string; route: unknown }[];
    favorites: unknown[];
  };
  expect(data.format).toBe('nautavo-library');
  expect(data.account.email).toBe(ADDRESS);
  expect(data.routes.map((route) => route.name)).toEqual(['Weekend']);
  expect(data.routes[0].route).toBeTruthy();
  expect(data.favorites).toEqual([]);
});

test('delete the account in two steps, from its final button only', async ({
  browser,
}) => {
  const asked = requests();
  const page = await device(browser, {
    rows: { routes: [record()] },
    seen: asked.seen,
  });
  await mockTurnstile(page);
  await page.reload();
  await openAccount(page);
  await signIn(page);
  // Cancel, in either step, sends nothing; a wrong word keeps the button
  // off.
  await page.locator('#account-delete').click();
  await page.locator('#account-delete-keep').click();
  await expect(page.locator('#account-delete-dialog')).toBeHidden();
  await confirmDeletion(page, 'delet');
  await page.locator('#account-delete-cancel').click();
  await expect(page.locator('#account-delete-dialog')).toBeHidden();
  await confirmDeletion(page, 'delet');
  await expect(page.locator('#account-delete-confirm')).toBeDisabled();
  await page.locator('#account-delete-word').fill('delete');
  await expect(page.locator('#account-delete-code')).toBeHidden();
  // Enter (Done on a phone) only ends the typing.
  await page.locator('#account-delete-word').press('Enter');
  await page.waitForTimeout(500);
  await expect(page.locator('#account-delete-dialog')).toBeVisible();
  expect(asked.count('/delete-user')).toBe(0);
  expect(await count('user')).toBe(1);
  await page.locator('#account-delete-confirm').click();
  await expect(page.locator('#account-delete-dialog')).toBeHidden();
  await expect(page.locator('#account-status')).toHaveText(
    'Account deleted. Your routes stay on this device.',
  );
  expect(asked.count('/delete-user')).toBe(1);
  expect(await count('user')).toBe(0);
  expect(await libraryEntry(page, 'routes')).toHaveLength(1);
  expect((await syncState(page))?.email).toBeUndefined();
});

test('an older sign-in asks for a code only on Send code, used once', async ({
  browser,
}) => {
  const asked = requests();
  const page = await device(browser, { seen: asked.seen });
  await mockTurnstile(page);
  await page.reload();
  await openAccount(page);
  await signIn(page);
  // The Worker asks for a recent sign-in the device did not expect: the
  // sheet says why and sends nothing by itself.
  await env.DB.prepare('UPDATE session SET createdAt = ?1')
    .bind(new Date(Date.now() - 16 * 60_000).toISOString())
    .run();
  const codes = sent.length;
  await confirmDeletion(page);
  await page.locator('#account-delete-confirm').click();
  await expect(page.locator('#account-delete-code')).toContainText(
    'needs a sign-in from the last 15 minutes',
  );
  await expect(page.locator('#account-delete-entry')).toBeHidden();
  await expect(page.locator('#account-delete-confirm')).toBeDisabled();
  await page.waitForTimeout(500);
  expect(sent.length).toBe(codes);
  // A code that could not be sent is never said to be sent.
  await page.route('**/send-verification-otp', (route) =>
    route.fulfill({ status: 503, json: {} }),
  );
  await page.locator('#account-delete-send').click();
  await expect(page.locator('#account-delete-error')).toHaveText(
    'The code could not be sent. Try again later.',
  );
  await expect(page.locator('#account-delete-entry')).toBeHidden();
  await page.unroute('**/send-verification-otp');
  await page.locator('#account-delete-send').click();
  await expect(page.locator('#account-delete-email')).toHaveText(ADDRESS);
  await expect(page.locator('#account-delete-otp')).toBeFocused();
  await expect(page.locator('#account-delete-send')).toHaveText('New code');
  expect(sent.length).toBe(codes + 1);
  await page.locator('#account-delete-otp').fill(lastCode());
  await page.locator('#account-delete-otp').press('Enter');
  await page.waitForTimeout(500);
  expect(asked.count('/sign-in/email-otp')).toBe(1);
  // The code is accepted, then the deletion fails: the code, spent, is
  // never asked again.
  await page.route('**/delete-user', (route) =>
    route.fulfill({ status: 500, json: {} }),
  );
  await page.locator('#account-delete-confirm').click();
  await expect(page.locator('#account-delete-error')).toHaveText(
    'Something went wrong. Try again.',
  );
  await expect(page.locator('#account-delete-code')).toBeHidden();
  await expect(page.locator('#account-delete-confirm')).toBeEnabled();
  await page.unroute('**/delete-user');
  await page.locator('#account-delete-confirm').click();
  await expect(page.locator('#account-delete-dialog')).toBeHidden();
  expect(asked.count('/sign-in/email-otp')).toBe(2);
  expect(await count('user')).toBe(0);
});

test('a sign-in the device knows is old shows the code at once, unsent', async ({
  browser,
}) => {
  const page = await device(browser);
  await mockTurnstile(page);
  await page.reload();
  await openAccount(page);
  await signIn(page);
  await patchSyncState(page, { signedInAt: '2026-01-01T00:00:00.000Z' });
  const codes = sent.length;
  await confirmDeletion(page);
  await expect(page.locator('#account-delete-code')).toBeVisible();
  await expect(page.locator('#account-delete-entry')).toBeHidden();
  await page.waitForTimeout(500);
  expect(sent.length).toBe(codes);
});

test('a slow deletion offers no way out, and a lost answer says it is not known', async ({
  browser,
}) => {
  const asked = requests();
  const page = await device(browser, { seen: asked.seen });
  await mockTurnstile(page);
  await page.reload();
  await openAccount(page);
  await signIn(page);
  // The answer lost: neither deleted nor kept is said, nothing is asked
  // again, and only Close is offered.
  let tries = 0;
  await page.route('**/delete-user', (route) => {
    tries++;
    return route.abort();
  });
  await confirmDeletion(page);
  await page.locator('#account-delete-confirm').click();
  await expect(page.locator('#account-delete-error')).toHaveText(
    'Could not confirm whether the account was deleted.',
  );
  await expect(page.locator('#account-delete-confirm')).toBeHidden();
  await expect(page.locator('#account-delete-cancel')).toBeHidden();
  await expect(page.locator('#account-delete-done')).toBeFocused();
  await page.waitForTimeout(500);
  expect(tries).toBe(1);
  await page.locator('#account-delete-done').click();
  await expect(page.locator('#account-delete-dialog')).toBeHidden();
  await expect(page.locator('#account-status')).toHaveText('');
  await page.unroute('**/delete-user');

  // Slow: the button says so, and neither Cancel, the close button nor
  // Escape is offered meanwhile.
  await page.route('**/delete-user', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.fallback();
  });
  await confirmDeletion(page);
  await page.locator('#account-delete-confirm').click();
  await expect(page.locator('#account-delete-confirm')).toHaveText('Deleting…');
  await expect(page.locator('#account-delete-cancel')).toBeHidden();
  await expect(
    page.locator('#account-delete-dialog .account-sheet-close'),
  ).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.locator('#account-delete-dialog')).toBeVisible();
  await expect(page.locator('#account-delete-dialog')).toBeHidden();
  expect(await count('user')).toBe(0);
});

test('an ended session says so and stops syncing', async ({ browser }) => {
  const page = await device(browser, {
    jar: new CookieJar(),
    sync: {
      active: true,
      account: 'gone',
      email: ADDRESS,
      signedInAt: new Date().toISOString(),
    },
  });
  await expect.poll(async () => (await syncState(page))?.active).toBe(false);
  await openAccount(page);
  await expect(page.locator('#account-out')).toBeVisible();
  await expect(page.locator('#account-open-title')).toHaveText('Session ended');
  await expect(page.locator('#account-open-sub')).toHaveText(ADDRESS);
  await openSignIn(page);
  await expect(page.locator('#account-email')).toHaveValue(ADDRESS);
});

/**
 * Layout problems in the account's section and its open sheet: anything
 * past an edge or below the screen, text meant for one line that wraps, and
 * an address shown cut that does not keep the whole as its title.
 */
const layoutProblems = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    const sheet = document.querySelector<HTMLElement>('.account-dialog[open]');
    const root =
      sheet ?? document.querySelector<HTMLElement>('.account-section')!;
    const box = root.getBoundingClientRect();
    const shown = (element: Element) =>
      element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== 'hidden';
    for (const element of root.querySelectorAll<HTMLElement>('*'))
      if (
        shown(element) &&
        element.getBoundingClientRect().right > box.right + 1
      )
        out.push(`${element.id || element.className} overflows`);
    if (sheet && box.bottom > innerHeight + 1)
      out.push('sheet below the screen');
    // In a sheet, the blocks of each step keep a gap between them and share
    // one width, Turnstile's widget included.
    for (const group of sheet?.querySelectorAll<HTMLElement>(
      'form, :scope > div:not(.account-sheet-head)',
    ) ?? []) {
      if (!shown(group)) continue;
      const blocks = [...group.children].filter(
        (child) => shown(child) && child.getBoundingClientRect().height > 0,
      );
      const first = blocks[0]?.getBoundingClientRect();
      const inLine = (edge: DOMRect) =>
        Math.abs(edge.left - first.left) <= 1 &&
        Math.abs(edge.right - first.right) <= 1;
      for (const [i, block] of blocks.entries()) {
        const here = block.getBoundingClientRect();
        const name = block.id || block.className;
        if (i > 0) {
          const gap = here.top - blocks[i - 1].getBoundingClientRect().bottom;
          if (gap < 7.5)
            out.push(`${name} ${Math.round(gap)}px under the last`);
        }
        if (block.tagName !== 'P' && !inLine(here))
          out.push(`${name} out of line`);
      }
      const widget = group.querySelector('.turnstile-stub');
      if (widget && shown(widget) && !inLine(widget.getBoundingClientRect()))
        out.push('Turnstile out of line');
    }
    const lines = (element: Element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return new Set(
        [...range.getClientRects()].map((rect) => Math.round(rect.top)),
      ).size;
    };
    for (const id of [
      'account-open-title',
      'account-send',
      'account-sign-in',
      'account-resend',
      'account-change',
      'account-export',
      'account-delete',
      'account-sheet-title',
      'account-delete-title',
      'account-delete-keep',
      'account-delete-next',
      'account-delete-confirm',
      'account-delete-cancel',
      'account-delete-send',
      'account-delete-done',
    ]) {
      const element = document.getElementById(id)!;
      if (root.contains(element) && shown(element) && lines(element) > 1)
        out.push(`${id} wraps`);
    }
    for (const element of root.querySelectorAll<HTMLElement>(
      '.account-address',
    ))
      if (shown(element) && element.textContent) {
        if (lines(element) > 1) out.push(`${element.id} wraps`);
        if (
          element.scrollWidth > element.clientWidth &&
          element.title !== element.textContent
        )
          out.push(`${element.id} cut without its title`);
      }
    return out;
  });

for (const width of [320, 360, 390, 430])
  test(`the account's section and sheets fit at ${width}px in both languages`, async ({
    browser,
  }) => {
    for (const language of ['en', 'pt']) {
      const page = await device(browser, {
        language,
        viewport: { width, height: width === 320 ? 568 : 800 },
      });
      await mockTurnstile(page);
      await page.reload();
      await openAccount(page);
      expect(await layoutProblems(page), `${language} signed out`).toEqual([]);
      await openSignIn(page);
      await page.locator('#account-email').fill(LONG_ADDRESS);
      expect(await layoutProblems(page), `${language} email`).toEqual([]);
      await page.locator('#account-send').click();
      await expect(page.locator('#account-code-step')).toBeVisible();
      expect(await layoutProblems(page), `${language} code`).toEqual([]);
      await page.locator('#account-otp').fill(lastCode());
      await page.locator('#account-sign-in').click();
      await expect(page.locator('#account-in')).toBeVisible();
      expect(await layoutProblems(page), `${language} signed in`).toEqual([]);
      await page.locator('#account-delete').click();
      await expect(page.locator('#account-delete-dialog')).toBeVisible();
      expect(await layoutProblems(page), `${language} delete`).toEqual([]);
      await page.locator('#account-delete-next').click();
      // The code box, as for a sign-in older than 15 minutes.
      await page.evaluate(() => {
        document.getElementById('account-delete-code')!.hidden = false;
        document.getElementById('account-delete-entry')!.hidden = false;
        document.getElementById('account-delete-email')!.textContent =
          'maria.fernanda.albuquerque@example.com';
        document.getElementById('account-delete-email')!.title =
          'maria.fernanda.albuquerque@example.com';
      });
      expect(await layoutProblems(page), `${language} confirm`).toEqual([]);
      await page.context().close();
    }
  });
