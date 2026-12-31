import { expect, it } from 'vitest';
import { attentionWords } from '../src/attention-words';

const nothingFound = {
  stretches: { steep: [], unpaved: [], night: [], 'no-data': [] },
  grades: true,
  surface: true,
  dark: null,
  mayBeUnpaved: false,
};

it('names the dark as checked only when a departure gave daylight (#449)', () => {
  const words = (daylight: boolean) =>
    attentionWords({ ...nothingFound, daylight }, 'en-US');
  expect(words(false)).toEqual({
    facts: [],
    lines: ['No steep or unpaved stretch on this route.'],
    calm: true,
  });
  expect(words(true)).toEqual({
    facts: [],
    lines: ['No steep, unpaved or dark stretch on this route.'],
    calm: true,
  });
});
