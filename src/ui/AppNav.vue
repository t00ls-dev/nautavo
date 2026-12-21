<script setup lang="ts">
import { AREA_LOOKS, MORE } from '../app-nav';
import NavControl from './NavControl.vue';

/**
 * The main navigation, with the place of the page shown marked: on phones
 * Help and What's new are in More, marked too. In English and at the bare
 * addresses; src/help.ts gives it the page's language and route, and shows My
 * account in a build with accounts.
 */
const props = defineProps<{ current?: string }>();
const mark = (area: string) => (area === props.current ? 'page' : undefined);
</script>

<template>
  <nav id="app-nav" class="app-nav" aria-label="Main">
    <NavControl
      v-for="(look, area) in AREA_LOOKS"
      :id="`nav-${area}`"
      :key="area"
      class="icon-control"
      :icon="look.icon"
      :label="look.label"
      :href="`./${area}`"
      :aria-current="mark(area)"
      :hidden="area === 'account'"
    />
    <NavControl
      id="nav-more"
      class="icon-control"
      icon="more"
      label="More"
      aria-expanded="false"
      aria-controls="more-menu"
      :aria-current="MORE.some(mark) ? 'true' : undefined"
    />
  </nav>
  <div id="more-menu" class="more-menu" role="group" aria-label="More" hidden>
    <NavControl
      v-for="area in MORE"
      :id="`more-${area}`"
      :key="area"
      :icon="AREA_LOOKS[area].icon"
      :label="AREA_LOOKS[area].label"
      :href="`./${area}`"
      :aria-current="mark(area)"
    />
  </div>
</template>
