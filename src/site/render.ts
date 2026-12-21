import { createSSRApp, h, type Component, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { FAQ } from '../content/faq';

/**
 * The text of each page beside the app, by the name its HTML entry gives in
 * `data-page`. Loaded by the development server or the build's own renderer,
 * never by a page.
 */
const CONTENT: Record<string, () => Promise<{ default: Component }>> = {
  help: () => import('../content/HelpContent.vue'),
  changelog: () => import('../content/ChangelogContent.vue'),
  komoot: () => import('../content/KomootContent.vue'),
  compare: () => import('../content/CompareContent.vue'),
  gpx: () => import('../content/GpxContent.vue'),
  cycling: () => import('../content/CyclingContent.vue'),
  privacy: () => import('../content/PrivacyContent.vue'),
  terms: () => import('../content/TermsContent.vue'),
};
/** Where an entry asks for its body. */
const BODY_MARK = '<!--prerender-->';
/** What Vue leaves in the markup to find its way when it hydrates it. */
const HYDRATION_MARKS = /<!--(?:\[|\]|v-if)?-->/g;
const JSON_LD = /(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/;

async function body(page: string): Promise<VNode> {
  if (page === 'not-found')
    return h((await import('./NotFoundPage.vue')).default);
  const content = CONTENT[page];
  if (!content) throw new Error(`No page to prerender named "${page}"`);
  const { default: text } = await content();
  const { default: site } = await import('./SitePage.vue');
  return h(site, { page }, () => h(text));
}

/** The page's JSON-LD with the questions it shows, which its entry leaves
 * out. */
function withQuestions(json: string, page: string): string {
  const data = JSON.parse(json) as {
    '@graph'?: { '@type': string; inLanguage: string; mainEntity?: unknown }[];
  };
  const pages = data['@graph']?.filter((node) => node['@type'] === 'FAQPage');
  if (!pages?.length) return json;
  for (const node of pages)
    node.mainEntity = FAQ[page as keyof typeof FAQ][
      node.inLanguage === 'en' ? 'en' : 'pt'
    ].map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    }));
  // No text can end the script element.
  return JSON.stringify(data).replaceAll('<', '\\u003c');
}

/**
 * The HTML of an entry with its body in place of the mark; any other page is
 * itself. No page hydrates it, so it carries none of Vue's own marks.
 */
export async function renderPage(html: string): Promise<string> {
  if (!html.includes(BODY_MARK)) return html;
  const page = /<body[^>]* data-page="([a-z-]+)"/.exec(html)?.[1] ?? '';
  const content = await body(page);
  const markup = await renderToString(createSSRApp({ render: () => content }));
  return html
    .replace(
      JSON_LD,
      (_, open: string, json: string, close: string) =>
        open + withQuestions(json, page) + close,
    )
    .replace(BODY_MARK, () => markup.replace(HYDRATION_MARKS, ''));
}
