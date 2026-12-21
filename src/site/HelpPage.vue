<script setup lang="ts">
import HelpContent from '../content/HelpContent.vue';
import AppNav from '../ui/AppNav.vue';
import SiteHeader from './SiteHeader.vue';

/** Help opened on its own (help.html). */
</script>

<template>
  <SiteHeader />
  <main><HelpContent /></main>
  <AppNav current="help" />
</template>
