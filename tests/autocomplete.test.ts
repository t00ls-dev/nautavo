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
  input.value = '123 Main Street';
  input.dispatchEvent(new Event('input'));
  await vi.advanceTimersByTimeAsync(300);
  expect(photonSearch).toHaveBeenCalledTimes(1);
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
        { label: label(), note: 'A place', icon: 'pin', run: vi.fn() },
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
