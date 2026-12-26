import * as T from 'three'
import type { Framing } from '../../game/types'
import type { Visit } from '../../world/isles/stage'
import { crabView, views } from './tour'

// The view of the crab goes wherever the crab goes. While the camera is still on
// its way there, only its goal moves. After that camera and goal move together.
const flight = 1
export function follower(v: Visit) {
  const now = new T.Vector3(),
    last = new T.Vector3(),
    lag = new T.Vector3(),
    step = new T.Vector3()
  let before = 0,
    entered = 0,
    here = false
  let above: Framing | undefined
  return {
    place(id: string) {
      here = id === 'crab'
      entered = 0
      lag.set(0, 0, 0)
    },
    draw(violin: T.Object3D, x: number, y: number, z: number) {
      // When a phone is turned over, the drawing of the belly turns as well.
      const suited = v.view === 'belly' ? views.belly : undefined
      if (above && suited && suited !== above) v.world.inspect(suited)
      above = suited
      violin.localToWorld(now.set(x, y, z))
      const target = crabView.target as [number, number, number]
      if (now.distanceToSquared(last) > 1e-8) {
        now.toArray(target)
        if (here) lag.add(now).sub(last)
        last.copy(now)
      }
      const clock = performance.now() / 1000,
        dt = Math.min(0.1, clock - before)
      before = clock
      if (!here) return
      entered += dt
      if (v.world.still) step.copy(lag)
      else if (entered < flight) {
        lag.set(0, 0, 0)
        return
      } else step.copy(lag).multiplyScalar(1 - Math.exp(-7 * dt))
      if (step.lengthSq() < 1e-10) return
      lag.sub(step)
      v.world.target.add(step)
      v.world.camera.add(step)
    },
  }
}
