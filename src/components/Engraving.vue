<script setup lang="ts">
// Copperplate hatching on the endpaper. All measurements are in the illustration's coordinates.
const ridge =
  'M-12 133 Q18 115 30 122L77 86l13 11 22-30 29 34 16-9 23 25 20-7 17 16 32-23 19 7 43-34 14 14 22-14 13 20 26-23 19 30 28 5 32 27'
const pines = Array.from({ length: 34 }, (_, i) => {
  const x = i < 17 ? i * 7.7 : 325 + (i - 17) * 7.5
  const h = (1.1 + Math.sin(i * 13.7) * 0.6) * Math.min(1, Math.abs(x - 224) / 155)
  return 'translate(' + x + ' ' + (155 - 17 * Math.sin(i * 3.6) ** 2) + ') scale(' + h + ')'
})
</script>
<template>
  <svg
    class="engraving"
    viewBox="0 0 450 212"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    stroke-width="1.15"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <defs>
      <pattern
        id="shade"
        width="4"
        height="5"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(30)"
      >
        <path d="M0 0V6" stroke-width="1.6" />
      </pattern>
      <path
        id="pine"
        d="M0-41V0M0-37l4 7-4-3-5 5 5-10m0 9 7 9-7-4-7 4 7-10m0 9 8 10-8-6-9 7 9-12m0 8L10-3 0-8-10-2Z"
      />
      <path id="sail" d="M1 1h63l-8 8H9ZM35-60V1M29-51 2-4h27ZM39-43l25 36H39Z" />
    </defs>
    <g opacity=".55">
      <path :d="ridge" />
      <path :d="ridge" transform="translate(7 5)" />
      <path
        v-for="i in 15"
        :key="i"
        :d="'M' + (107 - i * 2.5) + ' ' + (79 + i * 3) + 'l' + (-8 - i * 0.7) + ' ' + (22 + (i % 3))"
      />
      <path
        v-for="i in 13"
        :key="i"
        :d="'M' + (309 - i * 2) + ' ' + (81 + i * 2) + 'l-12 ' + (31 - (i % 5))"
      />
    </g>
    <path
      d="M0 150q48-13 88-4l23 4 65 2M259 150q50 7 77-5t114 4M5 159h100m-70 4h95m204 0h83m-59 6h56M78 174h14m185 9h62m-105 12h47m-99-6h33"
    />
    <use
      v-for="(t, i) in pines"
      :key="i"
      href="#pine"
      :transform="t"
      fill="url(#shade)"
      stroke-width=".7"
    />
    <g transform="translate(119 160) scale(.42)"><use href="#sail" fill="url(#shade)" /></g>
    <path
      d="M120 179h42m-27-4h26M317 96q8-5 15 1 6-8 13-7m-29-23q8-5 15 1 6-8 13-7M72 58q6-2 11 2 3-6 11-5"
    />
    <g transform="translate(225 92)">
      <path
        d="M-82 72q12-17 22-14 12-17 21-10l16-2M32 46l9 4 19 6 4 8 19 8M-85 72H85M-63 78h30m-19 4h67m61-5H28"
      />
      <g v-for="s in [-1, 1]" :key="s" :transform="'scale(' + s + ' 1)'">
        <path fill="url(#shade)" d="M13 46h20v8l-17 5L4 47Z" />
        <path
          d="M0-10Q26-9 38 12H0M0-10Q16-7 25 12M0-10Q6-6 9 12M0 16H40L38 12M34 16V46H0M13-11v3M13 16v30M10 46l11 26M11 42h24"
        />
        <path d="M19 38V25q4-6 8 0v13ZM22.9 24v13M18 31h9" />
      </g>
      <path d="M-5 46V27q5-8 10 0v19M-11-11h22M0-70v60M-28-39h56M-40 16H40" />
      <circle cy="-39" r="23" />
      <ellipse cy="-39" rx="23" ry="7" transform="rotate(-22 0 -39)" />
      <ellipse cy="-39" rx="23" ry="10" transform="rotate(60 0 -39)" />
      <circle cy="-39" r="5" fill="currentColor" />
      <path
        v-for="i in 6"
        :key="i"
        :d="'M' + (-10 - 1.6 * i) + ' ' + (45 + 4 * i) + 'h' + (20 + 3.2 * i)"
      />
      <path d="M-78 66l9-1 10-7 10 7 4-5 17 3m61 2 10-9 8 7 6-1 8 7" />
      <path v-for="i in 9" :key="i" :d="'M' + (-34 + i * 2) + ' ' + (12 - i * 1.65) + 'l9 -2'" />
    </g>
  </svg>
</template>
