export const posts = [-4.65, -2.79, -0.93, 0.93, 2.79, 4.65]
export const pattern = [true, false, true, false, false, true]
const answer = pattern.map(Number).join('')
export const solved = (state: string) => state === answer
export const valid = (state: string) => /^[01]{6}$/.test(state)

const objects = [
  { id: 'fox', label: 'Wake the fox' },
  { id: 'bell', label: 'Ring the bell' },
  { id: 'door', label: 'Knock' },
  { id: 'maple', label: 'Shake the tree' },
  { id: 'boat', label: 'Rock the boat' },
  { id: 'wheel', label: 'Turn the waterwheel' },
  { id: 'vane', label: 'Turn the weather vane' },
  ...Array.from({ length: 5 }, (_, i) => ({ id: 'shutter-' + i, label: 'Shutters ' + (i + 1) })),
]

export function controls(state: string) {
  return [
    ...posts.map((_, i) => ({
      id: 'lamp-' + i,
      label:
        'Lantern ' + (i + 1) + (pattern[i] ? ', golden reflection on the lake' : ', dark water below'),
      pressed: state[i] === '1',
    })),
    ...objects,
  ]
}
