import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { board, game, screen, checkTrip } from './isles.mjs'
import { clearance } from './solids.mjs'

// Touch checks always target world coordinates, through real camera framing
// and the game's picking volumes, including during a change of orientation.
export async function expedition(t, id, cam) {
  const a = await game(t, id)
  await a.visit()
  const actions = []
  let view = ''
  const inspect = async (key) => {
    if (!key) {
      await a.page.click('#recenter')
      await a.frame()
    } else await a.inspect(key)
    view = key
  }
  return {
    ...a,
    inspect,
    resize: async (width, height) => {
      await a.page.setViewportSize({ width, height })
      await a.frame()
    },
    aim: (p) =>
      screen(
        p,
        a.page.viewportSize(),
        cam.opening,
        cam.views[view] ?? board(cam.opening, a.page.viewportSize()),
      ),
    async touch(p) {
      const xy = this.aim(p)
      actions.push(xy)
      const [x, y] = xy
      const { width, height } = a.page.viewportSize()
      assert.ok(
        x >= 0 && x <= width && y >= 0 && y <= height,
        view + ' target outside viewport ' + xy,
      )
      await a.tap(xy)
    },
    async resume() {
      await a.reload()
      view = ''
    },
    actions,
  }
}

export function inspectMotion(root, scene, camera, names, include = (m) => m.userData.authored) {
  checkTrip(camera, scene.constrainCamera)
  const check = clearance(root, names.split(' '), { include })
  let seconds = 0
  return {
    check,
    hit: (k) => scene.hit(k, new Vector3()),
    node: (k) => root.getObjectByName(k),
    run(length, hz = 15) {
      for (let j = 0; j < Math.ceil(length * hz); j++) {
        seconds += 1 / hz
        scene.animate(seconds, 1 / hz)
        check()
      }
    },
  }
}
