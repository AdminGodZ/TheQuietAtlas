import {
  each,
  repeat,
  duo,
  move,
  turn,
  path,
  line,
  oval,
  dot,
  star,
  ink,
  gold,
  brass,
  light,
  silver,
  white,
  shade,
  tide,
  petals,
  sea,
  dawn,
  poly,
  facet,
  jewel,
  sparkles,
  eye,
  cos,
  sin,
  tau,
  f,
} from './engraving.mjs'

function airship() {
  return (
    dot(39, -39, 23, '#ffda74') +
    path('M-86 37L-51-1-34 21-6-13 34 26 47 6 82 33V81H-86Z', '#385576') +
    path('M-83 37Q-40 9-20 54Q-5 42 15 52Q26 28 38 31Q45 11 84 22V93H-88Z', silver) +
    move(
      -3,
      -9,
      path('M-57-9L-79-36H-53L-34-15M-62 8L-75 31H-45L-35 16Z', '#dd4926', ink, 2.6) +
        path('M-68 0 Q-50-52 23-43Q71-37 74 0Q71 38 25 43Q-53 49-68 0Z', '#a02c21', ink, 3.32) +
        path('M-67 0Q-32-36 30-33Q61-31 71-7Q30-41-67 0 M-64 5Q-35 46 31 40Q62 35 73 9Q51 39-64 5', light) +
        path('M-68-1Q-23-18 74-4L72 6Q-24 22-68-1Z', '#ffdf9f') +
        line(
          'M-67 0H72 M-54-17Q-67 1-47 17M-32-32Q-48-2-28 34M29-40Q57 0 30 41M54-32Q73 0 52 34',
          gold,
          2.31,
        ) +
        line('M-28 31L-14 55M36 33L24 55', ink, 3) +
        path('M-24 46H28L25 64H-13Z', brass, ink, 2.81) +
        each(4, (i) => dot(-10 + i * 9, 53, 2.6, light)) +
        dot(2, 1, 22, ink, gold, 4.423) +
        dot(2, 1, 16.9, 'none', '#ac673f', 1.4) +
        move(2, 1, path(poly(16, 16, 0, 0.3), gold) + dot(0, 0, 3, white), 14),
      -8,
    ) +
    sparkles([
      [14, -62, 7],
      [-57, 42, 8],
      [48, 36, 4],
    ])
  )
}
function rain() {
  return (
    repeat(6, (a, i) =>
      turn(
        (360 * a) / tau,
        path(
          'M0 6 C-24-4-45-54-12-72 Q18-95 34-56 Q42-27 0 6Z',
          i % 2 ? '#ef3860' : '#ff9056',
          '#70213c',
          2.083,
        ) +
          path('M0 6Q-11-57-12-73Q-26-38 0 6Z', light) +
          line('M-18-56Q-20-31-4-14', '#ffd599', 1.7),
      ),
    ) +
    path('M-71 34Q0 13 69 39Q63 68-9 70Q-55 60-71 34Z', '#43934e', ink, 2.74) +
    line('M-58 43L57 54M11 47L29 36', '#bfec5b', 2.2) +
    move(
      1,
      0,
      oval(0, 24, 36, 26, '#80b02f', ink, 2.741) +
        oval(0, 26, 26, 23, '#ffeb92', ink, 1.517) +
        duo(
          () =>
            path('M-22 3Q-66 6-41 36L-21 21Z', '#aacf40', ink, 2.38) +
            line('M-39 18Q-39 35-26 43L-38 47M-26 43L-23 52 M-26 43L-15 44', '#f97818', 5.1) +
            each(3, (i) => dot(-38 + 12 * i, i === 1 ? 51 : 46, 4.33, '#fc9239', shade, 0.9)),
        ) +
        path('M-42-16Q-20-36 0-24Q28-40 43-14 Q56 7 37 19Q-2 31-35 20Q-60 6-42-16Z', '#8cdb34', ink, 3.2) +
        path('M-48 4 Q0 20 47 1Q32 32-6 24Q-42 22-48 4Z', '#fff4c8') +
        line('M-45 5Q-5 23 45 4', shade, 2.777) +
        duo(
          () =>
            dot(26, -22, 21, '#afe443', shade, 2.72) +
            oval(27, -20, 16.6, 19, '#ec3519', ink, 2.196) +
            oval(27, -20, 5, 15, ink) +
            dot(21, -26, 4.1, white) +
            dot(32, -12, 2.1, '#ffb83d') +
            dot(5, 2, 1.7, shade),
        ),
      6,
    ) +
    sparkles([
      [0, -53, 7],
      [-52, 24, 5],
      [48, -43, 6],
    ])
  )
}
function sphinx() {
  return (
    dot(0, -29, 52, '#e55722', gold, 2) +
    repeat(16, (a) => turn((a * 360) / tau, path('M-2-44L0-80 3-44Z', light))) +
    move(
      0,
      3,
      path('M-34 13H34L61 69H-61Z', gold, ink, 3) +
        duo(
          () =>
            path('M-44 15L-67-6-47-46-13-59-3-33-22 63-55 58Z', '#143b68', gold, 3) +
            each(9, (i) =>
              line(
                'M' +
                  (-49 - Math.max(0, 3 - Math.abs(3 - i)) * 4) +
                  ' ' +
                  (i * 11 - 37) +
                  'L-19 ' +
                  (i * 11 - 42),
                '#ecae4c',
                4,
              ),
            ),
        ) +
        path('M-41-18L-44-65-17-44Q0-49 18-44L45-65 42-17 31 15 10 38H-11L-32 15Z', '#dd8631', ink, 3) +
        path('M0-43Q25-44 42-61L31-21 18 8 1 22Z', '#ffc650') +
        duo(
          () =>
            path('M-27-38L-37-51-33-36Z', '#953329') +
            path('M-7 6Q-26 5-37-17L-43-25Q-23-15-6-4Z', ink) +
            path('M-31-13Q-12-9-10 3Q-23 0-31-13', '#37ffd2') +
            oval(-20, -6, 2.671, 6, ink) +
            line('M-30-22L-9-14', ink, 3) +
            line('M-24 10L-50 16M-20 14L-41 24', light, 1.919),
        ) +
        oval(0, 21, 22, 12, '#ffdc92', shade, 1.47) +
        path('M-9 9Q0 7 9 10L0 19Z', ink) +
        line('M-11 21Q-6 25 0 19Q6 25 11 21', shade, 2.2) +
        path('M-42-37Q0-31 42-37L37-27Q0-20-37-27Z', '#16346d', gold, 3) +
        dot(0, -36, 11, brass, shade, 1.476) +
        dot(0, -36, 8, '#19cdb2', gold, 2.01) +
        each(3, (i) => line('M-25 ' + (37 + i * 6) + 'q24 13 50 0', i % 2 ? light : '#113970', 3.37)) +
        dot(0, 53, 9.1, '#df2f20', gold, 2.8),
    ) +
    sparkles([
      [2, -38, 6],
      [54, 15, 7],
      [-36, -52, 6],
    ])
  )
}
function fjord() {
  return (
    path('M-86-54Q-27-21 8-54T81-59Q34-58 12-32Q-29-8-82-27Z', '#5cffe2') +
    path('M-84 14L-49-20 -25 4 22-31 47-2 77-17 89 64H-85Z', silver) +
    duo(() =>
      each(3, (i) =>
        line(
          'M' + (-70 + i * 9) + ' 39 Q' + (-82 + i * 7) + ' -40 ' + (-16 + i * 3) + ' -59',
          light,
          3.234,
        ),
      ),
    ) +
    path('M-87 20Q-28 35 88 20V90H-90Z', sea) +
    tide() +
    move(
      -4,
      -4,
      line('M-2-58V32 M-43-33H21 M-39-3H24M37-19V36 M24-11H56', ink, 5.67) +
        path(
          'M-41-33H19Q27-19 18-8H-44Q-35-25-41-33 M-40-2H22Q25 9 18 21H-45Q-36 4-40-2 M21-12H57Q60 3 50 14H28Q32-2 21-12',
          light,
          shade,
          2.88,
        ) +
        path('M-26-32H-13L-16-9H-29Z M-8-1H6L4 20H-10Z M36-11H46V14H38Z', '#dc3e28') +
        path('M-3-56Q24-65 42-48L22-50 27-42-3-45Z', '#f13728', shade, 2.71) +
        path('M-55 18Q3 30 70 12L44 43Q17 59-42 45Z', '#164976', ink, 3.15) +
        line('M-53 25Q18 40 61 21', gold, 3.167) +
        each(6, (i) => dot(i * 14 - 35, 36 + 2 * sin(i), 2.737, light, ink, 1.2)),
      4,
    ) +
    line('M-70 44Q-53 62-28 54T20 55T65 46', '#bff7ff', 4.141) +
    sparkles([
      [-31, -50, 6],
      [48, -36, 7],
      [25, 60, 6],
    ])
  )
}
function meridian() {
  return (
    dot(0, -7, 62, '#271845', gold, 4) +
    dot(0, -7, 55, 'none', silver, 1.821) +
    move(
      0,
      -7,
      repeat(12, (a, i) => turn((a * 360) / tau, dot(0, -60, 4.6, '#294b8a', light, 2))) +
        sparkles([
          [-34, -22, 5],
          [28, -22, 7],
          [16, 38, 4],
          [-8, -41, 3],
        ]) +
        oval(0, 0, 51, 18, 'none', gold, 2.131, 'transform="rotate(49)"') +
        oval(0, 0, 49, 18, 'none', silver, 1.9, 'transform="rotate(-34)"') +
        repeat(12, (a) => turn((a * 360) / tau, path('M-3-25L0-37 3-25Z', '#ffce60'))) +
        dot(0, 0, 27, 'url(#pearl)', light, 2) +
        path('M3-26A27 27 0 0 1 3 26Q-28-1 3-26', '#0a143a') +
        path('M11-18A20 20 0 0 1 11 20Q38 1 11-18Z', '#acfaff') +
        oval(0, 0, 61, 22, 'none', gold, 2.46, 'transform="rotate(7)"') +
        dot(46, 22, 8, '#ff8838', gold, 2.3) +
        dot(-46, -19, 6, '#72dafa', white, 1.7) +
        dot(25, 36, 5, '#b78aff', gold, 1.9),
      -8,
    ) +
    path(
      'M-57 62V35L-50 21-42 39-32 33-26 21-17 37-8 34 0 15 8 34 17 37 26 21 32 33 42 39 50 21 57 35V77H-47Z',
      '#372660',
      gold,
      1.71,
    ) +
    each(5, (i) => path('M' + (21 * i - 44) + ' 47v11h5v-11l-2-4Z', light)) +
    sparkles([
      [60, -23, 7],
      [-37, -39, 7],
      [3, 38, 6],
    ])
  )
}
export const horizon = {
  'cloudbreak-quay': airship,
  'rain-bell': rain,
  'saffron-sphinx': sphinx,
  'ivory-fjord': fjord,
  'last-meridian': meridian,
}
