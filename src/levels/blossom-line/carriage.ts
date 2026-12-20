import { Group, Mesh, type Object3D, PointLight } from 'three'
import { carriageTools } from './keepsakes'
import { action, Craft, radiance, PI } from '../../world/craft'
import type { Models } from '../../world/models'
import site from './layout.json' with { type: 'json' }

export function carriage(parent: Group, parts: Models) {
  const { piece } = parts
  const tram = action(new Group(), 'tram', 'Carriage')
  tram.position.fromArray(site.track)
  parent.add(tram)
  piece('Chassis', tram)
  piece('Gear', tram)
  piece('Cabin', tram)
  const doors: Object3D[] = []
  const walls = [-1, 1].map((s) => {
    const wall = piece('CarWall', tram)
    wall.position.z = s * site.tram.width
    wall.rotation.y = s > 0 ? 0 : PI
    for (const x of [-site.tram.doorSlot, site.tram.doorSlot]) {
      const frame = new Group()
      wall.add(frame)
      frame.position.x = x
      frame.position.z = 0.017
      for (const d of [-1, 1]) {
        const slab = action(piece(d > 0 ? 'SliderR' : 'SliderL', frame), 'doors', 'Sliding oak door')
        slab.userData.sign = d
        doors.push(slab)
      }
    }
    return wall
  })
  const cabs = [-1, 1].map((s) => {
    const cab = piece('Vestibule', tram)
    cab.position.x = s * site.tram.half
    cab.rotation.y = s > 0 ? 0 : PI
    const light = action(piece('Headlamp', cab), 'light', 'Headlamp')
    const bulb = light
      .getObjectsByProperty('isMesh', true)
      .find((m) => m instanceof Mesh && m.material.name === 'Lamp')
    if (!(bulb instanceof Mesh)) throw Error('Missing headlight')
    const lens = (bulb.material = bulb.material.clone())
    const flare = radiance(light, [0.301, 0, 0], 2.483, 0xff9a42, 0.682)
    const frame = action(piece('RollBox', cab), 'blind', 'Destination drum')
    const sign = piece('Rollsign', frame)
    sign.scale.set(0.992, 0.846, 0.846)
    return { root: cab, lens, flare, sign }
  })
  const roof = action(piece('Crown', tram) as Group, 'tram', 'Living roof')
  const collector = action(piece('Bow', roof), 'collector', 'Collector bow')
  const loops = []
  for (const sign of [-1, 1])
    for (let j = -2; j <= 2; j++) {
      const strap = action(piece('Strap', tram), 'handle', 'Passenger strap')
      strap.position.set(j * 0.809, 2.742, sign * 0.595)
      loops.push(strap)
    }
  const desk = action(piece('Console', tram), 'dial', 'Driver’s desk')
  const throttle = action(piece('Dial', desk), 'dial', 'Power controller')
  const gong = action(piece('Whistle', tram), 'whistle', 'Tram gong')
  action(piece('Punch', tram), 'whistle', 'Fare box')
  const props = new Craft(tram, 'Baggage racks')
  const switches = new Craft(desk, 'Cab controls')
  carriageTools(props, switches)
  props.build()
  switches.build()
  const lamps = [-2.348, 0, 2.774].map((x) => {
    const point = new PointLight(0xffa347, 1.83, 2.99, 1.816)
    point.position.set(x, 2.277, 0)
    tram.add(point)
    return point
  })
  return { roof, collector, root: tram, walls, cabs, doors, lamps, loops, throttle, gong }
}
