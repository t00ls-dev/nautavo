// Raster exports of the repository's SVG brand assets; no remote image service.
import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
const browser = await chromium.launch({
  headless: true,
  args: ['--no-sandbox'],
});
try {
  const page = await browser.newPage();
  const render = async (source, width, height, target) => {
    const svg = await fs.readFile(source, 'utf8');
    const png = await page.evaluate(
      async ({ svg, width, height }) => {
        const img = new Image();
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        return canvas.toDataURL('image/png').split(',')[1];
      },
      { svg, width, height },
    );
    await fs.writeFile(target, Buffer.from(png, 'base64'));
  };
  // A mark's PNG icons, `icon` naming its files. The simplified mark
  // (icon.svg) stays legible at 32 px and below; larger icons use the
  // detailed one with the east, south and west ticks.
  const icons = async (icon, maskableName) => {
    const brand = (file) => `src/brand/${file}`;
    await render(brand(`${icon}.svg`), 32, 32, brand(`${icon}-32.png`));
    for (const size of [180, 192, 512])
      await render(
        brand(`${icon}-detail.svg`),
        size,
        size,
        brand(`${icon}-${size}.png`),
      );
    // Maskable: square corners, the mark scaled into the 80% safe circle.
    const maskable = (await fs.readFile(brand(`${icon}-detail.svg`), 'utf8'))
      .replace('rx="112"', 'rx="0"')
      .replace(
        'translate(71.68 71.68) scale(5.76)',
        'translate(76.8 76.8) scale(5.6)',
      );
    await fs.writeFile(brand(`${maskableName}.svg`), maskable);
    await render(
      brand(`${maskableName}.svg`),
      512,
      512,
      brand(`${maskableName}-512.png`),
    );
  };
  await icons('icon', 'maskable');
  // The development mode's icon (src/dev-mode.ts): the same drawings in the
  // Midnight colors (docs/BRAND.md), so only the colors ever differ.
  for (const part of ['', '-detail']) {
    const official = await fs.readFile(`src/brand/icon${part}.svg`, 'utf8');
    await fs.writeFile(
      `src/brand/icon-dev-midnight${part}.svg`,
      official
        .replaceAll('#0f7a6b', '#172147')
        .replaceAll('#e8603c', '#ff916b')
        // The ring and the side ticks, drawn translucent.
        .replaceAll('"#fff" stroke-opacity', '"#76d9ef" stroke-opacity')
        .replaceAll('#fff', '#c4f6ff'),
    );
  }
  await icons('icon-dev-midnight', 'maskable-dev-midnight');
  await render(
    'src/brand/social-card.svg',
    1200,
    630,
    'src/brand/social-card.png',
  );
  // The logo: the header's mark and wordmark side by side, at three times
  // their 32 px display height, since email clients do not show SVG. The
  // sign-in email (src/account-email.ts) and the README on a light theme take
  // the official colors; the README on a dark one has the name in white, as
  // the social card writes it (docs/BRAND.md).
  const lockup = async (target, nameColor) => {
    const png = await page.evaluate(
      async (sources) => {
        const images = await Promise.all(
          sources.map(async (svg) => {
            const img = new Image();
            img.src =
              'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
            await img.decode();
            return img;
          }),
        );
        const [mark, name] = images;
        // The header: a 28 px mark, 8 px apart from a 20 px tall wordmark.
        const scale = 3 * (32 / 28);
        const nameWidth = (20 * 389.4) / 71.5;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round((28 + 8 + nameWidth) * scale);
        canvas.height = Math.round(28 * scale);
        const context = canvas.getContext('2d');
        context.drawImage(mark, 0, 0, 28 * scale, 28 * scale);
        context.drawImage(
          name,
          36 * scale,
          4 * scale,
          nameWidth * scale,
          20 * scale,
        );
        return canvas.toDataURL('image/png').split(',')[1];
      },
      await Promise.all(
        ['src/brand/icon.svg', 'src/brand/wordmark.svg'].map(async (file) => {
          const svg = await fs.readFile(file, 'utf8');
          return file.endsWith('wordmark.svg')
            ? svg.replaceAll('#102a43', nameColor)
            : svg;
        }),
      ),
    );
    await fs.writeFile(target, Buffer.from(png, 'base64'));
  };
  await lockup('public/email/logo.png', '#102a43');
  await lockup('src/brand/logo-dark.png', '#ffffff');
  console.log('Exported PNG icons and social sharing image.');
} finally {
  await browser.close();
}
