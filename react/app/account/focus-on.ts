import { flushSync } from 'react-dom';
import { byId } from '../../../src/dom';

/** Gives the focus to an element as it will be drawn: until then it may be
 * hidden. */
export function focusOn<T extends HTMLElement = HTMLInputElement>(
  id: string,
  options?: FocusOptions,
): T {
  flushSync(() => undefined);
  const element = byId<T>(id);
  element.focus(options);
  return element;
}
