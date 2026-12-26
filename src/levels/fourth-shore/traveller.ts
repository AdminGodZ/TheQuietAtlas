import * as T from 'three'
import type { Models } from '../../world/models'
import { skinOf } from '../../world/pelt'
import { knobs, space, tools } from './body'
import { starChart } from './chart'
import { clamp } from '../../world/motion'
import { drop } from './frame'
import { halos } from './halo'
import { stones } from './stone'
import { spot } from './tour'

// The pangolin belongs to no slice. It is the one thing a turn leaves as it is, so
// it is an ordinary model that stands in the middle of whatever is shown. Only the
// light of the hour it stands in falls on it as on everything else.
const looks: Record<
  string,
  { head?: string; body?: string; shine?: string; settings?: T.MeshStandardMaterialParameters }
> = {
  Scale: {
    head: stones,
    body: `
      float along=vColor.a;
      vec4 a=grit(vec4(own*3.,own.x*2.),.9);
      // A scale grows in rings, like a shell. Its edge is worn pale and smooth.
      float n=lump(own*31.);
      float w=fwidth(along)*15.;
      float ring=sin(along*46.+n*3.4)*(1.-smoothstep(.5,1.6,w));
      float worn=smoothstep(.80,.99,along+.10*n);
      diffuseColor.rgb=vColor.rgb*(.80+.30*a.g)*(1.+.055*ring*(1.-worn));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.30,1.24,1.12),worn);
      roughnessFactor=.42+.20*a.b-.12*worn;metalnessFactor=0.;lift=ring*.0005*(1.-worn);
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
      diffuseColor.rgb=vColor.rgb*mix(vec3(.80,.77,.74),vec3(1.08,1.07,1.05),patch_)*(1.+.20*fold-.10*max(0.,pore));
      roughnessFactor=.66+.2*pore;lift=fold*.0008+pore*.00022;`,
    shine: `float f=pow(1.-max(0.,dot(eye,n)),2.6);
      outgoingLight+=vColor.rgb*vec3(1.,.86,.74)*f*.35;`,
  },
  Cloth: {
    body: `
      vec4 a=grit(vec4(own*2.,own.y*3.),1.4);
      diffuseColor.rgb=vColor.rgb*(.72+.5*a.r);
      roughnessFactor=.93;
      vec2 u=vUv;
      // The weave, for whoever comes close.
      float near=1.-smoothstep(.0008,.0026,length(fwidth(own)));
      vec3 t=own*840.;
      lift=near*.00030*(sin(t.x+t.z)*sin(t.y));
      if(u.x>3.5){
        // The scarf is knitted, with a few pale rows here and there.
        vec2 k=vec2(u.x-4.,u.y)/vec2(.0085,.0095);
        float wide=length(fwidth(k));
        float seen=1.-smoothstep(.35,1.1,wide);
        float side=abs(fract(k.y)-.5);
        float loop=sin(6.2832*(k.x+side*1.1));
        diffuseColor.rgb*=.90+.22*sin(k.x*.42)*sin(k.x*.137+1.);
        diffuseColor.rgb*=1.-seen*(.20-.20*loop+.22*smoothstep(.36,.5,side));
        lift=seen*(loop*.0011-.0016*smoothstep(.30,.5,side));
      }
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
        // A broad pale border, sewn on with indigo thread.
        float border=1.-smoothstep(.43,.45,hem);
        float rows=max(1.-smoothstep(.02,.04,abs(hem-.13)),1.-smoothstep(.02,.04,abs(hem-.36)));
        rows*=smoothstep(-.25,.05,sin((u.x+u.y)*420.))*border;
        stitch*=step(.56,hem)*min(1.,.0016/w);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.86,.82),stitch*.85);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.84,.73)*(.80+.3*a.r),border);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.12,.34),rows*min(1.,.0016/w)*.85);
        lift+=(stitch+rows)*.0016+border*.0012;
      }`,
    shine: `float f=pow(1.-max(0.,dot(eye,n)),3.);
      outgoingLight+=vColor.rgb*f*.8;`,
    settings: { side: T.DoubleSide },
  },
  Eye: {
    body: `roughnessFactor=.04;`,
    shine: `outgoingLight*=.5;outgoingLight+=pearl(reflect(-eye,n))*(.015+.5*pow(1.-max(0.,dot(eye,n)),3.5));
      // The light it carries, and the one it looks for.
      vec3 r=reflect(-eye,n);
      outgoingLight+=vec3(1.,.93,.82)*smoothstep(.965,.985,dot(r,normalize(vec3(-.35,.75,.55))))*1.5;`,
    settings: { envMapIntensity: 0.25 },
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

// It fills its cell, so that one finds it at once.
const big = 1.33

export function traveller(root: T.Object3D, piece: Models['piece']) {
  const chart = { value: starChart() }
  const glow = halos(root)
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
  const ball = part('Ball')
  ball.visible = false
  const flame = new T.Vector3()
  const turn = new T.Quaternion(),
    angle = new T.Euler()
  const bend = (name: string, x: number, y = 0, z = 0) => {
    const j = joints[name]!
    j.o.quaternion.copy(j.rest).multiply(turn.setFromEuler(angle.set(x, y, z)))
  }
  // Everything that lies inside the ball while it is rolled up.
  const inside = model.children.filter((o) => !['Ball', 'Stick', 'Lamp'].includes(o.name))
  const luggage = ['Stick', 'Lamp'].map((name) => ({ o: part(name), at: part(name).position.clone() }))
  let facing = spot.facing,
    aim = spot.facing,
    dream = 0,
    walked = 0,
    speed = 0,
    glance = 0,
    wants = 0,
    nod = 0
  let now = { walked: 0, effort: 0, curl: 0, spin: 0, bow: 0 }
  const near = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
  return {
    body,
    get facing() {
      return aim
    },
    // Its cell in the body, and where that lies in the picture.
    stand(at: readonly [number, number, number], x: number, z: number) {
      place.value.set(...at)
      foot.value.set(x, drop, z)
      body.position.copy(foot.value)
      space.lamps.value[0]!.set(...at, 0.8)
    },
    face(a: number, still: boolean) {
      aim = a
      if (still) facing = a
    },
    // It keeps its eyes closed while the island turns.
    dream(much: number) {
      dream = much
    },
    act(pose: typeof now) {
      now = pose
    },
    // Something catches its eye.
    glance(a: number) {
      glance = clamp(near(a - aim), -0.9, 0.9)
      wants = 1.6
    },
    // Hello, or no.
    nod() {
      nod = 1
    },
    tick(dt: number) {
      facing += near(aim - facing) * (1 - Math.exp(-dt * 26))
      const pace = Math.abs(now.walked - walked) / Math.max(dt, 1e-3)
      walked = now.walked
      speed += (Math.min(1, pace / 3.5) - speed) * (1 - Math.exp(-dt * 14))
      wants = Math.max(0, wants - dt)
      nod = Math.max(0, nod - dt / 0.8)
    },
    draw(t: number, still: boolean) {
      const wave = still ? 0 : 1
      const { effort, curl, spin, bow } = now
      const tuck = clamp(curl * 2, 0, 1),
        round = curl >= 0.5
      const breath = Math.sin(t * 1.5) * wave
      const step = now.walked * Math.PI * 2.5,
        gait = still ? 0 : speed
      body.rotation.y = facing
      model.scale.set(
        big * (1 + breath * 0.004 + 0.1 * tuck),
        big * (1 + breath * 0.007 - 0.42 * tuck),
        big * (1 + breath * 0.006),
      )
      model.position.y = Math.abs(Math.sin(step)) * 0.045 * gait
      model.rotation.set(0.06 * gait + 0.24 * effort + 0.2 * bow, 0, Math.sin(step) * 0.05 * gait)
      for (const o of inside) o.visible = !round
      ball.visible = round
      if (round) {
        const k = 0.8 + 0.2 * clamp((curl - 0.5) * 2, 0, 1)
        model.scale.set(big, big, big)
        model.rotation.set(0, 0, 0)
        ball.scale.setScalar(k)
        ball.rotation.x = spin * Math.PI * 2
      }
      for (const { o, at } of luggage) o.position.copy(at).setY(at.y - 0.16 * tuck)
      const no = Math.sin(nod * Math.PI * 3) * nod
      const look = glance * Math.min(1, wants * 3) * Math.min(1, (1.6 - wants) * 6 + 0.2)
      bend(
        'Head',
        breath * 0.018 + dream * 0.16 + 0.62 * effort + 0.35 * bow + 0.5 * tuck + 0.22 * Math.abs(no),
        (Math.sin(t * 0.37) * 0.12 * wave + look) * (1 - dream) * (1 - effort),
        Math.sin(t * 0.53) * 0.03 * wave,
      )
      // Its paws go out in front of it, against the stone.
      for (const [name, side] of [
        ['ArmLeft', 1],
        ['ArmRight', -1],
      ] as const)
        bend(
          name,
          -0.72 * effort + Math.sin(step + (side > 0 ? 0 : Math.PI)) * 0.1 * gait,
          0.1 * side * effort,
        )
      for (const [name, side] of [
        ['LegLeft', 1],
        ['LegRight', -1],
      ] as const)
        bend(name, Math.sin(step) * side * 0.42 * gait - 0.2 * effort)
      const beat = t % 5.3
      const blink = still ? 0 : Math.max(0, 1 - Math.abs(beat - 0.12) / 0.12)
      const lid = Math.max(dream, blink, bow) * 1.95
      bend('LidLeft', lid)
      bend('LidRight', lid)
      bend(
        'Lamp',
        Math.sin(t * 1.1) * 0.05 * wave - 0.35 * gait,
        0,
        Math.sin(t * 0.83 + 1) * 0.07 * wave + Math.sin(step) * 0.12 * gait,
      )
      // The paper lantern lights the air around it.
      joints.Lamp!.o.updateWorldMatrix(true, false)
      joints.Lamp!.o.localToWorld(flame.set(0, -0.15, 0))
      glow.clear()
      if (body.visible) glow.put(flame.x, flame.y, flame.z, 1.15, 0.95)
      glow.flush()
    },
    dispose() {
      glow.dispose()
      chart.value.dispose()
      for (const m of [...made.values(), ...skins]) m.dispose()
    },
  }
}
