import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { useLocation, useNavigate } from 'react-router';
import { trackPage } from '../../src/analytics';
import { isPage } from '../../src/app-nav';
import { getLanguage } from '../../src/i18n';
import { updateSeo } from '../../src/seo';
import { address } from './address';
import { AppNav } from './AppNav';
import {
  AreaContext,
  areaOf,
  type AppArea,
  type AreaEntry,
  type ShowArea,
} from './areas';
import { OtherAreas } from './OtherAreas';
import { PlanArea } from './plan/PlanArea';
import { device, planner } from './sessions';
import { interfaceTaken } from './startup';
import { useAreaFocus } from './use-area-focus';
import { useStore } from './use-store';

/**
 * The area on screen and the way to another, by the steps of
 * src/area-history.ts: each area is one step of the browser's history, and
 * the pages of text take a single one between them, which leaving them for
 * another area takes back.
 */
function useAreas() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const entry = useRef<AreaEntry>({});
  /** The area already on screen while the page's own step is taken back. */
  const [ahead, setAhead] = useState<AppArea | null>(null);
  const leaving = useRef<AppArea>(null);
  const area = ahead ?? areaOf(pathname);
  const shown = useRef(area);
  useLayoutEffect(() => {
    shown.current = area;
  }, [area]);
  // Another at every address, so what lasts longer reads the one of now.
  const navigateRef = useRef(navigate);
  useLayoutEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);
  const go = useCallback((to: AppArea, replace: boolean) => {
    const { hash } = planner.snapshot();
    const { entry: state } = address;
    void navigateRef.current(address.of(to, hash), { state, replace });
  }, []);
  const show = useCallback<ShowArea>(
    (to, how = {}) => {
      entry.current = how;
      const { current: from } = shown;
      // In the tap itself: the area shows and has the focus as it ends.
      flushSync(() => {
        if (leaving.current || (isPage(from) && !isPage(to))) {
          setAhead(to);
          if (!leaving.current) history.back();
          leaving.current = to;
        } else go(to, isPage(from));
      });
    },
    [go],
  );
  // One listener for good: the Router's own, called first, draws the page
  // again before this one's turn, and one put back then would miss the step.
  useEffect(() => {
    const left = () => {
      const to = leaving.current;
      leaving.current = null;
      if (to) go(to, areaOf(location.pathname) === to);
    };
    addEventListener('popstate', left);
    return () => removeEventListener('popstate', left);
  }, [go]);
  // The address has caught up.
  if (ahead && areaOf(pathname) === ahead) setAhead(null);
  return { area, show, entry };
}

/**
 * The area on screen, for what the page holds. It alone is drawn again as the
 * area changes, with those that ask for it (`useArea`): its children are the
 * same elements.
 */
function Areas({ children }: { children: ReactNode }) {
  const { area, show, entry } = useAreas();
  const written = useStore(device, (view) => view.written);
  useLayoutEffect(() => {
    document.body.dataset.area = area;
    updateSeo(getLanguage(), area === 'plan' ? 'app' : area);
  }, [area, written]);
  useEffect(() => {
    if (isPage(area)) trackPage();
  }, [area]);
  useAreaFocus(area, entry);
  const context = useMemo(() => ({ area, show }), [area, show]);
  return <AreaContext value={context}>{children}</AreaContext>;
}

/**
 * One document for its areas. The Router says which one shows; all of them
 * stay mounted, so changing it neither undoes nor asks for anything. Plan is
 * laid out beneath the other area, inert, and its map drawn, as in the
 * current app.
 */
export function App() {
  // Every text is written again in another language or other units.
  useStore(device, (view) => view.written);
  // The page is no longer its first HTML: what waited for that may show.
  useLayoutEffect(() => {
    document.documentElement.removeAttribute('data-first');
    interfaceTaken();
  }, []);
  return (
    <Areas>
      <AppNav />
      <main>
        <PlanArea />
        <OtherAreas />
      </main>
    </Areas>
  );
}
