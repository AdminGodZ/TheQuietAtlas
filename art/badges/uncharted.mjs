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
    path('M0-25L13-10 25 1 21 29 12 44 14 55 0 67-14 55-12 44-21 29-25 1-13-10Z', '#053b3a', silver, 3.6) +
    path('M0-23L24 1 16 24 6 38 0 51Z', '#09714e') +
    duo(
      () =>
        path('M-21 7L-7 15-5 21Q-17 22-21 7Z', mint, ink, 2.2) +
        path('M-20 27L-11 38-3 31-11 48Z', emerald) +
        line('M-54 49L-37 38-35 21M-73 18L-59 11-34 24', mint, 2.617),
    ) +
    path('M-9 44H9L12 52 1 61-11 52Z', dark, mint, 1.99) +
    facet(0, -8, 14, [white, mint, '#72ffa2', '#09cca4', '#007852', '#04e3bb', '#076656', '#49faa7']) +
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
    frost = '#bcffff',
    lilac = '#a97cfe'
  const pinion = (k) => {
    const w = k + 1
    const x = 19 + 8.7 * w,
      y = -65 + 2.161 * w + 1.317 * w * w
    return (
      path(`M8 33Q${x - 8} -13 ${x - 3} ${y - 9} L${x + 5} ${y + 7} Q${x + 9} 18 8 33Z`, gem, ink, 2.766) +
      path(`M11 30 L${x - 3} ${y - 6} ${x} ${y + 26} Z`, frost) +
      path(`M11 30 L${x + 3} ${y + 7} Q${x + 11} 15 11 30Z`, k % 2 ? lilac : '#347fce') +
      line(`M11 30L${x + 4} ${y + 8} L${x} ${y + 25} L${x - 4} ${y + 19}`, white, 1.094)
    )
  }
  return (
    star(1, -7, 81, '#38abea') +
    dot(0, 0, 51, 'none', frost, 1.3) +
    duo(
      () =>
        path('M18 4Q40-27 30-69Q49-69 72-49Q81-4 21 33Z', silver, ink, 2) +
        each(6, (i) => pinion(5 - i)) +
        path('M13 0Q27 26 61-1Q55 28 19 35C22 51 39 55 43 40Q44 67 19 61L0 42Z', gem, ink, 2.93) +
        line('M15 19Q20 45 48 11M12 39Q26 61 38 57', white, 2.8) +
        each(3, (i) => facet(26 + 9 * i, 17 - i * 3, 7.83, undefined, 22)) +
        path('M1 26L23 65 0 49Z', lilac, frost, 1.623),
    ) +
    path('M0 35L20 46 11 75 3 57 0 82-6 62-16 72-15 52Z', gem, ink, 2.4) +
    path(
      'M-6-16 Q-18-28-38-26 Q-22-37-24-49 L-12-41 -11-61 0-42 8-51 9-37 Q19-35 24-26 L12-22 Q5-11 18 10 Q28 29 0 48Q-24 26-16 9L-8-3Z',
      gem,
      ink,
      3.281,
    ) +
    path('M0-16L10-27 4-5 16 12 0 42-11 7Z', '#4688de') +
    path('M10-31Q22-36 27-23L13-25Z', gold, ink, 1.98) +
    path('M-10-37L8-30 0-27Z', ink) +
    star(2, -31, 2.4) +
    facet(0, 18, 15.7) +
    line('M-10-24Q-1-6-11 6L0 38', white, 1.373) +
    sparkles(
      [
        [7, -56, 8],
        [-33, -46, 6],
        [25, 8, 7],
        [-47, -3, 10],
        [4, 15, 6],
        [-24, 48, 5],
        [41, -28, 5],
      ],
      white,
    )
  )
}
export const uncharted = { 'sunken-crown': abyss, 'verdant-rift': oath, 'diamond-phoenix': phoenix }
