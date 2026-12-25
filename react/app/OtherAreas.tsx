import { useEffect, useMemo, useState } from 'react';
import { AREA_LOOKS, PAGE_AREAS } from '../../src/app-nav';
import { useArea, type AppArea } from './areas';
import { AreaSection } from './AreaSection';
import { Hold } from './Hold';
import { OFFLINE_PART } from './on-demand';
import { rest } from './rest';
import { spare } from './startup';
import { device } from './sessions';
import { useLoaded, useStore } from './use-store';

/** The areas over Plan that an address may open on, and how each looks. */
const AREAS: Omit<React.ComponentProps<typeof AreaSection>, 'children'>[] = [
  { area: 'saved', title: 'Saved' },
  {
    area: 'settings',
    title: 'Settings',
    className: 'settings',
    body: { className: 'settings-body' },
  },
  {
    area: 'account',
    title: 'My account',
    className: 'settings',
    body: { id: 'account-body', className: 'settings-body' },
  },
  ...PAGE_AREAS.map((area) => ({
    area,
    title: {
      help: AREA_LOOKS.help.label,
      changelog: AREA_LOOKS.changelog.label,
      privacy: 'Privacy',
      terms: 'Terms of use',
    }[area],
    className: `page-area ${
      {
        help: '',
        changelog: 'changelog-page',
        privacy: 'content-page',
        terms: 'content-page',
      }[area]
    }`,
  })),
];
const OFFERED = AREAS.filter(
  ({ area }) => area !== 'account' || import.meta.env.ACCOUNTS,
);

/**
 * The areas over Plan. The page's HTML has only the one it opens on. The
 * others are drawn one at a time as the page is idle, or as they show, and
 * then stay.
 */
export function OtherAreas() {
  const { area: shown } = useArea();
  const { parts, failed, wanted } = useLoaded(rest);
  const written = useStore(device, (view) => view.written);
  const [drawn, setDrawn] = useState<ReadonlySet<AppArea>>(
    () => new Set([shown]),
  );
  const draw = (area: AppArea) => setDrawn((now) => new Set([...now, area]));
  const next = OFFERED.find(({ area }) => !drawn.has(area))?.area;
  if (!drawn.has(shown)) draw(shown);
  else if (parts && wanted && next) draw(next);
  useEffect(() => {
    if (parts && next) spare(() => draw(next));
  }, [parts, next]);
  // One that could not load is asked for again as an area shows.
  useEffect(() => {
    if (shown !== 'plan') rest.load().catch(() => undefined);
  }, [shown]);
  // The same elements as the area changes: only those that ask which one shows
  // are drawn again then.
  return useMemo(() => {
    void written;
    return OFFERED.filter(({ area }) => drawn.has(area)).map((look) => {
      const { area } = look;
      const Contents = parts?.CONTENTS[area];
      return (
        <AreaSection key={area} {...look}>
          {Contents ? (
            <Contents area={area} />
          ) : (
            <Hold
              area={area}
              loading={!failed}
              failure={failed ? OFFLINE_PART : ''}
            />
          )}
        </AreaSection>
      );
    });
  }, [drawn, parts, failed, written]);
}
