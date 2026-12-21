<script setup lang="ts">
import { computed } from 'vue'
import { mask } from './regalia'
const props = defineProps<{ rank: number; large?: boolean }>()
const art = computed(() => mask(props.rank))
</script>
<template>
  <img
    class="rank-mask"
    :src="large ? art.full : art.small"
    alt=""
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
