import * as T from 'three'
import type { Models } from '../../world/models'
import { skinOf } from '../../world/pelt'
import { thin } from './growth'
import { steady } from './finishes'
import { single } from './spare'

const { sin, PI } = Math
const kinds: Record<string, number> = {
  BirdGem: 1,
  BirdDown: 0,
  BirdSatin: 6,
  BirdVane: 2,
  FloraWax: 3,
  StemGreen: 3,
  StemStar: 4,
  Gilding: 5,
}

// The feathers of the throat are mirrors. Their colour comes from the angle, not from a dye.
function plumes() {
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.4,
    envMapIntensity: 0.8,
  })
  m.onBeforeCompile = (s) => {
    steady(s)
    s.vertexShader =
      'attribute float kind;varying float vKind;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind=kind;')
    s.fragmentShader =
      'varying float vKind;\n' +
      s.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          'int kind=int(vKind+.5);float roughnessFactor=kind==1?.36:kind==3?.1:kind==5?.24:kind==6?.46:.8;',
        )
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=kind==5?.9:kind==1?.25:0.;')
        .replace(
          '#include <opaque_fragment>',
          `
          vec3 eye=normalize(vViewPosition);
          float facing=clamp(dot(normal,eye),0.,1.);
          vec3 own=diffuseColor.rgb;
          if(kind==1){
            vec3 shift=.5+.5*cos(6.2831*(vec3(.02,.32,.58)+facing*.8+normal.x*.2));
            float flash=pow(facing,3.);
            outgoingLight=outgoingLight*.75+own*(.35+1.7*flash)*mix(vec3(1.),shift*1.7,.55)+shift*.1*pow(1.-facing,2.);
          }else if(kind==2){
            outgoingLight+=own*.42+vec3(.3,.42,.42)*pow(1.-facing,2.5)*.4;
          }else if(kind==4)outgoingLight+=own;
          // Only the throat is a mirror. The coat has the quiet gloss of satin.
          else if(kind==6)outgoingLight=outgoingLight*.9+own*(.26+.55*facing*facing)+own*vec3(.5,1.,1.1)*.35*pow(1.-facing,2.);
          else if(kind==5)outgoingLight+=own*(.22+.9*pow(max(0.,reflect(-eye,normal).y),6.));
          else outgoingLight+=own*vec3(.36,.3,.27);
          #include <opaque_fragment>`,
        )
  }
  m.customProgramCacheKey = () => 'mantis-court-bird'
  return m
}

export function hummingbird(models: Models, parent: T.Object3D) {
  const root = new T.Group()
  root.name = 'The hummingbird'
  parent.add(root)
  const cloth = plumes()
  const store = new T.Group()
  function shape(name: string, side = 1) {
    const host = models.piece(name, store)
    host.updateMatrixWorld(true)
    const position: number[] = [],
      normal: number[] = [],
      color: number[] = [],
      kind: number[] = [],
      index: number[] = []
    host.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const g = skinOf(o, host),
        at = g.getAttribute('position'),
        to = g.getAttribute('normal'),
        tone = g.getAttribute('color') as T.BufferAttribute | undefined,
        base = position.length / 3
      const gold = o.material.name === 'Gilding'
      for (let i = 0; i < at.count; i++) {
        position.push(side * at.getX(i), at.getY(i), at.getZ(i))
        normal.push(side * to.getX(i), to.getY(i), to.getZ(i))
        if (gold) color.push(0.8, 0.46, 0.11)
        else color.push(tone?.getX(i) ?? 1, tone?.getY(i) ?? 1, tone?.getZ(i) ?? 1)
        kind.push(kinds[o.material.name] ?? 0)
      }
      for (let i = 0; i < g.index!.count; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => base + g.index!.getX(i + k)) as [number, number, number]
        index.push(a, side > 0 ? b : c, side > 0 ? c : b)
      }
    })
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
    g.setAttribute('kind', new T.Float32BufferAttribute(kind, 1))
    g.setIndex(index)
    return g
  }
  const part = (name: string, at: [number, number, number], host: T.Object3D = root, side = 1) => {
    const mesh = new T.Mesh(shape(name, side), cloth)
    mesh.position.set(...at)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.customDepthMaterial = thin
    mesh.raycast = () => {}
    mesh.name = name
    host.add(single(mesh, 7, 20))
    return mesh
  }
  part('BirdBody', [0, 0, 0])
  const tail = part('BirdTail', [0, -0.06, -0.16])
  const wings = [1, -1].map((side) => {
    const wing = part('BirdWing', [side * 0.036, 0.036, 0.0], root, side)
    wing.rotation.order = 'ZYX'
    return { side, wing }
  })
  // The scissors hang from its feet and point where it looks.
  const shears = new T.Group()
  shears.position.set(0, -0.128, 0.078)
  shears.rotation.set(0.32, 0, 0)
  root.add(shears)
  const blades = [part('ShearsL', [0, 0, 0], shears), part('ShearsR', [0, 0, 0], shears)]
  root.scale.setScalar(1.7)
  return {
    root,
    // open: how far the blades stand apart. still: hold the wings spread.
    hover(time: number, open: number, still: boolean) {
      const beat = still ? 0.42 : sin(time * 64)
      for (const { side, wing } of wings) {
        wing.rotation.z = side * (0.18 + 0.72 * beat)
        wing.rotation.y = side * (0.1 - 0.3 * beat)
        wing.rotation.x = 0.35 * (still ? 0.3 : sin(time * 64 + 1.2))
      }
      tail.rotation.x = 0.16 + (still ? 0 : 0.1 * sin(time * 2.7))
      blades[0]!.rotation.y = open * PI * 0.16
      blades[1]!.rotation.y = -open * PI * 0.16
    },
  }
}
