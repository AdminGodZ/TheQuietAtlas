// Prints how every piece of card stands, for Blender. Without arguments the book
// lies open. "fold" follows it while it is shut and opened again in the game,
// with the mouse on each place in turn.
import { Binding } from '../../src/levels/paper-harbour/binding.ts'
import { curled, ground, open, poses, sliders, still, stoop } from '../../src/levels/paper-harbour/folding.ts'
import { brace, rig, upright } from '../../src/levels/paper-harbour/figure.ts'
import { facing, lands, printed } from '../../src/levels/paper-harbour/rules.ts'
import site from '../../src/levels/paper-harbour/layout.json' with { type: 'json' }

const stand = (half, extra) =>
  Object.fromEntries(Object.entries(poses(half, extra)).map(([name, m]) => [name, m.elements]))
if (process.argv[2] !== 'fold') console.log(JSON.stringify([stand(open)]))
else {
  const book = new Binding(),
    frames = []
  let clock = 0,
    last = 9
  const frame = () => {
    // Every few degrees is enough, and every few centimetres of the bent edge.
    const now = book.angle + 1.4 * book.bend + 2 * book.spring
    if (Math.abs(now - last) < 0.09 && !(book.angle === Math.PI && book.resting)) return
    last = now
    const half = (Math.PI - book.angle) / 2
    frames.push({ half, bend: book.bend, spring: book.spring, push: book.push })
  }
  for (const way of ['over', 'back']) {
    book.push = way
    do {
      book.step(1 / 120)
      clock++
      frame()
    } while (!(way === 'over' ? book.angle === Math.PI && book.resting : book.calm) && clock < 1200)
  }
  const { figure, bones, pose } = rig()
  const places = printed.flatMap((there, i) => (there ? [i] : []))
  const result = frames.map((f, n) => {
    const extra = { ...still, bend: f.bend, spring: f.spring }
    const mice = {}
    // The little ships go home before the book is shut, but nobody waits for them.
    const out = f.half > 1.2 ? 1 : Math.max(0, (f.half - 0.9) / 0.3)
    for (const name of sliders) extra[name] = site.sliders[name][n % 2] * out
    const opening = f.push === 'back' || (n > 0 && f.half > 1.5 && f.push === 'none')
    if (n % 2 === 0 || f.half < 0.05)
      for (const i of places) {
        if (opening && !lands(facing(i)) && !lands(i)) continue
        const carrying = n % 4 === 0
        const s = brace(
          { ...upright(), turn: i < 20 ? 0.42 : -0.28, tail: curled(i) },
          Math.min(1, (open - f.half) * 5 + 0.2),
          carrying,
        )
        s.rise = Math.max(0, stoop(f.half, i) + 0.6 * f.spring * Math.sin(f.half))
        s.lamp = +carrying
        pose(s, ground(f.half, f.bend, i))
        figure.updateMatrixWorld(true)
        mice[i] = Object.fromEntries(
          Object.entries(bones).map(([name, b]) => [name, [...b.matrixWorld.elements]]),
        )
      }
    return { ...f, cards: stand(f.half, extra), mice }
  })
  console.log(JSON.stringify(result))
}
