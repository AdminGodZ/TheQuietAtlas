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

function lantern(x, y, s) {
  return move(
    x,
    y,
    line('M0-41v12', gold, 2.1) +
      oval(0, 0, 21, 24, '#ffd63b', gold, 2) +
      path('M-16-13Q-21-3-14 11L-11 17H11L14 11Q21-3 16-13Z', '#ff8121') +
      oval(-3, -3, 13, 18, '#ffc62e') +
      oval(-2, -4, 7, 13, light) +
      duo(() => line('M7-18Q17 2 7 19', shade, 1.9)) +
      path('M-21-16Q-6-23 0-30Q6-23 21-16L18-12H-18Z', gold, ink, 2) +
      path('M-15 17H15L11 24H-11Z', brass, ink, 1.3) +
      star(0, 27, 5),
    0,
    s,
  )
}
function maple(x, y, s, c) {
  return move(
    x,
    y,
    path(
      'M1 13L-1 7 -9 9 -7 5 -14 1 -10-1 -11-7 -4-3 -4-10 -1-9 2-16 5-6 8-8 7-2 14-4 12 2 15 4 8 6 11 10 3 8Z',
      c,
      '#42191b',
      1.6,
    ) + line('M3-8L1 12M1 5L-6-1M2 3L8-1', gold, 1),
    27,
    s,
  )
}
function still() {
  return (
    dot(-17, -27, 43, '#ffe48b') +
    dot(-9, -29, 38, '#fab83c') +
    path('M-90 4Q-39-12-4 8T87 1V90H-90', sea) +
    tide('#84d6c0') +
    line('M-85-38Q-23-61 70-51', ink, 4) +
    each(3, (i) => lantern(-44 + i * 59, -35 - i * 3, 0.477)) +
    move(
      -6,
      12,
      path('M-35 0Q-78 11-49 51Q-18 75 31 49Q82 35 69-31Q52-15 27-8Q8-28-35 0Z', '#e05a1a', ink, 3.2) +
        path('M22 35Q55 19 46-6Q64-17 69-32Q80-5 60 21Q51 31 22 35Z', light, ink, 2.1) +
        move(
          -12,
          -6,
          path(
            'M-45-6L-44-43Q-31-43-14-26Q0-31 14-26Q30-44 44-43L45-6L49 8 44 6 51 20 38 22 Q22 42 0 52Q-25 42-38 22L-51 20 -44 6 -49 8Z',
            '#ed671b',
            ink,
            3.236,
          ) +
            duo(
              () =>
                path('M-37-36Q-39-25-33-11L-20-22Z', shade, ink, 1.6) +
                path('M0 27Q-16-6-32 6Q-42 14-45 17Q-22 40 0 49Z', '#fff1cf') +
                line('M-32 13Q-26 22-15 14', ink, 3.74) +
                line('M-16 4L-11 1', shade, 1.72) +
                path('M-10-23L-1-8V-23Z', '#ff9e35'),
            ) +
            path('M-7 33Q0 29 7 33Q6 40 0 40T-7 33', ink) +
            line('M0 39V45', ink, 1.8) +
            star(0, -11, 8, light),
        ),
      -9,
    ) +
    maple(-53, 39, 0.992, '#fd3e19') +
    maple(54, -30, 0.88, '#e8551b') +
    maple(46, 47, 0.871, '#ffc338') +
    lantern(37, 26, 0.741) +
    sparkles([
      [-3, -53, 4],
      [8, 44, 5],
      [-60, -10, 5],
    ])
  )
}
function blossom() {
  const shell =
    path('M-24 29Q-3 13 19 28L29 54H-42Z', gold, ink, 3) +
    path(
      'M-28-24L-35-52Q-22-55-12-41Q1-44 12-41Q23-55 35-52L28-24Q43-8 36 6Q19 34 0 33Q-21 33-36 6Q-42-6-28-24Z',
      '#ad3922',
      shade,
      3.1,
    ) +
    duo(
      () =>
        path('M-28-44Q-21-43-13-33L-25-30Z', light) +
        path('M-39 1Q-34-2-28-12Q-30 5-11 4L0 14V32Q-21 29-39 1Z', '#fff2cb') +
        path('M-29-6Q-26-25-7-19Q-7-11-29-6Z', '#ffedc7') +
        oval(-15, 2, 10, 12, '#64222f') +
        eye(-14, 0, 0.86),
    ) +
    oval(0, 19, 13.5, 9, '#fff7d9') +
    oval(0, 12, 5.6, 4.3, ink) +
    line('M-6 19Q-2 23 0 17Q2 23 6 19', ink, 1.56)
  return (
    path('M-90-9L-39-52-8-20 33-45 95 2V93H-90', sea) +
    line('M-93-62L81-42 M0-53v24', ink, 4) +
    move(
      4,
      8,
      path('M-51-28L-45-39Q0-51 45-39L51-28 46 49Q10 65-41 51Z', '#cf262d', ink, 4) +
        path('M-45-25H46V14H-45Z', '#173e52', gold, 3) +
        line('M-45-6L-23-27M29 8L42-9', '#8ed9d3', 3) +
        move(0, 7, shell, 0, 0.61) +
        path('M-50-32H50L58-24H-58Z', gold, ink, 2.2) +
        path('M-47 14H47L43 22Q0 31-43 22Z', gold, shade, 2) +
        path('M-46 45H46L41 55Q0 67-41 55Z', ink, gold, 1.5) +
        duo(() => dot(30, 35, 8.3, light, ink, 2) + dot(30, 35, 5.1, white)) +
        dot(0, 34, 9.1, brass, ink, 1.7) +
        star(0, 34, 6),
      -6,
    ) +
    line('M-89 12Q-61-46 12-59M-44-39Q-48-59-65-70M92 24Q77 27 49 57', '#60203b', 5) +
    [
      [-49, -36, 16],
      [-27, -56, 12],
      [-61, -6, 12],
      [45, 44, 13],
      [63, 25, 12],
      [18, -64, 9],
      [60, -25, 10],
    ]
      .map(([x, y, s]) => petals(x, y, s, undefined, x))
      .join('') +
    star(-13, -43, 7)
  )
}
function winter() {
  return (
    path('M-90 1L-52-39-24-8 14-40 47-17 64-33 93 12V90H-90', sea) +
    path('M-78-47 Q-19-7 83-83Q7-9-78-32Z', '#7bfede', null, 0, 'opacity=".69"') +
    sparkles([
      [-40, -46, 6],
      [54, -38, 7],
      [17, -65, 4],
      [-13, -45, 3],
    ]) +
    move(
      0,
      8,
      oval(0, 18, 45, 46, '#8e6c57', ink, 3) +
        duo(
          () =>
            path('M-35 2Q-57 3-54 54Q-21 52-23 20Z', '#5d4961', ink, 2) +
            each(3, (i) => line('M-44 ' + (21 + i * 7) + 'q7 2 10-4', light, 1.76)),
        ) +
        oval(0, 29, 29, 34, '#e7c39a', shade, 1.6) +
        each(3, (i) => line('M-13 ' + (37 + i * 7) + 'l6 4 7-4 7 4 6-4', '#95695b', 2.3)) +
        path('M0-28Q-25-49-46-19Q-63 3-30 24L0 43 32 22Q65-3 41-22Q22-46 0-28Z', '#fff4de', ink, 3) +
        duo(
          () =>
            oval(-22, -1, 23, 23, '#ffe3ab', brass, 3.1) +
            oval(-22, -1, 14.1, 15.6, '#724321', ink, 2) +
            eye(-21, -2, 1.79) +
            line('M-38-9q11-18 25-6', gold, 1.7),
        ) +
        path('M-7 10L0 3 7 10 0 23Z', gold, shade, 2) +
        path('M-42-25Q-5-73 42-25Q7-29 0-14Q-7-30-42-25Z', '#745561', ink, 2.616) +
        star(0, -31, 9, white),
    ) +
    duo(
      () =>
        line('M-52 61L-65-6M-40 62L-56 34', gold, 2) +
        each(4, (i) => move(-60 + i * 3, 4 + i * 12, path('M-8-8L0-3 8-10 0 5Z', '#d9faff'), -8)),
    ) +
    path('M-70 52Q-21 44 0 58Q33 46 70 50L50 92H-51Z', '#bcf4ff', ink, 3) +
    star(-26, 57, 6, white)
  )
}
function tideStage() {
  return (
    path('M-83-83H83V80H-83', shade) +
    oval(0, -18, 58, 63, dawn) +
    duo(
      () =>
        path('M0-83Q0-29-52 0Q-27 30-37 71H-93V-91Z', '#b50f44', ink, 3) +
        path('M-24-83Q-23-34-65-7Q-33 12-44 59H-84V-80Z', '#6f1441') +
        line('M-82 1Q-11-25-9-82M-71-5Q-38-62-47-87M-60 0Q-40 27-54 60', gold, 2.8) +
        oval(-57, 1, 13, 6, gold, shade, 2),
    ) +
    move(
      1,
      0,
      path('M-53-34Q-20-38 0-20Q17-38 53-34L45-2Q38 38 0 53Q-38 38-45-2Z', gold, ink, 3) +
        path('M-44-29Q-19-20 0-16Q23-25 46-29L34 9Q22 36 0 44Q-34 28-44-29Z', '#faa835') +
        path('M0-17Q40-26 44-30L35 8Q21 38 0 44L6 14Z', '#cc5728') +
        duo(
          () =>
            path('M-38-10Q-21-16-8 3Q-21 7-31 0Z', shade, light, 2.3) +
            line('M-41-19Q-23-25-10-10', shade, 2.6) +
            star(-32, 9, 5, light),
        ) +
        line('M-20 17Q0 42 20 17Q-1 30-20 17', shade, 2.8) +
        star(0, -8, 9, '#fff8c9'),
      -13,
    ) +
    path('M-64 44Q-34 64 0 59Q34 67 68 36V89H-67', sea) +
    tide('#fcd983') +
    sparkles([
      [0, -48, 7],
      [-42, 29, 6],
      [41, 26, 7],
      [4, -67, 3.5],
    ])
  )
}
export const shores = {
  'still-water': still,
  'blossom-line': blossom,
  'winter-quarters': winter,
  'velvet-tide': tideStage,
}
