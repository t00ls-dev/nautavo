/** The HTML of the element of `page` that `selector` finds. */
export function elementOf(page: Document, selector: string): string {
  const element = page.querySelector(selector);
  if (!element) throw new Error(`The app's page has no ${selector}.`);
  return element.outerHTML;
}

/** A page of the site taken apart, for Astro to put its own scripts and
 * stylesheets in: what is in its head, less the script that loads the current
 * app or page, its body and what the body says of itself. */
export function partsOf(html: string) {
  const [, head, attributes, body] =
    /<head>(.*)<\/head>\s*<body([^>]*)>(.*)<\/body>/s.exec(html)!;
  const less = (part: string) =>
    part.replace(/\s*<script type="module" src="[^"]*"><\/script>/g, '');
  return {
    head: less(head),
    body: less(body),
    attributes: Object.fromEntries(
      Array.from(
        attributes.matchAll(/([\w-]+)="([^"]*)"/g),
        ([, name, value]) => [name, value],
      ),
    ),
  };
}
