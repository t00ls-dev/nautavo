import { useCallback, useSyncExternalStore } from 'react';
import type { Store } from '../session/store';

/** The part of `store` that `select` picks; draws again when it changes. */
export function useStore<View extends object, Part>(
  store: Store<View>,
  select: (view: View) => Part,
): Part {
  return useSyncExternalStore(
    store.subscribe,
    () => select(store.snapshot()),
    () => select(store.first),
  );
}

/** What `store` holds, all of it, where the page's HTML was drawn with the
 * same: it was there before React took over. */
export const useLoaded = <View extends object>(store: Store<View>): View =>
  useSyncExternalStore(store.subscribe, store.snapshot, store.snapshot);

const never = () => () => undefined;
/**
 * False in the page's HTML and while React takes it over, then true: for what
 * only this device knows (its screen, its language), which that HTML cannot.
 */
export const useTaken = (): boolean =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

/** Whether the page matches a media query; not, in the page's HTML. */
export function useMedia(query: string): boolean {
  const subscribe = useCallback(
    (listener: () => void) => {
      const media = matchMedia(query);
      media.addEventListener('change', listener);
      return () => media.removeEventListener('change', listener);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => matchMedia(query).matches,
    () => false,
  );
}
/** Whether the browser reports no connection; it has one, in the HTML. */
export const useOffline = (): boolean =>
  useSyncExternalStore(
    (listener) => {
      for (const type of ['online', 'offline'])
        window.addEventListener(type, listener);
      return () => {
        for (const type of ['online', 'offline'])
          window.removeEventListener(type, listener);
      };
    },
    () => !navigator.onLine,
    () => false,
  );
