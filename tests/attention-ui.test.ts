import { expect, it } from 'vitest';
import { renderAttentionRow } from '../src/attention-ui';

/** The row's markup, as index.html has it. */
function row(): HTMLElement {
  document.body.innerHTML =
    '<button id="attention-alert"><span class="route-alert-text"></span></button>';
  return document.getElementById('attention-alert')!;
}
const nothingFound = {
  stretches: { steep: [], unpaved: [], night: [], 'no-data': [] },
  grades: true,
  surface: true,
  dark: null,
  mayBeUnpaved: false,
};

it('names the dark as checked only when a departure gave daylight (#449)', () => {
  const element = row();
  renderAttentionRow({ ...nothingFound, daylight: false }, 'en');
  expect(element.textContent).toBe(
    'AttentionNo steep or unpaved stretch on this route.',
  );
  renderAttentionRow({ ...nothingFound, daylight: true }, 'en');
  expect(element.textContent).toBe(
    'AttentionNo steep, unpaved or dark stretch on this route.',
  );
  expect(element.classList.contains('route-alert-calm')).toBe(true);
});
