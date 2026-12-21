import * as T from 'three'
import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { mountains, safeLens } from './meadow'
import { hostel } from './lodge'
import { music } from '../../world/isles/sound'
import { sky } from '../../world/isles/sky'
import { journey } from '../../world/isles/travel'
import { opening, views, light, orbit, tour } from './tour'
import { action, cos, sin } from '../../world/craft'
import { Physics, zAxis, yAxis } from '../../physics/world'
import { shaft } from '../../world/isles/rotor'
import { grips } from '../../world/isles/motion'
import { touch, lamp } from '../../world/isles/shapes'
import { counter, numeral } from '../../world/isles/inscriptions'
import { crossing, duration } from './passage'
import * as rules from './rules'
import site from './layout.json' with { type: 'json' }
import asset from '../../assets/cloudbreak-quay/cloud.glb?url'

export const load = prepare(asset, makeIsland)
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { world } = v,
      { root } = world,
      { piece } = v.parts
    const audio = music({
      bars: [
        [38, 62, 66, 69, 73],
        [43, 71, 69, 66, 64],
        [35, 59, 62, 66, 69],
        [40, 67, 66, 64, 0],
        [38, 57, 62, 64, 66],
        [45, 69, 73, 76, 74],
        [47, 71, 69, 66, 62],
        [42, 61, 66, 69, 0],
        [43, 67, 71, 74, 78],
        [40, 76, 74, 71, 69],
        [45, 64, 61, 57, 61],
        [38, 62, 69, 66, 0],
      ],
      timbre: 'strings',
      location: [1.219, 2.447, 2.873],
      bed: [514, 1022, 217],
      seed: 537,
    })
    yield
    sky(root, {
      seed: 251,
      disk: [-1.031, 0.386, -1, 0.047],
      sun: [2.38, 1.72, 0.846],
      sky: [0x1466af, 0x329acb, 0xffac65],
      land: [0x425877, 0x81a9bb],
      hills: 1.472,
      stars: 0.021,
      clouds: 0.719,
    })
    yield
    const inn = hostel(v, audio)
    yield
    const flight = journey(v, rules, duration, (a, b) => {
      if (a.flights.length !== b.flights.length) audio.play('chime', 587)
    })
    const { stations } = site
    const mountain = piece('Spurs')
    action(mountain, 'valley', 'High pastures')
    action(piece('Viaduct'), 'valley', 'Low bridge')
    action(piece('Windhouse'), 'ridge', 'Wind tower')
    const reel = action(piece('Return'), 'rewind', 'Return wheel')
    touch(reel, new T.BoxGeometry(1.54, 1.531, 0.152), 'rewind', 'Return wheel', [0, 0, 0.107])
    const sim = new Physics(),
      hand = grips(sim)
    action(piece('Windspire'), 'ridge', 'Dawn tower')
    const vane = shaft(
      sim,
      hand,
      'vane',
      action(piece('Vane'), 'vane', 'Weathercock'),
      yAxis,
      1.706,
      13,
    )
    const rotor = shaft(
      sim,
      hand,
      'rotor',
      action(piece('Rotor'), 'rotor', 'Windmill'),
      zAxis,
      2.621,
      89,
    )
    for (const right of [0, 1]) {
      action(piece(right ? 'EastJetty' : 'WestJetty'), right ? 'east' : 'west', 'Pier')
      for (let i = 0; i < rules.pilots; i++) {
        const label = numeral(
          root,
          rules.costs[right]![i]!,
          rules.pierX(i, right),
          4.644 + stations.rise[i]!,
          6.031,
          0.241,
          0xffefa9,
        )
        action(label.node, 'pier-' + right + '-' + i, 'Courier ' + (i + 1))
        touch(
          label.node,
          new T.BoxGeometry(1.31, 0.895, 0.164),
          'pier-' + right + '-' + i,
          'Courier ' + (i + 1),
          [0, 0, 0.01],
        )
      }
    }
    const zeppelin = new T.Group()
    root.add(zeppelin)
    zeppelin.name = 'Packet'
    action(piece('Envelope', zeppelin), 'envelope', 'Silk envelope')
    action(piece('Gondola', zeppelin), 'aerie', 'Gondola')
    action(piece('Fin', zeppelin), 'rudder', 'Tail fin')
    action(piece('Pennant', zeppelin), 'envelope', 'Stern window')
    const screw = action(piece('Screw', zeppelin), 'screw', 'Propeller')
    const bell = action(piece('Gong', zeppelin), 'gong', 'Ship bell')
    touch(bell, new T.BoxGeometry(1.239, 1.121, 0.721), 'gong', 'Ship bell', [0, 0.296, 0.31])
    const gauge = action(piece('Gauge', zeppelin), 'gong', 'Ship clock')
    const marker = counter(gauge, stations.budget, 0, 0, 0.274, 1.247, 0.104)
    const digits = Array.from({ length: stations.budget + 1 }, (_, i) =>
      numeral(gauge, i, 0, 0, 0.273, 0.389, 0xffdd88),
    )
    const warm = lamp(zeppelin, [0, 1.909, 3.887], 0xffb662, 6.627, 6.293)
    const hares = stations.colors.map((_, i) => {
      const key = 'hare-' + i,
        label = 'Courier ' + (i + 1)
      const body = action(piece('Hare' + i), key, label)
      body.scale.setScalar(1.213)
      touch(body, new T.BoxGeometry(0.946, 1.41, 0.71), key, label, [0, 0.68, 0.037])
      const head = piece('Face' + i, body)
      const limbs = [-1, 1].map((d) => {
        const ear = piece('Ear', head)
        ear.position.set(0.138 * d, 0.216, -0.061)
        const eye = piece('Pupil', head)
        eye.position.set(0.193 * d, 0.037, 0.251)
        eye.rotation.y = d * 0.619
        const wing = piece('Wing', body)
        wing.position.set(0.132 * d, 0.361, -0.347)
        wing.scale.x = d
        return { d, wing, ear, eye }
      })
      return { body, head, limbs }
    })
    yield
    const meadow = mountains(v, mountain, audio),
      guard = safeLens()
    let prop = 0,
      angle = 0,
      flash = 0,
      held = false
    function click(k: string) {
      inn.hit(k)
      meadow.hit(k)
      if (k.startsWith('pier-')) {
        const [, side, n] = k.split('-')
        if (Number(side) !== rules.portOf(flight.state).side) {
          audio.play('foot')
          return
        }
        k = 'hare-' + n
      }
      if (k === 'vane') {
        vane.push(world.still)
        audio.play('brass')
        v.gust()
        return
      }
      if (k === 'rotor') {
        rotor.push(world.still)
        audio.play('turn')
        return
      }
      if (k === 'screw' || k === 'rudder') {
        if (world.still) angle += 1.184
        else prop = 5
        v.gust()
        audio.play('turn')
        return
      }
      const next =
        k === 'gong'
          ? rules.depart(flight.state)
          : k === 'rewind'
            ? rules.rewind(flight.state)
            : k.startsWith('hare-')
              ? rules.board(flight.state, Number(k.split('-')[1]))
              : null
      if (next) {
        if (flight.change(next)) {
          audio.play(k === 'gong' ? 'horn' : k === 'rewind' ? 'turn' : 'flap')
        } else {
          audio.play('foot')
          flash = 1
        }
      }
    }
    return [
      { opening, views, light, orbit, tour, audio, probe: [0.127, 7.633, 3.916], indoor: ['cabin'] },
      {
        place(id) {
          inn.place(id)
          meadow.group.visible = id !== 'cabin'
        },
        guard(eye, target, id) {
          guard(eye, target, id, zeppelin.position.x)
        },
        after: flight.ready,
        normal: hand.normal,
        dispose() {
          sim.dispose()
        },
        reset(text) {
          angle = prop = flash = 0
          held = false
          hand.reset()
          rotor.start(0.614)
          vane.start(0.213)
          meadow.swift.reset()
          inn.reset()
          flight.reset(text)
        },
        settle() {
          flight.settle()
          inn.settle()
        },
        tick(dt) {
          flight.tick(dt)
          inn.tick(dt)
          rotor.tick(0.61 + 0.816 * v.wind)
          vane.tick(0.174 + 0.49 * v.wind)
          meadow.swift.tick(dt)
          sim.advance()
          angle += dt * (2.193 + prop + 5.371 * sin(Math.PI * flight.progress))
          prop *= Math.exp(-dt * 1.434)
          flash *= Math.exp(-dt * 3.272)
        },
        cue(pass) {
          if (pass(2.527) || pass(28.641)) {
            v.gust()
            meadow.swift.rise()
          }
          if (pass(7.351)) click('screw')
          if (pass(12.731)) rotor.push(false, 0.577)
          if (pass(17.711)) audio.play('voice', 481)
          if (pass(32.133)) vane.push(false)
        },
        finale() {
          v.gust(1.621)
          vane.push(world.still)
          meadow.swift.rise()
          prop = 7.613
          audio.play('chime', 739.989)
        },
        hit: click,
        drag(h, dx, dy) {
          if (inn.drag(h, dx, dy)) return true
          if (!world.still && hand.drag(h)) return true
          if (!h.key.startsWith('hare-') && h.key !== 'gong') return false
          if (!held) click(h.key)
          held = true
          return true
        },
        release() {
          held = false
          hand.release()
        },
        draw(t) {
          hand.draw()
          inn.draw(t)
          meadow.draw(t)
          const passed =
            flight.from.flights.length +
            (flight.to.flights.length - flight.from.flights.length) * flight.progress
          reel.rotation.z = -passed * 2 * Math.PI
          const { shipAt, hare } = crossing(flight.from, flight.to, flight.progress)
          const motion = sin(Math.PI * flight.progress)
          const bob = 0.094 * sin(t * 1.34)
          zeppelin.position.copy(shipAt)
          zeppelin.position.y += bob + Math.min(1, v.celebration * 0.427) * 1.333
          const reading = rules.portOf(flight.to)
          marker(reading.remaining, reading.cost)
          digits.forEach(({ node, tone }, i) => {
            node.visible = i === reading.remaining
            tone(1.253 + flash * 1.87)
          })
          warm.intensity = 5.216 + motion * 3.64
          screw.rotation.x = angle
          for (const [i, { body, head, limbs }] of hares.entries()) {
            const { destination, beat, suspended } = hare(i)
            body.position.copy(destination)
            body.position.y += bob * suspended
            const a = t * (0.897 + i * 0.044) + 2.693 * i
            body.rotation.y = 0.081 * sin(a)
            head.position.set(0, 0.693 + 0.013 * cos(3.237 * a), 0.046)
            head.rotation.set(
              -0.01 - 0.081 * beat + 0.051 * cos(1.921 * a),
              0.276 * sin(a),
              0.117 * cos(1.917 * a),
            )
            for (const { d, ear, eye, wing } of limbs) {
              eye.scale.y = Math.max(0.047, 1 - Math.max(0, cos(2.155 * a - 1.17)) ** 98)
              ear.rotation.z = -d * (0.169 + 0.091 * sin(a * 3.271 + d * 0.232) + 0.046 * i)
              wing.rotation.z = d * (0.083 * cos(3.147 * a) + 0.753 * beat * sin(24 * a))
            }
          }
        },
      },
    ]
  })
}
