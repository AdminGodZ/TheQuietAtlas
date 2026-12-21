import type { Group } from 'three'
import { named } from '../../world/isles/shapes'
import { rainfall } from '../../world/isles/shower'
export function shower(root: Group) {
  return rainfall(
    root,
    [
      'Cliff',
      'Arch',
      'Chancel',
      'Organ',
      'Nacre',
      'BayRoof',
      'Soundboard',
      'Jetty',
      'Bellhouse',
      'Windpipes',
      'Breakwater',
      'Tidebath',
      'Causeway',
      'LanternBay',
    ]
      .map((k) => named(root, k))
      .concat(root.children.filter((o) => o.name === 'Puffin')),
  )
}
