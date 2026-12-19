import compass from './compass.svg?inline'
import cinzel from '@fontsource/cinzel/LICENSE?raw'
import marcellus from '@fontsource/marcellus/LICENSE?raw'
import './base.css'
import './ferry.css'
import { scenery } from './air'
import { Soundscape } from './sound'
import { ferry } from './ferry'

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const favicon = document.createElement('link')
favicon.rel = 'icon'
favicon.href = compass
document.head.append(favicon)
get('licenses').textContent = cinzel + '\n' + marcellus
const sound = new Soundscape()
const observatory = scenery('observatory')
const panel = get<HTMLDialogElement>('panel')
const begin = get('begin')
const audio = get<HTMLInputElement>('audio')
const volume = get<HTMLInputElement>('volume')
const still = get<HTMLInputElement>('still')
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)')
const storageKey = 'quiet-atlas.v1'

function load() {
  const defaults = { lamps: '', volume: 50, still: systemMotion.matches }
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    if (typeof data.lamps === 'string' && /^[01]{6}$/.test(data.lamps)) defaults.lamps = data.lamps
    if (Number.isFinite(data.volume)) defaults.volume = Math.min(100, Math.max(0, data.volume))
    if (typeof data.still === 'boolean') defaults.still = data.still
  } catch {
    /* Local storage can be unavailable in private or embedded windows. */
  }
  return defaults
}

const state = load()
const save = () => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state))
  } catch {
    /* Retain in memory. */
  }
}
const room = ferry(sound, (lamps) => {
  state.lamps = lamps
  save()
})
let playing = false

function motion() {
  document.documentElement.classList.toggle('still', state.still)
  const paused = document.hidden || panel.open
  observatory(!playing && !paused, state.still)
  room.animate(playing && !paused, state.still)
}

function screen(game: boolean, focus = true) {
  playing = game
  get('home').inert = playing
  get('ferry').inert = !playing
  if (playing) {
    room.open(room.finished(state.lamps) ? '' : state.lamps)
    get('home-button').focus({ preventScroll: true })
  } else {
    begin.querySelector('span')!.textContent = room.finished(state.lamps)
      ? 'Replay'
      : state.lamps.includes('1')
        ? 'Resume'
        : 'Begin'
    if (focus) begin.focus({ preventScroll: true })
  }
  motion()
}

function icon(id: string, name: string, title: string) {
  const button = get(id)
  button.querySelector('use')!.setAttribute('href', '#' + name)
  button.setAttribute('aria-label', title)
  button.title = title
}

async function soundOn(on: boolean) {
  await sound.toggle(on)
  if (sound.enabled) sound.note(440)
  audio.checked = sound.enabled
  icon('sound', sound.enabled ? 'audible' : 'muted', sound.enabled ? 'Mute sound' : 'Enable sound')
}

begin.onclick = () => {
  sound.note(293.66)
  sound.note(440, 0.16)
  screen(true)
}
get('home-button').onclick = get('return').onclick = () => screen(false)
get('reset').onclick = room.reset
get('sound').onclick = () => void soundOn(!sound.enabled)
audio.onchange = () => void soundOn(audio.checked)
volume.valueAsNumber = state.volume
sound.volume(state.volume / 100)
volume.oninput = () => {
  state.volume = volume.valueAsNumber
  sound.volume(state.volume / 100)
  save()
}
volume.onchange = () => {
  if (state.volume && !sound.enabled) void soundOn(true)
  else sound.note(440)
}
still.checked = state.still
still.onchange = () => {
  state.still = still.checked
  save()
  motion()
}
for (const section of ['settings', 'credits']) {
  const button = get(section)
  button.onclick = () => {
    get('panel-name').textContent = button.textContent
    get('preferences').hidden = section !== 'settings'
    get('acknowledgments').hidden = section !== 'credits'
    panel.showModal()
    motion()
  }
}
get('dismiss').onclick = () => panel.close()
panel.onclose = motion
panel.onclick = (event) => {
  if (event.target !== panel) return
  const rect = panel.getBoundingClientRect()
  if (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  )
    panel.close()
}
get('fullscreen').hidden = !document.fullscreenEnabled
get('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    get('fullscreen').hidden = true
  }
}
document.onfullscreenchange = () => {
  const full = document.fullscreenElement
  icon('fullscreen', full ? 'shrink' : 'expand', full ? 'Exit full screen' : 'Full screen')
}
document.addEventListener('visibilitychange', motion)
document.addEventListener('keydown', (e) => {
  if (panel.open || document.fullscreenElement) return
  if (e.key === 'Escape' && playing) screen(false)
  if (!playing && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
    const items = [...document.querySelectorAll('nav button')] as HTMLButtonElement[]
    const idx = items.findIndex((el) => el === document.activeElement)
    items[idx < 0 ? 0 : (idx + (e.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length]?.focus()
    e.preventDefault()
  }
})
screen(false, false)
