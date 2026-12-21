// The public checkpoint is compact. A tilde records a latched mechanism
// while the island is still performing its ending. Only the final mark
// earns the seal. Deliberately omit a sequence of correct moves.
export function records<T>(
  tag: string,
  initial: () => T,
  encode: (s: T) => string,
  decode: (key: string) => T | null,
  complete: (s: T) => boolean,
) {
  const blank = encode(initial())
  const pack = (state: T, done = false) => {
    const shape = encode(state)
    if (shape === blank) return ''
    return tag + shape + (complete(state) ? (done ? '!' : '~') : '')
  }
  function parse(text: string) {
    if (!text.startsWith(tag) || text.length > 80) return null
    const key =
      text.endsWith('!') || text.endsWith('~') ? text.slice(tag.length, -1) : text.slice(tag.length)
    const state = decode(key)
    return state !== null && pack(state, text.endsWith('!')) === text ? state : null
  }
  const valid = (s: string) => s.length > 0 && parse(s) !== null
  return {
    pack,
    valid,
    solved: (s: string) => s.endsWith('!') && valid(s),
    unpack: (s: string) => parse(s) ?? initial(),
  }
}

export type Control = { id: string; label: string; description?: string; pressed?: boolean }
export const objects = (scene: Record<string, string>): Control[] =>
  Object.entries(scene).map(([id, label]) => ({ id, label }))
