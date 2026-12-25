<script setup lang="ts">
import { mask } from './regalia'
defineProps<{ rank: number }>()
</script>
<template>
  <img
    class="rank-mask"
    :src="mask(rank)"
    alt=""
    decoding="sync"
    :draggable="false"
    width="96"
    height="96"
  />
</template>
<style scoped>
.rank-mask {
  display: block;
  flex: none;
  width: 2em;
  height: auto;
  aspect-ratio: 1;
  object-fit: contain;
  user-select: none;
}
</style>
