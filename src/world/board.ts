import type { Opening } from '../game/types'

// The home for play that suits the shape of the screen: the tall view on a phone
// held upright, and on any other upright screen where it shows the board larger.
// A phone held sideways has hardly any height, and may have a low view of its own.
export function boardView(opening: Opening | undefined, aspect: number, height = Infinity) {
  if (opening?.lowView && height < 480 && aspect > 1.6) return opening.lowView
  const wide = opening?.playView,
    tall = opening?.tallView
  if (!wide || !tall || aspect >= 1) return wide
  const span = (view: typeof wide) => Math.max(view.height, view.width / aspect)
  return aspect < 0.7 || span(tall) < span(wide) ? tall : wide
}
