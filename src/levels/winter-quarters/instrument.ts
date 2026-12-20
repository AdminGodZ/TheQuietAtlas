import * as T from 'three'
import { action, PI, type Point } from '../../world/craft'
import type { Models } from '../../world/models'
import { Pivot } from '../../world/motion'
import { observations } from './rules'
import { logbook } from './navigation'
import { interval } from './mechanics'
import dims from './layout.json' with { type: 'json' }

export function fieldInstrument(parent: T.Group, parts: Models) {
  parts.piece('Trestle', parent)
  const instrument = action(parts.piece('Recorder', parent), 'box', 'Field instrument')
  const cylinder = instrument.getObjectByName('Roll')!
  const handle = instrument.getObjectByName('Winder')!
  const lid = action(instrument.getObjectByName('Lid')!, 'lid', 'Carved lid')
  const chart = logbook(lid, dims.camp.field as Point, 0.373, 'field')
  chart.frame.rotation.x = PI / 2
  action(chart.frame, 'box', 'Field instrument')
  const cover = new Pivot(0, 12, 53, dims.camp.angle, 0)
  const tunes = observations.field
  let played = -1,
    time = -1,
    spin = 0
  return {
    cover,
    set(open: boolean) {
      cover.stop(open ? cover.limit : 0)
      time = played = -1
      spin = 0
    },
    close() {
      time = played = -1
      cover.target = 0
    },
    start(still: boolean) {
      cover.target = cover.limit
      time = still ? -1 : 0
      played = -1
    },
    step(dt: number, note: (i: number) => void) {
      if (time < 0) return
      time += dt
      spin += dt
      const n = Math.floor((time - 0.656) / interval)
      if (n >= 0 && n < tunes.length && n !== played) {
        played = n
        note(tunes[n]!.key)
      }
      if (time > interval * tunes.length + 0.81) time = -1
    },
    draw(still: boolean) {
      if (still) time = -1
      lid.rotation.x = -cover.angle
      cylinder.rotation.x = spin * 4.823
      handle.rotation.x = -spin * 5.783
      tunes.forEach((_, i) => {
        const age = time - 0.656 - interval * i
        chart.set(i, age < 0 ? 0 : Math.exp(-age * 4.733))
      })
    },
  }
}
