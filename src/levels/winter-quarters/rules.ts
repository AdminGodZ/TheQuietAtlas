// The strip in the scene, the sound and the latch all use the same score.
// Save only completed strokes. A partial phrase can be resumed at any speed.
export const score = [1, 3, 0, 2, 3] as const
export const notation = ['Crescent', 'Sun', 'Peak', 'Star']
export const complete = (notes: readonly number[]) =>
  notes.length === score.length && notes.every((n, i) => n === score[i])
export function valid(state: string) {
  if (!/^w[01][0-3]{0,5}~?$/.test(state)) return false
  const queued = state.endsWith('~')
  const notes = state.slice(2, queued ? -1 : undefined)
  return notes.length < score.length ? !queued : complete(Array.from(notes, Number))
}
export const solved = (state: string) => state.length === score.length + 2 && valid(state)
export function pack(open: boolean, notes: readonly number[], pending = false) {
  return !open && notes.length === 0
    ? ''
    : 'w' + (open ? '1' : '0') + notes.join('') + (pending ? '~' : '')
}
export const unpack = (s: string) => ({
  open: s[1] === '1',
  notes: Array.from(s.slice(2).replace('~', ''), Number),
})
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
export const controls = (_state: string) => inventory.map(([id, label]) => ({ id: id!, label: label! }))
