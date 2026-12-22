import { coats } from '../../world/coats'
import * as T from 'three'
import { action, cos, sin, sequence, v } from '../../world/craft'
import { noiseMap, skyTime } from '../../world/materials'
import { lamp, tint } from '../../world/isles/shapes'
import { mist } from '../../world/isles/mist'
import { groundHeight } from '../../world/botany'
import { Physics, yAxis } from '../../physics/world'
import { shaft } from '../../world/isles/rotor'
import { grips, hinge } from '../../world/isles/motion'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import site from './layout.json' with { type: 'json' }

export function frost(m: T.MeshStandardMaterial) {
  if (m.name === 'Glacier') {
    m.onBeforeCompile = (s) => {
      s.uniforms.lines = { value: noiseMap }
      s.uniforms.tide = skyTime
      s.vertexShader =
        'varying vec3 place;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
           #include <begin_vertex>
           place=(modelMatrix*vec4(position,1.)).xyz;
       `,
        )
      s.fragmentShader =
        'varying vec3 place;uniform float tide;uniform sampler2D lines;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          vec2 p=place.xy*vec2(.34,.51)+place.z*vec2(.131,.259);
          vec3 band=texture2D(lines,p*.211).rgb;
          float seam=texture2D(lines,p*.167+.046*band.bg).r;
          float crack=1.-smoothstep(.004,.021,abs(seam-.536));
          float s=texture2D(lines,p+band.rb*.271+.007*tide).g;
          float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.71);
          vec3 glaze=mix(vec3(.021,.211,.517),vec3(.104,.847,1.01),band.g);
          outgoingLight+=glaze*(.061+.097*crack+.323*rim+.327*(1.-smoothstep(.0,1.46,place.y)))*(.619+s);
          #include <opaque_fragment>
       `,
        )
    }
    m.customProgramCacheKey = () => 'blue-ice'
  }
}
function snowfall(root: T.Group, land: T.Object3D[]) {
  const height = groundHeight(land, 23, 12)
  const r = sequence(412),
    buffer = []
  // A fall terminates on the first roof, sail, rib or ice face in its path.
  for (let i = 0; i < 2489; i++) {
    const x = (r() - 0.5) * 46,
      z = (r() - 0.5) * 34,
      speed = 1.284 + r() * 1.729
    let stop = 0
    for (let j = 246; j > 0; j--) {
      const y = j * 0.103
      if (height(x - 0.217 * y, z + 0.076 * y) > y - 0.059) {
        stop = y + 0.089
        break
      }
    }
    buffer.push(x, z, stop, speed, r(), r(), r(), r())
  }
  const g = new T.InstancedBufferGeometry(),
    p = new T.PlaneGeometry(1, 1)
  g.setIndex(p.index)
  g.setAttribute('position', p.getAttribute('position'))
  g.setAttribute('uv', p.getAttribute('uv'))
  const inter = new T.InstancedInterleavedBuffer(new Float32Array(buffer), 8)
  g.setAttribute('where', new T.InterleavedBufferAttribute(inter, 4, 0))
  g.setAttribute('seed', new T.InterleavedBufferAttribute(inter, 4, 4))
  g.instanceCount = buffer.length / 8
  const force = { value: 0 }
  const s = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: skyTime, force },
      vertexShader: `
     uniform float time,force;
     attribute vec4 where,seed;
     varying vec2 p;
     varying float power;
     void main(){
       float age=fract(seed.x+time*where.w/(25.5-where.z));
       float y=mix(25.5,where.z,age);
       float f=seed.w*36.+time;
       float fly=smoothstep(0.,3.,y-where.z);
       vec3 at=vec3(where.x-y*.217,y,where.y+y*.076);
       at.x+=fly*(.129*sin(f*.836)+force*age*.719);
       at.z+=fly*.126*cos(f*.671);
       float size=.013+.047*seed.y;
       vec4 eye=viewMatrix*vec4(at,1.);
       power=smoothstep(1.,6.,-eye.z)*(.416+.497*seed.z)*(.773+.221*sin(f*3.1))*smoothstep(.0,.06,age)*smoothstep(.0,.023,1.-age);
       p=uv-.5;
       eye.xy+=p*size*vec2(1.0,1.239)*1.61;
       gl_Position=projectionMatrix*eye;
     }
   `,
      fragmentShader: `
     varying vec2 p;
     varying float power;
     void main(){
        gl_FragColor=vec4(.846,.91,1.,power*(1.-smoothstep(.113,.487,length(p))));
        #include <colorspace_fragment>
     }
   `,
    }),
  )
  s.raycast = () => {}
  s.frustumCulled = false
  s.name = 'Snow'
  root.add(s)
  return (w: number) => (force.value = w)
}

export function winter(visit: Visit, audio: Song, night: (amount: number) => void) {
  const { piece } = visit.parts,
    { world } = visit,
    { root } = world
  const ice = action(piece('Ice'), 'snow', 'Ice shelf')
  const berg = action(piece('Berg'), 'ice', 'Ice tongue')
  action(piece('Pack'), 'snow', 'Young ice')
  const keel = action(piece('Keel'), 'deck', 'Polar ship')
  const cabin = action(piece('Cabins'), 'glass', 'Cabin lamps')
  const mast = action(piece('Mast'), 'horn', 'Ship horn')
  const canvas = action(piece('Canvas'), 'pole', 'Signal pennants')
  // Wind bows each strip around its two sewn edges. The mesh can be
  // quantized, so evaluate displacement in metres after the model transform.
  canvas.traverse((m) => {
    if (!(m instanceof T.Mesh)) return
    const cloth = m.material.clone() as T.MeshStandardMaterial
    cloth.side = T.DoubleSide
    cloth.onBeforeCompile = (s) => {
      s.uniforms.billow = skyTime
      s.vertexShader =
        'uniform float billow;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `
        vec4 sheet=modelMatrix*vec4(transformed,1.);
        float slack=abs(sin(3.14159265*uv.x/.129))*smoothstep(.0,.33,uv.y);
        sheet.z+=slack*(.044*sin(2.63*billow+sheet.x+sheet.y)+.021*cos(6.41*billow+sheet.y));
        vec4 mvPosition=viewMatrix*sheet;
        gl_Position=projectionMatrix*mvPosition;
      `,
        )
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
         outgoingLight+=diffuseColor.rgb*vec3(.137,.117,.071);
         #include <opaque_fragment>
      `,
      )
    }
    cloth.customProgramCacheKey = () => 'sailcloth'
    m.material = cloth
  })
  const ribs = action(piece('Ribs'), 'ivory', 'Whalebone chimes')
  const skull = action(piece('Skull'), 'bones', 'Rib cage')
  const camp = action(piece('Camp'), 'glass', 'Winter camp')
  const hut = action(piece('Hut'), 'tent', 'Expedition hut')
  const door = action(piece('Door', hut), 'shutter', 'Shelter door')
  const swing = hinge(0, 1.487)
  const sim = new Physics(),
    hand = grips(sim)
  const gauge = action(piece('Weather'), 'weather', 'Anemometer')
  gauge.position.copy(hut.position).add(v(1.269, 3.994, 0.042))
  const instrument = shaft(sim, hand, 'weather', gauge, yAxis, 0.684, 4.278)
  const cabinLights = tint(cabin, 'Light').concat(tint(cabin, 'Pearl'), tint(hut, 'Beacon'))
  const backlight = lamp(root, [-9.841, 3.519, 3.117], 0xff8536, 7, 6.6)
  const atSea = lamp(root, [-6.583, 6.711, 2.431], 0xff8f43, 9, 7.1)
  const inCave = lamp(root, [8.831, 3.872, 4.117], 0x2fbbff, 15, 6.93)
  const lights = tint(ribs, 'Light')
  const coat = coats(visit.parts)
  const seals = site.seals.map((p, i) => {
    const body = action(piece('Seal' + Number(!!i)), 'seal', 'Fur seals')
    const head = piece('Muff' + Number(!!i), body)
    coat.fur(body, 21700, 0.032)
    coat.fur(head, 29700)
    const eyes = [-1, 1].map((d) => {
      const eye = piece('SealEye', head)
      eye.position.set(d * 0.257, 0.043, 0.29)
      eye.rotation.y = d * 0.562
      return coat.eye(eye, d, i ? 0.095 : 0.089, 0x7f7562, 0xbda57e)
    })
    body.position.fromArray(p)
    body.rotation.y = p[3]!
    body.scale.setScalar(p[4]!)
    return { body, head, eyes, i }
  })
  action(piece('Ledge'), 'cove', 'Seal cove')
  const sheet = mist(root, {
    origin: [0.28, 1.71, -7.381],
    spread: [11.818, 1.617, 1.413],
    width: 7.631,
    height: 4.627,
    count: 41,
    tint: 0x7ecddb,
    shade: 0x5c7da6,
    amount: 0.201,
    speed: 0.05,
    seed: 753,
  })
  const breath = mist(root, {
    origin: [-0.517, 1.517, 4.917],
    spread: [3.218, 0.344, 0.637],
    width: 3.881,
    height: 1.851,
    count: 17,
    tint: 0x8bccf7,
    shade: 0x5b79aa,
    amount: 0.121,
    speed: 0.113,
    seed: 157,
  })
  const plume = mist(root, {
    origin: [-8.191, 7.982, -1.733],
    spread: [0.493, 1.117, 0.241],
    width: 1.486,
    height: 2.973,
    count: 23,
    tint: 0xead9c7,
    shade: 0x657ab7,
    amount: 0.261,
    speed: 0.124,
    seed: 37,
    lift: 0.63,
  })
  const snow = snowfall(root, [
    ice,
    camp,
    berg,
    keel,
    cabin,
    mast,
    canvas,
    ribs,
    skull,
    hut,
    ...seals.map((s) => s.body),
  ])
  let bright = true,
    call = 0,
    voice = 0,
    shimmer = 0
  function hit(k: string) {
    if (k === 'weather') {
      instrument.push(world.still)
      audio.play('brass')
    }
    if (k === 'horn') {
      audio.play('horn')
      visit.gust(1.187)
      voice = 1
    }
    if (k === 'shutter') {
      audio.play('wood')
      swing.toggle()
    }
    if (k === 'glass') {
      bright = !bright
      audio.play('tap')
    }
    if (k === 'seal') {
      audio.play('voice', 329.62)
      call = 1
    }
    if (k === 'ivory' || k === 'aurora') {
      audio.play('chime', 523)
      shimmer = 1
    }
    if (k === 'snow' || k === 'pole') {
      visit.gust(1.41)
      audio.play(k === 'snow' ? 'leaf' : 'cloth')
    }
  }
  return {
    hand,
    hit,
    reset() {
      bright = true
      call = voice = shimmer = 0
      hand.reset()
      instrument.start(0.67)
      swing.reset()
    },
    tick(dt: number) {
      swing.tick(dt)
      instrument.tick(0.636 + 0.644 * visit.wind)
      sim.advance()
      call = Math.max(0, call - dt * 0.336)
      voice = Math.max(0, voice - dt * 0.451)
      shimmer = Math.max(0, shimmer - dt * 0.171)
    },
    dispose() {
      sim.dispose()
    },
    settle: swing.settle,
    draw(t: number) {
      hand.draw()
      door.rotation.y = -swing.value
      const end = Math.min(1, visit.celebration * 0.43)
      night(2.67 + shimmer + 1.071 * end)
      sheet(visit.wind, visit.view === 'ice' ? 0.074 : 0.932)
      plume(visit.wind, bright ? 0.813 : 0.137)
      breath(visit.wind, 1 + call)
      snow(visit.wind)
      backlight.intensity = (bright ? 6.6 : 2.1) + swing.value * 3.32
      atSea.intensity = (bright ? 9.637 : 0.938) + voice * 4.64
      inCave.intensity = 9.134 + shimmer * 10 + end * 9
      lights.forEach((m, i) => (m.emissiveIntensity = 1 + shimmer * (1 + cos(4 * t + i))))
      cabinLights.forEach(
        (m) => (m.emissiveIntensity = (bright ? 1.871 : 0.07) + 0.034 * sin(t * 6.35)),
      )
      for (const { head, eyes, i } of seals) {
        const f = t * (1.474 + 0.119 * i) + i
        head.position.set(0, 1.019 + 0.027 * sin(f * 1.34) + 0.084 * call, 0.396)
        head.rotation.set(
          -0.111 + 0.144 * sin(f) - 0.317 * call,
          0.327 * cos(f * 0.773) + 0.337 * call,
          0.152 * sin(f * 1.37),
        )
        const blink = world.still ? 0 : Math.max(0, sin(f * 1.571)) ** 106
        for (const open of eyes) open((i === 1 ? 0.49 + 0.51 * call : 1) * (1 - blink))
      }
    },
  }
}
