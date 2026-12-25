import * as phoenix from '../levels/diamond-phoenix/rules'
import * as rift from '../levels/verdant-rift/rules'
import * as coral from '../levels/sunken-crown/rules'
import * as meridian from '../levels/last-meridian/rules'
import * as fjord from '../levels/ivory-fjord/rules'
import * as sphinx from '../levels/saffron-sphinx/rules'
import * as rain from '../levels/rain-bell/rules'
import * as cloud from '../levels/cloudbreak-quay/rules'
import * as ember from '../levels/ember-archive/rules'
import * as shell from '../levels/sounding-deep/rules'
import * as sunloom from '../levels/sunloom/rules'
import * as mooncap from '../levels/mooncap-hollow/rules'
import * as spring from '../levels/porcelain-spring/rules'
import * as velvet from '../levels/velvet-tide/rules'
import * as winter from '../levels/winter-quarters/rules'
import * as blossom from '../levels/blossom-line/rules'
import type { Level, World } from './types'
import { valid, solved, controls } from '../levels/still-water/rules'

export const observatory: World = {
  id: 'observatory',
  name: 'The Tide Observatory',
  load: async () => (await import('../world/title')).build,
}

// Display order is independent of the permanent IDs used by saves and links.
export const levels: readonly Level[] = [
  {
    id: 'still-water',
    name: 'Still Water',
    valid,
    solved,
    controls,
    views: [
      { id: 'quay', label: 'Quay' },
      { id: 'house', label: 'Boathouse' },
      { id: 'den', label: 'Rooftop' },
      { id: 'moorings', label: 'Moorings' },
      { id: 'mill', label: 'Mill wheel' },
      { id: 'garden', label: 'Maple grove' },
    ],
    load: async () => (await import('../levels/still-water/island')).load(),
  },
  {
    id: 'blossom-line',
    name: 'The Blossom Line',
    valid: blossom.valid,
    solved: blossom.solved,
    controls: blossom.controls,
    views: [
      { id: 'tram', label: 'Tram' },
      { id: 'station', label: 'Station' },
      { id: 'passage', label: 'Viaduct' },
      { id: 'platform', label: 'Platform' },
      { id: 'sleeper', label: 'Roof garden' },
      { id: 'mill', label: 'Mill race' },
      { id: 'jetty', label: 'Jetty' },
    ],
    load: async () => (await import('../levels/blossom-line/island')).load(),
  },
  {
    id: 'winter-quarters',
    name: 'Winter Quarters',
    valid: winter.valid,
    upgrade: winter.upgrade,
    solved: winter.solved,
    controls: winter.controls,
    views: [
      { id: 'refuge', label: 'Shelter' },
      { id: 'camp', label: 'Camp' },
      { id: 'river', label: 'Bridge' },
      { id: 'hand', label: 'Giant’s hand' },
      { id: 'works', label: 'Clockworks' },
    ],
    load: async () => (await import('../levels/winter-quarters/island')).load(),
  },
  {
    id: 'velvet-tide',
    name: 'The Velvet Tide',
    valid: velvet.valid,
    solved: velvet.solved,
    controls: velvet.controls,
    views: [
      { id: 'stage', label: 'Stage' },
      { id: 'quay', label: 'Landing' },
      { id: 'otter', label: 'River otters' },
      { id: 'wheel', label: 'Paddle wheel' },
      { id: 'loft', label: 'Catwalk' },
      { id: 'back', label: 'Backstage' },
      { id: 'salon', label: 'Music room' },
    ],
    load: async () => (await import('../levels/velvet-tide/island')).load(),
  },
  {
    id: 'porcelain-spring',
    name: 'The Porcelain Spring',
    valid: spring.valid,
    solved: spring.solved,
    controls: spring.controls,
    views: [
      { id: 'springs', label: 'Hot pools' },
      { id: 'cascade', label: 'Terraces' },
      { id: 'rooms', label: 'Teahouse' },
      { id: 'grove', label: 'Citrus grove' },
      { id: 'works', label: 'Workshop' },
      { id: 'roof', label: 'Upper gallery' },
    ],
    load: async () => (await import('../levels/porcelain-spring/island')).load(),
  },
  {
    id: 'mooncap-hollow',
    name: 'Mooncap Hollow',
    valid: mooncap.valid,
    solved: mooncap.solved,
    upgrade: mooncap.upgrade,
    controls: mooncap.controls,
    views: [
      { id: 'front', label: 'Seven windows' },
      { id: 'village', label: 'Village' },
      { id: 'shop', label: 'Apothecary' },
      { id: 'brook', label: 'Cascades' },
      { id: 'garden', label: 'Fern garden' },
      { id: 'perch', label: 'High walk' },
      { id: 'ferry', label: 'Acorn ferry' },
    ],
    load: async () => (await import('../levels/mooncap-hollow/island')).load(),
  },
  {
    id: 'sunloom',
    name: 'The Sunloom',
    valid: sunloom.valid,
    solved: sunloom.solved,
    upgrade: sunloom.upgrade,
    controls: sunloom.controls,
    views: [
      { id: 'quay', label: 'Quayside' },
      { id: 'studio', label: 'Pattern room' },
      { id: 'needle', label: 'Sewing bed' },
      { id: 'terrace', label: 'Terrace' },
      { id: 'loft', label: 'Sail loft' },
      { id: 'roof', label: 'Spool garden' },
      { id: 'fountain', label: 'Fountain' },
    ],
    load: async () => (await import('../levels/sunloom/island')).load(),
  },
  {
    id: 'sounding-deep',
    name: 'The Sounding Deep',
    valid: shell.valid,
    solved: shell.solved,
    upgrade: shell.upgrade,
    controls: shell.controls,
    views: [
      { id: 'tide', label: 'Tide pools' },
      { id: 'hall', label: 'Concert hall' },
      { id: 'jetty', label: 'Breakwater' },
      { id: 'bellows', label: 'Bellows room' },
      { id: 'choir', label: 'Choir loft' },
      { id: 'studio', label: 'Study' },
      { id: 'arch', label: 'Sea arch' },
    ],
    load: async () => (await import('../levels/sounding-deep/island')).load(),
  },
  {
    id: 'ember-archive',
    name: 'The Ember Archive',
    valid: ember.valid,
    upgrade: ember.upgrade,
    solved: ember.solved,
    controls: ember.controls,
    views: [
      { id: 'crater', label: 'Kiln' },
      { id: 'steps', label: 'Basalt steps' },
      { id: 'ledge', label: 'Ore railway' },
      { id: 'crystal', label: 'Crystal cave' },
      { id: 'workshop', label: 'Glass studio' },
      { id: 'stream', label: 'Lava falls' },
      { id: 'lookout', label: 'Lookout' },
    ],
    load: async () => (await import('../levels/ember-archive/island')).load(),
  },
  {
    id: 'cloudbreak-quay',
    name: 'Cloudbreak Quay',
    valid: cloud.valid,
    solved: cloud.solved,
    controls: cloud.controls,
    views: [
      { id: 'aerie', label: 'High harbour' },
      { id: 'west', label: 'Cliff station' },
      { id: 'east', label: 'Dawn lodge' },
      { id: 'envelope', label: 'Canopy' },
      { id: 'cabin', label: 'Pilot house' },
      { id: 'ridge', label: 'Wind ridge' },
      { id: 'valley', label: 'Low bridge' },
    ],
    load: async () => (await import('../levels/cloudbreak-quay/island')).load(),
  },
  {
    id: 'rain-bell',
    name: 'The Rain Bell',
    valid: rain.valid,
    solved: rain.solved,
    controls: rain.controls,
    views: [
      { id: 'canopy', label: 'Orchid crown' },
      { id: 'grove', label: 'Rain garden' },
      { id: 'fall', label: 'Curtain falls' },
      { id: 'hatch', label: 'Frog hollow' },
      { id: 'nectar', label: 'Sunbird flight' },
      { id: 'ruin', label: 'Vine temple' },
      { id: 'pool', label: 'Mirror pool' },
      { id: 'roots', label: 'Understory' },
    ],
    load: async () => (await import('../levels/rain-bell/island')).load(),
  },
  {
    id: 'saffron-sphinx',
    name: 'The Saffron Sphinx',
    valid: sphinx.valid,
    solved: sphinx.solved,
    controls: sphinx.controls,
    upgrade: sphinx.upgrade,
    views: [
      { id: 'city', label: 'Citadel' },
      { id: 'port', label: 'Oasis' },
      { id: 'roof', label: 'Crown' },
      { id: 'market', label: 'Souk' },
      { id: 'gate', label: 'Sun gate' },
      { id: 'pass', label: 'The pass' },
      { id: 'vault', label: 'Sand crypt' },
    ],
    load: async () => (await import('../levels/saffron-sphinx/island')).load(),
  },
  {
    id: 'ivory-fjord',
    name: 'The Ivory Fjord',
    valid: fjord.valid,
    solved: fjord.solved,
    controls: fjord.controls,
    views: [
      { id: 'sound', label: 'Wide bay' },
      { id: 'deck', label: 'Quarterdeck' },
      { id: 'cove', label: 'Seal cove' },
      { id: 'ice', label: 'Ice tongue' },
      { id: 'tent', label: 'Expedition hut' },
      { id: 'bones', label: 'Rib cage' },
      { id: 'top', label: 'Crow’s nest' },
    ],
    load: async () => (await import('../levels/ivory-fjord/island')).load(),
  },
  {
    id: 'last-meridian',
    name: 'The Last Meridian',
    valid: meridian.valid,
    solved: meridian.solved,
    controls: meridian.controls,
    upgrade: meridian.upgrade,
    views: [
      { id: 'sun', label: 'High city' },
      { id: 'dawn', label: 'Dawn owl' },
      { id: 'moon', label: 'Moon garden' },
      { id: 'garden', label: 'Star stair' },
      { id: 'rings', label: 'Orrery' },
      { id: 'forge', label: 'Goldsmith' },
      { id: 'gate', label: 'Eastern gate' },
      { id: 'nadir', label: 'Undercroft' },
    ],
    load: async () => (await import('../levels/last-meridian/island')).load(),
  },
  {
    id: 'sunken-crown',
    name: 'The Sunken Crown',
    valid: coral.valid,
    solved: coral.solved,
    controls: coral.controls,
    views: [
      { id: 'reef', label: 'Coral garden' },
      { id: 'grotto', label: 'Octopus den' },
      { id: 'trench', label: 'The trench' },
      { id: 'ruin', label: 'Sapphire ruins' },
      { id: 'pearl', label: 'Pearl beds' },
      { id: 'vent', label: 'Chimneys' },
      { id: 'bell', label: 'Diving bell' },
    ],
    load: async () => (await import('../levels/sunken-crown/island')).load(),
  },
  {
    id: 'verdant-rift',
    name: 'The Verdant Rift',
    valid: rift.valid,
    solved: rift.solved,
    controls: rift.controls,
    views: [
      { id: 'keep', label: 'High keep' },
      { id: 'vortex', label: 'The crossing' },
      { id: 'hart', label: 'Moonlit hart' },
      { id: 'lookout', label: 'Raven lookout' },
      { id: 'crypt', label: 'Catacombs' },
      { id: 'claws', label: 'Raven court' },
      { id: 'tower', label: 'West spire' },
      { id: 'chapel', label: 'Sanctuary' },
    ],
    load: async () => (await import('../levels/verdant-rift/island')).load(),
  },
  {
    id: 'diamond-phoenix',
    name: 'The Diamond Phoenix',
    valid: phoenix.valid,
    solved: phoenix.solved,
    upgrade: phoenix.upgrade,
    restart: phoenix.restart,
    controls: phoenix.controls,
    views: [
      { id: 'peak', label: 'Phoenix in flight' },
      { id: 'wings', label: 'Raised wings' },
      { id: 'aerie', label: 'The eyrie' },
      { id: 'falls', label: 'Opal falls' },
      { id: 'crown', label: 'The crest' },
      { id: 'shrine', label: 'Inner shrine' },
      { id: 'cradle', label: 'Crystal cradle' },
    ],
    load: async () => (await import('../levels/diamond-phoenix/island')).load(),
  },
]

// Chapter boundaries are independent of how many entries fit on a screen.
export const chapters = [
  { numeral: 'I', title: 'Familiar Shores', levels: levels.slice(0, 4) },
  { numeral: 'II', title: 'The Curious Isles', levels: levels.slice(4, 9) },
  { numeral: 'III', title: 'Beyond the Horizon', levels: levels.slice(9, 14) },
  { numeral: 'IV', title: 'The Uncharted', levels: levels.slice(14) },
]
export { difficulty } from './honours'
export function findLevel(id: unknown) {
  return levels.find((level) => level.id === id)
}

export function numberOf(level: Level) {
  return levels.indexOf(level) + 1
}
