import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import {
  each,
  g,
  move,
  turn,
  duo,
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
  poly,
  jewel,
  grad,
  radial,
  sparkles,
  cos,
  sin,
  tau,
  f,
} from './engraving.mjs'
import { shores } from './shores.mjs'
import { isles } from './isles.mjs'
import { horizon } from './horizon.mjs'
import { uncharted } from './uncharted.mjs'

const { badges, ranks } = JSON.parse(readFileSync(new URL('../../src/game/honours.json', import.meta.url)))
const folder = new URL('../../src/assets/badges/', import.meta.url)
mkdirSync(folder, { recursive: true })
const portraits = { ...shores, ...isles, ...horizon, ...uncharted }
const estate = 'url(#estate)'
const medal = 'url(#metal)'
const opal = 'url(#opal)'
function defs(b, m) {
  const golds = ['#ffea99', '#a94d1e', '#fff9cd', '#ffce5c', '#85401f', '#fff0a0', '#b5632e']
  const pearl = ['#ffffff', '#819ab7', '#f3ffff', '#a7c7ee', '#425183', '#ecfafc', '#697da7']
  return (
    '<defs>' +
    '<clipPath id="face"><circle r="82.6"/></clipPath>' +
    grad('metal', b.rank === 2 || b.rank === 7 || b.rank === 9 ? pearl : golds, 0.42, 1) +
    grad('gold', golds, 0.7, 1) +
    grad('silver', pearl, 0.46, 1) +
    grad('brass', ['#fef6b7', '#ae6433', '#74311f', '#48201c'], 0.31, 0.936) +
    grad('opal', ['#b0fdfd', '#d9dafe', '#fff6ef', '#ec92d6', '#706cdb', '#b6ebff'], 0.531, 0.956) +
    grad('estate', [m.shade, m.gem, m.shade], 1, 0.71) +
    grad('sea', [b.tint, b.base, ink]) +
    grad('dawn', [b.base, b.tint, b.hue], 0.27, 1) +
    radial('sky', [b.hue, b.tint, b.base], 0.442, 0.411, 0.63) +
    radial('jewel', [white, m.light, m.gem, m.shade], 0.37, 0.23, 0.817) +
    radial('vignette', ['#00000000', '#00000000', '#06101e22', '#030e22ad'], 0.5, 0.5, 0.54) +
    grad('glint', ['#ffffff3d', '#ffffff04', '#ffffff00'], 0.17, 0.84) +
    radial('pearl', [white, '#ffe5a9', '#d88831', '#7c3821']) +
    '</defs>'
  )
}
function rays(tier, m) {
  let points = tier < 3 ? 12 : tier < 6 ? 16 : tier === 8 ? 18 : 24
  let r = tier <= 2 ? 102 : tier < 6 ? 107 : 111
  const metal = tier === 10 ? opal : medal
  const cut =
    path(poly(points * 2, r, 0, 94 / r), metal, ink, 2.4) +
    path(poly(points * 2, r - 3, 0, 93 / (r - 3)), estate, m.light, 1)
  let outer = each(points, (i) =>
    turn(
      (i * 360) / points,
      path('M-' + (tier < 4 ? 7 : 5) + '-93L0-' + (r - 2) + ' 5-93Z', metal) +
        path('M0-94L0-' + (r - 2) + ' 5-93Z', m.shade, null, 0, 'opacity=".63"'),
    ),
  )
  if (tier === 1) return dot(0, 0, 100.5, medal, ink, 2.3)
  return cut + outer
}
function plume(tier, m) {
  let shape = ''
  const metal = tier === 10 ? opal : medal
  if (tier < 4) {
    shape = duo(
      () =>
        path('M63 57 Q101 45 104 7 Q91 12 85 33 Q80 47 63 57Z', metal, ink, 1.67) +
        each(tier + 2, (i) => {
          const a = 46 + (i * 19) / (tier + 1)
          return turn(
            a,
            move(
              0,
              -92,
              path('M0 4 Q-10-3 -3-20 Q6-13 0 4Z', metal, ink, 1.367) +
                line('M0 3Q-3-4-3-15', m.shade, 1.3),
              23,
            ),
          )
        }),
    )
  } else if (tier === 8) {
    shape = duo(
      () =>
        path(
          'M78 54 C124 46 135 21 113-46 Q118-11 106-14 C98-38 143-67 77-104 C113-50 68-56 78 54Z',
          medal,
          ink,
          2.2,
        ) +
        path(
          'M90 41 C114 9 79-41 98-77 C119-62 101-29 105-7 Q112 5 119-20 Q124 28 90 41Z',
          estate,
          ink,
          1.6,
        ) +
        path('M102 29Q118 14 115 6L115 16Z', m.light),
    )
  } else {
    const n = tier === 10 ? 7 : tier === 9 ? 6 : tier - 1
    shape = duo(() =>
      each(n, (j) => {
        const i = n - 1 - j
        const p = 1 - i / (n - 1)
        const end = tier === 9 ? -96 + 19 * i : -82 + 15 * i
        const w = (tier === 10 ? 123 : 115) - p * 7
        const anchor = 4 + 8 * i
        return (
          path(
            `M77 ${anchor} Q84 ${end + 24} ${w} ${end} Q${w - 1} ${end + 37} 83 ${anchor + 12}Z`,
            metal,
            ink,
            2.17,
          ) +
          path(
            `M84 ${anchor + 1} Q92 ${end + 31} ${w - 5} ${end + 10} Q${w - 11} ${end + 38} 84 ${anchor + 5}Z`,
            i % 2 ? m.gem : m.shade,
          ) +
          line(`M85 ${anchor + 2}Q96 ${end + 39} ${w - 3} ${end + 7}`, m.light, 1.21)
        )
      }),
    )
  }
  return shape
}
function mount(t, m) {
  const crown = move(
    0,
    -93,
    (t >= 5
      ? duo(
          () =>
            path('M2 1 Q12-9 31-19 L27-2 16 8Z', medal, ink, 2.3) +
            path('M10 0 L27-14 23-3 16 3Z', estate) +
            dot(28, -16, 2.27, light),
        )
      : '') +
      path('M-17 0L0-' + (t > 6 ? 34 : 24) + ' 17 0 L0 15Z', medal, ink, 2.3) +
      path('M-11 0L0-' + (t > 6 ? 26 : 17) + ' 11 0 L0 10Z', jewel, m.shade, 1.7) +
      path('M-11 0L0-' + (t > 6 ? 26 : 17) + ' 0 0 Z', m.light, null, 0, 'opacity=".54"') +
      path('M0 0L11 0 0 10Z', m.shade, null, 0, 'opacity=".71"') +
      star(-2, -6, 5.7),
  )
  let drape = duo(
    () =>
      path('M9 80Q43 80 82 58 L75 80 93 94 Q75 105 36 100 L12 116Z', estate, ink, 2.37) +
      line('M31 95 Q61 101 87 92 L70 81 77 65', medal, 2.11) +
      path('M31 85 L64 87 35 104Z', ink) +
      line('M35 92 L59 85', m.light, 1.37),
  )
  let trim = duo(() =>
    each(6, (i) =>
      turn(
        109 + i * 9,
        move(
          2,
          -94,
          path('M0 5 Q-11-4-4-23 Q7-14 0 5Z', medal, ink, 1.371) + line('M0 4L-3-16', m.shade, 0.863),
          -26,
        ),
      ),
    ),
  )
  return {
    crown:
      t === 10
        ? crown +
          duo(() =>
            move(
              38,
              -95,
              path('M-7 5L-6-13 8-3 7 7Z', opal, ink, 1.7) +
                path('M-7 5L-6-12 0 0Z', white) +
                star(-5, -8, 6),
              19,
            ),
          ) +
          star(-2, -116, 9)
        : crown,
    drape,
    trim,
  }
}
function enamel(i, m) {
  const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][i - 1]
  let signs = ''
  for (const [j, letter] of Array.from(roman).entries()) {
    const d =
      letter === 'I'
        ? 'M0-8V8M-2.7-8H2.7M-2.7 8H2.7'
        : letter === 'V'
          ? 'M-4.6-8L0 8 4.6-8'
          : 'M-4.5-8 4.5 8M4.5-8-4.5 8'
    signs += move((j - (roman.length - 1) * 0.5) * 10, 0, line(d, ink, 4.2) + line(d, white, 2.47))
  }
  return move(
    0,
    97,
    path(
      'M-49-10 Q-25-6-13-13L0-24 13-13Q25-6 49-10L36 5 33 16 10 21 0 32-10 21-33 16-36 5Z',
      medal,
      ink,
      2.67,
    ) +
      path(
        'M-40-6 Q-24-4-11-10L0-18 11-10Q24-4 40-6L29 6 27 12 8 16 0 24-8 16-27 12-29 6Z',
        estate,
        ink,
        1.47,
      ) +
      path('M-33-4 L-6-8 0-14 7-8 33-4 25 8H-24Z', m.gem, null, 0, 'opacity=".6"') +
      move(0, 2, signs) +
      dot(0, 22, 2.43, light) +
      duo(() => star(27, 0.3, 3.717)),
  )
}
function makeBadge(id, b) {
  const m = ranks[b.rank - 1],
    t = b.rank
  const { crown, drape, trim } = mount(t, m)
  const vignette = portraits[id]()
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-130 -132 260 268" stroke-linecap="round" stroke-linejoin="round">' +
    '<title>' +
    b.title +
    ' · ' +
    m.name +
    '</title>' +
    defs(b, m) +
    rays(t, m) +
    plume(t, m) +
    drape +
    dot(0, 0, 98, medal, ink, 2) +
    dot(0, 0, 94, estate, ink, 1.426) +
    each(48, (i) =>
      turn(i * 7.5, dot(0, -91, i % 3 ? 1.39 : 2.471, i % 3 ? medal : 'url(#pearl)', ink, 0.451)),
    ) +
    dot(0, 0, 87, medal, ink, 1.4) +
    dot(0, 0, 83, ink, brass, 1.471) +
    '<g clip-path="url(#face)">' +
    dot(0, 0, 83, 'url(#sky)') +
    vignette +
    dot(0, 0, 83, 'url(#vignette)') +
    path('M-82 4Q-9-47 89-22V-90H-90Z', 'url(#glint)') +
    '</g>' +
    dot(0, 0, 82.5, 'none', ink, 1.79) +
    dot(0, 0, 85.6, 'none', medal, 1) +
    trim +
    duo(() =>
      move(95, 2, path('M-8 0L1-14 13 0 0 14Z', medal, ink, 2) + path('M-4 0L1-9 8 0 1 8Z', jewel, ink, 1)),
    ) +
    crown +
    enamel(t, m) +
    sparkles([
      [-64, -57, 5.786],
      [76, 43, 4.1],
    ]) +
    '</svg>'
  )
}
for (const [key, entry] of Object.entries(badges)) {
  const svg = makeBadge(key, entry)
  if (/undefined|NaN|Infinity/.test(svg)) throw Error('Bad geometry in ' + key)
  writeFileSync(new URL(key + '.svg', folder), svg + '\n')
}
console.log(Object.keys(badges).length + ' enamel medals')
