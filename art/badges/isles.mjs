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

const cream = '#ffdf99',
  teal = '#136263',
  red = '#cc242c',
  blue = '#14467c'
function citrus(x, y, r) {
  return move(
    x,
    y,
    dot(0, 0, 13, '#f78116', shade, 1.87) +
      oval(-3, -4, 8.4, 7, '#ffbe31') +
      path('M-2-13Q-5-23-16-19Q-11-10-2-13M1-13Q5-20 13-17Q11-11 1-13', '#52852b', ink, 1.26) +
      star(-5, -4, 4),
    0,
    r / 13,
  )
}
function spring() {
  const steam = duo(() =>
    line('M35-16C9-43 52-56 38-78 M54-11C33-38 78-43 57-66', white, 3.36, 'opacity=".71"'),
  )
  return (
    steam +
    dot(0, -21, 39, '#8ed7dc', light, 1.73) +
    duo(() => dot(32, -24, 12, '#9e5034', ink, 3) + dot(32, -24, 7, shade)) +
    path('M-39 6Q-44-29-19-33Q9-38 27-26Q40-24 42 12Q47 35 0 42T-39 6', '#c37337', ink, 3.33) +
    path('M-32-17Q-16-33 11-26Q-19-26-34 5', '#eaa751') +
    oval(6, 12, 31, 23, '#995330', shade, 1.66) +
    oval(8, 12, 25, 18, '#d0904a') +
    line('M-31-5Q-26-2-18-6M21-6Q27-2 34-6', ink, 3.14) +
    duo(() => oval(10, 5, 3.4, 5.29, shade)) +
    line('M3 8L5 15Q9 21 14 16M4 15Q-1 21-5 15', shade, 2) +
    path('M-84 17Q-17 45 75 17V83H-85Z', sea) +
    path('M-69 24Q1 42 68 24Q56 74 0 77Q-51 70-69 24Z', white, blue, 3) +
    line('M-67 31Q0 49 65 31M-54 53Q0 73 53 53', blue, 2) +
    each(5, (i) =>
      move(
        20 * (i - 2),
        50 - (i - 2) ** 2,
        path('M0 7Q-12 2-8-5L-1-1 0-9 2-2 9-6Q10 4 0 7Z', blue),
        14 * (2 - i),
      ),
    ) +
    oval(29, 28, 12, 5, '#dc9951', ink, 2) +
    citrus(-46, 25, 12) +
    citrus(3, -43, 17) +
    citrus(52, 30, 11) +
    sparkles([
      [53, -21, 7],
      [-46, -17, 8],
      [-22, 13, 4],
    ])
  )
}
function mooncap() {
  return (
    dot(-37, -43, 24, '#fff4be') +
    dot(-28, -49, 21, '#154e71') +
    sparkles([
      [8, -55, 6],
      [41, -49, 7],
      [-66, 5, 3.6],
      [-56, -27, 4.9],
    ]) +
    path('M-28-9Q-12 11-38 45L-53 51Q-10 69 30 52L52 45Q27 37 24-7', cream, ink, 3) +
    path('M-27 1L24 4Q21 15 34 37C12 27 11 10-21 15Z', '#ae5343') +
    path('M-63 1 Q-37-56 0-45Q37-57 65-5 C59 14 31 8 1 1Q-36 17-63 1Z', '#ff5450', ink, 3.37) +
    path('M-52-4Q-27-45-1-40Q-28-31-34-17L-42-8', '#ffb556') +
    path('M-60 1Q1-17 62-4Q52 10 3 0T-60 1Z', '#c12649', shade, 1.847) +
    [
      [-40, -13, 6],
      [-27, -29, 5],
      [1, -19, 7],
      [14, -33, 5],
      [33, -22, 4],
      [46, -11, 3.7],
    ]
      .map(([x, y, r]) => dot(x, y, r, light, shade, 1.63))
      .join('') +
    path('M-13 53V29Q-12 12 1 12Q17 13 17 28V52', '#532546', ink, 2.83) +
    dot(2, 30, 8, '#ffbe19', gold, 2.13) +
    line('M2 22V38M-6 30H10', ink, 1.78) +
    dot(15, 42, 2.33, white) +
    move(
      -43,
      30,
      duo(() => dot(13, -9, 9.5, '#966747', ink, 2) + dot(13, -9, 6.1, '#e69b86')) +
        oval(0, 3, 16, 15, '#af804e', ink, 2) +
        duo(() => eye(-8, 2, 0.481)) +
        oval(0, 9, 8.4, 5.6, '#ffc99d') +
        oval(0, 7, 3.1, 2, shade),
    ) +
    petals(44, 41, 13, '#b981ec') +
    petals(58, 28, 9, '#e2a6ee') +
    star(-22, 12, 6)
  )
}
function sunloom() {
  return (
    dot(0, -8, 57, '#eba346', light, 2) +
    repeat(22, (a, i) => turn((a * 360) / tau, path('M-2-51L0-74 2-51', i % 2 ? light : '#f6bd43'))) +
    move(
      28,
      -30,
      dot(0, 0, 24, teal, ink, 3) +
        dot(0, 0, 20, 'none', gold, 3) +
        repeat(7, (a) => turn((360 * a) / tau, line('M-1-3L2-18', light, 2.784))) +
        dot(0, 0, 6, brass, ink, 1.51),
    ) +
    path(
      'M-57 40V32H-47L-43 25H31Q27 18 23-4H-31L-36 4H-49L-55-10 -53-25Q-46-37-24-29Q15-30 28-34Q46-36 49-10L47 29 58 33V46H-54Z',
      teal,
      ink,
      3.9,
    ) +
    path('M-49-29H22Q46-40 45-9L38 30H34Q39-21 24-18L-51-11Z', '#138780') +
    line('M-45-23Q-15-18 16-23Q42-29 39 1L38 25M-40 31H35M-54 38H55', light, 2.91) +
    line('M-43 3V26M-47 7H-39M-50 25H-35', ink, 2.72) +
    move(7, -16, petals(0, 0, 9.87, light)) +
    path('M-34 28Q-10 12 10 29L36 37 17 67-24 62Z', red, ink, 2.193) +
    line('M-29 34Q-10 19 11 33L28 39M-27 44L17 56', light, 1.83) +
    each(4, (i) => star(-19 + i * 10, 35 + i * 2, 4)) +
    line('M-26-29V-57', ink, 3) +
    path('M-36-54H-15V-36H-36Z', '#b31f3e', ink, 2) +
    line('M-38-54H-12M-38-35H-12', '#ffe2aa', 4) +
    dot(45, 40, 14, 'url(#pearl)', shade, 2) +
    line('M38 29Q57 36 40 52M32 40Q44 28 58 41', cream, 2.1) +
    sparkles([
      [-59, -24, 6],
      [58, 11, 8],
      [-49, 48, 6],
    ])
  )
}
function shell() {
  return (
    each(13, (i) => {
      let t = i * 2.341
      return dot(sin(t) * 68, cos(t) * 65, 1.19 + (i % 4), 'none', '#b8ffef', 1.43)
    }) +
    path('M-83 31Q-53 18-27 35T33 29T92 32V85H-89Z', sea) +
    tide() +
    move(
      0,
      -2,
      path(
        'M32 56Q75 36 63-7Q58-32 36-35L18-60Q-10-68-16-55Q-28-61-38-39Q-55-37-51-12C-94 38-17 66 32 56Z',
        cream,
        ink,
        3.7,
      ) +
        each(10, (i) =>
          turn(
            -54 + i * 12,
            path(
              'M-7 45Q-27-18-26-43C-25-71-3-70 2-52L5 41Z',
              i % 2 ? '#fff4d2' : '#f5ac80',
              '#9a543a',
              1.271,
            ),
          ),
        ) +
        path('M-67 6Q-39 50 0 14Q42 50 65 7Q42 68 0 57Q-44 67-67 6Z', '#dd5c67', shade, 2.11) +
        path('M-63 16Q0 49 58 17Q28 71-12 56T-63 16', silver, ink, 2.1) +
        dot(-1, 5, 27, '#653957', '#f8be65', 3.68) +
        dot(-1, 3, 23, 'url(#pearl)', light, 3) +
        oval(-8, -8, 10, 8, white) +
        path('M-62 22Q-14 43 37 20Q21 64-18 52T-62 22', teal, light, 3) +
        line('M-45 35Q-18 49 15 38', '#a6ffe9', 2.3),
      -19,
    ) +
    sparkles([
      [-15, -23, 12],
      [51, 31, 6],
      [-56, -22, 7],
      [32, -56, 4],
    ])
  )
}
function dragon() {
  return (
    dot(-7, -1, 59, 'none', brass, 4) +
    each(7, (i) =>
      turn(i * 48 - 7, path('M3-57Q-16-63 3-86C-1-69 16-69 8-53', i % 2 ? '#ffbd21' : '#ff472b')),
    ) +
    move(
      -1,
      1,
      duo(
        () =>
          path('M9-2Q36-20 38-69L45-55 56-64 51-46 68-44Q48-38 42-11L14 15Z', gold, ink, 3.226) +
          line('M28-8Q50-41 44-51', shade, 1.71),
      ) +
        path(
          'M0-55L10-39 23-47 28-28 51-32 44-12 56-5 40 4 55 20 35 18 30 40 15 51 0 48-17 54-33 38-36 24-53 27-42 6-56-5-44-15-52-31-26-27-19-47-8-39Z',
          '#142853',
          ink,
          3.117,
        ) +
        duo(
          () =>
            path('M1-5Q12-22 38-18Q26 12 9 11Z', '#196086', gold, 2.67) +
            path('M10-8Q26-11 34-13L29 1Q17 15 10-8', light, ink, 2.27) +
            oval(20, -2, 3, 7, shade) +
            path('M-5-13L16-27 42-23 26-18 0-6', gold, shade, 1.8) +
            line('M22 29C55 51 77 8 53 3', light, 2.29),
        ) +
        path('M-21 15Q-12 4 0 11Q17 3 22 17L19 33 0 40-22 30Z', blue, gold, 2.392) +
        duo(() => oval(10, 20, 5, 3.471, ink, '#77a4ae', 1.19)) +
        path('M-22 30Q-2 37 21 29L9 43 0 39-7 45Z', light, ink, 1.84) +
        dot(0, -28, 7.637, '#d76a20', gold, 2.3) +
        star(-2, -30, 5.19),
      4,
    ) +
    path('M-27 75L-30 53-15 60Q-3 36 4 43Q21 60 21 50L31 39 27 72Z', '#e74121', shade, 2.61) +
    star(-2, 57, 14)
  )
}
export const isles = {
  'porcelain-spring': spring,
  'mooncap-hollow': mooncap,
  sunloom: sunloom,
  'sounding-deep': shell,
  'ember-archive': dragon,
}
