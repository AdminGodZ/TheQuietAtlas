import * as T from 'three'
import { action, Craft, mat, sin, cos, tau, PI, v, radiance, type Point } from '../../world/craft'
import type { Models } from '../../world/models'
import layout from './layout.json' with { type: 'json' }
import { Pivot } from '../../world/motion'
import { tracks, travel, type Face } from './rules'
import { type ShowClock, type Reader, sceneX, sceneY, ease } from './movement'

const gold = 0xd49a4c,
  ivory = 0xffdc92,
  ink = 0x182638
const live = new T.Color(0xffce56).multiplyScalar(2.34)
const { stage, reader } = layout

function diamond(p: Craft, center: Point, r: number, shade: T.Material) {
  const [x, y, z] = center
  for (let j = 0; j < 4; j++) {
    const a = (j * PI) / 2
    p.rod([x, y, z], [x + r * cos(a), y + r * sin(a), z], r * 0.282, 0xffffff, shade, 0.003, 6)
  }
}

function lights(parent: T.Object3D) {
  const lamps = stage.wreaths.map(([i, lane]) => {
    const color = mat.glow.clone()
    const lamp = new Craft(parent, 'Festival glass', [sceneX(i!), sceneY(lane!), -0.628])
    diamond(lamp, [0, 0, 0], 0.203, color)
    lamp.ring([0, 0, 0], 0.247, 0.011, 0xffffff, color)
    for (let j = 0; j < 8; j++) {
      const a = (tau * (j + 0.5)) / 8
      lamp.ball([0.236 * cos(a), 0.235 * sin(a), 0.014], [0.024, 0.024, 0.022], 0xffffff, color)
    }
    const halo = radiance(lamp.root, [0, 0, 0.154], 1.91, 0xff9226, 0)
    lamp.build()
    return { color, halo }
  })
  return (clock: ShowClock, t: number) => {
    lamps.forEach(({ color, halo }, i) => {
      const lit = clock.lit(i)
      const pulse = 0.754 + 0.124 * sin(t * 2.681 + 4 * i)
      color.color.set(0x7df6ee).multiplyScalar(0.641 * pulse)
      if (lit) color.color.copy(live).multiplyScalar(1.106 + 0.11 * cos(t * 4))
      halo.material.color.set(lit ? 0xff7c21 : 0x52b9db)
      halo.material.opacity = lit ? 0.849 + 0.128 * sin(t * 4) : 0.276 * pulse
    })
  }
}

// A fly bar runs above the cloth with a rigid drop rod behind all the flats.
export function company(parts: Models) {
  const set = action(parts.piece('Scenery'), 'flats', 'Cut paper scenery')
  const lamps = lights(set)
  const bird = action(parts.piece('Swallow'), 'call', 'Clockwork swallow')
  const wings = ['FeatherProximal', 'FeatherFar'].map((name) => bird.getObjectByName(name)!)
  const hanger = new Craft(set, 'Fly bar')
  hanger.rod([-5.446, 4.642, -0.403], [5.456, 4.642, -0.403], 0.033, gold)
  hanger.build()
  const cart = new Craft(set, 'Swallow carriage')
  cart.box([0, 0, 0], [0.281, 0.177, 0.116], gold, mat.gold, [0, 0, 0], true)
  for (const s of [-1, 1]) cart.ring([s * 0.075, 0, 0.056], 0.049, 0.016, ink)
  cart.build()
  const line = new T.Mesh(
    new T.CylinderGeometry(0.009, 0.009, 1, 6),
    new T.MeshStandardMaterial({ color: 0xbd9050, metalness: 0.637 }),
  )
  line.name = 'Suspension wire'
  set.add(line)
  const sparkle = radiance(bird, [0, 0, 0.179], 1.18, 0xffb85e, 0.192)
  const desk = action(parts.piece('DeskBell'), 'call', 'Call bell')
  const light = new T.PointLight(0xffcf81, 1.327, 3.73)
  light.position.set(0, 0.6, 0.85)
  bird.add(light)
  const bar = new Craft(set, 'Flight lights')
  const marker = mat.glow.clone()
  bar.ring([0, 0, 0], 0.094, 0.016, 0xffffff, marker)
  bar.build()
  const holds = stage.wreaths.map(([i, lane]) => v(sceneX(i!), sceneY(lane!), -0.63))
  const trails = flightTrace(set, (i, y) => [sceneX(i), sceneY(y), -0.316])
  return {
    desk,
    bird,
    draw(clock: ShowClock, t: number) {
      const pos = clock.position
      bird.position.set(stage.at[0]! + pos.x, stage.at[1]! + pos.y, stage.at[2]! + 0.009)
      const effort =
        clock.playing &&
        clock.elapsed > 0 &&
        (clock.after < 0 || (clock.after > 0.97 && !clock.route?.complete))
      wings.forEach(
        (w, i) =>
          (w.rotation.x =
            (i ? 1 : -1) *
            (effort ? 0.039 + 0.563 * sin(15.468 * t) : 0.216 + 0.169 * sin(t * 2.394))),
      )
      cart.root.position.set(pos.x, 4.599, -0.403)
      line.scale.y = 4.57 - pos.y
      line.position.set(pos.x, pos.y + line.scale.y * 0.5, -0.402)
      sparkle.material.opacity = effort ? 0.312 : 0.125 + 0.067 * sin(t * 2.7)
      let near = 4
      holds.forEach((p) => {
        near = Math.min(near, Math.hypot(p.x - pos.x, p.y - pos.y))
      })
      light.intensity = 0.872 + 0.643 * (1 - ease(near)) + 0.078 * cos(3 * t)
      marker.color.set(clock.blocked ? 0xff5f37 : 0xe89b32)
      bar.root.visible = clock.blocked
      if (clock.route && clock.blocked) {
        const i = clock.route.stop
        const end = clock.route.heights[i + 1]!
        bar.root.position.set(sceneX(i + 0.89), sceneY(Math.max(-0.17, Math.min(4.264, end))), 0.503)
        bar.root.scale.setScalar(1.01 + 0.219 * sin(9 * t))
      }
      trails(clock)
      lamps(clock, t)
    },
  }
}

// Write the path as it is actually performed. Never predict the next move.
function flightTrace(parent: T.Object3D, project: (i: number, y: number) => Point) {
  const count = tracks * 13
  const geometry = new T.BufferGeometry()
  const a = new T.BufferAttribute(new Float32Array(count * 3), 3)
  geometry.setAttribute('position', a)
  const sparks = new T.Points(
    geometry,
    new T.PointsMaterial({
      color: 0xffbf54,
      size: 0.053,
      transparent: true,
      opacity: 0.858,
      depthWrite: false,
    }),
  )
  sparks.name = 'Performance trace'
  sparks.frustumCulled = false
  sparks.raycast = () => {}
  parent.add(sparks)
  let path: ShowClock['route']
  return (clock: ShowClock) => {
    if (clock.route && clock.route !== path) {
      path = clock.route
      const ys = path.heights
      for (let j = 0; j < count; j++) {
        const i = Math.floor(j / 13)
        if (i >= ys.length - 1) break
        const f = ((j % 13) + 0.5) / 13
        a.setXYZ(j, ...project(i + f, ys[i]! * (1 - f) + ys[i + 1]! * f))
      }
      a.needsUpdate = true
    }
    geometry.setDrawRange(0, clock.route ? Math.min(count, Math.floor(clock.trail * 13)) : 0)
  }
}

function miniature(desk: T.Object3D) {
  const grid = new Craft(desk, 'Working drawing', reader.diagram as Point)
  const X = (x: number) => (x - 5) * reader.grid[0]!
  const Y = (y: number) => (y - 2) * reader.grid[1]!
  const coord = (i: number, y: number): Point => [X(i), Y(y), 0.058]
  for (let j = 0; j <= 4; j++) {
    grid.rod([X(0), Y(j), 0], [X(10), Y(j), 0], 0.006, 0x518487, mat.paint, 0.006, 5)
  }
  for (let i = 0; i <= 10; i++) {
    const x = X(i),
      lo = stage.low[i]!,
      hi = stage.high[i]!
    for (let y = lo; y <= hi; y++)
      grid.ball([x, Y(y), 0.018], [0.024, 0.024, 0.011], 0xa8b8aa, mat.glow)
    if (lo > 0) {
      const top = Y(lo) - 0.221
      grid.box([x, (top - 0.774) / 2, 0.033], [0.196, top + 0.774, 0.024], 0xbf6950, mat.paint)
      grid.rod([x - 0.042, top, 0.054], [x + 0.042, top, 0.054], 0.043, 0xfcd993, mat.glow)
      grid.rod([x, top + 0.036, 0.058], [x, top + 0.117, 0.058], 0.129, 0xd69161, mat.gold, 0.001)
    }
    if (hi < 4) {
      const bottom = Y(hi) + 0.21
      grid.rod([x, bottom, 0.024], [x, 0.792, 0.024], 0.007, ivory)
      for (let i = -1; i < 2; i++)
        grid.ball(
          [x + 0.096 * i, bottom + 0.053 - 0.036 * Math.abs(i), 0.021],
          [0.096, 0.071, 0.021],
          0x8baca6,
          mat.paint,
        )
      grid.rod([x, bottom, 0.041], [x, bottom - 0.088, 0.041], 0.041, 0x65bdaf, mat.glow, 0.004)
    }
  }
  for (const [i, y] of stage.wreaths) {
    grid.ring(coord(i!, y!), 0.118, 0.012, 0x83e4d0, mat.glow)
    diamond(grid, coord(i!, y!), 0.089, mat.glow)
  }
  const j = Y(stage.perch)
  grid.ring([X(10), j, 0.044], 0.147, 0.014, ivory, mat.glow)
  const c = Y(stage.rest)
  grid.ball([X(0), c, 0.051], [0.118, 0.057, 0.039], ivory, mat.glow)
  grid.rod(
    [X(0) - 0.021, c, 0.058],
    [X(0) - 0.148, c + 0.161, 0.058],
    0.061,
    ivory,
    mat.glow,
    0.004,
    6,
  )
  grid.rod([X(0) + 0.089, c, 0.055], [X(0) + 0.192, c, 0.055], 0.039, 0xff922d, mat.glow, 0.001, 6)
  grid.build()
  return flightTrace(grid.root, (x, y) => [X(x), Y(y), 0.099])
}

export function readerDesk(parts: Models) {
  const base = action(parts.piece('PromptBox'), 'back', 'The prompt box')
  const drawing = action(parts.piece('Drawing'), 'cabinet', 'Rehearsal cabinet')
  const slider = new Pivot(0, 13, 51, 1, 0)
  const doors = [-1, 1].map((s) =>
    action(parts.piece(s < 0 ? 'ShutterL' : 'ShutterR', drawing), 'cabinet', 'Lacquered shutters'),
  )
  const diagram = new T.Group()
  diagram.scale.setScalar(0.653)
  drawing.add(diagram)
  const trace = miniature(diagram)
  const wheels = [-1, 1].map((s) => {
    const part = action(parts.piece('Spin', base), 'run', 'Winding drum')
    part.position.set(s * 3.196, 1.797, -0.04)
    return part
  })
  const tellers = stage.wreaths.map((_, i) => {
    const light = mat.glow.clone()
    const dial = new Craft(base, 'Glass telltale', [(i - 1) * 0.686, 1.301, -0.147])
    diamond(dial, [0, 0, 0], 0.117, light)
    dial.build()
    return light
  })
  const tiles = Array.from({ length: tracks }, (_, i) => {
    const tile = action(parts.piece('Tile', base), 'block-' + i, 'Carving ' + (i + 1))
    const sign = new Craft(tile, 'Inlaid vane', [0, 0.04, 0.132])
    const m = mat.glow.clone()
    // Flight feather with the quill pointing into the next scene.
    sign.rod([-0.194, 0, 0], [0.082, 0, 0], 0.028, 0xffffff, m, 0.028, 7)
    for (const s of [-1, 1]) {
      sign.rod([0.036, 0.112 * s, 0], [0.192, 0, 0], 0.037, 0xffffff, m, 0.027, 6)
      for (let i = 0; i < 2; i++)
        sign.rod(
          [-0.178 + 0.063 * i, 0.075 * s, 0],
          [-0.11 + 0.063 * i, 0, 0],
          0.019,
          0xffffff,
          m,
          0.01,
          6,
        )
    }
    sign.build()
    const edge = new Craft(tile, 'Escutcheon')
    edge.ring([0, 0.04, 0.109], 0.279, 0.012, 0xffffff, m)
    edge.build()
    const notch = new Craft(base, 'Drop indicator', [reader.step * (i - 4.5), -0.436, 0.141])
    notch.rod([0, 0, 0.008], [0, 0.068, 0.008], 0.078, live, mat.glow, 0.002, 4)
    notch.build()
    const glow = radiance(tile, [0, 0.049, 0.181], 1.11, 0xff9641, 0)
    return { tile, sign: sign.root, m, glow, notch: notch.root }
  })
  const crank = action(parts.piece('Crank', base), 'run', 'Backstage crank')
  crank.position.fromArray(reader.crank)
  const reset = action(parts.piece('Counter', base), 'reset-rail', 'Brass return handle')
  reset.position.fromArray(reader.return)
  return {
    base,
    slider,
    draw(desk: Reader, clock: ShowClock, t: number) {
      const faces = desk.faces
      tiles.forEach(({ tile, sign, m, glow, notch }, i) => {
        notch.visible = desk.destination === i
        const { x, z } = desk.at(i)
        tile.position.set(x, reader.height, z)
        sign.rotation.z = travel[faces[i] as Face] * 0.745
        const chosen = i === desk.selected
        const on = chosen || (clock.playing && Math.floor(clock.beat) === i)
        m.color.set(on ? 0xffaf3b : 0xffe5aa).multiplyScalar(on ? 2.462 : 1.143)
        glow.material.opacity = on ? 0.68 + 0.11 * sin(t * 5) : 0
      })
      wheels.forEach(
        (wheel, i) =>
          (wheel.rotation.z =
            (i ? 1 : -1) * (clock.beat * PI * 0.379 + (desk.moving ? 0.107 * sin(7 * t) : 0))),
      )
      doors.forEach((door, i) =>
        door.position.set((i ? 1 : -1) * (1.423 + 2.876 * slider.angle), 0, 0.232),
      )
      tellers.forEach((color, i) =>
        color.color.set(clock.lit(i) ? 0xffce49 : 0x377581).multiplyScalar(clock.lit(i) ? 2.05 : 1),
      )
      trace(clock)
      crank.rotation.z = (-tau * clock.beat) / 2
      reset.rotation.z = desk.moving ? 0.456 * sin(14 * t) : 0
    },
  }
}
