import type { Opening } from '../game/types'

// The home for play that suits the shape of the screen: the tall view on a phone
// held upright, and on any other upright screen where it shows the board larger.
export function boardView(opening: Opening | undefined, aspect: number) {
  const wide = opening?.playView,
    tall = opening?.tallView
  if (!wide || !tall || aspect >= 1) return wide
  const span = (view: typeof wide) => Math.max(view.height, view.width / aspect)
  return aspect < 0.7 || span(tall) < span(wide) ? tall : wide
}
