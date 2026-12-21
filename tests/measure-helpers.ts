import type { Page } from '@playwright/test';

// Shared by the measurements of `scripts/measure-pages.mjs` (*.measure.ts).

/** Chrome's CPU slowdown for the timings, as a mid-range phone. */
export const CPU = 4;
/** The phone the pages are opened on. */
export const PHONE = { width: 390, height: 844 };

/** Fast 3G, as Chrome's preset: 562.5 ms, 1.6 Mbit/s down, 750 kbit/s up. */
export const FAST_3G = { latency: 562.5, download: 180_000, upload: 84_375 };

/** The runs of each timing: MEASURE_RUNS, or `usual`. */
export const runs = (usual: number) =>
  Math.max(1, Number(process.env.MEASURE_RUNS) || usual);

export const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : NaN;
};

/** Slows the page's CPU down and, with `network`, its connection. */
export async function slowDown(
  page: Page,
  network?: typeof FAST_3G,
): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  if (network)
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: network.latency,
      downloadThroughput: network.download,
      uploadThroughput: network.upload,
    });
}

/** When the page first painted content, which may be after its load event. */
export const firstPaint = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        new PerformanceObserver((list, observer) => {
          const entry = list
            .getEntries()
            .find(({ name }) => name === 'first-contentful-paint');
          if (!entry) return;
          observer.disconnect();
          resolve(entry.startTime);
        }).observe({ type: 'paint', buffered: true });
        setTimeout(() => resolve(NaN), 5000);
      }),
  );
