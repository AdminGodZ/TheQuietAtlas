import * as T from 'three'
import { skinOf } from '../../world/pelt'
import type { Models } from '../../world/models'
import { crowd, image, slot, space, type Crowd, type Look } from './body'
import { finish } from './finishes'
import { middle } from './play'
import { acts } from './rules'
import { halos } from './halo'
import { grown, lit, type Thing } from './places'
import { cell, chord, cut, moor, pass, type Layer, type Slice, type Three } from './space'

// The three ways a thing meets the slice: a box shows its share, something round
// grows and shrinks, and a ring in a wall keeps its thickness while it closes.
type Way = 'box' | 'round' | 'inset'
interface Kind {
  crowds: Crowd[]
  way: Way
  // How far from its middle the thing still shows.
  wide: number
}
// Half the size of the boxes, across their front and in depth, in metres.
const boxes: Record<string, [number, number]> = {
  Planter: [1, 1],
  Basin: [1, 1],
  Bed: [1, 1],
  Wall: [1, 0.3],
  WallOpen: [1, 0.3],
  Pier: [0.52, 0.52],
  CornerBed: [0.99, 0.99],
  CornerMoss: [0.99, 0.99],
  Stair: [0.87, 1.25],
}
// How far the walk around the court reaches, and the lowest step at the water.
const brink = 0.99,
  strand = 1.36
const boxOf = (name: string) => boxes[name] ?? (/Bed$/.test(name) ? boxes.Bed : undefined)

export function garden(root: T.Object3D, piece: Models['piece']) {
  const kinds = new Map<string, Kind>()
  const glow = halos(root)
  function kind(name: string, thing: Thing) {
    const known = kinds.get(name)
    if (known) return known
    const box = boxOf(name)
    const way: Way = box ? 'box' : thing.wall !== undefined ? 'inset' : 'round'
    const model = piece(name === 'Step' ? 'PaverA' : name, new T.Group())
    model.updateMatrixWorld(true)
    const crowds: Crowd[] = []
    let wide = 0
    model.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const stuff = o.material.name as string
      const look: Look = box ? { box } : way === 'inset' ? { inset: Math.max(0, thing.wide!) } : {}
      const m = finish(
        stuff === 'Planter' && name.startsWith('Wall') ? 'Wall' : stuff,
        look,
        way + (box ?? '').toString() + (way === 'inset' ? thing.wide : ''),
      )
      const skin = skinOf(o, model)
      const at = skin.getAttribute('position')
      for (let i = 0; i < at.count; i++) wide = Math.max(wide, Math.hypot(at.getX(i), at.getZ(i)))
      const c = crowd(skin, m, room(name), box !== undefined, !flat.test(name + ' ' + stuff))
      c.mesh.name = name + ' ' + stuff
      root.add(c.mesh)
      crowds.push(c)
    })
    const made = { crowds, way, wide }
    kinds.set(name, made)
    return made
  }
  // Inlays and stones in the gravel throw no shadow anybody could see.
  const flat = /^(Seal|Paver|Step|Tide)|(Brass|Nacre|Water|Crystal)$/
  const room = (name: string) => (/Planter|Paver|Wall|Basin/.test(name) ? 260 : 90)

  let still: Thing[] = []
  let shown = -1
  // At the end every side of the island shows a court of its own.
  const others = new Map<number, Thing[]>()
  let apart = false
  const actOf = (n: number) => (apart && n ? Math.min(acts.length - 1, [3, 1, 0, 0, 2][n + 2]!) : shown)
  function standing(n: number) {
    const act = actOf(n)
    if (act === shown) return still
    if (!others.has(act)) others.set(act, grown(act))
    return others.get(act)!
  }
  const movers = /^(Lantern|Seal|Step)/
  // What nobody could make out in the haze.
  const small = /^(Tide|Bowl|Crag)/
  // What stands high enough to leave an image on the water.
  const high = /Great$|^Wall|Ring$|^Pier|^Bowl/
  // From afar a simpler tree does.
  const far = (name: string) => (/(Great|Tree|Lantern|Ring)$/.test(name) ? name + 'Far' : name)
  // A turn shows many trees at once. A small screen gets the simpler ones meanwhile.
  const plain = (s: Slice) => s.angle > 0 && Math.min(innerWidth, innerHeight) < 520

  function put(s: Slice, l: Layer, thing: Thing) {
    const mark: [number, number, number, number] = [thing.season, thing.stone, thing.size, thing.turn]
    const item = { centre: thing.at, mark, lift: thing.lift, glow: thing.glow ?? 0 }
    const name = l.n || (plain(s) && /Great$/.test(thing.name)) ? far(thing.name) : thing.name
    const known = kinds.get(name) ?? kind(name, thing)
    if (known.way === 'box') {
      const seen = cut(s, l, thing.at, thing.reach!)
      if (!seen) return
      const [a, b, c, d] = seen
      const at = [moor(l, 0, a, b, brink), b, moor(l, 1, c, d, brink), d]
      // Which way a wall or a stair faces depends on the direction it closes.
      const wall = thing.reach!.indexOf(Math.min(...thing.reach!))
      const faces = thing.name.startsWith('Wall') ? wall : thing.name === 'Stair' ? longest(thing.reach!) : -1
      if (faces >= 0) mark[3] = Math.abs(s.into[faces]!) > 1e-6 && Math.abs(s.across[faces]!) < 1e-6 ? 0 : 1
      for (const c of known.crowds) c.put(at, item, l.n)
      return
    }
    if (known.way === 'round') {
      const [a, b, d] = pass(s, l, thing.at)
      const across = moor(l, 0, a, 0, strand),
        into = moor(l, 1, b, 0, strand)
      // Nothing reaches into the next row of cells, not even a wide crown: it is
      // flatter in the direction nobody sees.
      const share = 1 - ((d * cell) / Math.min(known.wide * thing.size, 1.96)) ** 2
      if (share > 0.01) {
        const small = Math.sqrt(share)
        mark[2] = thing.size * small
        for (const c of known.crowds) c.put([across, into, 0], item, l.n)
        if (thing.glow && thing.name === 'Lantern') {
          const i = slot(l.n),
            { x, y, z, w } = space.spot.value[i]!,
            m = space.middle.value[i]!
          glow.put(
            x + (across - m.x) * cell * w,
            y + 1.29 * small * w,
            z - (into - m.y) * cell * w,
            1.9 * small * w * (l.n ? 1.25 : 1),
            thing.glow * (l.n ? 0.9 : 1),
          )
        }
      }
      return
    }
    // Something in a wall: find where the slice runs through that wall.
    const w = thing.wall!
    const side = Math.abs(s.across[w]!) > 1e-6
    if (!side && Math.abs(s.into[w]!) < 1e-6) return
    const low: Three = [-9, -9, -9],
      high: Three = [15, 15, 15]
    low[w] = thing.at[w]! - 0.01
    high[w] = thing.at[w]! + 0.01
    const way = side ? s.across : s.into,
      run = side ? s.into : s.across
    const through = chord(l.from, way, run, low, high)
    if (!through) return
    const t = (through[0] + through[1]) / 2
    const p = [0, 1, 2].map((i) => l.from[i]! + way[i]! * t) as Three
    const d = [0, 1, 2].map((i) => thing.at[i]! - p[i]!) as Three
    const along = d[0] * run[0] + d[1] * run[1] + d[2] * run[2]
    const off = [0, 1, 2].reduce((sum, i) => (i === w ? sum : sum + (d[i]! - run[i]! * along) ** 2), 0)
    const full = Math.abs(thing.wide!)
    const share = 1 - (4 * off) / full ** 2
    // Only the part of the wall that is there can hold it.
    if (share < 0.015 || p.some((v, i) => i !== w && i !== run.indexOf(Math.max(...run)) && (v < 0 || v > 5)))
      return
    mark[3] = side ? 1 : 0
    const at = side ? [t, along, Math.sqrt(share)] : [along, t, Math.sqrt(share)]
    for (const c of known.crowds) c.put(at, item, l.n)
  }
  const longest = (r: Three) => r.indexOf(Math.max(...r))

  return {
    fill(act: number) {
      if (act === shown) return
      still = grown(act)
      shown = act
    },
    // Only the lanterns and the seals, which change while everything else rests.
    move(s: Slice, all: Layer[], lanterns: readonly Three[], steps: readonly Thing[] = []) {
      const moving = lit(shown, lanterns)
      glow.clear()
      const mine = [...kinds].flatMap(([name, k]) => (movers.test(name) ? k.crowds : []))
      for (const c of mine) c.clear()
      for (const l of [...all].sort((a, b) => Math.abs(a.n) - Math.abs(b.n)))
        if (space.veils.value[slot(l.n)]! < 1) {
          const act = actOf(l.n)
          const list = act === shown ? moving : lit(act, acts[act]!.seals.map(middle))
          for (const t of list) put(s, l, t)
          if (!l.n) for (const t of steps) put(s, l, t)
        }
      for (const [name, k] of kinds) if (movers.test(name)) for (const c of k.crowds) c.flush()
      glow.flush()
    },
    draw(s: Slice, all: Layer[], unfolded = false) {
      apart = unfolded
      for (const [name, k] of kinds) if (!movers.test(name)) for (const c of k.crowds) c.clear()
      // The slice itself comes first: only that throws shadows.
      for (const l of [...all].sort((a, b) => Math.abs(a.n) - Math.abs(b.n))) {
        if (space.veils.value[slot(l.n)]! >= 1) continue
        for (const t of standing(l.n)) if (!l.n || !small.test(t.name)) put(s, l, t)
      }
      const own = all.find((l) => !l.n)!
      if (space.steep.value > 0) for (const t of still) if (high.test(t.name)) put(s, { ...own, n: image }, t)
      for (const [name, k] of kinds) if (!movers.test(name)) for (const c of k.crowds) c.flush()
    },
    dispose: glow.dispose,
  }
}
