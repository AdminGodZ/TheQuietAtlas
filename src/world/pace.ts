// Trade resolution for a steady picture, but only on a machine that is late with
// its frames. A fast one always draws every pixel. Some are slow for another
// reason, such as a battery saver that holds the browser to 30 frames. There
// fewer pixels gain nothing, so put them back and leave it at that.
const step = 0.84
const least = 0.59
const settle = 20
const sample = 45

export function pacing() {
  let scale = 1,
    skip = settle,
    settled = false,
    // The last resolution that was worth it, and how long its frames took.
    proven = { scale: 1, span: 0 }
  const spans: number[] = []
  function change(to: number) {
    scale = to
    skip = settle
    return true
  }
  return {
    get scale() {
      return scale
    },
    // A new view. It may be lighter than the last one, so try a step up.
    restart() {
      scale = Math.min(1, scale / step)
      skip = settle
      settled = false
      proven = { scale, span: 0 }
      spans.length = 0
    },
    // Tell it how long each frame took. It answers whether the scale changed.
    frame(span: number, target: number) {
      // A pause is not a slow frame: another tab, a dialog, a new shader.
      if (settled || span > 400) return false
      if (skip > 0) {
        skip--
        return false
      }
      spans.push(span)
      if (spans.length < sample) return false
      const typical = spans.sort((a, b) => a - b)[sample >> 1]!
      spans.length = 0
      const late = typical > target * 1.34
      if (!late || scale === proven.scale || typical < proven.span * 0.93)
        proven = { scale, span: typical }
      if (late && scale * step >= least && scale * step > proven.scale * step ** 2.5)
        return change(scale * step)
      // Frames last a whole number of screen refreshes, so one step down may
      // not show. Two without any gain mean that pixels are not the trouble.
      if (!late || scale === proven.scale) return false
      settled = true
      return change(proven.scale)
    },
  }
}
