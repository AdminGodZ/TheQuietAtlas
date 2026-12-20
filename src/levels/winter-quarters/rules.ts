// Five detents per wheel. Each stroke steps its own index and the
// neighbouring escapement in reverse. The observations are the sole source
// for the artwork, the accessible descriptions and the win condition.
export const detents = 5
export const notation = ['Crescent', 'Sun', 'Peak', 'Star'] as const
export const start = [1, 2, 2, 3] as const
export const observations = {
  field: [
    { key: 2, bearing: 4 },
    { key: 0, bearing: 3 },
  ],
  library: [
    { key: 3, bearing: 2 },
    { key: 1, bearing: 1 },
  ],
} as const
const bearings = [...observations.field, ...observations.library]
export const wrap = (x: number) => ((x % detents) + detents) % detents
export const aligned = (values: readonly number[]) =>
  values.length === start.length && bearings.every(({ key, bearing }) => values[key] === bearing)
export function stroke(values: readonly number[], key: number, dir: 1 | -1 = 1) {
  return values.map((v, i) => wrap(v + dir * (i === key ? 1 : i === key + 1 ? -1 : 0)))
}

export function pack(open: boolean, settings: readonly number[], pending = false) {
  if (!open && start.every((v, i) => v === settings[i])) return ''
  return 'n' + Number(open) + settings.join('') + (pending ? '~' : '')
}
export const unpack = (state: string) => ({
  open: state[1] === '1',
  settings: state ? Array.from(state.slice(2, 6), Number) : ([...start] as number[]),
})
export function valid(state: string) {
  return /^n[01][0-4]{4}~?$/.test(state) && (!state.endsWith('~') || aligned(unpack(state).settings))
}
export const solved = (state: string) =>
  valid(state) && !state.endsWith('~') && aligned(unpack(state).settings)

// A played melody has no equivalent position on the new mechanism. Keep
// the discovered case and honour completed runs, including their final animation.
export function upgrade(state: string) {
  if (/^w[01]13023~?$/.test(state)) {
    const result: number[] = Array.from(start)
    for (const { key, bearing } of bearings) result[key] = bearing
    return pack(state[1] === '1', result)
  }
  if (/^w[01][0-3]{0,4}$/.test(state)) return pack(state[1] === '1', start)
  return state
}

const direction = ['top', 'upper right', 'lower right', 'lower left', 'upper left']
const observed = (source: keyof typeof observations) =>
  observations[source].map(({ key, bearing }) => notation[key] + ', ' + direction[bearing]).join('. ')

const inventory = [
  ['refuge', 'Look inside the shelter'],
  ['camp', 'View the expedition camp'],
  ['river', 'Look along the bridge'],
  ['hand', 'View the giant’s hand'],
  ['works', 'Inspect the clockworks'],
  ['eye', 'Brass eyepiece'],
  ['pilot', 'Miner’s lamp'],
  ['owlet', 'Little owl'],
  ['owl', 'Barn owl'],
  ['nest', 'Nest lantern'],
  ['gear', 'Inspection hatch'],
  ['flywheel', 'Flywheel'],
  ['dial', 'Survey gauge'],
  ['awning', 'Tent flaps'],
  ['box', 'Field instrument'],
  ['lid', 'Carved lid'],
  ['map', 'Celestial chart'],
  ['stove', 'Camp stove'],
  ['fire', 'Watch fire'],
  ['lamp', 'Storm lantern'],
  ['pan', 'Kettle'],
  ['flag', 'Expedition banner'],
  ['sled', 'Sledge'],
  ['spruce', 'Snowy branches'],
  ['bridge', 'Bridge ropes'],
  ['lamp-bridge', 'Bridge lantern'],
  ['ice', 'Ice floe'],
  ...notation.map((name, index) => ['key-' + index, name + ' plate']),
  ['thumb', 'Thumb latch'],
  ['lens', 'Survey telescope'],
  ['pendulum', 'Hanging talisman'],
  ['bin', 'Supply chest'],
]
export function controls(state: string) {
  const { open, settings } = unpack(state)
  return inventory.map(([id, label]) => {
    const description = id!.startsWith('key-')
      ? 'Index at ' + direction[settings[Number(id!.slice(4))]!]
      : id === 'box' && open
        ? observed('field')
        : id === 'map'
          ? observed('library')
          : undefined
    return { id: id!, label: label!, description }
  })
}
