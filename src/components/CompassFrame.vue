<template>
  <div class="frame" aria-hidden="true">
    <svg class="rose" viewBox="-320 -320 640 640" fill="none" stroke="currentColor">
      <circle r="300" stroke-width=".7" />
      <circle r="290" stroke-dasharray=".7 4.36" stroke-width="5" />
      <circle r="270" stroke-dasharray="1 3.24" />
      <path
        v-for="i in 32"
        :key="i"
        :transform="'rotate(' + 11.25 * i + ')'"
        :d="i % 4 === 0 ? 'M0-286V-229l-5-39 5-17 5 17-5 39' : 'M0-295v11'"
      />
      <ellipse rx="360" ry="145" transform="rotate(36)" stroke-width=".6" />
      <ellipse rx="352" ry="148" transform="rotate(-27)" stroke-width=".6" />
    </svg>
    <svg class="bear" viewBox="0 0 600 450" fill="none" stroke="currentColor">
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
    <svg
      v-for="corner in 4"
      :key="corner"
      class="corner"
      :class="'c' + corner"
      viewBox="0 0 134 114"
      fill="none"
      stroke="currentColor"
    >
      <path d="M.7 113V.7H133M7 80V28a22 22 0 0 0 21-21h69" stroke-width=".95" />
      <path d="M.7 30 7 36M30 .7 36 7M9 9l19 19M12 20v-8h8" stroke-width="1" />
      <path d="m34 7 9-3 9 3-9 3zM7 34l3 9-3 9-3-9z" stroke-width=".8" />
      <path d="m25 25 2.5-9 1.5 9 9 2-9 2-1.5 9-2.5-9-9-2Z" fill="currentColor" stroke="none" />
      <circle cx="60" cy="7" r="1" />
      <circle cx="7" cy="60" r="1" />
    </svg>
  </div>
</template>
<style scoped>
.frame {
  position: absolute;
  inset: var(--inset);
  color: #d4ad6e;
  pointer-events: none;
}
.rose,
.bear,
.corner {
  position: absolute;
}
.rose {
  width: min(61vw, 107dvh);
  top: 49%;
  left: calc(var(--midpoint) - var(--inset) / 2);
  transform: translate(-50%, -50%);
  opacity: 0.12;
}
.bear {
  width: 34%;
  top: -5%;
  left: 34%;
  opacity: 0.59;
}
.corner {
  width: clamp(70px, 10vw, 151px);
  opacity: 0.76;
  mask-image: radial-gradient(ellipse 100% 100% at top left, black 38%, transparent);
}
.c1 {
  left: 0;
  top: 0;
}
.c2 {
  right: 0;
  top: 0;
  transform: scaleX(-1);
}
.c3 {
  left: 0;
  bottom: 0;
  transform: scaleY(-1);
}
.c4 {
  right: 0;
  bottom: 0;
  transform: scale(-1);
}
@media (orientation: landscape) {
  .bear {
    mask-image: linear-gradient(to top, transparent 40%, black 62%);
  }
}
@media (orientation: portrait) {
  .rose {
    top: 75%;
    left: 50%;
    width: 122vw;
  }
  .bear {
    top: 9%;
    left: -4%;
    width: 58%;
  }
  .corner {
    width: 55px;
  }
}
</style>
