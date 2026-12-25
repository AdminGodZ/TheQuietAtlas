<template>
  <svg class="bear" aria-hidden="true" viewBox="0 0 600 450" fill="none" stroke="currentColor">
    <path
      d="M35 274 97 265 124 137 255 84 351 122 464 80 573 92M97 265 190 236 124 137M255 84 236 16"
      stroke-width="1"
      opacity=".36"
    />
    <g
      v-for="([x, y], index) of [
        [35, 274],
        [97, 265],
        [124, 137],
        [255, 84],
        [351, 122],
        [464, 80],
        [573, 92],
        [190, 236],
        [236, 16],
      ]"
      :key="index"
      :transform="'translate(' + x + ' ' + y + ')'"
    >
      <circle v-if="index % 2 === 0" r="7" stroke-width="1" opacity=".42" />
      <use x="-6" y="-6" href="#star" width="12" height="12" stroke="none" />
    </g>
  </svg>
</template>
<style scoped>
.bear {
  position: absolute;
  top: -2.3%;
  left: 34.5%;
  width: 33%;
  color: #d4ad6e;
  opacity: 0.4;
  pointer-events: none;
}
@media (orientation: landscape) {
  .bear {
    mask-image: linear-gradient(to top, transparent 40%, black 62%);
  }
}
@media (orientation: portrait) {
  .bear {
    top: 9%;
    left: 0;
    width: 58%;
  }
}
</style>
