export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
// From 0 to 1 while v goes from a to b, without a jerk at either end.
export const smooth = (v: number, a = 0, b = 1) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
