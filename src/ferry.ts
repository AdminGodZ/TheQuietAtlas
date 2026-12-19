import { pattern as lights, posts } from './world/craft'
import { makeScene } from './world/scene'
import type { Soundscape } from './sound'

const scale = [293.66, 369.99, 440, 493.88, 587.33, 739.99]
const solution = lights.map(Number).join('')

export function ferry(sound: Soundscape, save: (arrangement: string) => void) {
  const scene = document.querySelector<HTMLElement>('#ferry')!
  const group = document.querySelector<HTMLElement>('#lamps')!
  const message = document.querySelector<HTMLElement>('#discovery')!
  let world: ReturnType<typeof makeScene> | undefined
  function animate(active: boolean, still: boolean) {
    world?.animate(active, still)
  }
  document.querySelector<HTMLButtonElement>('#recenter')!.onclick = () => world?.recenter()
  let lit = posts.map(() => false)
  let solved = false

  function toggle(i: number) {
    if (solved) return
    lit[i] = !lit[i]
    sound.note(scale[i]! * (lit[i] ? 1 : 0.5))
    update(true)
  }
  const lanterns = posts.map((_, i) => {
    const lamp = document.createElement('button')
    lamp.className = 'lamp'
    lamp.onclick = () => toggle(i)
    lamp.onfocus = () => world?.focus(i, true)
    lamp.onblur = () => world?.focus(i, false)
    group.append(lamp)
    return lamp
  })
  for (const [key, label] of Object.entries({
    fox: 'Wake the fox',
    bell: 'Ring the bell',
    door: 'Knock',
    maple: 'Shake the tree',
    boat: 'Rock the boat',
    wheel: 'Turn wheel',
    vane: 'Turn weather vane',
    ...Object.fromEntries(Array.from({ length: 5 }, (_, i) => ['shutter-' + i, 'Shutters ' + (i + 1)])),
  })) {
    const button = document.createElement('button')
    button.textContent = label
    button.className = 'instrument'
    button.onclick = () => world?.keyboard(key)
    document.querySelector('#instruments')!.append(button)
  }
  function update(feedback: boolean) {
    const arrangement = lit.map(Number).join('')
    solved = arrangement === solution
    world?.update(arrangement, solved)
    scene.classList.toggle('solved', solved)
    message.hidden = !solved
    lanterns.forEach((lamp, i) => {
      lamp.setAttribute('aria-pressed', String(lit[i]))
      lamp.setAttribute(
        'aria-label',
        'Lantern ' + (i + 1) + (lights[i] ? ', golden reflection on the lake' : ', dark water below'),
      )
      lamp.disabled = solved
    })
    if (feedback) {
      save(arrangement)
      if (solved) {
        const chord = [293.66, 440, 587.33, 739.99]
        chord.forEach((hz, i) => sound.note(hz, 0.32 + i * 0.22))
        message.querySelector('button')?.focus({ preventScroll: true })
      }
    }
  }

  function open(arrangement: string) {
    lit = posts.map((_, i) => arrangement[i] === '1')
    update(false)
  }

  const canvas = document.querySelector<HTMLCanvasElement>('#boathouse')!
  if (canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' })) {
    world = makeScene(canvas, sound, toggle)
  } else {
    document.querySelector<HTMLElement>('#unsupported')!.hidden = false
  }
  return {
    title(on: boolean) {
      world?.title(on)
    },
    animate,
    open,
    reset() {
      world?.reset()
      lit.fill(false)
      update(true)
      sound.note(220)
    },
    finished: (arrangement: string) => arrangement === solution,
  }
}
