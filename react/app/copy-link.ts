import { track } from '../../src/analytics';
import { notify } from '../../src/snackbar';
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
  navigator.clipboard
    .writeText(link)
    .then(() => {
      track('route_shared');
      notify({
        kind: isImported ? 'info' : 'success',
        message: isImported
          ? 'Link copied. Opening it recalculates the route, which can differ from the imported track; share the GPX for the exact track.'
          : 'Link copied.',
        from,
      });
    })
    .catch(() =>
      notify({
        kind: 'error',
        message: 'Copy the link from your address bar.',
        from,
      }),
    );
  return true;
}
