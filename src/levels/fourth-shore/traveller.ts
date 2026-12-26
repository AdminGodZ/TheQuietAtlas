import * as T from 'three'
import type { Models } from '../../world/models'
import { skinOf } from '../../world/pelt'
import { knobs, space, tools } from './body'
import { starChart } from './chart'
import { drop } from './frame'
import { stones } from './stone'

// The pangolin belongs to no slice. It is the one thing a turn leaves as it is, so
// it is an ordinary model that stands in the middle of whatever is shown. Only the
// light of the hour it stands in falls on it as on everything else.
const looks: Record<
  string,
  { head?: string; body?: string; shine?: string; settings?: T.MeshStandardMaterialParameters }
> = {
  Scale: {
    body: `
      float along=vColor.a;
      vec4 a=grit(vec4(own*3.,own.x*2.),.9);
      // A scale grows in rings, like a shell. Its edge is worn pale.
      float w=fwidth(along)*34.;
      float ring=sin(along*105.+a.r*5.)*(1.-smoothstep(.6,2.,w));
      diffuseColor.rgb=vColor.rgb*(.74+.42*a.g)*(1.+.045*ring);
      roughnessFactor=.40+.22*a.b-.02*ring;metalnessFactor=0.;lift=ring*.0007;
      vec2 at=vec2(vUv.x,(vUv.y+.2)/1.2);
      vec3 stars=texture2D(chart,at).rgb;
      float gold=clamp(stars.r*1.15+stars.g*1.5,0.,1.)*(1.-.35*smoothstep(.55,.8,a.r));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.70,.30),gold);
      metalnessFactor=gold*.85;roughnessFactor=mix(roughnessFactor,.24,gold);
      lamp+=vec3(1.,.62,.24)*(gold*.20+stars.g*(.55+2.6*stir)+stars.r*.9*stir);`,
    shine: `float f=pow(1.-max(0.,dot(eye,n)),4.);
      outgoingLight+=pearl(reflect(-eye,n))*f*.30;`,
    settings: { side: T.DoubleSide, envMapIntensity: 1.15 },
  },
  Skin: {
    head: stones,
    body: `
      // Old, soft leather: folds across the snout, darker patches, pores.
      float fine=1.-smoothstep(.002,.009,length(fwidth(own)));
      float patch_=smoothstep(-.30,.34,lump(own*13.+4.));
      float fold=fine*lump(vec3(own.x*22.,own.y*52.,own.z*72.)+1.3*lump(own*17.));
      float pore=fine*lump(own*185.);
      diffuseColor.rgb=vColor.rgb*mix(vec3(.78,.70,.68),vec3(1.10,1.07,1.03),patch_)*(1.+.20*fold-.10*max(0.,pore));
      roughnessFactor=.66+.2*pore;lift=fold*.0008+pore*.00022;`,
    shine: `float f=pow(1.-max(0.,dot(eye,n)),2.6);
      outgoingLight+=vColor.rgb*vec3(1.1,.62,.48)*f*.42;`,
  },
  Cloth: {
    body: `
      vec4 a=grit(vec4(own*2.,own.y*3.),1.4);
      diffuseColor.rgb=vColor.rgb*(.72+.5*a.r);
      roughnessFactor=.93;
      vec2 u=vUv;
      if(u.x>-1.5&&u.x<1.5&&(u.x!=0.||u.y!=0.)){
        // White stitches: circles that share their edges, and two rows at the hem.
        float r=.052;
        vec2 q=mod(u,2.*r*.7071)-r*.7071;
        float d=9.,turn=0.;
        for(int i=0;i<4;i++){
          vec2 c=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*r*.7071;
          float e=abs(length(q-c)-r);
          if(e<d){d=e;turn=atan(q.y-c.y,q.x-c.x);}
        }
        float dash=smoothstep(-.25,.05,sin(turn*20.));
        float w=max(.0011,fwidth(u.x)*.6);
        float stitch=(1.-smoothstep(w,w*1.9,d))*dash;
        float hem=vColor.a;
        float rows=max(1.-smoothstep(.03,.055,abs(hem-.30)),1.-smoothstep(.03,.055,abs(hem-.48)));
        rows*=smoothstep(-.25,.05,sin((u.x+u.y)*420.));
        stitch=max(stitch*step(.6,hem),rows)*min(1.,.0016/w);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.84,.80),stitch*.85);
        lift=stitch*.002;
      }`,
    shine: `float f=pow(1.-max(0.,dot(eye,n)),3.);
      outgoingLight+=vColor.rgb*f*.8;`,
    settings: { side: T.DoubleSide },
  },
  Eye: {
    body: `roughnessFactor=.04;`,
    shine: `outgoingLight+=pearl(reflect(-eye,n))*(.05+.9*pow(1.-max(0.,dot(eye,n)),3.));
      // The light it carries, and the one it looks for.
      vec3 r=reflect(-eye,n);
      outgoingLight+=vec3(1.,.93,.82)*smoothstep(.965,.985,dot(r,normalize(vec3(-.35,.75,.55))))*1.5;`,
    settings: { envMapIntensity: 1.4 },
  },
  Claw: { body: `roughnessFactor=.32;` },
  Wood: {
    body: `vec4 a=grit(vec4(own*vec3(6.,1.,6.),0.),1.6);diffuseColor.rgb=vColor.rgb*(.7+.6*a.g);roughnessFactor=.45;`,
  },
  Paper: {
    body: `float h=abs(own.y+.15)/.1;
      vec4 a=grit(vec4(own*4.,0.),1.);
      diffuseColor.rgb=vec3(.92,.76,.55);
      lamp+=mix(vec3(2.6,1.42,.58),vec3(1.7,.62,.18),smoothstep(0.,1.,h))*(.85+.3*a.r)*(.96+.04*sin(time*1.3));`,
  },
  Brass: { body: `metalnessFactor=.9;roughnessFactor=.25;`, settings: { envMapIntensity: 1.7 } },
}

export function traveller(root: T.Object3D, piece: Models['piece']) {
  const chart = { value: starChart() }
  const place = { value: new T.Vector3() },
    foot = { value: new T.Vector3() }
  const made = new Map<string, T.MeshStandardMaterial>()
  function material(name: string) {
    let m = made.get(name)
    if (m) return m
    const look = looks[name] ?? {}
    m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...look.settings })
    m.name = name
    m.shadowSide = T.DoubleSide
    m.customProgramCacheKey = () => 'pangolin ' + name
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, space, { chart, place, foot })
      s.defines = { ...(s as { defines?: object }).defines, USE_UV: '' }
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 own,abroad2;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nown=position;abroad2=(modelMatrix*vec4(position,1.)).xyz;',
        )
      // It shares the light of the island, and stands at one place in it.
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 own,abroad2;uniform vec3 place,foot;uniform sampler2D chart;
          ${knobs}vec4 here;${tools}${look.head ?? ''}`,
        )
        .replace(
          'void main() {',
          `void main() {
          vec3 lamp=vec3(0.);float lift=0.;
          vec3 near=abroad2-foot;
          here=vec4(place+across*near.x*.5-into*near.z*.5,abroad2.y-${drop.toFixed(2)});`,
        )
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n{${look.body ?? ''}}`)
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\nif(lift!=0.)normal=bump(normal,lift,1.);',
        )
        .replace(
          '#include <opaque_fragment>',
          `{
            vec3 eye=normalize(cameraPosition-abroad2);
            vec3 n=inverseTransformDirection(normal,viewMatrix);
            ${look.shine ?? ''}
            outgoingLight*=hour(place.z);
            outgoingLight+=diffuseColor.rgb*warmth(n)*(1.+1.2*dark(place.z))+lamp;
          }
          #include <opaque_fragment>`,
        )
    }
    made.set(name, m)
    return m
  }
  const body = new T.Group()
  root.add(body)
  body.position.y = drop
  const model = piece('Pangolin', body)
  model.position.z += 0.12
  const part = (name: string) => model.getObjectByName(name)!
  model.updateMatrixWorld(true)
  const skins: T.BufferGeometry[] = []
  model.traverse((o) => {
    if (o instanceof T.Mesh) {
      // The file counts in tiny steps. Skin and cloth are drawn in metres.
      o.geometry = skinOf(o, o.parent!)
      o.position.set(0, 0, 0)
      o.scale.set(1, 1, 1)
      skins.push(o.geometry)
      o.material = material(o.material.name)
      o.castShadow = o.material.name !== 'Eye'
      o.frustumCulled = false
    }
  })
  const joints = Object.fromEntries(
    ['Head', 'LidLeft', 'LidRight', 'Lamp', 'ArmLeft', 'ArmRight', 'LegLeft', 'LegRight'].map((name) => {
      const o = part(name)
      return [name, { o, rest: o.quaternion.clone(), at: o.position.clone() }]
    }),
  )
  const turn = new T.Quaternion(),
    angle = new T.Euler()
  const bend = (name: string, x: number, y = 0, z = 0) => {
    const j = joints[name]!
    j.o.quaternion.copy(j.rest).multiply(turn.setFromEuler(angle.set(x, y, z)))
  }
  let shut = 0
  return {
    body,
    // Its cell in the body, where that lies in the picture, and where it looks.
    stand(at: readonly [number, number, number], x: number, z: number, facing: number) {
      place.value.set(...at)
      foot.value.set(x, drop, z)
      body.position.copy(foot.value)
      space.lamps.value[4]!.set(...at, 0.55)
      body.rotation.y = facing
    },
    // It keeps its eyes closed while the island turns.
    dream(much: number) {
      shut = much
    },
    draw(t: number, still: boolean) {
      const wave = still ? 0 : 1
      const breath = Math.sin(t * 1.5) * wave
      model.scale.set(1 + breath * 0.004, 1 + breath * 0.007, 1 + breath * 0.006)
      bend(
        'Head',
        breath * 0.018 + shut * 0.16,
        Math.sin(t * 0.37) * 0.12 * wave * (1 - shut),
        Math.sin(t * 0.53) * 0.03 * wave,
      )
      const beat = t % 5.3
      const blink = still ? 0 : Math.max(0, 1 - Math.abs(beat - 0.12) / 0.12)
      const lid = Math.max(shut, blink) * 1.42
      bend('LidLeft', lid)
      bend('LidRight', lid)
      bend('Lamp', Math.sin(t * 1.1) * 0.05 * wave, 0, Math.sin(t * 0.83 + 1) * 0.07 * wave)
    },
    dispose() {
      chart.value.dispose()
      for (const m of [...made.values(), ...skins]) m.dispose()
    },
  }
}
