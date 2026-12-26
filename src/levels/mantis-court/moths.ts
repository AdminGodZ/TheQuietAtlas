import * as T from 'three'
import type { Models } from '../../world/models'
import { skinOf } from '../../world/pelt'
import { skyTime } from '../../world/materials'
import { sequence } from '../../world/random'
import { glide } from '../../world/isles/travel'
import { clamp } from '../../world/motion'
import { queenAt } from './queen'
import { dome } from './house'

// Pale moths that come out of the dark plants when the queen of the night opens.
const { sin, cos, PI, min, max } = Math
const count = 26
export function moths(models: Models, root: T.Object3D) {
  const position: number[] = [],
    normal: number[] = [],
    color: number[] = [],
    side: number[] = [],
    index: number[] = []
  function add(name: string, wing: number) {
    const host = models.piece(name, new T.Group())
    host.updateMatrixWorld(true)
    host.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const g = skinOf(o, host),
        at = g.getAttribute('position'),
        to = g.getAttribute('normal'),
        tone = g.getAttribute('color') as T.BufferAttribute | undefined,
        base = position.length / 3,
        flip = wing < 0 ? -1 : 1
      for (let i = 0; i < at.count; i++) {
        position.push(flip * at.getX(i), at.getY(i), at.getZ(i))
        normal.push(flip * to.getX(i), to.getY(i), to.getZ(i))
        color.push(tone?.getX(i) ?? 1, tone?.getY(i) ?? 1, tone?.getZ(i) ?? 1)
        side.push(wing)
      }
      for (let i = 0; i < g.index!.count; i++) index.push(base + g.index!.getX(i))
    })
  }
  add('NightMoth', 0)
  add('NightWing', 1)
  add('NightWing', -1)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.setAttribute('side', new T.Float32BufferAttribute(side, 1))
  g.setIndex(index)
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.75 })
  material.onBeforeCompile = (s) => {
    s.uniforms.clock = skyTime
    s.vertexShader =
      'attribute float side;uniform float clock;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `float own=float(gl_InstanceID);
        // Three strokes, then a short glide.
        float beat=clock*(17.+3.*sin(own))+own*2.1;
        float lift=side*(.35+.95*sin(beat)*(.55+.45*sin(clock*1.7+own)));
        vec3 transformed=position;
        float c=cos(lift),q=sin(lift);
        transformed.xz=side==0.?transformed.xz:vec2(c*transformed.x-q*transformed.z,q*transformed.x+c*transformed.z);`,
      )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight+=diffuseColor.rgb*.5;\n#include <opaque_fragment>',
    )
  }
  const flock = new T.InstancedMesh(g, material, count)
  flock.name = 'Moths'
  flock.frustumCulled = false
  flock.raycast = () => {}
  flock.visible = false
  root.add(flock)
  const random = sequence(51)
  const ways = Array.from({ length: count }, (_, i) => {
    const a = 2 * PI * random()
    return {
      from: dome.site(3.6 * cos(a), 0.4 + 0.8 * random(), 3.2 * sin(a)),
      wait: 0.07 * i + 0.3 * random(),
      round: 0.4 + (i % 3 ? 2.4 : 0.35) * random(),
      high: i % 3 ? 1.6 + 5.2 * random() : 0.7 + 0.5 * random(),
      middle: i % 3 ? dome.site(0.4, 0, 0.6) : queenAt.clone().setY(1),
      speed: (0.5 + 0.5 * random()) * (random() < 0.5 ? -1 : 1),
      phase: 6.3 * random(),
      size: 0.9 + 0.8 * random(),
    }
  })
  const place = new T.Object3D(),
    at = new T.Vector3(),
    then = new T.Vector3()
  place.rotation.order = 'YXZ'
  // "since" counts the seconds from the moment they wake.
  return (since: number, time: number, still: boolean) => {
    flock.visible = since > 0
    if (!flock.visible) return
    ways.forEach((w, i) => {
      const f = still ? 1 : glide(clamp((since - w.wait) / 2.6, 0, 1))
      const spot = (to: T.Vector3, t: number) => {
        const a = w.phase + w.speed * t
        return to
          .copy(w.middle)
          .add(
            place.scale.set(
              w.round * cos(a) + 0.12 * sin(5 * a),
              w.high + 0.3 * sin(1.7 * a + i) + 0.09 * sin(t * 4 + i),
              w.round * sin(a) + 0.12 * cos(4 * a),
            ),
          )
          .lerp(w.from, 1 - f)
      }
      const t = still ? 4 : time
      spot(at, t)
      spot(then, t + 0.06)
      place.position.copy(at)
      then.sub(at)
      place.rotation.set(-PI / 2 + 0.75, Math.atan2(then.x, then.z) + PI, 0.3 * sin(t * 3 + i))
      place.scale.setScalar(w.size * 1.5 * min(1, max(0.001, 3 * f)))
      place.updateMatrix()
      flock.setMatrixAt(i, place.matrix)
    })
    flock.instanceMatrix.needsUpdate = true
  }
}
