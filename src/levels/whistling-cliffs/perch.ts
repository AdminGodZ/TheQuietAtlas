import * as T from 'three'
import { action } from '../../world/craft'
import type { Visit } from '../../world/isles/stage'
import { copies } from './copies'
import { pad } from './pads'
import { breath, calls } from './rules'

const { sin, cos, PI } = Math
const Y = new T.Vector3(0, 1, 0)

// Seven birds wait on a dead branch. Every call takes one of them away, and the
// wind leaves a flower of the stone that called in its place.
export function perch(v: Visit) {
  const { root } = v.world
  const branch = action(v.parts.piece('Snag'), 'breath', 'Dead branch')
  const places = Array.from({ length: breath }, (_, i) => {
    const mark = v.parts.piece('Perch' + i)
    const at = mark.position.clone()
    mark.removeFromParent()
    // The feet hold on to the wood a little below the place itself.
    at.y += 0.028
    return at
  })
  const birds = copies(v.parts, root, 'Bird', breath),
    heads = copies(v.parts, root, 'BirdHead', breath),
    folded = copies(v.parts, root, 'BirdFold', breath),
    left = copies(v.parts, root, 'BirdWingL', breath),
    right = copies(v.parts, root, 'BirdWingR', breath)
  const blooms = calls.map((_, i) => copies(v.parts, root, 'Bloom' + i, breath))
  for (const mesh of [...birds.meshes, ...heads.meshes, ...folded.meshes, ...blooms.flatMap((b) => b.meshes)])
    action(mesh, 'breath', 'Dead branch')
  const first = places[0]!,
    end = places[breath - 1]!
  const room = pad(root, [0, 0, 0], [0.62, first.distanceTo(end) / 2 + 0.75, 0.5], 'breath', 'Dead branch')
  room.position
    .copy(first)
    .add(end)
    .multiplyScalar(0.5)
    .setY((first.y + end.y) / 2 + 0.12)
  room.quaternion.setFromUnitVectors(Y, end.clone().sub(first).normalize())
  const q = new T.Quaternion(),
    e = new T.Euler(0, 0, 0, 'YXZ')
  const matrix = (at: T.Vector3, x: number, y: number, z: number, size: number) =>
    new T.Matrix4().compose(at, q.setFromEuler(e.set(x, y, z)), new T.Vector3().setScalar(size))
  // No two sit alike: one looks out to sea, two lean together, one preens.
  const seats = places.map((at, i) =>
    matrix(
      at,
      [0.02, -0.06, 0.05, 0, 0.09, -0.04, 0.02][i]!,
      [0.62, -0.7, 0.35, 0.95, -0.3, 0.75, -0.85][i]!,
      [0.05, -0.07, 0.08, 0, -0.05, 0.06, 0.03][i]!,
      1.18 + 0.05 * sin(5 * i),
    ),
  )
  // Every now and then one of them looks somewhere else, quickly, as birds do.
  const neck = new T.Vector3(0, 0.225, 0.04),
    one = new T.Vector3(1, 1, 1)
  const glance = (i: number, time: number) => {
    const slot = time * 0.31 + i * 0.37,
      n = Math.floor(slot)
    const aim = (k: number) => 1.15 * sin(12.9 * k + 4.1 * i)
    const f = T.MathUtils.smoothstep(slot - n, 0, 0.07)
    const turn = aim(n - 1) + (aim(n) - aim(n - 1)) * f
    return new T.Matrix4().compose(
      neck,
      new T.Quaternion().setFromEuler(new T.Euler(0.1 * sin(7 * n + i), turn, 0.12 * sin(3 * n + i))),
      one,
    )
  }
  const ahead = new T.Matrix4().setPosition(neck)
  // Loose rings over the open water beside the arch, away from the herd.
  const ring = (i: number, time: number, out: T.Vector3) => {
    const a = 0.42 * time + (i * 2 * PI) / 3.6,
      r = 1.5 + 0.4 * sin(2.3 * i)
    return out.set(-9.4 + r * cos(a), 4.4 + 0.8 * i + 0.3 * sin(a * 2 + i), 5.6 + r * sin(a))
  }
  // How far each bird is on its way from the branch (0) to the others (1).
  const away = new Float32Array(breath)
  const goal = new Float32Array(breath)
  const marks: number[] = Array.from({ length: breath }, () => -1)
  let last = 0,
    dance = 0
  const spot = new T.Vector3(),
    next = new T.Vector3()
  const way = (i: number, f: number, time: number, out: T.Vector3) => {
    const g = f * f * (3 - 2 * f)
    ring(i, time, out)
    if (dance > 0) {
      // When all is done they wheel around the whole crown of the cliff.
      const a = 0.5 * time + (i * 2 * PI) / breath
      out.lerp(spot2.set(-1.5 + 9 * cos(a), 9 + 2.2 * sin(a * 1.7 + i), 2.5 + 4.5 * sin(a)), dance)
    }
    out.lerp(places[i]!, 1 - g)
    // Down from the wood first, then up in a wide bow.
    out.z += 1.7 * sin(PI * g)
    out.y -= 0.55 * sin(PI * Math.min(1, 2.4 * f)) * (1 - g)
    return out
  }
  const spot2 = new T.Vector3()
  const fly = (i: number, time: number) => {
    const f = away[i]!,
      sense = goal[i]! >= f ? 1 : -1
    way(i, f, time, spot)
    way(i, T.MathUtils.clamp(f + 0.02 * sense, 0, 1), time + 0.03, next)
    const ahead = next.sub(spot).normalize()
    const side = new T.Vector3().crossVectors(Y, ahead).normalize()
    const m = new T.Matrix4().makeBasis(side, new T.Vector3().crossVectors(ahead, side), ahead)
    m.setPosition(spot)
    return m
      .multiply(new T.Matrix4().makeRotationZ(0.5 * f))
      .multiply(new T.Matrix4().makeRotationX(1.22))
      .scale(new T.Vector3().setScalar(1.25))
  }
  function draw(time: number) {
    const dt = T.MathUtils.clamp(time - last, 0, 0.1)
    last = time
    for (let i = 0; i < breath; i++) {
      const want = goal[i]!
      if (v.world.still) away[i] = want
      else if (away[i] !== want) {
        // They leave one by one and come back as a flock.
        const speed = want ? dt / 1.5 : dt / (1.0 + 0.07 * i)
        away[i] = T.MathUtils.clamp(away[i]! + Math.sign(want - away[i]!) * speed, 0, 1)
      }
    }
    const all = Array.from({ length: breath }, (_, i) => i)
    const sitting = all.filter((i) => away[i]! < 0.015),
      air = all.filter((i) => away[i]! >= 0.015)
    const flying = air.map((i) => fly(i, time))
    birds.show([...sitting.map((i) => seats[i]!), ...flying])
    heads.show([
      ...sitting.map((i) => seats[i]!.clone().multiply(v.world.still ? ahead : glance(i, time))),
      ...flying.map((m) => m.clone().multiply(ahead)),
    ])
    folded.show(sitting.map((i) => seats[i]!))
    const wing = (side: number) =>
      flying.map((m, n) => {
        const i = air[n]!,
          f = away[i]!
        // Hard work on the way up, then they glide between short bursts.
        const hurry = 1 - T.MathUtils.smoothstep(f, 0.55, 1)
        const beat = sin(time * (13 + 11 * hurry) + 1.9 * i)
        const work = Math.max(hurry, Math.max(0, sin(time * 1.3 + 2.1 * i)))
        const lift = 0.16 + work * 0.75 * beat
        return m.clone().multiply(
          new T.Matrix4().compose(
            new T.Vector3(0.045 * side, 0.185, -0.004),
            // The body of a flying bird lies level, so its wings turn with it.
            new T.Quaternion()
              .setFromEuler(new T.Euler(-1.22, 0, 0))
              .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), lift * side)),
            one,
          ),
        )
      })
    left.show(wing(1))
    right.show(wing(-1))
    blooms.forEach((bloom, k) =>
      bloom.show(
        all
          .filter((i) => marks[i] === k && away[i]! > 0.12)
          .map((i) => {
            const f = T.MathUtils.smoothstep(away[i]!, 0.12, 0.42)
            // It opens a little too far and settles.
            const size = f * (1 + 0.35 * sin(PI * f)) * [0.6, 0.7, 0.6, 0.6, 0.5, 0.6][k]!
            return matrix(
              flowerAt.copy(places[i]!).add(stem),
              0.72 + 0.03 * sin(time * 1.7 + i),
              0.18 * sin(3 * i),
              0.1 * cos(5 * i) + 0.05 * sin(time * 2.1 + 2 * i),
              size,
            )
          }),
      ),
    )
  }
  const flowerAt = new T.Vector3(),
    stem = new T.Vector3(0, 0.16, 0.03)
  return {
    branch,
    // The phrase so far. At once when an old game is taken up again.
    set(phrase: string, at_once: boolean) {
      for (let i = 0; i < breath; i++) {
        goal[i] = i < phrase.length ? 1 : 0
        if (i < phrase.length) marks[i] = calls.indexOf(phrase[i] as (typeof calls)[number])
        if (at_once) away[i] = goal[i]!
      }
    },
    // At the end all seven fly, whether they were called or not.
    celebrate(f: number) {
      dance = f
      if (f > 0) goal.fill(1)
    },
    draw,
  }
}
