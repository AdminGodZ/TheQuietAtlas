import { sound } from './session'
import { useRouter } from 'vue-router'
import { lastLevel } from './progress'

// The atlas without an explicit ID selects the last saved island. Following
// a new level link in the same tab can leave a different atlas page behind it.
export function useReturn() {
  const router = useRouter()
  return (name: 'title' | 'atlas', id?: string) => {
    sound.menu(name === 'title' ? 'close' : 'page')
    const previous = router.options.history.state.back
    if (typeof previous === 'string') {
      const destination = router.resolve(previous)
      if (
        destination.name === name &&
        (!id || (destination.params.id || lastLevel.value.id) === id)
      ) {
        router.back()
        return
      }
    }
    void router.replace({ name, params: id ? { id } : {} })
  }
}
