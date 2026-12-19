import { width, scenery } from './air'
import artwork from './lantern.svg?raw'
import type { Soundscape } from './sound'

const posts = [260, 460, 679, 908, 1135, 1309]
const lights = [true, false, true, false, false, true]
const scale = [293.66, 369.99, 440, 493.88, 587.33, 739.99]
const solution = lights.map(Number).join('')

export function ferry(sound: Soundscape, save: (arrangement: string) => void) {
  const scene = document.querySelector<HTMLElement>('#ferry')!
  const group = document.querySelector<HTMLElement>('#lamps')!
  const message = document.querySelector<HTMLElement>('#discovery')!
  const animate = scenery(
    'boathouse',
    posts.filter((_, i) => lights[i]),
  )
  let lit = posts.map(() => false)
  let solved = false

  const lanterns = posts.map((x, i) => {
    const lamp = document.createElement('button')
    lamp.style.left = (x / width) * 100 + '%'
    lamp.className = 'lamp'
    // A distinct ID for each brass lamp keeps the SVG fills local to the instance.
    lamp.innerHTML = artwork.replace(/(id="|url\(#)(\w+)/g, '$1$2' + i)
    lamp.addEventListener('click', () => {
      if (solved) return
      lit[i] = !lit[i]
      sound.note(scale[i]! * (lit[i] ? 1 : 0.5))
      update(true)
    })
    group.append(lamp)
    return lamp
  })

  function update(feedback: boolean) {
    const arrangement = lit.map(Number).join('')
    solved = arrangement === solution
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

  return {
    animate,
    open,
    reset() {
      lit.fill(false)
      update(true)
      sound.note(220)
    },
    finished: (arrangement: string) => arrangement === solution,
  }
}
