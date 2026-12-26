import { type Clip, type Players, hz, midi } from './players'
import { scores, harmony, type Place } from './scores'
import { resolution } from './performance'
import { cliffs } from '../levels/whistling-cliffs/voices'

export type Cue =
  | 'leaf'
  | 'foot'
  | 'tap'
  | 'turn'
  | 'brass'
  | 'glass'
  | 'water'
  | 'chime'
  | 'wood'
  | 'cloth'
  | 'voice'
  | 'flap'
  | 'steam'
  | 'strike'
  | 'spark'
  | 'answer'
  | 'finale'
  | 'horn'
  | 'key'
  | 'wire'
  | 'kingfisher'
  | 'telescope'
  | 'globe'
  | 'lamp'
  | 'boat'
  | 'ignition'
  | 'shuttle'
  | 'snip'
  | 'page'
  | 'cover'
  | 'spread'
  | 'whistle'
  | 'valve'
  | 'clock'
  | 'lantern'
  | 'splash'
  | 'gear'
  | 'thunder'
  | 'giant'
  | 'loft'
  | 'loom'
  | 'pour'
  | 'haul'
  | 'tide'
  | 'knock'
  | 'blade'
  | 'fall'
  | 'plunge'
  | 'leap'
  | 'land'
  | 'curtsy'
  | 'gate'
  | 'grow'
  | 'slip'
  | 'lay'
  | 'heal'
  | 'flutter'
  | 'bow'
  | 'overtone'
  | 'snap'
  | 'sand'

export type MenuCue =
  'open' | 'close' | 'page' | 'medal' | 'press' | 'reset' | 'travel' | 'focus' | 'preview'

export function menu(p: Players, kind: MenuCue, t: number) {
  const sound: Record<MenuCue, Clip> = {
    open: 'open',
    close: 'close',
    page: Math.random() < 0.5 ? 'paper' : 'page',
    medal: 'purse',
    press: 'pin',
    reset: 'bolt',
    travel: 'swish',
    focus: 'click',
    preview: 'glass',
  }
  const pan = kind === 'page' ? -0.27 : 0
  const level = kind === 'focus' ? 0.079 : 0.22
  if (!p.clip(sound[kind], t, level, pan, 0.88 + Math.random() * 0.14, 0.73))
    p.air(t, 1600, 580, 0.12, level * 0.7, pan)
  if (kind === 'travel') {
    p.play('harp', 62, t + 0.025, 1.6, 0.31, -0.21)
    p.play('harp', 69, t + 0.148, 1.42, 0.26, 0.2)
  }
  if (kind === 'page') p.clip('leather', t + 0.17, 0.116, 0.32, 1.17)
  if (kind === 'medal' || kind === 'preview')
    p.play('glock', kind === 'medal' ? 83 : 81, t + 0.018, 1.11, 0.137, 0.18)
  if (kind === 'reset') p.clip('oak', t + 0.082, 0.23, -0.19, 0.69)
}

// Calls have different pitch contours, syllable lengths and formants. Keep
// the larger animals low in the mix without making the small ones shrill.
function call(p: Players, place: Place, f: number, t: number, x: number) {
  const chirp = (delay: number, pitch: number, life: number, amount: number, arc: number[]) => {
    for (const [i, weight] of [1, 0.28, 0.093].entries())
      p.tone(t + delay, pitch * (i + 1), amount * weight, life, x, life * 0.22, arc)
    p.air(t + delay, pitch * 2.2, pitch * 1.4, life, 0.074, x, life * 0.16)
  }
  switch (place) {
    case 'observatory':
      chirp(0.02, 1960, 0.21, 0.048, [0.88, 1.26, 1.35, 1.08, 0.93])
      chirp(0.174, 2270, 0.17, 0.037, [0.86, 1.22, 1.12, 0.85])
      break
    case 'rain-bell':
      for (let i = 0; i < 3; i++) chirp(i * 0.142, f, 0.226, 0.084, [1.46, 1.46, 0.86, 0.83, 0.77])
      break
    case 'sunloom':
      chirp(0, f, 0.94, 0.091, [0.73, 1.31, 1.38, 1.31, 1.14, 0.79, 0.61])
      break
    case 'last-meridian':
      chirp(0, f, 0.72, 0.084, [0.82, 1, 1.01, 0.99, 0.88])
      chirp(0.78, f * 0.87, 0.94, 0.064, [0.83, 1.04, 0.984, 0.95, 0.81])
      break
    case 'sounding-deep':
    case 'ivory-fjord':
      chirp(0, f, 0.53, 0.088, [0.76, 1.26, 1.12, 1.21, 0.81, 0.61])
      chirp(0.44, f * 0.84, 0.34, 0.069, [0.87, 1.18, 0.91, 0.62])
      break
    case 'sunken-crown':
    case 'verdant-rift':
      p.clip('gong', t, 0.18, x, 0.41)
      chirp(0.08, f, 1.92, 0.091, [0.61, 0.89, 1, 1.046, 0.991, 0.67, 0.48])
      chirp(0.49, f * 0.503, 1.74, 0.064, [0.87, 1.04, 1.06, 0.77, 0.56])
      break
    case 'diamond-phoenix':
      p.clip('roll', t, 0.23, x, 0.86)
      chirp(0.021, f, 1.57, 0.1, [0.64, 1, 1.55, 1.94, 1.81, 1.73, 0.86])
      chirp(0.31, f * 1.498, 1.17, 0.063, [0.97, 1.61, 1.88, 1.76, 1.51])
      break
    case 'unseen-village':
      // A badger grumbles to himself. Everybody smaller has a rounder voice.
      if (f < 300) {
        for (const [i, r] of [1, 0.86, 1.08].entries())
          chirp(i * 0.17, f * r, 0.15, 0.1, [0.9, 1.06, 1, 0.82])
        p.air(t, 720, 310, 0.5, 0.05, x, 0.05)
      } else chirp(0, f, 0.46, 0.08, [0.82, 1.2, 1.3, 1.12, 0.84])
      break
    case 'silent-violin':
      // A crab has no voice. It drums with its claw on the wood.
      for (const at of [0, 0.075, 0.15, 0.31, 0.385]) {
        p.clip('oak', t + at, 0.12, x, 2.1 + Math.random() * 0.2, 0.09)
        p.tone(t + at, 412 - 130 * at, 0.05, 0.09, x, 0.002, [1.2, 0.9])
      }
      break
    case 'mooncap-hollow':
    case 'ember-archive':
      for (const [i, r] of [1, 1.19, 0.93].entries())
        chirp(i * 0.109, f * r, 0.164, 0.048, [0.71, 1.24, 1.38, 0.92])
      break
    case 'hare-hill':
      // A barn owl does not hoot. It hisses, long and hoarse.
      p.air(t, 2900, 1700, 1.12, 0.17, x, 0.14)
      p.air(t + 0.06, 4300, 2500, 0.92, 0.055, x, 0.2)
      p.tone(t + 0.05, 1480, 0.009, 0.98, x, 0.22, [0.88, 1.03, 1.1, 1.04, 0.79])
      break
    // A pangolin does not call. It huffs twice through its long nose.
    case 'fourth-shore':
      p.air(t, 940, 380, 0.19, 0.2, x, 0.03)
      p.air(t + 0.24, 1120, 330, 0.31, 0.24, x, 0.05)
      p.tone(t + 0.25, f * 0.21, 0.05, 0.26, x, 0.05, [1.1, 1.24, 0.9, 0.72])
      break
    case 'paper-harbour':
      // A squeak as small as a crease: up when it is glad, down when it wonders.
      if (f > 1700) {
        chirp(0, f, 0.084, 0.062, [0.82, 1.24, 1.31, 1.12])
        chirp(0.105, f * 1.16, 0.066, 0.045, [0.9, 1.28, 1.1])
      } else chirp(0, f, 0.15, 0.054, [1.22, 1.3, 1.02, 0.86])
      break
    case 'modelmakers-isle':
      // A gull that owns the place: a long cry, then short ones that fall.
      chirp(0, f, 0.42, 0.071, [0.8, 1.32, 1.36, 1.2, 0.94])
      for (let i = 0; i < 3; i++)
        chirp(0.46 + i * 0.19, f * (1.08 - 0.05 * i), 0.15, 0.053, [1.02, 1.3, 1.1, 0.8])
      break
    case 'arcades-of-elsewhere':
      // The cry of a peacock across an empty square, and what comes back of it.
      chirp(0, f, 0.46, 0.078, [0.66, 0.84, 1.36, 1.42, 1.3, 0.88])
      chirp(0.52, f * 1.04, 0.62, 0.07, [0.7, 1.3, 1.46, 1.4, 1.12, 0.74])
      chirp(1.13, f * 1.02, 0.5, 0.013, [0.7, 1.3, 1.44, 1.2, 0.8])
      break
    case 'mantis-court':
      // The hummingbird chatters. The mantis only ticks, dry and thin like a cup.
      if (f > 1700)
        for (let i = 0; i < 5; i++)
          chirp(i * 0.052, f * (1 + 0.07 * (i % 3)), 0.043, 0.035, [0.86, 1.31, 0.92])
      else
        for (const [i, wait] of [0, 0.071, 0.122, 0.298].entries()) {
          p.clip('pin', t + wait, 0.105 - 0.016 * i, x, 2.05 - 0.17 * i, 0.09)
          p.tone(t + wait, f * (3.1 - 0.23 * i), 0.026, 0.085, x, 0.002, [1.05, 1, 0.97])
        }
      break
    case 'thousand-lamps':
      if (f > 1000) {
        // A young marmot whistles, short and clear, and once more for luck.
        chirp(0, f, 0.13, 0.05, [0.7, 1.22, 1.3, 1.16])
        chirp(0.19, f * 1.07, 0.1, 0.036, [0.8, 1.24, 1.2, 1.02])
      } else if (f > 400) {
        // The old one laughs softly, deep in the beard.
        for (let i = 0; i < 4; i++)
          chirp(i * 0.15, f * (1 - 0.06 * i), 0.12, 0.05, [1.05, 1.14, 0.9, 0.76])
      } else if (f > 200) {
        // A snow leopard does not roar. It snorts softly through its nose.
        for (let i = 0; i < 3; i++)
          p.air(t + i * 0.13, f * 3.4, f * 1.7, 0.11, 0.2 - 0.04 * i, x, 0.02)
        chirp(0.02, f, 0.42, 0.03, [0.9, 1.05, 0.96, 0.82])
      } else {
        chirp(0, f, 0.95, 0.11, [0.86, 1.02, 1, 0.93, 0.74])
        p.air(t, f * 5, f * 2, 0.9, 0.09, x, 0.12)
        for (let i = 0; i < 3; i++)
          p.clip('bell', t + 0.12 + i * 0.17, 0.07 - 0.015 * i, x, 0.8 + 0.03 * i, 0.5)
      }
      break
    default:
      chirp(0, f, 0.327, 0.073, [0.74, 1.18, 1.34, 0.99, 0.76])
      chirp(0.241, f * 1.13, 0.28, 0.056, [0.92, 1.24, 0.95, 0.76])
  }
}

// The turn of the fourth shore: four voices, a fifth apart each, and every one
// glides into the place of another. Half way through all of them meet in a single
// note, and at the end the same chord stands there again, the other way round.
const fifths = [196, 294, 441, 661.5]
function shore(
  p: Players,
  kind: Cue,
  value: number,
  t: number,
  x: number,
  hit: (name: Clip, v: number, speed?: number, delay?: number, span?: number) => void,
) {
  const voices = fifths.map((f, i) => ({ f, to: fifths[3 - i]!, side: (i - 1.5) * 0.5 }))
  switch (kind) {
    case 'turn': {
      // A hand may have led the voices part of the way, and going back is quick.
      const back = value < 0
      const share = back ? 0 : Math.min(0.98, value)
      const length = back ? 0.95 : 2.9 - 1.2 * share
      for (const { f, to, side } of voices)
        for (const [i, amount] of [0.027, 0.008, 0.003].entries())
          p.slide(
            t,
            f * (to / f) ** share * (i + 1),
            to * (i + 1),
            amount * (back ? 0.55 : 1),
            length * (1 - 0.13 * i),
            back ? -side : side,
          )
      // The ground only murmurs below it, and comes in without an edge.
      p.air(t, 170, 95, back ? 0.5 : 1.5, back ? 0.05 : 0.09, x, back ? 0.12 : 0.45)
      return true
    }
    case 'glass':
      for (const { f, to, side } of voices)
        p.tone(t, f * (to / f) ** value, 0.022, 0.62, side * (1 - 2 * value), 0.05)
      return true
    case 'foot':
      hit('sand', 0.115, 1.3, 0, 0.16)
      hit('pin', 0.022, 1.7, 0.02)
      return true
    // A stone lantern moves over gravel.
    case 'gear':
      p.air(t, 420, 240, 0.6, 0.07, x, 0.14)
      hit('sand', 0.13, 0.62, 0, 0.6)
      hit('stone', 0.085, 0.58, 0.07, 0.5)
      return true
    case 'strike':
      hit('rock', 0.25, 0.7)
      hit('felt', 0.27, 0.62, 0.012)
      return true
    // Time breathes in once.
    case 'page':
      p.air(t, 380, 1500, 0.24, 0.09, x, 0.16)
      return true
    // A whole garden goes down into the gravel, or a door opens in nothing.
    case 'globe':
      hit('stone', 0.2, 0.42, 0, 1.5)
      hit('sand', 0.17, 0.44, 0.1, 1.2)
      for (const { f, side } of voices) p.slide(t, f / 2, f, 0.035, 3.4, side)
      return true
    default:
      return false
  }
}

// The sounds of the lamp monastery. Whatever is not here sounds as it does everywhere.
function lamps(p: Players, kind: Cue, value: number, t: number, x: number) {
  const clip = (name: Clip, delay: number, level: number, rate: number, where = x) =>
    p.clip(name, t + delay, level, where, rate * (0.97 + 0.06 * Math.random()))
  switch (kind) {
    case 'strike':
      // The blow first, then the body of the gong, and last its bright shimmer, which has to grow.
      // There is only one gong. A new blow takes over from the last, however fast they come.
      p.instead('gong', t, () => {
        clip('felt', 0, 0.21, 0.55)
        clip('gong', 0, 0.17, 0.5)
        clip('gong', 0.015, 0.11, 0.76, -x)
        for (const [i, ratio] of [1, 1.51, 2.02, 2.74, 3.71, 4.86, 6.3].entries())
          p.tone(
            t,
            73.4 * ratio,
            (i ? 0.055 : 0.034) / (1 + 0.5 * i),
            5.2 - 0.45 * i,
            x,
            0.012 + 0.09 * i,
            [1.012, 1, 0.997],
          )
      })
      break
    case 'spark':
      // The flames set off, and every flag they pass gives a small crackle.
      p.air(t, 520, 1900, 1.25, 0.1, x, 0.7)
      for (let i = 0; i < 10; i++)
        p.clip(
          'snow',
          t + 0.05 + 0.115 * i,
          0.035 + 0.006 * i,
          x + 0.5 * Math.sin(i * 2.4),
          1.9 + 0.04 * i,
          0.07,
        )
      break
    case 'ignition':
      p.air(t, 260, 900, 0.62, 0.09 + 0.012 * Math.min(8, value), x, 0.05)
      clip('brush', 0.01, 0.17, 0.5)
      for (let i = 0; i < Math.min(4, value); i++)
        p.play('glock', [74, 81, 86, 91][i]!, t + 0.05 + 0.055 * i, 2.2, 0.15, 0.5 - 0.3 * i)
      break
    case 'steam':
      p.air(t, 5200, 900, 0.95, 0.2, x, 0.012)
      clip('felt', 0, 0.16, 0.9)
      break
    case 'chime':
      p.play('glock', 86, t, 1.8, 0.13, x)
      p.tone(t, 1174, 0.02, 1.9, x, 0.004)
      break
    case 'splash':
      for (let i = 0; i < 4; i++)
        p.clip('bubbles', t + 0.07 * i, 0.08, x + 0.2 * (i - 1.5), 1.3 + 0.12 * i, 0.4)
      break
    case 'brass':
      // A bowl is set down: gold rings, and clay knocks.
      if (value) {
        p.tone(t, 660 * (1 + 0.1 * Math.random()), 0.026, 1.7, x, 0.003)
        clip('cup', 0, 0.12, 0.8)
      } else clip('block', 0, 0.13, 0.72)
      break
    case 'turn':
      clip('hinge', 0, 0.1, 0.62)
      p.clip('cog', t + 0.05, 0.11, x, 0.7, 0.4)
      clip('bell', 0.34, 0.075, 1.32)
      break
    case 'horn':
      // As long as three marmots, and so deep that the snow trembles.
      p.play('horn', 38, t, 4.2, 0.27, -0.4)
      p.play('horn', 45, t + 0.5, 3.7, 0.19, 0.3)
      p.tone(t, 73.4, 0.06, 4.4, x, 0.5, [0.94, 1, 1.003, 1, 0.97])
      p.tone(t + 0.06, 36.7, 0.07, 4.2, x, 0.6, [0.95, 1, 1, 0.98])
      break
    case 'foot':
    case 'leaf':
      clip('snow', 0, 0.2, kind === 'leaf' ? 0.6 : 0.95)
      if (kind === 'leaf') p.air(t, 1500, 420, 1.1, 0.1, x, 0.16)
      break
    default:
      return false
  }
  return true
}

export function effect(
  p: Players,
  place: Place,
  kind: Cue,
  value: number,
  t: number,
  x: number,
  strength = 1,
) {
  const score = scores[place]
  const under = place === 'sunken-crown'
  const forge = place === 'ember-archive'
  const deep = place === 'verdant-rift'
  const bright = place === 'diamond-phoenix'
  const turf = place === 'hare-hill'
  const rate = 0.947 + 0.106 * Math.random()
  const hit = (name: Clip, v: number, speed = 1, delay = 0, span = Infinity, where = x) => {
    if (!p.clip(name, t + delay, v * strength, where, speed * rate, span))
      p.air(t + delay, 1130 * speed, 438, 0.14, 0.28 * strength, where)
  }
  if (place === 'whistling-cliffs' && cliffs(p, kind, value, t, x, hit)) return
  const ring = (f: number, vol: number, life: number, modes: number[], delay = 0) => {
    modes.forEach((r, i) =>
      p.tone(t + delay, f * r, (vol * strength) / (1 + i * 1.73), life / (1 + 0.43 * i), x),
    )
  }
  if (place === 'fourth-shore' && shore(p, kind, value, t, x, hit)) return
  if (place === 'thousand-lamps' && lamps(p, kind, value, t, x)) return
  switch (kind) {
    case 'finale':
      resolution(p, score, t)
      break
    case 'wire':
      hit('pin', 0.093, 1.65, 0, 0.054)
      ring(value, 0.123, 3.23, [1, 2, 3, 4, 5, 6])
      break
    case 'key':
      hit('oak', 0.071, 1.35, 0, 0.11)
      p.air(t, 1170, 441, 0.46, 0.042, x)
      for (const [i, r] of [1, 2, 3, 4, 6, 8].entries())
        p.tone(t, value * r, 0.122 / (1 + 1.63 * i), 3.7 - 0.29 * i, x, 0.09)
      break
    case 'horn': {
      const f = value || hz(harmony(score, 0)[0] + 12)
      if (place === 'cloudbreak-quay') hit('gong', 0.276, 0.83)
      p.play('horn', midi(f), t, 1.82, 0.304, x)
      p.tone(t, f, 0.055, 2.2, x, 0.16, [0.982, 1, 1, 1, 0.976])
      p.tone(t + 0.08, f * 1.498, 0.026, 1.7, x * 0.62, 0.24)
      break
    }
    case 'whistle':
      p.air(t, 3500, 1360, 1.45, 0.138, x, 0.114)
      for (const n of [67, 71, 74])
        p.tone(t, hz(n), 0.065, 1.47, x, 0.17, [0.93, 1, 1.004, 1.001, 0.93])
      break
    case 'chime':
    case 'glass':
    case 'spark':
    case 'answer':
    case 'lantern': {
      const f = value || hz(harmony(score, 0)[kind === 'spark' ? 3 : 2] + 12)
      const bell = kind === 'chime'
      if (kind === 'lantern') hit('click', 0.126, 0.78)
      else if (kind === 'glass') hit(place === 'rain-bell' ? 'cup' : 'glass', 0.107, 1.23, 0, 0.13)
      else if (bell)
        hit(forge ? 'anvil' : 'bell', forge ? 0.19 : 0.073, forge ? 0.76 : 1.14, 0, 0.36)
      else if (kind === 'answer') hit(under ? 'bubbles' : 'roll', 0.129, 1.21)
      // The bells of the village feast follow each other closely and ring into one another.
      ring(
        f,
        bell && place === 'unseen-village' ? 0.052 : 0.093,
        bell ? 4.8 : 2.24,
        bell ? [1, 1.004, 2.72, 4.16, 5.42] : [1, 2.011, 3.982, 6.21],
      )
      if (kind === 'spark' || bright || kind === 'answer') {
        p.play('harp', midi(f), t + 0.064, 1.71, 0.169, x)
        p.tone(t + 0.159, f * 2, 0.024, 1.71, -x)
      }
      break
    }
    case 'voice':
    case 'kingfisher':
      call(p, place, value || 732, t, x)
      if (kind === 'kingfisher') hit('fabric', 0.139, 1.91)
      break
    case 'water':
    case 'splash':
    case 'boat':
      if (kind === 'boat') hit('hinge', 0.178, 0.97)
      hit(
        under ? 'bubbles' : 'splash',
        under ? 0.27 : 0.279,
        under ? 0.67 : 1.07,
        0.008,
        under ? 1.89 : 0.8,
      )
      p.air(t, under ? 297 : 846, under ? 113 : 341, 0.74, 0.107 * strength, x, 0.059)
      for (let i = 0; i < 6; i++) {
        const f = (under ? 213 : 486) * (0.76 + Math.random())
        p.tone(t + Math.random() * 0.29, f, 0.011 * strength, 0.17, x, 0.008, [0.81, 1.14, 1.53])
      }
      break
    case 'foot':
      if (place === 'paper-harbour') {
        hit('paper', 0.27, 1.76, 0, 0.1)
        hit('pin', 0.15, 1.38, 0.006)
        break
      }
      if (place === 'arcades-of-elsewhere') {
        // Claws on stone. It has rained in the third world and snowed in the fourth.
        if (value === 3) hit('snow', 0.15, 1.34, 0, 0.16)
        else if (value === 2) hit('splash', 0.055, 1.72, 0, 0.14)
        hit('click', value === 3 ? 0.03 : 0.085, 0.66, 0, 0.07)
        break
      }
      hit(
        place === 'saffron-sphinx' || place === 'silent-violin'
          ? 'sand'
          : place === 'ivory-fjord'
            ? 'snow'
            : place === 'last-meridian'
              ? 'rock'
              : turf
                ? 'felt'
                : 'step',
        turf ? 0.17 : 0.283,
        turf ? 1.3 : 0.89,
      )
      if (place === 'sunloom') hit('board', 0.211, 1.12, 0.061)
      break
    case 'leaf':
      hit(place === 'ivory-fjord' ? 'snow' : 'fabric', 0.19, 0.69)
      p.air(t, 2377, 487, 1.32, 0.126, x, 0.179)
      break
    case 'flap':
      for (let i = 0; i < (bright ? 3 : 2); i++)
        hit(
          i % 2 ? 'fabric' : 'swish',
          bright ? 0.229 : 0.134,
          bright ? 0.65 : 1.48,
          i * (bright ? 0.31 : 0.14),
          0.48,
          i % 2 ? -x : x,
        )
      if (bright) hit('felt', 0.233, 0.72, 0.062)
      break
    case 'cloth':
      hit('fabric', 0.257, 0.78)
      break
    case 'page':
      hit('paper', 0.28, 0.92)
      break
    case 'cover':
      // Two halves of a big book meet, and the air between them gets out.
      hit('felt', 0.36 * value, 0.52)
      hit('board', 0.21 * value, 0.61, 0.012)
      hit('paper', 0.08 + 0.13 * value, 0.7, 0.03, 0.2)
      p.air(t, 420, 120, 0.9, 0.16 * value, x, 0.03)
      break
    case 'spread':
      hit('fabric', 0.27 * value, 0.66)
      hit('paper', 0.1 + 0.2 * value, 1.12, 0.05, 0.3)
      hit('page', 0.05 + 0.15 * value, 1.24, 0.11, 0.3)
      break
    case 'shuttle':
      if (turf) {
        // A whole night runs back: wind that turns round, and a string that unwinds.
        p.air(t, 420, 2700, 1.75, 0.12 * strength, x, 0.85)
        for (const [i, n] of [81, 79, 77, 74, 72, 69, 67, 65, 62].entries())
          p.play(
            'harp',
            n,
            t + 0.1 + 1.5 * (i / 8) ** 0.8,
            1.2,
            0.09 + 0.008 * i,
            x - 0.3 + 0.07 * i,
          )
        break
      }
      hit('swish', 0.241, 1.29)
      hit('board', 0.24, 1.27, 0.16)
      break
    case 'snip':
      hit('click', 0.36, 1.41)
      hit('metal', 0.18, 1.73, 0.066)
      break
    case 'steam':
    case 'valve':
      if (kind === 'valve') hit('bolt', 0.31, 0.86)
      p.air(t, 3674, 982, 1.33, 0.163, x, 0.106)
      break
    case 'lamp':
    case 'ignition':
      hit('click', 0.274, 1.24)
      if (kind === 'ignition') {
        hit('brush', 0.199, 0.57, 0.042)
        p.air(t + 0.037, 547, 173, 1, 0.31, x, 0.061)
      } else p.air(t + 0.032, 3121, 773, 0.46, 0.142, x)
      break
    case 'turn':
    case 'globe':
    case 'telescope':
    case 'gear':
      hit(deep ? 'stone' : under ? 'bubbles' : 'cog', 0.216, deep ? 0.77 : 1.19, 0, 0.393)
      hit('bolt', 0.174, 0.812, 0.173)
      if (kind === 'globe' || kind === 'telescope')
        p.play('harp', kind === 'globe' ? 69 : 78, t + 0.096, 1.85, 0.21, x)
      if (under || forge) hit('chain', 0.23, 0.75, 0, 0.66)
      break
    case 'brass':
    case 'strike':
      hit(deep ? 'iron' : forge ? 'anvil' : 'metal', 0.343, forge ? 0.694 : bright ? 1.14 : 0.839)
      hit(kind === 'strike' ? 'felt' : 'pin', 0.24, 0.68, 0.031)
      ring(value || hz(harmony(score, 0)[2]), 0.062, 1.07, [1, 2.72, 4.2])
      break
    case 'clock':
      hit('cog', 0.23, 1.38, 0, 0.32)
      hit('bell', 0.145, 1.43, 0.23)
      break
    case 'wood':
      hit('oak', 0.31, 0.8)
      hit('hinge', 0.146, 0.96, 0.024)
      break
    case 'tap':
      hit(
        deep ? 'rock' : bright ? 'glass' : place === 'last-meridian' ? 'click' : 'pin',
        0.247,
        bright ? 0.87 : 1.12,
      )
      if (value) ring(value, 0.063, 0.33, [1, 2.69])
      break
    case 'blade':
      // A foreleg as thin as porcelain: the air, a clean edge, and a ring that stays.
      hit('swish', 0.17, 2.1, 0, 0.16)
      hit('glass', 0.13, 1.72, 0.035, 0.1)
      hit('click', 0.2, 1.93, 0.038, 0.08)
      ring(2350, 0.043, 0.92, [1, 1.51, 2.41, 3.3], 0.036)
      break
    case 'fall': {
      // The more hangs by the cut stem, the deeper the sigh of it.
      const much = Math.min(1, value / 5)
      hit('fabric', 0.13 + 0.12 * much, 0.88 - 0.3 * much, 0.02)
      if (much > 0.3) hit('brush', 0.05 + 0.1 * much, 0.71, 0.12)
      p.air(
        t + 0.03,
        1500 - 700 * much,
        260,
        0.55 + 0.5 * much,
        (0.07 + 0.1 * much) * strength,
        x,
        0.12,
      )
      break
    }
    case 'plunge': {
      // Leaves on a pond. Slow ones only lie down on it.
      const deepness = Math.min(1, value / 6)
      hit('splash', 0.03 + 0.11 * deepness, 1.05 - 0.38 * deepness, 0, 0.3 + 0.6 * deepness)
      hit('felt', 0.04 + 0.13 * deepness, 0.62, 0.004)
      p.air(t, 620, 150, 0.35 + 0.4 * deepness, (0.02 + 0.06 * deepness) * strength, x, 0.03)
      for (let i = 0; i < 4; i++)
        p.tone(
          t + 0.12 + Math.random() * 0.5,
          420 + 500 * Math.random(),
          0.009 * strength,
          0.15,
          x,
          0.008,
          [0.8, 1.2, 1.5],
        )
      break
    }
    case 'leap':
      hit('felt', 0.1, 1.3)
      hit('fabric', 0.09, 1.86, 0.03, 0.2)
      p.air(t + 0.02, 640, 1900, 0.34, 0.12 * strength, x, 0.14)
      break
    case 'land':
      hit('felt', 0.19, 0.93)
      hit('splash', 0.075, 0.8, 0.03)
      break
    case 'curtsy':
      hit('fabric', 0.1, 1.12)
      hit('hinge', 0.026, 1.9, 0.12, 0.3)
      ring(1175, 0.027, 0.8, [1, 2.02, 3.1], 0.3)
      break
    case 'gate':
      hit('hinge', 0.12, 0.52)
      hit('leather', 0.09, 0.6, 0.4)
      hit('glass', 0.05, 0.86, 0.62, 0.2)
      p.air(t + 0.15, 380, 1150, 1.7, 0.1 * strength, x, 0.6)
      break
    case 'grow':
      // One thorn creaks. A whole garden rustles and stretches.
      if (value) {
        hit('hinge', 0.06, 1.62, 0, 0.5)
        p.tone(t, 392, 0.035 * strength, 0.9, x, 0.3, [0.75, 0.9, 1.12, 1.5])
        break
      }
      hit('fabric', 0.1, 0.74)
      hit('brush', 0.075, 1.16, 0.14)
      p.air(t, 330, 1900, 1.05, 0.12 * strength, x, 0.5)
      for (let i = 0; i < 7; i++)
        p.tone(
          t + 0.12 * i,
          294 * [1, 1.2, 1.5, 1.8, 2, 2.4, 3][i]!,
          0.017 * strength,
          0.34,
          x,
          0.05,
          [0.94, 1, 1],
        )
      break
    case 'slip':
      hit('metal', 0.19, 1.94, 0, 0.1)
      hit('click', 0.2, 1.68, 0.045)
      hit('leather', 0.08, 1.7, 0.02)
      break
    case 'lay':
      hit('oak', 0.15, 1.22)
      hit('cup', 0.07, 1.4, 0.02, 0.4)
      hit('leather', 0.07, 1.1, 0.11)
      break
    case 'heal':
      // From pane to pane, away through the house.
      for (let i = 0; i < 14; i++) {
        const wait = 0.095 * i + 0.05 * Math.random()
        const f = 587 * [1, 1.25, 1.5, 2, 2.5, 3, 4][(i + 2 * value) % 7]!
        hit(
          'glass',
          0.055 * (1 - i / 20),
          1.5 + 0.05 * i,
          wait,
          0.09,
          x + (i % 2 ? 0.05 : -0.05) * i,
        )
        p.tone(t + wait, f, 0.026 * strength, 1.7, x, 0.01)
      }
      break
    case 'flutter':
      for (let i = 0; i < 9; i++)
        hit(
          'fabric',
          0.052 * (1 - i / 14),
          2 + 0.3 * Math.random(),
          0.07 * i + 0.04 * Math.random(),
          0.09,
          x * (1 - i / 5),
        )
      break
    // A long stroke on the violin, the ghost of one, and a note that breaks.
    case 'bow':
      p.play(
        place === 'silent-violin' ? 'solo' : 'horn',
        midi(value),
        t + 0.03,
        2.9,
        0.2,
        x * 0.5,
        true,
      )
      p.air(t, 2600, 1900, 0.9, 0.022, x, 0.2)
      break
    case 'overtone':
      p.play(place === 'silent-violin' ? 'violin' : 'horn', midi(value), t, 2, 0.105, x * 0.5, true)
      p.tone(t, value * 2, 0.016, 1.9, x, 0.5, [0.998, 1, 1.003, 1])
      break
    case 'snap':
      hit('hinge', 0.1, 1.7, 0, 0.22)
      p.air(t, 3100, 700, 0.34, 0.09, x, 0.012)
      for (const [i, r] of [1, 2.01, 3.02].entries())
        p.tone(t, value * r, 0.052 / (1 + i), 0.62, x, 0.012, [1, 1.05, 0.97, 0.8, 0.62])
      break
    case 'sand':
      hit('sand', 0.11 + 0.14 * value, 0.9, 0, 1.1)
      break
    case 'thunder':
      hit('felt', 0.167, 0.43)
      p.air(t, 127, 48, 2.64, 0.531, x, 0.32)
      break
    case 'giant':
      // Something as big as a house comes to rest: a soft blow that is felt more
      // than heard, the ground below it, and then everything that was loose.
      hit('felt', 0.62 * value, 0.4)
      hit('stone', 0.2 * value, 0.42, 0.016)
      p.tone(t, 58, 0.34 * value * strength, 1.25, x, 0.012, [1.5, 1, 0.82, 0.74])
      p.air(t, 210, 62, 1.5, 0.5 * value * strength, x, 0.02)
      hit('sand', 0.13 * value, 0.62, 0.14)
      for (let i = 0; i < 4; i++)
        hit('rock', 0.05 * value, 0.8 + 0.5 * Math.random(), 0.2 + 0.17 * i + 0.1 * Math.random())
      break
    case 'loft':
      // It comes free of the ground and takes the air with it.
      hit('leather', 0.2 * value, 0.52)
      p.air(t, 96, 620, 1.25, 0.34 * value * strength, x, 0.5)
      hit('sand', 0.08 * value, 0.8, 0.1)
      break
    case 'loom':
      p.air(t, 540, 120, 1.15, 0.3 * strength, x, 0.62)
      p.air(t + 0.2, 1500, 320, 0.9, 0.09 * strength, -x, 0.5)
      break
    case 'pour':
      // As much water as a lake holds, from as high as a tree.
      p.air(t, 380, 620, 3.9, 0.3 * strength, x, 0.5)
      p.air(t + 0.3, 1900, 1100, 3.4, 0.1 * strength, x * 0.4, 0.7)
      for (let i = 0; i < 6; i++)
        hit(
          i % 2 ? 'bubbles' : 'splash',
          0.15,
          0.56 + 0.05 * i,
          0.25 + 0.55 * i,
          1.6,
          i % 2 ? -x : x,
        )
      break
    case 'haul':
      // A chain snaps taut, the planks groan, and the bell on board rings by itself.
      hit('chain', 0.34 * value, 0.82, 0, 0.7)
      hit('oak', 0.2 * value, 0.55, 0.03)
      hit('splash', 0.09 * value, 0.8, 0.08)
      for (const [i, wait] of [0.11, 0.42, 0.8].entries())
        hit('bell', (0.075 - 0.022 * i) * value, 1.62, wait, 0.55)
      break
    case 'tide': {
      // Another world pours in: a breath that swells and runs out, and the
      // colour of whatever has arrived.
      p.air(t, 260, 150, 1.5, 0.3 * strength, x, 0.42)
      p.air(t + 0.18, 1350 + 420 * value, 700, 1.25, 0.075 * strength, -x, 0.5)
      hit('felt', 0.16, 0.46, 0.05)
      const [voice, ...notes] = (
        [
          ['harp', 57, 64, 69],
          ['harp', 61, 69, 76],
          ['horn', 41, 48],
          ['glock', 83, 88, 95],
          ['horn', 45, 52],
        ] as const
      )[value]!
      notes.forEach((n, i) =>
        p.play(voice, n, t + 0.34 + 0.09 * i, 2.1, 0.105 * strength, x * 0.5 + 0.2 * (i - 1)),
      )
      if (value === 2) p.air(t + 0.5, 118, 46, 2.2, 0.32, x, 0.5)
      break
    }
    case 'knock':
      if (value) {
        // A light against the stone over its head.
        hit('glass', 0.2, 0.82, 0, 0.3)
        hit('stone', 0.24, 1.3, 0.012, 0.3)
        ring(1244, 0.06, 1.5, [1, 2.76, 5.4])
      } else {
        hit('rock', 0.23, 0.8, 0, 0.25)
        hit('felt', 0.24, 0.72, 0.01)
        hit('sand', 0.07, 1.2, 0.14, 0.5)
      }
  }
}
