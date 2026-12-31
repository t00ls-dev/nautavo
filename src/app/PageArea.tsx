import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { isPage, opensElsewhere } from '../app-nav';
import { hasPage, pageOf, readPage } from '../app-pages';
import { DEFAULT_LANGUAGE, KEPT_AHEAD, partId, type Language } from '../i18n';
import { waveOnce } from '../navi-wave';
import { linkPages, openSection } from '../page-links';
import { address } from './address';
import { useArea, type AppArea } from './areas';
import { Hold } from './Hold';
import { OFFLINE_PART } from './on-demand';
import { device } from './sessions';
import { useStore } from './use-store';

/**
 * Help, What's new, the privacy page and the terms: the text of the site's own
 * pages, which Astro does not make again and no script of theirs runs here. It
 * is read from the page itself when first shown in each language, so the two
 * never differ, and a reload or a new tab opens the page.
 */
export function PageArea({ area: page }: { area: AppArea }) {
  const { area, show } = useArea();
  const shown = area === page;
  const host = useRef<HTMLDivElement>(null);
  const written = useStore(device, (view) => view.written);
  const hash = useStore(address, (view) => view.hash);
  const wanted = useStore(device, (view) => view.language);
  /** The language of the text read for `wanted`: the page's own, English,
   * while that one cannot load. */
  const [read, setRead] = useState<Record<'wanted' | 'language', Language>>();
  const language = read?.wanted === wanted ? read.language : undefined;
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!shown || !isPage(page)) return;
    const own = page;
    let left = false;
    /** Has the text in `language` here, hidden. */
    const bring = async (language: Language) => {
      const id = partId(page, language);
      const here = () => host.current!.querySelector(`:scope > #${id}`);
      if (here()) return;
      const article = await readPage(own, language);
      // Asked again meanwhile, by a visit after this one.
      if (here()) return;
      article.hidden = true;
      host.current!.append(article);
      article
        .querySelectorAll<HTMLImageElement>('img[data-wave]')
        .forEach(waveOnce);
    };
    const showText = (language: Language) => {
      if (!left) setRead({ wanted, language });
    };
    void bring(wanted)
      .then(() => {
        showText(wanted);
        // Chosen later without a connection, as the app's own words
        // (KEPT_AHEAD).
        for (const kept of [DEFAULT_LANGUAGE, ...KEPT_AHEAD] as const)
          bring(kept).catch(() => undefined);
      })
      .catch(async (error: unknown) => {
        // A page that did not come is not asked for twice. With it here, the
        // text it has says more than none.
        if (!hasPage(own)) throw error;
        await bring(DEFAULT_LANGUAGE);
        showText(DEFAULT_LANGUAGE);
      })
      .catch(() => {
        if (!left) setFailed(true);
      });
    return () => {
      // One that failed is asked for again when next shown.
      left = true;
      setFailed(false);
    };
  }, [shown, page, wanted]);
  // Its language, and the route its links to the other pages keep.
  useEffect(() => {
    if (!shown) return;
    linkPages(address.language, hash);
    for (const article of host.current!.children)
      article.toggleAttribute(
        'hidden',
        !language || article.id !== partId(page, language),
      );
  }, [shown, page, hash, written, language]);
  const press = (event: MouseEvent) => {
    const { nativeEvent } = event;
    if (
      opensElsewhere(nativeEvent) ||
      openSection(nativeEvent, language ?? wanted)
    )
      return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('a');
    const to = link && isPage(page) && pageOf(link, page);
    if (!to) return;
    event.preventDefault();
    show(to, { from: link });
  };
  return (
    <>
      <Hold
        area={page}
        loading={!language && !failed}
        failure={failed ? OFFLINE_PART : ''}
      />
      <div
        ref={host}
        id={`${page}-content`}
        className="page-content"
        onClick={press}
      />
    </>
  );
}
