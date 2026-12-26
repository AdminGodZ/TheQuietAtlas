import * as T from 'three'
import { action } from '../../world/craft'
import type { Visit } from '../../world/isles/stage'
import { copies } from './copies'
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
    return at
  })
  const birds = copies(v.parts, root, 'Bird', breath),
    folded = copies(v.parts, root, 'BirdFold', breath),
    left = copies(v.parts, root, 'BirdWingL', breath),
    right = copies(v.parts, root, 'BirdWingR', breath)
  const blooms = calls.map((_, i) => copies(v.parts, root, 'Bloom' + i, breath))
  for (const mesh of [...birds.meshes, ...folded.meshes, ...blooms.flatMap((b) => b.meshes)])
    action(mesh, 'breath', 'Dead branch')
  const q = new T.Quaternion(),
    e = new T.Euler(0, 0, 0, 'YXZ')
  const matrix = (at: T.Vector3, x: number, y: number, z: number, size: number) =>
    new T.Matrix4().compose(at, q.setFromEuler(e.set(x, y, z)), new T.Vector3().setScalar(size))
  // No two sit alike: one looks out to sea, two lean together, one preens.
  const seats = places.map((at, i) =>
    matrix(
      at,
      [0.02, -0.06, 0.05, 0, 0.09, -0.04, 0.02][i]!,
      [1.2, -1.35, 0.9, 0.3, -1.0, 1.3, -1.15][i]!,
      [0.05, -0.07, 0.08, 0, -0.05, 0.06, 0.03][i]!,
      1.18 + 0.05 * sin(5 * i),
    ),
  )
  let phrase = ''
  function draw(time: number) {
    const gone = phrase.length
    birds.show([...seats.slice(gone), ...flight(gone, time)])
    folded.show(seats.slice(gone))
    const air = flight(gone, time)
    const wing = (side: number) =>
      air.map((m, i) => {
        const beat = sin(time * 13 + 1.9 * i)
        // They glide between short bursts of wing beats.
        const work = Math.max(0, sin(time * 1.3 + 2.1 * i))
        const lift = 0.16 + work * 0.75 * beat
        return m.clone().multiply(
          new T.Matrix4().compose(
            new T.Vector3(0.045 * side, 0.185, -0.004),
            // The body of a flying bird lies level, so its wings turn with it.
            new T.Quaternion()
              .setFromEuler(new T.Euler(-1.22, 0, 0))
              .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), lift * side)),
            new T.Vector3(1, 1, 1),
          ),
        )
      })
    left.show(wing(1))
    right.show(wing(-1))
  }
  const flight = (count: number, time: number) =>
    Array.from({ length: count }, (_, i) => {
      // Loose rings over the open water beside the arch, away from the herd.
      const a = 0.42 * time + (i * 2 * PI) / 3.6,
        r = 1.5 + 0.4 * sin(2.3 * i)
      const at = new T.Vector3(-9.4 + r * cos(a), 4.4 + 0.8 * i + 0.3 * sin(a * 2 + i), 5.6 + r * sin(a))
      const m = new T.Matrix4()
      const way = new T.Vector3(-sin(a), 0.3 * cos(a * 2 + i), cos(a)).normalize()
      const side = new T.Vector3().crossVectors(Y, way).normalize()
      m.makeBasis(side, new T.Vector3().crossVectors(way, side), way)
      m.setPosition(at)
      return m
        .multiply(new T.Matrix4().makeRotationZ(0.5))
        .multiply(new T.Matrix4().makeRotationX(1.22))
        .scale(new T.Vector3().setScalar(1.25))
    })
  return {
    branch,
    set(next: string) {
      phrase = next
      blooms.forEach((bloom, k) =>
        bloom.show(
          Array.from(phrase).flatMap((c, i) =>
            calls.indexOf(c as (typeof calls)[number]) === k
              ? [
                  matrix(
                    places[i]!.clone().add(new T.Vector3(0, 0.17, 0.03)),
                    0.72,
                    0.18 * sin(3 * i),
                    0.1 * cos(5 * i),
                    [0.44, 0.52, 0.44, 0.44, 0.36, 0.44][k]!,
                  ),
                ]
              : [],
          ),
        ),
      )
    },
    draw,
  }
}
