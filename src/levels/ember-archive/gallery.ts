import * as T from 'three'
import { action, PI, tau } from '../../world/craft'
import { noiseMap, skyTime } from '../../world/materials'
import { lamp, touch, tint } from '../../world/isles/shapes'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import type { Hit } from '../../world/view'
import { error, basis, complete, s, sources, type Setting } from './optics'
import { change, initial, names, unpack, pack } from './rules'
import { body, painted } from './stained'

function shaft(color: number) {
  const g = new T.CylinderGeometry(1, 0.151, 1, 30, 1, true)
  const m = new T.ShaderMaterial({
    uniforms: {
      time: skyTime,
      grain: { value: noiseMap },
      color: { value: new T.Color(color) },
      intensity: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.FrontSide,
    vertexShader: `varying vec2 p;varying vec3 site,n;
      void main(){
       p=uv;n=normal;site=position;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `uniform float time,intensity;uniform sampler2D grain;uniform vec3 color;
     varying vec2 p;varying vec3 site,n;
     void main(){
       float a=texture2D(grain,p*vec2(4.,.116)-time*.031).g;
       float b=texture2D(grain,p*vec2(9.,.617)+time*.041).b;
       float alpha=pow(max(0.,1.-p.y),2.136)*(.031+.141*a+.073*b);
       gl_FragColor=vec4(color,intensity*alpha);
       #include <colorspace_fragment>
     }`,
  })
  const cone = new T.Mesh(g, m)
  cone.rotation.x = -PI / 2
  cone.raycast = () => {}
  cone.name = 'Ray of light'
  return cone
}
export function gallery(visit: Visit, sound: Song) {
  const { world, parts } = visit,
    { piece } = parts
  const room = action(new T.Group(), 'archive', 'Vault')
  room.position.fromArray(s.at)
  room.position.y += s.h
  room.rotation.y = PI
  world.root.add(room)
  piece('Vault', room)
  piece('Gallery', room)
  body(room)
  const light = lamp(room, [0.137, 2.113, 5.284], 0xeab67a, 14.911, 8.394)
  const lights = sources.map((origin, i) => {
    const label = names[i] + ' lantern',
      id = 'spin-' + i
    const yoke = action(piece('Yoke', room), id, label)
    yoke.position.copy(origin)
    const tube = piece('Lantern', yoke)
    const wheel = action(piece('Plate', tube), id, label)
    const button = action(piece('Shutter', room), 'switch-' + i, label + ' switch')
    const color = s.colors[i]!
    const bulbs = [...tint(wheel, 'Pearl'), ...tint(tube, 'Wick')]
    const switchLight = tint(button, 'Pearl')
    for (const m of [...bulbs, ...switchLight]) {
      m.color.setHex(color)
      m.emissive.setHex(color)
    }
    const ray = shaft(color)
    tube.add(ray)
    touch(yoke, new T.SphereGeometry(0.738, 16, 9), id, label, [0, 0, 0])
    touch(
      button,
      new T.BoxGeometry(1.226, 0.806, 0.146),
      'switch-' + i,
      label + ' switch',
      [0, 0, 0.091],
    )
    const glass = painted(i)
    action(glass.mesh, 'image-' + i, label + ' image')
    room.add(glass.mesh)
    const lit = lamp(room, [origin.x, origin.y + 0.037, origin.z + 0.759], color, 2.627, 2.879)
    const prev = { x: NaN, y: NaN, roll: NaN, filter: -2 }
    return (a: Setting, power: number, good: boolean, ready: boolean) => {
      if (prev.x !== a.x || prev.y !== a.y || prev.roll !== a.roll || prev.filter !== a.filter) {
        const frame = basis(i, a)
        const { forward } = frame
        yoke.rotation.y = Math.atan2(-forward.x, -forward.z)
        tube.rotation.x = Math.asin(forward.y)
        wheel.rotation.z = (-tau * a.roll) / s.stops
        const distance = -origin.z / forward.z
        ray.position.z = -(distance + 0.597) * 0.5
        ray.scale.set(1.103, distance - 0.597, 1.103)
        glass.light(frame, a.filter)
        prev.x = a.x
        prev.y = a.y
        prev.roll = a.roll
        prev.filter = a.filter
        const dye = s.colors[a.filter] ?? 0x534547
        lit.color.setHex(dye)
        ray.material.uniforms.color!.value.setHex(dye)
        for (const mat of [...bulbs, ...switchLight]) {
          mat.color.setHex(dye)
          mat.emissive.setHex(dye)
        }
      }
      button.position.copy(origin)
      button.position.x += (a.filter - 1) * 0.146
      button.position.y -= 1.134
      button.position.z += 0.707
      ray.visible = glass.mesh.visible = power > 0.003
      const brightness = ready && good ? 1.361 : 0.881
      ray.material.uniforms.intensity!.value = power * brightness
      glass.m.uniforms.brightness!.value = power * brightness
      lit.intensity = 0.441 + power * 2.067
      for (const m of bulbs) m.emissiveIntensity = power * (good ? 2.481 : 1.049) + 0.077
      for (const m of switchLight) m.emissiveIntensity = 0.349 + power * 1.813
    }
  })
  let state = initial(),
    drawn = initial(),
    power = state.map((a) => Number(a.filter >= 0))
  let hand: { index: number; initial: Setting[] } | undefined
  const close = () =>
    drawn.every(({ x, y, roll }, i) => {
      const a = state[i]!
      return (
        Math.abs(x - a.x) +
          Math.abs(y - a.y) +
          Math.abs(roll - a.roll) +
          Math.abs(power[i]! - Number(a.filter >= 0)) <
        0.007
      )
    })
  function save() {
    visit.save(pack(state), complete(state) ? pack(state, true) : '')
  }
  function move(next: Setting[], i: number) {
    const a = next[i]!,
      old = state[i]!
    if (a.x === old.x && a.y === old.y && a.roll === old.roll && a.filter === old.filter) return false
    state = next
    if (a.filter >= 0 && error(i, a) < 0.019 && a.filter === old.filter) sound.play('glass', 698.456)
    else sound.play(a.filter === old.filter ? 'turn' : 'brass')
    return true
  }
  function settle() {
    drawn = state.map((m) => ({ ...m }))
    power = state.map((m) => Number(m.filter >= 0))
  }
  return {
    reset(text: string) {
      hand = undefined
      state = unpack(text)
      settle()
      if (complete(state)) save()
    },
    settle,
    after: close,
    hit(key: string) {
      const [tool, id] = key.split('-'),
        i = Number(id)
      if (!['spin', 'left', 'right', 'up', 'down', 'image', 'switch'].includes(tool!) || !state[i])
        return false
      visit.move('archive')
      if (visit.ending) return true
      const press = tool === 'switch' || (tool === 'spin' && state[i]!.filter < 0)
      const dx = Number(tool === 'right') - Number(tool === 'left'),
        dy = Number(tool === 'up') - Number(tool === 'down')
      const angle = Number(!press && (tool === 'image' || tool === 'spin'))
      if (move(change(state, i, dx, dy, angle, Number(press)), i)) save()
      return true
    },
    drag(h: Hit) {
      if (!/^(spin|switch|image)-/.test(h.key)) return false
      if (visit.ending || !h.target) return true
      const i = Number(h.key.split('-')[1])
      hand ??= { index: i, initial: state }
      const dx = h.point.x - h.target.x,
        dy = h.target.y - h.point.y
      const a = hand.initial[i]!
      if (h.key.startsWith('switch-')) {
        const step = Math.max(-1 - a.filter, Math.min(3 - a.filter, Math.round(dx / 0.146)))
        move(change(hand.initial, i, 0, 0, 0, step), i)
      } else {
        const gain = (h.key.startsWith('image-') ? 1 : 1.316) / s.step
        move(change(hand.initial, i, dx * gain, dy * gain, 0, Number(a.filter < 0)), i)
      }
      return true
    },
    release() {
      if (hand && state !== hand.initial && !visit.ending) save()
      hand = undefined
    },
    tick(dt: number) {
      const k = 1 - Math.exp(-19.731 * dt)
      for (let i = 0; i < drawn.length; i++) {
        const a = drawn[i]!,
          b = state[i]!
        const dx = b.x - a.x,
          dy = b.y - a.y
        const z = (b.roll - a.roll) % s.stops
        const delta = z > s.stops * 0.5 ? z - s.stops : z < -s.stops * 0.5 ? z + s.stops : z
        a.x = Math.abs(dx) < 0.001 ? b.x : a.x + k * dx
        a.y = Math.abs(dy) < 0.001 ? b.y : a.y + k * dy
        a.roll = Math.abs(delta) < 0.001 ? b.roll : a.roll + k * delta
        a.filter = b.filter
        const diff = Number(b.filter >= 0) - power[i]!
        power[i] = Math.abs(diff) < 0.001 ? Number(b.filter >= 0) : power[i]! + k * diff
      }
    },
    draw() {
      const ready = close()
      lights.forEach((show, i) => show(drawn[i]!, power[i]!, error(i, state[i]!) < 0.019, ready))
      light.intensity = visit.view === 'archive' ? 15.639 : 4.211
    },
  }
}
