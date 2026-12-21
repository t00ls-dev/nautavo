import { createSSRApp } from 'vue';
import NotFoundPage from './NotFoundPage.vue';
import '../style.css';

// The page not found (404.html), prerendered by `prerender` in vite.config.ts.
createSSRApp(NotFoundPage).mount('#app');
