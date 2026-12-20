import { officeTools } from './keepsakes'
import * as T from 'three'
import { Craft, action, radiance } from '../../world/craft'
import type { Models } from '../../world/models'
import site from './layout.json' with { type: 'json' }

export function station(parent: T.Group, parts: Models) {
  const office = new T.Group()
  office.position.fromArray(site.station.at)
  parent.add(office)
  action(office, 'station', 'Booking office')
  const { piece } = parts
  piece('Office', office)
  const front = piece('OfficeFront', office)
  const back = piece('OfficeBack', office)
  const sides = [-1, 1].map((d) => {
    const wall = piece('OfficeWall', office)
    wall.scale.x = d
    return wall
  })
  const roof = piece('StationRoof', office) as T.Group
  piece('Awning', roof)
  const dial = action(piece('BlossomClock', office), 'time', 'Station clock')
  const minute = piece('MinuteHand', dial)
  const hour = piece('HourHand', dial)
  const drawer = action(piece('CashBox', office), 'drawer', 'Ticket drawer')
  const light = new T.PointLight(0xffac59, 3.627, 4.127, 1.841)
  light.position.set(-0.214, 1.938, 0.106)
  office.add(light)
  for (const d of [-1, 1]) radiance(front, [d * 1.813, 1.884, 1.963], 1.317, 0xff8533, 0.233)
  const trinkets = new Craft(office, 'Worktop and stationery')
  const desk = officeTools(trinkets, back as T.Group)
  trinkets.build()
  return { ...desk, front, back, sides, dial, hour, minute, drawer, roof, root: office }
}
export function furniture(parts: Models) {
  const signal = action(parts.piece('Signal'), 'signal', 'Semaphore')
  const cap = parts.piece('SignalLamp', signal)
  const mat = cap.getObjectByProperty('isMesh', true) as T.Mesh<
    T.BufferGeometry,
    T.MeshStandardMaterial
  >
  const lamp = (mat.material = mat.material.clone())
  const arm = parts.piece('SignalArm', signal)
  parts.piece('LampPosts')
  action(parts.piece('Seat'), 'platform', 'Platform bench')
  action(parts.piece('Postbox'), 'station', 'Postbox')
  return { arm, lamp }
}
