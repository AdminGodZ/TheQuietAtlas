import * as T from 'three'
import type { Growth } from './growth'
import { afloat, plants } from './hanging'
import { dome, halls } from './house'
import { dusk, uniforms } from './dusk'
import type { Duel } from './rules'

// The house remembers every game. For each one that was played in a court a drop of dew
// hangs from the iron rail behind it, the longer the game the longer the drop. Ten of them
// run together into a golden one. And the stems that were cut in the last game lie pale
// under the water, just where they would come to lie again.
const most = 26,
  each = 16
const places = [
  ...halls.map(
    (h) => (k: number) =>
      h.site(
        h.across(0.16) + (0.94 * (h.across(h.ribs - 1.16) - h.across(0.16)) * k) / most,
        h.eaves - 0.055,
        -h.half + 0.075,
      ),
  ),
  (k: number) => dome.ring(-2.7 + (5.4 * k) / most, dome.radius - 0.1, dome.wall - 0.06),
]
export function memory(root: T.Object3D, { shapes, bundle }: Pick<Growth, 'shapes' | 'bundle'>) {
  const bead = new T.SphereGeometry(1, each, 12)
  // A hanging drop: a thin neck and a round belly.
  const at = bead.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i),
      neck = y > 0 ? 1 - 0.82 * y ** 0.8 : 1
    at.setXYZ(i, at.getX(i) * neck, y > 0 ? y * 1.5 : y, at.getZ(i) * neck)
  }
  bead.translate(0, -1.5, 0)
  bead.computeVertexNormals()
  const dew = new T.InstancedMesh(
    bead,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 way,eye;varying vec3 tint;
      void main(){
        vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
        way=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0],instanceMatrix[0]),dot(instanceMatrix[1],instanceMatrix[1]),dot(instanceMatrix[2],instanceMatrix[2]))));
        eye=normalize(p.xyz-cameraPosition);tint=instanceColor;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
      fragmentShader: `${dusk}varying vec3 way,eye;varying vec3 tint;
      void main(){
        vec3 n=normalize(way);
        float facing=clamp(-dot(n,eye),0.,1.);
        // A drop holds the whole evening upside down.
        vec3 r=refract(eye,n,.75);
        vec3 c=heaven(vec3(r.x,-r.y*.9+.08,r.z))*1.15;
        c=mix(c,heaven(reflect(eye,n)),.12+.7*pow(1.-facing,3.));
        c+=vec3(1.5,1.2,.95)*pow(max(0.,dot(reflect(eye,n),normalize(vec3(-.4,.6,.7)))),60.);
        c+=vec3(1.4,.8,.5)*pow(max(0.,dot(r,setting)),9.);
        gl_FragColor=vec4(c*tint,1.);
        #include <colorspace_fragment>
      }`,
    }),
    most * places.length,
  )
  dew.name = 'Dew'
  dew.frustumCulled = false
  dew.raycast = () => {}
  root.add(dew)
  const pale = plants.map(({ stems }, court) =>
    shapes.flatMap((pair, colour) =>
      pair.map((shape, k) => {
        const mine = stems.flatMap(([, , c], i) => (c === colour && i % 2 === k ? [i] : []))
        return { mine, drawn: bundle(root, shape, Math.max(1, mine.length), new T.Vector3(), true), court }
      }),
    ),
  )
  const place = new T.Object3D(),
    clear = new T.Color(1, 1, 1),
    gold = new T.Color(1.5, 1.02, 0.42),
    up = new T.Vector3(0, 1, 0)
  let now: Duel | undefined,
    fresh = 1,
    faint = 1
  function paint(s: Duel) {
    let k = 0
    s.past?.forEach(({ tens, few }, court) => {
      const golden = Math.min(tens, most - 10)
      for (let i = 0; i < golden + few.length; i++) {
        const newest = court === s.court && i === golden + few.length - 1
        const big = i < golden
        const size = newest ? fresh : 1
        place.position.copy(places[court]!(i + 0.5))
        const r = (big ? 0.062 : 0.041) * size
        place.scale.set(r, big ? r * 1.15 : r * (0.62 + 0.2 * few[i - golden]!), r)
        place.updateMatrix()
        dew.setMatrixAt(k, place.matrix)
        dew.setColorAt(k++, big ? gold : clear)
      }
    })
    dew.count = k
    dew.visible = k > 0
    dew.instanceMatrix.needsUpdate = true
    if (dew.instanceColor) dew.instanceColor.needsUpdate = true
    for (const { mine, drawn, court } of pale.flat()) {
      let n = 0
      if (court === s.court && s.last)
        for (const i of mine) {
          if (!(s.last & (1 << i))) continue
          const { curve, drop } = afloat[court]![i]!
          drawn.put(n++, { curve, aim: up, drop, grown: 1, glow: faint, phase: 0, lying: 1 })
        }
      drawn.done(n)
    }
  }
  dew.setColorAt(0, clear)
  return {
    // "news" lets the latest drop gather and the last game sink into view.
    show(s: Duel, news = false) {
      now = s
      fresh = faint = news ? 0 : 1
      paint(s)
    },
    tick(dt: number) {
      if (!now || (fresh >= 1 && faint >= 1)) return
      fresh = Math.min(1, fresh + dt / 0.9)
      faint = Math.min(1, faint + dt / 1.6)
    },
    draw() {
      if (now && (fresh < 1 || faint < 1)) paint(now)
      else if (now) {
        paint(now)
        now = undefined
      }
    },
  }
}
