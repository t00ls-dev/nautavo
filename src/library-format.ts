// The backup format of saved routes and favorites, shared by the app's
// backup (src/saved-routes.ts) and the account's export (src/account.ts).

export const LIBRARY_FORMAT = 'nautavo-library';
export const LIBRARY_VERSION = 1;

/** A backup's header, before its routes and favorites. */
export const libraryHeader = () => ({
  format: LIBRARY_FORMAT,
  version: LIBRARY_VERSION,
  exportedAt: new Date().toISOString(),
});
