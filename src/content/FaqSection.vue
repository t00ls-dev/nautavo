<script setup lang="ts">
import type { Question } from './faq';

/** A page's questions, each with its answer. */
defineProps<{ questions: Question[] }>();
</script>

<template>
  <section class="faq" data-faq>
    <template v-for="{ question, answer } in questions" :key="question">
      <h3>{{ question }}</h3>
      <p>{{ answer }}</p>
    </template>
  </section>
</template>
