// Tell a pointer that comes to rest on something from one that is only passing
// over it. A mouse that sweeps across a list on its way elsewhere sets nothing
// off. One that slows down does, and so does one that keeps wandering inside.
const rest = 130,
  linger = 650,
  tremor = 3

export function settled(act: () => void) {
  let timer = 0,
    since = 0,
    x = 0,
    y = 0
  function wait(e: PointerEvent) {
    window.clearTimeout(timer)
    x = e.clientX
    y = e.clientY
    const left = Math.max(0, since + linger - e.timeStamp)
    timer = window.setTimeout(() => {
      timer = 0
      act()
    }, Math.min(rest, left))
  }
  return {
    pointerenter(e: PointerEvent) {
      since = e.timeStamp
      wait(e)
    },
    pointermove(e: PointerEvent) {
      if (timer && Math.hypot(e.clientX - x, e.clientY - y) > tremor) wait(e)
    },
    pointerleave() {
      window.clearTimeout(timer)
      timer = 0
    },
  }
}
