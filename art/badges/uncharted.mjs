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

function abyss() {
  const red = '#e34651',
    flame = '#ff8441'
  const limb = (d, w) =>
    line(d, ink, w + 4) + line(d, '#991a4a', w) + line(d, red, w * 0.67) + line(d, flame, 1.7)
  return (
    dot(0, 0, 61, 'none', '#68ffe5', 1.4) +
    repeat(17, (a, i) => turn((a * 360) / tau, dot(0, -70, i % 2 ? 2 : 1.7, white))) +
    duo(
      (d) =>
        limb('M8 5 Q57-5 46-24 C37-72 95-35 68-24 C61-22 61-28 62-29', 10) +
        limb('M13 18 C64-3 80 16 60 36 C48 45 39 23 52 22', 12) +
        limb('M4 20 C39 30 21 67 46 57 Q57 54 54 48', 13) +
        limb('M2 21 Q17 41 2 53 Q-4 68 15 70', 10) +
        each(4, (i) => dot(35 + i * 7, 6 - 1.8 * i, 2.33, '#ffd4a0')),
    ) +
    path(
      'M-29-14 Q-38-47-6-49C26-57 37-33 29-8Q45 3 34 16Q24 24 13 23Q0 41-16 22Q-53 20-29-14Z',
      red,
      ink,
      3.726,
    ) +
    path('M-22-17Q-16-35 17-26L8-43Q-20-49-22-17Z', flame) +
    duo(
      () =>
        oval(-22, 5, 14, 15, '#db324a', ink, 1.841) +
        oval(-22, 5, 11, 10, '#57ffe9', ink, 2.22) +
        oval(-22, 5, 7.89, 3.79, ink) +
        dot(-25, 2, 2.61, white) +
        line('M-29-9L-16-4', '#ffc487', 2.77) +
        each(3, (i) => dot(-15 + i * 4, -17 + i * 3, 1.4, light)),
    ) +
    path('M-22-31L-32-59-14-52 0-73 14-52 32-59 22-31Q0-38-22-31Z', gold, ink, 3.73) +
    path('M-17-40L-25-53-11-47 0-62 9-46 23-52 16-40Z', '#152140', shade, 1.7) +
    dot(0, -44, 8, '#2bcfd8', gold, 2.3) +
    star(-2, -46, 6) +
    dot(0, 19, 6.8, 'url(#pearl)', shade, 1.8) +
    sparkles([
      [-48, -50, 6],
      [-58, 23, 5],
      [57, 2, 6],
      [15, 54, 7],
    ])
  )
}
function oath() {
  const mint = '#7cffe1',
    emerald = '#04ce87',
    dark = '#031724'
  return (
    dot(0, -7, 60, dark, mint, 2.8) +
    dot(0, -7, 50, 'none', emerald, 1.78) +
    move(
      0,
      -7,
      repeat(12, (a, i) =>
        turn(
          (a * 360) / tau,
          path(i % 2 ? 'M-2-53L0-59 2-53Z' : 'M-3-53L-3-57 3-53 3-57', 'none', mint, 1.78),
        ),
      ) +
        turn(18, path(poly(6, 49), 'none', emerald, 1.71)) +
        turn(-18, path(poly(6, 49), 'none', emerald, 1.71)),
    ) +
    duo(
      () =>
        line('M-8-5Q-44-23-58-10Q-74-18-69-48Q-46-4-35-42L-44-66 0-37', dark, 9) +
        path(
          'M-5-2Q-38-12-56-11 Q-75-24-69-57Q-54-21-42-24 Q-64-45-57-60L-35-34 Q-27-41-39-70L-19-50-17-69Q-2-44-25-25Q-24-15-5-11Z',
          silver,
          ink,
          2.674,
        ) +
        path('M-13-8Q-41-21-56-19L-64-36Q-49-17-35-24Q-15-37-24-50Q-10-35-28-23Z', emerald) +
        path('M-14-2L-54-5Q-43 23-18 21Z', dark, mint, 2.7) +
        line('M-47 1L-24 12', emerald, 2.4),
    ) +
    path(
      'M0-25L13-10 25 1 21 29 12 44 14 55 0 67-14 55-12 44-21 29-25 1-13-10Z',
      '#053b3a',
      silver,
      3.6,
    ) +
    path('M0-23L24 1 16 24 6 38 0 51Z', '#09714e') +
    duo(
      () =>
        path('M-21 7L-7 15-5 21Q-17 22-21 7Z', mint, ink, 2.2) +
        path('M-20 27L-11 38-3 31-11 48Z', emerald) +
        line('M-54 49L-37 38-35 21M-73 18L-59 11-34 24', mint, 2.617),
    ) +
    path('M-9 44H9L12 52 1 61-11 52Z', dark, mint, 1.99) +
    facet(0, -8, 14, [
      white,
      mint,
      '#72ffa2',
      '#09cca4',
      '#007852',
      '#04e3bb',
      '#076656',
      '#49faa7',
    ]) +
    sparkles(
      [
        [45, 39, 8],
        [-36, 33, 4],
        [-22, -46, 8],
        [4, -16, 5],
      ],
      mint,
    )
  )
}
function phoenix() {
  const gem = 'url(#opal)',
    daylight = '#e7fbff',
    glass = '#89dcff',
    sapphire = '#433faf'
  const primary = (x, y, u, v, w, c) => {
    const q = Math.hypot(u - x, v - y),
      a = (Math.atan2(u - x, y - v) * 180) / Math.PI
    return move(
      x,
      y,
      path(
        'M0 4 Q' +
          f(-w * 1.773) +
          ' ' +
          f(-q * 0.46) +
          ' 0 ' +
          f(-q) +
          'Q' +
          f(w * 1.41) +
          ' ' +
          f(-q * 0.41) +
          ' 0 4Z',
        gem,
        ink,
        1.61,
      ) +
        path('M0 3 L' + f(-w * 0.641) + ' ' + f(-q * 0.437) + ' 0 ' + f(-q * 0.91) + 'Z', daylight) +
        path('M0 2L' + f(w * 0.437) + ' ' + f(-q * 0.572) + ' 0 ' + f(-q * 0.92) + 'Z', c) +
        path('M0 -1L' + f(w * 0.571) + ' ' + f(-q * 0.433) + ' 0 ' + f(-q * 0.27) + 'Z', sapphire),
      a,
    )
  }
  return (
    dot(0, 0, 83, '#070e2c') +
    dot(0, 0, 61, 'none', '#495b9e', 1.49) +
    star(0, 0, 64, '#1b4599') +
    path('M-4 5Q38 18 1 40C-36 58 23 56 17 79C8 61-43 68-15 36Q9 25-4 5Z', gem, ink, 2.6) +
    path('M2 9Q45 24-8 52Q6 36 5 35Q-15 29-29 47Q-26 36 0 24Z', silver, ink, 2) +
    path('M3 26L-21 47 0 56 21 69-4 54-8 48Z', daylight) +
    line('M3 16C43 40-27 47 9 61Q29 64 32 74', glass, 2.3) +
    duo(
      () =>
        [
          [34, -14, 40, -65, 6, glass],
          [33, -17, 54, -57, 8, white],
          [27, -15, 65, -47, 9, glass],
          [25, -14, 75, -27, 9, white],
          [22, -12, 76, -9, 9, glass],
          [21, -9, 72, 8, 10, white],
          [18, -10, 64, 18, 9, glass],
          [16, -10, 51, 26, 8, white],
          [15, -9, 36, 29, 9, glass],
          [14, -8, 24, 27, 8, white],
          [24, -7, 48, -35, 7, sapphire],
          [17, -9, 51, -20, 8, glass],
          [11, -7, 41, -3, 7, sapphire],
        ]
          .map((p) => primary(...p))
          .join('') +
        line('M8-8Q27-10 38-32M19-9L42 10', silver, 2.44) +
        each(3, (i) => facet(20 + 8 * i, -8 - 4 * i, 4.461, undefined, 21)),
    ) +
    path(
      'M-23-42L-11-50Q12-49 14-66Q21-55 12-47Q25-48 28-57Q28-43 13-40L20-33 9-34Q15-29 8-19Q4-13 15-8Q20 7-3 18Q-24 3-10-18Q7-38-23-42Z',
      silver,
      ink,
      2.913,
    ) +
    path('M-19-43Q-50-52-43-35Q-37-42-19-39Z', silver, ink, 1.83) +
    path('M-17-45L6-44-6-41 7-36-13-39Z', ink) +
    dot(-10.716, -42.716, 2.214, daylight) +
    path('M-2-34L5-23-2-10 12-15 3-28 11-32Z', sapphire) +
    facet(-1, -1, 14.147, undefined, 7) +
    sparkles(
      [
        [-54, -20, 6],
        [45, -49, 6],
        [60, 12, 7],
        [32, 44, 4],
        [-27, 39, 7],
        [-11, 53, 3],
        [1, 2, 6],
        [8, -55, 4],
        [-10.71, -42.7, 4],
      ],
      white,
    )
  )
}
export const uncharted = { 'sunken-crown': abyss, 'verdant-rift': oath, 'diamond-phoenix': phoenix }
