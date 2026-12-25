import { computed, reactive, ref, watch } from 'vue'
import { findLevel, levels } from './atlas'
import type { Level } from './types'

interface Entry {
  state: string
  completed: boolean
}
export interface Profile {
  volume: number
  still: boolean
  // Fewer frames for an island that nobody has touched for a while.
  rest: boolean
  last: string
  entries: Record<string, Entry>
}

const storageKey = 'quiet-atlas.v2'
const legacyKey = 'quiet-atlas.v1'
const game = 'the-quiet-atlas'
const version = 2
export const sessionOnly = ref(false)

function defaults(): Profile {
  return {
    volume: 50,
    still: matchMedia('(prefers-reduced-motion: reduce)').matches,
    rest: true,
    last: levels[0]!.id,
    entries: {},
  }
}

function normalized(level: Level, state: string, completed = false): Entry {
  return state && level.solved(state) ? { state: '', completed: true } : { state, completed }
}

// Whitelist IDs and validate each puzzle's private state before applying a file.
export function readSave(text: string, importing = false): Profile {
  const item = JSON.parse(text)
  if (!item || typeof item !== 'object') throw new Error('Invalid save')
  const result = defaults()
  if (typeof item.still === 'boolean') result.still = item.still
  if (typeof item.rest === 'boolean') result.rest = item.rest
  if (typeof item.volume === 'number' && Number.isFinite(item.volume))
    result.volume = Math.min(100, Math.max(0, item.volume))
  if (typeof item.last === 'string' && findLevel(item.last)) result.last = item.last
  if ('lamps' in item) {
    const first = findLevel('still-water')!
    if (typeof item.lamps !== 'string' || (item.lamps && !first.valid(item.lamps)))
      throw new Error('Invalid lantern arrangement')
    if (item.lamps && item.lamps !== '000000')
      result.entries[first.id] = normalized(first, item.lamps)
    return result
  }
  if (!item.entries || typeof item.entries !== 'object' || Array.isArray(item.entries))
    throw new Error('Missing level progress')
  if (importing && (item.game !== game || item.version !== version))
    throw new Error('Unknown file version')
  for (const [id, entry] of Object.entries(item.entries as Record<string, Partial<Entry>>)) {
    const level = findLevel(id)
    const state =
      typeof entry?.state === 'string' ? (level?.upgrade?.(entry.state) ?? entry.state) : undefined
    if (
      !level ||
      !entry ||
      typeof entry.completed !== 'boolean' ||
      state === undefined ||
      (state && !level.valid(state))
    ) {
      if (importing) throw new Error('Unrecognized level or progress')
      continue
    }
    result.entries[id] = normalized(level, state, entry.completed)
  }
  return result
}

function load() {
  try {
    const data = localStorage.getItem(storageKey) ?? localStorage.getItem(legacyKey)
    if (data) return readSave(data)
  } catch {
    sessionOnly.value = true
  }
  return defaults()
}

export const profile = reactive(load())
export const lastLevel = computed(() => findLevel(profile.last) ?? levels[0]!)
export const completed = computed(
  () => levels.filter((level) => profile.entries[level.id]?.completed).length,
)
export const resumeState = (level: Level) => profile.entries[level.id]?.state ?? ''
export const playLabel = (level: Level) =>
  resumeState(level) ? 'Continue' : profile.entries[level.id]?.completed ? 'Replay' : 'Play'

export function checkpoint(level: Level, state: string, solved: boolean) {
  profile.last = level.id
  profile.entries[level.id] = normalized(
    level,
    state,
    solved || profile.entries[level.id]?.completed === true,
  )
}

export function exportSave() {
  return JSON.stringify({ game, version, ...profile })
}

watch(
  profile,
  () => {
    try {
      localStorage.setItem(storageKey, exportSave())
      sessionOnly.value = false
    } catch {
      sessionOnly.value = true
    }
  },
  { flush: 'sync' },
)
