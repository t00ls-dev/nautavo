import { defineConfig } from 'astro/config';
import { site } from './config/site.ts';

export default defineConfig({
  integrations: [site()],
  // Pages without their extension (docs/HOSTING.md): /help is help.html.
  trailingSlash: 'never',
  // Nothing inline: the security policy allows no inline script or style.
  build: { format: 'file', assets: 'assets', inlineStylesheets: 'never' },
  compressHTML: true,
  devToolbar: { enabled: false },
  server: { port: 5173 },
});
