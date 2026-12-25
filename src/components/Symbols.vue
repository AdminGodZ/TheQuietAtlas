<template>
  <svg class="symbols" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="gold" x2="0" y2="1">
        <stop stop-color="#fff0c4" />
        <stop offset=".52" stop-color="#dfb777" />
        <stop offset="1" stop-color="#b3814e" />
      </linearGradient>
      <linearGradient id="sea" x2="0" y2="1">
        <stop stop-color="#255661" />
        <stop offset="1" stop-color="#0a2e3b" />
      </linearGradient>
      <symbol id="star" viewBox="0 0 20 20">
        <path
          fill="currentColor"
          d="M10 0C11 7 12 9 20 10 12 11 11 13 10 20 9 13 8 11 0 10 8 9 9 7 10 0Z"
        />
      </symbol>
      <symbol id="crest" viewBox="0 0 180 100">
        <g transform="translate(90 53)" fill="none" stroke="currentColor">
          <circle r="31" stroke-width=".9" stroke-dasharray="39 9.69" transform="rotate(9)" />
          <circle
            r="37"
            stroke-width="3"
            stroke-dasharray=".7 4.14"
            transform="rotate(3.75)"
            opacity=".7"
          />
          <circle r="22" stroke-width=".6" />
          <path stroke-width=".8" d="M-60 0H60M0 -51V44M-26 -26 26 26M26 -26 -26 26" />
          <path fill="url(#gold)" stroke="none" d="M-20-20 0-6 20-20 6 0 20 20 0 6 -20 20 -6 0Z" />
          <path fill="#0d2a31" stroke-width="1.25" d="M0-44 7-7 45 0 7 7 0 35 -7 7 -45 0 -7-7Z" />
          <path
            fill="url(#gold)"
            stroke="none"
            d="M0-43 7-7 0 0ZM44 0 7 7 0 0ZM0 34 -7 7 0 0ZM-44 0 -7-7 0 0Z"
          />
          <circle r="5.5" fill="#103039" />
          <circle r="2.6" fill="currentColor" stroke="none" />
          <path d="m-69 0 4-2.5 4 2.5-4 2.5Zm138 0-4-2.5-4 2.5 4 2.5Z" fill="currentColor" />
        </g>
        <use href="#star" width="8" height="8" x="6" y="49" />
        <use href="#star" width="8" height="8" x="166" y="49" />
      </symbol>
      <symbol id="frame" viewBox="0 0 300 66">
        <path
          d="M17 4H283Q283 14 293 14V52Q283 52 283 62H17Q17 52 7 52V14Q17 14 17 4Z"
          fill="url(#sea)"
          stroke="url(#gold)"
          stroke-width="1.3"
        />
        <path
          d="M21 8H279Q280 16 289 18V48Q280 50 279 58H21Q20 50 11 48V18Q20 16 21 8Z"
          fill="none"
          stroke="currentColor"
          stroke-width=".6"
          opacity=".72"
        />
        <path
          fill="currentColor"
          d="m7 24 4 9-4 9-5-9Zm286 0 5 9-5 9-4-9ZM140 4l10-3 10 3-10 3zm0 58 10-3 10 3-10 3z"
        />
        <use href="#star" x="21" y="28" width="10" height="10" />
        <use href="#star" x="269" y="28" width="10" height="10" />
      </symbol>
      <symbol id="badge" viewBox="0 0 24 24">
        <path
          d="M9 2h6l1.1 2 2.5.8.1 2.7 1.5 2.5-1.5 2.5-.1 2.7-2.5.8-1.1 2H9l-1.1-2-2.5-.8-.1-2.7L3.8 10l1.5-2.5.1-2.7L8 4Z"
        />
        <path
          d="m8 16-1.1 6 5.1-2.4 5.1 2.4L16 16M12 5.7l1.2 3 3.2 1.3-3.2 1.2-1.2 3.1-1.3-3.1-3-1.2 3-1.3Z"
        />
      </symbol>
      <symbol id="muted" viewBox="0 0 24 24">
        <path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5" />
      </symbol>
      <symbol id="audible" viewBox="0 0 24 24">
        <path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14" />
      </symbol>
      <symbol id="expand" viewBox="0 0 24 24">
        <path d="M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5" />
      </symbol>
      <symbol id="shrink" viewBox="0 0 24 24">
        <path d="M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5" />
      </symbol>
      <symbol id="close" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></symbol>
      <symbol id="back" viewBox="0 0 24 24"><path d="M21 12H3m8 8-8-8 8-8" /></symbol>
      <symbol id="info" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9.5" />
        <path d="M12 11v6M12 7.2v.1" />
      </symbol>
      <symbol id="restart" viewBox="0 0 24 24"><path d="M4 4v6h6m-6 0a8.5 8.5 0 1 1 1.5 7" /></symbol>
      <symbol id="crosshair" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="7" />
        <path d="M12 2v5m0 10v5M2 12h5m10 0h5" />
      </symbol>
      <symbol id="book" viewBox="0 0 24 24">
        <path
          d="M2 5.5Q7 3 12 6q5-3 10-.5v13q-5-2.5-10 .5-5-3-10-.5zM12 6v13M5 8q2-.5 4 .5m6 0q2-1 4-.5M5 11q2-.5 4 .5m6 0q2-1 4-.5"
        />
      </symbol>
      <symbol id="edit" viewBox="0 0 24 24">
        <path d="M3 20 16 8M7 16q-2-6 4-10t10-3q0 5-4 10l-5 1 2 2q-2 2-7 0ZM4 21h10" />
      </symbol>
      <symbol id="right" viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7" /></symbol>
      <symbol id="check" viewBox="0 0 24 24"><path d="m4 12 5 5L20 6" /></symbol>
      <symbol id="dial" viewBox="0 0 24 24">
        <path
          d="m9 4 1-2h4l1 2 2 1 2 .1 2 3.5-1 2v2.8l1 2-2 3.5-2 .1-2 1-1 2h-4l-1-2-2-1-2-.1-2-3.5 1-2v-2.8l-1-2 2-3.5L7 5Z"
        />
        <circle cx="12" cy="12" r="3.6" />
      </symbol>
      <symbol id="mouse" viewBox="0 0 24 24">
        <rect x="5.5" y="2" width="13" height="20" rx="6.5" />
        <path d="M12 6v4" />
      </symbol>
      <symbol id="diamond" viewBox="0 0 24 24">
        <path d="m12 2 9 10-9 10-9-10z" />
        <path d="m12 8 3 4-3 4-3-4z" fill="currentColor" stroke="none" />
      </symbol>
    </defs>
  </svg>
</template>
