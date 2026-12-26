import { track } from '../analytics';
import { notify } from '../snackbar';
import { routeLink } from './on-demand';
import { planner } from './sessions';

/** Copies the route's link. False: it is too long for one, which it says. */
export function copyLink(button: HTMLElement, from: HTMLElement): boolean {
  const link = routeLink();
  if (!link) {
    notify({
      kind: 'warning',
      message: 'Link not copied: route too long. Share the file instead.',
      from: button,
    });
    return false;
  }
  const { isImported } = planner.snapshot();
  const copied = () => {
    notify({
      kind: isImported ? 'info' : 'success',
      message: isImported
        ? 'Link copied. Opening it recalculates the route, which can differ from the imported track; share the GPX for the exact track.'
        : 'Link copied.',
      from,
    });
    track('route_shared');
  };
  const failed = () =>
    notify({
      kind: 'error',
      message: 'Link not copied. Copy it from your address bar.',
      from,
    });
  // There is none on a page served without HTTPS.
  const { clipboard } = navigator as Partial<Navigator>;
  if (clipboard) clipboard.writeText(link).then(copied, failed);
  else failed();
  return true;
}
