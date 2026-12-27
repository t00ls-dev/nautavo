import { encodeState, type Route, type State } from '../core';
import {
  deleteSavedRoute,
  libraryChanges,
  libraryKey,
  listSavedRoutes,
  restoreSavedRoute,
  ROUTE_NAME_TAKEN,
  saveNamedRoute,
  syncAccount,
  type Refusal,
  type SavedRoute,
} from '../saved-routes';
import { KeptStore, type KeptView } from './kept-store';
import type { PlannerSession } from './planner-session';

/** What the list of saved routes shows of one. */
interface RouteRow {
  id: string;
  name: string;
  distance: number;
  /** Another one for each content the entry has had: its last change, with the
   * date shown, which tells apart entries restored with no date. */
  version: string;
}
export interface LibraryView extends KeptView {
  /** The saved routes, or null until they are first read. A component draws
   * `rows` instead: React keeps what it last drew beside what it draws now,
   * which would hold every point of every route twice. */
  routes: readonly SavedRoute[] | null;
  rows: readonly RouteRow[] | null;
  /** Why the account did not take a route, by its id, as it is here now. */
  refusals: ReadonlyMap<string, Refusal>;
  saving: boolean;
}
/** A saved route on screen: the version of it (its `changedAt`) that was
 * opened or last saved, and the undo step it was on. */
interface Opened {
  id: string;
  version: string;
  mark: object;
}
const SAVE_FAILED = 'Could not save locally. Download the GPX to keep it.';

/** A route's state as a link holds it, without the language. */
function routeKey(state: State): string {
  const route = { ...state };
  delete route.language;
  return encodeState(route);
}

/**
 * Why the account did not take each of `routes`: only while a sign-in is
 * current, and for the version refused, as an edit since then waits for the
 * account's answer to it.
 */
async function refusalsOf(
  routes: readonly SavedRoute[] | Promise<readonly SavedRoute[]>,
): Promise<Map<string, Refusal>> {
  const known = syncAccount().catch(() => undefined);
  const saved = await routes;
  const account = await known;
  const refused = (account?.active && account.refused) || [];
  return new Map(
    refused.flatMap((refusal) =>
      saved.some(
        ({ id, changedAt }) =>
          refusal.kind === 'route' &&
          refusal.id === id &&
          refusal.changedAt === changedAt,
      )
        ? [[refusal.id, refusal] as const]
        : [],
    ),
  );
}

/** The routes saved on this device, in the same database as the app's. */
export class LibraryStore extends KeptStore<LibraryView> {
  protected readonly unreadable =
    'Local route storage is unavailable in this browser.';
  protected readonly refused = 'Could not access saved routes.';
  /** The route on screen as the entry it was opened from has it. */
  private origin: Route | null = null;
  /** The saved route last opened or saved, with the undo step it was on. */
  private opened: Opened | null = null;
  private undone = new WeakMap<object, Opened>();
  constructor(private planner: PlannerSession) {
    super({
      routes: null,
      rows: null,
      refusals: new Map(),
      message: { text: '', error: false },
      wasRead: undefined,
      saving: false,
    });
    planner.savedAs = (route) =>
      route === this.origin ? this.onScreen : undefined;
    planner.stored = () => void this.read();
    planner.onUndo = (left) => {
      if (this.opened?.mark !== left) return;
      this.undone.set(left, this.opened);
      this.opened = null;
    };
    planner.onRedo = (back) => {
      this.opened = this.undone.get(back) ?? this.opened;
      this.undone.delete(back);
    };
  }
  /**
   * Reads what is saved, now and whenever the account's sync changes it, and
   * what the account answers of what was sent from here.
   */
  start(): Promise<void> {
    libraryChanges.addEventListener('synced', () => void this.read());
    libraryChanges.addEventListener('account', () => void this.answered());
    return this.read();
  }
  /**
   * The account's record changed and no saved route did: only the refusals
   * are read. One sync says so several times, and each read of long routes
   * takes tens of megabytes for a moment.
   */
  private async answered(): Promise<void> {
    await this.settled();
    const { routes, wasRead } = this.snapshot();
    if (!routes || !wasRead) return this.read();
    const refusals = await refusalsOf(routes);
    // Unless read again meanwhile, with the account's record as it is now.
    if (this.snapshot().routes === routes) this.show({ refusals });
  }
  protected async load(): Promise<Partial<LibraryView>> {
    const reading = listSavedRoutes();
    const [routes, refusals] = await Promise.all([
      reading,
      refusalsOf(reading),
    ]);
    const rows = routes.map(({ id, name, route, changedAt, updatedAt }) => ({
      id,
      name,
      distance: route.distance,
      version: `${changedAt} ${updatedAt}`,
    }));
    return { routes, rows, refusals };
  }
  /** Whether the route on screen holds work kept nowhere else. */
  get unsavedWork(): boolean {
    const { state } = this.planner.current;
    if (this.planner.snapshot().pending) return true;
    if (!state.points.some((point) => point.coord)) return false;
    const { opened } = this;
    const routes = this.snapshot().routes ?? [];
    if (
      opened?.mark === this.planner.mark &&
      routes.some(({ id }) => id === opened.id)
    )
      return false;
    const key = routeKey(state);
    return !routes.some((record) => routeKey(record.state) === key);
  }
  /** The saved route that the route on screen is, which saving writes over. */
  get onScreen(): string | undefined {
    const { opened } = this;
    const routes = this.snapshot().routes ?? [];
    if (opened && routes.some(({ id }) => id === opened.id)) return opened.id;
    return this.named(this.planner.current.state.name)?.id;
  }
  named(name: string): SavedRoute | undefined {
    const key = libraryKey(name);
    if (!key) return undefined;
    return this.snapshot().routes?.find((record) => record.key === key);
  }
  /** The saved route a row of the list stands for. */
  saved(id: string): SavedRoute | undefined {
    return this.snapshot().routes?.find((record) => record.id === id);
  }
  /** Shows a saved route as it was stored. False: editing is locked. */
  open(record: SavedRoute): boolean {
    if (!this.planner.openSaved(record)) return false;
    this.opened = {
      id: record.id,
      version: record.changedAt,
      mark: this.planner.mark,
    };
    this.origin = this.planner.current.route;
    return true;
  }
  /** A route from elsewhere is on screen: no saved one is open. */
  forget(): void {
    this.opened = null;
  }
  /** Saves the route on screen, over `replaces`. False: it said why not. */
  async save(replaces: string | undefined): Promise<boolean> {
    const { state, route } = this.planner.current;
    if (!route) return false;
    const { mark } = this.planner;
    const { opened } = this;
    this.show({ saving: true });
    try {
      const record = await saveNamedRoute(
        structuredClone(state),
        structuredClone(route),
        replaces,
        opened?.id === replaces ? opened?.version : undefined,
      );
      this.opened = { id: record.id, version: record.changedAt, mark };
      for (const past of [ROUTE_NAME_TAKEN, SAVE_FAILED])
        this.planner.takeBack(past);
      await this.read();
      return true;
    } catch (error) {
      this.planner.say(
        (error as Error).message === ROUTE_NAME_TAKEN
          ? ROUTE_NAME_TAKEN
          : SAVE_FAILED,
        true,
      );
      return false;
    } finally {
      this.show({ saving: false });
    }
  }
  remove(id: string): Promise<void> {
    const shown = this.saved(id)?.changedAt;
    return this.take(deleteSavedRoute(id, shown), restoreSavedRoute, {
      deleted: 'Saved route deleted.',
      restored: 'Saved route restored.',
      taken: ROUTE_NAME_TAKEN,
    });
  }
}
