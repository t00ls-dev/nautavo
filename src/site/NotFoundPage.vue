<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import {
  isLanguage,
  pageQuery,
  preferredLanguage,
  rememberLanguage,
  type Language,
} from '../i18n';

/**
 * The page the Worker serves with status 404 for page addresses no file
 * matches (404.html). Prerendered in English, it reads whole without script
 * and Plan a route opens the planner; once hydrated it shows the language the
 * address or the device asks for, and the language menu switches it without
 * leaving the address that was not found. Plan a route and the logo then
 * open the planner in that language, with the route the hash may hold.
 */
const TITLES = {
  en: 'Nautavo: Page not found',
  pt: 'Nautavo: Página não encontrada',
} as const;

// The rendered state, English with no hash, until the page is hydrated.
const language = ref<Language>('en');
const hash = ref('');
const planner = (lang: Language) => `/plan${pageQuery(lang)}${hash.value}`;
const shownPlanner = computed(() => planner(language.value));

/** The language chosen in the menu is kept for the other pages too. */
function remember(event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  if (isLanguage(value)) rememberLanguage(value);
}

onMounted(() => {
  const linked = new URLSearchParams(location.search).get('lang');
  hash.value = location.hash;
  language.value = isLanguage(linked) ? linked : preferredLanguage();
  watch(
    language,
    (lang) => {
      document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
      document.title = TITLES[lang];
      history.replaceState(
        null,
        '',
        location.pathname + pageQuery(lang) + location.hash,
      );
    },
    { immediate: true },
  );
});
</script>

<template>
  <div class="top-edge" aria-hidden="true"></div>
  <header>
    <a aria-label="Nautavo" class="brand" :href="shownPlanner"
      ><img
        class="brand-icon"
        src="/src/brand/icon.svg"
        width="28"
        height="28"
        alt=""
        aria-hidden="true" /><img
        class="brand-name"
        src="/src/brand/wordmark.svg"
        width="109"
        height="20"
        alt=""
        aria-hidden="true" /></a
    ><label class="language-control"
      ><span class="sr-only">Language / Idioma</span
      ><select
        id="language"
        v-model="language"
        aria-label="Language / Idioma"
        @change="remember"
      >
        <option value="en">EN</option>
        <option value="pt">PT</option>
      </select></label
    >
  </header>
  <main class="not-found">
    <!-- Navi, still, holds a folded map drawn apart from her picture,
         between the ends of a route; all of it is decoration. -->
    <div class="not-found-art" aria-hidden="true">
      <svg
        class="not-found-lines"
        viewBox="0 0 400 300"
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
      >
        <path
          class="not-found-contours"
          d="M-10 40c40-10 70 30 60 90s30 120 90 180M-10 70c30-6 50 30 44 80s24 110 76 160M-10 100c22 0 34 30 30 70s20 90 60 140M410 30c-40 10-60 50-40 90s10 70-20 100M410 60c-30 10-44 40-30 74s6 60-16 86M410 90c-22 8-32 32-22 58s4 46-12 66"
        />
        <path
          class="not-found-route"
          d="M76 214c24-22 46-14 66 4M262 196c26-16 46-50 60-100"
        />
        <circle class="not-found-start" cx="76" cy="214" r="7" />
        <circle class="not-found-end" cx="322" cy="96" r="7" />
      </svg>
      <span class="not-found-code">404</span>
      <span class="not-found-navi">
        <img src="/src/brand/navi.webp" width="288" height="362" alt="" /><svg
          class="not-found-map"
          viewBox="0 0 120 64"
          focusable="false"
        >
          <path class="not-found-sheet" d="M4 10 40 4v54L4 62Z" />
          <path class="not-found-fold" d="M40 4l40 6v54l-40-6Z" />
          <path class="not-found-sheet" d="M80 10l36-6v54l-36 6Z" />
          <path class="not-found-path" d="M16 46c14-14 26 4 42 0s26-22 46-20" />
          <circle class="not-found-path-start" cx="16" cy="46" r="3.5" />
          <circle class="not-found-path-end" cx="104" cy="26" r="3.5" />
        </svg>
      </span>
    </div>
    <div id="not-found-en" lang="en" :hidden="language !== 'en'">
      <h1>Page not found</h1>
      <p>This address does not exist or was mistyped.</p>
      <a class="not-found-back" :href="planner('en')">Plan a route</a>
    </div>
    <div id="not-found-pt" lang="pt-BR" :hidden="language !== 'pt'">
      <h1>Página não encontrada</h1>
      <p>Esse endereço não existe ou foi digitado incorretamente.</p>
      <a class="not-found-back" :href="planner('pt')">Planejar uma rota</a>
    </div>
  </main>
</template>
