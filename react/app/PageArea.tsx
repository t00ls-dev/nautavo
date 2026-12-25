import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { isPage, opensElsewhere } from '../../src/app-nav';
import { pageOf, readPage } from '../../src/app-pages';
import { getLanguage } from '../../src/i18n';
import { waveOnce } from '../../src/navi-wave';
import { linkPages, openSection } from '../../src/page-links';
import { address } from './address';
import { useArea, type AppArea } from './areas';
import { Hold } from './Hold';
import { OFFLINE_PART } from './on-demand';
import { device } from './sessions';
import { useStore } from './use-store';

/**
 * Help, What's new, the privacy page and the terms: the text of the site's own
 * pages, which Astro does not make again and no script of theirs runs here. It
 * is read from the page itself when first shown, so the two never differ, and
 * a reload or a new tab opens the page.
 */
export function PageArea({ area: page }: { area: AppArea }) {
  const { area, show } = useArea();
  const shown = area === page;
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'unread' | 'failed' | 'read'>('unread');
  const written = useStore(device, (view) => view.written);
  const hash = useStore(address, (view) => view.hash);
  useEffect(() => {
    if (!shown || !isPage(page) || host.current!.hasChildNodes()) return;
    let left = false;
    readPage(page)
      .then((articles) => {
        // Asked again meanwhile, by a visit after this one.
        if (host.current!.hasChildNodes()) return;
        host.current!.replaceChildren(...articles);
        host
          .current!.querySelectorAll<HTMLImageElement>('img[data-wave]')
          .forEach(waveOnce);
        setState('read');
      })
      .catch(() => {
        if (!left) setState('failed');
      });
    return () => {
      // One that failed is asked for again when next shown.
      left = true;
      setState((now) => (now === 'failed' ? 'unread' : now));
    };
  }, [shown, page]);
  // Its language, and the route its links to the other pages keep.
  useEffect(() => {
    if (!shown || state !== 'read') return;
    linkPages(getLanguage(), hash);
    for (const article of host.current!.children)
      article.toggleAttribute(
        'hidden',
        article.id !== `${page}-${getLanguage()}`,
      );
  }, [shown, state, page, hash, written]);
  const press = (event: MouseEvent) => {
    const { nativeEvent } = event;
    if (opensElsewhere(nativeEvent) || openSection(nativeEvent, getLanguage()))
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
        loading={state === 'unread'}
        failure={state === 'failed' ? OFFLINE_PART : ''}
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
