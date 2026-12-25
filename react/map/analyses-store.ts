import type { AttentionSummary } from '../../src/attention-ui';
import type { Route } from '../../src/core';
import type { setupRouteAnalyses } from '../../src/route-analyses';
import { Store } from '../session/store';

type Analyses = ReturnType<typeof setupRouteAnalyses>;
/** What the analyses take from the app, all but how the map is framed. */
type AnalysedApp = Omit<
  Parameters<typeof setupRouteAnalyses>[1],
  'padding' | 'fit'
>;
export interface AnalysesView {
  /** Meters climbed, null until the profile is asked for and known. */
  ascent: number | null;
  loadingAscent: boolean;
  attention: AttentionSummary | null;
  /** A file of the route would carry its elevation. */
  hasElevation: boolean;
}

/**
 * What is known along the route on screen (src/route-analyses.ts): the part of
 * it the panel shows, and what the exports and the navigation take from it.
 */
export class AnalysesStore extends Store<AnalysesView> {
  private analyses: Analyses | null = null;
  private asked: ((analyses: Analyses) => void)[] = [];
  /** What the printed route can include changed. */
  onPrintable: () => void = () => undefined;
  constructor(private app: Omit<AnalysedApp, 'onChange' | 'onPrintable'>) {
    super({
      ascent: null,
      loadingAscent: false,
      attention: null,
      hasElevation: true,
    });
  }
  /** Makes them for a map, once there is one. */
  start(make: (app: AnalysedApp) => Analyses): void {
    this.analyses = make({
      ...this.app,
      onChange: () => this.read(),
      onPrintable: () => this.onPrintable(),
    });
    for (const ask of this.asked.splice(0)) ask(this.analyses);
  }
  /** Does `what` with them now, or once there is a map. */
  ask(what: (analyses: Analyses) => void): void {
    if (this.analyses) what(this.analyses);
    else this.asked.push(what);
  }
  /** Follows the route on screen, and what its analyses count on. */
  follow(): void {
    this.ask((analyses) => analyses.show(this.app.route()));
  }
  /** Written again, in another language or other units. */
  rewrite(): void {
    this.follow();
    this.analyses?.overlays.refresh();
  }
  private read(): void {
    // The analyses call this as they are made, too.
    const { analyses } = this;
    if (!analyses) return;
    const { elevation } = analyses;
    const route = this.app.route();
    this.show({
      ascent: analyses.ascent(),
      loadingAscent: elevation.loading(),
      attention: analyses.attentionRow(),
      hasElevation: !route || this.exportsElevation(route),
    });
  }
  /** What a file of the route carries (src/route-analyses.ts): what it was
   * imported with, with no map too. */
  exportElevations(route: Route) {
    return this.analyses?.exportElevations(route) ?? this.app.recorded(route);
  }
  exportsElevation(route: Route): boolean {
    return (
      this.analyses?.exportsElevation(route) ??
      this.app.recorded(route) !== undefined
    );
  }
  /** Null until there is a map. */
  get all(): Analyses | null {
    return this.analyses;
  }
}
