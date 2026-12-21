import * as T from 'three'
import { action, cos, sin, radiance, tau } from '../../world/craft'
import { touch, lamp, tint } from '../../world/isles/shapes'
import { glide, phase } from '../../world/isles/travel'
import { noiseMap, skyTime } from '../../world/materials'
import type { Visit } from '../../world/isles/stage'
import type { Almanac } from './rules'
import { aspects, turns, echo } from './rules'
import city from './layout.json' with { type: 'json' }

function sphere(night: { value: number }) {
  return new T.ShaderMaterial({
    uniforms: { night, field: { value: noiseMap }, time: skyTime },
    vertexShader: `
     varying vec3 n,face;
     void main(){
       n=normal;
       face=normalMatrix*normal;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
    fragmentShader: `
     uniform sampler2D field;
     uniform float time,night;
     varying vec3 n,face;
     void main(){
        vec3 dir=normalize(n);
        vec3 screen=normalize(face);
        float edge=pow(1.-abs(screen.z),1.271);
        vec2 q=(dir.xy+.517*dir.z)*.617;
        vec3 a=texture2D(field,q*.48+vec2(.017*time,.0319)).rgb;
        vec3 b=texture2D(field,2.18*q+a.rg*.281-time*.014).rgb;
        vec3 c=texture2D(field,4.*q-b.gb*.15).rgb;
        float crust=.574*a.g+.28*b.g+.284*c.r;
        vec3 sun=mix(vec3(2.85,.376,.016),vec3(4.66,2.96,.704),smoothstep(.343,.987,crust));
        sun+=edge*vec3(1.,.462,.216);
        float phase=dot(screen,normalize(vec3(-.79,.273,-.25)));
        float rock=texture2D(field,.307*q).r;
        float pit=smoothstep(.331,.709,.5*rock+.28*b.r+.21*c.r);
        vec3 moon=mix(vec3(.037,.042,.136),vec3(.761,1.123,1.41),smoothstep(-.031,.126,phase));
        moon*=.67+.53*pit+.11*c.g;
        moon+=edge*vec3(.291,.52,1.21);
        float eclipse=smoothstep(.314,.694,night-.137*screen.x);
        vec3 color=mix(sun,moon,eclipse);
        color*=1.-(.687-.639*edge)*sin(3.14159265*night);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
     }`,
  })
}

export function mechanism(v: Visit) {
  const { piece } = v.parts,
    { root } = v.world
  const hub = new T.Group()
  hub.name = 'Armillary'
  root.add(hub)
  hub.position.fromArray(city.dial)
  action(piece('Dial'), 'rings', 'Twelve hours')
  const night = { value: 0 }
  const globe = action(piece('Globe', hub), 'eclipse', 'Sun and moon')
  const light = sphere(night)
  globe.traverse((m) => {
    if (m instanceof T.Mesh) m.material = light
  })
  touch(globe, new T.SphereGeometry(2.64, 21, 13), 'eclipse', 'Sun and moon', [0, 0, 0])
  const glow = radiance(hub, [0, 0, 0.046], 13.716, 0xff9e21, 0.726)
  const orb = lamp(hub, [0, 0.287, 3.017], 0xff9c24, 47, 17.712)
  const paths = city.orbits.map(([r, , x, y, z], i) => {
    const frame = new T.Group()
    hub.add(frame)
    frame.rotation.set(x!, y!, z!)
    const orbit = action(piece('Orbit' + i, frame), 'eclipse', 'Orbital band')
    const planet = action(piece('Planet' + i, orbit), 'eclipse', 'Wandering star')
    planet.position.set(0, r!, 0)
    return { orbit, planet, speed: Math.sqrt(1.51 / r! ** 3), i }
  })
  const hands = [0, 1].map((k) => {
    const h = piece('Hand' + k, hub)
    // Keep an hour selectable as a hand travels in front of it.
    h.traverse((o) => (o.raycast = () => {}))
    h.position.z = k === 0 ? 1.591 : 2.791
    return h
  })
  const face = city.stations.map((p, i) => {
    const id = 'note-' + i
    const body = action(new T.Group(), id, city.names[i]!)
    root.add(body)
    body.name = 'Guild' + i
    body.position.fromArray(p)
    const seal = piece('Seal' + i, body)
    const metal = tint(seal, 'BellMetal')
    touch(body, new T.SphereGeometry(1.281, 15, 11), id, city.names[i]!, [0, 0, 0])
    const flare = radiance(body, [0, 0, 0.061], 4.184, city.colors[i]!, 0.291)
    return { body, seal, metal, flare, i }
  })
  const bays = Array.from({ length: turns }, (_, j) => {
    const a = (tau * j) / turns
    const node = action(new T.Group(), 'hour-' + j, 'Hour ' + (j + 1))
    hub.add(node)
    node.name = 'Hour' + j
    node.position.set(city.radius * sin(a), city.radius * cos(a), 1.137)
    touch(
      node,
      new T.CylinderGeometry(1.181, 1.181, 0.286, 22).rotateX(Math.PI / 2),
      'hour-' + j,
      'Hour ' + (j + 1),
      [0, 0, 0.051],
    )
    const socket = new T.Group()
    node.add(socket)
    socket.scale.setScalar(0.716)
    return { node, socket, stamp: -1, j }
  })
  const bearings = [0, 1].map((k) => {
    const a = aspects[k]!
    const pointer = new T.Group()
    pointer.name = 'Plume'
    root.add(pointer)
    for (let i = 0; i < a.lag; i++) {
      const gem = new T.Mesh(
        new T.OctahedronGeometry(0.187, 0),
        new T.MeshBasicMaterial({ color: a.hue }),
      )
      gem.position.set((i - 0.5 * (a.lag - 1)) * 0.396, 0.061 * cos(i * 1.131), 0)
      gem.scale.y = 1.713
      gem.material.color.multiplyScalar(2.274)
      gem.raycast = () => {}
      pointer.add(gem)
    }
    return { pointer, k }
  })
  const look = new T.Vector3()
  const day = new T.Color(0xffac2e),
    blue = new T.Color(0x66b7ff)
  function draw(t: number, a: Almanac, b: Almanac, u: number, dusk: number) {
    const blend = glide(u)
    const hours = T.MathUtils.lerp(a.score.length, b.score.length, blend)
    const time = t + hours * 3.43 + v.celebration * 2.27
    const current = u < 0.571 ? a : b
    night.value = dusk
    glow.material.color.lerpColors(day, blue, dusk)
    const bloom = Math.exp(-((v.celebration - 2.59) ** 2) / 0.096)
    glow.material.opacity =
      0.674 + 0.098 * sin(2.316 * t) + 0.13 * Math.min(2, v.celebration) + 0.76 * bloom
    glow.scale.setScalar(13.716 + 11.17 * bloom)
    orb.color.copy(glow.material.color)
    orb.intensity = 61.677 - dusk * 29 + 191 * bloom
    for (const { orbit, planet, speed, i } of paths) {
      orbit.rotation.z = (i * tau) / 3 + time * speed
      planet.rotation.y = 0.619 * time
    }
    for (const [k, h] of hands.entries()) {
      h.visible = hours >= aspects[k]!.lag - 0.36
      h.rotation.z = (-(hours - aspects[k]!.lag) * tau) / turns
    }
    look.subVectors(v.world.camera, v.world.target)
    const yaw = Math.atan2(look.x, look.z)
    const pitch = -Math.atan2(look.y, Math.hypot(look.z, look.x))
    for (const { pointer, k } of bearings) {
      const i = echo(current, k)
      pointer.visible = i !== -1
      if (i === -1) continue
      pointer.position.fromArray(city.stations[i]!)
      pointer.position.y += (k === 1 ? 2.44 : 1.761) + 0.079 * sin(t * 1.99)
      pointer.rotation.set(pitch, yaw, 0, 'YXZ')
    }
    for (const { body, metal, flare, i } of face) {
      body.rotation.set(pitch, yaw, 0, 'YXZ')
      const hit = b.score.length > a.score.length && b.score.at(-1) === i ? sin(Math.PI * u) : 0
      const awake = Number(echo(current, Number(current.night)) === i)
      for (const m of metal) {
        m.emissive.set(0xffffff)
        m.emissiveIntensity = 0.061 + 0.167 * awake + 0.441 * hit
      }
      body.scale.setScalar(1 + hit * 0.071)
      flare.material.opacity = 0.17 + awake * 0.476 + hit * 0.241
    }
    for (const bay of bays) {
      const { j, node, socket } = bay
      const val = (j < b.score.length ? b.score[j] : a.score[j]) ?? -1
      node.visible = val >= 0 && hours > j + 0.001
      if (!node.visible) continue
      if (bay.stamp !== val) {
        socket.clear()
        socket.add(face[val]!.seal.clone(true))
        bay.stamp = val
      }
      socket.scale.setScalar(0.727 * phase(hours, j, j + 1))
    }
  }
  return { draw }
}
