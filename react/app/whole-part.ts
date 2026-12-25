// Around each import() of the app that loads a file later: the build puts it
// there, with the files that part needs (react/astro.config.ts).
//
// A file that fails while another one imports it stays failed in Safari until
// the page is loaded anew, and one that fails as it runs, in any browser. So a
// part is imported only once all its files came, and its stylesheet, which it
// exports as `style`, is asked for here: then a part that the connection left
// halfway works as it is next used with one.
//
// The build takes a `then` written on the import() itself in with it, where it
// hears nothing of a file that did not come: a part whose failure is told has
// its import() in a function of its own.

/** Every file asked for here, by its address, but for those that failed. */
const files = new Map<string, Promise<void>>();
/** Those that did, even if they came since. */
const failures = new Set<string>();

const ask = (href: string) =>
  new Promise<void>((resolve, reject) => {
    const link = document.createElement('link');
    const sheet = href.endsWith('.css');
    const rel = sheet ? 'stylesheet' : 'modulepreload';
    // A browser that cannot say whether the file came.
    if (!link.relList.supports(rel)) return resolve();
    Object.assign(link, { rel, href });
    link.addEventListener('load', () => resolve());
    const failed = () => reject(new Error(`${href} did not load.`));
    link.addEventListener('error', () => {
      link.remove();
      const again = failures.has(href);
      failures.add(href);
      if (sheet || !again) return failed();
      // Firefox goes on saying so, without asking, of a file that failed before.
      fetch(href).then(({ ok }) => (ok ? resolve() : failed()), failed);
    });
    document.head.append(link);
  });
/** Resolves once the file came, which it may have already. */
const come = (href: string) => {
  const coming = files.get(href) ?? ask(href);
  files.set(href, coming);
  return coming.catch((error: unknown) => {
    files.delete(href);
    throw error;
  });
};

/** Imports a part with `load` once all of `needed`, its files, came, and
 * resolves once its stylesheet did too. */
export async function wholePart<T>(
  load: () => Promise<T>,
  needed: string[] = [],
): Promise<T> {
  await Promise.all(needed.map((file) => come(`/${file}`)));
  const part = await load();
  const { style } = part as { style?: string };
  if (style) await come(style);
  return part;
}
