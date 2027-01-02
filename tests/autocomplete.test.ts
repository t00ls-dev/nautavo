import { afterEach, describe, expect, it, vi } from 'vitest';
import { addressAutocomplete, splitPlace } from '../src/autocomplete';
import { photonSearch } from '../src/search';
vi.mock('../src/search', () => ({ photonSearch: vi.fn() }));
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  document.body.replaceChildren();
});
it('debounces, aborts the previous request and rejects a late response after new input', async () => {
  vi.useFakeTimers();
  document.body.innerHTML = '<input id="input"><div id="list"></div>';
  const input = document.querySelector('input')!,
    list = document.getElementById('list')!;
  let finish!: (value: never[]) => void;
  vi.mocked(photonSearch)
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    )
    .mockResolvedValue([]);
  const choose = vi.fn(),
    failed = vi.fn();
  addressAutocomplete(input, list, {
    base: () => 'https://example.org',
    center: () => [1, 2],
    valid: () => true,
    choose,
    failed,
    pending: vi.fn(),
    completed: vi.fn(),
  });
  input.focus();
  input.value = 'Li';
  input.dispatchEvent(new Event('input'));
  await vi.advanceTimersByTimeAsync(400);
  expect(photonSearch).not.toHaveBeenCalled();
  input.value = 'Lis';
  input.dispatchEvent(new Event('input'));
  await vi.advanceTimersByTimeAsync(299);
  expect(photonSearch).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(photonSearch).toHaveBeenCalledTimes(1);
  const signal = vi.mocked(photonSearch).mock.calls[0][3];
  input.value = 'Lisboa';
  input.dispatchEvent(new Event('input'));
  expect(signal.aborted).toBe(true);
  finish([]);
  await vi.advanceTimersByTimeAsync(300);
  expect(list.children).toHaveLength(0);
  expect(failed).not.toHaveBeenCalled();
});

it('keeps incomplete coordinate input local while still suggesting numbered street addresses', async () => {
  vi.useFakeTimers();
  document.body.innerHTML = '<input><div id="list"></div>';
  const input = document.querySelector('input')!;
  vi.mocked(photonSearch).mockResolvedValue([]);
  addressAutocomplete(input, document.getElementById('list')!, {
    base: () => 'https://example.org',
    center: () => [0, 0],
    valid: () => true,
    choose: vi.fn(),
    failed: vi.fn(),
    pending: vi.fn(),
    completed: vi.fn(),
  });
  input.focus();
  for (const value of ['-22.930929', '-22.930929,', '-22.930929, -43.238286']) {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await vi.advanceTimersByTimeAsync(400);
  }
  expect(photonSearch).not.toHaveBeenCalled();
  // The number may come first, also with a comma after it.
  for (const [n, value] of ['123 Main Street', '123, Main Street'].entries()) {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await vi.advanceTimersByTimeAsync(300);
    expect(photonSearch).toHaveBeenCalledTimes(n + 1);
  }
});

describe('the list of a search', () => {
  /** A field whose list goes on after its places, as a point's does. */
  function searched() {
    vi.useFakeTimers();
    document.body.innerHTML = '<input><div id="list"></div>';
    const input = document.querySelector('input')!,
      list = document.getElementById('list')!;
    const failed = vi.fn();
    const menu = addressAutocomplete(input, list, {
      base: () => 'https://example.org',
      center: () => [0, 0],
      valid: () => true,
      choose: vi.fn(),
      failed,
      pending: vi.fn(),
      completed: vi.fn(),
      after: () => [
        { label: 'Choose on map', note: 'Exactly', run: vi.fn() },
        { label: 'Elsewhere', look: 'again', run: vi.fn() },
      ],
    });
    const rows = () => [...list.children].map((row) => row.textContent);
    const type = async (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event('input'));
      await vi.advanceTimersByTimeAsync(300);
    };
    input.focus();
    return { input, list, failed, menu, rows, type };
  }
  const near = {
    display_name: 'Main Street, Town',
    title: 'Main Street',
    detail: 'Center · Town',
    lat: '1',
    lon: '2',
    near: true,
    approximate: true,
  };

  it('heads the places, marks the approximate and goes on after them', async () => {
    const { list, rows, type } = searched();
    vi.mocked(photonSearch).mockResolvedValue([
      near,
      { ...near, title: 'Main Street, 12', approximate: false, near: false },
    ]);
    await type('Main Street 12');
    expect(rows()).toEqual([
      'Results near the map',
      'Main StreetCenter · TownNumber not found',
      'Other regions',
      'Main Street, 12Center · Town',
      'Choose on map Exactly',
      'Elsewhere',
    ]);
    expect(
      list.querySelector('.suggestion-place')!.getAttribute('aria-label'),
    ).toBe('Main Street, Center, Town, Number not found');
  });

  it('goes on with no place found, and with none to be had', async () => {
    const { failed, rows, type } = searched();
    vi.mocked(photonSearch).mockResolvedValueOnce([]);
    await type('Nowhere');
    expect(rows()).toEqual(['Choose on map Exactly', 'Elsewhere']);
    vi.mocked(photonSearch).mockRejectedValueOnce(new Error('down'));
    await type('Nowhere at all');
    expect(failed).toHaveBeenCalledOnce();
    expect(rows()).toEqual(['Choose on map Exactly', 'Elsewhere']);
  });

  it('shows what it found again, asking nothing, for the same text', async () => {
    const { input, list, menu, rows } = searched();
    input.value = 'Main Street';
    // The answer comes with the field left: it waits for it.
    input.blur();
    menu.show([near]);
    await vi.advanceTimersByTimeAsync(400);
    expect(list.children).toHaveLength(0);
    input.focus();
    expect(rows()[0]).toBe('Results near the map');
    expect(photonSearch).not.toHaveBeenCalled();
  });
});

describe('the field menu when the field gets focus again', () => {
  /** A field with one action whose label `label()` gives, and its list. */
  function field(label: () => string) {
    document.body.innerHTML = '<input><div id="list"></div>';
    const input = document.querySelector('input')!,
      list = document.getElementById('list')!;
    addressAutocomplete(input, list, {
      base: () => 'https://example.org',
      center: () => [0, 0],
      valid: () => true,
      choose: vi.fn(),
      failed: vi.fn(),
      pending: vi.fn(),
      completed: vi.fn(),
      actions: () => [
        { label: 'My location', icon: 'locate', run: vi.fn() },
        {
          label: label(),
          note: 'A place',
          icon: 'pin',
          look: 'saved',
          run: vi.fn(),
        },
      ],
    });
    const options = () =>
      [
        ...list.querySelectorAll('[role=option] b, .suggestion-action span'),
      ].map((e) => e.textContent);
    return { input, list, options };
  }

  it('builds the actions again when the field is back before its list closes (#373)', async () => {
    vi.useFakeTimers();
    let name = 'Before';
    const { input, options } = field(() => name);
    input.focus();
    expect(options()).toEqual(['My location', 'Before']);
    // Away and back within the 300 ms a blur leaves the list, after what
    // the actions show has changed (a favorite saved meanwhile).
    input.blur();
    name = 'After';
    await vi.advanceTimersByTimeAsync(100);
    input.focus();
    expect(options()).toEqual(['My location', 'After']);
    // The list stays open: the blur's timer was cancelled.
    await vi.advanceTimersByTimeAsync(400);
    expect(options()).toEqual(['My location', 'After']);
  });

  it('keeps the places already suggested when the field is back', async () => {
    vi.useFakeTimers();
    vi.mocked(photonSearch).mockResolvedValue([
      { display_name: 'Lisboa, Portugal', lat: '38.7', lon: '-9.1' },
    ]);
    const { input, options } = field(() => 'Lisboa home');
    input.focus();
    input.value = 'Lisboa';
    input.dispatchEvent(new Event('input'));
    await vi.advanceTimersByTimeAsync(300);
    expect(options()).toEqual(['Lisboa home', 'Lisboa']);
    input.blur();
    await vi.advanceTimersByTimeAsync(100);
    input.focus();
    expect(options()).toEqual(['Lisboa home', 'Lisboa']);
    expect(photonSearch).toHaveBeenCalledTimes(1);
  });
});

describe('splitPlace', () => {
  it('uses the first part as the title and the rest below it', () => {
    expect(splitPlace('Posto Shell, Avenida Roberto Silveira, Maricá')).toEqual(
      ['Posto Shell', 'Avenida Roberto Silveira, Maricá'],
    );
    expect(splitPlace('Lisboa')).toEqual(['Lisboa', '']);
    expect(splitPlace('Porto, , Portugal')).toEqual(['Porto', 'Portugal']);
  });
});

/** The field's value as a keyboard leaves it, in a composition or not. */
const typed = (input: HTMLInputElement, value: string, isComposing = false) => {
  input.value = value;
  input.dispatchEvent(new InputEvent('input', { isComposing }));
};
const composed = (input: HTMLInputElement) =>
  input.dispatchEvent(new CompositionEvent('compositionend'));
/** A focused field with its menu, and the texts Photon was asked for. */
function menuField() {
  vi.useFakeTimers();
  document.body.innerHTML = '<input><div id="list"></div>';
  const input = document.querySelector('input')!;
  vi.mocked(photonSearch).mockResolvedValue([]);
  addressAutocomplete(input, document.getElementById('list')!, {
    base: () => 'https://example.org',
    center: () => [0, 0],
    valid: () => true,
    choose: vi.fn(),
    failed: vi.fn(),
    pending: vi.fn(),
    completed: vi.fn(),
  });
  input.focus();
  const asked = () => vi.mocked(photonSearch).mock.calls.map(([text]) => text);
  return { input, asked };
}
const rest = () => vi.advanceTimersByTimeAsync(400);

it('asks for two Han characters when their composition ends, whichever event comes last', async () => {
  const { input, asked } = menuField();
  typed(input, '東京', true);
  await rest();
  expect(asked()).toEqual([]);
  // The input event first, then the composition ends (Chrome).
  composed(input);
  await rest();
  expect(asked()).toEqual(['東京']);
  // The composition ends first, then the input event (Firefox).
  typed(input, '大阪', true);
  composed(input);
  typed(input, '大阪');
  await rest();
  expect(asked()).toEqual(['東京', '大阪']);
});

it('asks for two Hangul syllables while composed, and once', async () => {
  const { input, asked } = menuField();
  // Still on its way: one answered would come from the search's cache.
  vi.mocked(photonSearch).mockReturnValue(new Promise(() => {}));
  typed(input, '서울', true);
  await rest();
  expect(asked()).toEqual(['서울']);
  const signal = vi.mocked(photonSearch).mock.calls[0][3];
  typed(input, '서울', true);
  composed(input);
  typed(input, '서울 ');
  await rest();
  expect(asked()).toEqual(['서울']);
  expect(signal.aborted).toBe(false);
});

it('asks again for two characters whose suggestions failed', async () => {
  const { input, asked } = menuField();
  vi.mocked(photonSearch).mockRejectedValueOnce(new Error('offline'));
  typed(input, '서울');
  await rest();
  typed(input, '서울 ');
  await rest();
  expect(asked()).toEqual(['서울', '서울']);
});

// Safari ends the composition before the Enter that confirms it: only the
// key's code says whose it is.
it('leaves the keys of an input method alone', async () => {
  const { input } = menuField();
  typed(input, '東京');
  await rest();
  const press = (init: KeyboardEventInit) => {
    const event = new KeyboardEvent('keydown', {
      key: 'Escape',
      cancelable: true,
      ...init,
    });
    input.dispatchEvent(event);
    return event.defaultPrevented;
  };
  expect(press({ keyCode: 229 })).toBe(false);
  expect(press({ isComposing: true })).toBe(false);
  expect(press({ keyCode: 27 })).toBe(true);
});

it('asks nothing for a composition the field was closed on', async () => {
  const { input, asked } = menuField();
  typed(input, '北京', true);
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  composed(input);
  await rest();
  expect(asked()).toEqual([]);
});

it('asks as before for three characters composed, and clears the list as the field empties', async () => {
  const { input, asked } = menuField();
  typed(input, '上海市', true);
  await rest();
  expect(asked()).toEqual(['上海市']);
  const signal = vi.mocked(photonSearch).mock.calls[0][3];
  typed(input, '');
  await rest();
  expect(signal.aborted).toBe(true);
  expect(asked()).toEqual(['上海市']);
});
