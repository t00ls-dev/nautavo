<script setup lang="ts">
/**
 * The head of every page beside the app: the brand, which leads to the
 * planner at `home`, and what the page puts beside it.
 */
withDefaults(defineProps<{ home?: string }>(), { home: './plan' });
</script>

<template>
  <div class="top-edge" aria-hidden="true"></div>
  <header>
    <a aria-label="Nautavo" class="brand" :href="home"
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
    ><slot />
  </header>
</template>
