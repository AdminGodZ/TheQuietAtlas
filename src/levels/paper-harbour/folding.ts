import { Matrix4, Vector3 } from 'three'
import site from './layout.json' with { type: 'json' }

// The paper engineering of the book, worked out from its opening angle alone.
// "half" is half the angle between the two pages: a quarter turn lies open and
// zero is shut. Each piece of card keeps its size and only turns about its own
// creases, just as it would on a table. Coordinates start in the fold, on the
// level of the pages. The left page never moves.
export const { book, grid } = site
export const open = Math.PI / 2
const { sin, cos, tan, atan2, acos, asin, sqrt, max, min, PI } = Math
type P3 = [number, number, number]
const vec = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
const across = vec(1, 0, 0)
const basis = (x: Vector3, y: Vector3, z: Vector3, at: Vector3) =>
  new Matrix4().makeBasis(x, y, z).setPosition(at)
export const shift = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z)

// How far the right half has turned.
export const swing = (half: number) => PI - 2 * half
export const page = (right: boolean, half: number) =>
  right ? new Matrix4().makeRotationZ(swing(half)) : new Matrix4()

// The sheets of a page block slide on each other when a book is opened, which
// slants its edges. The spine is as wide as both blocks and turns half as far.
export const slant = (half: number) => tan(half / 2)
// The left cover rests on the sea, so the pages move over it by this much.
export const slide = (half: number) => book.block * (slant(half) - 1)

// One sheet standing across the fold on two creases that run off at an angle.
// Its own middle crease always stays halfway between the pages.
export function gable(half: number, z: number, arm: number, right: boolean) {
  const a = (arm * PI) / 180
  const lean = atan2(sin(a) * cos(half), cos(a)) - PI / 2
  const middle = vec(-cos(half), sin(half))
  const crease = vec(0, 0, cos(lean)).addScaledVector(middle, sin(lean))
  const turn = swing(half)
  const foot = right ? vec(cos(turn), sin(turn)) : vec(-1)
  foot.multiplyScalar(sin(a)).setZ(cos(a))
  if (!right) foot.negate()
  const ahead = vec().crossVectors(foot, crease)
  return basis(foot, crease, ahead, vec(0, 0, z)).scale(vec(1, 1, max(0.03, ahead.z / sin(a))))
}

// A strap under the page runs across the fold and is glued down on the other
// side. Opening the book pulls it, and it draws the sheet up by a short lever.
export const lift = (half: number) => half
// Falls towards the reader. The gap between two sheets closes with the sine of
// this angle, and everything glued on them is pressed flat by the same amount:
// what does not touch while the book is open never will.
const pressed = (m: Matrix4, a: number) => m.scale(vec(1, 1, max(0.03, sin(a))))
export function flag(half: number, x: number, z: number) {
  const a = lift(half)
  return pressed(basis(across, vec(0, sin(a), cos(a)), vec(0, -cos(a), sin(a)), vec(x, 0, z)), a)
}
// A shelf on two of them stays level.
export function deck(half: number, x: number, y: number, z: number) {
  const a = lift(half)
  return shift(x, y * sin(a), z + y * cos(a))
}
// A wall, a taller one behind it and the roof between them: four bars that lie
// on one line when the book is shut.
export type Shed = { at: number[]; front: number; deep: number; back: number }
export function shed(half: number, { at: [x, z], front, deep, back }: Shed) {
  const a = lift(half)
  const slope = front + deep - back
  const eave = [front * cos(a), front * sin(a)] as const
  const gap = [eave[0] + deep, eave[1]] as const
  const d = Math.hypot(...gap)
  const along = min(1, max(-1, (back * back + d * d - slope * slope) / (2 * back * d)))
  const b = atan2(gap[1], gap[0]) + acos(along)
  const ridge = [-deep + back * cos(b), back * sin(b)] as const
  const wall = (t: number, z0: number) =>
    pressed(basis(across, vec(0, sin(t), cos(t)), vec(0, -cos(t), sin(t)), vec(x, 0, z0)), a)
  const up = vec(0, ridge[1] - eave[1], ridge[0] - eave[0]).normalize()
  return {
    Front: wall(a, z!),
    Back: wall(b, z! - deep),
    Roof: pressed(basis(across, up, vec().crossVectors(across, up), vec(x, eave[1], z! + eave[0])), a),
  }
}
// Two rows of slotted discs. They close on each other like a trellis while the
// trunk leans over, and end up in one plane.
export function trellis(half: number, x: number, z: number, size: number) {
  const a = lift(half)
  const out = vec(0, -cos(a), sin(a))
  const other = vec(cos(a)).addScaledVector(out, sin(a))
  return basis(across, vec(0, sin(a), cos(a)), other, vec(x, 0, z)).scale(vec(size, size, size))
}

// A tapering tube with six sides, glued down along its front edge. Pressed flat
// it is half as wide again. All sides meet in one point far above it.
type Cone = { id: string; y: number; radius: number; apex: number }
export const lean = ({ radius, apex }: Cone) => Math.atan((radius * sqrt(3)) / 2 / apex)
export const wedge = ({ radius, apex }: Cone) => asin(radius / 2 / Math.hypot(radius, apex))
export function tower(half: number) {
  const { at, cones, gallery } = site.light
  const a = lift(half)
  const main = cones[0]!
  const face = (main.radius * sqrt(3)) / 2
  const settle = (c: Cone) => asin(sin(lean(c)) * sin(a))
  const front = a * (1 + lean(main) / open)
  const tilt = front - settle(main)
  const up = vec(0, sin(tilt), cos(tilt)),
    out = vec(0, -cos(tilt), sin(tilt))
  const tip = vec(at[0], 0, at[1]! + face).addScaledVector(
    vec(0, sin(front), cos(front)),
    Math.hypot(main.apex, face),
  )
  const axis = (y: number) => tip.clone().addScaledVector(up, y - main.apex)
  const parts: Record<string, Matrix4> = {}
  for (const c of cones) {
    const t = settle(c),
      w = wedge(c)
    const middle = vec().addScaledVector(up, -cos(t)).addScaledVector(out, sin(t))
    const rear = vec().addScaledVector(up, -cos(t)).addScaledVector(out, -sin(t))
    const spread =
      atan2(sin(w), cos(w) * cos(t)) + acos(cos(2 * w) / sqrt(cos(w) ** 2 * cos(t) ** 2 + sin(w) ** 2))
    const from = axis(c.y + c.apex)
    const side = (s: number) => vec(s * sin(spread)).addScaledVector(up, -cos(spread))
    const edge = (m: Vector3, s: number) =>
      m
        .clone()
        .multiplyScalar(cos(w))
        .add(vec(s * sin(w)))
    const place = (down: Vector3, first: Vector3, second: Vector3) => {
      const y = down.clone().negate().normalize()
      const x = second.clone().sub(first)
      x.addScaledVector(y, -x.dot(y)).normalize()
      return pressed(basis(x, y, vec().crossVectors(x, y), from), a)
    }
    const sides: [Vector3, Vector3][] = [
      [edge(middle, -1), edge(middle, 1)],
      [edge(middle, 1), side(1)],
      [side(1), edge(rear, 1)],
      [edge(rear, 1), edge(rear, -1)],
      [edge(rear, -1), side(-1)],
      [side(-1), edge(middle, -1)],
    ]
    sides.forEach(([f, s], i) => (parts[c.id + i] = place(f.clone().add(s), f, s)))
  }
  // Each half of the balcony folds down against the tower.
  const drop = up.clone().multiplyScalar(-cos(a))
  const ahead = drop.clone().addScaledVector(out, sin(a)),
    behind = drop.clone().addScaledVector(out, -sin(a))
  const c = axis(gallery)
  const back = ahead.clone().negate()
  parts.GalleryFront = basis(across, back, vec().crossVectors(across, back), c)
  parts.GalleryBack = basis(across, behind, vec().crossVectors(across, behind), c)
  // A railing is one bent strip, so it is pressed flat along with its floor.
  parts.RailFront = basis(across, up, ahead, c)
  parts.RailBack = basis(across, up, behind.clone().negate(), c)
  parts.Finial = basis(across, up, out, axis(cones[2]!.y + cones[2]!.apex))
  return parts
}

// A flap hinged along its top or its side. It opens with the sheet behind it.
const flap = (at: P3, angle: number, upright: boolean) =>
  shift(...at).multiply(upright ? new Matrix4().makeRotationY(angle) : new Matrix4().makeRotationX(angle))

export type Extras = { wheel: number; doors: number; mill: number; flap: number; flame: number }
export const still: Extras = { wheel: 0, doors: 0, mill: 0.4, flap: 0, flame: 1 }
// Every rigid piece of card by name.
export function poses(half: number, extra: Extras = still) {
  const left = page(false, half),
    right = page(true, half)
  const side = (x: number) => (x > 0 ? right : left)
  const all: Record<string, Matrix4> = {}
  const { town } = site
  for (const [name, z] of Object.entries(town.rows))
    for (const r of [false, true]) all[name + (r ? 'Right' : 'Left')] = gable(half, z, town.arm, r)
  const up = sin(lift(half))
  const { wheel, mill, doors } = town
  const pinned = (p: { on: string; at: number[] }, angle: number) =>
    all[p.on]!.clone()
      .multiply(shift(...(p.at as P3)))
      .multiply(new Matrix4().makeRotationZ(angle))
  all.Wheel = pinned(wheel, extra.wheel)
  all.Mill = pinned(mill, extra.mill)
  for (const s of [-1, 1]) {
    // The gate leans back at once, so its doors have to shut before anything else.
    const angle = s * max(0, (up - 0.95) / 0.05) ** 2 * (doors.ajar + (2.2 - doors.ajar) * extra.doors)
    const wall = all[s < 0 ? 'GateLeft' : 'GateRight']!
    all[s < 0 ? 'DoorLeft' : 'DoorRight'] = wall
      .clone()
      .multiply(flap([s * doors.at[0]!, 0, 0.012], angle, true))
  }
  for (const a of town.awnings) all[a.id] = all[a.on]!.clone().multiply(flap(a.at as P3, -a.ajar * up, false))
  for (const [name, m] of Object.entries(tower(half))) all[name] = left.clone().multiply(m)
  for (const [name, { at }] of Object.entries(site.flags))
    all[name] = side(at[0]!)
      .clone()
      .multiply(flag(half, at[0]!, at[1]!))
  // The crane's wings lift off its back, one to each side. The flame sits in its bowl.
  const { wings, bowl } = site
  for (const s of [-1, 1])
    all[s > 0 ? 'WingFront' : 'WingBack'] = all
      .Crane!.clone()
      .multiply(
        flap(
          [wings.at[0]!, wings.at[1]!, s * 0.03],
          s * up * ((s > 0 ? wings.front : wings.back) + extra.flap),
          false,
        ),
      )
  all.Flame = all
    .Beacon!.clone()
    .multiply(shift(bowl[0]!, bowl[1]!, bowl[2]!))
    .scale(vec(extra.flame, extra.flame, extra.flame))
  all.TabsLeft = left.clone()
  all.TabsRight = right.clone()
  for (const [name, s] of Object.entries(site.sheds))
    for (const [part, m] of Object.entries(shed(half, s)))
      all[name + part] = side(s.at[0]!).clone().multiply(m)
  site.trees.forEach(({ at, size }, i) => {
    all['Tree' + i] = side(at[0]!)
      .clone()
      .multiply(trellis(half, at[0]!, at[1]!, size))
  })
  return all
}

export const { columns, rows } = { columns: grid.x.length, rows: grid.z.length }
// Where a place lies on its own page.
export function spot(i: number): P3 {
  const cell = i % (columns * rows),
    right = i >= columns * rows
  return [(right ? 1 : -1) * grid.x[cell % columns]!, 0, grid.z[Math.floor(cell / columns)]!]
}
