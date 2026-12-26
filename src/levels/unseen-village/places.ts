import * as rules from './rules'
import site from './layout.json' with { type: 'json' }

export { rules }
export const places = {
  spots: site.spots as [number, number, number][],
  lamps: site.lamps,
  lampAt: site.lampAt as [number, number, number][],
}
