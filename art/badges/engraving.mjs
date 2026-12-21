// Vector enamel work, etched in local coordinates around the centre of the die.
export const { cos, sin, PI } = Math
export const tau = PI * 2
export const each = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
export const repeat = (n, f) => each(n, (i) => f((i * tau) / n, i))
export const duo = (f) => f(1) + g('scale(-1 1)', f(-1))
export const gold = 'url(#gold)',
  brass = 'url(#brass)',
  silver = 'url(#silver)',
  jewel = 'url(#jewel)',
  dawn = 'url(#dawn)',
  sea = 'url(#sea)',
  shade = '#25172b',
  light = '#fff3ba',
  ink = '#10182b',
  white = '#ffffed'
export const f = (n) => +n.toFixed(2)
export const g = (transform, contents, opts = '') =>
  '<g transform="' + transform + '" ' + opts + '>' + contents + '</g>'
export const move = (x, y, s, angle = 0, k = 1) =>
  g('translate(' + f(x) + ' ' + f(y) + ') rotate(' + f(angle) + ') scale(' + k + ')', s)
export const turn = (a, s) => g('rotate(' + f(a) + ')', s)
const paint = (fill, stroke, w, attr) =>
  ' fill="' +
  fill +
  '"' +
  (stroke ? ' stroke="' + stroke + '" stroke-width="' + w + '"' : '') +
  (attr ? ' ' + attr : '')
export const path = (d, c = 'none', s, w = 1, attr) => '<path d="' + d + '"' + paint(c, s, w, attr) + '/>'
export const line = (d, c = gold, w = 1, attr) => path(d, 'none', c, w, attr)
export const oval = (x, y, rx, ry, c, s, w = 1, attr) =>
  '<ellipse cx="' +
  f(x) +
  '" cy="' +
  f(y) +
  '" rx="' +
  f(rx) +
  '" ry="' +
  f(ry) +
  '"' +
  paint(c, s, w, attr) +
  '/>'
export const dot = (x, y, r, c, s, w, attr) => oval(x, y, r, r, c, s, w, attr)
export const star = (x, y, k, c = light, w = 1) =>
  move(x, y, path('M0-10 Q1-1 9 0 Q1 1 0 10 Q-1 1-9 0 Q-1-1 0-10Z', c), 0, (k / 10) * w)
export const poly = (n, r, off = 0, k = 1) =>
  'M' +
  each(
    n,
    (i) =>
      f(sin((i * tau) / n + off) * r * (i % 2 ? k : 1)) +
      ' ' +
      f(-cos((i * tau) / n + off) * r * (i % 2 ? k : 1)) +
      ' ',
  ) +
  'Z'
export const stops = (arr) =>
  arr.map((v, i) => '<stop offset="' + f(i / (arr.length - 1)) + '" stop-color="' + v + '"/>').join('')
export const grad = (id, arr, x = '0', y = '1') =>
  '<linearGradient id="' + id + '" x2="' + x + '" y2="' + y + '">' + stops(arr) + '</linearGradient>'
export const radial = (id, arr, x = '.34', y = '.24', r = '.82') =>
  '<radialGradient id="' +
  id +
  '" cx="' +
  x +
  '" cy="' +
  y +
  '" r="' +
  r +
  '">' +
  stops(arr) +
  '</radialGradient>'
export const sparkles = (spots, c = light) =>
  spots.map(([x, y, r]) => star(x, y, r, c) + dot(x, y, r * 0.164, white)).join('')
export const eye = (x, y, s = 1) =>
  move(
    x,
    y,
    oval(0, 0, 6.1, 7.7, ink, '#58292a', 1.23) +
      oval(0.6, 2.3, 4.7, 4.4, '#703d26') +
      dot(0.51, 0.1, 4.7, '#0a1024') +
      dot(-1.8, -2.7, 2.1, white) +
      dot(2.4, 2.3, 0.91, white),
    0,
    s,
  )
export function facet(
  x,
  y,
  r,
  colors = [white, '#b0fff3', '#7dbde6', '#c9e4ff', '#4961dd', '#95cbff', '#674fc0', '#e5efff'],
  angle = 0,
) {
  return move(
    x,
    y,
    each(8, (i) =>
      path(
        'M0 0 L' +
          (i === 0
            ? '0 -1'
            : i === 1
              ? '.73 -.48'
              : i === 2
                ? '.68 .23'
                : i === 3
                  ? '.31 .63'
                  : i === 4
                    ? '0 1'
                    : i === 5
                      ? '-.51 .37'
                      : i === 6
                        ? '-.65 -.26'
                        : '-.31 -.73') +
          ' L' +
          (i === 0
            ? '.73 -.48'
            : i === 1
              ? '.68 .23'
              : i === 2
                ? '.31 .63'
                : i === 3
                  ? '0 1'
                  : i === 4
                    ? '-.51 .37'
                    : i === 5
                      ? '-.65 -.26'
                      : i === 6
                        ? '-.31 -.73'
                        : '0 -1') +
          'Z',
        colors[i],
        colors[i],
        0.018,
      ),
    ) + path('M0-1 .73-.48 .68.23 .31.63 0 1-.51.37-.65-.26-.31-.73Z', 'none', white, 0.034),
    angle,
    r,
  )
}
export const tide = (col = light) =>
  each(5, (i) =>
    line(
      'M-85 ' + (38 + 8 * i) + 'q14-6 28 0t28 0t28 0t28 0t28 0t28 0',
      col,
      1.74,
      'opacity="' + (0.67 - 0.07 * i) + '"',
    ),
  )
export const petals = (x, y, r, c = '#fe79a2', a = 0) =>
  move(
    x,
    y,
    repeat(5, (t) =>
      turn(
        (t * 360) / tau,
        path('M0 2C-15-8-10-25-3-19L0-15 3-19C14-23 12-6 0 2', c, '#742b52', 1.4) +
          line('M0 0V-10', white, 1.3),
      ),
    ) + dot(0, 0, 5, gold),
    a,
    r / 20,
  )
