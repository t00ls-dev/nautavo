<script setup lang="ts">
import type { IconName } from '../icons';
import AppIcon from './AppIcon.vue';

/**
 * A control of the main navigation: a link to an area, or a button without
 * `href`. Its name is on the control alone and its word is kept from a screen
 * reader, as `nameOnControl` (src/app-nav.ts) explains.
 */
defineProps<{ icon: IconName; label: string; href?: string }>();
</script>

<template>
  <component
    :is="href ? 'a' : 'button'"
    :href="href"
    :type="href ? undefined : 'button'"
    :data-page-link="href ? '' : undefined"
    :aria-label="label"
    ><AppIcon :name="icon" /><span class="button-label" aria-hidden="true">{{
      label
    }}</span></component
  >
</template>
