<script setup lang="ts">
import AppNav from '../ui/AppNav.vue';
import SiteHeader from './SiteHeader.vue';

/**
 * A page beside the app opened on its own: the header, its text and the
 * planner's main navigation, where Help and What's new have a place.
 */
defineProps<{ page: string }>();
</script>

<template>
  <SiteHeader />
  <main><slot /></main>
  <AppNav :current="page" />
</template>
