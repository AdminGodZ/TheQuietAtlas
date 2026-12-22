<template>
  <svg viewBox="-120 -68 240 118" fill="none" stroke="currentColor" aria-hidden="true">
    <path d="M-49 5a49 49 0 0 1 98 0M-42 5a42 42 0 0 1 84 0" opacity=".57" />
    <path d="M-53 3A53 53 0 0 1 53 3" stroke-width="4" stroke-dasharray=".82 3.34" />
    <g v-for="side in [1, -1]" :key="side" :transform="'scale(' + side + ' 1)'">
      <!-- Gilt page edges, individual leaves and the leather cover. -->
      <path d="M0 27Q19 7 59 4L47 29Q17 28 0 38Z" fill="url(#gold)" />
      <path d="M0 26Q18 4 47-1L42 3M0 25Q12 5 29 1L25 6" stroke-width="1.6" />
      <path
        d="M4 37Q21 26 46 27L55 9M5 33Q22 22 45 23M3 30Q29 15 48 17"
        stroke="#6a4125"
        stroke-width=".85"
      />
      <path d="M65 8 52 34Q23 31 0 41M68 15 56 39Q27 35 6 42" stroke-width="1.7" />
      <path d="M6 42Q3 49 0 48M60 -20Q78 -3 112 -7M67 -7Q80 1 94 1" />
      <path d="M67-14Q74-16 83-12Q74-10 67-14M75-8Q79-5 85-5Q81-4 75-8" fill="currentColor" />
      <use href="#star" x="108" y="-12" width="11" height="11" stroke="none" />
      <use href="#star" x="53" y="-37" width="11" height="11" stroke="none" />
      <use href="#star" x="31" y="-53" width="7" height="7" stroke="none" />
      <path d="M6-20 23-35 11-17M6-7 16 5 4-3" fill="url(#gold)" />
    </g>
    <path d="M0-66 7-21 41-13 7-8 0 22-7-8-41-13-7-21Z" fill="#0a1931" stroke-width="1.5" />
    <path
      d="M0-65V-13L7-21ZM40-13H0L7-8ZM0 21V-13L-7-8ZM-40-13H0L-7-21Z"
      fill="url(#gold)"
      stroke="none"
    />
    <circle cy="-13" r="5" fill="#153356" />
    <circle cy="-13" r="2" fill="#fff4ce" />
  </svg>
</template>
