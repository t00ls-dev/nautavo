import process from 'node:process';
import { defineConfig } from 'vite';
import current from '../vite.config.ts';
import { trialStorage } from './trial-storage.ts';

// A page's own script beside React's (react/html/), `REACT_SCRIPT`, as one
// classic file, built by scripts/build-react.mjs.
export default defineConfig({
  define: current({ command: 'build', mode: 'production' }).define!,
  plugins: process.env.REACT_TRIAL === 'on' ? [trialStorage()] : [],
  publicDir: false,
  build: {
    outDir: process.env.REACT_ENTRY!,
    emptyOutDir: true,
    rollupOptions: {
      input: `react/html/${process.env.REACT_SCRIPT}.ts`,
      output: {
        format: 'iife',
        entryFileNames: 'assets/react-[name]-[hash].js',
      },
    },
  },
});
