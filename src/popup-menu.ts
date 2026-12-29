import { focusQuietly } from './focus-ring';

/**
 * Leaves `own` as all of the page that can be reached, but for dialogs and the
 * snackbar, which open over it. Returns what gives the rest back.
 */
export function holdRest(own: HTMLElement[]): () => void {
  const behind: HTMLElement[] = [];
  const cover = (parent: Element) => {
    for (const child of parent.children) {
      if (!(child instanceof HTMLElement) || own.includes(child)) continue;
      if (own.some((part) => child.contains(part))) cover(child);
      else if (!child.inert && !child.matches('dialog, #snackbar'))
        behind.push(child);
    }
  };
  cover(document.body);
  for (const part of behind) part.inert = true;
  return () => {
    for (const part of behind) part.inert = false;
  };
}

/**
 * While `menu` is open, it and `toggle` are all of the page that can be
 * reached, in the two ways a phone reaches it, neither of which is enough:
 *
 * - Focus, by a keyboard or a screen reader: the rest of the page is inert,
 *   so nothing behind the menu is read, reached or pressed, not even what
 *   the menu covers, which a screen reader presses without touching it.
 * - Touch: a clear shield under the menu takes every press outside it, which
 *   only closes the menu. An inert page alone would let the press through to
 *   what is behind it, the page's body, where an iPhone gives no click.
 *
 * A click or a key that still comes from behind does nothing there. Dialogs,
 * which open over everything, and the snackbar, over the menu, are left out.
 * Returns what gives the page back.
 */
function holdPage(
  toggle: HTMLElement,
  menu: HTMLElement,
  dismiss: () => void,
): () => void {
  const own = [toggle, menu];
  const giveBack = holdRest(own);

  const shield = document.createElement('div');
  shield.className = 'menu-shield';
  shield.setAttribute('aria-hidden', 'true');
  shield.onclick = dismiss;
  menu.before(shield);

  const listening = new AbortController();
  const { signal } = listening;
  window.addEventListener(
    'click',
    (event) => {
      const target = event.target as Element;
      if (
        [...own, shield].some((part) => part.contains(target)) ||
        target.closest('dialog, #snackbar')
      )
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
      dismiss();
    },
    { capture: true, signal },
  );
  window.addEventListener(
    'keydown',
    (event) => {
      if ((event.target as Element).closest?.('dialog, #snackbar')) return;
      // Its own keys (Tab, Enter) are the browser's; no shortcut of the page.
      event.stopImmediatePropagation();
      if (event.key === 'Escape') dismiss();
    },
    { capture: true, signal },
  );
  // A window grown to where the menu does not show would stay held by it.
  window.addEventListener(
    'resize',
    () => {
      if (!menu.getClientRects().length) dismiss();
    },
    { signal },
  );
  return () => {
    listening.abort();
    shield.remove();
    giveBack();
  };
}

/**
 * A button that opens a small menu of buttons or links beside it (the Export
 * menu, More in the main navigation), focusing its chosen option or the first
 * one shown: a choice in it, a click elsewhere or Escape closes it, and
 * Escape returns focus to the button. With `modal`, the page behind is held
 * while it is open (`holdPage`) and closing it without a choice always
 * returns the focus to the button. Returns the function that shows or hides
 * the menu, for callers that close it from elsewhere. `signal` unwires them.
 */
export function popupMenu(
  toggle: HTMLElement,
  menu: HTMLElement,
  {
    onOpen,
    modal = false,
    signal,
  }: { onOpen?: () => void; modal?: boolean; signal?: AbortSignal } = {},
): (open: boolean) => void {
  let release: (() => void) | null = null;
  const show = (open: boolean) => {
    toggle.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    release?.();
    release = open && modal ? holdPage(toggle, menu, dismiss) : null;
  };
  const dismiss = () => {
    show(false);
    focusQuietly(toggle);
  };
  const wired = signal ? { signal } : {};
  const pressed = () => {
    const open = menu.hasAttribute('hidden');
    if (!open && modal) return dismiss();
    show(open);
    if (!open) return;
    onOpen?.();
    const first = [
      ...menu.querySelectorAll<HTMLElement>(
        'input:checked:not(:disabled), button:not(:disabled), a[href]',
      ),
    ].find((choice) => choice.getClientRects().length > 0);
    if (first) focusQuietly(first);
  };
  toggle.addEventListener('click', pressed, wired);
  const chosen = (event: Event) =>
    !!(event.target as Element).closest('button, a[href]');
  if (modal) {
    // The page is given back before the choice acts, which may focus it; a
    // choice that focuses nothing here (a page opened in another tab) leaves
    // the focus on the button.
    menu.addEventListener(
      'click',
      (event) => {
        if (chosen(event)) show(false);
      },
      { capture: true, ...wired },
    );
    const leave = (event: Event) => {
      const focused = document.activeElement;
      if (
        chosen(event) &&
        (focused === document.body || menu.contains(focused))
      )
        focusQuietly(toggle);
    };
    menu.addEventListener('click', leave, wired);
    return show;
  }
  menu.addEventListener(
    'click',
    (event) => {
      if (chosen(event)) show(false);
    },
    wired,
  );
  document.addEventListener(
    'click',
    (event) => {
      const target = event.target as Node;
      if (!menu.hidden && !menu.contains(target) && !toggle.contains(target))
        show(false);
    },
    wired,
  );
  menu.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape') dismiss();
    },
    wired,
  );
  return show;
}
