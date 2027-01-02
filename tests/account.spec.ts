import {
  test,
  expect,
  type Browser,
  type Locator,
  type Page,
  type Request,
  type Response,
  type Route,
} from '@playwright/test';
import type { Language } from '../src/languages';
import { readFile } from 'node:fs/promises';
import {
  CookieJar,
  anotherTab,
  closeDevices,
  deletionStep,
  deletionStepIs,
  device,
  mockTurnstile,
  openAccount,
  putRows,
  syncState,
} from './account-browser';
import type { Coord } from '../src/core';
import {
  libraryKey,
  type SavedRoute,
  type SyncAnswer,
} from '../src/saved-routes';
import { EXPORT_PATH } from '../src/account-format';
import { REPEAT_MS } from '../src/dom';
import {
  ACCOUNT_BYTES,
  SYNC_PATH,
  type AccountSpace,
  type SyncResult,
} from '../src/sync-format';
import {
  ask,
  count,
  emailOf,
  env,
  lastCode,
  mocks,
  passCodeWait,
  resetAccounts,
  sent,
  signedIn,
  userId,
  startAccounts,
  stopAccounts,
} from './account-harness';
import {
  drawIn,
  libraryEntry,
  libraryOf,
  openArea,
  openSavedRoutes,
  pauseClock,
  setLanguage,
  snackbarSpeech,
  taken,
  hearSnackbar,
  heard,
} from './app-helpers';
import { bodyOf, favorite, record, uuid } from './library-fixture';

// The optional account in My account, on the real Worker with a local D1:
// signing in with a code by email, the sync it turns on, the export, the
// sign-out and the deletion, and what each refusal says.

test.beforeAll(startAccounts);
test.afterAll(stopAccounts);
test.beforeEach(resetAccounts);
// Before the local D1 stops: no device syncs with it once a test ends.
test.afterEach(closeDevices);

const ADDRESS = 'ana@example.com';
const LONG_ADDRESS = 'maria.fernanda.albuquerque@example.com';

/** Shows My account, signed out: its sign-in, in the area itself, from the
 * area's title; no field takes the focus, so no keyboard comes up by
 * itself. */
async function openSignIn(page: Page) {
  await taken(page);
  await page.locator('#nav-account').click();
  await expect(page.locator('#account-out')).toBeVisible();
  // The area's title the first time; where the focus was when it was left
  // after that.
  await expect
    .poll(() =>
      page.evaluate(() => document.activeElement?.closest('#account-area')?.id),
    )
    .toBe('account-area');
  await expect(page.locator('#account-email')).not.toBeFocused();
}

/** Takes the deletion's sheet to the step that takes the code just sent. */
async function askForDeletion(page: Page, afterSend?: () => Promise<void>) {
  await page.locator('#account-delete').click();
  await deletionStep(page, 1);
  await page.locator('#account-delete-next').click();
  await deletionStep(page, 2);
  await page.locator('#account-delete-send').click();
  await afterSend?.();
  await deletionStep(page, 3);
}

/** Takes the deletion's sheet to its final step and types the word. */
async function confirmDeletion(page: Page, word = 'DELETE') {
  await askForDeletion(page);
  await page.locator('#account-delete-otp').fill(lastCode());
  await deletionStep(page, 4);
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

/** Signs in through My account with a code sent to `address`. */
async function signIn(page: Page, address = ADDRESS) {
  await openSignIn(page);
  await page.locator('#account-email').fill(address);
  await page.locator('#account-send').click();
  await expect(page.locator('#account-code-step')).toBeVisible();
  await page.locator('#account-otp').fill(lastCode());
  await expect(page.locator('#account-in')).toBeVisible();
}
/** Six digits that are not the code just sent. */
const otherCode = () => (lastCode() === '000000' ? '111111' : '000000');

test('sign in with a code, sync the routes here, then sign out keeping them', async ({
  browser,
}) => {
  const page = await device(browser, {
    rows: { routes: [record()] },
    language: 'pt-BR',
  });
  const turnstile = await mockTurnstile(page);
  await page.reload();
  // Turnstile loads with the sign-in in view, never with the page, and checks
  // at once, its widget out of view while it asks nothing.
  expect(await page.evaluate(() => 'turnstile' in window)).toBe(false);
  await openSignIn(page);
  await expect(page.locator('#account-out-check .turnstile-stub')).toBeHidden();
  await expect.poll(() => turnstile.asked).toBe(1);
  await page.locator('#account-email').fill(ADDRESS);
  await page.locator('#account-send').click();
  await expect(page.locator('#account-sign-in-title')).toHaveText('Entrar');
  await expect(page.locator('label[for="account-otp"]')).toHaveText(
    'Digite o código que enviamos para seu e-mail',
  );
  await expect(page.locator('#account-code-email')).toHaveText(ADDRESS);
  await expect(page.locator('#account-otp')).toBeFocused();
  // The pass ready on opening sent the code; no other is needed.
  expect(turnstile.asked).toBe(1);
  // The email speaks the page's language.
  expect(sent[0].subject).toMatch(/código/i);
  await page.locator('#account-otp').fill(lastCode());
  // Signed in, the same area shows the address and the first sync, from
  // its title, with no sheet; Turnstile went with the sign-in.
  await expect(page.locator('#account-out')).toBeHidden();
  await expect(page.locator('#account-in')).toBeVisible();
  await expect(page.locator('#account-title')).toBeFocused();
  await expect(page.locator('#account-title')).toHaveText('Minha conta');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.locator('#account-out-check')).toBeEmpty();
  await expect(page.locator('#account-in-email')).toHaveText(ADDRESS);
  await expect(page.locator('#account-synced')).toContainText(
    'Sincronizado às',
  );
  // The profile icon of My account in the navigation, never an initial,
  // in the column of the icons of Sign out and the Privacy rows:
  // the same size, color and stroke, centered on the same line; only Delete
  // account's is red.
  await expect(page.locator('.account-who > svg.icon-person')).toBeVisible();
  const icons = await page
    .locator(
      '.account-who > svg, .account-space > svg, #account-sign-out > svg, #account-export > svg, #account-delete > svg',
    )
    .evaluateAll((svgs) =>
      svgs.map((svg) => {
        const box = svg.getBoundingClientRect();
        const style = getComputedStyle(svg);
        return {
          center: Math.round(box.left + box.width / 2),
          size: [box.width, box.height],
          stroke: style.strokeWidth,
          color: style.color,
        };
      }),
    );
  expect(icons).toHaveLength(5);
  const red = 'rgb(163, 38, 43)';
  expect(icons[0].color).not.toBe(red);
  for (const each of icons.slice(1, 4)) expect(each).toEqual(icons[0]);
  expect(icons[4]).toEqual({ ...icons[0], color: red });
  expect(await count('sync_entry')).toBe(1);
  expect(await syncState(page)).toMatchObject({
    active: true,
    email: ADDRESS,
  });

  await page.locator('#account-sign-out').click();
  await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
    'Você saiu. Suas rotas continuam neste aparelho.',
  );
  await expect(page.locator('#account-status')).toHaveText('');
  await expect(page.locator('#account-title')).toBeFocused();
  await expect(page.locator('#account-in')).toBeHidden();
  // Signed out, the area shows the sign-in again, in place.
  await expect(page.locator('#account-out')).toBeVisible();
  await expect(page.locator('#account-sign-in-title')).toHaveText('Entrar');
  await expect(page.locator('#account-email')).toHaveValue(ADDRESS);
  await expect.poll(() => count('session')).toBe(0);
  const state = await syncState(page);
  expect(state?.active).toBe(false);
  expect(state?.signedInAt).toBeUndefined();
  expect(await libraryEntry(page, 'routes')).toHaveLength(1);
});

test('a notice that shows as the sign-in comes into view stays reachable by tap and keyboard', async ({
  browser,
}) => {
  const page = await device(browser, {
    viewport: { width: 1280, height: 800 },
  });
  // Location is refused, so Use my location shows a notice.
  await page.addInitScript(() =>
    Object.defineProperty(navigator.geolocation, 'watchPosition', {
      value: (_ok: unknown, fail: PositionErrorCallback) => {
        fail({ code: 1 } as GeolocationPositionError);
        return 1;
      },
    }),
  );
  await mockTurnstile(page);
  await page.reload();
  await taken(page);
  await page.locator('#locate').click();
  const bar = page.locator('#snackbar .snackbar-bar');
  await expect(bar).toBeVisible();
  await openSignIn(page);
  // Over My account, which is no layer: its × takes a tap.
  const dismiss = page.locator('#snackbar .snackbar-dismiss');
  expect(
    await dismiss.evaluate((button) => {
      const r = button.getBoundingClientRect();
      return button.contains(
        document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2),
      );
    }),
  ).toBe(true);
  // Tab reaches it, never a control of the planner beneath the area.
  const beneath: string[] = [];
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    const where = await page.evaluate(() => {
      const focused = document.activeElement!;
      return {
        dismiss: focused.matches('.snackbar-dismiss'),
        beneath: !!focused.closest('#sheet, .map-container'),
        id: focused.id || focused.tagName,
      };
    });
    if (where.beneath) beneath.push(where.id);
    if (where.dismiss) break;
  }
  await expect(dismiss).toBeFocused();
  expect(beneath).toEqual([]);
  // Enter dismisses it; My account stays.
  await page.keyboard.press('Enter');
  await expect(bar).toHaveCount(0);
  await expect(page.locator('#account-out')).toBeVisible();
  await page.context().close();
});

for (const language of ['en-US', 'pt-BR'])
  test(`My account is the third area of the main navigation, shown only by a tap (${language})`, async ({
    browser,
  }) => {
    const page = await device(browser, {
      language,
      viewport: { width: 320, height: 640 },
    });
    await mockTurnstile(page);
    await page.reload();
    const button = page.locator('#nav-account');
    await expect(button).toHaveAccessibleName(
      language === 'pt-BR' ? 'Minha conta' : 'My account',
    );
    // Nothing shows by itself on a first visit, and Turnstile is not asked.
    await page.waitForTimeout(1500);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(page.locator('#account-area')).toBeHidden();
    expect(await page.evaluate(() => 'turnstile' in window)).toBe(false);
    // After Plan and Saved on every screen: four places in the bar of phones,
    // with the rest in More, and six in the rail of wide screens.
    for (const width of [320, 360, 390, 430, 1280]) {
      await page.setViewportSize({ width, height: 640 });
      const places = await page
        .locator('#app-nav :is(button, a)')
        .evaluateAll((controls) =>
          controls
            .filter((b) => b.checkVisibility())
            .map((b) => {
              const r = b.getBoundingClientRect();
              return { id: b.id, x: r.left, y: r.top, w: r.width, h: r.height };
            }),
        );
      expect(places, `${width}px`).toHaveLength(width < 760 ? 4 : 6);
      expect(places[2].id).toBe('nav-account');
      const along = width < 760 ? 'x' : 'y';
      for (const [i, place] of places.entries()) {
        expect(place.w, `${width}px ${i}`).toBeGreaterThanOrEqual(44);
        expect(place.h, `${width}px ${i}`).toBeGreaterThanOrEqual(44);
        if (i) expect(place[along]).toBeGreaterThan(places[i - 1][along]);
      }
    }
    // Signed out, it shows the sign-in; leaving takes Turnstile's widget
    // with it.
    await page.setViewportSize({ width: 390, height: 800 });
    await openSignIn(page);
    await expect(
      page.locator('#account-out-check .turnstile-stub'),
    ).toBeAttached();
    await page.locator('#nav-plan').click();
    await expect(page.locator('#account-area')).toBeHidden();
    await expect(page.locator('#account-out-check')).toBeEmpty();
    // Settings hold no account: preferences and the backup.
    await openArea(page, 'settings');
    await expect(
      page.locator('#settings-area .settings-section > h2'),
    ).toHaveText(
      language === 'pt-BR'
        ? ['Geral', 'Mapa e pontos', 'Navegação', 'Backup']
        : ['General', 'Map and points', 'Navigation', 'Backup'],
    );
    await expect(page.locator('#settings-area #account-in')).toHaveCount(0);
    // Signed in, it shows the account, also after leaving and coming back.
    await page.locator('#nav-plan').click();
    await signIn(page);
    await page.locator('#nav-plan').click();
    await openAccount(page);
    await expect(page.locator('#account-in-email')).toHaveText(ADDRESS);
  });

test('say why a code or a sign-in was refused', async ({ browser }) => {
  const page = await device(browser);
  await mockTurnstile(page, 'forged');
  await page.reload();
  await openSignIn(page);
  await page.locator('#account-email').fill('not an address');
  await page.locator('#account-send').click();
  await expect(noticeOf(page)).toHaveText('Enter a valid email address.');
  await page.locator('#account-email').fill(ADDRESS);
  await page.locator('#account-send').click();
  await expect(noticeOf(page)).toHaveText('The check did not pass. Try again.');
  expect(sent).toHaveLength(0);

  const passing = await device(browser);
  await passing.clock.install();
  await mockTurnstile(passing);
  await passing.reload();
  await openSignIn(passing);
  await passing.locator('#account-email').fill(ADDRESS);
  await passing.locator('#account-send').click();
  await passing.locator('#account-otp').fill('000000');
  await expect(noticeOf(passing)).toHaveText(
    'Wrong code. Check it and try again.',
  );
  // Three codes an address in 15 minutes: the fourth waits.
  const another = async () => {
    await passCodeWait();
    await passing.clock.fastForward(61_000);
    await passing.locator('#account-resend').click();
  };
  for (let i = 0; i < 2; i++) {
    await another();
    await expect.poll(() => sent.length).toBe(i + 2);
    await expect(noticeOf(passing)).toHaveText('Code sent.');
  }
  await another();
  await expect(noticeOf(passing)).toHaveText(
    /^Too many codes were requested\. Try again in 1[1-5] min\.$/,
  );
});

/** The sign-in's outcomes: the snackbar's words, the only place they show. */
const noticeOf = (page: Page) => page.locator('#snackbar .snackbar-message');

/** How a screen reader meets a notice of `words` (`snackbarSpeech`). */
const spokenOnce = (words: string) => ({
  words: 'polite',
  said: words,
  shownWords: 'true',
  dismiss: 'off',
  named: 1,
});

type Reply = NonNullable<Parameters<Route['fulfill']>[0]> | 'lost';
/** Answers for a code asked for, sent with no minute to wait, and for one
 * entered, refused; a test changes them. */
const simulatedReplies = () => ({
  code: (): Reply | Promise<Reply> => ({ json: { success: true } }),
  signIn: (): Reply | Promise<Reply> => ({
    status: 400,
    json: { code: 'INVALID_OTP' },
  }),
});
async function answerWith(route: Route, answer: Reply | Promise<Reply>) {
  const reply = await answer;
  if (reply === 'lost') await route.abort();
  else await route.fulfill(reply);
}
const SEND_PATH = '**/send-verification-otp';
const SIGN_IN_PATH = '**/sign-in/email-otp';

/** My account's sign-in on a device, with an email typed, and the codes asked
 * for and sign-ins tried, each answered by `answer` with no Worker and no
 * email. */
async function simulatedSignIn(
  browser: Browser,
  options: Parameters<typeof device>[1] & { challenge?: boolean } = {},
) {
  const page = await device(browser, options);
  await mockTurnstile(page, undefined, { challenge: options.challenge });
  await page.reload();
  const replies = simulatedReplies();
  const codes: string[] = [];
  const signIns: string[] = [];
  await page.route(SEND_PATH, async (route) => {
    codes.push((route.request().postDataJSON() as { email: string }).email);
    await answerWith(route, replies.code());
  });
  await page.route(SIGN_IN_PATH, async (route) => {
    signIns.push((route.request().postDataJSON() as { otp: string }).otp);
    await answerWith(route, replies.signIn());
  });
  await openSignIn(page);
  await page.locator('#account-email').fill(ADDRESS);
  return {
    page,
    replies,
    codes,
    signIns,
    send: page.locator('#account-send'),
    otp: page.locator('#account-otp'),
    resend: page.locator('#account-resend'),
    notice: noticeOf(page),
    said: page.locator('#account-progress'),
    verify: page.getByRole('button', { name: 'Verify' }),
  };
}

/** An answer held until `give` is called. */
function held<T>(value: T) {
  let give = () => {};
  const answer = new Promise<T>((resolve) => (give = () => resolve(value)));
  return { answer, give: () => give() };
}

/** A sign-in whose code, sent by itself, is checked for as long as the test:
 * the field alone changes. */
async function unansweredSignIn(
  ...args: Parameters<typeof simulatedSignIn>
): ReturnType<typeof simulatedSignIn> {
  const form = await simulatedSignIn(...args);
  form.replies.signIn = () => new Promise<never>(() => undefined);
  return form;
}

for (const { language, width, words } of [
  {
    language: 'pt-BR',
    width: 320,
    words: {
      start: 'Entrar',
      check: 'Aguarde a verificação…',
      sending: 'Enviando código…',
      label: 'Digite o código que enviamos para seu e-mail',
      again: 'Novo código',
      sent: 'Código enviado.',
      wrong: 'Código incorreto. Confira e tente de novo.',
      dismiss: 'Dispensar aviso',
    },
  },
  {
    language: 'en-US',
    width: 390,
    words: {
      start: 'Sign in',
      check: 'Wait for the check…',
      sending: 'Sending code…',
      label: 'Enter the code we sent to your email',
      again: 'New code',
      sent: 'Code sent.',
      wrong: 'Wrong code. Check it and try again.',
      dismiss: 'Dismiss notification',
    },
  },
])
  test(`the sign-in says when it waits for the check and when it sends, asks for one code whatever the taps, and only then for the code (${language}, ${width} px)`, async ({
    browser,
  }) => {
    const { page, replies, codes, send, otp, resend, said, notice, verify } =
      await simulatedSignIn(browser, {
        language,
        viewport: { width, height: 640 },
        touch: true,
        challenge: true,
      });
    const reply = held({ json: { success: true } });
    replies.code = () => reply.answer;
    await expect(send).toHaveText(words.start);
    await send.tap();
    await expect(send).toHaveText(words.check);
    await expect(said).toHaveText(words.check);
    await expect(send).toHaveAttribute('aria-disabled', 'true');
    expect(await layoutProblems(page)).toEqual([]);
    for (let i = 0; i < 3; i++) await send.tap({ force: true });
    expect(codes).toEqual([]);
    // The check can be answered, with the button at work below it.
    await verify.tap();
    await expect(send).toHaveText(words.sending);
    await expect(said).toHaveText(words.sending);
    expect(await layoutProblems(page)).toEqual([]);
    for (let i = 0; i < 3; i++) await send.tap({ force: true });
    await expect(page.locator('#account-code-step')).toBeHidden();
    await expect(notice).toHaveCount(0);
    reply.give();
    await expect(otp).toBeFocused();
    // Sent is said once the answer says so, by the snackbar alone.
    await expect(notice).toHaveText(words.sent);
    expect(await snackbarSpeech(page, '#snackbar', words.dismiss)).toEqual(
      spokenOnce(words.sent),
    );
    await expect(otp).toHaveAccessibleName(words.label);
    await expect(otp).toHaveAccessibleDescription(new RegExp(ADDRESS));
    await expect(said).toHaveText('');
    expect(await layoutProblems(page)).toEqual([]);
    expect(codes).toEqual([ADDRESS]);
    // A wrong code moves nothing; New code at work fits, in its own height.
    const place = await resend.boundingBox();
    await otp.fill('123456');
    await expect(notice).toHaveText(words.wrong);
    expect(await resend.boundingBox()).toEqual(place);
    expect(await layoutProblems(page)).toEqual([]);
    const again = held({ json: { success: true } });
    replies.code = () => again.answer;
    const fits = () =>
      resend.evaluate((e) => ({
        height: e.getBoundingClientRect().height,
        cut: e.scrollWidth > e.clientWidth || e.scrollHeight > e.clientHeight,
      }));
    const idle = await fits();
    expect(idle.cut).toBe(false);
    await resend.tap();
    await expect(resend).toHaveText(words.check);
    await expect(said).toHaveText(words.check);
    await expect(notice).toHaveCount(0);
    expect(await fits()).toEqual(idle);
    expect(await layoutProblems(page)).toEqual([]);
    await page.locator('#account-code-check').getByRole('button').tap();
    await expect(resend).toHaveText(words.sending);
    await expect(said).toHaveText(words.sending);
    await expect(notice).toHaveCount(0);
    expect(await fits()).toEqual(idle);
    expect(await layoutProblems(page)).toEqual([]);
    again.give();
    await expect(notice).toHaveText(words.sent);
    await expect(resend).toHaveText(words.again);
    await expect(otp).toHaveValue('');
    expect(await resend.boundingBox()).toEqual(place);
  });

for (const width of [320, 390, 402, 430])
  test(`Turnstile has the same size for New code as for the sign-in (${width} px)`, async ({
    browser,
  }) => {
    const { page, codes, signIns, send, otp, resend, notice, verify } =
      await simulatedSignIn(browser, {
        viewport: { width, height: 700 },
        touch: true,
        challenge: true,
      });
    /** The widget in `check`: its box, and whether the room holds it. */
    const widget = (check: string) =>
      page.locator(`${check} .turnstile-stub`).evaluate((stub) => {
        const box = stub.getBoundingClientRect();
        const form = stub.closest('form')!.getBoundingClientRect();
        return {
          left: box.left,
          width: box.width,
          height: box.height,
          form: form.width,
          inside: box.left >= form.left && box.right <= form.right,
        };
      });
    const first = await widget('#account-out-check');
    expect(first).toMatchObject({
      width: first.form,
      height: 65,
      inside: true,
    });
    await send.tap();
    await verify.tap();
    await expect(otp).toBeFocused();
    await expect(
      page.getByRole('button', { name: 'Change email' }),
    ).toHaveCount(0);
    await resend.tap();
    await expect(verify).toBeVisible();
    // Its room takes the form's width as its size is observed, a frame later.
    await expect.poll(() => widget('#account-code-check')).toEqual(first);
    expect(await layoutProblems(page)).toEqual([]);
    expect(codes).toHaveLength(1);
    await verify.tap();
    await expect(notice).toHaveText('Code sent.');
    expect(codes).toHaveLength(2);
    await otp.fill('123456');
    await expect(notice).toHaveText('Wrong code. Check it and try again.');
    expect(signIns).toEqual(['123456']);
  });

for (const { language, name, start } of [
  { language: 'pt-BR', name: 'Editar e-mail', start: 'Entrar' },
  { language: 'en-US', name: 'Edit email', start: 'Sign in' },
])
  test(`the address a code was sent to opens the email to correct it, sending nothing until Sign in (${language}, 320 px)`, async ({
    browser,
  }) => {
    const { page, replies, codes, signIns, ...form } = await simulatedSignIn(
      browser,
      {
        language,
        viewport: { width: 320, height: 568 },
        touch: true,
        challenge: true,
      },
    );
    const { send, otp, resend, notice, verify } = form;
    const email = page.locator('#account-email');
    /** What an answer or a tap sets off is done, two frames later. */
    const drawn = () =>
      page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
    const signInTo = async (address: string) => {
      await email.fill(address);
      await send.tap();
      await verify.tap();
      await expect(otp).toBeFocused();
    };
    await signInTo(LONG_ADDRESS);
    const edit = page.getByRole('button', {
      name: `${name} ${LONG_ADDRESS}`,
      exact: true,
    });
    await expect(edit).toHaveAttribute('id', 'account-edit-email');
    await expect(otp).toHaveAccessibleDescription(
      new RegExp(` ${LONG_ADDRESS}$`),
    );
    expect(await layoutProblems(page)).toEqual([]);
    // The whole line takes the tap, its ends included.
    const line = (await edit.boundingBox())!;
    expect(line.height).toBeGreaterThanOrEqual(44);
    expect(line.width).toBe((await resend.boundingBox())!.width);
    for (const x of [4, line.width - 4]) {
      await edit.tap({ position: { x, y: line.height / 2 } });
      await expect(page.locator('#account-code-step')).toBeHidden();
      await expect(email).toHaveValue(LONG_ADDRESS);
      await expect(email).toBeFocused();
      await expect(notice).toHaveCount(0);
      await expect(send).toHaveText(start);
      await expect(send).not.toHaveAttribute('aria-disabled');
      expect(await layoutProblems(page)).toEqual([]);
      const asked = codes.length;
      await verify.waitFor();
      await drawn();
      expect(codes).toHaveLength(asked);
      await signInTo(LONG_ADDRESS);
    }
    expect(codes).toHaveLength(3);

    // New code waiting for its check is given up: that check is gone, and
    // only Sign in sends, to the address corrected at its end.
    await resend.tap();
    await expect(verify).toBeVisible();
    await edit.tap();
    await expect(page.locator('#account-code-check > *')).toHaveCount(0);
    await expect(email).toBeFocused();
    await page.keyboard.type('.br');
    await expect(email).toHaveValue(`${LONG_ADDRESS}.br`);
    await drawn();
    expect(codes).toHaveLength(3);
    await send.tap();
    await verify.tap();
    await expect(otp).toBeFocused();
    expect(codes.at(-1)).toBe(`${LONG_ADDRESS}.br`);
    expect(codes).toHaveLength(4);
    await expect(resend).not.toHaveAttribute('aria-disabled');

    const address = page.locator('#account-edit-email');
    // One already on its way says nothing more here.
    const late = held({ status: 500, json: {} });
    replies.code = () => late.answer;
    await resend.tap();
    await verify.tap();
    await expect.poll(() => codes.length).toBe(5);
    await address.tap();
    const answered = page.waitForResponse(SEND_PATH);
    late.give();
    await answered;
    await drawn();
    await expect(notice).toHaveCount(0);
    await expect(send).toHaveText(start);

    // A code being checked is of its address: no edit until it answers.
    replies.code = () => ({ json: { success: true } });
    await signInTo(ADDRESS);
    const checking = held({ status: 400, json: { code: 'INVALID_OTP' } });
    replies.signIn = () => checking.answer;
    await otp.fill('123456');
    await expect(address).toHaveAttribute('aria-disabled', 'true');
    await address.tap({ force: true });
    await expect(page.locator('#account-code-step')).toBeVisible();
    checking.give();
    await expect(otp).toBeFocused();
    await address.press('Enter');
    await expect(email).toBeFocused();
    await expect(email).toHaveValue(ADDRESS);
    expect(signIns).toEqual(['123456']);
  });

test('with a pass ready the sign-in goes straight to sending, and a failure keeps the focus and allows another try', async ({
  browser,
}) => {
  const { page, replies, codes, send, otp, notice } =
    await simulatedSignIn(browser);
  await expect(
    page.locator('#account-out-check .turnstile-stub'),
  ).toHaveAttribute('data-state', 'success');
  await page.waitForFunction(() =>
    new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    ).then(() => true),
  );
  // What is drawn in each frame from the tap on.
  await page.evaluate(() => {
    const drawn = new Set<string>();
    Object.assign(window, { drawn });
    const button = document.getElementById('account-send')!;
    const look = () => {
      drawn.add(button.textContent);
      requestAnimationFrame(look);
    };
    look();
  });
  for (const [reply, says] of [
    [{ status: 503, json: {} }, 'The code could not be sent. Try again later.'],
    [{ status: 500, json: {} }, 'Something went wrong. Try again.'],
    ['lost', 'Something went wrong. Try again.'],
  ] as const) {
    const answer = held(reply);
    replies.code = () => answer.answer;
    await send.focus();
    await page.keyboard.press('Enter');
    await expect(send).toHaveText('Sending code…');
    await expect(notice).toBeHidden();
    answer.give();
    await expect(notice).toHaveText(says);
    await expect(send).toBeFocused();
    await expect(send).toHaveText('Sign in');
    await expect(page.locator('#account-code-step')).toBeHidden();
  }
  expect(
    await page.evaluate(() => [
      ...(window as unknown as { drawn: Set<string> }).drawn,
    ]),
  ).toEqual(['Sign in', 'Sending code…']);
  replies.code = () => ({ json: { success: true } });
  await send.click();
  await expect(otp).toBeFocused();
  expect(codes).toHaveLength(4);
});

test('a limit says when to try again only when the answer does, and names the codes only for a code asked for', async ({
  browser,
}) => {
  const { page, replies, send, otp, notice } = await simulatedSignIn(browser);
  await page.clock.install();
  const limit = (headers: Record<string, string>) => ({
    status: 429,
    headers,
    json: {},
  });
  const CODES = 'Too many codes were requested. ';
  for (const [headers, when] of [
    [{ 'Retry-After': '720' }, 'Try again in 12 min.'],
    [{ 'X-Retry-After': '3600' }, 'Try again in 1 h.'],
    [{}, 'Try again later.'],
    [{ 'Retry-After': 'soon', 'X-Retry-After': '0' }, 'Try again later.'],
  ] as const) {
    // Another address each time, as a limit holds its own.
    await page.locator('#account-email').fill(`${when.length}${ADDRESS}`);
    replies.code = () => limit(headers);
    await send.click();
    await expect(notice).toHaveText(CODES + when);
    if (when === 'Try again later.')
      await expect(send).not.toHaveAttribute('aria-disabled');
    else await expect(send).toHaveAttribute('aria-disabled', 'true');
    await expect(send).toBeFocused();
  }
  replies.code = () => ({ json: { success: true } });
  await send.click();
  // By itself, then by Enter.
  for (const [headers, when] of [
    [{}, 'Try again later.'],
    [{ 'X-Retry-After': '90' }, 'Try again in 90s.'],
  ] as const) {
    replies.signIn = () => limit(headers);
    if (when === 'Try again later.') await otp.fill('123456');
    else {
      await page.clock.runFor(REPEAT_MS);
      await page.keyboard.press('Enter');
    }
    await expect(notice).toHaveText(`Too many attempts. ${when}`);
    await expect(otp).toBeFocused();
    await expect(otp).toHaveValue('123456');
  }
  replies.code = () => limit({});
  await page.locator('#account-resend').click();
  await expect(notice).toHaveText(`${CODES}Try again later.`);
});

for (const { language, width, says, refused, dismiss } of [
  {
    language: 'pt-BR',
    width: 320,
    says: 'Você saiu. Suas rotas continuam neste aparelho.',
    refused: 'Algo deu errado. Tente de novo.',
    dismiss: 'Dispensar aviso',
  },
  {
    language: 'en-US',
    width: 1280,
    says: 'Signed out. Your routes stay on this device.',
    refused: 'Something went wrong. Try again.',
    dismiss: 'Dismiss notification',
  },
])
  test(`signing out says so in the snackbar, moving nothing, only then and until another sign-in starts (${language}, ${width} px)`, async ({
    browser,
  }) => {
    const { page, replies, send, notice, otp } = await simulatedSignIn(
      browser,
      {
        language,
        viewport: { width, height: 640 },
      },
    );
    // Signed in as far as the device knows: no answer ends the session.
    await page.route(`**${SYNC_PATH}**`, (route) =>
      route.fulfill({ status: 503, json: {} }),
    );
    const bar = page.locator('#snackbar .snackbar-bar');
    await expect(send).toBeVisible();
    await expect(bar).toHaveCount(0);
    const place = () => page.locator('#account-email').boundingBox();
    const before = await place();
    const leave = async () => {
      await putRows(page, {}, { active: true, email: ADDRESS });
      await page.reload();
      await taken(page);
      await page.locator('#account-sign-out').click();
      await expect(page.locator('#account-out')).toBeVisible();
      await expect(bar).toBeVisible();
    };
    await leave();
    await expect(bar.locator('.snackbar-message')).toHaveText(says);
    await expect(page.locator('#account-status')).toHaveText('');
    expect(await place()).toEqual(before);
    expect(await layoutProblems(page)).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    // Its × takes it away.
    await page.getByRole('button', { name: dismiss }).click();
    await expect(bar).toHaveCount(0);
    expect(await place()).toEqual(before);
    // Another sign-in takes it away too, and the code's step never shows it.
    await leave();
    replies.code = () => ({ status: 500, json: {} });
    await send.click();
    await expect(notice).toHaveText(refused);
    replies.code = () => ({ json: { success: true } });
    await send.click();
    await expect(otp).toBeVisible();
    await expect(notice).not.toHaveText(says);
    // Nor a reload or an area change, with no sign-out.
    await page.reload();
    await taken(page);
    await page.locator('#nav-saved').click();
    await page.locator('#nav-account').click();
    await expect(send).toBeVisible();
    await expect(bar).toHaveCount(0);
  });

test("Turnstile's check stays passed while its code is sent, and checks again only for another code, each with a pass of its own", async ({
  browser,
}) => {
  const { page, replies, codes, send, otp, notice } =
    await simulatedSignIn(browser);
  const widget = page.locator('#account-out-check .turnstile-stub');
  const checked = async (state: string, checks: number) => {
    await expect(widget).toHaveAttribute('data-state', state);
    await expect(widget).toHaveAttribute('data-checks', String(checks));
  };
  // A pass names its check, so one used twice would show.
  await page.evaluate(() => {
    const { turnstile } = window as unknown as {
      turnstile: {
        widgets: Record<string, { options: { callback(token: string): void } }>;
      };
    };
    let given = 1;
    for (const { options } of Object.values(turnstile.widgets)) {
      const callback = options.callback.bind(options);
      options.callback = () => callback(`pass ${++given}`);
    }
  });
  const passes: (string | undefined)[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('/send-verification-otp'))
      passes.push(request.headers()['x-captcha-response']);
  });
  await checked('success', 1);
  const failure = held({ status: 500, json: {} });
  replies.code = () => failure.answer;
  await send.click();
  await expect(send).toHaveText('Sending code…');
  await page.waitForTimeout(300);
  await checked('success', 1);
  failure.give();
  // Its pass was used: the check runs again, for the next try.
  await expect(notice).toBeVisible();
  await checked('success', 2);
  const success = held({ json: { success: true } });
  replies.code = () => success.answer;
  await send.click();
  await expect(send).toHaveText('Sending code…');
  await checked('success', 2);
  success.give();
  await expect(otp).toBeVisible();
  await checked('success', 2);
  expect(codes).toHaveLength(2);
  expect(new Set(passes).size).toBe(2);
});

test('a check that has to run again is waited for, and said, before another code is sent', async ({
  browser,
}) => {
  const { page, replies, codes, send, otp, notice, verify } =
    await simulatedSignIn(browser, { challenge: true });
  const widget = page.locator('#account-out-check .turnstile-stub');
  await verify.click();
  await expect(widget).toHaveAttribute('data-state', 'success');
  replies.code = () => ({ status: 503, json: {} });
  await send.click();
  await expect(notice).toBeVisible();
  await expect(widget).toHaveAttribute('data-state', 'verifying');
  await expect(send).not.toHaveAttribute('aria-disabled');
  replies.code = () => ({ json: { success: true } });
  await send.click();
  await expect(send).toHaveText('Wait for the check…');
  await page.waitForTimeout(300);
  expect(codes).toHaveLength(1);
  await verify.click();
  await expect(otp).toBeVisible();
  expect(codes).toHaveLength(2);
});

test('each control of the sign-in is off while a request runs, for double taps and Enter held alike', async ({
  browser,
}) => {
  const { page, replies, codes, signIns, send, otp, resend } =
    await simulatedSignIn(browser, {
      viewport: { width: 320, height: 568 },
      touch: true,
    });
  const look = (button: Locator) =>
    button.evaluate((e) => {
      const style = getComputedStyle(e);
      return {
        off: e.getAttribute('aria-disabled') === 'true',
        color: style.color,
        background: style.backgroundColor,
      };
    });
  const off = {
    off: true,
    color: 'rgb(88, 102, 115)',
    background: 'rgb(232, 237, 241)',
  };
  // New code has no box, held or not.
  const offAgain = { ...off, background: 'rgba(0, 0, 0, 0)' };
  expect((await look(send)).off).toBe(false);
  const enters = async () => {
    await page.keyboard.down('Enter');
    for (let i = 0; i < 4; i++) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
  };
  const codeSent = held({ json: { success: true } });
  replies.code = () => codeSent.answer;
  await page.locator('#account-email').focus();
  await enters();
  await expect(send).toHaveText('Sending code…');
  expect(await look(send)).toEqual(off);
  await send.dblclick({ force: true });
  codeSent.give();
  await expect(otp).toBeFocused();
  expect(codes).toHaveLength(1);

  // The whole code goes by itself; Enter, held down, sends nothing more.
  const checked = held({ status: 400, json: { code: 'INVALID_OTP' } });
  replies.signIn = () => checked.answer;
  const on = await look(resend);
  expect(on.off).toBe(false);
  await otp.fill('123456');
  await enters();
  // New code, which would end the code being checked, says what goes on.
  await expect(resend).toHaveText('Signing in…');
  await expect(page.locator('#account-progress')).toHaveText('Signing in…');
  expect(await look(resend)).toEqual(offAgain);
  await resend.dblclick({ force: true });
  await page.mouse.move(0, 0);
  checked.give();
  await expect(otp).toBeFocused();
  await expect(resend).toHaveText('New code');
  expect(await look(resend)).toEqual(on);
  expect(signIns).toHaveLength(1);
  expect(codes).toHaveLength(1);

  const again = held({ json: { success: true } });
  replies.code = () => again.answer;
  await resend.dblclick();
  expect(await look(resend)).toEqual(offAgain);
  await otp.focus();
  await enters();
  await page.mouse.move(0, 0);
  again.give();
  await expect(noticeOf(page)).toHaveText('Code sent.');
  expect(await look(resend)).toEqual(on);
  expect(codes).toHaveLength(2);
  expect(signIns).toHaveLength(1);
});

test('a limit with a time holds its button until then, for its address only, and lets another be typed', async ({
  browser,
}) => {
  const { page, replies, codes, send, otp, notice } =
    await simulatedSignIn(browser);
  await page.clock.install();
  const email = page.locator('#account-email');
  replies.code = () => ({
    status: 429,
    headers: { 'Retry-After': '600' },
    json: {},
  });
  await send.click();
  await expect(notice).toHaveText(
    'Too many codes were requested. Try again in 10 min.',
  );
  await expect(send).toHaveAttribute('aria-disabled', 'true');
  // Dismissing the notice does not end the limit.
  await page.getByRole('button', { name: 'Dismiss notification' }).click();
  await expect(notice).toHaveCount(0);
  await expect(send).toHaveAttribute('aria-disabled', 'true');
  await expect(send).toBeFocused();
  // A tap meanwhile asks nothing and says the time left, also after
  // another area, which says nothing by itself.
  await page.clock.runFor(5 * 60_000);
  await send.click({ force: true });
  await expect(notice).toHaveText(/Try again in 5 min\.$/);
  await page.locator('#nav-saved').click();
  await page.locator('#nav-account').click();
  await page.clock.runFor(10_000);
  await expect(notice).toHaveCount(0);
  await expect(send).toHaveAttribute('aria-disabled', 'true');
  await send.click({ force: true });
  await expect(notice).toHaveText(/Try again in 5 min\.$/);
  // Another address is free; the first one again is not.
  await email.fill('outra@example.com');
  await expect(notice).toBeHidden();
  await expect(send).not.toHaveAttribute('aria-disabled');
  await email.fill(ADDRESS);
  await expect(send).toHaveAttribute('aria-disabled', 'true');
  await email.press('Enter');
  await expect(notice).toHaveText(/Try again in 5 min\.$/);
  expect(codes).toHaveLength(1);
  // Its time up, the button is back by itself and the error gone.
  await page.clock.runFor(5 * 60_000);
  await expect(send).not.toHaveAttribute('aria-disabled');
  await expect(notice).toBeHidden();
  replies.code = () => ({ json: { success: true } });
  await send.click();
  await page.clock.runFor(100);
  await expect(otp).toBeVisible();
  expect(codes).toHaveLength(2);
});

test('a wrong code is typed over with nothing selected, one spent stays as it is', async ({
  browser,
}) => {
  const { page, replies, signIns, send, otp, notice } =
    await simulatedSignIn(browser);
  await page.clock.install();
  await send.click();
  await otp.fill('123456');
  await expect(notice).toHaveText('Wrong code. Check it and try again.');
  await expect(otp).toBeFocused();
  await expect(otp).toHaveAttribute('aria-invalid', 'true');
  // Dismissing it leaves the code ready to type over.
  await page.getByRole('button', { name: 'Dismiss notification' }).click();
  await expect(notice).toHaveCount(0);
  await expect(otp).toBeFocused();
  expect(
    await otp.evaluate((input: HTMLInputElement) => [
      input.selectionStart,
      input.selectionEnd,
    ]),
  ).toEqual([6, 6]);
  for (const [entered, code, says] of [
    ['654321', 'OTP_EXPIRED', 'This code has expired. Ask for a new one.'],
    ['654322', 'TOO_MANY_ATTEMPTS', 'Too many tries. Ask for a new code.'],
  ]) {
    replies.signIn = () => ({ status: 403, json: { code } });
    await page.keyboard.type(entered);
    await expect(notice).toHaveText(says);
    await expect(otp).toBeFocused();
    await expect(otp).toHaveValue(entered);
    await expect(otp).not.toHaveAttribute('aria-invalid');
  }
  expect(signIns).toEqual(['123456', '654321', '654322']);
});

/** Sets the focused field at once, as a browser's or the system's own
 * suggestion does. */
const fillIn = (page: Page, code = '012345') =>
  page.locator(':focus').evaluate((input: HTMLInputElement, value) => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value',
    )!.set!.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, code);
/** A code as an email may give it to a copy, with what comes around it: the
 * spaces and line breaks of a selection, no-break, thin and zero-width ones
 * included. */
const PASTED = [
  '012345',
  '012 345',
  '012\u00a0345',
  ' 0 1 2 3 4 5 ',
  '012\u202f345\n',
  '012 345 678',
  '\n\n012345\n\n',
  '\r\n 012345\r\n',
  '\u00a0012345\u00a0',
  '\ufeff\u200b012345\u200b',
  '012-345',
  '012345 is your Nautavo verification code',
  'It expires in 10 minutes: 012345.',
];
for (const { language, width, height, deleting } of [
  { language: 'pt-BR', width: 320, height: 568, deleting: false },
  { language: 'en-US', width: 320, height: 568, deleting: false },
  { language: 'pt-BR', width: 360, height: 560, deleting: false },
  { language: 'pt-BR', width: 390, height: 664, deleting: false },
  { language: 'en-US', width: 430, height: 932, deleting: false },
  { language: 'pt-BR', width: 1280, height: 800, deleting: false },
  { language: 'en-US', width: 320, height: 568, deleting: true },
  { language: 'pt-BR', width: 1280, height: 800, deleting: true },
] as const)
  test(`the step of the code has its boxes and only the buttons it needs, all in view (the ${deleting ? 'deletion' : 'sign-in'}, ${language}, ${width}x${height})`, async ({
    browser,
  }) => {
    const pt = language === 'pt-BR';
    const options = { language, viewport: { width, height } };
    if (deleting) {
      const { page } = await signedInDevice(browser, options);
      await askForDeletion(page);
      const sheet = page.locator('#account-delete-3');
      await expect(sheet.getByRole('button')).toHaveText([
        pt ? /^Novo código em \d+s$/ : /^New code in \d+s$/,
        pt ? 'Cancelar' : 'Cancel',
      ]);
      // Alone, Cancel is as wide as what is over it.
      const [cancel, resend, field] = await Promise.all(
        ['.account-delete-cancel', '#account-delete-resend', '.code-field'].map(
          async (one) => (await sheet.locator(one).boundingBox())!,
        ),
      );
      expect([cancel.x, cancel.width]).toEqual([field.x, field.width]);
      expect([resend.x, resend.width]).toEqual([field.x, field.width]);
      expect(cancel.height).toBe(48);
      expect(cancel.y + cancel.height).toBeLessThanOrEqual(height);
      expect(await layoutProblems(page)).toEqual([]);
      return;
    }
    const { page, send, otp, resend, notice } = await simulatedSignIn(
      browser,
      options,
    );
    await send.click();
    await expect(otp).toBeFocused();
    await expect(otp).toHaveAccessibleName(
      pt
        ? 'Digite o código que enviamos para seu e-mail'
        : 'Enter the code we sent to your email',
    );
    const form = page.locator('#account-code-step');
    await expect(form.getByRole('button')).toHaveText([
      new RegExp(ADDRESS),
      pt ? 'Novo código' : 'New code',
    ]);
    await expect(form).not.toContainText(/confirm|colar|paste/i);
    /** Px between New code and the navigation bar under it on a phone, or the
     * window's end, the page as it stands. */
    const room = async () => {
      const button = (await resend.boundingBox())!,
        bar = (await page.locator('#app-nav').boundingBox())!;
      const end = width < 760 ? bar.y : height;
      return end - button.y - button.height;
    };
    const space = await room();
    expect(space).toBeGreaterThanOrEqual(4);
    expect((await resend.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await layoutProblems(page)).toEqual([]);
    // Nothing moves once a code is refused.
    await otp.fill('123456');
    await expect(notice).toHaveText(
      pt
        ? 'Código incorreto. Confira e tente de novo.'
        : 'Wrong code. Check it and try again.',
    );
    expect(await room()).toBe(space);
  });

/** Pastes each of them in `otp`, which keeps the six digits, in an empty field
 * and over the first digit of a whole code. */
async function pasteCodes(page: Page, otp: Locator) {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  for (const pasted of PASTED) {
    await page.evaluate((text) => navigator.clipboard.writeText(text), pasted);
    for (const before of ['', '987654']) {
      await otp.fill(before);
      await otp.press('Home');
      await otp.press('ControlOrMeta+V');
      await expect(otp, JSON.stringify(pasted)).toHaveValue('012345');
      expect((await boxesOf(otp)).digits).toEqual(drawn('012345'));
    }
  }
}

test('a code pasted with spaces keeps its six digits and signs in once', async ({
  browser,
}) => {
  const { page, replies, signIns, send, otp, notice } =
    await simulatedSignIn(browser);
  const checked = held({ status: 400, json: { code: 'INVALID_OTP' } });
  replies.signIn = () => checked.answer;
  await send.click();
  await pasteCodes(page, otp);
  // As typed, no more than six.
  await page.keyboard.type('9');
  await expect(otp).toHaveValue('012345');
  checked.give();
  // An ambiguous paste may already have shown its own notice.
  await expect(
    notice.filter({ hasText: /^Wrong code\. Check it and try again\.$/ }),
  ).toBeVisible();
  // Five digits are still no code.
  await otp.fill('01a 345');
  await otp.press('Enter');
  await expect(notice).toHaveText('Enter the 6-digit code.');
  expect(signIns).toEqual(['012345']);
});

for (const { how, enter } of [
  {
    how: 'typed',
    enter: (page: Page) => page.keyboard.type('012345'),
  },
  {
    how: 'pasted',
    enter: async (page: Page) => {
      await page
        .context()
        .grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.evaluate(() => navigator.clipboard.writeText('012 345'));
      await page.keyboard.press('ControlOrMeta+V');
    },
  },
  { how: 'suggested by the system', enter: (page: Page) => fillIn(page) },
])
  test(`a code ${how} signs in by itself, and one the server said is wrong is refused here until another is sent`, async ({
    browser,
  }) => {
    const { page, replies, codes, signIns, send, otp, resend, notice } =
      await simulatedSignIn(browser);
    await page.clock.install();
    const WRONG = 'Wrong code. Check it and try again.';
    const dismiss = page.getByRole('button', { name: 'Dismiss notification' });
    await send.click();
    await expect(otp).toBeFocused();
    await enter(page);
    await expect(notice).toHaveText(WRONG);
    expect(signIns).toEqual(['012345']);
    // Enter or the same code again, however it comes: said at once, unsent.
    for (const again of [
      () => page.keyboard.press('Enter'),
      () => page.keyboard.type('012345'),
      async () => {
        await otp.fill('');
        await enter(page);
      },
    ]) {
      await dismiss.click();
      await expect(notice).toHaveCount(0);
      await page.clock.runFor(REPEAT_MS);
      await again();
      await expect(notice).toHaveText(WRONG);
      await expect(otp).toHaveValue('012345');
      await expect(otp).toHaveAttribute('aria-invalid', 'true');
      await expect(otp).toBeFocused();
      expect(signIns).toHaveLength(1);
    }
    // Another one goes, and both are known then.
    await otp.fill('');
    await page.keyboard.type('543210');
    await expect.poll(() => signIns).toEqual(['012345', '543210']);
    await expect(otp).toHaveAttribute('aria-invalid', 'true');
    await page.keyboard.type('012345');
    await expect(otp).toHaveAttribute('aria-invalid', 'true');
    expect(signIns).toHaveLength(2);
    // Another code sent may be any of them.
    replies.signIn = () => ({ status: 500, json: {} });
    await page.clock.fastForward(61_000);
    await resend.click();
    await expect(notice).toHaveText('Code sent.');
    await expect(otp).toHaveValue('');
    await otp.focus();
    await enter(page);
    await expect.poll(() => signIns).toEqual(['012345', '543210', '012345']);
    expect(codes).toHaveLength(2);
  });

test('a code entered during another request goes once that one fails, never beside it nor after a new code is sent', async ({
  browser,
}) => {
  const { page, replies, signIns, send, otp, resend, notice } =
    await simulatedSignIn(browser);
  await page.clock.install();
  const first = held({ status: 400, json: { code: 'INVALID_OTP' } });
  const second = held({ status: 400, json: { code: 'INVALID_OTP' } });
  replies.signIn = () => (signIns.length > 1 ? second.answer : first.answer);
  await send.click();
  await expect(otp).toBeFocused();
  await page.keyboard.type('012344');
  await expect(resend).toHaveText('Signing in…');
  await page.keyboard.press('Backspace');
  await page.keyboard.type('5');
  await page.keyboard.press('Enter');
  expect(signIns).toEqual(['012344']);
  first.give();
  await expect.poll(() => signIns).toEqual(['012344', '012345']);
  await expect(otp).toHaveValue('012345');
  await expect(otp).not.toHaveAttribute('aria-invalid');
  // Changed again and left short, it waits for nothing.
  await page.keyboard.press('Backspace');
  await page.keyboard.type('6');
  await page.keyboard.press('Backspace');
  second.give();
  await expect(notice).toHaveText('Wrong code. Check it and try again.');
  await expect(otp).toHaveValue('01234');
  await expect(otp).not.toHaveAttribute('aria-invalid');
  expect(signIns).toHaveLength(2);

  // New code asked for: refused, the code typed meanwhile still goes.
  await page.clock.fastForward(61_000);
  const failed = held({ status: 503, json: {} });
  replies.code = () => failed.answer;
  await resend.click();
  await otp.fill('678901');
  await expect(resend).toHaveText('Sending code…');
  expect(signIns).toHaveLength(2);
  failed.give();
  await expect.poll(() => signIns).toEqual(['012344', '012345', '678901']);
  await expect(resend).not.toHaveAttribute('aria-disabled');
  // Sent, it is of the last code, and goes from the field.
  const sentNow = held({ json: { success: true } });
  replies.code = () => sentNow.answer;
  await resend.click();
  await otp.fill('111111');
  sentNow.give();
  await expect(notice).toHaveText('Code sent.');
  await expect(otp).toHaveValue('');
  expect(signIns).toHaveLength(3);
});

test('a limit on signing in is said at the sixth digit, which sends nothing then nor by itself later', async ({
  browser,
}) => {
  const { page, replies, signIns, send, otp, resend, notice } =
    await simulatedSignIn(browser);
  await page.clock.install();
  replies.signIn = () => ({
    status: 429,
    headers: { 'X-Retry-After': '900' },
    json: {},
  });
  await send.click();
  await otp.fill('012345');
  await expect(notice).toHaveText('Too many attempts. Try again in 15 min.');
  await page.clock.fastForward(61_000);
  await resend.click();
  await expect(notice).toHaveText('Code sent.');
  await otp.fill('543210');
  await expect(notice).toHaveText(
    /^Too many attempts\. Try again in \d+ min\.$/,
  );
  await page.clock.fastForward(900_000);
  await expect(notice).toHaveCount(0);
  expect(signIns).toEqual(['012345']);
  await otp.press('Enter');
  await expect.poll(() => signIns).toEqual(['012345', '543210']);
});

test('a wrong code is remembered for its address and the last code sent to it only', async ({
  browser,
}) => {
  const { page, replies, signIns, send, otp, notice } =
    await simulatedSignIn(browser);
  await page.clock.install();
  replies.code = () => SENT;
  const email = page.locator('#account-email');
  const to = async (address: string) => {
    await page.locator('#account-edit-email').click();
    await email.fill(address);
    await send.click();
    await expect(otp).toBeFocused();
  };
  await send.click();
  await otp.fill('111111');
  await expect(otp).toHaveAttribute('aria-invalid', 'true');
  // Back to the same address within the minute: its code is the same.
  await to(ADDRESS);
  await expect(otp).toHaveValue('');
  await otp.fill('111111');
  await expect(otp).toHaveAttribute('aria-invalid', 'true');
  await expect(notice).toHaveText('Wrong code. Check it and try again.');
  expect(signIns).toEqual(['111111']);
  // Another address has a code of its own.
  await to(`other-${ADDRESS}`);
  await otp.fill('111111');
  await expect.poll(() => signIns).toHaveLength(2);
  await expect(otp).toHaveAttribute('aria-invalid', 'true');
  // Sent from elsewhere meanwhile, as only the server knows.
  await page.clock.fastForward(61_000);
  replies.code = () => tooSoon(50);
  await to(`other-${ADDRESS}`);
  await otp.fill('111111');
  await expect.poll(() => signIns).toHaveLength(3);
  await expect(otp).toHaveAttribute('aria-invalid', 'true');
  // The same, told to New code.
  await page.clock.fastForward(61_000);
  await page.locator('#account-resend').click();
  await expect(notice).toHaveText(
    'A code was sent to this email less than a minute ago.',
  );
  await page.clock.runFor(REPEAT_MS);
  await otp.fill('');
  await otp.fill('111111');
  await expect.poll(() => signIns).toHaveLength(4);
  // Nothing of it outlives the page.
  expect(
    await page.evaluate(() =>
      JSON.stringify([{ ...localStorage }, { ...sessionStorage }]),
    ),
  ).not.toContain('111111');
});

const paste = async (page: Page, text: string) => {
  await page.evaluate((copied) => navigator.clipboard.writeText(copied), text);
  await page.keyboard.press('ControlOrMeta+V');
};
test('a text with more than one code, or a longer number, fills the field and waits to be checked', async ({
  browser,
}) => {
  const { page, signIns, send, otp, resend, notice } =
    await simulatedSignIn(browser);
  await page.clock.install();
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const CHECK = 'Check the code and type it again.';
  await send.click();
  for (const [how, enter] of [
    ['two codes', () => paste(page, '012345 987654')],
    ['two codes in groups', () => paste(page, '012 345 / 987 654')],
    ['seven digits', () => paste(page, '0123456')],
    ['a phone number', () => paste(page, '01234567890')],
    ['a phone number in groups', () => paste(page, '01234 012345')],
    ['a code and a phone number', () => paste(page, '012345, 5551234567')],
    [
      'a suggestion typed as one text',
      () => page.keyboard.insertText('0123456'),
    ],
    ['a suggestion set at once', () => fillIn(page, '0123456')],
    ['a time set at once', () => fillIn(page, '01:23:45')],
    [
      'a paste after digits typed',
      async () => {
        await page.keyboard.type('0123');
        await paste(page, '4567');
      },
    ],
    [
      'a paste after digits typed that ends a run of six',
      async () => {
        await page.keyboard.type('0123');
        await paste(page, '45 67');
      },
    ],
  ] as const) {
    await otp.focus();
    await enter();
    await expect(otp, how).toHaveValue('012345');
    await expect(notice, how).toHaveText(CHECK);
    await expect(otp).toBeFocused();
    await page.clock.runFor(REPEAT_MS);
    expect(signIns, how).toEqual([]);
    await resend.click();
    await expect(otp).toHaveValue('');
    await expect(notice).toHaveText('Code sent.');
  }
  // Pasted again once its notice went, it says so again.
  await otp.focus();
  for (let i = 0; i < 2; i++) {
    await paste(page, '012345 987654');
    await expect(notice).toHaveText(CHECK);
    await page.getByRole('button', { name: 'Dismiss notification' }).click();
    await expect(notice).toHaveCount(0);
    await page.clock.runFor(REPEAT_MS);
  }
  await otp.fill('');
  // Checked, each of these sends it.
  for (const [how, checked, code] of [
    ['typed again', () => page.keyboard.type('012345'), '012345'],
    ['another one typed', () => page.keyboard.type('765432'), '765432'],
    ['Enter', () => page.keyboard.press('Enter'), '012345'],
    [
      'a digit corrected',
      async () => {
        await page.keyboard.press('Home');
        await page.keyboard.type('9');
      },
      '912345',
    ],
  ] as const) {
    signIns.length = 0;
    await otp.focus();
    await paste(page, '012345 987654');
    await expect(notice, how).toHaveText(CHECK);
    await checked();
    await expect.poll(() => signIns, how).toEqual([code]);
    await expect(otp).toHaveAttribute('aria-invalid', 'true');
    await resend.click();
    await expect(otp).toHaveValue('');
  }
});

for (const { language, UNCHECKED } of [
  {
    language: 'en-US',
    UNCHECKED:
      'Could not check the code. Check your connection and type it again.',
  },
  {
    language: 'pt-BR',
    UNCHECKED:
      'Não foi possível verificar o código. Confira a conexão e digite-o de novo.',
  },
] as const)
  test(`a connection lost or a failing server keeps the code, no wrong one, sent again only when entered again (${language})`, async ({
    browser,
  }) => {
    const { page, replies, signIns, send, otp, resend, notice } =
      await simulatedSignIn(browser, {
        language,
        viewport: { width: 320, height: 568 },
      });
    await page.clock.install();
    await send.click();
    await expect(otp).toBeFocused();
    await page
      .context()
      .grantPermissions(['clipboard-read', 'clipboard-write']);
    for (const [how, reply] of [
      ['lost', 'lost'],
      ['500', { status: 500, json: {} }],
      ['502', { status: 502, contentType: 'text/html', body: '<h1>Bad</h1>' }],
      ['503', { status: 503, json: {}, headers: { 'Retry-After': '120' } }],
    ] as const) {
      signIns.length = 0;
      replies.signIn = () => reply;
      // Still, so no press is late for the machine's own slowness.
      await pauseClock(page);
      for (const [i, enter] of [
        () => otp.fill('012345'),
        () => page.keyboard.press('Enter'),
        // As the notice asks.
        () => page.keyboard.type('012345'),
        () => paste(page, '012345'),
        () => fillIn(page),
      ].entries()) {
        await enter();
        // By that alone, before any Enter.
        await expect.poll(() => signIns.length, how).toBe(i + 1);
        // Pressed again just after: Enter past the sixth digit or held down,
        // still the press before them.
        for (let again = 0; again < 3; again++) {
          await expect(notice, how).toHaveText(UNCHECKED);
          await expect(resend, how).not.toHaveAttribute('aria-disabled');
          await page.clock.runFor(REPEAT_MS - 1);
          await page.keyboard.press('Enter');
        }
        await expect(otp, how).toHaveValue('012345');
        await expect(otp, how).not.toHaveAttribute('aria-invalid');
        await expect(otp, how).toBeFocused();
        expect(await layoutProblems(page)).toEqual([]);
        expect(signIns, how).toEqual(Array(i + 1).fill('012345'));
        await page.clock.runFor(REPEAT_MS);
      }
      // Typed whole again, it is no repeat, however soon.
      await page.keyboard.type('012345');
      await expect.poll(() => signIns.length, how).toBe(6);
      await expect(notice, how).toHaveText(UNCHECKED);
      // Nothing goes by itself later, nor as the connection comes back.
      await page.evaluate(() => window.dispatchEvent(new Event('online')));
      await page.clock.runFor(180_000);
      expect(signIns, how).toHaveLength(6);
      await page.clock.resume();
      await resend.click();
      await expect(otp).toHaveValue('');
      await otp.focus();
    }
  });

/** Enters `code` as keyboards do: by keys, or composing each digit or all of
 * them, committed as they end. */
const KEYBOARDS = ['by keys', 'digit by digit', 'as one composition'] as const;
async function typeAs(
  page: Page,
  how: (typeof KEYBOARDS)[number],
  code: string,
) {
  if (how === 'by keys') return page.keyboard.type(code);
  const keyboard = await page.context().newCDPSession(page);
  const compose = (text: string) =>
    keyboard.send('Input.imeSetComposition', {
      text,
      selectionStart: text.length,
      selectionEnd: text.length,
    });
  const commit = (text: string) => keyboard.send('Input.insertText', { text });
  if (how === 'digit by digit')
    for (const digit of code) {
      await compose(digit);
      await commit(digit);
    }
  else {
    for (let i = 1; i <= code.length; i++) await compose(code.slice(0, i));
    await commit(code);
  }
}
for (const how of ['by keys', 'digit by digit'] as const)
  for (const { typed, from, refusedCode } of [
    { typed: '59', from: 2, refusedCode: '116088' },
    { typed: '115988', from: 0, refusedCode: '116088' },
    { typed: '115988', from: 0, refusedCode: '775988' },
  ])
    test(`${typed} typed from box ${from + 1} of the wrong ${refusedCode} is one try, whole (${how})`, async ({
      browser,
    }) => {
      const { page, signIns, send, otp } = await simulatedSignIn(browser);
      await send.click();
      await expect(otp).toBeFocused();
      await page.keyboard.type(refusedCode);
      await expect(otp).toHaveAttribute('aria-invalid', 'true');
      const box = (await otp.locator('~ .code-box').nth(from).boundingBox())!;
      await page.mouse.click(box.x + 10, box.y + 10);
      for (const digit of typed) {
        await typeAs(page, how, digit);
        await page.waitForTimeout(250);
      }
      const code = '115988';
      await expect(otp).toHaveValue(code);
      await expect.poll(() => signIns).toEqual([refusedCode, code]);
      await expect(otp).toHaveAttribute('aria-invalid', 'true');
      await page.waitForTimeout(1200);
      expect(signIns).toHaveLength(2);
    });

test('a code corrected as it signs in says nothing once signed in', async ({
  browser,
}) => {
  const page = await device(browser);
  await mockTurnstile(page);
  await page.reload();
  await openSignIn(page);
  await page.locator('#account-email').fill(ADDRESS);
  await page.locator('#account-send').click();
  const otp = page.locator('#account-otp');
  await expect(otp).toBeFocused();
  await hearSnackbar(page);
  let answer = () => {};
  const asked = new Promise<void>((resolve) => (answer = resolve));
  let signIns = 0;
  await page.route(SIGN_IN_PATH, async (route) => {
    signIns++;
    await asked;
    await route.fallback();
  });
  await page.keyboard.type(lastCode());
  await expect.poll(() => signIns).toBe(1);
  await otp.press('Home');
  await page.keyboard.type(lastCode().startsWith('9') ? '8' : '9');
  answer();
  await expect(page.locator('#account-in')).toBeVisible();
  await page.waitForTimeout(1500);
  expect(await heard(page, 'Enter the 6-digit code.')).toEqual([]);
  expect(signIns).toBe(1);
});

test('a digit corrected in the middle waits for others, and is dropped with its code', async ({
  browser,
}) => {
  const { page, signIns, send, otp, resend, notice } =
    await simulatedSignIn(browser);
  await page.clock.install();
  await send.click();
  await expect(otp).toBeFocused();
  await page.keyboard.type('116088');
  await expect(otp).toHaveAttribute('aria-invalid', 'true');
  const correct = async (digit: string) => {
    await otp.press('Home');
    await page.keyboard.type(digit);
  };
  await pauseClock(page);
  await correct('2');
  await page.clock.runFor(900);
  expect(signIns).toHaveLength(1);
  // Enter does not wait.
  await page.keyboard.press('Enter');
  await expect.poll(() => signIns).toEqual(['116088', '216088']);
  await expect(otp).toHaveAttribute('aria-invalid', 'true');
  await correct('3');
  await page.clock.runFor(1000);
  await expect.poll(() => signIns).toHaveLength(3);
  await expect(otp).toHaveAttribute('aria-invalid', 'true');
  // Another code sent, or another email: it goes with the field.
  await correct('4');
  await resend.click();
  await page.clock.runFor(500);
  await expect(notice).toHaveText('Code sent.');
  await expect(otp).toHaveValue('');
  await page.clock.runFor(2000);
  expect(signIns).toEqual(['116088', '216088', '316088']);
});

for (const why of ['lost connection', 'paste in doubt', 'limit'] as const)
  for (const how of KEYBOARDS)
    test(`after a ${why}, what is typed takes the place of the code, and only it is sent (${how})`, async ({
      browser,
    }) => {
      const { page, replies, signIns, send, otp, resend, notice } =
        await simulatedSignIn(browser);
      await page.clock.install();
      await page
        .context()
        .grantPermissions(['clipboard-read', 'clipboard-write']);
      await send.click();
      await expect(otp).toBeFocused();
      const limit = {
        status: 429,
        headers: { 'X-Retry-After': '90' },
        json: {},
      };
      replies.signIn = () => (why === 'limit' ? limit : 'lost');
      const doubt = why === 'paste in doubt';
      await paste(page, doubt ? '512345 987654' : '512345');
      await expect(notice).toBeVisible();
      await expect(notice).toHaveText(
        why === 'limit' ? /^Too many attempts/ : /type it again\.$/,
      );
      await expect(resend).not.toHaveAttribute('aria-disabled');
      await expect(otp).not.toHaveAttribute('aria-invalid');
      const sentNow = doubt ? [] : ['512345'];
      expect(signIns).toEqual(sentNow);
      replies.signIn = () => 'lost';
      await page.clock.fastForward(91_000);
      // The same one, whose first digit is also its last, then another.
      for (const code of ['512345', '765432']) {
        await typeAs(page, how, code);
        await expect(otp).toHaveValue(code);
        sentNow.push(code);
        await expect.poll(() => signIns).toEqual(sentNow);
        // Answered: the notice before it had the same words.
        await expect(resend).not.toHaveAttribute('aria-disabled');
        await expect(notice).toHaveText(/connection and type it again\.$/);
        await page.clock.runFor(REPEAT_MS);
      }
      await page.waitForTimeout(200);
      expect(signIns).toEqual(sentNow);
      // A tap on any box, to bring the keyboard back, changes none of it, with
      // the field left before it or not.
      for (const [box, leave] of [
        [0, true],
        [2, false],
        [5, true],
      ] as const) {
        const { x, y } = (await otp
          .locator('~ .code-box')
          .nth(box)
          .boundingBox())!;
        if (leave) await otp.blur();
        await page.mouse.click(x + 10, y + 10);
        await typeAs(page, how, '765432');
        sentNow.push('765432');
        await expect.poll(() => signIns).toEqual(sentNow);
        // Answered: the notice before it had the same words.
        await expect(resend).not.toHaveAttribute('aria-disabled');
        await expect(notice).toHaveText(/connection and type it again\.$/);
        await expect(otp).toHaveValue('765432');
        await page.clock.runFor(REPEAT_MS);
      }
      // Tapped twice, a box is corrected as in any other code.
      const { x, y } = (await otp.locator('~ .code-box').nth(0).boundingBox())!;
      await page.mouse.click(x + 10, y + 10);
      await page.mouse.click(x + 10, y + 10);
      await typeAs(page, how, '7');
      sentNow.push('765432');
      await expect.poll(() => signIns).toEqual(sentNow);
      await expect(resend).not.toHaveAttribute('aria-disabled');
      await page.clock.runFor(REPEAT_MS);
      // Pasted again at once, it is one press; what is typed next still goes
      // alone.
      await paste(page, '512345');
      await expect.poll(() => signIns).toHaveLength(sentNow.length + 1);
      await expect(resend).not.toHaveAttribute('aria-disabled');
      await paste(page, '512345');
      await typeAs(page, how, '765432');
      await expect
        .poll(() => signIns)
        .toEqual([...sentNow, '512345', '765432']);
    });

test('what is typed too much while a code is checked changes nothing, also sent again by Enter', async ({
  browser,
}) => {
  const { page, replies, signIns, send, otp, notice } =
    await simulatedSignIn(browser);
  await page.clock.install();
  replies.signIn = () => 'lost';
  await send.click();
  await expect(otp).toBeFocused();
  await page.keyboard.type('012345');
  await expect(notice).toHaveText(/type it again\.$/);
  await page.clock.runFor(REPEAT_MS);
  replies.signIn = () => new Promise<never>(() => undefined);
  await page.keyboard.press('Enter');
  await expect.poll(() => signIns).toHaveLength(2);
  await page.keyboard.type('7 a');
  await page.keyboard.insertText('a5');
  await expect(otp).toHaveValue('012345');
  expect(signIns).toEqual(['012345', '012345']);
});

test('a keyboard that ends its composition after a failure sends nothing more', async ({
  browser,
}) => {
  const { page, replies, signIns, send, otp, notice } =
    await simulatedSignIn(browser);
  await page.clock.install();
  await send.click();
  await expect(otp).toBeFocused();
  replies.signIn = () => 'lost';
  const keyboard = await page.context().newCDPSession(page);
  await keyboard.send('Input.imeSetComposition', {
    text: '012345',
    selectionStart: 6,
    selectionEnd: 6,
  });
  await expect(notice).toHaveText(/type it again\.$/);
  await page.clock.runFor(REPEAT_MS);
  await keyboard.send('Input.insertText', { text: '012345' });
  await page.waitForTimeout(300);
  await expect(otp).toHaveValue('012345');
  expect(signIns).toEqual(['012345']);
  await page.keyboard.type('012345');
  await expect.poll(() => signIns).toEqual(['012345', '012345']);
});

test('back in the field after a failure met elsewhere, what is typed takes the place of the code', async ({
  browser,
}) => {
  const { page, replies, signIns, send, otp, resend, notice } =
    await simulatedSignIn(browser);
  await page.clock.install();
  await send.click();
  await expect(otp).toBeFocused();
  await page.keyboard.type('123956');
  await expect(otp).toHaveAttribute('aria-invalid', 'true');
  const lost = held('lost' as const);
  replies.signIn = () => lost.answer;
  const box = (await otp.locator('~ .code-box').nth(3).boundingBox())!;
  await page.mouse.click(box.x + 10, box.y + 10);
  await page.keyboard.type('4');
  await resend.focus();
  lost.give();
  await expect(notice).toHaveText(/connection and type it again/);
  await expect(resend).toBeFocused();
  await page.clock.runFor(REPEAT_MS);
  await page.getByRole('button', { name: 'Dismiss notification' }).click();
  await expect(otp).toBeFocused();
  await page.keyboard.type('123456');
  await expect.poll(() => signIns).toEqual(['123956', '123456', '123456']);
});

for (const [which, keys, typed] of [
  ['last', ['Backspace', '2'], '111112'],
  ['first', ['Home', '2'], '211111'],
] as const)
  test(`a code sent that is over is what is said, not the code with its ${which} digit changed meanwhile`, async ({
    browser,
  }) => {
    const { page, replies, signIns, send, otp, notice } =
      await simulatedSignIn(browser);
    const over = held({ status: 403, json: { code: 'TOO_MANY_ATTEMPTS' } });
    replies.signIn = () => over.answer;
    await page.clock.install();
    await send.click();
    await expect(otp).toBeFocused();
    await page.keyboard.type('111111');
    await expect.poll(() => signIns).toEqual(['111111']);
    for (const key of keys) await page.keyboard.press(key);
    await expect(otp).toHaveValue(typed);
    over.give();
    await expect(notice).toHaveText('Too many tries. Ask for a new code.');
    await page.clock.runFor(1500);
    await page.waitForTimeout(300);
    await expect(notice).toHaveText('Too many tries. Ask for a new code.');
    await expect(otp).toHaveValue(typed);
    expect(signIns).toEqual(['111111']);
  });

test('after a wrong code, the right one signs in by itself', async ({
  browser,
}) => {
  const page = await device(browser);
  await mockTurnstile(page);
  await page.reload();
  await openSignIn(page);
  await page.locator('#account-email').fill(ADDRESS);
  await page.locator('#account-send').click();
  const otp = page.locator('#account-otp');
  await expect(otp).toBeFocused();
  await otp.fill(otherCode());
  await expect(otp).toHaveAttribute('aria-invalid', 'true');
  await otp.fill(lastCode());
  await expect(page.locator('#account-in')).toBeVisible();
});

test('a pasted code is checked once in the deletion too, and one in doubt only when typed again', async ({
  browser,
}) => {
  const { page, asked, replies, confirms, otp, said, notice } =
    await simulatedDeletion(browser);
  const checked = held({ status: 400, json: { code: 'INVALID_OTP' } });
  replies.confirm = () => checked.answer;
  await otp.focus();
  await pasteCodes(page, otp);
  checked.give();
  await expect(said).toHaveText('Wrong code. Check it and try again.');
  expect(confirms).toEqual(['012345']);
  // Two codes, a longer number: in the boxes, not sent.
  for (const doubt of ['512345 987654', '5123459']) {
    await paste(page, doubt);
    await expect(otp).toHaveValue('512345');
    await expect(notice).toHaveText('Check the code and type it again.');
    await expect(said).toBeHidden();
    await expect(otp).not.toHaveAttribute('aria-invalid');
  }
  expect(confirms).toHaveLength(1);
  await page.keyboard.type('512345');
  await expect.poll(() => confirms).toEqual(['012345', '512345']);
  await expect(said).toBeVisible();
  await deletionStepIs(page, 3);
  expect(asked.count(DELETE_PATH)).toBe(0);
});

for (const why of ['sign-in', 'deletion'] as const)
  for (const language of ['en-US', 'pt-BR'] as const)
    test(`the ${why} email in ${language} fits a phone and gives the six digits alone to a click`, async ({
      browser,
    }) => {
      const { html } = await emailOf(why, language);
      const page = await browser.newPage();
      // Images blocked, as an email app may do.
      await page.route('**', (route) => route.abort());
      const selected = () => page.evaluate(() => getSelection()!.toString());
      // As sent, and by an app that keeps only the inline styles.
      for (const styled of [true, false]) {
        await page.setContent(
          styled ? html : html.replace(/<style>[^]*?<\/style>/g, ''),
        );
        const code = page.getByText('012345', { exact: true });
        for (const width of [320, 360, 390, 430, 1280]) {
          await page.setViewportSize({ width, height: 700 });
          expect(
            await page.evaluate(
              () => document.documentElement.scrollWidth - innerWidth,
            ),
            `${width} px, ${styled ? 'styled' : 'inline styles only'}`,
          ).toBeLessThanOrEqual(0);
          // One line, seen without scrolling.
          await expect(code).toHaveCSS('line-height', '48px');
          const box = (await code.boundingBox())!;
          expect(box.height).toBe(48);
          expect(box.y + box.height).toBeLessThan(700);
          for (const clickCount of [2, 3]) {
            await code.click({ clickCount });
            expect(await selected()).toBe('012345');
          }
        }
        await page.locator('h1').click();
        await code.click();
        expect(await selected()).toBe(styled ? '012345' : '');
      }
      await page.close();
    });

test('leaving My account while the check is awaited asks for no code, and the sign-in starts again on return', async ({
  browser,
}) => {
  const { page, codes, send, otp, notice, verify } = await simulatedSignIn(
    browser,
    { challenge: true },
  );
  // Sent from the field: while it waits the focus leaves it, and with it the
  // keyboard over the check.
  await page.locator('#account-email').press('Enter');
  await expect(send).toHaveText('Wait for the check…');
  await expect(send).toBeFocused();
  await page.locator('#nav-plan').click();
  await page.locator('#nav-account').click();
  await expect(send).toHaveText('Sign in');
  await expect(send).not.toHaveAttribute('aria-disabled');
  await expect(notice).toBeHidden();
  await expect(page.locator('#account-email')).toHaveValue(ADDRESS);
  await verify.click();
  expect(codes).toEqual([]);
  await send.click();
  await expect(otp).toBeFocused();
  expect(codes).toEqual([ADDRESS]);
});

test('New code says its steps once whatever the taps, and why it failed', async ({
  browser,
}) => {
  const { page, replies, codes, send, otp, notice } =
    await simulatedSignIn(browser);
  const resend = page.locator('#account-resend');
  await send.click();
  await otp.fill('123');
  const reply = held({ json: { success: true } });
  replies.code = () => reply.answer;
  await resend.click();
  await expect(resend).toHaveText('Sending code…');
  await expect(notice).toHaveCount(0);
  for (let i = 0; i < 3; i++) await resend.click({ force: true });
  reply.give();
  await expect(notice).toHaveText('Code sent.');
  await expect(otp).toHaveValue('');
  expect(codes).toHaveLength(2);
  const refused = held({ status: 500, json: {} });
  replies.code = () => refused.answer;
  await resend.click();
  await expect(resend).toHaveText('Sending code…');
  await expect(notice).toHaveCount(0);
  refused.give();
  await expect(notice).toHaveText('Something went wrong. Try again.');
  await expect(resend).not.toHaveAttribute('aria-disabled');
  await expect(resend).toHaveText('New code');
});

for (const { language, width, touch, deleting } of [
  { language: 'pt-BR', width: 320, touch: true },
  { language: 'en-US', width: 390, touch: true },
  { language: 'pt-BR', width: 1280, touch: false },
].flatMap((each) => [false, true].map((deleting) => ({ ...each, deleting }))))
  test(`New code shows no box but while it is pressed, in the same room whatever it says (the ${deleting ? 'deletion' : 'sign-in'}, ${language}, ${width} px)`, async ({
    browser,
  }) => {
    const options = { language, viewport: { width, height: 700 }, touch };
    const { page, replies, otp, resend, notice } = deleting
      ? await simulatedDeletion(browser, options)
      : await simulatedSignIn(browser, options);
    const CLEAR = 'rgba(0, 0, 0, 0)';
    const look = () =>
      resend.evaluate((e) => {
        const { backgroundColor, borderTopColor } = getComputedStyle(e);
        return [backgroundColor, borderTopColor];
      });
    const press = async () => {
      const { x, y, width, height } = (await resend.boundingBox())!;
      await page.mouse.move(x + width / 2, y + height / 2);
      await page.mouse.down();
    };
    const icon = resend.locator('svg');
    if (deleting) await otp.focus();
    else await page.locator('#account-send').click();
    await expect(otp).toBeFocused();
    const place = (await resend.boundingBox())!;
    const row = (await page.locator('.code-field:visible').boundingBox())!;
    expect([place.x, place.width]).toEqual([row.x, row.width]);
    expect(place.height).toBe(48);
    expect(await look()).toEqual([CLEAR, CLEAR]);
    await expect(icon).toBeVisible();
    // By the keyboard, the ring every button has.
    await page.keyboard.press('Tab');
    await expect(resend).toBeFocused();
    await expect(resend).toHaveCSS('outline-style', 'solid');
    await expect(resend).toHaveCSS('outline-width', '3px');
    expect(await look()).toEqual([CLEAR, CLEAR]);

    const reply = held({ ...SENT });
    replies.code = () => reply.answer;
    await press();
    const [pressed, edge] = await look();
    expect(pressed).not.toBe(CLEAR);
    expect(edge).toBe(CLEAR);
    expect(await resend.boundingBox()).toEqual(place);
    await page.mouse.up();
    // At work and held, pressed or not, as a pointer stays over it.
    const isHeld = async () => {
      await expect(resend).toHaveAttribute('aria-disabled', 'true');
      await press();
      expect(await look()).toEqual([CLEAR, CLEAR]);
      await page.mouse.up();
      expect(await resend.boundingBox()).toEqual(place);
      expect(await layoutProblems(page)).toEqual([]);
    };
    await expect(resend).toHaveClass(/working/);
    await expect(icon).toHaveCount(0);
    await isHeld();
    reply.give();
    await expect(notice).toBeVisible();
    await expect(resend).toHaveText(/\d+s$/);
    await expect(icon).toBeVisible();
    await isHeld();
  });

/** A code sent, with the minute another one waits, as the Worker answers. */
const SENT = {
  headers: { 'X-Code-Wait': '60' },
  json: { success: true },
};
/** The Worker's refusal within that minute, `left` seconds to go. */
const tooSoon = (left: number) => ({
  status: 429,
  headers: { 'Retry-After': String(left) },
  json: { code: 'CODE_WAIT' },
});

for (const { language, width, words } of [
  {
    language: 'pt-BR',
    width: 320,
    words: {
      again: 'Novo código',
      left: (n: number) => `Novo código em ${n}s`,
      sent: 'Código enviado.',
    },
  },
  {
    language: 'en-US',
    width: 1280,
    words: {
      again: 'New code',
      left: (n: number) => `New code in ${n}s`,
      sent: 'Code sent.',
    },
  },
])
  test(`New code waits a minute after each code sent, saying how long, with the code taken meanwhile (${language}, ${width} px)`, async ({
    browser,
  }) => {
    const { page, replies, codes, signIns, send, otp, notice } =
      await simulatedSignIn(browser, {
        language,
        viewport: { width, height: 640 },
      });
    await page.clock.install();
    replies.code = () => SENT;
    const resend = page.locator('#account-resend');
    const height = async () => (await resend.boundingBox())!.height;
    await send.click();
    await expect(otp).toBeFocused();
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 500));
    await expect(resend).toHaveText(words.left(60));
    await expect(resend).toHaveAttribute('aria-disabled', 'true');
    // Its name does not change each second; the time left is said on a tap.
    await expect(resend).toHaveAccessibleName(words.again);
    expect(await layoutProblems(page)).toEqual([]);
    const tall = await height();
    await page.clock.runFor(15_000);
    await expect(resend).toHaveText(words.left(45));
    await resend.click({ force: true });
    await expect(resend).toBeFocused();
    await expect(notice).toHaveText(`${words.left(45)}.`);
    expect(codes).toHaveLength(1);

    // The code received is taken all along.
    await otp.fill('123456');
    await expect.poll(() => signIns).toEqual(['123456']);
    await expect(otp).toHaveAttribute('aria-invalid', 'true');
    await expect(resend).toHaveText(words.left(45));

    // A phone locked meanwhile: the time that passed counts.
    await page.clock.fastForward(40_000);
    await expect(resend).toHaveText(words.left(5));
    await page.clock.runFor(4000);
    await expect(resend).toHaveText(words.left(1));
    await expect(resend).toHaveAttribute('aria-disabled', 'true');
    await page.clock.runFor(1000);
    await expect(resend).toHaveText(words.again);
    await expect(resend).not.toHaveAttribute('aria-disabled');
    await expect(resend).not.toHaveAttribute('aria-label');
    expect(await height()).toBe(tall);

    // Not sent: no minute. Sent: another one, from its answer.
    replies.code = () => ({ status: 503, json: {} });
    await resend.click();
    await page.clock.runFor(500);
    await expect(notice).toBeVisible();
    await expect(resend).toHaveText(words.again);
    await expect(resend).not.toHaveAttribute('aria-disabled');
    replies.code = () => SENT;
    await resend.click();
    await page.clock.runFor(500);
    await expect(notice).toHaveText(words.sent);
    await expect(resend).toHaveText(words.left(60));
    expect(codes).toHaveLength(3);
  });

test('within the minute, the same address goes back to the code sent, and another one gets its own', async ({
  browser,
}) => {
  const { page, replies, codes, send, otp, notice } =
    await simulatedSignIn(browser);
  const SAID = 'A code was sent to this email less than a minute ago.';
  const resend = page.locator('#account-resend');
  const email = page.locator('#account-email');
  await page.clock.install();
  replies.code = () => SENT;
  await send.click();
  await expect(otp).toBeFocused();
  // Back to the email and Sign in again: the code step, asking for nothing.
  await page.locator('#account-edit-email').click();
  await expect(send).toHaveText('Sign in');
  await expect(send).not.toHaveAttribute('aria-disabled');
  await send.click();
  await expect(otp).toBeFocused();
  await expect(notice).toHaveText(SAID);
  await expect(resend).toHaveText(/^New code in \d+s$/);
  expect(codes).toEqual([ADDRESS]);
  // Another address waits nothing.
  await page.locator('#account-edit-email').click();
  await email.fill(LONG_ADDRESS);
  await send.click();
  await expect(otp).toBeFocused();
  await expect(notice).toHaveText('Code sent.');
  expect(codes).toEqual([ADDRESS, LONG_ADDRESS]);
  // What only the Worker knows, as after a reload or from another device:
  // the code step too, with the seconds it says are left.
  await page.locator('#account-edit-email').click();
  await email.fill(ADDRESS);
  replies.code = () => tooSoon(20);
  await send.click();
  await expect(otp).toBeFocused();
  await expect(notice).toHaveText(SAID);
  await expect(resend).toHaveText(/^New code in (20|19)s$/);
  // New code refused the same way keeps the code typed, and waits.
  await page.clock.fastForward(21_000);
  await otp.fill('123456');
  replies.code = () => tooSoon(30);
  await resend.click();
  await expect(notice).toHaveText(SAID);
  await expect(otp).toHaveValue('123456');
  await expect(resend).toHaveText(/^New code in (30|29)s$/);
});

test('export the account as a readable backup', async ({ browser }) => {
  const page = await device(browser, { rows: { routes: [record()] } });
  await mockTurnstile(page);
  await page.reload();
  await signIn(page);
  await expect(page.locator('#account-synced')).toContainText('Synced at');
  // One button, under Privacy in the account with Delete account, while
  // signed in only; Sign out stays in the first card.
  await expect(page.locator('#account-export')).toHaveCount(1);
  await expect(page.locator('#account-privacy-title')).toHaveText('Privacy');
  await expect(
    page.locator(
      '.account-section [aria-labelledby="account-privacy-title"] button',
    ),
  ).toHaveText(['Download my account data', 'Delete account']);
  const accountButtons = page.locator(
    '.settings-card:has(.account-who) button',
  );
  await expect(accountButtons).toHaveCount(2);
  await expect(accountButtons.first()).toHaveAccessibleName(
    `${ADDRESS}: Sync now`,
  );
  await expect(accountButtons.last()).toHaveAccessibleName(
    'Sign out Routes stay on this device',
  );
  // Settings keeps no account action, only this browser's backup.
  await expect(page.locator('#settings-area #account-export')).toHaveCount(0);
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

/** A saved route `name` whose track has `points` scattered points, so its
 * compressed body holds about 17 bytes a point. */
function trackRoute(name: string, id: string, points: number): SavedRoute {
  let seed = 1;
  const next = () =>
    (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const base = record();
  const track = Array.from({ length: points }, (): Coord => [
    -23 + next(),
    -43 + next(),
  ]);
  return {
    ...base,
    id,
    key: libraryKey(name),
    name,
    route: { ...base.route, segments: [track] },
  };
}

/** Writes `change` to the account as another device would. */
async function sendToAccount(cookie: string, change: object) {
  const answer = await ask(SYNC_PATH, { cookie, body: { changes: [change] } });
  expect(answer.status).toBe(200);
  return ((await answer.json()) as { results: { status: string }[] }).results[0]
    .status;
}

test('the account data download keeps an entry it cannot read, and says so', async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  // An entry this version cannot read, as another device sent it.
  const garbled = {
    id: uuid(7),
    kind: 'route',
    changedAt: '2026-12-08T09:00:00.000Z',
    deleted: false,
    body: 'bm90IGRlZmxhdGU',
  };
  expect(await sendToAccount(cookie, garbled)).toBe('accepted');
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    sync: { active: true, email: ADDRESS },
    rows: { routes: [record()] },
  });
  await openAccount(page);
  // Unread here, and said so (sync.spec.ts reads it again).
  await expect(page.locator('#account-synced')).toHaveText(
    'Not everything synced',
  );
  await expect(page.locator('#account-unread-count')).toHaveText(
    '1 route on the account could not be read',
  );
  const said = '1 item could not be read here and is in the file as stored.';
  const read = async (button: string) => {
    const download = page.waitForEvent('download');
    await page.locator(button).click();
    return JSON.parse(
      await readFile(await (await download).path(), 'utf8'),
    ) as { routes: { name: string }[]; unreadable: unknown };
  };
  const data = await read('#account-export');
  expect(data.routes.map((route) => route.name)).toEqual(['Weekend']);
  expect(data.unreadable).toEqual({
    encoding: 'nautavo-library entry as JSON, raw DEFLATE, base64url',
    entries: [garbled],
  });
  await expect(page.locator('#account-status')).toHaveText(said);
  // Before Next, the deletion's download says it too.
  await page.locator('#account-delete').click();
  expect((await read('#account-delete-download')).unreadable).toEqual(
    data.unreadable,
  );
  await expect(page.locator('#account-delete-error-1')).toHaveText(said);
  await expect(page.locator('#account-delete-next')).toBeVisible();
  await page.context().close();
});

/** The notice of entries only on this device: its count, control and,
 * once opened, each name over why. */
const onlyHere = (page: Page) => ({
  count: page.locator('#account-only-count'),
  toggle: page.locator('#account-only-toggle'),
  list: page.locator('#account-only-list > li'),
});

test('say which entries stay only on this device and why, not that all synced', async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  // Another device already filled 1.3 MB of the account's 2 MB, with a
  // route this device reads: only the refusals leave the sync incomplete.
  const filler = {
    id: uuid(50),
    kind: 'route',
    changedAt: '2026-12-01T00:00:00.000Z',
    deleted: false,
    body: bodyOf(JSON.stringify(trackRoute('Filler', uuid(50), 77_600))),
  };
  expect(await sendToAccount(cookie, filler)).toBe('accepted');
  // Weekend fits; Coast ride (about 0.9 MB) is over the account's room;
  // Long tour (about 1.7 MB) is over the 1.5 MB entry limit and never sent.
  const weekend = record();
  const coast = trackRoute('Coast ride', uuid(3), 54_000);
  const uploads: Response[] = [];
  let bothUploads!: Promise<unknown>;
  const isUpload = (request: Request) =>
    request.method() === 'POST' &&
    new URL(request.url()).pathname === SYNC_PATH;
  const page = await device(browser, {
    beforeReload(page) {
      // Watch before the signed-in page can sync. These are its only two
      // uploads before we delete the filler. The test timeout bounds the wait.
      bothUploads = Promise.race([
        page.waitForResponse(
          (response) => {
            if (!isUpload(response.request())) return false;
            expect(response.status(), 'Sync upload HTTP status').toBe(200);
            uploads.push(response);
            return uploads.length === 2;
          },
          { timeout: 0 },
        ),
        page
          .waitForEvent('requestfailed', { predicate: isUpload, timeout: 0 })
          .then(() => {
            throw new Error('Sync upload failed at the network layer.');
          }),
      ]);
      // A fast failure can arrive while device() is still reloading.
      void bothUploads.catch(() => undefined);
    },
    jar: new CookieJar(cookie),
    sync: { active: true, email: ADDRESS },
    rows: {
      routes: [weekend, coast, trackRoute('Long tour', uuid(4), 100_000)],
    },
  });
  await openAccount(page);
  const synced = page.locator('#account-synced');
  const notice = onlyHere(page);
  await bothUploads;
  const results = await Promise.all(
    uploads.map(async (response) => {
      const { results } = (await response.json()) as { results: SyncResult[] };
      return results.map(({ id, status }) => ({ id, status }));
    }),
  );
  expect(results).toEqual([
    [{ id: weekend.id, status: 'accepted' }],
    [{ id: coast.id, status: 'quota' }],
  ]);
  await expect(synced).toHaveText('Not everything synced');
  await expect(notice.count).toHaveText('2 routes only on this device');
  await expect(notice.toggle).toHaveText('See routes');
  // Apart from the account's card and Sign out.
  await expect(
    page
      .locator('.account-who')
      .locator('xpath=..')
      .locator('#account-only-here'),
  ).toHaveCount(0);
  await expect(notice.list.first()).toBeHidden();
  await notice.toggle.click();
  await expect(notice.toggle).toHaveText('Hide');
  await expect(notice.list).toHaveText([
    'Coast rideNo room on the account',
    'Long tourOver the size limit for a route',
  ]);
  await expect(page.locator('.account-only-backup')).toHaveText(
    'To keep a copy, go to Settings and tap Save backup.',
  );
  expect((await syncState(page))?.lastSync).toBeUndefined();
  // On the account: the filler and Weekend only.
  expect(await count('sync_entry')).toBe(2);

  // Room on the account again: the next sync takes Coast ride, and only
  // Long tour stays here.
  expect(
    await sendToAccount(cookie, {
      id: filler.id,
      kind: filler.kind,
      changedAt: '2026-12-02T00:00:00.000Z',
      deleted: true,
    }),
  ).toBe('accepted');
  await page.reload();
  await openAccount(page);
  await expect(notice.count).toHaveText('1 route only on this device');
  await notice.toggle.click();
  await expect(notice.list).toHaveText([
    'Long tourOver the size limit for a route',
  ]);
  expect(await count('sync_entry')).toBe(3);
  await page.context().close();
});

/** Saved routes' rows, each warning's button and the detail it shows. */
const savedRows = (page: Page) => page.locator('#saved-list .library-row');
const warningOf = (page: Page, name: string) =>
  savedRows(page).filter({ hasText: name }).locator('.library-sync');
const detailOf = async (page: Page, name: string) =>
  page.locator(
    `#${(await warningOf(page, name).getAttribute('aria-controls'))!}`,
  );
/** Every card of Saved routes has the same height. Found and measured in one
 * step of the page: each answer of the sync puts new rows in the list, and
 * `evaluateAll`, which finds them first, can measure rows already gone. */
const cardHeights = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('#saved-list .library-row')].map((row) =>
      Math.round(row.getBoundingClientRect().height),
    ),
  );
/** A route the account took on another device, as this device's sends. */
const routeChange = (route: SavedRoute) => ({
  id: route.id,
  kind: 'route',
  changedAt: route.changedAt,
  deleted: false,
  body: bodyOf(JSON.stringify(route)),
});
/**
 * Keeps in `page`, through the app's own module, what `account` answered for
 * entries sent from there.
 */
async function recordAnswers(
  page: Page,
  account: string,
  answers: SyncAnswer[],
) {
  const library = await libraryOf(page);
  await library.evaluate(
    (library, [account, answers]) =>
      library.recordAnswers(account, answers, new Date().toISOString()),
    [account, answers] as const,
  );
}
/** Leaves `page`'s sync requests without an answer, as with no
 * connection, until the function it gives is called. */
async function unreachable(page: Page) {
  const isSync = (url: URL) => url.pathname === SYNC_PATH;
  await page.route(isSync, (route) => route.abort('internetdisconnected'));
  return () => page.unroute(isSync);
}

test('mark in Saved routes a refused edit of a synced route and a route only here, kept across a reload with no connection, until each is accepted', async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  // Another device filled 1.3 MB of the account's 2 MB.
  const filler = trackRoute('Filler', uuid(50), 77_600);
  filler.changedAt = '2026-12-01T00:00:00.000Z';
  expect(await sendToAccount(cookie, routeChange(filler))).toBe('accepted');
  // Serra dos Órgãos synced before; this device made it about 0.9 MB since.
  const serraBefore = trackRoute('Serra dos Órgãos', uuid(3), 10);
  serraBefore.changedAt = '2026-12-02T00:00:00.000Z';
  expect(await sendToAccount(cookie, routeChange(serraBefore))).toBe(
    'accepted',
  );
  const serra = {
    ...trackRoute('Serra dos Órgãos', uuid(3), 54_000),
    changedAt: '2026-12-03T00:00:00.000Z',
    syncedAt: serraBefore.changedAt,
  };
  // A long name never synced, also about 0.9 MB; Weekend fits.
  const long =
    'Travessia completa de Petrópolis a Teresópolis pela estrada velha';
  const travessia = trackRoute(long, uuid(4), 54_000);
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    sync: { active: true, email: ADDRESS },
    rows: { routes: [record(), serra, travessia] },
    viewport: { width: 320, height: 800 },
    // The last check is told without its date, on its own day: it does not end
    // during the test.
    beforeReload: (page) =>
      page.clock.install({ time: '2026-12-05T12:00:00Z' }),
  });
  await openSavedRoutes(page);
  // The account's answers to both sends, kept for the revisions sent; the
  // sync itself is bounded only by the test's own time.
  await expect
    .poll(
      async () =>
        (await syncState(page))?.refused?.map(({ id, changedAt }) => ({
          id,
          changedAt,
        })),
      { timeout: 0 },
    )
    .toEqual([
      { id: serra.id, changedAt: serra.changedAt },
      { id: travessia.id, changedAt: travessia.changedAt },
    ]);
  await expect(page.locator('#saved-list .library-sync')).toHaveCount(2);
  await expect(warningOf(page, 'Weekend')).toHaveCount(0);
  await expect(warningOf(page, 'Serra')).toHaveAccessibleName(
    'Sync warning: Serra dos Órgãos',
  );
  await expect(warningOf(page, 'Travessia')).toHaveAccessibleName(
    `Sync warning: ${long}`,
  );
  // One height for every card, warning or not, short name or long.
  const heights = await cardHeights(page);
  expect(new Set(heights).size).toBe(1);

  // The triangle shows its route's detail only, below the card, and never
  // opens the route.
  const address = page.url();
  const serraDetail = await detailOf(page, 'Serra');
  const travessiaDetail = await detailOf(page, 'Travessia');
  await expect(serraDetail).toBeHidden();
  await warningOf(page, 'Serra').click();
  await expect(serraDetail).toHaveText(
    'The account has an earlier version. No room to sync the changes.',
  );
  await expect(warningOf(page, 'Serra')).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await expect(travessiaDetail).toBeHidden();
  expect(page.url()).toBe(address);
  expect(await cardHeights(page)).toEqual(heights);
  expect(
    await serraDetail.evaluate((detail) => !!detail.closest('.library-row')),
  ).toBe(false);
  await warningOf(page, 'Travessia').click();
  await expect(travessiaDetail).toHaveText(
    'This route is only on this device. No room on the account.',
  );
  const refused = (await syncState(page))?.refused;
  expect(
    refused?.map(({ id, changedAt, reason, held }) => ({
      id,
      changedAt,
      reason,
      held,
    })),
  ).toEqual([
    { id: serra.id, changedAt: serra.changedAt, reason: 'quota', held: true },
    {
      id: travessia.id,
      changedAt: travessia.changedAt,
      reason: 'quota',
      held: false,
    },
  ]);

  // A page opened again while the account cannot be reached shows what it
  // last answered, as the last check.
  const reachable = await unreachable(page);
  await page.reload();
  await openSavedRoutes(page);
  await expect(page.locator('#saved-list .library-sync')).toHaveCount(2);
  await warningOf(page, 'Travessia').click();
  await expect(await detailOf(page, 'Travessia')).toHaveText(
    /^Last checked at \d\d:\d\d( [AP]M)?This route is only on this device\. No room on the account\.$/,
  );
  await reachable();

  // Room for one: the account takes the edit of Serra dos Órgãos, and only
  // Travessia keeps its warning, answered again.
  filler.changedAt = '2026-12-04T00:00:00.000Z';
  filler.route = trackRoute('Filler', uuid(50), 35_000).route;
  expect(await sendToAccount(cookie, routeChange(filler))).toBe('accepted');
  await page.reload();
  await openSavedRoutes(page);
  await expect(warningOf(page, 'Serra')).toHaveCount(0);
  await expect(warningOf(page, 'Travessia')).toHaveCount(1);
  await warningOf(page, 'Travessia').click();
  await expect(await detailOf(page, 'Travessia')).toHaveText(
    'This route is only on this device. No room on the account.',
  );
  // The sync is over, bounded only by the test's own time: its last word is
  // followed by the list's last redraw.
  await expect(page.locator('#account-synced')).toHaveText(
    'Not everything synced',
    { timeout: 0 },
  );
  expect(await cardHeights(page)).toEqual(heights);

  // An answer for another route, an earlier version or another account
  // leaves Travessia's warning as it is.
  const account = (await syncState(page))!.account!;
  const older = '2025-12-31T00:00:00.000Z';
  await recordAnswers(page, account, [
    { kind: 'route', id: record().id, changedAt: older },
  ]);
  await recordAnswers(page, account, [
    { kind: 'route', id: travessia.id, changedAt: older },
  ]);
  await recordAnswers(page, 'another-account', [
    { kind: 'route', id: travessia.id, changedAt: '2099-01-01T00:00:00.000Z' },
  ]);
  const kept = (await syncState(page))?.refused?.map((entry) => entry.id);
  expect(kept).toEqual([travessia.id]);
});

test('drop on a sign-in to another account the warnings the first one answered, even before this device sends anything to it', async ({
  browser,
}) => {
  // This device's record of Ana's account, with her answers to two routes:
  // an edit of a route she has, and a route she has not.
  await signedIn(ADDRESS);
  const ana = await userId();
  const serra = trackRoute('Serra dos Órgãos', uuid(3), 2);
  const travessia = trackRoute('Travessia', uuid(4), 2);
  const at = new Date().toISOString();
  const refusal = (route: SavedRoute, held: boolean) => ({
    kind: 'route' as const,
    id: route.id,
    changedAt: route.changedAt,
    reason: 'quota' as const,
    held,
    at,
  });
  const other = await signedIn('bob@example.com');
  const bob = await device(browser, {
    jar: new CookieJar(other),
    sync: {
      active: true,
      account: ana,
      email: ADDRESS,
      refused: [refusal(serra, true), refusal(travessia, false)],
    },
    rows: { routes: [record(), serra, travessia] },
    beforeReload: (page) =>
      void page.route(
        (url) => url.pathname === SYNC_PATH,
        (route) =>
          route.request().method() === 'POST'
            ? route.abort('internetdisconnected')
            : route.fallback(),
      ),
  });
  await openSavedRoutes(bob);
  await expect.poll(async () => (await syncState(bob))?.account).not.toBe(ana);
  await expect(bob.locator('#saved-list .library-row')).toHaveCount(3);
  await expect(bob.locator('#saved-list .library-sync')).toHaveCount(0);
  expect((await syncState(bob))?.refused).toBeUndefined();
});

for (const { language, width } of [
  { language: 'en-US', width: 320 },
  { language: 'en-US', width: 390 },
  { language: 'pt-BR', width: 320 },
  { language: 'pt-BR', width: 390 },
]) {
  test(`keep every Saved routes card one height with its warnings, ${language} at ${width} px`, async ({
    browser,
  }) => {
    const short = trackRoute('Volta da Lagoa', uuid(1), 2);
    const edited = trackRoute('Serra dos Órgãos', uuid(3), 2);
    const longName =
      'Contorno da Lagoa Rodrigo de Freitas pela ciclovia, sentido Ipanema';
    const long = trackRoute(longName, uuid(4), 2);
    const onlyHereName =
      'Travessia completa de Petrópolis a Teresópolis pela estrada velha';
    const onlyHere = trackRoute(onlyHereName, uuid(5), 2);
    const unknown = trackRoute('Circuito de Itaipava', uuid(6), 2);
    const at = new Date().toISOString();
    const refusal = (route: SavedRoute, held?: boolean) => ({
      kind: 'route' as const,
      id: route.id,
      changedAt: route.changedAt,
      reason: 'quota' as const,
      ...(held === undefined ? {} : { held }),
      at,
    });
    const page = await device(browser, {
      language,
      viewport: { width, height: 900 },
      touch: true,
      rows: { routes: [short, edited, long, onlyHere, unknown] },
      sync: {
        active: true,
        account: 'account',
        email: ADDRESS,
        refused: [
          refusal(edited, true),
          refusal(onlyHere, false),
          refusal(unknown),
        ],
      },
      // No answer from the account: the warnings stay as kept.
      beforeReload: (page) => void unreachable(page),
    });
    await openSavedRoutes(page);
    await expect(page.locator('#saved-list .library-sync')).toHaveCount(3);
    const label =
      language === 'pt-BR' ? 'Aviso de sincronização' : 'Sync warning';
    await expect(warningOf(page, 'Travessia')).toHaveAccessibleName(
      `${label}: ${onlyHereName}`,
    );
    await expect(
      savedRows(page).filter({ hasText: 'Contorno' }).locator('.library-open'),
    ).toHaveAccessibleName(
      `${language === 'pt-BR' ? 'Abrir rota salva' : 'Open saved route'}: ${longName}`,
    );
    const layout = () =>
      savedRows(page).evaluateAll((rows) =>
        rows.map((row) => {
          const box = (element: Element) => element.getBoundingClientRect();
          const open = row.querySelector('.library-open')!;
          const name = open.querySelector('strong')!;
          const distance = open.querySelector('small')!;
          const lines = Math.round(
            box(name).height / parseFloat(getComputedStyle(name).lineHeight),
          );
          const warning = row.querySelector('.library-sync');
          const remove = row.lastElementChild!;
          return {
            height: Math.round(box(row).height),
            lines,
            distanceWhole: distance.scrollWidth <= distance.clientWidth,
            // Name and distance centered in the card, to a pixel.
            centered:
              Math.abs(
                (box(name).top + box(distance).bottom) / 2 -
                  (box(row).top + box(row).bottom) / 2,
              ) <= 1,
            targets: [warning, remove].flatMap((target) =>
              target
                ? [[box(target).width, box(target).height].map(Math.round)]
                : [],
            ),
            apart: !warning || box(warning).right <= box(remove).left,
            inside: box(row).right <= innerWidth,
          };
        }),
      );
    const closed = await layout();
    expect(new Set(closed.map((row) => row.height)).size).toBe(1);
    for (const row of closed) {
      expect(row.lines).toBeLessThanOrEqual(2);
      expect(row).toMatchObject({
        distanceWhole: true,
        centered: true,
        apart: true,
        inside: true,
      });
      for (const target of row.targets) expect(target).toEqual([44, 44]);
    }
    expect(closed.map((row) => row.lines)).toContain(1);
    expect(closed.map((row) => row.lines)).toContain(2);

    // Each detail below its own card, which keeps its height.
    const words =
      language === 'pt-BR'
        ? [
            'A conta tem uma versão anterior. Sem espaço para sincronizar as alterações.',
            'Esta rota está só neste aparelho. Sem espaço na conta.',
            'Não foi possível confirmar se a conta tem uma cópia desta rota. Sem espaço na conta.',
          ]
        : [
            'The account has an earlier version. No room to sync the changes.',
            'This route is only on this device. No room on the account.',
            'Could not confirm whether the account has a copy of this route. No room on the account.',
          ];
    for (const [name, said] of [
      ['Serra', words[0]],
      ['Travessia', words[1]],
      ['Itaipava', words[2]],
    ] as const) {
      await warningOf(page, name).click();
      const detail = await detailOf(page, name);
      // Kept from before this page opened, so it says when it was checked.
      await expect(detail).toHaveText(
        new RegExp(
          `^(Last checked at|Última verificação às) \\d\\d:\\d\\d( [AP]M)?${said.replace(/[.]/g, '\\.')}$`,
        ),
      );
      const card = savedRows(page).filter({ hasText: name });
      const [cardBox, detailBox] = [
        (await card.boundingBox())!,
        (await detail.boundingBox())!,
      ];
      expect(detailBox.y).toBeGreaterThanOrEqual(cardBox.y + cardBox.height);
      expect(detailBox.x + detailBox.width).toBeLessThanOrEqual(width);
    }
    expect((await layout()).map((row) => row.height)).toEqual(
      closed.map((row) => row.height),
    );
  });
}

test('say neither that the account has a copy nor that it has none when its answer does not say, as an older server', async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  // Another device filled 1.3 MB of the account's 2 MB.
  const filler = trackRoute('Filler', uuid(50), 77_600);
  filler.changedAt = '2026-12-01T00:00:00.000Z';
  expect(await sendToAccount(cookie, routeChange(filler))).toBe('accepted');
  const travessia = trackRoute('Travessia', uuid(4), 54_000);
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    sync: { active: true, email: ADDRESS },
    rows: { routes: [travessia] },
    // The account's answers, without what a server before #464 left out.
    answer: async (path, response) => {
      if (path !== SYNC_PATH || !response.ok) return response;
      const answer = (await response.clone().json()) as {
        results?: { held?: boolean }[];
      };
      if (!answer.results) return response;
      for (const result of answer.results) delete result.held;
      return new Response(JSON.stringify(answer), response);
    },
  });
  await openSavedRoutes(page);
  await warningOf(page, 'Travessia').click();
  await expect(await detailOf(page, 'Travessia')).toHaveText(
    'Could not confirm whether the account has a copy of this route. No room on the account.',
  );
  const [refusal] = (await syncState(page))!.refused!;
  expect(refusal).toMatchObject({ id: travessia.id, reason: 'quota' });
  expect(refusal).not.toHaveProperty('held');
  await page.context().close();
});

/** The bytes the account `user` holds as its quota counts them. */
const usedOnAccount = async (user: string) =>
  (await env.DB.prepare(
    `SELECT COALESCE(SUM(CASE WHEN "deleted" = 0 THEN "size" END), 0) AS "used"
     FROM "sync_entry" WHERE "userId" = ?1`,
  )
    .bind(user)
    .first<{ used: number }>())!.used;
/** My account's space as the page shows it: its words, the meter's
 * attributes, the bar's fill and track, and its accessible text. */
const shownSpace = (page: Page) =>
  page.locator('.account-space').evaluate((row) => {
    const meter = row.querySelector('#account-space')!;
    const bar = row.querySelector<HTMLElement>('#account-space-bar')!;
    const fill = bar.firstElementChild!;
    const attribute = (name: string) => meter.getAttribute(name);
    return {
      value: row.querySelector('#account-space-value')!.textContent,
      role: attribute('role'),
      valuetext: attribute('aria-valuetext'),
      valuenow: attribute('aria-valuenow'),
      valuemax: attribute('aria-valuemax'),
      bar: !bar.hidden,
      fill: getComputedStyle(fill).backgroundColor,
      short:
        bar.getBoundingClientRect().width - fill.getBoundingClientRect().width,
      unknown: !row.querySelector<HTMLElement>('#account-space-unknown')!
        .hidden,
    };
  });
/** `bytes` as My account writes them in English: whole kilobytes, cut
 * down, of the account's 2,000, and "< 1 KB" under one. */
const inKilobytes = (bytes: number) =>
  `${bytes > 0 && bytes < 1_000 ? '< 1' : Math.floor(bytes / 1_000).toLocaleString('en-US')} KB of 2,000 KB`;
/** The fills of the space's bar: green, orange from 70%, red from 90%. */
const FILL = {
  normal: 'rgb(15, 122, 107)',
  high: 'rgb(180, 83, 9)',
  critical: 'rgb(163, 38, 43)',
};
/** Changes the account's answers to give `space()` as its space. */
const withSpace =
  (space: () => AccountSpace | undefined) =>
  async (path: string, response: globalThis.Response) => {
    if (path !== SYNC_PATH || !response.ok) return response;
    const answer = (await response.clone().json()) as { space?: unknown };
    const given = space();
    if (given) answer.space = given;
    else delete answer.space;
    return new Response(JSON.stringify(answer), response);
  };

for (const { language, width } of [
  { language: 'en-US', width: 320 },
  { language: 'en-US', width: 390 },
  { language: 'pt-BR', width: 320 },
  { language: 'pt-BR', width: 390 },
]) {
  test(`show the account's space as a meter, green, orange from 70% and red from 90%, full only at the limit, ${language} at ${width} px`, async ({
    browser,
  }) => {
    const cookie = await signedIn(ADDRESS);
    const account = await userId();
    let used = 0;
    const page = await device(browser, {
      jar: new CookieJar(cookie),
      language,
      viewport: { width, height: 800 },
      sync: { active: true, account, email: LONG_ADDRESS },
      answer: withSpace(() => ({ used, limit: ACCOUNT_BYTES })),
    });
    const pt = language === 'pt-BR';
    const of = pt ? 'de 2.000 KB' : 'of 2,000 KB';
    const under = pt ? `menos de 1 KB ${of}` : `less than 1 KB ${of}`;
    for (const [bytes, words, spoken, level] of [
      [0, `0 KB ${of}`, `0 KB ${of}`, 'normal'],
      [1, `< 1 KB ${of}`, under, 'normal'],
      [999, `< 1 KB ${of}`, under, 'normal'],
      [1_000, `1 KB ${of}`, `1 KB ${of}`, 'normal'],
      [1_399_999, pt ? `1.399 KB ${of}` : `1,399 KB ${of}`, '', 'normal'],
      [1_400_000, pt ? `1.400 KB ${of}` : `1,400 KB ${of}`, '', 'high'],
      [1_800_000, pt ? `1.800 KB ${of}` : `1,800 KB ${of}`, '', 'critical'],
      [1_999_999, pt ? `1.999 KB ${of}` : `1,999 KB ${of}`, '', 'critical'],
      [ACCOUNT_BYTES, pt ? `2.000 KB ${of}` : `2,000 KB ${of}`, '', 'critical'],
    ] as const) {
      used = bytes;
      await page.reload();
      await openAccount(page);
      await expect(page.locator('#account-synced')).toHaveText(
        /^(Synced at|Sincronizado às) /,
      );
      await expect(page.locator('#account-space-value')).toHaveText(words);
      const shown = await shownSpace(page);
      expect(shown, `${bytes} bytes`).toMatchObject({
        role: 'meter',
        valuetext: spoken || words,
        valuenow: String(bytes),
        valuemax: String(ACCOUNT_BYTES),
        bar: true,
        unknown: false,
      });
      if (bytes) expect(shown.fill, `${bytes} bytes`).toBe(FILL[level]);
      // Full only at the limit; short of the end below it.
      if (bytes === ACCOUNT_BYTES) expect(shown.short).toBeLessThan(0.5);
      else expect(shown.short, `${bytes} bytes`).toBeGreaterThanOrEqual(3.5);
      expect(await layoutProblems(page), `${bytes} bytes`).toEqual([]);
      // Read once, as a meter named for the account's space: its words are
      // its value, not a text of their own.
      await expect(page.locator('.account-space')).toMatchAriaSnapshot(
        `- meter "${pt ? 'Espaço na conta' : 'Account space'}"`,
      );
      const tree = await page.locator('#account-area').ariaSnapshot();
      expect(tree.split(of).length - 1, `${bytes} bytes`).toBeLessThanOrEqual(
        1,
      );
      expect(tree, `${bytes} bytes`).not.toContain('< 1 KB');
    }
    // One line each, under the address, the bar as wide as its words' room.
    const box = await page.locator('.account-space').evaluate((row) => {
      const line = (id: string) =>
        row.querySelector(id)!.getClientRects().length;
      const text = row.querySelector('#account-space')!.getBoundingClientRect();
      const bar = row
        .querySelector('#account-space-bar')!
        .getBoundingClientRect();
      return {
        lines: [line('#account-space-label'), line('#account-space-value')],
        bar: Math.round(text.width - bar.width),
      };
    });
    expect(box).toEqual({ lines: [1, 1], bar: 0 });
  });
}

test("count the account's space on the server: what it took, not what it refused or what waits here, and less once a route is deleted", async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  const account = await userId();
  // Another device filled about 1.3 MB of the account's 2 MB.
  const filler = trackRoute('Filler', uuid(50), 77_600);
  filler.changedAt = '2026-12-01T00:00:00.000Z';
  expect(await sendToAccount(cookie, routeChange(filler))).toBe('accepted');
  // This device has a small route the account takes and a large one it
  // refuses for its quota.
  const small = trackRoute('Serra dos Órgãos', uuid(3), 10);
  const large = trackRoute('Travessia', uuid(4), 54_000);
  // While `sends` is off, this device reads the account and sends nothing.
  let sends = true;
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    sync: { active: true, account, email: ADDRESS },
    rows: { routes: [small, large] },
    beforeReload: (page) =>
      void page.route(
        (url) => url.pathname === SYNC_PATH,
        (route) =>
          !sends && route.request().method() === 'POST'
            ? route.abort('internetdisconnected')
            : route.fallback(),
      ),
  });
  await openAccount(page);
  await expect(page.locator('#account-only-here')).toBeVisible();
  const taken = await usedOnAccount(account);
  expect(await count('sync_entry')).toBe(2);
  await expect
    .poll(async () => (await syncState(page))?.space)
    .toEqual({ used: taken, limit: ACCOUNT_BYTES });
  await expect(page.locator('#account-space-value')).toHaveText(
    inKilobytes(taken),
  );
  expect((await shownSpace(page)).valuenow).toBe(String(taken));
  // The other device deletes its route: this device's next read gives
  // the space without it, the refused route, still waiting here, not
  // counted.
  expect(
    await sendToAccount(cookie, {
      id: filler.id,
      kind: 'route',
      changedAt: '2026-12-02T00:00:00.000Z',
      deleted: true,
    }),
  ).toBe('accepted');
  sends = false;
  await page.reload();
  await openAccount(page);
  const left = await usedOnAccount(account);
  expect(left).toBeLessThan(1_000);
  await expect
    .poll(async () => (await syncState(page))?.space?.used)
    .toBe(left);
  await expect(page.locator('#account-space-value')).toHaveText(
    inKilobytes(left),
  );
  // With room again, the large route goes and counts once the account
  // took it.
  sends = true;
  await page.reload();
  await openAccount(page);
  await expect(page.locator('#account-synced')).toHaveText(/^Synced at /);
  const all = await usedOnAccount(account);
  expect(all).toBeGreaterThan(left + 800_000);
  await expect.poll(async () => (await syncState(page))?.space?.used).toBe(all);
  await expect(page.locator('#account-space-value')).toHaveText(
    inKilobytes(all),
  );
});

test("keep the account's last space while a sync runs and offline, with a dash and no bar or meter when none is known, and no error from a server that does not say", async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  const account = await userId();
  // A sync under way: the answers do not come, the space kept shows.
  let offline = false;
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    language: 'pt-BR',
    sync: {
      active: true,
      account,
      email: ADDRESS,
      space: { used: 1_500_000, limit: ACCOUNT_BYTES },
    },
    beforeReload: (page) =>
      void page.route(
        (url) => url.pathname === SYNC_PATH,
        (route) =>
          offline
            ? route.abort('internetdisconnected')
            : new Promise<void>(() => {}),
      ),
  });
  await openAccount(page);
  await expect(page.locator('#account-synced')).toHaveText('Sincronizando…');
  await expect(page.locator('#account-space-value')).toHaveText(
    '1.500 KB de 2.000 KB',
  );
  expect(await shownSpace(page)).toMatchObject({
    role: 'meter',
    bar: true,
    fill: FILL.high,
  });
  // Offline after a reload: the same, from this device's record.
  offline = true;
  await page.reload();
  await openAccount(page);
  await expect(page.locator('#account-synced')).not.toHaveText(
    'Sincronizando…',
  );
  await expect(page.locator('#account-space-value')).toHaveText(
    '1.500 KB de 2.000 KB',
  );
  await page.context().close();
  // None known, offline: a dash, no bar, no meter, and words for screen
  // readers.
  const none = await device(browser, {
    jar: new CookieJar(cookie),
    language: 'pt-BR',
    sync: { active: true, account, email: ADDRESS },
    beforeReload: (page) =>
      void page.route(
        (url) => url.pathname === SYNC_PATH,
        (route) => route.abort('internetdisconnected'),
      ),
  });
  await openAccount(none);
  await expect(none.locator('#account-space-value')).toHaveText('–');
  expect(await shownSpace(none)).toMatchObject({
    role: null,
    valuetext: null,
    bar: false,
    unknown: true,
  });
  await expect(none.locator('.account-space')).toMatchAriaSnapshot(
    `- text: Espaço na conta Ainda não disponível`,
  );
  await none.context().close();

  // A server that gives no space: the sync ends as usual, the last space
  // kept stays, and none known stays a dash.
  for (const space of [{ used: 1_500_000, limit: ACCOUNT_BYTES }, undefined]) {
    const older = await device(browser, {
      jar: new CookieJar(cookie),
      sync: {
        active: true,
        account,
        email: ADDRESS,
        ...(space ? { space } : {}),
      },
      rows: { routes: [record()] },
      answer: withSpace(() => undefined),
    });
    await openAccount(older);
    await expect(older.locator('#account-synced')).toHaveText(/^Synced at /);
    expect(await count('sync_entry')).toBe(1);
    await expect(older.locator('#account-space-value')).toHaveText(
      space ? '1,500 KB of 2,000 KB' : '–',
    );
    expect((await syncState(older))?.space).toEqual(space);
    await older.context().close();
  }
});

test("drop the account's space on a sign-in to another account, and never keep a late answer of the first one", async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  const ana = await userId();
  let held = false;
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    sync: {
      active: true,
      account: ana,
      email: ADDRESS,
      space: { used: 1_900_000, limit: ACCOUNT_BYTES },
    },
    beforeReload: (page) =>
      void page.route(
        (url) => url.pathname === SYNC_PATH,
        (route) => (held ? new Promise<void>(() => {}) : route.fallback()),
      ),
  });
  await mockTurnstile(page);
  await page.reload();
  await openAccount(page);
  await expect(page.locator('#account-space-value')).toHaveText(
    '0 KB of 2,000 KB',
  );
  // Ana signs out, Bob signs in; his first answers do not come yet.
  await page.locator('#account-sign-out').click();
  await page.locator('#nav-plan').click();
  held = true;
  await signIn(page, 'bob@example.com');
  const bob = await userId();
  expect(bob).not.toBe(ana);
  await expect(page.locator('#account-in-email')).toHaveText('bob@example.com');
  await expect(page.locator('#account-space-value')).toHaveText('–');
  expect((await syncState(page))?.space).toBeUndefined();
  // A late answer of Ana's account is not kept for Bob's.
  const library = await libraryOf(page);
  await library.evaluate(
    (library, ana) =>
      library.recordSpace(ana, { used: 1_900_000, limit: 2_000_000 }),
    ana,
  );
  expect((await syncState(page))?.space).toBeUndefined();
  await expect(page.locator('#account-space-value')).toHaveText('–');
  // Bob's own answer comes: his account is empty.
  held = false;
  await page.reload();
  await openAccount(page);
  await expect(page.locator('#account-space-value')).toHaveText(
    '0 KB of 2,000 KB',
  );
  expect((await syncState(page))?.space).toEqual({
    used: 0,
    limit: ACCOUNT_BYTES,
  });
});

test('an Undo pressed after a sign-in to another account brings the route back as new to it', async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  const route = { ...record(), syncedAt: record().changedAt };
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    sync: { active: true, account: await userId(), email: ADDRESS },
    rows: { routes: [route] },
  });
  await mockTurnstile(page);
  await page.reload();
  await openAccount(page);
  await expect(page.locator('#account-synced')).toHaveText(/^Synced at /);
  await openSavedRoutes(page);
  await page
    .getByRole('button', { name: `Delete saved route: ${route.name}` })
    .click();
  // Ana's account takes the deletion, and Bob signs in, before Undo leaves.
  await openAccount(page);
  await page.locator('#account-sync').click();
  await expect.poll(() => libraryEntry(page, 'routes')).toEqual([]);
  await page.locator('#account-sign-out').click();
  await page.locator('#nav-plan').click();
  await signIn(page, 'bob@example.com');
  await openSavedRoutes(page);
  await page
    .locator('#library-status')
    .getByRole('button', { name: 'Undo' })
    .click();
  await expect
    .poll(async () => (await libraryEntry(page, 'routes')) as SavedRoute[])
    .toHaveLength(1);
  const [back] = (await libraryEntry(page, 'routes')) as SavedRoute[];
  expect(back.name).toBe(route.name);
  expect(back.syncedAt).toBeUndefined();
  const bob = await userId();
  await expect
    .poll(
      async () =>
        (
          await env.DB.prepare(
            'SELECT "deleted" FROM "sync_entry" WHERE "userId" = ?1 AND "id" = ?2',
          )
            .bind(bob, route.id)
            .first<{ deleted: number }>()
        )?.deleted,
    )
    .toBe(0);
});

test("show the account's space on a device already up to date that kept none, without reading the account again or sending anything", async ({
  browser,
}) => {
  // An account in use, and a device that synced it before this version:
  // its cursor at the account's last change, its route confirmed, and no
  // space kept.
  const cookie = await signedIn(ADDRESS);
  const account = await userId();
  const route = trackRoute('Serra dos Órgãos', uuid(3), 20_000);
  route.changedAt = '2026-12-01T00:00:00.000Z';
  expect(await sendToAccount(cookie, routeChange(route))).toBe('accepted');
  const last = (await env.DB.prepare(
    `SELECT "revision", "id" FROM "sync_entry" WHERE "userId" = ?1`,
  )
    .bind(account)
    .first<{ revision: number; id: string }>())!;
  const cursor = `${last.revision}:${last.id}`;
  // The device's sync requests, and how many changes each read gave.
  const asked: string[] = [];
  const read: number[] = [];
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    sync: { active: true, account, email: ADDRESS, cursor },
    rows: { routes: [{ ...route, syncedAt: route.changedAt }] },
    answer: async (path, response) => {
      if (path === SYNC_PATH && response.ok) {
        const answer = (await response.clone().json()) as {
          entries?: unknown[];
        };
        if (answer.entries) read.push(answer.entries.length);
      }
      return response;
    },
    beforeReload: (page) =>
      void page.on('request', (request) => {
        const url = new URL(request.url());
        if (url.pathname === SYNC_PATH)
          asked.push(`${request.method()} ${url.search}`);
      }),
  });
  await openAccount(page);
  await expect(page.locator('#account-synced')).toHaveText(/^Synced at /);
  const used = await usedOnAccount(account);
  expect(used).toBeGreaterThan(300_000);
  await expect(page.locator('#account-space-value')).toHaveText(
    inKilobytes(used),
  );
  // One read from the device's own cursor, with no change in it, and no
  // send; the cursor stays.
  expect(asked).toEqual([`GET ?after=${encodeURIComponent(cursor)}`]);
  expect(read).toEqual([0]);
  expect(await syncState(page)).toMatchObject({
    cursor,
    space: { used, limit: ACCOUNT_BYTES },
  });
});

test('keep the space the account confirmed for a request taken when the next one fails, without the one that failed', async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  const account = await userId();
  // Two routes of about 180 KB each: more than one request takes.
  const serra = trackRoute('Serra dos Órgãos', uuid(3), 10_600);
  const travessia = trackRoute('Travessia', uuid(4), 10_600);
  let posts = 0;
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    sync: { active: true, account, email: ADDRESS },
    rows: { routes: [serra, travessia] },
    beforeReload: (page) =>
      void page.route(
        (url) => url.pathname === SYNC_PATH,
        (route) =>
          route.request().method() === 'POST' && ++posts === 2
            ? route.abort('internetdisconnected')
            : route.fallback(),
      ),
  });
  await openAccount(page);
  // Before the sync starts the line is not "Syncing…" either: the second
  // request first, then the sync's end.
  await expect.poll(() => posts).toBe(2);
  await expect(page.locator('#account-synced')).not.toHaveText('Syncing…');
  expect(posts).toBe(2);
  // The account took the first request's route alone.
  expect(await count('sync_entry')).toBe(1);
  const used = await usedOnAccount(account);
  expect(used).toBeGreaterThan(150_000);
  expect(used).toBeLessThan(250_000);
  await expect
    .poll(async () => (await syncState(page))?.space)
    .toEqual({ used, limit: ACCOUNT_BYTES });
  await expect(page.locator('#account-space-value')).toHaveText(
    inKilobytes(used),
  );
});

test('keep the focus in its saved route as its sync warning comes and goes: Delete stays Delete, a warning gone gives way to its route', async ({
  browser,
}) => {
  const serra = trackRoute('Serra dos Órgãos', uuid(3), 2);
  const weekend = trackRoute('Volta da Lagoa', uuid(1), 2);
  const page = await device(browser, {
    rows: { routes: [weekend, serra] },
    sync: { active: true, account: 'account', email: ADDRESS },
    beforeReload: (page) => void unreachable(page),
  });
  await openSavedRoutes(page);
  const row = () => savedRows(page).filter({ hasText: 'Serra' });
  const remove = () =>
    page.getByRole('button', {
      name: `Delete saved route: ${serra.name}`,
      exact: true,
    });
  const open = () =>
    page.getByRole('button', {
      name: `Open saved route: ${serra.name}`,
      exact: true,
    });
  await remove().focus();
  const refused = {
    kind: 'route' as const,
    id: serra.id,
    changedAt: serra.changedAt,
  };
  await recordAnswers(page, 'account', [
    { ...refused, refusal: { reason: 'quota', held: true } },
  ]);
  await expect(warningOf(page, 'Serra')).toBeVisible();
  await expect(remove()).toBeFocused();
  await expect(row().locator('button').last()).toBeFocused();

  // The warning focused goes: the focus moves to its route's name, never
  // to Delete beside it.
  await warningOf(page, 'Serra').focus();
  await recordAnswers(page, 'account', [refused]);
  await expect(warningOf(page, 'Serra')).toHaveCount(0);
  await expect(open()).toBeFocused();
  await expect(remove()).not.toBeFocused();
  await page.context().close();
});

test('name routes and places together as items, each limit as its own', async ({
  browser,
}) => {
  const cookie = await signedIn(ADDRESS);
  // A place whose address holds 2.4 MB of text that hardly compresses.
  let seed = 7;
  const letters =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const place = Array.from({ length: 2_400_000 }, () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return letters[(seed >>> 0) % 62];
  }).join('');
  const page = await device(browser, {
    jar: new CookieJar(cookie),
    sync: { active: true, email: ADDRESS },
    rows: {
      routes: [trackRoute('Long tour', uuid(4), 100_000)],
      favorites: [{ ...favorite('Cabin', uuid(5)), place }],
    },
  });
  await openAccount(page);
  const notice = onlyHere(page);
  await expect(notice.count).toHaveText('2 items only on this device');
  await expect(notice.toggle).toHaveText('See items');
  await notice.toggle.click();
  await expect(notice.list).toHaveText([
    'CabinOver the size limit for a place',
    'Long tourOver the size limit for a route',
  ]);
  await page.context().close();
});

// An hour before a fixed time (UTC, as the tests run): the same day at
// noon, the day before just past midnight.
for (const { day, now, shown } of [
  {
    day: 'the same day',
    now: '2026-12-16T12:30:00.000Z',
    shown: 'Last synced at 11:30 AM',
  },
  {
    day: 'the day before',
    now: '2026-12-17T00:30:00.000Z',
    shown: 'Last synced on Dec 16 at 11:30 PM',
  },
])
  test(`a time kept from before is the last sync, never this one (${day})`, async ({
    browser,
  }) => {
    const cookie = await signedIn(ADDRESS);
    const lastSync = new Date(Date.parse(now) - 60 * 60_000).toISOString();
    const page = await device(browser, {
      jar: new CookieJar(cookie),
      sync: { active: true, email: ADDRESS, lastSync },
      rows: { routes: [record()] },
      now: new Date(now),
    });
    // The page opens again and its sync does not get through: the time kept
    // stays, neither cleared nor moved to now.
    await page.route(`**${SYNC_PATH}**`, (route) => route.abort());
    await page.reload();
    await openAccount(page);
    await expect(page.locator('#account-synced')).toHaveText(shown);
    expect((await syncState(page))?.lastSync).toBe(lastSync);
    await expect(page.locator('#account-only-here')).toBeHidden();
    await page.context().close();
  });

/** The account's own deletion requests, as `requests` counts them. */
const CODE_PATH = '/deletion/code';
const CONFIRM_PATH = '/deletion/confirm';
const DELETE_PATH = '/account/deletion';

/** A device signed in through My account, Turnstile passing by itself or,
 * with `challenge`, once asked. */
async function signedInDevice(
  browser: Browser,
  {
    email = ADDRESS,
    challenge,
    ...options
  }: Parameters<typeof device>[1] & {
    email?: string;
    challenge?: boolean;
  } = {},
) {
  const asked = requests();
  const cookie = await signedIn(email);
  const page = await device(browser, {
    rows: { routes: [record()] },
    ...options,
    seen: asked.seen,
    jar: new CookieJar(cookie),
    sync: { active: true, account: await userId(), email },
    beforeReload: (page) => void mockTurnstile(page, undefined, { challenge }),
  });
  await openAccount(page);
  return { page, asked };
}

/** The deletion at the step of its code, as `simulatedSignIn` has the
 * sign-in's: the codes entered, each answered with no Worker and no email. */
async function simulatedDeletion(
  browser: Browser,
  options: Parameters<typeof signedInDevice>[1] = {},
) {
  const { page, asked } = await signedInDevice(browser, options);
  const { code, signIn } = simulatedReplies();
  const replies = { code, confirm: signIn };
  const confirms: string[] = [];
  await page.route(`**${CODE_PATH}`, (route) =>
    answerWith(route, replies.code()),
  );
  await page.route(`**${CONFIRM_PATH}`, async (route) => {
    confirms.push((route.request().postDataJSON() as { code: string }).code);
    await answerWith(route, replies.confirm());
  });
  await askForDeletion(page);
  return {
    page,
    asked,
    replies,
    confirms,
    otp: page.locator('#account-delete-otp'),
    resend: page.locator('#account-delete-resend'),
    cancel: page.locator('#account-delete-3 .account-delete-cancel'),
    said: page.locator('#account-delete-error-3'),
    notice: noticeOf(page),
  };
}
async function unansweredDeletion(
  ...args: Parameters<typeof simulatedDeletion>
): ReturnType<typeof simulatedDeletion> {
  const sheet = await simulatedDeletion(...args);
  sheet.replies.confirm = () => new Promise<never>(() => undefined);
  return sheet;
}

test('delete the account in four steps, from its final button only', async ({
  browser,
}) => {
  const { page, asked } = await signedInDevice(browser);
  const dialog = page.locator('#account-delete-dialog');
  const codes = sent.length;
  await page.locator('#account-delete').click();
  await deletionStep(page, 1);
  await expect(dialog).toContainText('1 of 4');
  await expect(dialog).toContainText(
    'The account and its synced routes and favorites will be deleted.',
  );
  await expect(dialog).toContainText(
    'The copies already saved in this browser stay.',
  );
  // All of the card downloads the account's data, with why under its name.
  const download = page.locator('#account-delete-download');
  await expect(download).toHaveText(
    'Download my account dataKeep a copy before deleting',
  );
  const file = page.waitForEvent('download');
  await page.locator('.delete-download-why').click();
  expect((await file).suggestedFilename()).toMatch(/^nautavo-account-.*json$/);
  await expect(download).toBeEnabled();
  await page.locator('#account-delete-next').click();

  // The address, whole, and no field; nothing is sent before Send code, even
  // right after signing in.
  await deletionStep(page, 2);
  await expect(page.locator('#account-delete-email')).toHaveText(ADDRESS);
  await expect(dialog.locator('input:visible')).toHaveCount(0);
  expect(asked.count(CODE_PATH)).toBe(0);
  await page.locator('#account-delete-send').dblclick();
  await deletionStep(page, 3);
  expect(sent.length).toBe(codes + 1);
  await expect(page.locator('#account-delete-sent')).toHaveText(
    `We sent a code to ${ADDRESS}. It is valid for 10 minutes.`,
  );
  // Said once, in the notice at the top alone.
  await expect(noticeOf(page)).toHaveText('Code sent.');
  await expect(
    page.locator('#account-delete-3').getByText('Code sent.'),
  ).toHaveCount(0);

  // Filled in with its spaces, the code is checked by itself, which deletes
  // nothing.
  const otp = page.locator('#account-delete-otp');
  await expect(otp).toHaveAttribute('autocomplete', 'one-time-code');
  await otp.press('Enter');
  await expect(page.locator('#account-delete-error-3')).toHaveText(
    'Enter the 6-digit code.',
  );
  await expect(otp).toBeFocused();
  await expect(page.locator('#account-delete-word')).toBeHidden();
  expect(asked.count(CONFIRM_PATH)).toBe(0);
  await otp.fill(` ${lastCode().slice(0, 3)} ${lastCode().slice(3)} `);
  await deletionStep(page, 4);
  // Its own step says the code was taken: no strip and no notice.
  await expect(page.locator('.snackbar-bar')).toHaveCount(0);
  await expect(dialog).not.toContainText('Code confirmed');
  expect(asked.count(CONFIRM_PATH)).toBe(1);
  expect(asked.count(DELETE_PATH)).toBe(0);
  expect(await count('user')).toBe(1);

  // Only the word turns the final button on, and only the button deletes:
  // Enter (Done on a phone) ends the typing.
  const confirm = page.locator('#account-delete-confirm');
  const word = page.locator('#account-delete-word');
  await word.fill('delet');
  await expect(confirm).toBeDisabled();
  await word.fill('delete');
  await expect(confirm).toBeEnabled();
  await word.press('Enter');
  await expect(word).not.toBeFocused();
  expect(asked.count(DELETE_PATH)).toBe(0);
  expect(await count('user')).toBe(1);

  await confirm.dblclick();
  await expect(page.locator('#account-delete-done-title')).toBeFocused();
  await expect(page.locator('#account-delete-done')).toContainText(
    'Your session has ended.',
  );
  expect(asked.count(DELETE_PATH)).toBe(1);
  expect(await count('user')).toBe(0);
  expect((await syncState(page))?.email).toBeUndefined();
  await page.locator('#account-delete-saved').click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('#saved-area')).toBeVisible();
  expect(await libraryEntry(page, 'routes')).toHaveLength(1);
  await page.locator('#nav-account').click();
  await expect(page.locator('#account-out')).toBeVisible();
});

test('a code of the deletion goes once by itself, a wrong one never twice, and none deletes', async ({
  browser,
}) => {
  const { page, asked, replies, confirms, otp, resend, said } =
    await simulatedDeletion(browser);
  await page.clock.install();
  /** Each time the step says why, as an alert is read. */
  await said.evaluate((line) => {
    const told: string[] = [];
    Object.assign(window, { told });
    new MutationObserver(() => {
      if (line.textContent) told.push(line.textContent);
    }).observe(line, { childList: true, characterData: true, subtree: true });
  });
  const told = () =>
    page.evaluate(() => (window as unknown as { told: string[] }).told);
  const wrong = 'Wrong code. Check it and try again.';
  const first = held({ status: 400, json: { code: 'INVALID_OTP' } });
  replies.confirm = () => first.answer;
  await otp.focus();
  await page.keyboard.type('116088');
  await expect(resend).toHaveText('Checking the code…');
  await expect(resend).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('#account-delete-progress')).toHaveText(
    'Checking the code…',
  );
  // Enter held down, right after the sixth digit.
  await page.keyboard.down('Enter');
  for (let i = 0; i < 4; i++) await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  first.give();
  await expect(said).toHaveText(wrong);
  await expect(otp).toBeFocused();
  await expect(otp).toHaveAttribute('aria-invalid', 'true');
  expect(confirms).toEqual(['116088']);
  // The same one, typed or by Enter: refused here, and said again.
  await page.clock.runFor(REPEAT_MS);
  await page.keyboard.type('116088');
  await expect.poll(told).toEqual([wrong, wrong]);
  await expect(otp).toHaveAttribute('aria-invalid', 'true');
  await page.clock.runFor(REPEAT_MS);
  await page.keyboard.press('Enter');
  await expect.poll(told).toEqual([wrong, wrong, wrong]);
  await expect(said).toHaveText(wrong);
  expect(confirms).toHaveLength(1);
  // Two digits corrected in a row are one try.
  await pauseClock(page);
  await page.keyboard.press('Home');
  await page.keyboard.type('22');
  await expect(otp).toHaveValue('226088');
  await page.clock.runFor(900);
  expect(confirms).toHaveLength(1);
  await page.clock.runFor(200);
  await expect.poll(() => confirms).toEqual(['116088', '226088']);
  await expect(said).toHaveText(wrong);
  // Another code sent: nothing is known of it.
  await resend.click();
  await page.clock.runFor(500);
  await expect(otp).toHaveValue('');
  await otp.fill('116088');
  await expect.poll(() => confirms).toHaveLength(3);
  await deletionStepIs(page, 3);
  expect(asked.count(DELETE_PATH)).toBe(0);
  expect(await count('user')).toBe(1);
});

test('a code of the deletion entered during another request goes once that one fails', async ({
  browser,
}) => {
  const { page, replies, confirms, otp, resend, said } =
    await simulatedDeletion(browser);
  const first = held({ status: 400, json: { code: 'INVALID_OTP' } });
  replies.confirm = () => first.answer;
  await otp.focus();
  await page.keyboard.type('012344');
  await expect.poll(() => confirms).toEqual(['012344']);
  await page.keyboard.press('Backspace');
  await page.keyboard.type('5');
  expect(confirms).toHaveLength(1);
  first.give();
  await expect.poll(() => confirms).toEqual(['012344', '012345']);
  await expect(said).toBeVisible();
  // A new code not sent leaves the last one good, and what was typed goes.
  const failed = held({ status: 503, json: {} });
  replies.code = () => failed.answer;
  await expect(resend).not.toHaveAttribute('aria-disabled');
  await resend.click();
  await expect(resend).toHaveText('Sending code…');
  await otp.fill('678901');
  expect(confirms).toHaveLength(2);
  failed.give();
  await expect.poll(() => confirms).toEqual(['012344', '012345', '678901']);
});

test('a code of the deletion typed offline was not spent: back from Cancel, it still works', async ({
  browser,
}) => {
  const { page } = await signedInDevice(browser);
  await askForDeletion(page);
  const codes = sent.length;
  const otp = page.locator('#account-delete-otp');
  await page.context().setOffline(true);
  await otp.fill(lastCode());
  await expect(page.locator('#account-delete-error-3')).toHaveText(
    'Could not check the code. Check your connection and type it again.',
  );
  await page.context().setOffline(false);
  await page.locator('#account-delete-3 .account-delete-cancel').click();
  // Within the minute, Send code goes back to that one.
  await askForDeletion(page);
  expect(sent).toHaveLength(codes);
  await otp.fill(lastCode());
  await deletionStep(page, 4);
});

for (const { why, answer, words } of [
  {
    why: 'a lost connection',
    answer: 'lost',
    words: 'Could not check the code. Check your connection and type it again.',
  },
  {
    why: 'a failing server',
    answer: { status: 503, json: {} },
    words: 'Could not check the code. Check your connection and type it again.',
  },
  {
    why: 'a limit',
    answer: { status: 429, headers: { 'X-Retry-After': '90' }, json: {} },
    words: 'Too many attempts. Try again in 90s.',
  },
] satisfies { why: string; answer: Reply; words: string }[])
  test(`the deletion's code stays after ${why} and goes when typed again, never later by itself`, async ({
    browser,
  }) => {
    const { page, replies, confirms, otp, resend, said } =
      await simulatedDeletion(browser);
    await page.clock.install();
    replies.confirm = () => answer;
    await otp.focus();
    await page.keyboard.type('512345');
    await expect(said).toHaveText(words);
    await expect(resend).not.toHaveAttribute('aria-disabled');
    await expect(otp).toHaveValue('512345');
    await expect(otp).not.toHaveAttribute('aria-invalid');
    if (why === 'a limit') {
      await page.keyboard.type('654321');
      await expect(otp).toHaveValue('654321');
      await expect(said).toHaveText(/^Too many attempts/);
    }
    await page.clock.fastForward(91_000);
    await page.waitForTimeout(200);
    expect(confirms).toEqual(['512345']);
    replies.confirm = () => ({ json: { authorization: 'simulated' } });
    await page.keyboard.type('512345');
    await deletionStep(page, 4);
    expect(confirms).toEqual(['512345', '512345']);
    await expect(page.locator('#account-delete-confirm')).toBeDisabled();
  });

for (const when of ['before it goes', 'while it is checked'] as const)
  test(`Cancel gives up a code of the deletion ${when}`, async ({
    browser,
  }) => {
    const { page, asked, replies, confirms, otp, cancel, said } =
      await simulatedDeletion(browser);
    await page.clock.install();
    await otp.focus();
    await page.keyboard.type('116088');
    await expect(said).toBeVisible();
    const right = held({ json: { authorization: 'simulated' } });
    replies.confirm = () => right.answer;
    await page.keyboard.press('Home');
    await page.keyboard.type('2');
    if (when === 'while it is checked') {
      await page.keyboard.press('Enter');
      await expect.poll(() => confirms).toHaveLength(2);
    }
    const tried = confirms.length;
    await cancel.click();
    await expect(page.locator('#account-delete-dialog')).toBeHidden();
    right.give();
    await page.clock.runFor(2000);
    await askForDeletion(page);
    await expect(otp).toHaveValue('');
    await expect(said).toBeHidden();
    await page.clock.runFor(2000);
    await page.waitForTimeout(200);
    await deletionStepIs(page, 3);
    expect(confirms).toHaveLength(tried);
    expect(asked.count(DELETE_PATH)).toBe(0);
  });

test('a code of the deletion that is over is what is said, not the one corrected meanwhile', async ({
  browser,
}) => {
  const { page, replies, confirms, otp, said } =
    await simulatedDeletion(browser);
  await page.clock.install();
  const over = held({ status: 400, json: { code: 'TOO_MANY_ATTEMPTS' } });
  replies.confirm = () => over.answer;
  await otp.focus();
  await page.keyboard.type('111111');
  await expect.poll(() => confirms).toHaveLength(1);
  await page.keyboard.press('Home');
  await page.keyboard.type('2');
  over.give();
  await expect(said).toHaveText('Too many tries. Ask for a new code.');
  await page.clock.runFor(1500);
  await page.waitForTimeout(200);
  await expect(said).toHaveText('Too many tries. Ask for a new code.');
  await expect(otp).toHaveValue('211111');
  expect(confirms).toEqual(['111111']);
});

test('the right code corrected as it is checked opens the last step, and says nothing after', async ({
  browser,
}) => {
  const { page, asked, replies, confirms, otp } =
    await simulatedDeletion(browser);
  const right = held({ json: { authorization: 'simulated' } });
  replies.confirm = () => right.answer;
  await otp.focus();
  await page.keyboard.type('111111');
  await expect.poll(() => confirms).toHaveLength(1);
  await page.keyboard.press('Home');
  await page.keyboard.type('2');
  right.give();
  await deletionStep(page, 4);
  await page.waitForTimeout(1500);
  await expect(page.locator('#account-delete-title-4')).toBeFocused();
  await expect(page.locator('#account-delete-error-4')).toBeHidden();
  expect(confirms).toHaveLength(1);
  // The word alone turns the button on.
  const confirm = page.locator('#account-delete-confirm');
  await expect(confirm).toBeDisabled();
  await page.locator('#account-delete-word').fill('DELET');
  await expect(confirm).toBeDisabled();
  expect(asked.count(DELETE_PATH)).toBe(0);
});

test("Privacy's card holds two actions, each with its own name, focus and effect", async ({
  browser,
}) => {
  const { page, asked } = await signedInDevice(browser);
  const card = page.getByRole('group', { name: 'Privacy' });
  const save = card.getByRole('button', {
    name: 'Download my account data',
    exact: true,
  });
  const remove = card.getByRole('button', {
    name: 'Delete account',
    exact: true,
  });
  const dialog = page.locator('#account-delete-dialog');
  const codes = sent.length;
  let downloads = 0;
  page.on('download', () => downloads++);

  // Sign out, the download, then the deletion, and back.
  await page.locator('#account-sign-out').focus();
  for (const [key, row] of [
    ['Tab', save],
    ['Tab', remove],
    ['Shift+Tab', save],
  ] as const) {
    await page.keyboard.press(key);
    await expect(row).toBeFocused();
    await expect(row).toHaveCSS('outline-style', 'solid');
  }

  // The whole row takes the tap, its far end too.
  const end = async (row: typeof save) => {
    const { width, height } = (await row.boundingBox())!;
    await row.click({ position: { x: width - 4, y: height / 2 } });
  };
  // The download only downloads, by key and by pointer.
  for (const act of [() => page.keyboard.press('Enter'), () => end(save)]) {
    const download = page.waitForEvent('download');
    await act();
    await download;
    await expect(save).toBeEnabled();
    await expect(dialog).toBeHidden();
  }
  expect(downloads).toBe(2);

  // The deletion only opens its first step, by key and by pointer.
  await remove.focus();
  for (const act of [() => page.keyboard.press('Enter'), () => end(remove)]) {
    await act();
    await deletionStep(page, 1);
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await expect(remove).toBeFocused();
  }
  expect(downloads).toBe(2);
  expect(sent.length).toBe(codes);
  expect(asked.count(DELETE_PATH)).toBe(0);
  expect(await count('user')).toBe(1);
});

test('Cancel and Escape keep the account in every step, and the next time starts over', async ({
  browser,
}) => {
  const { page, asked } = await signedInDevice(browser, { challenge: true });
  await page.clock.install();
  const dialog = page.locator('#account-delete-dialog');
  const cancel = dialog.getByRole('button', { name: 'Cancel' });
  const verify = dialog.getByRole('button', { name: 'Verify' });
  const closed = async () => {
    await expect(dialog).toBeHidden();
    await expect(page.locator('#account-delete')).toBeFocused();
    expect(asked.count(DELETE_PATH)).toBe(0);
    expect(await count('user')).toBe(1);
  };
  await page.locator('#account-delete').click();
  await cancel.click();
  await closed();

  // With the check at work, its pass is given up and no code is asked for.
  await page.locator('#account-delete').click();
  await page.locator('#account-delete-next').click();
  await page.locator('#account-delete-send').click();
  await expect(verify).toBeVisible();
  await cancel.click();
  await closed();
  expect(asked.count(CODE_PATH)).toBe(0);

  // A code sent, then its confirmation's answer late: neither moves the
  // sheet opened again.
  await page.locator('#account-delete').click();
  await deletionStep(page, 1);
  await page.locator('#account-delete-next').click();
  await page.locator('#account-delete-send').click();
  await verify.click();
  await deletionStep(page, 3);
  const gate = held(null);
  await page.route(`**${CONFIRM_PATH}`, async (route) => {
    await gate.answer;
    await route.fallback();
  });
  await page.locator('#account-delete-otp').fill(lastCode());
  await expect(page.locator('#account-delete-resend')).toHaveText(
    'Checking the code…',
  );
  await page.keyboard.press('Escape');
  await closed();
  await page.locator('#account-delete').click();
  const answered = page.waitForResponse(`**${CONFIRM_PATH}`);
  gate.give();
  await answered;
  await deletionStep(page, 1);

  // That code may be spent, so another is needed, once its minute is over.
  await page.locator('#account-delete-next').click();
  const send = page.locator('#account-delete-send');
  await expect(send).toHaveText(/^New code in \d+s$/);
  await expect(send).toHaveAccessibleName('Send code');
  await send.click({ force: true });
  await expect(noticeOf(page)).toHaveText(/^New code in \d+s\.$/);
  await deletionStepIs(page, 2);
  await passCodeWait();
  await page.clock.fastForward(61_000);
  await expect(send).toHaveText('Send code');

  // Confirmed and cancelled at the end: the code is asked for again.
  await send.click();
  await verify.click();
  await deletionStep(page, 3);
  await expect(page.locator('#account-delete-otp')).toHaveValue('');
  await page.locator('#account-delete-otp').fill(lastCode());
  await deletionStep(page, 4);
  await page.locator('#account-delete-word').fill('DELETE');
  await cancel.click();
  await closed();
  await page.locator('#account-delete').click();
  await deletionStep(page, 1);
  await expect(page.locator('#account-delete-word')).toHaveValue('');
});

test('the deletion says why a code was not sent, taken or replaced, and stays where it was', async ({
  browser,
}) => {
  const { page } = await signedInDevice(browser);
  await page.clock.install();
  const said = (n: number) => page.locator(`#account-delete-error-${n}`);
  const nextMinute = async () => {
    await passCodeWait();
    await page.clock.fastForward(61_000);
  };
  await page.locator('#account-delete').click();
  await page.locator('#account-delete-next').click();
  // A code that could not be sent is never said to be sent.
  mocks.resendStatus = 429;
  await page.locator('#account-delete-send').click();
  await expect(said(2)).toHaveText(
    'The code could not be sent. Try again later.',
  );
  await expect(said(2)).toHaveRole('alert');
  await expect(page.locator('#account-delete-send')).toBeFocused();
  await expect(page.locator('#account-delete-send')).toHaveText('Send code');
  mocks.resendStatus = 200;
  await env.DB.prepare('DELETE FROM rate_limit').run();
  await page.locator('#account-delete-send').click();
  await deletionStep(page, 3);

  // Wrong: the focus goes back to it, and it is said.
  const otp = page.locator('#account-delete-otp');
  const first = lastCode();
  await otp.fill(otherCode());
  await expect(said(3)).toHaveText('Wrong code. Check it and try again.');
  await expect(otp).toBeFocused();
  await expect(otp).toHaveAttribute('aria-invalid', 'true');

  // A new code not sent leaves what was typed, and the last code good.
  await otp.fill(first.slice(0, 5));
  await nextMinute();
  mocks.resendStatus = 429;
  await page.locator('#account-delete-resend').click();
  await expect(said(3)).toHaveText(
    'The code could not be sent. Try again later.',
  );
  await expect(otp).toHaveValue(first.slice(0, 5));
  // Not sent, so it does not wait.
  await expect(page.locator('#account-delete-resend')).toHaveText(
    'Send a new code',
  );
  mocks.resendStatus = 200;
  await page.locator('#account-delete-resend').click();
  await expect(noticeOf(page)).toHaveText('Code sent.');
  await expect(said(3)).toBeHidden();
  await expect(page.locator('#account-delete-resend')).toBeFocused();
  await expect(otp).toHaveValue('');

  // Expired: said, and nothing moves on.
  const expire = () =>
    env.DB.prepare('UPDATE verification SET expiresAt = ?1')
      .bind('2026-01-01T00:00:00.000Z')
      .run();
  await expire();
  await otp.fill(lastCode());
  await expect(said(3)).toHaveText('This code has expired. Ask for a new one.');
  // No answer about the code: it stays, to be sent again.
  await page.route(`**${CONFIRM_PATH}`, (route) => route.abort());
  await page.clock.fastForward(REPEAT_MS);
  await otp.press('Enter');
  await expect(said(3)).toHaveText(
    'Could not check the code. Check your connection and type it again.',
  );
  await expect(otp).toHaveValue(lastCode());
  await page.unroute(`**${CONFIRM_PATH}`);

  // The confirmation expired: back to asking for a code, nothing deleted.
  await env.DB.prepare('DELETE FROM rate_limit').run();
  await page.clock.fastForward(61_000);
  await page.locator('#account-delete-resend').click();
  await expect(noticeOf(page)).toHaveText('Code sent.');
  await otp.fill(lastCode());
  await deletionStep(page, 4);
  await expire();
  await page.locator('#account-delete-word').fill('DELETE');
  await page.locator('#account-delete-confirm').click();
  await deletionStep(page, 2);
  await expect(said(2)).toHaveText(
    'The confirmation expired. Ask for a new code.',
  );
  expect(await count('user')).toBe(1);
});

for (const [name, answer] of [
  ['lost', (route: Route) => route.abort()],
  ['broken', (route: Route) => route.fulfill({ status: 500, json: {} })],
  ['unclear', (route: Route) => route.fulfill({ json: {} })],
] as const)
  test(`a ${name} answer to the deletion says it is not known, and asks nothing again`, async ({
    browser,
  }) => {
    const { page } = await signedInDevice(browser);
    let asked = 0;
    await page.route(`**${DELETE_PATH}`, async (route) => {
      asked++;
      await answer(route);
    });
    await confirmDeletion(page);
    await page.locator('#account-delete-confirm').click();
    await expect(page.locator('#account-delete-error-4')).toHaveText(
      'Could not confirm whether the account was deleted.',
    );
    await expect(page.locator('#account-delete-done')).toBeHidden();
    await expect(page.locator('#account-delete-confirm')).toBeHidden();
    await expect(page.locator('#account-delete-close')).toBeFocused();
    await page.locator('#account-delete-close').click();
    await expect(page.locator('#account-delete-dialog')).toBeHidden();
    await expect(page.locator('#account-in')).toBeVisible();
    expect(asked).toBe(1);
  });

test('a slow deletion says so and offers no way back', async ({ browser }) => {
  const { page } = await signedInDevice(browser);
  const gate = held(null);
  await page.route(`**${DELETE_PATH}`, async (route) => {
    await gate.answer;
    await route.fallback();
  });
  await confirmDeletion(page);
  await page.locator('#account-delete-confirm').click();
  await expect(page.locator('#account-delete-confirm')).toHaveText(
    'Deleting the account…',
  );
  await expect(page.locator('#account-delete-progress')).toHaveText(
    'Deleting the account…',
  );
  await expect(
    page.locator('#account-delete-4 .account-delete-cancel'),
  ).toBeDisabled();
  // However many times: a browser may close a sheet at the second one.
  for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  await expect(page.locator('#account-delete-dialog')).toBeVisible();
  await expect(page.locator('#account-delete-confirm')).toBeFocused();
  gate.give();
  await expect(page.locator('#account-delete-done-title')).toBeFocused();
  // Escape closes the receipt on the sign-in.
  await page.keyboard.press('Escape');
  await expect(page.locator('#account-title')).toBeFocused();
  await expect(page.locator('#account-out')).toBeVisible();
  expect(await count('user')).toBe(0);
});

test('a session that ended meanwhile deletes nothing and asks to sign in', async ({
  browser,
}) => {
  const { page } = await signedInDevice(browser);
  await confirmDeletion(page);
  await env.DB.prepare('DELETE FROM session').run();
  await page.locator('#account-delete-confirm').click();
  await expect(page.locator('#account-delete-dialog')).toBeHidden();
  await expect(page.locator('#account-out')).toBeVisible();
  await expect(noticeOf(page)).toHaveText('Your session ended. Sign in again.');
  expect(await count('user')).toBe(1);
});

/** How a session may end with the deletion's sheet open: what is done before
 * it opens, and with it open. */
const SESSION_ENDS = {
  'its download is refused': {
    open: async (page: Page) => {
      await env.DB.prepare('DELETE FROM session').run();
      await page.locator('#account-delete-download').click();
      await expect(page.locator('#account-delete-error-1')).not.toHaveText('');
      await expect(page.locator('#account-delete-download')).toBeFocused();
    },
  },
  'an automatic sync is refused': { late: true },
  'Sync now is refused': {
    late: true,
    before: (page: Page) => page.locator('#account-sync').click(),
  },
  'another tab signs out': {
    open: async (page: Page, jar: CookieJar) => {
      const tab = await anotherTab(page, jar);
      await openAccount(tab);
      await tab.locator('#account-sign-out').click();
      await expect(tab.locator('#account-out')).toBeVisible();
      await tab.close();
      // As the person comes back to it, which a headless browser may not say.
      await page.evaluate(() => dispatchEvent(new Event('focus')));
    },
  },
} as const satisfies Record<
  string,
  {
    /** Its sync is refused once the sheet is open. */
    late?: boolean;
    before?: (page: Page) => Promise<void>;
    open?: (page: Page, jar: CookieJar) => Promise<void>;
  }
>;
for (const [end, how] of Object.entries(SESSION_ENDS))
  for (const { language, by } of [
    { language: 'en-US', by: 'Cancel' },
    { language: 'pt-BR', by: 'Escape' },
  ])
    test(`the deletion's sheet closed by ${by} after ${end} leaves the focus on the title of My account (${language}) (#565)`, async ({
      browser,
    }) => {
      const jar = new CookieJar(await signedIn(ADDRESS));
      const gate = held(null);
      const asked = 'before' in how;
      let refusing = 'late' in how && !asked;
      const page = await device(browser, {
        jar,
        language,
        sync: {
          active: true,
          account: await userId(),
          email: ADDRESS,
          signedInAt: new Date().toISOString(),
        },
        answer: async (path, response) => {
          if (path !== SYNC_PATH || !refusing) return response;
          await gate.answer;
          return Response.json({}, { status: 401 });
        },
      });
      await openAccount(page);
      if (asked) {
        await expect
          .poll(async () => (await syncState(page))?.lastSync)
          .toBeTruthy();
        refusing = true;
        await how.before(page);
      }
      await hearSnackbar(page);
      await page.locator('#account-delete').click();
      await deletionStep(page, 1);
      if ('open' in how) await how.open(page, jar);
      gate.give();
      await expect(page.locator('#account-in')).toBeHidden();
      const sheet = page.locator('#account-delete-dialog');
      if (by === 'Escape') await page.keyboard.press('Escape');
      else await sheet.locator('.account-delete-cancel:visible').click();
      await expect(sheet).toBeHidden();
      await expect(page.locator('#account-title')).toBeFocused();
      await expect(page.locator('#account-out')).toBeVisible();
      const words =
        language === 'pt-BR'
          ? 'Sua sessão terminou. Entre de novo.'
          : 'Your session ended. Sign in again.';
      // Only a sync asked for says it apart from what the area shows, once.
      await expect
        .poll(async () => (await heard(page, words)).length)
        .toBe(asked ? 1 : 0);
    });

for (const language of ['en-US', 'pt-BR'])
  test(`the download of the account's data keeps the focus on its button, taken or refused, and asks once (${language}) (#565)`, async ({
    browser,
  }) => {
    let refused = false;
    const gates: ReturnType<typeof held<null>>[] = [];
    const page = await device(browser, {
      jar: new CookieJar(await signedIn(ADDRESS)),
      sync: { active: true, email: ADDRESS },
      language,
      answer: async (path, response) => {
        if (path !== EXPORT_PATH) return response;
        const gate = held(null);
        gates.push(gate);
        await gate.answer;
        return refused ? Response.json({}, { status: 500 }) : response;
      },
    });
    await openAccount(page);
    let asked = 0;
    for (const [id, line] of [
      ['#account-export', '#account-status'],
      ['#account-delete-download', '#account-delete-error-1'],
    ]) {
      if (id !== '#account-export') {
        await page.locator('#account-delete').click();
        await deletionStep(page, 1);
      }
      const button = page.locator(id);
      for (refused of [false, true]) {
        await button.focus();
        await page.keyboard.down('Enter');
        await expect(button).toContainText(
          language === 'pt-BR' ? 'Exportando…' : 'Exporting…',
        );
        await expect(button).toBeDisabled();
        await button.click({ force: true });
        await expect.poll(() => gates.length).toBe(++asked);
        await expect(button).toBeFocused();
        gates.at(-1)!.give();
        if (refused) await expect(page.locator(line)).not.toHaveText('');
        await expect(button).toBeEnabled();
        await expect(button).toBeFocused();
        // Still held down, Enter asks for no other.
        await page.keyboard.down('Enter');
        await page.keyboard.up('Enter');
        await expect(button).toBeEnabled();
        expect(gates).toHaveLength(asked);
      }
    }
    // The session still good, the sheet gives the focus back to its button.
    await page.keyboard.press('Escape');
    await expect(page.locator('#account-delete')).toBeFocused();
  });

test('a check passed for New code gives the focus back to it in the sign-in (#565)', async ({
  browser,
}) => {
  const { page, send, otp, notice, verify } = await simulatedSignIn(browser, {
    challenge: true,
  });
  await send.click();
  await verify.press('Enter');
  await expect(otp).toBeFocused();
  const again = page.locator('#account-resend');
  await again.press('Enter');
  await verify.press('Enter');
  await expect(notice).toHaveText('Code sent.');
  await expect(again).toBeFocused();
});

test("the deletion's check, its code sent or refused, gives the focus back to the button that asked for it (#565)", async ({
  browser,
}) => {
  const { page } = await signedInDevice(browser, { challenge: true });
  await page.clock.install();
  const verify = page.getByRole('button', { name: 'Verify' });
  await page.locator('#account-delete').click();
  await page.locator('#account-delete-next').click();
  // Refused after the check: the step stays.
  await page.route(`**${CODE_PATH}`, (route) =>
    route.fulfill({ status: 500, json: {} }),
  );
  const send = page.locator('#account-delete-send');
  await send.click();
  await verify.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#account-delete-error-2')).not.toHaveText('');
  await expect(send).toBeFocused();
  await page.unroute(`**${CODE_PATH}`);
  await send.click();
  await verify.press('Enter');
  await deletionStep(page, 3);
  await passCodeWait();
  await page.clock.fastForward(61_000);
  const again = page.locator('#account-delete-resend');
  await again.click();
  await verify.press('Enter');
  await expect(noticeOf(page)).toHaveText('Code sent.');
  await expect(again).toBeFocused();
});

test("a phone's keyboard leaves the deletion's field and buttons in view", async ({
  browser,
}) => {
  const { page } = await signedInDevice(browser, {
    viewport: { width: 390, height: 844 },
  });
  await askForDeletion(page);
  await page.locator('#account-delete-otp').focus();
  // The visible part of the page, cut by the keyboard as on an iPhone.
  await page.evaluate(() => {
    Object.defineProperty(visualViewport, 'height', {
      configurable: true,
      value: 508,
    });
    visualViewport!.dispatchEvent(new Event('resize'));
  });
  for (const control of [
    '#account-delete-title-3',
    '#account-delete-otp',
    '#account-delete-3 .account-delete-cancel',
  ]) {
    const box = (await page.locator(control).boundingBox())!;
    expect(box.y, control).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height, control).toBeLessThanOrEqual(508);
  }
});

test('the email field offers the last address that signed in here, and only that one', async ({
  browser,
}) => {
  const page = await device(browser);
  await mockTurnstile(page);
  await page.reload();
  const email = page.locator('#account-email');
  const otp = page.locator('#account-otp');
  /** The addresses in the page's own storage. */
  const kept = () =>
    page.evaluate(() =>
      (Object.values(localStorage) as string[]).filter((value) =>
        value.includes('@'),
      ),
    );
  /** Loads the page again, still on My account, signed out. */
  const again = async () => {
    await page.reload();
    await expect(page.locator('#account-out')).toBeVisible();
  };
  const enter = async (address: string) => {
    await email.fill(address);
    await page.locator('#account-send').click();
    await expect(otp).toBeFocused();
  };
  await openSignIn(page);
  await expect(email).toHaveValue('');
  // A code asked for, or a wrong one, signs nobody in: nothing is kept.
  await enter('typo@example.com');
  await otp.fill(otherCode());
  await expect(otp).toHaveAttribute('aria-invalid', 'true');
  expect(await kept()).toEqual([]);
  await again();
  await expect(email).toHaveValue('');
  await enter(LONG_ADDRESS.toUpperCase());
  await otp.fill(lastCode());
  await expect(page.locator('#account-in-email')).toHaveText(LONG_ADDRESS);
  // The address alone, never the code.
  expect(await kept()).toEqual([LONG_ADDRESS]);
  await page.locator('#account-sign-out').click();
  await expect(email).toHaveValue(LONG_ADDRESS.toUpperCase());
  await again();
  await expect(email).toHaveValue(LONG_ADDRESS);
  // It can be changed, and one that did not sign in does not take its place.
  await email.fill('typo@example.com');
  await again();
  await expect(email).toHaveValue(LONG_ADDRESS);
  await enter(ADDRESS);
  await otp.fill(lastCode());
  await expect(page.locator('#account-in-email')).toHaveText(ADDRESS);
  expect(await kept()).toEqual([ADDRESS]);
  // It goes with its account.
  await confirmDeletion(page);
  await page.locator('#account-delete-confirm').click();
  await expect(page.locator('#account-delete-done-title')).toBeFocused();
  expect(await kept()).toEqual([]);
  await page.locator('#account-delete-saved').click();
  await page.locator('#nav-account').click();
  await expect(email).toHaveValue('');
  await again();
  await expect(email).toHaveValue('');
});

test('an ended session asks to sign in again, with its address, and stops syncing', async ({
  browser,
}) => {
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
  await openSignIn(page);
  await expect(page.locator('#account-sign-in-title')).toHaveText('Sign in');
  await expect(page.locator('#account-email')).toHaveValue(ADDRESS);
});

/**
 * Layout problems in My account and the account's open sheet: anything past an edge or below the screen,
 * text meant for one line that wraps, and an address shown cut that does
 * not keep the whole as its title. Measured once a frame's sizes are
 * observed, as it is drawn: Turnstile's widget has a height before the form
 * makes room for it, in that same frame (`followCheck`, src/turnstile.ts).
 */
const layoutProblems = (page: Page) =>
  page.evaluate(async () => {
    // Not a timer: some of the tests hold the page's clock.
    await new Promise((observed) =>
      new ResizeObserver(observed).observe(document.body),
    );
    const out: string[] = [];
    const sheet = document.querySelector<HTMLElement>(
      'dialog.account-delete-sheet[open]',
    );
    const roots = sheet ? [sheet] : [document.getElementById('account-area')!];
    // The steps of the sign-in in the area.
    const flow = sheet
      ? null
      : document.querySelector<HTMLElement>('#account-out:not([hidden])');
    const shown = (element: Element) =>
      element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== 'hidden';
    for (const root of roots) {
      const box = root.getBoundingClientRect();
      for (const element of root.querySelectorAll<HTMLElement>('*'))
        if (
          shown(element) &&
          // The notice is placed on the screen, not in the sheet.
          !element.closest('#snackbar') &&
          element.getBoundingClientRect().right > box.right + 1
        )
          out.push(`${element.id || element.className} overflows`);
      if (sheet && box.bottom > innerHeight + 1)
        out.push('sheet below the screen');
    }
    const inRoots = (element: Element | null) =>
      Boolean(element) && roots.some((root) => root.contains(element));
    // In the sign-in, the blocks of each step keep a gap between them and
    // share one width, Turnstile's widget included.
    for (const group of flow?.querySelectorAll<HTMLElement>(
      'form, :scope > div',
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
      'account-title',
      'account-send',
      'account-resend',
      'account-export',
      'account-delete',
      'account-sign-in-title',
      'account-delete-title-1',
      'account-delete-title-2',
      'account-delete-title-3',
      'account-delete-title-4',
      'account-delete-next',
      'account-delete-download',
      'account-delete-resend',
      'account-delete-done-title',
      'account-delete-saved',
      'account-privacy-title',
      'account-only-toggle',
    ]) {
      const element = document.getElementById(id)!;
      // A row's name, apart from its icon.
      const text = element.querySelector('.button-label') ?? element;
      if (inRoots(element) && shown(element) && lines(text) > 1)
        out.push(`${id} wraps`);
    }
    for (const element of roots.flatMap((root) => [
      ...root.querySelectorAll<HTMLElement>('.account-address'),
    ]))
      if (shown(element) && element.textContent) {
        if (lines(element) > 1) out.push(`${element.id} wraps`);
        if (
          element.scrollWidth > element.clientWidth &&
          element.title !== element.textContent
        )
          out.push(`${element.id} cut without its title`);
      }
    // A name only on this device takes two lines at most, as in Saved
    // routes; one cut there keeps the whole as its title.
    for (const element of roots.flatMap((root) => [
      ...root.querySelectorAll<HTMLElement>('.account-only-name'),
    ]))
      if (shown(element)) {
        const line = parseFloat(getComputedStyle(element).lineHeight);
        if (element.getBoundingClientRect().height > line * 2 + 1)
          out.push(`${element.textContent} over two lines`);
        if (
          (element.scrollHeight > element.clientHeight + 1 ||
            element.scrollWidth > element.clientWidth) &&
          element.title !== element.textContent
        )
          out.push(`${element.textContent} cut without its title`);
      }
    return out;
  });

for (const touch of [false, true])
  test(`the sign-in is My account's own area, no layer, on a ${touch ? 'touch screen' : 'computer'}`, async ({
    browser,
  }) => {
    const page = await device(browser, {
      viewport: { width: 1024, height: 700 },
      ...(touch ? { touch: true } : {}),
    });
    await mockTurnstile(page);
    await page.reload();
    await openSignIn(page);
    // No dialog: only the planner beneath is inert, the navigation is not.
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    expect(
      await page.evaluate(() => ({
        plan: [
          document.getElementById('sheet')!,
          document.querySelector<HTMLElement>('.map-container')!,
        ].every((e) => e.inert),
        nav: (document.getElementById('app-nav') as HTMLElement).inert,
        area: document.getElementById('account-area')!.closest('[inert]'),
      })),
    ).toEqual({ plan: true, nav: false, area: null });
    // In the panel's place, beside the map, below the header's band.
    const area = (await page.locator('#account-area').boundingBox())!;
    expect(area).toMatchObject({ x: 96, y: 0, width: 400, height: 700 });
    // Shift+Tab from its title reaches the navigation's last button, the
    // area's way out; Escape leaves it as it is.
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#nav-changelog')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#account-out')).toBeVisible();
    await page.context().close();
  });

for (const width of [320, 360, 390, 430])
  test(`the account's section and sheets fit at ${width}px in both languages`, async ({
    browser,
  }) => {
    for (const language of ['en-US', 'pt-BR']) {
      await passCodeWait();
      const page = await device(browser, {
        language,
        viewport: { width, height: width === 320 ? 568 : 800 },
      });
      await mockTurnstile(page);
      await page.reload();
      await openSignIn(page);
      await page.locator('#account-email').fill(LONG_ADDRESS);
      expect(await layoutProblems(page), `${language} email`).toEqual([]);
      await page.locator('#account-send').click();
      await expect(page.locator('#account-code-step')).toBeVisible();
      expect(await layoutProblems(page), `${language} code`).toEqual([]);
      await page.locator('#account-otp').fill(lastCode());
      await expect(page.locator('#account-in')).toBeVisible();
      expect(await layoutProblems(page), `${language} signed in`).toEqual([]);
      // Once the sign-in's sync is done, so it redraws nothing after.
      await expect(page.locator('#account-synced')).toHaveText(
        /^(Synced at|Sincronizado às) /,
      );
      // The notice of entries only on this device, open, with the longest
      // texts: a name too long for two lines, each reason, and the last
      // sync's time with its date; below it, the notice of entries that
      // did not read, with its longest count.
      await page.evaluate(
        ([synced, count, toggle, names, reasons, unread]) => {
          document.getElementById('account-unread')!.hidden = false;
          document.getElementById('account-unread-count')!.textContent = unread;
          document.getElementById('account-synced')!.textContent = synced;
          document.getElementById('account-only-count')!.textContent = count;
          document.getElementById('account-only-toggle')!.textContent = toggle;
          const notice = document.getElementById(
            'account-only-here',
          ) as HTMLDetailsElement;
          notice.hidden = false;
          notice.open = true;
          document.getElementById('account-only-list')!.innerHTML = reasons
            .map(
              (reason, i) =>
                `<li><span class="account-only-name" title="${names[i % 2]}">${names[i % 2]}</span><span class="account-only-why">${reason}</span></li>`,
            )
            .join('');
        },
        language === 'pt-BR'
          ? ([
              'Última sincronização em 14 de dez. às 16:05',
              '2 lugares só neste aparelho',
              'Ver lugares',
              [
                'Volta completa pela serra da Mantiqueira com retorno pelo litoral passando por Visconde de Mauá, Penedo e Paraty',
                'Travessia_SerraDaMantiqueira_Itatiaia_2026_versao_final_corrigida',
              ],
              [
                'Acima do limite de tamanho por lugar',
                'O servidor está sem espaço no momento',
                'A conta atingiu o limite de itens',
                'Sem espaço na conta',
              ],
              '10000 lugares da conta não puderam ser lidos',
            ] as const)
          : ([
              'Last synced on Dec 14 at 04:05 PM',
              '2 places only on this device',
              'See places',
              [
                'Full loop through the Mantiqueira range and back along the coast by Visconde de Mauá, Penedo and Paraty',
                'Crossing_SerraDaMantiqueira_Itatiaia_2026_final_version_fixed',
              ],
              [
                'Over the size limit for a place',
                'The server has no room for now',
                'The account has reached its item limit',
                'No room on the account',
              ],
              '10000 places on the account could not be read',
            ] as const),
      );
      expect(await layoutProblems(page), `${language} only here`).toEqual([]);
      // Both notices are cards of one width, apart, the text clear of the
      // icon, and the count on as few lines as the room allows.
      const cards = await page.evaluate(() =>
        ['account-only-here', 'account-unread'].map((id) => {
          const card = document.getElementById(id)!.getBoundingClientRect();
          return {
            left: card.left,
            right: card.right,
            top: card.top,
            bottom: card.bottom,
          };
        }),
      );
      expect(cards[1].left).toBeCloseTo(cards[0].left, 0);
      expect(cards[1].right).toBeCloseTo(cards[0].right, 0);
      expect(cards[1].top - cards[0].bottom).toBeGreaterThanOrEqual(11);
      const unreadBox = await page.evaluate(() => {
        const notice = document.getElementById('account-unread')!;
        const mark = notice.querySelector('svg')!.getBoundingClientRect();
        const text = notice
          .querySelector('.account-unread-text')!
          .getBoundingClientRect();
        const card = notice.getBoundingClientRect();
        return {
          gap: text.left - mark.right,
          inside: text.right <= card.right - 11,
          above: text.top - card.top,
          below: card.bottom - text.bottom,
        };
      });
      expect(unreadBox.gap).toBeGreaterThanOrEqual(5);
      expect(unreadBox.inside).toBe(true);
      expect(unreadBox.above).toBeGreaterThanOrEqual(10);
      expect(unreadBox.below).toBeGreaterThanOrEqual(10);
      await page.context().close();
    }
  });

/** The sync status and reasons at their longest, in each language. */
const SYNC_WORDS = {
  'en-US': {
    lines: [
      'Syncing…',
      'Synced at 04:05 PM',
      'Synced on Dec 14 at 04:05 PM',
      'Last synced at 04:05 PM',
      'Last synced on Dec 14 at 04:05 PM',
      'Not everything synced',
      'Sync active in another tab',
    ],
    notes: [
      '',
      'Needs a connection',
      'Did not finish. Try again.',
      'Too many requests. Try later.',
      'Some changes not synced',
    ],
  },
  'pt-BR': {
    lines: [
      'Sincronizando…',
      'Sincronizado às 16:05',
      'Sincronizado em 14 de dez. às 16:05',
      'Última sincronização às 16:05',
      'Última sincronização em 14 de dez. às 16:05',
      'Nem tudo foi sincronizado',
      'Sincronização ativa em outra aba',
    ],
    notes: [
      '',
      'Precisa de conexão',
      'Não terminou. Tente de novo.',
      'Muitos pedidos. Tente depois.',
      'Há alterações não sincronizadas',
    ],
  },
};
for (const width of [320, 360, 390, 430, 768, 1024, 1280, 1440])
  test(`The email and sync row is 80 px tall and grows with what it says at ${width}px in both languages`, async ({
    browser,
  }) => {
    for (const language of ['en-US', 'pt-BR'] as const) {
      const { page } = await signedInDevice(browser, {
        email: LONG_ADDRESS,
        language,
        touch: width === 320,
        viewport: { width, height: width === 320 ? 568 : 800 },
      });
      const button = page.locator('#account-sync');
      const note = page.locator('#account-sync-note');
      await expect(page.locator('#account-synced')).toHaveText(
        /^(Synced at|Sincronizado às) /,
      );
      /** The rows of the account's card, from the top: never one apart from
       * the next, nor over it. */
      const rows = () =>
        page
          .locator('.settings-card:has(> .account-who) > *')
          .evaluateAll((rows: Element[]) =>
            rows.map((row) => {
              const { top, height } = row.getBoundingClientRect();
              return {
                row: row.id || row.className.split(' ').pop(),
                top: top + document.getElementById('account-area')!.scrollTop,
                height,
              };
            }),
          );
      const settled = await rows();
      expect(settled.map(({ row }) => row)).toEqual([
        'account-who',
        'account-space',
        'account-sign-out',
      ]);
      expect(settled[0].height).toBe(80);
      /** At least 80 px, and as tall as its words and the room around them:
       * each row below comes right after the one before. */
      const grows = async (what: string) => {
        const now = await rows();
        const words = await page
          .locator('.account-who > .account-row-text')
          .evaluate((text) => {
            const row = text.parentElement!.getBoundingClientRect();
            const { top, bottom, height } = text.getBoundingClientRect();
            return {
              height,
              above: top - row.top,
              below: row.bottom - bottom,
            };
          });
        expect(now[0].height, what).toBeCloseTo(
          Math.max(80, words.height + 20),
          0,
        );
        expect(words.above, what).toBeGreaterThanOrEqual(9.5);
        expect(words.below, what).toBeGreaterThanOrEqual(9.5);
        for (const [i, row] of now.slice(1).entries())
          expect(row.top, what).toBeCloseTo(now[i].top + now[i].height, 0);
        return now[0].height;
      };
      await grows('synced');
      const action = language === 'en-US' ? 'Sync now' : 'Sincronizar agora';
      await expect(button).toHaveAccessibleName(`${LONG_ADDRESS}: ${action}`);
      const email = page.locator('#account-in-email');
      await expect(email).toHaveText(LONG_ADDRESS);
      if (width === 320) {
        expect(
          await email.evaluate((el) => el.scrollWidth > el.clientWidth),
        ).toBe(true);
        await expect(email).toHaveCSS('text-overflow', 'ellipsis');
      }
      expect(
        await button.evaluate((control) => {
          const { left, right, top, bottom } =
            control.parentElement!.getBoundingClientRect();
          const middle = (top + bottom) / 2;
          return [
            [left + 2, middle],
            [right - 2, middle],
            [(left + right) / 2, top + 2],
            [(left + right) / 2, bottom - 2],
          ].every(
            ([x, y]) =>
              document.elementFromPoint(x, y)?.closest('button') === control,
          );
        }),
      ).toBe(true);
      // As it runs, offline and after a failure, as the page draws them.
      let release = () => undefined as void;
      const gate = new Promise<void>((resolve) => (release = resolve));
      await page.route(
        (url) => url.pathname === SYNC_PATH,
        async (route) => {
          await gate;
          await route.fulfill({ status: 503 });
        },
      );
      if (width === 320)
        await page.locator('#account-synced').tap({ force: true });
      else await button.click();
      await expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(await grows(`${language} syncing`)).toBe(80);
      expect(await layoutProblems(page)).toEqual([]);
      release();
      await expect(note).toHaveText(SYNC_WORDS[language].notes[2]);
      await grows(`${language} failed`);
      await page.context().setOffline(true);
      await expect(note).toHaveText(SYNC_WORDS[language].notes[1]);
      await grows(`${language} offline`);
      // Every text, in the font here and in CI's, a wider one.
      for (const font of ['', 'DejaVu Sans']) {
        if (font) await drawIn(page, font);
        const { lines, notes } = SYNC_WORDS[language];
        for (const [i, line] of lines.entries()) {
          await page.evaluate(
            ([line, note]) => {
              document.getElementById('account-synced')!.textContent = line;
              const reason = document.getElementById('account-sync-note')!;
              reason.textContent = note;
              reason.hidden = !note;
            },
            [line, notes[i]],
          );
          const what = `${language} ${font} ${line} ${notes[i]}`;
          expect(await layoutProblems(page), what).toEqual([]);
          const height = await grows(what);
          // The longest words, on their two lines, need more than 80 px.
          if (width === 320 && language === 'pt-BR' && line.includes('dez.'))
            expect(height, what).toBeGreaterThan(80);
        }
      }
      // Text at 200%, with the longest words still there.
      await page.evaluate(() => {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(
          '.account-who .account-address { font-size: 30px } .account-who .account-sub { font-size: 26px }',
        );
        document.adoptedStyleSheets.push(sheet);
      });
      expect(await layoutProblems(page), `${language} 200%`).toEqual([]);
      expect(await grows(`${language} 200%`)).toBeGreaterThan(100);
      await page.context().close();
    }
  });

test('The email row keeps keyboard focus during sync and shows a motion-aware status icon', async ({
  browser,
}) => {
  const { page } = await signedInDevice(browser);
  const button = page.locator('#account-sync');
  const statusIcon = page.locator('.account-synced > svg');
  const email = page.locator('#account-in-email');
  await expect(
    page.locator('#account-in [role="status"], #account-in [aria-live]'),
  ).toHaveCount(1);
  const look = () =>
    button.evaluate((control) => ({
      color: getComputedStyle(control.parentElement!).color,
      cursor: getComputedStyle(control).cursor,
    }));
  /** A system color as the page draws it. */
  const system = (name: string) =>
    page.evaluate((name) => {
      const sample = document.body.appendChild(document.createElement('i'));
      sample.style.cssText = `color: ${name}; forced-color-adjust: none`;
      const { color } = getComputedStyle(sample);
      sample.remove();
      return color;
    }, name);
  await expect(page.locator('#account-synced')).toHaveText(/^Synced at /);
  await expect(button).toHaveAccessibleName(`${ADDRESS}: Sync now`);
  await setLanguage(page, 'pt-BR');
  await expect(button).toHaveAccessibleName(`${ADDRESS}: Sincronizar agora`);
  await expect(button).toHaveAccessibleDescription(/^Sincronizado às /);
  await setLanguage(page, 'en-US');
  await expect(button).toHaveAccessibleName(`${ADDRESS}: Sync now`);
  await expect(button).toHaveAccessibleDescription(/^Synced at /);
  const idleColor = await email.evaluate((el) => getComputedStyle(el).color);
  await button.hover();
  await expect(email).not.toHaveCSS('color', idleColor);
  await expect(button).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(statusIcon).toHaveClass(/icon-check/);
  await expect(statusIcon).toHaveCSS('animation-name', 'none');
  const free = await look();
  await page.route(
    (url) => url.pathname === SYNC_PATH,
    () => new Promise<void>(() => {}),
  );
  await page.locator('#account-title').focus();
  await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Space');
  await expect(button).toHaveAttribute('aria-disabled', 'true');
  await expect(button).toBeFocused();
  await expect(page.locator('#account-synced')).toHaveText('Syncing…');
  await expect(button).toHaveAccessibleName(`${ADDRESS}: Sync now`);
  await expect(button).toHaveAccessibleDescription('Syncing…');
  await expect(statusIcon).toHaveClass(/icon-refresh-cw/);
  await expect(statusIcon).toHaveCSS('animation-name', 'account-work');
  await expect(statusIcon).toHaveCSS(
    'color',
    await page
      .locator('.account-synced')
      .evaluate((el) => getComputedStyle(el).color),
  );
  const held = await look();
  expect(held.cursor).toBe('not-allowed');
  expect(held.color).not.toBe(free.color);
  await page.emulateMedia({ forcedColors: 'active' });
  expect((await look()).color).toBe(await system('GrayText'));
  await page.emulateMedia({ forcedColors: 'none', reducedMotion: 'reduce' });
  await expect(statusIcon).toHaveCSS('animation-name', 'none');
  await expect(page.locator('#account-synced')).toHaveText('Syncing…');
  await page.locator('#account-sign-out').click();
  await expect(page.locator('#account-out')).toBeVisible();
  await expect(button).toBeHidden();
});

// Each step, with the check asking something, the longest words of its
// buttons and the address whole.
for (const width of [320, 360, 390, 430, 1280])
  test(`the deletion's steps fit at ${width}px in both languages`, async ({
    browser,
  }) => {
    const height = width === 320 ? 568 : 800;
    for (const language of ['en-US', 'pt-BR']) {
      const { page } = await signedInDevice(browser, {
        email: LONG_ADDRESS,
        language,
        viewport: { width, height },
        challenge: true,
      });
      const verify = page.getByRole('button', { name: 'Verify' });
      const fits = async (step: string) => {
        expect(await layoutProblems(page), `${language} ${step}`).toEqual([]);
        // The sheet stays still, with its buttons in view; what has no room
        // scrolls over them.
        const actions = page.locator(
          '#account-delete-dialog .delete-actions:visible button',
        );
        for (const button of await actions.all())
          await expect(button, step).toBeInViewport({ ratio: 1 });
        expect(
          await page.locator('#account-delete-dialog').evaluate((sheet) => {
            const { top, bottom } = sheet.getBoundingClientRect();
            sheet.scrollTop = 50;
            return [top, bottom, sheet.scrollTop];
          }),
          step,
        ).toEqual([
          step === 'deleted' ? expect.any(Number) : Math.max(24, height - 658),
          height,
          0,
        ]);
      };
      const atWork = async (button: string, words: string, step: string) => {
        const idle = await page.locator(button).textContent();
        const set = (text: string, working: boolean) =>
          page.locator(button).evaluate(
            (e, [text, working]) => {
              e.textContent = text;
              e.classList.toggle('working', working);
            },
            [text, working] as const,
          );
        await set(words, true);
        await fits(step);
        await set(idle!, false);
      };
      const pt = language === 'pt-BR';
      // The way in: the second row of Privacy's card, as the account's card
      // has its own, in red and on one line.
      const way = page.locator('#account-delete');
      await expect(way).toHaveText(pt ? 'Excluir conta' : 'Delete account');
      const rowLook = (id: string) =>
        page.locator(id).evaluate((button) => {
          const style = getComputedStyle(button);
          const box = button.getBoundingClientRect();
          const card = button.closest('.settings-card')!;
          const around = card.getBoundingClientRect();
          const before = button.previousElementSibling!;
          const text = document.createRange();
          text.selectNodeContents(button.querySelector('span')!);
          return {
            line: `${style.borderTopWidth} ${style.borderTopColor}`,
            others: [style.borderLeftWidth, style.borderBottomWidth],
            size: style.fontSize,
            weight: style.fontWeight,
            radius: style.borderRadius,
            edges: [box.left - around.left, around.right - box.right],
            text: Math.round(text.getBoundingClientRect().left),
            joined: box.top - before.getBoundingClientRect().bottom,
            last: around.bottom - box.bottom,
          };
        });
      expect(await rowLook('#account-delete')).toEqual(
        await rowLook('#account-sign-out'),
      );
      expect(
        await way.evaluate((button) => [
          button.previousElementSibling!.id,
          getComputedStyle(button).color,
          Math.round(button.getBoundingClientRect().height),
        ]),
      ).toEqual(['account-export', 'rgb(163, 38, 43)', 52]);
      expect(await layoutProblems(page), language).toEqual([]);
      await page.locator('#account-delete').click();
      await deletionStep(page, 1);
      await fits('delete 1');
      await page.locator('#account-delete-next').click();
      const address = page.locator('#account-delete-email');
      await expect(address).toHaveText(LONG_ADDRESS);
      expect(
        await address.evaluate((e) => e.scrollWidth <= e.clientWidth),
      ).toBe(true);
      await atWork(
        '#account-delete-send',
        pt ? 'Aguarde a verificação…' : 'Wait for the check…',
        'delete 2 at work',
      );
      await page.locator('#account-delete-send').click();
      await expect(verify).toBeVisible();
      await fits('delete 2 asking');
      await verify.click();
      await deletionStep(page, 3);
      await fits('delete 3');
      const checked = held(null);
      await page.route(`**${CONFIRM_PATH}`, async (route) => {
        await checked.answer;
        await route.fallback();
      });
      await page.locator('#account-delete-otp').fill(lastCode());
      await expect(page.locator('#account-delete-resend')).toHaveText(
        pt ? 'Conferindo o código…' : 'Checking the code…',
      );
      await fits('delete 3 at work');
      checked.give();
      await deletionStep(page, 4);
      await fits('delete 4');
      const row = (await page
        .locator('#account-delete-4 .delete-actions')
        .first()
        .boundingBox())!;
      const ends = (await page
        .locator('#account-delete-confirm')
        .boundingBox())!;
      await atWork(
        '#account-delete-confirm',
        pt ? 'Excluindo a conta…' : 'Deleting the account…',
        'delete 4 at work',
      );
      await page
        .locator('#account-delete-word')
        .fill(pt ? 'EXCLUIR' : 'DELETE');
      await page.locator('#account-delete-confirm').click();
      await expect(page.locator('#account-delete-done-title')).toHaveText(
        pt ? 'Conta excluída' : 'Account deleted',
      );
      await expect(page.locator('#account-delete-done-title')).toBeFocused();
      await fits('deleted');
      // A short sheet, its words over the one button, which takes the room
      // the two of the last step had, on the same line.
      const go = (await page.locator('#account-delete-saved').boundingBox())!;
      expect([go.y, go.height, go.x + go.width]).toEqual([
        ends.y,
        ends.height,
        ends.x + ends.width,
      ]);
      expect(go.x - row.x).toBeCloseTo(row.x + row.width - go.x - go.width, 0);
      const done = (await page
        .locator('#account-delete-dialog')
        .boundingBox())!;
      expect(done.height).toBeLessThan(400);
      const words = (await page
        .locator('#account-delete-done .delete-lead')
        .boundingBox())!;
      expect(go.y - words.y - words.height).toBeLessThan(32);
      await page.context().close();
    }
  });

// The deletion's codes wait a minute each, as the sign-in's, with the same
// countdown; the code received works meanwhile.
for (const { language, width, words } of [
  {
    language: 'pt-BR',
    width: 320,
    words: {
      again: 'Enviar novo código',
      left: (n: number) => `Novo código em ${n}s`,
      sent: 'Código enviado.',
      just: 'Um código foi enviado para este e-mail há menos de um minuto.',
    },
  },
  {
    language: 'en-US',
    width: 1280,
    words: {
      again: 'Send a new code',
      left: (n: number) => `New code in ${n}s`,
      sent: 'Code sent.',
      just: 'A code was sent to this email less than a minute ago.',
    },
  },
])
  test(`another code for the deletion waits a minute after each one sent (${language}, ${width} px)`, async ({
    browser,
  }) => {
    const { page, asked } = await signedInDevice(browser, {
      language,
      viewport: { width, height: 640 },
    });
    await page.clock.install();
    const resend = page.locator('#account-delete-resend');
    await pauseClock(page);
    await askForDeletion(page, async () => {
      // Let the Turnstile stub deliver its token with the page clock paused.
      await expect(
        page.locator('#account-delete-check .turnstile-stub'),
      ).toBeAttached();
      await page.clock.runFor(500);
    });
    await expect(noticeOf(page)).toHaveText(words.sent);
    await expect(resend).toHaveText(words.left(60));
    await expect(resend).toHaveAttribute('aria-disabled', 'true');
    await expect(resend).toHaveAccessibleName(words.again);
    expect(await layoutProblems(page)).toEqual([]);
    await page.clock.runFor(15_000);
    await expect(resend).toHaveText(words.left(45));
    await resend.click({ force: true });
    await expect(noticeOf(page)).toHaveText(`${words.left(45)}.`);
    expect(asked.count(CODE_PATH)).toBe(1);

    // Cancelled and opened again within it: back to the code sent.
    await page.locator('#account-delete-3 .account-delete-cancel').click();
    await page.locator('#account-delete').click();
    await page.locator('#account-delete-next').click();
    await page.locator('#account-delete-send').click();
    await deletionStep(page, 3);
    await expect(noticeOf(page)).toHaveText(words.just);
    expect(asked.count(CODE_PATH)).toBe(1);

    // A phone locked meanwhile; then another one, with its own minute.
    await page.clock.fastForward(45_000);
    await expect(resend).toHaveText(words.again);
    await expect(resend).not.toHaveAttribute('aria-disabled');
    await passCodeWait();
    await resend.click();
    await page.clock.runFor(500);
    await expect(noticeOf(page)).toHaveText(words.sent);
    await expect(resend).toHaveText(/60s$/);
    expect(asked.count(CODE_PATH)).toBe(2);

    await page.locator('#account-delete-otp').fill(lastCode());
    await deletionStep(page, 4);
  });

test("the deletion's Turnstile is as wide as the sign-in's, only while it checks, and its buttons rank as there", async ({
  browser,
}) => {
  for (const width of [320, 390, 430]) {
    const { page } = await signedInDevice(browser, {
      viewport: { width, height: 700 },
      challenge: true,
    });
    await page.clock.install();
    const verify = page.getByRole('button', { name: 'Verify' });
    const widgets = page.locator('#account-delete-dialog .turnstile-stub');
    const sized = (beside: string) =>
      page.evaluate((beside) => {
        const box = (selector: string) => {
          const { left, width, height } = [
            ...document.querySelectorAll(selector),
          ]
            .find((element) => element.getClientRects().length)!
            .getBoundingClientRect();
          return { left, width, height };
        };
        return [box('#account-delete-dialog .turnstile-stub'), box(beside)];
      }, beside);
    await page.locator('#account-delete').click();
    await page.locator('#account-delete-next').click();
    await expect(widgets).toHaveCount(0);
    await page.locator('#account-delete-send').click();
    await expect(verify).toBeVisible();
    // As wide as the card over it, once it has its place in the step.
    const filled = (card: string) =>
      expect(async () => {
        const [widget, { left, width }] = await sized(card);
        expect(widget).toEqual({ left, width, height: 65 });
      }).toPass({ timeout: 5000 });
    await filled('.delete-address');
    await verify.click();
    await deletionStep(page, 3);
    await expect(widgets).toHaveCount(0);

    const look = (id: string) =>
      page.locator(id).evaluate((e) => {
        const { backgroundColor, textDecorationLine } = getComputedStyle(e);
        return [backgroundColor, textDecorationLine];
      });
    await passCodeWait();
    await page.clock.fastForward(61_000);
    const resend = page.locator('#account-delete-resend');
    await expect(resend).toHaveText('Send a new code');
    await page.mouse.move(0, 0);
    expect((await look('#account-delete-resend'))[0]).toBe('rgba(0, 0, 0, 0)');
    const at = async (id: string) => (await page.locator(id).boundingBox())!;
    const field = await at('#account-delete-3 .code-field');
    expect((await at('#account-delete-resend')).y).toBeGreaterThan(
      field.y + field.height,
    );
    const cancel = await at('#account-delete-3 .account-delete-cancel');
    expect([cancel.x, cancel.width]).toEqual([field.x, field.width]);

    await resend.click();
    await expect(resend).toHaveText('Wait for the check…');
    expect((await look('#account-delete-resend'))[1]).toBe('none');
    await filled('#account-delete-3 .code-field');
    await verify.click();
    // The countdown starts with the answer; the notice could be the one of the
    // code before, still sliding out.
    await expect(resend).toHaveText(/\d+s$/);
    await expect(noticeOf(page)).toHaveText('Code sent.');
    await expect(widgets).toHaveCount(0);
    await page.context().close();
    await env.DB.prepare('DELETE FROM rate_limit').run();
  }
});

test("where the deletion's sheet has no room, only its content scrolls", async ({
  browser,
}) => {
  const { page } = await signedInDevice(browser, {
    viewport: { width: 320, height: 400 },
    touch: true,
  });
  const sheet = page.locator('#account-delete-dialog');
  const next = page.locator('#account-delete-next');
  await page.locator('#account-delete').click();
  await expect(page.locator('#account-delete-title-1')).toBeFocused();
  await expect(sheet.locator('.sheet-handle')).toHaveCount(0);
  const still = async () => [
    await sheet.boundingBox(),
    await next.boundingBox(),
  ];
  const before = await still();
  await expect(next).toBeInViewport({ ratio: 1 });
  const body = page.locator('#account-delete-1 .delete-body');
  await expect(body).toHaveCSS('touch-action', 'pan-y pinch-zoom');
  await expect(page.locator('#account-delete-download')).not.toBeInViewport({
    ratio: 1,
  });
  await page.mouse.move(160, 200);
  await page.mouse.wheel(0, 600);
  await expect(page.locator('#account-delete-download')).toBeInViewport({
    ratio: 1,
  });
  expect(await still()).toEqual(before);

  // With room for all of it, nothing moves under a finger.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(body).toHaveCSS('touch-action', 'auto');
  await expect(sheet).toHaveCSS('touch-action', 'pinch-zoom');
  const tall = await still();
  const touch = await page.context().newCDPSession(page);
  for (const [type, y] of [
    ['touchStart', 300],
    ['touchMove', 420],
    ['touchMove', 640],
    ['touchEnd', 0],
  ] as const)
    await touch.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: 200, y }],
    });
  await expect(sheet).toBeVisible();
  expect(await still()).toEqual(tall);
});

/** What a code's boxes draw: each one's digit, the ones highlighted and where
 * the caret is, before or after its box's digit. */
const boxesOf = (otp: Locator) =>
  otp.evaluate((input) => {
    const boxes = [...input.parentElement!.querySelectorAll('.code-box')];
    const at = (name: string) =>
      boxes.flatMap((box, i) => (box.classList.contains(name) ? [i] : []));
    const caret = boxes.findIndex((box) => box.querySelector('.code-caret'));
    return {
      digits: boxes.map((box) => box.textContent),
      current: at('current'),
      selected: at('selected'),
      caret:
        caret < 0
          ? null
          : `${boxes[caret].firstElementChild!.previousSibling ? 'after' : 'before'} ${caret}`,
    };
  });
const drawn = (code: string) =>
  Array.from({ length: 6 }, (_, i) => code[i] ?? '');

// One field under six boxes, the same in the sign-in and the deletion.
for (const { width, deleting } of [320, 360, 390, 430, 1280].flatMap((width) =>
  [false, true].map((deleting) => ({ width, deleting })),
))
  test(`a code has six boxes over one field (the ${deleting ? 'deletion' : 'sign-in'}, ${width} px)`, async ({
    browser,
  }) => {
    const options = {
      viewport: { width, height: 700 },
      // Both languages, the longer labels at the narrowest width.
      language: width === 1280 ? 'en-US' : 'pt-BR',
      touch: width < 1280,
    };
    const { page } = deleting
      ? await unansweredDeletion(browser, options)
      : await unansweredSignIn(browser, options);
    if (!deleting) await page.locator('#account-send').click();
    const form = page.locator(
      deleting ? '#account-delete-3' : '#account-code-step',
    );
    const otp = page.locator(deleting ? '#account-delete-otp' : '#account-otp');
    // One field for a screen reader, a keyboard and the system's suggestion.
    await expect(form.locator('input')).toHaveCount(1);
    await expect(otp).toHaveAttribute('inputmode', 'numeric');
    await expect(otp).toHaveAttribute('autocomplete', 'one-time-code');
    await expect(otp).not.toHaveAttribute('maxlength');
    await expect(otp).toHaveAccessibleName(
      width < 1280
        ? deleting
          ? 'Código de 6 dígitos'
          : 'Digite o código que enviamos para seu e-mail'
        : deleting
          ? '6-digit code'
          : 'Enter the code we sent to your email',
    );
    await expect(form.locator('.code-box')).toHaveCount(6);
    for (const box of await form.locator('.code-box').all())
      await expect(box).toHaveAttribute('aria-hidden', 'true');
    await otp.focus();
    await page.keyboard.type('0');
    expect(await boxesOf(otp)).toEqual({
      digits: drawn('0'),
      current: [1],
      selected: [],
      caret: 'before 1',
    });
    await page.keyboard.type('88888');
    expect(await boxesOf(otp)).toEqual({
      digits: drawn('088888'),
      current: [5],
      selected: [],
      caret: 'after 5',
    });
    const measured = await form.locator('.code-boxes').evaluate((boxes) => {
      const box = (element: Element) => element.getBoundingClientRect();
      const input = boxes.querySelector('input')!;
      const all = [...boxes.querySelectorAll<HTMLElement>('.code-box')];
      const styles = getComputedStyle(input);
      return {
        field: box(boxes),
        boxes: all.map((each) => box(each).toJSON() as DOMRect),
        cut: all.some((each) => each.scrollWidth > each.clientWidth),
        input: box(input),
        scrolled: input.scrollLeft,
        size: parseFloat(styles.fontSize),
        opacity: styles.opacity,
        rings: all.map((each) => getComputedStyle(each).outlineStyle),
        page: document.documentElement.scrollWidth,
      };
    });
    // Alike, in one line, each wide enough to tap, with the field under all.
    expect(measured.cut).toBe(false);
    expect(measured.page).toBeLessThanOrEqual(width);
    expect(measured.boxes[0].left).toBeCloseTo(measured.field.left, 0);
    expect(measured.boxes[5].right).toBeCloseTo(measured.field.right, 0);
    for (const box of measured.boxes) {
      expect(box.width).toBeGreaterThanOrEqual(36);
      expect(box.width).toBeCloseTo(measured.boxes[0].width, 0);
      expect(box.y).toBe(measured.boxes[0].y);
    }
    expect(measured.input.left).toBeLessThanOrEqual(measured.field.left);
    expect(measured.input.right).toBeGreaterThanOrEqual(measured.field.right);
    expect(measured.input.height).toBe(measured.field.height);
    expect(measured.scrolled).toBe(0);
    // As large as the boxes draw them, and an iPhone gives no menu to an
    // unseen field.
    expect(measured.size).toBe(24);
    expect(measured.opacity).toBe('1');
    // The box the caret is in shows the focus, in the field's place.
    expect(measured.rings).toEqual(
      [...'01234'].map(() => 'none').concat('solid'),
    );
    expect(await layoutProblems(page)).toEqual([]);
    await otp.blur();
    await expect(otp).toHaveCSS('font-size', '24px');
    await expect(otp).toHaveCSS('outline-style', 'none');
  });

for (const deleting of [false, true])
  test(`a code's digits are typed, corrected and deleted box by box (the ${deleting ? 'deletion' : 'sign-in'})`, async ({
    browser,
  }) => {
    const viewport = { width: 390, height: 700 };
    const { page } = deleting
      ? await unansweredDeletion(browser, { viewport })
      : await unansweredSignIn(browser, { viewport });
    if (!deleting) await page.locator('#account-send').click();
    const otp = page.locator(deleting ? '#account-delete-otp' : '#account-otp');
    const tap = async (i: number) => {
      const box = (await otp.locator(`~ .code-box`).nth(i).boundingBox())!;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    };
    const shows = async (
      code: string,
      current: number[],
      caret: string | null,
    ) => {
      await expect(otp).toHaveValue(code);
      await expect
        .poll(() => boxesOf(otp))
        .toEqual({
          digits: drawn(code),
          current,
          selected: caret === null ? current : [],
          caret,
        });
    };
    // Any box of an empty field starts from the first.
    await tap(4);
    await shows('', [0], 'before 0');
    await page.keyboard.type('012345');
    await shows('012345', [5], 'after 5');
    // One more digit, or anything else, changes nothing.
    await page.keyboard.type('9a ');
    await shows('012345', [5], 'after 5');
    // A box's digit is replaced, and the next one follows.
    await tap(2);
    await shows('012345', [2], null);
    await page.keyboard.type('9');
    await shows('019345', [3], null);
    // Deleted instead, the digit typed next takes its place.
    await tap(2);
    await page.keyboard.press('Backspace');
    await shows('01345', [2], 'before 2');
    await page.keyboard.type('2');
    await shows('012345', [3], null);
    // The arrows go box by box, both ways, and stop at the ends.
    await page.keyboard.press('ArrowLeft');
    await shows('012345', [2], null);
    await page.keyboard.press('ArrowRight');
    await shows('012345', [3], null);
    await page.keyboard.press('Home');
    await shows('012345', [0], null);
    await page.keyboard.press('ArrowLeft');
    await shows('012345', [0], null);
    await page.keyboard.press('End');
    await shows('012345', [5], 'after 5');
    await page.keyboard.press('ArrowLeft');
    await shows('012345', [5], null);
    await page.keyboard.press('End');
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Backspace');
    await shows('0123', [4], 'before 4');
    await tap(5);
    await shows('0123', [4], 'before 4');
    // A click on no box, the label's or a screen reader's, picks no digit.
    for (const click of [
      async () => {
        await otp.focus();
        await otp.evaluate((input: HTMLInputElement) => input.click());
      },
      () => otp.locator('xpath=../../label').click(),
    ]) {
      await otp.blur();
      await click();
      await shows('0123', [4], 'before 4');
    }
    // A keyboard's suggestion comes as one text, wherever the caret is.
    await tap(1);
    await shows('0123', [1], null);
    await page.keyboard.insertText('048291');
    await shows('048291', [5], 'after 5');
    // A browser's or the system's own suggestion sets the field at once.
    await fillIn(page, '001234');
    await expect(otp).toHaveValue('001234');
    expect((await boxesOf(otp)).digits).toEqual(drawn('001234'));
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.insertText('048291');
    // All of it, selected; between the boxes nothing of the field's own
    // selection shows.
    const [first, second] = await otp
      .locator('~ .code-box')
      .evaluateAll((boxes) =>
        boxes
          .slice(0, 2)
          .map((box) => box.getBoundingClientRect().toJSON() as DOMRect),
      );
    const between = () =>
      page.screenshot({
        clip: {
          x: Math.ceil(first.right) + 1,
          y: first.y,
          width: Math.floor(second.left - first.right) - 2,
          height: first.height,
        },
      });
    const clear = await between();
    await page.keyboard.press('ControlOrMeta+a');
    await shows('048291', [0, 1, 2, 3, 4, 5], null);
    expect((await between()).equals(clear)).toBe(true);
    await page.keyboard.press('Delete');
    await shows('', [0], 'before 0');
    await otp.blur();
    await expect
      .poll(() => boxesOf(otp))
      .toMatchObject({ current: [], caret: null });
  });

/** The code's field of the sign-in or of the deletion, whose every code is
 * refused, and what refuses another one. */
async function refusing(
  browser: Browser,
  deleting: boolean,
  options: Parameters<typeof device>[1] = {},
) {
  const { page, otp, resend } = deleting
    ? await simulatedDeletion(browser, options)
    : await simulatedSignIn(browser, options);
  if (!deleting) await page.locator('#account-send').click();
  await expect(otp).toBeVisible();
  await otp.focus();
  const refuse = async (code: string) => {
    await otp.fill('');
    await page.keyboard.type(code);
    // Held while a code is checked.
    await expect(resend).not.toHaveAttribute('aria-disabled');
    await expect(otp).toHaveAttribute('aria-invalid', 'true');
    await expect(otp).toBeFocused();
    await expect(otp).toHaveValue(code);
  };
  const box = async (i: number) => {
    const { x, y, width, height } = (await otp
      .locator('~ .code-box')
      .nth(i)
      .boundingBox())!;
    return [x + width / 2, y + height / 2] as const;
  };
  return { page, otp, refuse, box };
}
for (const { width, language, deleting } of [
  [320, 'pt-BR'],
  [320, 'en-US'],
  [360, 'pt-BR'],
  [390, 'en-US'],
  [430, 'pt-BR'],
  [844, 'pt-BR'],
  [1280, 'pt-BR'],
  [1280, 'en-US'],
].flatMap(([width, language]) =>
  [false, true].map((deleting) => ({
    width: width as number,
    language: language as Language,
    deleting,
  })),
))
  test(`a refused code has a red border and nothing selected (the ${deleting ? 'deletion' : 'sign-in'}, ${width} px, ${language})`, async ({
    browser,
  }) => {
    const refused = await refusing(browser, deleting, {
      viewport: { width, height: width === 844 ? 390 : 700 },
      language,
      touch: width < 1280,
    });
    const { page, otp, refuse } = refused;
    const field = otp.locator('xpath=..');
    if (!deleting) await hearSnackbar(page);
    // Also when it is refused again, unchanged.
    for (const again of [false, true]) {
      if (again) await otp.press('Enter');
      else await refuse('012345');
      await expect(otp).toBeFocused();
      await expect
        .poll(() => boxesOf(otp))
        .toEqual({
          digits: drawn('012345'),
          current: [0],
          selected: [],
          caret: null,
        });
    }
    await expect(otp).toHaveAttribute('aria-invalid', 'true');
    const words =
      language === 'pt-BR'
        ? 'Código incorreto. Confira e tente de novo.'
        : 'Wrong code. Check it and try again.';
    if (deleting) {
      const line = page.locator('#account-delete-error-3');
      await expect(line).toHaveText(words);
      await expect(line).toHaveRole('alert');
      await expect(otp).toHaveAccessibleDescription(new RegExp(words));
    } else {
      await expect(noticeOf(page)).toHaveText(words);
      await expect.poll(() => heard(page, words)).not.toEqual([]);
    }
    // The browser has nothing selected either, so a phone draws no band.
    const looks = await field.evaluate((boxes) => {
      const input = boxes.querySelector('input')!;
      return {
        selected: input.selectionEnd! - input.selectionStart!,
        all: [...boxes.querySelectorAll('.code-box')].map((box) => {
          const style = getComputedStyle(box);
          return [
            style.backgroundColor,
            style.borderTopColor,
            style.outlineStyle,
            style.outlineColor,
          ];
        }),
      };
    });
    expect(looks.selected).toBe(0);
    const [white, red, blue] = [
      'rgb(255, 255, 255)',
      'rgb(163, 38, 43)',
      'rgb(11, 114, 198)',
    ];
    for (const [i, [background, border, ring, color]] of looks.all.entries()) {
      expect([background, border]).toEqual([white, red]);
      // The focus, where the next digit goes, apart from the error.
      expect(ring).toBe(i ? 'none' : 'solid');
      if (!i) expect(color).toBe(blue);
    }
    expect(await layoutProblems(page)).toEqual([]);
  });

for (const deleting of [false, true])
  test(`a refused code is replaced, corrected and selected by the person (the ${deleting ? 'deletion' : 'sign-in'})`, async ({
    browser,
  }) => {
    const { page, otp, refuse, box } = await refusing(browser, deleting);
    await page
      .context()
      .grantPermissions(['clipboard-read', 'clipboard-write']);
    const press = (key: string) => () => page.keyboard.press(key);
    const all = [0, 1, 2, 3, 4, 5];
    let last = 100000;
    for (const [how, act, value, selected, caret] of [
      ['a digit', press('7'), '7', [], 'before 1'],
      [
        "a phone's digit, which says no key",
        () => page.keyboard.insertText('7'),
        '7',
        [],
        'before 1',
      ],
      ['a space', press('Space'), '', [], 'before 0'],
      ['Backspace', press('Backspace'), '', [], 'before 0'],
      ['Delete', press('Delete'), '', [], 'before 0'],
      ['Left', press('ArrowLeft'), null, [0], null],
      ['Right', press('ArrowRight'), null, [], 'after 5'],
      ['Home', press('Home'), null, [0], null],
      ['End', press('End'), null, [], 'after 5'],
      ['Shift+Left', press('Shift+ArrowLeft'), null, [0, 1, 2, 3, 4], null],
      ['all', press('ControlOrMeta+a'), null, all, null],
      ['copy', press('ControlOrMeta+c'), null, all, null],
      [
        'a click',
        async () => page.mouse.click(...(await box(2))),
        null,
        [2],
        null,
      ],
      [
        'a drag',
        async () => {
          // From before the second digit to before the fifth.
          const [from, y] = await box(1);
          await page.mouse.move(from - 20, y);
          await page.mouse.down();
          await page.mouse.move((await box(4))[0] - 20, y, { steps: 5 });
          // The browser selects at its next frame.
          await expect
            .poll(async () => (await boxesOf(otp)).selected)
            .toEqual([1, 2, 3]);
          await page.mouse.up();
        },
        null,
        [1, 2, 3],
        null,
      ],
      ['a paste', () => paste(page, '048 291'), '048291', [], 'after 5'],
      ['a short paste', () => paste(page, '12'), '12', [], 'before 2'],
      [
        'a suggestion typed as one text',
        () => page.keyboard.insertText('048291'),
        '048291',
        [],
        'after 5',
      ],
      ['a suggestion set at once', () => fillIn(page, '048291'), '048291'],
    ] as [
      string,
      () => Promise<unknown>,
      string | null,
      number[]?,
      string?,
    ][]) {
      const code = String((last += 11111));
      await refuse(code);
      await act();
      await expect(otp, how).toHaveValue(value ?? code);
      // Whole, it is sent, and refused in turn.
      if (value?.length === 6) {
        await expect(otp, how).toHaveAttribute('aria-invalid', 'true');
        continue;
      }
      if (selected)
        await expect
          .poll(() => boxesOf(otp), how)
          .toMatchObject({ digits: drawn(value ?? code), selected, caret });
      if (value !== null)
        await expect(otp, how).not.toHaveAttribute('aria-invalid');
      else await expect(otp, how).toHaveAttribute('aria-invalid', 'true');
    }
    // What was selected by the person is what the next digit replaces.
    await refuse('123456');
    await page.mouse.click(...(await box(2)));
    await page.keyboard.type('9');
    await expect(otp).toHaveValue('129456');
    // Left and back to by Tab, the first digit still starts a new code.
    await refuse('654321');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(otp).toBeFocused();
    await page.keyboard.type('8');
    await expect(otp).toHaveValue('8');
  });

for (const deleting of [false, true])
  test(`a digit composed by the keyboard starts a new code once after a refused one (the ${deleting ? 'deletion' : 'sign-in'})`, async ({
    browser,
  }) => {
    const { page, otp, refuse } = await refusing(browser, deleting);
    const keyboard = await page.context().newCDPSession(page);
    const compose = (text: string) =>
      keyboard.send('Input.imeSetComposition', {
        text,
        selectionStart: text.length,
        selectionEnd: text.length,
      });
    for (const [code, steps] of [
      ['123456', ['4']],
      ['234567', ['4', '48']],
      ['345678', ['0', '04', '048', '0482', '04829']],
    ] as const) {
      await refuse(code);
      for (const text of steps) {
        await compose(text);
        await expect(otp).toHaveValue(text);
      }
      const whole = steps.at(-1)!;
      await keyboard.send('Input.insertText', { text: whole });
      await expect(otp).toHaveValue(whole);
      await expect(otp).not.toHaveAttribute('aria-invalid');
      expect((await boxesOf(otp)).digits.join('')).toBe(whole);
      await page.keyboard.type('1');
      await expect(otp).toHaveValue(`${whole}1`);
    }
  });

for (const [width, language] of [
  [320, 'pt-BR'],
  [390, 'en-US'],
  [1280, 'pt-BR'],
] as const)
  test(`the sign-in says nothing of the sixth digit, and what it says after an error moves nothing (${width} px, ${language})`, async ({
    browser,
  }) => {
    const { page, send, otp } = await simulatedSignIn(browser, {
      viewport: { width, height: 700 },
      language,
    });
    await send.click();
    await expect(otp).toBeFocused();
    const form = page.locator('#account-code-step');
    const places = () =>
      form.evaluate((form) =>
        [...form.children].map((child) => {
          const { top, height } = child.getBoundingClientRect();
          return [top, height];
        }),
      );
    /** The descriptions the field names are all there. */
    const described = () =>
      otp.evaluate((input) =>
        input
          .getAttribute('aria-describedby')!
          .split(' ')
          .filter((id) => !document.getElementById(id)?.textContent),
      );
    await expect(form.locator('p:empty')).toHaveCount(0);
    await expect(form).not.toContainText(/sixth digit|sexto dígito/);
    expect(await described()).toEqual([]);
    const before = await places();
    await page.keyboard.type('012345');
    await expect(otp).toHaveAttribute('aria-invalid', 'true');
    expect(await described()).toEqual([]);
    expect(await places()).toEqual(before);
    expect(await layoutProblems(page)).toEqual([]);
  });

test('an email address is text, never a link to an email app', async ({
  browser,
}) => {
  const { page } = await signedInDevice(browser, {
    viewport: { width: 390, height: 844 },
  });
  // What Safari and Chrome on an iPhone read before linking an address.
  await expect(page.locator('meta[name="format-detection"]')).toHaveAttribute(
    'content',
    'email=no',
  );
  await askForDeletion(page);
  await expect(page.locator('#account-delete-email')).toHaveText(ADDRESS);
  // Whole on one line, as it fits there.
  expect(
    await page
      .locator('#account-delete-sent .delete-whole')
      .evaluate(
        (e) =>
          e.getBoundingClientRect().height /
          parseFloat(getComputedStyle(e).lineHeight),
      ),
  ).toBeCloseTo(1, 1);
  for (const id of ['#account-delete-email', '#account-delete-sent'])
    expect(
      await page
        .locator(id)
        .evaluate((e) => [
          e.closest('a') ?? e.querySelector('a'),
          getComputedStyle(e).textDecorationLine,
        ]),
    ).toEqual([null, 'none']);
});

for (const how of ['a failing server', 'no connection'])
  test(`the code that met ${how} still signs in, with one more request`, async ({
    browser,
  }) => {
    const page = await device(browser);
    await page.clock.install();
    await mockTurnstile(page);
    await page.reload();
    const asked: string[] = [];
    await page.route(SIGN_IN_PATH, async (route) => {
      asked.push(route.request().method());
      if (how === 'a failing server' && asked.length === 1)
        await route.fulfill({ status: 503, json: {} });
      else await route.fallback();
    });
    await openSignIn(page);
    await page.locator('#account-email').fill(ADDRESS);
    await page.locator('#account-send').click();
    const otp = page.locator('#account-otp');
    await expect(otp).toBeFocused();
    if (how === 'no connection') await page.context().setOffline(true);
    await otp.fill(lastCode());
    await expect(noticeOf(page)).toHaveText(
      'Could not check the code. Check your connection and type it again.',
    );
    await page.context().setOffline(false);
    await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(true);
    const failed = how === 'no connection' ? 0 : 1;
    expect(asked).toHaveLength(failed);
    await page.clock.runFor(REPEAT_MS);
    await page.keyboard.type(lastCode());
    await page.keyboard.press('Enter');
    await expect(page.locator('#account-in')).toBeVisible();
    expect(asked).toHaveLength(failed + 1);
  });

test('the first sync, answered after the sign-out, does not sign in again', async ({
  browser,
}) => {
  let answer = () => {};
  const held = new Promise<void>((resolve) => (answer = resolve));
  let asked = 0;
  const page = await device(browser, {
    jar: new CookieJar(await signedIn(ADDRESS)),
    sync: { active: true, email: ADDRESS },
    beforeReload: async (page) => {
      // Given before the session ended, and only then on its way.
      const json = { account: 'one', entries: [], cursor: '', more: false };
      await page.route(`**${SYNC_PATH}**`, async (route) => {
        asked++;
        await held;
        await route.fulfill({ json });
      });
    },
  });
  await openAccount(page);
  await expect.poll(() => asked).toBe(1);
  await page.locator('#account-sign-out').click();
  await expect(page.locator('#account-out')).toBeVisible();
  const come = page.waitForResponse(`**${SYNC_PATH}**`);
  answer();
  await (await come).finished();
  await page.waitForTimeout(300);
  await expect(page.locator('#account-out')).toBeVisible();
  await expect(page.locator('#account-in')).toBeHidden();
  await page.reload();
  await openArea(page, 'account');
  await expect(page.locator('#account-out')).toBeVisible();
});

for (const { language, width } of [
  { language: 'pt-BR', width: 320 },
  { language: 'en-US', width: 1280 },
] as const) {
  const pt = language === 'pt-BR';
  test(`the account's data says that its download started, from My account and from the deletion (${language}, ${width} px) (#563)`, async ({
    browser,
  }) => {
    const page = await device(browser, {
      jar: new CookieJar(await signedIn(ADDRESS)),
      sync: { active: true, email: ADDRESS },
      language,
      viewport: { width, height: 640 },
    });
    await openAccount(page);
    const words = pt
      ? 'Download dos dados da conta iniciado.'
      : 'Account data download started.';
    const bar = page.locator('#snackbar .snackbar-bar');
    for (const [button, line] of [
      ['#account-export', '#account-status'],
      ['#account-delete-download', '#account-delete-error-1'],
    ]) {
      if (button !== '#account-export')
        await page.locator('#account-delete').click();
      await hearSnackbar(page);
      await Promise.all([
        page.waitForEvent('download'),
        page.locator(button).click(),
      ]);
      await expect(bar.locator('.snackbar-message')).toHaveText(words);
      await expect(bar).toHaveAttribute('data-kind', 'success');
      await expect.poll(async () => (await heard(page, words)).length).toBe(1);
      await expect(page.locator(line)).toHaveText('');
      expect(await layoutProblems(page)).toEqual([]);
      // Told again only once the first is past.
      await bar.locator('.snackbar-dismiss').click();
      await expect(bar).toHaveCount(0);
      await page.waitForTimeout(REPEAT_MS);
    }
    // One that fails says why, and never that it started.
    await page.route(`**${EXPORT_PATH}`, (route) =>
      route.fulfill({ status: 500, json: {} }),
    );
    await page.locator('#account-delete-download').click();
    await expect(page.locator('#account-delete-error-1')).not.toHaveText('');
    await expect(bar).toHaveCount(0);
  });

  test(`signing out offline says that the account's session is still to end (${language}, ${width} px) (#563)`, async ({
    browser,
  }) => {
    const page = await device(browser, {
      jar: new CookieJar(await signedIn(ADDRESS)),
      sync: { active: true, email: ADDRESS },
      language,
      viewport: { width, height: 640 },
    });
    await openAccount(page);
    let ends = 0;
    await page.route('**/api/auth/sign-out', (route) => {
      ends++;
      return route.fulfill({ json: { success: true } });
    });
    await hearSnackbar(page);
    await page.context().setOffline(true);
    await page.locator('#account-sign-out').click();
    const words = pt
      ? 'Você saiu neste aparelho. Mantenha esta página aberta: a conta encerra a sessão quando você estiver online.'
      : 'Signed out on this device. Keep this page open: the account ends the session once you are online.';
    await expect(page.locator('#snackbar .snackbar-message')).toHaveText(words);
    await expect(page.locator('#account-out')).toBeVisible();
    await expect.poll(async () => (await heard(page, words)).length).toBe(1);
    expect(await layoutProblems(page)).toEqual([]);
    expect(ends).toBe(0);
    // What it says comes true.
    await page.context().setOffline(false);
    await expect.poll(() => ends).toBe(1);
  });
}
