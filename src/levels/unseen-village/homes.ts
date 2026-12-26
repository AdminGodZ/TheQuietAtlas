import * as T from 'three'
import { weathered } from './surfaces'
import { edge, homes, lots, shown, ways, whole } from './unseen'
import type { Visit } from '../../world/isles/stage'
import { places } from './places'
import site from './layout.json' with { type: 'json' }

// A house has materials of its own, which grow out of the lamp on its wall.
function home(root: T.Object3D, lot: number) {
  const from = { value: shown.value[lot]! }
  const made = new Map<T.Material, T.Material>()
  const seen: T.Mesh[] = []
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const source = o.material as T.MeshStandardMaterial
    let m = made.get(source)
    if (!m) {
      const copy = source.clone()
      copy.name = source.name
      if (source.name === 'Pane') {
        copy.color.set(0x5d7390)
        copy.roughness = 0.07
        copy.metalness = 0.2
        copy.envMapIntensity = 2.6
      }
      if (source.name === 'Leaf' || source.name === 'Petal') copy.side = T.DoubleSide
      m = weathered(copy, {
        key: 'home',
        soak: 0.2,
        uniforms: { from },
        extra: `uniform vec4 from;
${edge.replace('uniform sampler2D grain;', '')}`,
        look: `
        float gap=front(site,from);
        if(from.w<90.&&gap>0.)discard;`,
      })
      const patch = m.onBeforeCompile
      m.onBeforeCompile = (s, gl) => {
        patch.call(m!, s, gl)
        s.fragmentShader = s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `// The lamp warms the wall it hangs on.
          vec3 far_=(site-from.xyz)*vec3(1.,.8,1.);
          outgoingLight+=diffuseColor.rgb*vec3(1.5,.74,.27)*exp(-dot(far_,far_)*1.1)*min(1.,from.w*.2);
          if(from.w<90.)outgoingLight+=vec3(2.6,1.5,.62)*smoothstep(-.5,0.,gap)*smoothstep(-.5,0.,gap);
          #include <opaque_fragment>`,
        )
      }
      made.set(source, m)
    }
    o.material = m
    seen.push(o)
  })
  return seen
}

// Lets a house and the ways around it come back, as far as its lamp says.
export function returning(v: Visit, houses: T.Object3D[], paths: T.Object3D[], refresh: () => void) {
  const meshes = [...houses, ...paths].map(home)
  const lamp = new T.Vector3()
  // Which lamp gives back which lot. The rest waits for the last light.
  const owner = lots.map((name, i) => {
    const h = site.houses.find((s) => s.id === name)
    if (h) return h.lamp
    if (i < homes.length) return -1
    const [a, b] = site.paths[ways[i - homes.length]!.path] as [number, number]
    const near = [a, b].filter((p) => places.lamps.includes(p))
    return near.length ? near : -1
  })
  const far = lots.map((name) => (homes.includes(name) ? 11 : 13))
  let was = ''
  return {
    // Growth of each lamp from 0 to 1, and of the last light over all.
    set(lit: number[], finale = 0) {
      const now = lit
        .concat(finale)
        .map((n) => n.toFixed(3))
        .join()
      if (now === was) return false
      const before = shown.value.map((s) => s.w >= whole)
      lots.forEach((_, i) => {
        const o = owner[i]!
        const own = (Array.isArray(o) ? o.map((p) => places.lamps.indexOf(p)) : [o]).filter((k) => k >= 0)
        const k = own.sort((p, q) => lit[q]! - lit[p]!)[0]
        const last = k === undefined || lit[k]! < finale
        const grown = last ? finale : lit[k!]!
        lamp.fromArray(last ? [site.tower.at[0]!, 11, site.tower.at[2]!] : site.lampAt[k!]!)
        const span = last ? 32 : far[i]!
        shown.value[i]!.set(lamp.x, lamp.y, lamp.z, grown >= 1 ? whole : grown <= 0 ? 0 : 0.2 + span * grown)
        for (const m of meshes[i]!) m.visible = grown > 0
      })
      was = now
      if (shown.value.some((s, i) => s.w >= whole !== before[i])) refresh()
      v.world.invalidate(true)
      return true
    },
  }
}
