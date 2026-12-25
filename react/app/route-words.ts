import type { Point } from '../../src/core';
import { t } from '../../src/i18n';
import { generatedName } from '../session/planner-session';
import { planner } from './sessions';

/** A point's name up to its first comma, as the route's title has it. */
export const titleName = ({ name }: Pick<Point, 'name'>) =>
  name.split(',')[0].trim();

/** The route's title as text: its name, else its ends', else Route. */
export function routeTitle(): string {
  const { name, points } = planner.current.state;
  if (name) return name;
  if (points.some(generatedName)) return t('Route');
  return `${points[0].name} ${t('to')} ${points.at(-1)!.name}`;
}
/** A point's own name, or null for one the app gave it. */
export function ownName(index: number): string | null {
  const point = planner.current.state.points[index];
  return generatedName(point) ? null : point.name;
}
/** A point's name, or its place on the route or role, as the lists have it. */
export function pointName(index: number): string {
  const name = ownName(index);
  if (name !== null) return name;
  const { points } = planner.snapshot();
  const { title } = points[index];
  // A stop's place on the track; every other title is a role already.
  return /^(Start|Destination|Stop \d+)$/.test(title)
    ? t(title)
    : t(`Stop · ${title}`);
}
