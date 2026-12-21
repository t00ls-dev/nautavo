<script setup lang="ts">
import { iconMarkup, type IconName } from '../icons';

/** An icon of src/icons.ts, beside the word that names it. */
defineProps<{ name: IconName }>();
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- shapes of src/icons.ts only -->
  <svg v-bind="iconMarkup(name).attributes" v-html="iconMarkup(name).shapes" />
</template>
