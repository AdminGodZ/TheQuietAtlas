import * as T from 'three'
import { shared } from './air'
import { weathered } from './surfaces'
import { edge, homes, lots, shown, ways, whole } from './unseen'
import { choice, type Weld } from './weld'
import type { Visit } from '../../world/isles/stage'
import { places } from './places'
import site from './layout.json' with { type: 'json' }

const lookUp = `attribute vec4 face;
uniform vec4 shown[${lots.length}];
varying vec4 from;
`
const growing = `varying vec4 from;
${edge}`
const cut = `
        float gap=front(site,from);
        if(from.w<90.&&gap>0.)discard;`

// The materials of houses that have come back grow out of the lamp on the wall.
function painted(source: T.MeshStandardMaterial) {
  const copy = source.clone()
  copy.name = source.name
  copy.side = T.DoubleSide
  if (source.name === 'Pane') {
    copy.color.set(0x5d7390)
    copy.vertexColors = false
    copy.roughness = 0.07
    copy.metalness = 0.2
    copy.envMapIntensity = 2.6
  }
  const m = weathered(copy, {
    key: 'home' + (source.name === 'Pane' ? '-pane' : ''),
    soak: 0.2,
    uniforms: { shown },
    extra: growing.replace('uniform sampler2D grain;', ''),
    look: cut,
  })
  const patch = m.onBeforeCompile
  m.onBeforeCompile = (s, gl) => {
    patch.call(m, s, gl)
    s.vertexShader =
      lookUp +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nfrom=shown[int(mod(face.w+.5,64.))];',
      )
    if (source.name === 'Pane') {
      s.vertexShader =
        'attribute vec4 color;varying vec2 inside;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ninside=color.gb;')
      s.fragmentShader = 'varying vec2 inside;\n' + s.fragmentShader
    }
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `// The lamp warms the wall it hangs on.
          vec3 far_=(site-from.xyz)*vec3(1.,.8,1.);
          outgoingLight+=diffuseColor.rgb*vec3(1.5,.74,.27)*exp(-dot(far_,far_)*1.1)*min(1.,from.w*.2);
          ${
            source.name === 'Pane'
              ? `// Behind some of the windows somebody has a light on.
          float awake=smoothstep(.42,.5,inside.x)*smoothstep(2.,6.,from.w);
          outgoingLight=mix(outgoingLight,outgoingLight*.35+vec3(1.45,.82,.34)*(.75+.5*inside.y),awake*.8);`
              : ''
          }
          if(from.w<90.)outgoingLight+=vec3(2.6,1.5,.62)*smoothstep(-.5,0.,gap)*smoothstep(-.5,0.,gap);
          #include <opaque_fragment>`,
    )
  }
  return m
}

// The same houses once more, plain, for the sea and for their shadows.
function plainly() {
  const paint = new T.MeshStandardMaterial({ roughness: 0.7, side: T.DoubleSide })
  paint.customProgramCacheKey = () => 'unseen-far'
  const dark = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
  dark.customProgramCacheKey = () => 'unseen-dark'
  for (const m of [paint, dark])
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { shown, grain: shared.grain })
      s.vertexShader =
        lookUp +
        `attribute vec4 far;varying vec3 site,tone;\n` +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nfrom=shown[int(mod(face.w+.5,64.))];site=position;tone=far.rgb;',
        )
      s.fragmentShader = `varying vec3 site,tone;
${growing}
${s.fragmentShader.replace('#include <map_fragment>', `${cut}\n#ifdef STANDARD\ndiffuseColor.rgb*=tone;\n#endif`)}`
    }
  return { paint, dark }
}

// Lets a house and the ways around it come back, as far as its lamp says.
export function returning(v: Visit, all: Weld) {
  const fine = new T.Group()
  fine.name = 'Homecoming'
  const kinds = [...new Set(all.runs.map((r) => r.material))].map((source) => {
    const some = choice(all)
    const mesh = new T.Mesh(some.geometry, painted(source))
    mesh.receiveShadow = true
    mesh.raycast = () => {}
    mesh.name = source.name
    fine.add(mesh)
    return { source, mesh, ...some }
  })
  const { paint, dark } = plainly()
  const other = choice(all)
  const twin = new T.Mesh(other.geometry, paint)
  twin.name = 'Houses in the water'
  const body = new T.Mesh(other.geometry, paint)
  body.name = 'Shadows of houses'
  body.customDepthMaterial = dark
  body.castShadow = true
  for (const o of [twin, body]) o.raycast = () => {}
  v.world.root.add(fine, twin, body)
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
  const reach = lots.map((name) => (homes.includes(name) ? 11 : 13))
  let was = '',
    here = 'none'
  return {
    fine,
    twin,
    body,
    // Growth of each lamp from 0 to 1, and of the last light over all.
    set(lit: number[], finale = 0) {
      const now = lit
        .concat(finale)
        .map((n) => n.toFixed(3))
        .join()
      if (now === was) return
      was = now
      lots.forEach((_, i) => {
        const o = owner[i]!
        const own = (Array.isArray(o) ? o.map((p) => places.lamps.indexOf(p)) : [o]).filter((k) => k >= 0)
        const k = own.sort((p, q) => lit[q]! - lit[p]!)[0]
        const last = k === undefined || lit[k]! < finale
        const grown = last ? finale : lit[k!]!
        lamp.fromArray(last ? [site.tower.at[0]!, 11, site.tower.at[2]!] : site.lampAt[k!]!)
        const span = last ? 32 : reach[i]!
        shown.value[i]!.set(lamp.x, lamp.y, lamp.z, grown >= 1 ? whole : grown <= 0 ? 0 : 0.2 + span * grown)
      })
      const visible = shown.value.map((s) => (s.w > 0 ? 1 : 0)).join('')
      if (visible !== here) {
        here = visible
        const back = (lot: number) => visible[lot] === '1'
        for (const kind of kinds)
          kind.mesh.visible = kind.choose((r) => r.material === kind.source && back(r.lot)) > 0
        const some = other.choose((r) => back(r.lot)) > 0
        // Whether they take part at all. Who sees them is decided in the wings.
        for (const o of [twin, body]) o.layers.set(some ? 0 : 31)
      }
      v.world.invalidate(true)
    },
  }
}
