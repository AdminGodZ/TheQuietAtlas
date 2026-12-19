import { useRouter } from 'vue-router'

// Consume the previous in-game screen when it is the intended destination.
// A direct link may have come from another site, so give it an internal fallback.
export function useReturn() {
  const router = useRouter()
  return (name: 'title' | 'atlas', id?: string) => {
    const previous = router.options.history.state.back
    if (typeof previous === 'string' && router.resolve(previous).name === name) {
      router.back()
    } else {
      void router.replace({ name, params: id ? { id } : {} })
    }
  }
}
