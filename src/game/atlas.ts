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
    load: async () => (await import('../levels/still-water/island')).build,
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
    ],
    load: async () => (await import('../levels/blossom-line/island')).build,
  },
]

export function findLevel(id: unknown) {
  return levels.find((level) => level.id === id)
}

export function numberOf(level: Level) {
  return levels.indexOf(level) + 1
}
