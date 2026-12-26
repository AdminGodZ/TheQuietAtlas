import placed from './places.json'

// The two pages of every difficulty, drawn by art/pages. The left page has a place
// for each of its islands, measured on a page 600 wide and 750 high.
type Box = [x: number, y: number, width: number, height: number]
export interface Place {
  // What to press.
  box: Box
  medal: [x: number, y: number, radius: number]
  // Where the name starts, its middle line, and how much room it has.
  text: [x: number, y: number, width: number]
  side?: 'right' | 'center'
  // The part of the page that changes while the island is chosen.
  mark: Box
  // A bud that opens once the island is solved, and how each of the two is turned.
  sprig?: [x: number, y: number, flower: number, bud: number]
}
const places = placed as unknown as Place[][]
const files = import.meta.glob<string>('../assets/pages/*', { eager: true, query: '?url', import: 'default' })
const file = (name: string) => files['../assets/pages/' + name]!

export const spreads = places.map((list, index) => {
  const rank = index + 1
  return {
    left: file(rank + '-left.webp'),
    right: file(rank + '-right.webp'),
    places: list.map((place, i) => ({ ...place, art: file(`${rank}-mark-${i + 1}.webp`) })),
  }
})
export const sprigs = { bud: file('1-bud.svg'), flower: file('1-flower.svg') }
