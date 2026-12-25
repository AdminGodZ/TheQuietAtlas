import { ref, shallowRef, watch } from 'vue'
import { Soundscape } from '../sound'
import { profile } from './progress'
import type { Stage } from '../world/scene'

export const sound = new Soundscape()
export const audible = ref(false)
export const touring = ref(false)
export const stage = shallowRef<Stage>()
// The island that stands ready on the stage, which can be shown at once.
export const standing = { id: '' }
export const panel = ref<'about' | 'settings' | 'credits' | 'badges' | null>(null)
export const featured = ref('')
export function showBadges(id: string) {
  featured.value = id
  panel.value = 'badges'
}
sound.volume(profile.volume / 100)
watch(panel, (next) => sound.menu(next === 'badges' ? 'medal' : next ? 'press' : 'close'))

export async function setSound(value: boolean) {
  try {
    await sound.toggle(value)
  } catch (error) {
    sound.dispose()
    console.warn('Could not start audio', error)
  }
  audible.value = sound.enabled
  if (audible.value) sound.menu('preview')
}
