/**
 * Arrow keys, Home and End in `list` move to the next, previous, first or
 * last of the tabs `shown` gives, from the one `selected`, as a tab list
 * does; `select` shows it and focuses its tab.
 */
export function tabKeys<T>(
  list: HTMLElement,
  shown: () => T[],
  selected: () => T,
  select: (tab: T) => void,
): void {
  list.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const tabs = shown();
    const at = tabs.indexOf(selected());
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? tabs.length - 1
          : (at + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) %
            tabs.length;
    event.preventDefault();
    select(tabs[next]);
  });
}
