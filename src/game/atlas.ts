import * as shore from '../levels/fourth-shore/rules'
import * as lamps from '../levels/thousand-lamps/rules'
import * as mantis from '../levels/mantis-court/rules'
import * as arcades from '../levels/arcades-of-elsewhere/rules'
import * as cliffs from '../levels/whistling-cliffs/rules'
import * as hare from '../levels/hare-hill/rules'
import * as violin from '../levels/silent-violin/rules'
import * as maker from '../levels/modelmakers-isle/rules'
import * as unseen from '../levels/unseen-village/rules'
import * as paper from '../levels/paper-harbour/rules'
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
import { award, ranks } from './honours'
import type { Level, World } from './types'
import { valid, solved, controls } from '../levels/still-water/rules'

export const observatory: World = {
  id: 'observatory',
  name: 'The Tide Observatory',
  load: async () => (await import('../world/title')).build,
}

const charted: Level[] = [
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
    upgrade: spring.upgrade,
    controls: spring.controls,
    views: [
      { id: 'springs', label: 'Hot pools' },
      { id: 'cascade', label: 'Terraces' },
      { id: 'rooms', label: 'Teahouse' },
      { id: 'grove', label: 'Citrus grove' },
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
  {
    id: 'paper-harbour',
    name: 'The Paper Harbour',
    valid: paper.valid,
    solved: paper.solved,
    controls: paper.controls,
    views: [
      { id: 'book', label: 'Open book' },
      { id: 'town', label: 'Paper town' },
      { id: 'harbour', label: 'Harbour' },
      { id: 'light', label: 'Lighthouse' },
      { id: 'mouse', label: 'Paper mouse' },
      { id: 'fold', label: 'The fold' },
      { id: 'desk', label: 'Bookmark' },
    ],
    load: async () => (await import('../levels/paper-harbour/island')).load(),
  },
  {
    id: 'unseen-village',
    name: 'The Unseen Village',
    valid: unseen.valid,
    solved: unseen.solved,
    controls: unseen.controls,
    views: [
      { id: 'house', label: 'Weather house' },
      { id: 'pier', label: 'Pier' },
      { id: 'canal', label: 'Canal' },
      { id: 'square', label: 'Square' },
      { id: 'roofs', label: 'Rooftops' },
      { id: 'lamps', label: 'Lamplighter' },
      { id: 'tower', label: 'Lighthouse' },
    ],
    load: async () => (await import('../levels/unseen-village/island')).load(),
  },
  {
    id: 'modelmakers-isle',
    name: 'The Modelmaker’s Isle',
    valid: maker.valid,
    solved: maker.solved,
    controls: maker.controls,
    views: [
      { id: 'table', label: 'Model table' },
      { id: 'bench', label: 'Workbench' },
      { id: 'garden', label: 'Garden' },
      { id: 'harbour', label: 'Harbour' },
      { id: 'tower', label: 'Lighthouse' },
      { id: 'well', label: 'Old well' },
      { id: 'maker', label: 'Modelmaker' },
    ],
    load: async () => (await import('../levels/modelmakers-isle/island')).load(),
  },
  {
    id: 'silent-violin',
    name: 'The Silent Violin',
    valid: violin.valid,
    solved: violin.solved,
    controls: violin.controls,
    views: [
      { id: 'belly', label: 'Belly' },
      { id: 'neck', label: 'Neck' },
      { id: 'scroll', label: 'Scroll' },
      { id: 'left', label: 'West lagoon' },
      { id: 'right', label: 'East lagoon' },
      { id: 'tail', label: 'Tailpiece' },
      { id: 'crab', label: 'Crab' },
    ],
    load: async () => (await import('../levels/silent-violin/island')).load(),
  },
  {
    id: 'arcades-of-elsewhere',
    name: 'Arcades of Elsewhere',
    valid: arcades.valid,
    solved: arcades.solved,
    controls: arcades.controls,
    views: [
      { id: 'square', label: 'Long shadows' },
      { id: 'tower', label: 'Red tower' },
      { id: 'fountain', label: 'Fountain' },
      { id: 'station', label: 'Station' },
      { id: 'stairs', label: 'Stairs' },
      { id: 'statue', label: 'Statue' },
      { id: 'peacock', label: 'Peacock' },
    ],
    load: async () => (await import('../levels/arcades-of-elsewhere/island')).load(),
  },
  {
    id: 'hare-hill',
    name: 'Hare Hill',
    valid: hare.valid,
    solved: hare.solved,
    controls: hare.controls,
    views: [
      { id: 'hill', label: 'Hilltop' },
      { id: 'chalk', label: 'Chalk hare' },
      { id: 'stones', label: 'Stone circle' },
      { id: 'burrow', label: 'Burrow' },
      { id: 'hedges', label: 'Thorn hedges' },
      { id: 'pond', label: 'Dew pond' },
      { id: 'sky', label: 'Night sky' },
    ],
    load: async () => (await import('../levels/hare-hill/island')).load(),
  },
  {
    id: 'whistling-cliffs',
    name: 'The Whistling Cliffs',
    valid: cliffs.valid,
    solved: cliffs.solved,
    controls: cliffs.controls,
    views: [
      { id: 'cliff', label: 'White cliff' },
      { id: 'stones', label: 'Whistle stones' },
      { id: 'goats', label: 'Goats' },
      { id: 'trees', label: 'Dragon trees' },
      { id: 'cave', label: 'Sea cave' },
      { id: 'cove', label: 'Cove' },
      { id: 'top', label: 'Clifftop' },
    ],
    load: async () => (await import('../levels/whistling-cliffs/island')).load(),
  },
  {
    id: 'thousand-lamps',
    name: 'A Thousand Lamps',
    valid: lamps.valid,
    solved: lamps.solved,
    restart: lamps.restart,
    controls: lamps.controls,
    views: [
      { id: 'mountain', label: 'Mountain' },
      { id: 'court', label: 'Great gong' },
      { id: 'hall', label: 'Prayer hall' },
      { id: 'stairs', label: 'Long stairs' },
      { id: 'flags', label: 'Prayer flags' },
      { id: 'kitchen', label: 'Tea kitchen' },
      { id: 'summit', label: 'Summit' },
    ],
    load: async () => (await import('../levels/thousand-lamps/island')).load(),
  },
  {
    id: 'fourth-shore',
    name: 'The Fourth Shore',
    valid: shore.valid,
    solved: shore.solved,
    restart: shore.restart,
    controls: shore.controls,
    views: [
      { id: 'court', label: 'Courtyard' },
      { id: 'across', label: 'Side view' },
      { id: 'above', label: 'From above' },
      { id: 'gate', label: 'Gate' },
      { id: 'garden', label: 'Garden' },
      { id: 'shore', label: 'Shore' },
      { id: 'traveller', label: 'Traveller' },
    ],
    load: async () => (await import('../levels/fourth-shore/island')).load(),
  },
  {
    id: 'mantis-court',
    name: 'The Mantis Court',
    valid: mantis.valid,
    solved: mantis.solved,
    restart: mantis.restart,
    controls: mantis.controls,
    views: [
      { id: 'house', label: 'Glasshouse' },
      { id: 'court', label: 'Hanging court' },
      { id: 'mantis', label: 'Mantis' },
      { id: 'bench', label: 'Gardener’s bench' },
      { id: 'pond', label: 'Lily pond' },
      { id: 'dome', label: 'Dome' },
      { id: 'orchids', label: 'Orchids' },
    ],
    load: async () => (await import('../levels/mantis-court/island')).load(),
  },
]

// The book runs from Easy to Impossible, so a level's number follows from its
// difficulty. Saves and links use the permanent IDs.
export const levels: readonly Level[] = charted.sort((a, b) => award(a).rank - award(b).rank)

// Every difficulty has two pages of its own.
export const pages = ranks.map(({ name }, i) => ({
  rank: i + 1,
  name,
  levels: levels.filter((level) => award(level).rank === i + 1),
}))
export { difficulty } from './honours'
export function findLevel(id: unknown) {
  return levels.find((level) => level.id === id)
}

export function numberOf(level: Level) {
  return levels.indexOf(level) + 1
}
