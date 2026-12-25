import { useEffect, useRef, type RefObject } from 'react';

/**
 * Follows a field's own `change`, which comes once a value is chosen: what
 * React calls `onChange` is the browser's `input`, at every step to it.
 */
export function useNativeChange(
  field: RefObject<HTMLInputElement | null>,
  changed: (field: HTMLInputElement) => void,
): void {
  const latest = useRef(changed);
  useEffect(() => {
    latest.current = changed;
  });
  useEffect(() => {
    const element = field.current!;
    const follow = () => latest.current(element);
    element.addEventListener('change', follow);
    return () => element.removeEventListener('change', follow);
  }, [field]);
}
