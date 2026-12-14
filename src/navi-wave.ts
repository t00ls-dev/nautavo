import waveUrl from './brand/navi-wave.avif?url';

/** The wave's length: 90 frames at 30 per second, ending on the still pose. */
const WAVE_MS = 3000;

/**
 * Navi, the help's mascot, waves once the first time her picture comes into
 * view, then keeps the still pose. The animation is swapped in only after it
 * decodes, and the still image returns when it ends, so it never loops even in
 * a browser that ignores the file's single play. With reduced motion, or a
 * browser that cannot decode it, the still image stays.
 */
export function waveOnce(image: HTMLImageElement): void {
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const still = image.src;
      const wave = new Image();
      wave.src = waveUrl;
      wave.decode().then(
        () => {
          image.src = waveUrl;
          setTimeout(() => (image.src = still), WAVE_MS);
        },
        () => {},
      );
    },
    { threshold: 0.6 },
  );
  observer.observe(image);
}
