import { useLayoutEffect, useRef, type RefObject } from 'react';
import { focusQuietly } from '../focus-ring';

/**
 * Keeps the focus in a list of `LibraryRow`, or in what it says, as it changes:
 * what had it may go with its entry, deleted or changed elsewhere, or with its
 * message. It goes then to that entry's name, while it is there, else to
 * `fallback`.
 */
export function useKeptFocus(
  list: RefObject<HTMLElement | null>,
  fallback: string,
): void {
  const last = useRef<{ entry: string | undefined }>(undefined);
  useLayoutEffect(() => {
    const element = list.current!;
    const take = ({ target }: FocusEvent) => {
      const row = (target as Element).closest<HTMLElement>('[data-entry]');
      last.current = { entry: row?.dataset.entry };
    };
    // A control React takes away says so too, still in the page: it is
    // forgotten after the drawing that took it.
    const leave = () => {
      const left = last.current;
      queueMicrotask(() => {
        if (last.current === left) last.current = undefined;
      });
    };
    element.addEventListener('focusin', take);
    element.addEventListener('focusout', leave);
    return () => {
      element.removeEventListener('focusin', take);
      element.removeEventListener('focusout', leave);
    };
  }, [list]);
  // At every drawing: a warning may go while its entry stays the same.
  useLayoutEffect(() => {
    const left = last.current;
    if (!left || document.activeElement !== document.body) return;
    last.current = undefined;
    const name = [
      ...list.current!.querySelectorAll<HTMLElement>('[data-entry]'),
    ].find((row) => row.dataset.entry === left.entry);
    const target =
      name?.querySelector<HTMLElement>('.library-open:enabled') ??
      document.getElementById(fallback)!;
    if (target.getClientRects().length) focusQuietly(target);
  });
}
