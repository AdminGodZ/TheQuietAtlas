import type { Clip, Instrument } from './players'

// Open voicings, from the double bass up. Several of the upper voices stay
// put across a change of bass, leaving the foreground free for puzzle notes.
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
  E: [40, 56, 62, 71],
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
  B: [35, 54, 63, 69],
  Bm: [35, 54, 62, 69],
  Bsus: [35, 54, 61, 64],
  Phrygian: [38, 57, 63, 69],
} as const
export type Voicing = (typeof chords)[keyof typeof chords]

// Each measure is a chord and a line in MIDI pitches. A zero is a rest.
// Subdivision belongs to the phrase, so a triplet can answer a duple line.
// The figures index the four notes in a voicing, then the octave above.
export interface Score {
  seconds: number
  voices: [Instrument, Instrument, Instrument] // solo, answer, accompaniment
  bars: [keyof typeof chords, ...number[]][]
  figure: number[]
  drum?: [Clip, ...number[]] // accents as fractions of the measure
  field: [Clip, number, number][] // recording, speed, gain
  space: number
}

// prettier-ignore
export const scores = {
  // The rising sixth at the observatory returns over a different bass at the summit.
  observatory: {
    seconds:3.8, voices:['piano','horn','harp'],space:.39,
    bars:[['D9',69,78,76],['G',74,71],['Bm',66,69,74,76],['As',69,0],
      ['G9',67,74,81],['D',78,76,73,74],['Em',71,67,64],['As',69,0,64,66],
      ['Bm',69,78,81],['Fis',76,73],['G',74,71,67],['D9',66,0,64,0]],
    figure:[1,2,3,-1,5,3,2,-1],field:[['stream',.86,.029],['summer-night',.81,.009]],
  },
  atlas: {
    seconds:3.35,voices:['harp','clarinet','pizz'],space:.23,
    bars:[['G',62,71,69,67],['C9',64,0,62],['Em',59,64,67],['D9',66,0],
      ['C',64,67,71,76],['G9',74,71,69],['Am',67,64,60],['Ds',62,0,57,0]],
    figure:[-1,1,2,-1,3,-1],field:[['wind',.68,.018]],
  },
  // The lanterns spell out a D pentatonic scale. Leave space for their high notes.
  'still-water': {
    seconds:4.75,voices:['piano','clarinet','harp'],space:.32,
    bars:[['D9',62,66,0,69],['Bm',71,69,0],['G9',67,62],['Ds',0,57,62],
      ['Em',64,67,71],['Bm',66,0,62],['G',59,62,67,69],['As',64,0],
      ['D',66,69,74],['Fis',73,69,0],['G9',67,62,59],['Ds',57,0,0]],
    figure:[-1,1,-1,2,-1,-1,3,-1],field:[['birds',.91,.022]],
  },
  'blossom-line': {
    seconds:2.4,voices:['flute','violin','pizz'],space:.22,
    bars:[['G',71,74,79],['D9',78,76,74],['Em',71,67,69],['C9',64,0,62],
      ['G9',67,69,71],['Am',72,76,79],['Ds',81,79,74],['D',78,0],
      ['Em',76,74,71],['Bm',69,71,74],['C',76,72,67],['G',71,0,0]],
    figure:[0,-1,2,3,1,-1],drum:['brush',0,.51,.83],
    field:[['birds',1.16,.023],['stream',1.14,.028]],
  },
  'winter-quarters': {
    seconds:5.2,voices:['harp','violin','glock'],space:.45,
    bars:[['Bm',59,66,69,0],['G',67,62],['D9',64,66,0],['As',57,0],
      ['Em9',59,64,71],['Fis',69,64],['G9',62,59,57],['Bsus',54,0,0]],
    figure:[-1,-1,6,-1,-1,-1,7,-1],field:[['wind',.79,.047],['fireplace',1.16,.016]],
  },
  // A waltz for the travelling company. Rehearsal brings the stage to the fore.
  'velvet-tide': {
    seconds:2.67,voices:['violin','piano','piano'],space:.31,
    bars:[['D',69,73,76],['A',76,73,69],['Bm',71,74,78],['Fis',76,0],
      ['G',74,71,67],['D9',66,69,76],['Em',71,67,64],['A',61,0,57],
      ['Bm',62,66,69],['G9',71,69,67],['As',64,62,69],['D',66,0]],
    figure:[0,2,3],drum:['brush',.67],field:[['boat',.83,.033]],
  },
  'porcelain-spring': {
    seconds:4.15,voices:['flute','harp','marimba'],space:.29,
    bars:[['D9',74,76,81,0],['Bm',78,74],['G9',69,71,74],['As',69,0,0],
      ['D',66,69,74],['G9',76,74,71,0],['Em',67,64,69],['Ds',62,0]],
    figure:[1,-1,-1,2,-1,3,-1,-1],drum:['block',.375],
    field:[['stream',1.34,.038],['birds',.73,.018]],
  },
  'mooncap-hollow': {
    seconds:3.45,voices:['glock','clarinet','marimba'],space:.41,
    bars:[['Em9',76,79,83,0,78],['C',76,71,0],['Am9',72,76,79,83],['Bsus',78,0],
      ['Em',79,83,86],['G9',81,79,74,0],['C9',76,74,67],['B',71,0,75,0]],
    figure:[0,-1,2,3,-1,1,2,-1,-1,3],field:[['summer-night',.71,.018],['stream',.61,.021]],
  },
  sunloom: {
    seconds:2.95,voices:['clarinet','pizz','harp'],space:.18,
    bars:[['C9',64,67,72,0],['G9',71,69,67],['Am',64,69,72,76],['F',76,72,0],
      ['Dm',69,65,62],['Em',64,67,71,74],['F9',72,69,67],['C',64,0,60,0]],
    figure:[0,2,-1,3,1,-1,3,2],drum:['block',0,.375,.75],
    field:[['birds',1.02,.029],['wind',1.4,.018]],
  },
  'sounding-deep': {
    seconds:5.54,voices:['cello','horn','harp'],space:.54,
    bars:[['Dm9',53,57,60],['Bb',62,0],['F9',60,53],['Cs',55,0],
      ['Gm',58,62,65],['Dm',57,53,0],['Bbs',53,48],['As',52,0,0]],
    figure:[-1,1,-1,-1,2,-1],field:[['boat',.63,.036],['wind',.57,.021]],
  },
  'ember-archive': {
    seconds:3.47,voices:['horn','cello','pluck'],space:.44,
    bars:[['Cm',48,55,0],['Ab',56,55,51],['Fm',53,56,60],['Gm',58,0],
      ['Cm',55,60,63,62],['Eb',58,55],['Ab',51,48,0],['G',47,50,55]],
    figure:[0,-1,1,2,-1,1,-1],drum:['felt',0,.43,.57],
    field:[['fireplace',.63,.066],['wind',.42,.031]],
  },
  'cloudbreak-quay': {
    seconds:2.87,voices:['horn','flute','harp'],space:.35,
    bars:[['F9',53,60,67],['C',64,60],['Dm9',57,60,65],['Bb',62,0],
      ['Gm',58,62,65],['Cs',67,65,60],['F',57,60,64],['C9',62,0,55]],
    figure:[1,2,3,5,-1,2],drum:['roll',0],field:[['wind',1.24,.05],['birds',1.4,.008]],
  },
  'rain-bell': {
    seconds:3.76,voices:['marimba','flute','pizz'],space:.36,
    bars:[['Am9',69,71,76,79,0],['F9',77,72,67],['C9',64,67,72,74],['G',71,0,67],
      ['Dm9',69,74,76,77],['Am',72,69,64],['F',65,69,72],['Em',71,67,0]],
    figure:[1,-1,3,-1,2,3,-1,5,-1,-1],drum:['shaker',.2,.7],
    field:[['stream',1.52,.041],['summer-night',.54,.019]],
  },
  'saffron-sphinx': {
    seconds:3.71,voices:['oboe','cello','harp'],space:.37,
    bars:[['Dm',62,65,69,70,69],['Phrygian',63,62,0],['Bb',65,69,74],['A',73,69,0],
      ['Dm',74,73,70,69],['Gm',67,70,74],['Phrygian',75,74,69,65],['A',64,61,57,0]],
    figure:[0,1,-1,3,-1,2,-1,1],drum:['hand',0,.375,.625,.875],
    field:[['wind',.92,.052]],
  },
  'ivory-fjord': {
    seconds:5.81,voices:['cello','clarinet','piano'],space:.5,
    bars:[['F9',48,55,60],['Bbs',53,0],['Dm9',57,60,62],['Cs',55,0,0],
      ['Gm',50,53,58],['Bb',57,53,0],['F',52,53,60],['C9',55,0]],
    figure:[-1,2,-1,-1,6,-1,-1],field:[['wind',.66,.041],['boat',.74,.035]],
  },
  'last-meridian': {
    seconds:4.42,voices:['piano','oboe','glock'],space:.49,
    bars:[['C9',60,67,74],['G',71,67,0],['Am9',69,71,76,79],['Em',74,71],
      ['F',69,72,76],['C9',74,72,67,64],['Dm9',65,69,76],['Cs',67,0]],
    figure:[-1,6,-1,-1,-1,7,-1,-1],field:[['wind',.61,.031]],
  },
  'sunken-crown': {
    seconds:5.67,voices:['clarinet','cello','harp'],space:.57,
    bars:[['Cm',55,62,63],['Ab',60,0],['Eb',58,55,51],['Fm',56,60,0],
      ['Cm',63,67,70],['Gm',65,62,0],['Ab',60,55,51],['Cs',53,48,0]],
    figure:[-1,1,3,-1,-1,2],field:[['wind',.42,.048],['stream',.31,.019]],
  },
  'verdant-rift': {
    seconds:4.66,voices:['oboe','horn','pluck'],space:.6,
    bars:[['Em',64,71,67],['C',64,60,0],['Am9',59,60,64],['Bsus',66,0],
      ['Em9',67,71,78],['Am',76,72,69],['C9',67,64,62],['B',63,59,0]],
    figure:[0,-1,1,-1,-1,2,-1],drum:['felt',0,.714],field:[['wind',.48,.053],['fireplace',.54,.012]],
  },
  'diamond-phoenix': {
    seconds:3.94,voices:['violin','horn','piano'],space:.52,
    bars:[['G9',67,76,74],['D',69,74,78],['Em9',79,78,76,71],['C',72,0,67],
      ['Am9',69,76,79],['Bm',81,78,74],['C9',76,74,72,67],['Ds',69,0,62],
      ['G',71,74,79],['Em',83,79,76],['Ds',81,79,74],['G9',71,0]],
    figure:[1,2,3,5,6,5,3,2],drum:['felt',0,.75],field:[['wind',1.06,.043]],
  },
} satisfies Record<string,Score>

export type Place = keyof typeof scores
export function harmony(score: Score, bar: number): Voicing {
  return chords[score.bars[bar % score.bars.length]![0]]
}
