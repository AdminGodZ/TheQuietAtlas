import * as rules from './rules'
import site from './layout.json' with { type: 'json' }

export { rules }
export const places = {
  spots: site.spots as [number, number, number][],
  lamps: site.lamps,
  // The great light, over the gallery of the lighthouse.
  tower: { at: site.tower.at as [number, number, number], tall: site.tower.tall },
  lampAt: site.lampAt as [number, number, number][],
}
