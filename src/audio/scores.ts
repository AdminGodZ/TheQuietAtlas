import type { Part } from './performance'
import type { Field, Instrument } from './players'
import { score as paper } from '../levels/paper-harbour/score.ts'
import { score as unseen } from '../levels/unseen-village/score.ts'
import { score as maker } from '../levels/modelmakers-isle/score.ts'
import { score as violin } from '../levels/silent-violin/score.ts'
import { score as hare } from '../levels/hare-hill/score.ts'
import { score as cliffs } from '../levels/whistling-cliffs/score.ts'
import { score as arcades } from '../levels/arcades-of-elsewhere/score.ts'
import { score as mantis } from '../levels/mantis-court/score.ts'
import { score as lamps } from '../levels/thousand-lamps/score.ts'
import { score as shore } from '../levels/fourth-shore/score.ts'

// Four pitches per harmony, low to high. A part can use just a single pitch,
// invert a voicing, or leave it silent for an unaccompanied passage.
const chords = {
  C: [36, 55, 64, 71],
  C9: [36, 52, 62, 67],
  Cs: [36, 55, 60, 65],
  Cm: [36, 55, 63, 70],
  D: [38, 57, 66, 73],
  D9: [38, 54, 64, 69],
  Ds: [38, 57, 62, 67],
  Dm: [38, 53, 60, 69],
  Dm9: [38, 57, 65, 76],
  Eb: [39, 55, 62, 70],
  Em: [40, 55, 62, 71],
  Em9: [40, 59, 67, 78],
  F: [41, 57, 64, 72],
  F9: [41, 53, 60, 67],
  Fm: [41, 56, 63, 72],
  Fis: [42, 57, 64, 73],
  G: [31, 55, 62, 71],
  G9: [31, 59, 62, 69],
  Gm: [31, 53, 62, 70],
  Ab: [32, 51, 60, 67],
  A: [33, 55, 61, 69],
  As: [33, 52, 62, 69],
  Am: [33, 52, 60, 67],
  Am9: [33, 55, 64, 71],
  Bb: [34, 53, 62, 69],
  Bbs: [34, 53, 60, 65],
  Bm: [35, 54, 62, 69],
  Phrygian: [38, 57, 63, 69],
  D5: [38, 45, 62, 69],
  A5: [33, 52, 57, 76],
  B5: [35, 54, 59, 66],
  G6: [31, 50, 59, 64],
  Fsharp: [30, 49, 58, 64],
  Eb6: [39, 55, 60, 70],
  Bb7: [34, 53, 62, 68],
  G7: [31, 53, 59, 67],
  Db: [37, 53, 60, 68],
  C5: [36, 43, 60, 67],
  E5: [40, 47, 59, 64],
  F5: [41, 48, 60, 65],
  Ab5: [32, 51, 56, 63],
  Dflat5: [37, 44, 61, 68],
  Edim: [40, 55, 61, 70],
  Eflat9: [39, 55, 65, 70],
  Aflat9: [32, 51, 60, 70],
  Cmin9: [36, 51, 58, 62],
  Fmin9: [41, 56, 63, 67],
  A6: [33, 52, 61, 66],
  E9: [40, 56, 63, 66],
  Cism: [37, 52, 59, 68],
  Fism: [30, 49, 57, 64],
  B7: [35, 54, 63, 69],
  D7: [38, 54, 60, 69],
} as const

export interface Score {
  seconds: number // per measure
  beats: number
  entry: number // seconds of local ambience before the first downbeat
  space: number
  field: [recording: Field, rate: number, level: number, start?: number][]
  bars: [keyof typeof chords, ...number[]][]
  form: string[]
  arrange: (part: Part) => void
  coda: [instrument: Instrument, pitch: number, delay: number, seconds: number, level: number][]
}

// The named sections each play through the written bars once. Melody pitches
// are MIDI notes, 0 is a rest, -1 holds the previous note another subdivision.
export const scores = {
  // The full piano, strings and moving harp accompaniment belong to the observatory.
  observatory: {
    seconds: 3.8,
    beats: 4,
    entry: 0.38,
    space: 0.39,
    field: [
      ['stream', 0.86, 0.029],
      ['summer-night', 0.81, 0.009],
    ],
    bars: [
      ['D9', 69, 78, 76],
      ['G', 74, 71],
      ['Bm', 66, 69, 74, 76],
      ['As', 69, 0],
      ['G9', 67, 74, 81],
      ['D', 78, 76, 73, 74],
      ['Em', 71, 67, 64],
      ['As', 69, 0, 64, 66],
      ['Bm', 69, 78, 81],
      ['Fis', 76, 73],
      ['G', 74, 71, 67],
      ['D9', 66, 0, 64, 0],
    ],
    form: ['piano', 'horn', 'orbit', 'piano', 'full', 'orbit'],
    arrange({ section, root, low, mid, high, play, line, lead }) {
      if (section !== 'orbit') {
        play('cello', root, 0, 4.2, 0.15, 0.24, true)
        play('violin', mid, 0.14, 4, 0.091, -0.45, true)
        lead(section === 'horn' ? 'horn' : 'piano', 0.172, 1.33)
      }
      if (section === 'full') play('horn', low, 0.4, 3.6, 0.14)
      line('harp', [low, mid, high, 0, low + 12, high, mid, 0], section === 'orbit' ? 0.146 : 0.083, 3.7)
    },
    coda: [
      ['piano', 62, 0, 3, 0.31],
      ['harp', 69, 0.24, 2, 0.3],
    ],
  },
  // A tiny plucked trio turning a page in the middle of each bar.
  atlas: {
    seconds: 3.35,
    beats: 6,
    entry: 0.38,
    space: 0.23,
    field: [['wind', 0.68, 0.018]],
    bars: [
      ['G', 62, 71, 69, 67],
      ['C9', 64, 0, 62],
      ['Em', 59, 64, 67],
      ['D9', 66, 0],
      ['C', 64, 67, 71, 76],
      ['G9', 74, 71, 69],
      ['Am', 67, 64, 60],
      ['Ds', 62, 0, 57, 0],
    ],
    form: ['pages', 'reeds', 'margin', 'duet'],
    arrange({ bar, section, low, mid, high, lead, play }) {
      if (section !== 'margin') lead(section === 'reeds' ? 'clarinet' : 'harp', 0.186, 1.38)
      play('pizz', low, 1, 0.86, 0.144)
      play('pizz', mid, 3, 0.83, 0.126)
      if (bar % 2 === 0) play('pizz', high, 4.5, 0.65, 0.088)
      if (section === 'duet' || section === 'margin') play('clarinet', low, 2.5, 2.9, 0.114)
    },
    coda: [
      ['pizz', 67, 0, 0.7, 0.21],
      ['harp', 71, 0.23, 2, 0.21],
    ],
  },
  // Still Water. A breath across the lake, answered by a low wooden bar.
  // Keep the D pentatonic pitches of the lanterns, with no string bed.
  'still-water': {
    seconds: 4.95,
    beats: 4,
    entry: 0.94,
    space: 0.32,
    field: [['birds', 0.91, 0.022]],
    bars: [
      ['B5', 71, -1, -1, 69, 66, -1, 0, 0],
      ['A5', 64, -1, 0, 0],
      ['D5', 0, 62, 66, -1, 69, -1],
      ['Ds', 74, -1, 0, 0],
      ['Bm', 71, -1, 66, 69, 0],
      ['E5', 64, -1, -1, 0],
      ['As', 0, 69, 71, 76, -1, 74, -1, 0],
      ['D5', 69, 66, 62, -1, 0, 0],
      ['B5', 59, -1, 62, 66, -1, 0],
      ['A5', 64, 62, 0, 0],
    ],
    form: ['water', 'reflection', 'shore', 'water', 'mist'],
    arrange({ bar, section, root, low, mid, lead, play }) {
      if (section !== 'shore' && !(section === 'mist' && bar % 2)) lead('flute', 0.189, 1.09)
      if (section === 'shore') lead('marimba', 0.196, 1.7, -12)
      if (bar % 2 === 0 || section === 'reflection') play('marimba', root + 12, 1.54, 1.66, 0.204, 0.26)
      if (section === 'reflection' || section === 'shore')
        play('clarinet', low, 2.21, 1.43, 0.125, 0.33, true)
      if (bar % 3 === 1) play('marimba', mid, 3.27, 1.32, 0.124, -0.42)
    },
    coda: [
      ['marimba', 50, 0, 2, 0.35],
      ['flute', 69, 0.16, 1.47, 0.28],
      ['marimba', 66, 0.5, 2, 0.32],
      ['flute', 74, 1.49, 2.3, 0.29],
    ],
  },
  // The Blossom Line. A two-beat locomotive with a short offbeat bow stroke.
  'blossom-line': {
    seconds: 2.05,
    beats: 4,
    entry: 0.39,
    space: 0.22,
    field: [
      ['birds', 1.16, 0.023],
      ['stream', 1.14, 0.028, 0.51],
    ],
    bars: [
      ['G', 71, -1, 74, 79, 78, 74],
      ['D7', 69, 74, 72, 69],
      ['G6', 67, 71, 74, -1],
      ['C9', 76, 0, 74, 72],
      ['Am', 69, 72, 76, 79],
      ['D7', 78, 81, 78, 74],
      ['Bm', 71, -1, 69, 66],
      ['Em', 67, -1, 0, 64],
      ['C', 64, 67, 72, 71],
      ['Am', 69, -1, 72, 76],
      ['D7', 74, 72, 69, 66],
      ['G', 67, -1, -1, 0],
    ],
    form: ['depart', 'bridge', 'run', 'station', 'run', 'whistle', 'station'],
    arrange({ bar, section, root, low, mid, high, lead, line, play, hit }) {
      if (section !== 'station') {
        line('pluck', [root, 0, low, 0], 0.19, 0.93)
        line('spiccato', [0, mid, 0, high], 0.149, 0.67)
        hit('brush', 0, 0.065, 0.96, -0.33)
        hit('brush', 2, 0.052, 1.13, 0.24)
        if (section === 'run') play('spiccato', low, 3.5, 0.46, 0.137)
      }
      if (section !== 'bridge') lead(section === 'whistle' ? 'flute' : 'clarinet', 0.209, 0.8)
      if (section === 'bridge' || section === 'station')
        line('pizz', [mid, high, low, bar % 2 ? 0 : mid], 0.172, 0.82)
    },
    coda: [
      ['pluck', 43, 0, 1.32, 0.33],
      ['spiccato', 59, 0.16, 0.5, 0.28],
      ['clarinet', 74, 0.34, 0.53, 0.32],
      ['flute', 79, 0.82, 1.7, 0.32],
    ],
  },
  // Winter Quarters. Isolated glints above soft, backwards piano swells.
  'winter-quarters': {
    seconds: 5.2,
    beats: 5,
    entry: 0.7,
    space: 0.45,
    field: [
      ['wind', 0.79, 0.047],
      ['fireplace', 1.16, 0.016],
    ],
    bars: [
      ['B5', 83, 0, 0, 78, 0],
      ['Fis', 0, 81, 0],
      ['D9', 76, 78, 0, 0, 0],
      ['A5', 0, 0, 76, 0],
      ['E5', 71, 0, 0, 78, 83],
      ['G6', 88, 0, 83, 0],
      ['B5', 0, 78, 0, 71, 0],
      ['Fsharp', 82, 0, 0, 0],
    ],
    form: ['ice', 'light', 'embers', 'sky', 'ice'],
    arrange({ section, bar, root, low, mid, high, lead, play }) {
      play('swell', section === 'embers' ? low : mid, 0, 2.18, 0.217, 0.35)
      if (section !== 'embers') lead('glock', 0.177, 2.6)
      if (section === 'sky' || section === 'light') play('swell', high, 2.15, 2.4, 0.144, -0.48)
      if (section === 'embers' || bar % 2 === 0) play('tremolo', root + 12, 1.42, 2.95, 0.142, -0.26, true)
      if (section === 'sky' && bar % 2) play('glock', mid + 24, 4.26, 2, 0.092, -0.37)
    },
    coda: [
      ['swell', 59, 0, 2.3, 0.19],
      ['glock', 78, 0.51, 2.7, 0.13],
      ['glock', 83, 1.95, 2.5, 0.157],
    ],
  },
  // A theatre waltz in E flat. The violin takes a breath before the third beat.
  'velvet-tide': {
    seconds: 2.51,
    beats: 3,
    entry: 0.46,
    space: 0.31,
    field: [['boat', 0.83, 0.033]],
    bars: [
      ['Eb6', 70, -1, 74, 75, 79, -1],
      ['Bb7', 77, -1, 74],
      ['Cm', 75, 72, 67],
      ['G7', 71, -1, 0],
      ['Ab', 72, -1, 75, 80, 79, 75],
      ['Eb', 70, -1, 67],
      ['Fm', 68, 72, 77],
      ['Bb7', 74, 70, 68],
      ['Eb6', 67, 70, 72],
      ['Ab', 75, 72, 68],
      ['Bb7', 65, 68, 74],
      ['Eb', 75, -1, 0],
    ],
    form: ['stage', 'salon', 'curtain', 'bow', 'duet', 'salon'],
    arrange({ section, bar, root, low, mid, high, lead, play }) {
      const salon = section === 'salon'
      play('pluck', root, 0, 1.32, 0.176)
      for (const beat of [1, 2]) {
        play('piano', low, beat, 0.81, 0.106)
        play('piano', mid, beat + 0.024, 0.76, 0.092)
      }
      if (section !== 'curtain') lead(salon ? 'piano' : 'solo', 0.195, salon ? 1.36 : 1.03)
      if (section === 'duet' || section === 'curtain')
        play('bassoon', bar % 2 ? mid : high - 12, 0.34, 2.46, 0.148)
      if (section === 'bow') play('piano', high, 2.56, 0.61, 0.099)
    },
    coda: [
      ['pluck', 39, 0, 1.2, 0.3],
      ['solo', 70, 0, 0.65, 0.28],
      ['piano', 67, 0.43, 2, 0.28],
      ['solo', 75, 0.56, 2.23, 0.3],
      ['piano', 75, 1.29, 2.1, 0.26],
    ],
  },
  // The Porcelain Spring. Grace notes and paired plucks over the clack of bamboo.
  'porcelain-spring': {
    seconds: 4.13,
    beats: 6,
    entry: 0.53,
    space: 0.29,
    field: [
      ['stream', 1.34, 0.038, 0.21],
      ['birds', 0.73, 0.018],
    ],
    bars: [
      ['A6', 73, 76, -1, 81, 0, 76],
      ['E9', 78, -1, 71, 0],
      ['Fism', 69, 73, 76, 78, -1, 0],
      ['Cism', 76, 73, 68, -1],
      ['A6', 69, 71, 73, -1, 76, 0],
      ['Fism', 78, 81, 85, 81, 78, 0],
      ['E9', 76, 71, 68, -1, 0, 71],
      ['A6', 73, 69, -1, 0],
    ],
    form: ['pool', 'bamboo', 'pool', 'garden', 'rain', 'garden'],
    arrange({ section, bar, root, mid, high, lead, play, hit }) {
      if (section !== 'rain') lead('harp', 0.182, 1.85)
      if (bar % 2 === 0) hit('block', 2.88, 0.073, 1.31, -0.3)
      play('pluck', root + 12, 0.04, 1.28, 0.13, -0.34)
      if (section !== 'pool') {
        play('xylo', mid + 12, 1.52, 0.61, 0.116, 0.12)
        play('xylo', high + 12, 4.76, 0.7, 0.107, -0.4)
      }
      if (section !== 'bamboo') {
        play('harp', mid - 1, 3.85, 0.14, 0.102, -0.46)
        play('harp', mid, 4, 1.85, 0.126, -0.46)
      }
    },
    coda: [
      ['pluck', 45, 0, 1, 0.25],
      ['harp', 61, 0.13, 2, 0.29],
      ['harp', 64, 0.21, 2, 0.29],
      ['harp', 69, 0.31, 2, 0.32],
      ['xylo', 81, 0.94, 1, 0.223],
    ],
  },
  // Mooncap Hollow. Small steps in groups of three and two, with a bassoon underneath.
  'mooncap-hollow': {
    seconds: 3.14,
    beats: 5,
    entry: 0.58,
    space: 0.41,
    field: [
      ['summer-night', 0.71, 0.018, 0.31],
      ['stream', 0.61, 0.021],
    ],
    bars: [
      ['Em9', 52, 55, 59, 0, 54],
      ['C', 48, -1, 55, 59, 0],
      ['Am9', 52, 0, 48, 55, 59],
      ['B7', 54, 51, -1, 0, 47],
      ['Em', 52, 0, 59, 64, 62],
      ['G6', 59, 55, -1, 50, 0],
      ['C9', 48, 55, 52, 0, 50],
      ['B7', 47, -1, 51, 54, 0],
    ],
    form: ['burrow', 'spores', 'dance', 'burrow', 'dew', 'dance'],
    arrange({ section, bar, low, mid, high, lead, play }) {
      if (section !== 'dew')
        lead(section === 'spores' ? 'pizz' : 'bassoon', 0.211, 0.69, section === 'spores' ? 12 : 0)
      play('glock', high + 12, 0.48, 2.4, 0.157, 0.55)
      if (bar % 2 || section === 'dance') play('glock', mid + 12, 3.48, 2.22, 0.131, -0.54)
      if (section !== 'spores' && section !== 'dew') {
        play('pizz', low, 2, 0.65, 0.159)
        play('pizz', mid, 3, 0.71, 0.176)
      }
      if (section === 'dance' || section === 'dew') play('pizz', high, 4.5, 0.47, 0.136, 0.26)
    },
    coda: [
      ['bassoon', 52, 0, 0.6, 0.27],
      ['pizz', 59, 0.27, 0.61, 0.31],
      ['pizz', 67, 0.4, 0.66, 0.27],
      ['glock', 83, 0.53, 2, 0.22],
      ['glock', 88, 0.93, 2.53, 0.19],
    ],
  },
  // The Sunloom. The two wooden parts pass the rhythm between the stereo channels.
  sunloom: {
    seconds: 2.83,
    beats: 8,
    entry: 0.36,
    space: 0.18,
    field: [
      ['birds', 1.02, 0.029],
      ['wind', 1.4, 0.018],
    ],
    bars: [
      ['C9', 64, 67, 72, 0],
      ['G7', 71, 69, 67],
      ['Am', 64, 69, 72, 76],
      ['F', 76, 72, 0],
      ['Dm', 69, 65, 62],
      ['Em', 64, 67, 71, 74],
      ['F9', 72, 69, 67],
      ['C', 64, 0, 60, 0],
    ],
    form: ['weft', 'terrace', 'warp', 'reel', 'weft', 'warp', 'terrace'],
    arrange({ bar, section, root, low, mid, high, line, lead, hit }) {
      if (section !== 'warp') line('pluck', [root + 12, 0, mid, 0, 0, low, 0, mid], 0.189, 1.33, 0, -0.44)
      if (section !== 'terrace')
        line('xylo', [0, high, 0, mid + 12, high, 0, bar % 2 ? mid : 0, 0], 0.15, 1.08, 0, 0.43)
      if (section !== 'weft') lead('clarinet', 0.19, 0.84)
      if (section === 'reel' || section === 'weft') {
        hit('block', 0, 0.064, 0.82, -0.32)
        hit('block', 3, 0.057, 1.23, 0.42)
        hit('brush', 6, 0.058)
      }
    },
    coda: [
      ['pluck', 48, 0, 1.42, 0.32],
      ['xylo', 67, 0.17, 0.79, 0.214],
      ['pluck', 64, 0.32, 1.5, 0.29],
      ['xylo', 72, 0.51, 0.75, 0.241],
      ['clarinet', 72, 0.66, 1.72, 0.29],
    ],
  },
  // The Sounding Deep. An organ chorale low in the shell, with spaces
  // between breaths so the movable wires and keyboard have the foreground.
  'sounding-deep': {
    seconds: 5.54,
    beats: 4,
    entry: 0.84,
    space: 0.54,
    field: [
      ['boat', 0.63, 0.036, 0.32],
      ['wind', 0.57, 0.021],
    ],
    bars: [
      ['Dm9', 53, -1, 57, 0],
      ['Bb', 62, -1, 0],
      ['F9', 60, 53, -1],
      ['Cs', 55, -1, 0, 0],
      ['Gm', 58, 62, 65, 0],
      ['Dm', 57, 53, 0],
      ['Bbs', 53, 48],
      ['As', 52, -1, 0, 0],
    ],
    form: ['pipes', 'tide', 'choir', 'breath', 'tide'],
    arrange({ bar, section, root, low, mid, lead, play }) {
      if (section !== 'breath') {
        play('organ', root, 0, 2.96, 0.158, 0.01, true)
        play('organ', low, 0.11, 2.67, 0.116, -0.4, true)
      }
      if (section === 'choir' || section === 'pipes') lead('organ', 0.152, 1.09)
      else if (section === 'tide' || bar % 2) play('bassoon', mid - 12, 1.24, 2.14, 0.19, 0.24, true)
      if (section === 'choir') play('organ', mid, 2.54, 1.31, 0.097, 0.47, true)
    },
    coda: [
      ['organ', 38, 0, 4, 0.263],
      ['organ', 45, 0.11, 3.8, 0.21],
      ['organ', 53, 0.24, 3.59, 0.17],
      ['bassoon', 57, 0.8, 2, 0.23],
      ['organ', 62, 1.06, 3, 0.24],
    ],
  },
  // The Ember Archive. A furnace pulse in 2 + 2 + 3, interrupted by the hammer.
  'ember-archive': {
    seconds: 3.22,
    beats: 7,
    entry: 0.42,
    space: 0.44,
    field: [
      ['fireplace', 0.63, 0.066],
      ['wind', 0.42, 0.031],
    ],
    bars: [
      ['C5', 48, -1, 55, -1, 0, 48, 0],
      ['Db', 53, 49, 48, 0],
      ['Cm', 51, 55, 60, -1],
      ['Gm', 58, 55, -1, 0],
      ['Fm', 53, 56, 60, 63],
      ['Ab5', 63, 56, 0],
      ['Dflat5', 56, 49, 0, 56, 0],
      ['C5', 55, 48, -1, 0],
    ],
    form: ['forge', 'embers', 'iron', 'anvil', 'embers', 'anvil'],
    arrange({ bar, section, root, low, mid, lead, line, play, hit }) {
      if (section !== 'embers') {
        hit('felt', 0, 0.208, 0.71)
        hit('hand', 2, 0.12, 1.14, 0.21)
        hit('hand', 4, 0.147, 0.81, -0.29)
        if (bar % 2 === 0) hit('anvil', 5.5, 0.042, 0.62, 0.43)
      }
      if (section !== 'iron') lead('mutedHorn', 0.185, 0.92)
      if (section === 'forge' || section === 'anvil') play('bass', root, 0, 5.4, 0.185, 0.06, true)
      if (section !== 'forge') play('tremolo', low, 1.68, 5.12, 0.153, 0.37, true)
      if (section === 'anvil' || section === 'iron')
        line('spiccato', [root + 12, 0, mid, 0, low, low, 0], 0.167, 0.79)
    },
    coda: [
      ['mutedHorn', 48, 0, 2, 0.31],
      ['spiccato', 55, 0.4, 0.7, 0.34],
      ['tremolo', 51, 0.58, 2.79, 0.24],
      ['mutedHorn', 60, 0.96, 2.46, 0.26],
    ],
  },
  // Cloudbreak Quay. A buoyant 6/8 call and answer across the airfield.
  'cloudbreak-quay': {
    seconds: 2.96,
    beats: 6,
    entry: 0.61,
    space: 0.35,
    field: [
      ['wind', 1.24, 0.05],
      ['birds', 1.4, 0.008],
    ],
    bars: [
      ['F9', 53, -1, 60, 65, -1, 0],
      ['C', 64, 60, 0],
      ['Dm9', 57, 60, 65],
      ['Bb', 62, -1, 0],
      ['Gm', 58, 62, 65],
      ['Cs', 67, 65, 60],
      ['F', 57, 60, 64],
      ['C9', 62, 0, 55],
      ['Bb', 58, 65, 69],
      ['C', 67, -1, 64],
      ['Dm', 65, 60, 57],
      ['F9', 60, 55, 53],
    ],
    form: ['lift', 'swifts', 'cloud', 'lift', 'sky'],
    arrange({ bar, section, root, low, mid, high, lead, line, play, hit }) {
      if (section === 'swifts' || section === 'lift') lead('flute', 0.183, 1.05, 12)
      else if (section === 'sky') lead('horn', 0.207, 1.04)
      if (section === 'sky' || bar % 2 === 1) play('flute', high + 12, 4.02, 1.7, 0.131, 0.46)
      if (section !== 'swifts') play('horn', root + 12, 0.05, 5.12, 0.171, -0.24, true)
      if (section !== 'cloud')
        line('harp', [low, mid, high, low + 12, mid + 12, 0, 0, 0, 0, 0, 0, 0], 0.111, 3.6)
      if (section === 'cloud') play('bassoon', mid, 2, 3.27, 0.152, 0.41, true)
      if (bar === 7 || (bar === 0 && section === 'sky')) hit('roll', 3, 0.12, 0.88)
    },
    coda: [
      ['horn', 53, 0, 2.6, 0.246],
      ['harp', 65, 0.22, 1.96, 0.196],
      ['horn', 60, 0.42, 2.42, 0.273],
      ['flute', 77, 0.86, 2.05, 0.289],
    ],
  },
  // The Rain Bell. Uneven drops in two registers, with no continuous bass.
  'rain-bell': {
    seconds: 3.87,
    beats: 9,
    entry: 0.47,
    space: 0.36,
    field: [
      ['stream', 1.52, 0.041, 0.68],
      ['summer-night', 0.54, 0.019],
    ],
    bars: [
      ['Am9', 69, 0, 71, 0, 0, 76, 79, 0, 0],
      ['F9', 77, 72, 0, 67, 0],
      ['C9', 0, 64, 67, 72, 0, 74],
      ['G', 71, -1, 0, 67, 0, 0],
      ['Dm9', 69, 74, 0, 76, 77, 0],
      ['Am', 72, 0, 69, 0, 0, 64, 0],
      ['F', 65, 69, 0, 72, 0, 0],
      ['Em', 71, 0, 67, 0, 0],
    ],
    form: ['drips', 'leaves', 'pool', 'shower', 'mist', 'leaves'],
    arrange({ bar, section, root, mid, high, lead, play, hit }) {
      if (section !== 'mist') lead(section === 'pool' ? 'piano' : 'marimba', 0.205, 1.69)
      if (section !== 'pool') {
        play('piano', high + 12, bar % 2 ? 0.83 : 2.52, 2.37, 0.113, -0.5)
        play('piano', mid + 12, 7.11, 1.62, 0.114, 0.52)
      }
      if (section === 'shower' || section === 'leaves') {
        play('marimba', root + 12, 3.83, 2.1, 0.176, -0.36)
        hit('shaker', 5.21, 0.033, 0.84)
      }
      if (section === 'shower') play('swell', mid, 4, 4.65, 0.147)
    },
    coda: [
      ['marimba', 57, 0, 1.6, 0.34],
      ['piano', 64, 0.23, 2.9, 0.23],
      ['marimba', 69, 0.4, 1.9, 0.36],
      ['piano', 83, 0.97, 2.9, 0.21],
    ],
  },
  // Sandstone procession. A D pedal stays beneath the E-flat / F-sharp turn.
  'saffron-sphinx': {
    seconds: 3.91,
    beats: 10,
    entry: 0.45,
    space: 0.37,
    field: [['wind', 0.92, 0.052]],
    bars: [
      ['D5', 62, 63, 66, -1, 69],
      ['Phrygian', 70, 69, 66, 63, 62],
      ['Gm', 67, -1, 70, 69, 67],
      ['D5', 66, 63, 62, 0, 0],
      ['Bb', 65, 69, 74, -1, 70],
      ['Gm', 67, 70, 74, 75, 74],
      ['Phrygian', 75, 74, 69, 66, 63],
      ['D5', 62, -1, 57, 0, 0],
    ],
    form: ['gate', 'steps', 'dunes', 'procession', 'steps'],
    arrange({ bar, section, root, lead, line, play, hit }) {
      if (section !== 'dunes') {
        hit('hand', 0, 0.213, 0.77, -0.18)
        for (const b of [3, 5, 8.5]) hit('hand', b, b === 5 ? 0.159 : 0.096, b === 5 ? 0.96 : 1.48, 0.28)
        if (bar % 2) hit('brush', 7, 0.082, 1.12)
      }
      play('pluck', 38, 0, 4.1, 0.205)
      if (section === 'gate') line('pluck', [0, 0, 57, 51, 0, 54, 0, 0, 57, 0], 0.109, 1.47)
      if (section === 'steps' || section === 'procession')
        line('pluck', [root + 12, 57, 0, 51, 54, 57, 0, 54, 51, 0], 0.146, 1.3)
      if (section !== 'steps') lead('oboe', 0.189, 0.977)
      if (section === 'dunes' || section === 'procession') play('bassoon', 45, 2, 7, 0.138, 0.11, true)
    },
    coda: [
      ['pluck', 38, 0, 1.51, 0.41],
      ['oboe', 63, 0.18, 0.45, 0.231],
      ['oboe', 66, 0.59, 0.56, 0.226],
      ['pluck', 45, 0.98, 1.6, 0.26],
      ['oboe', 62, 1.12, 2.4, 0.278],
    ],
  },
  // The Ivory Fjord. A solitary cello and the answer from the far bank.
  'ivory-fjord': {
    seconds: 5.81,
    beats: 5,
    entry: 1.03,
    space: 0.5,
    field: [
      ['wind', 0.66, 0.041],
      ['boat', 0.74, 0.035, 0.69],
    ],
    bars: [
      ['F5', 48, -1, 55, -1, 0],
      ['Bbs', 53, -1, 0, 0, 0],
      ['Dm9', 57, 60, 62, -1, 0],
      ['Cs', 55, -1, 0, 0],
      ['Gm', 50, -1, 53, 58, 0],
      ['Bb', 57, 53, -1, 0],
      ['F5', 53, 55, 60, -1, 0],
      ['C5', 55, -1, 0],
    ],
    form: ['ice', 'sound', 'distance', 'ebb'],
    arrange({ bar, section, root, low, mid, lead, play }) {
      if (section !== 'distance') lead('cello', 0.233, 1.089)
      if (bar % 2 === 1 || section === 'distance') play('horn', root + 12, 2.91, 2.13, 0.143, -0.49, true)
      if (section === 'sound' || section === 'distance') play('cello', low, 0, 2.27, 0.187, 0.45, true)
      if (section === 'ebb' && bar % 2 === 0) play('horn', mid - 12, 3.56, 1.63, 0.116, -0.51, true)
    },
    coda: [
      ['cello', 41, 0, 3.87, 0.291],
      ['horn', 48, 0.65, 3.07, 0.23],
      ['cello', 60, 1.39, 2.95, 0.216],
    ],
  },
  // The Last Meridian. A three-against-four escapement. At eclipse
  // the glockenspiel runs backwards while the piano keeps counting.
  'last-meridian': {
    seconds: 4.08,
    beats: 12,
    entry: 0.39,
    space: 0.49,
    field: [['wind', 0.61, 0.031]],
    bars: [
      ['C9', 60, 67, 74],
      ['G', 71, 67, 0],
      ['Am9', 69, 71, 76],
      ['Em', 79, 74, 71],
      ['F', 69, 72, 76],
      ['C9', 74, 72, 67],
      ['Dm9', 65, 69, 76],
      ['Cs', 67, 0, 0],
    ],
    form: ['dawn', 'day', 'eclipse', 'night', 'dawn', 'eclipse'],
    arrange({ bar, section, root, low, mid, high, lead, line, play }) {
      const dark = section === 'eclipse' || section === 'night'
      const chimes = [mid + 12, high + 12, low + 24, bar % 2 ? 0 : mid + 12]
      if (section !== 'night') lead('piano', 0.195, 1.36)
      if (section !== 'day') line('glock', dark ? chimes.reverse() : chimes, 0.125, 1.72)
      if (section !== 'dawn') line('pizz', [low, mid, high, mid], 0.127, 0.58)
      if (dark) {
        play('swell', root + 12, 0, 6.63, 0.179, 0.17)
        play('swell', low + 12, 6, 6.41, 0.119, -0.19)
      }
    },
    coda: [
      ['piano', 48, 0, 3, 0.28],
      ['glock', 84, 0.17, 2.33, 0.15],
      ['piano', 67, 0.32, 3, 0.31],
      ['glock', 91, 0.51, 2.41, 0.166],
      ['swell', 72, 0.55, 2.4, 0.198],
    ],
  },
  // The Sunken Crown. No downbeat or drum. The reversed tones surface
  // one at a time at different depths beneath a low clarinet line.
  'sunken-crown': {
    seconds: 5.67,
    beats: 4,
    entry: 0.57,
    space: 0.57,
    field: [
      ['wind', 0.42, 0.048],
      ['stream', 0.31, 0.019],
    ],
    bars: [
      ['Cmin9', 55, -1, 58, 0],
      ['Aflat9', 60, -1, 55],
      ['Eflat9', 58, 55, 0],
      ['Fmin9', 56, 60, -1, 0],
      ['Cmin9', 63, 62, 58, -1],
      ['Gm', 53, -1, 50, 0],
      ['Ab', 60, 55, 51],
      ['Cs', 53, -1, 0, 0],
    ],
    form: ['surface', 'current', 'trench', 'reef', 'current'],
    arrange({ bar, section, root, low, mid, high, play, lead }) {
      play('swell', mid, 0, 1.64, 0.209, -0.51)
      play('swell', high, 1.13, 1.8, 0.178, 0.52)
      if (section === 'reef' || bar % 2) play('swell', low, 2.76, 1.61, 0.185, -0.14)
      if (section !== 'surface' && section !== 'trench') lead('clarinet', 0.162, 1.19)
      if (section === 'trench' || bar % 2 === 0) play('bass', root, 0.58, 3.23, 0.184, 0.03, true)
    },
    coda: [
      ['bass', 36, 0, 4.6, 0.25],
      ['swell', 55, 0, 2.2, 0.29],
      ['swell', 63, 0.49, 2.31, 0.26],
      ['clarinet', 60, 1.74, 2.01, 0.229],
    ],
  },
  // The Verdant Rift. An unsteady chapel procession. The ruined bell
  // leaves a tritone hanging in the stone before the bow resolves it.
  'verdant-rift': {
    seconds: 4.71,
    beats: 7,
    entry: 0.56,
    space: 0.6,
    field: [
      ['wind', 0.48, 0.053],
      ['fireplace', 0.54, 0.012],
    ],
    bars: [
      ['Em', 64, -1, 71, 67, 0],
      ['Edim', 70, 67, 61, -1],
      ['Am9', 60, 59, 64, -1, 0],
      ['B7', 66, 63, 59, -1],
      ['C', 67, -1, 71, 76, 0],
      ['Am', 72, 69, 64, -1],
      ['Edim', 70, -1, 67, 61],
      ['B7', 63, 59, -1, 0],
    ],
    form: ['ward', 'chapel', 'breach', 'ruins', 'ward'],
    arrange({ bar, section, root, low, mid, high, lead, play, hit }) {
      if (bar % 2 === 0) hit('gong', 0, 0.12, 0.49, -0.36)
      if (section !== 'ruins') play('tremolo', root + 12, 0.16, 5.22, 0.155, 0.32, true)
      if (section === 'chapel' || section === 'breach') {
        play('organ', root, 2.49, 4.61, 0.158, -0.1, true)
        play('organ', high - 12, 3.12, 3.43, 0.113, -0.31, true)
      }
      if (section !== 'chapel') lead('solo', 0.187, 0.94)
      if (section === 'ward' || section === 'breach') {
        hit('felt', 3, 0.17, 0.64)
        play('tremolo', bar % 2 ? low : mid, 4, 2.62, 0.116, -0.43)
      }
    },
    coda: [
      ['organ', 40, 0, 4.25, 0.216],
      ['tremolo', 59, 0.12, 3.23, 0.187],
      ['solo', 70, 0.26, 0.76, 0.234],
      ['solo', 71, 0.99, 2.74, 0.233],
      ['organ', 64, 1.38, 2.63, 0.178],
    ],
  },
  // The Diamond Phoenix. Ascending bow strokes launch a broad brass
  // theme over a compound meter. The winds take it alone between flights.
  'diamond-phoenix': {
    seconds: 3.68,
    beats: 12,
    entry: 0.36,
    space: 0.52,
    field: [['wind', 1.06, 0.043]],
    bars: [
      ['A6', 57, -1, 61, 64],
      ['E9', 59, -1, 56],
      ['Fism', 57, 61, 64, 61],
      ['D9', 62, -1, 57, 54],
      ['Bm', 59, 62, 66, 69],
      ['Fis', 64, -1, 61],
      ['G9', 62, 59, 57],
      ['Ds', 57, -1, 55, 54],
      ['A6', 57, 61, 64, 69],
      ['Bm', 71, 69, 66, 62],
      ['E9', 64, 63, 59],
      ['A6', 61, 57, -1, 0],
    ],
    form: ['launch', 'glide', 'fire', 'crest', 'flight'],
    arrange({ section, bar, root, low, mid, high, lead, line, play, hit }) {
      if (section !== 'glide') {
        line(
          'spiccato',
          [root + 12, low, mid, high, mid, low, root + 12, mid, high, low + 12, high, mid],
          0.076,
          0.98,
        )
        hit('felt', 0, 0.169, 0.89)
        if (bar % 2 === 0) hit('roll', 6, 0.091, 1.11, 0.41)
      }
      if (section === 'fire' || section === 'crest') {
        play('bass', root, 0, 11.87, 0.172, 0.07, true)
        play('violin', mid + 12, 0.06, 10.9, 0.139, -0.41, true)
        hit('hand', 7.5, 0.154, 0.82, 0.3)
      }
      if (section === 'glide' || section === 'flight') lead('flute', 0.187, 1.12, 12)
      if (section === 'launch') {
        play('violin', mid, 0.04, 11.2, 0.161, -0.36, true)
        play('bass', root, 0, 10.2, 0.139, 0.08, true)
      }
      if (section !== 'glide') lead('horn', 0.189, 1.15)
      if (section === 'crest') lead('violin', 0.191, 1.04, 12)
    },
    coda: [
      ['bass', 33, 0, 4.32, 0.265],
      ['spiccato', 57, 0.08, 0.62, 0.27],
      ['spiccato', 61, 0.22, 0.68, 0.284],
      ['spiccato', 64, 0.36, 0.77, 0.309],
      ['horn', 57, 0.52, 3.48, 0.327],
      ['violin', 76, 0.62, 3.52, 0.266],
      ['flute', 81, 1.31, 2.86, 0.23],
    ],
  },
  // The second voyage. Each score lives with its island.
  'paper-harbour': paper,
  'unseen-village': unseen,
  'modelmakers-isle': maker,
  'silent-violin': violin,
  'hare-hill': hare,
  'whistling-cliffs': cliffs,
  'arcades-of-elsewhere': arcades,
  'mantis-court': mantis,
  'thousand-lamps': lamps,
  'fourth-shore': shore,
} satisfies Record<string, Score>

export type Place = keyof typeof scores
export function harmony(score: Score, bar: number) {
  return chords[score.bars[bar % score.bars.length]![0]]
}
