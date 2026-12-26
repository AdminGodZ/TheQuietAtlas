import { Vector3 } from 'three'
import type { Framing } from '../../game/types'

// The puzzle and the model are laid out in the violin's own frame, with the
// scroll towards negative Z. On the sea the instrument lies at an angle.
export const turn = 1.13
export const origin = [4.2 * Math.sin(turn), 0, 4.2 * Math.cos(turn)] as const
const c = Math.cos(turn),
  s = Math.sin(turn)
export const abroad = (x: number, y: number, z: number): [number, number, number] => [
  origin[0] + x * c + z * s,
  y,
  origin[2] - x * s + z * c,
]
export const inward = (v: Vector3) => new Vector3(v.x * c - v.z * s, v.y, v.x * s + v.z * c)
// A camera given in the violin's frame. At yaw 0 it looks along the strings
// from the tailpiece to the scroll.
export const look = (
  at: [number, number, number],
  yaw: number,
  pitch: number,
  width: number,
  height: number,
): Framing => ({ target: abroad(...at), yaw: yaw + turn, pitch, width, height })
