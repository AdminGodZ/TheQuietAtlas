<template>
  <svg
    class="charted"
    viewBox="0 0 430 340"
    aria-hidden="true"
    stroke="currentColor"
    fill="none"
    stroke-width=".8"
  >
    <g opacity=".66" transform="translate(365 54)">
      <circle r="19.8" />
      <circle r="16.4" stroke-dasharray=".44 2.8" stroke-width="2.3" />
      <path d="M0-27 4-4 26 0 4 4 0 26-4 4-26 0-4-4Z" />
      <path
        fill="currentColor"
        stroke="none"
        d="M0-26 4-4 0 0ZM26 0 4 4 0 0ZM0 26-4 4 0 0ZM-26 0-4-4 0 0Z"
      />
      <path d="m-13 14 26-28m-26 0 26 28M-3-32v-7l6 7v-7" />
    </g>
    <g opacity=".3">
      <path d="M28 132 356 10M19 226l362-175M114 324 365 54M304 324 365 54M404 175 365 54" />
      <path
        d="M19 226q28-139 157-191m-129 80Q130 21 221 27m-54 288q144 32 215-101"
        stroke-dasharray="1.2 3"
      />
    </g>
    <g opacity=".5">
      <path d="M22 266C13 301 88 319 79 291S116 267 131 291 218 309 238 281" stroke-dasharray="3 3" />
      <path d="m17 261 10 10m-10 0 10-10" stroke-width="1.7" />
      <path
        v-for="row in 3"
        :key="row"
        :d="'M' + (97 + row * 9) + ' ' + (298 + row * 6) + 'q4 4 8 0t8 0 8 0 8 0 8 0'"
      />
    </g>
  </svg>
</template>
<style scoped>
.charted {
  position: absolute;
  inset: 0.5% 1.6%;
  width: 96.8%;
  height: 99%;
  color: #82542c;
  pointer-events: none;
}
</style>
