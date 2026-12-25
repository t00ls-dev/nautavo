import type { Plugin } from 'vite';

/**
 * Gives the trial (docs/TESTING.md) a storage of its own in the browser: it
 * opens at an address where other builds kept routes and choices, which it
 * neither shows nor changes. The names are the current app's own, in two of its
 * modules, so the build changes them there, and stops if they are not found.
 */
export const trialStorage = (): Plugin => {
  const CHANGES: [file: string, from: string, to: string][] = [
    [
      '/src/saved-routes.ts',
      "LIBRARY_DATABASE = 'nautavo'",
      "LIBRARY_DATABASE = 'nautavo-react-trial'",
    ],
    ['/src/preferences.ts', 'Item(key', "Item('react-trial:' + key"],
  ];
  return {
    name: 'trial-storage',
    enforce: 'pre',
    transform(code, id) {
      const change = CHANGES.find(([file]) => id.endsWith(file));
      if (!change) return undefined;
      const [file, from, to] = change;
      if (!code.includes(from))
        throw new Error(
          `${file} no longer has ${from} (react/trial-storage.ts).`,
        );
      return code.replaceAll(from, to);
    },
  };
};
