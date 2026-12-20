import { inDevelopment } from '../src/dev-mode';

/** A Worker environment as the preview's entry hands it on
 * (src/worker-preview.ts): behind Access, in the development mode. */
export const onPreview = <E extends object>(env: E): E =>
  inDevelopment({ ...env, BEHIND_ACCESS: 'on' });
