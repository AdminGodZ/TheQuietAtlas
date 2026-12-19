import { ref, shallowRef } from 'vue'
import { Soundscape } from '../sound'
import { profile } from './progress'
import type { Stage } from '../world/scene'

export const sound = new Soundscape()
export const audible = ref(false)
export const touring = ref(false)
export const stage = shallowRef<Stage>()
export const panel = ref<'settings' | 'credits' | null>(null)
sound.volume(profile.volume / 100)

export async function setSound(value: boolean) {
  await sound.toggle(value)
  audible.value = sound.enabled
  if (audible.value) sound.note(440)
}
