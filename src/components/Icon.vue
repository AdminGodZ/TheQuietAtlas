<script setup lang="ts">
defineProps<{ name: string }>()
</script>
<template>
  <svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><use :href="'#' + name" /></svg>
</template>
