import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { lamp } from '../../world/isles/shapes'
import { bind } from './book'

const parts = [
  'MouseBody',
  'MouseHead',
  'MouseEarLeft',
  'MouseEarRight',
  'MouseArmLeft',
  'MouseArmRight',
  'MouseLegLeft',
  'MouseLegRight',
  'MouseTail',
  'MouseScarf',
  'MouseLamp',
] as const
// A jointed card figure. Every part hangs on its own pin.
export function mouse(v: Visit, page: T.Object3D) {
  const figure = new T.Group()
  figure.name = 'Mouse'
  page.add(figure)
  const { bones, meshes } = bind(v, [...parts], figure)
  const [body, head, earLeft, earRight, armLeft, armRight, legLeft, legRight, tail, scarf, light] = bones as [
    T.Bone,
    T.Bone,
    T.Bone,
    T.Bone,
    T.Bone,
    T.Bone,
    T.Bone,
    T.Bone,
    T.Bone,
    T.Bone,
    T.Bone,
  ]
  for (const b of bones) {
    b.matrixAutoUpdate = true
    b.rotation.order = 'YXZ'
  }
  body.add(armLeft, armRight, tail, scarf, head)
  head.add(earLeft, earRight)
  armRight.add(light)
  head.position.set(0, 1.0, 0.03)
  earLeft.position.set(-0.155, 0.225, -0.1)
  earRight.position.set(0.155, 0.225, -0.1)
  armLeft.position.set(-0.235, 0.7, 0.06)
  armRight.position.set(0.235, 0.7, 0.06)
  legLeft.position.set(-0.115, 0, 0)
  legRight.position.set(0.115, 0, 0)
  tail.position.set(0.02, 0.27, -0.2)
  light.position.set(0, -0.3, 0.02)
  const glow = lamp(light, [0, 0.42, 0.05], 0xffa14a, 0, 4.6)
  return {
    figure,
    meshes,
    // Stands with its weight on one foot and its head a little to the side.
    stand(turn: number, carrying: boolean) {
      figure.rotation.y = turn
      body.rotation.set(0.03, 0, carrying ? 0.02 : -0.03)
      head.rotation.set(carrying ? 0.02 : -0.07, carrying ? 0.2 : -0.16, carrying ? -0.05 : 0.09)
      earLeft.rotation.set(-0.1, 0.42, 0.34)
      earRight.rotation.set(-0.1, -0.42, -0.34)
      armLeft.rotation.set(carrying ? -0.5 : 0.1, 0.25, -0.42)
      armRight.rotation.set(carrying ? -0.95 : -0.12, carrying ? 0.5 : -0.25, carrying ? 0.5 : 0.46)
      light.quaternion.copy(armRight.quaternion).invert()
      legLeft.rotation.set(0, 0.24, 0)
      legRight.rotation.set(0, -0.3, 0)
      light.scale.setScalar(carrying ? 1 : 0.0001)
      glow.intensity = carrying ? 1.9 : 0
    },
  }
}
