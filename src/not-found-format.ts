// The page not found's addresses, shared by the Worker (src/worker.ts), the
// local preview server (vite.config.ts) and the tests; a Worker module may
// export only its handlers, so they live here. Runtime imports keep their
// extension: the Worker's code loads this file.

/** Where the page not found is published (404.html, `html_handling`). */
export const NOT_FOUND_PAGE = '/404';
/**
 * A page's address: its last part has no extension, or `.html`. A missing
 * file (`/assets/app.js`, `/icon.png`) and the API keep the plain 404.
 */
export const isPageAddress = (path: string): boolean =>
  !path.startsWith('/api/') && /(?:^|\/)[^/.]*$|\.html$/.test(path);
