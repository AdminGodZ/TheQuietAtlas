// The part of the simplifier that comes with three and has no types of its own.
declare module 'three/addons/libs/meshopt_simplifier.module.js' {
  export const MeshoptSimplifier: {
    ready: Promise<void>
    simplifyWithAttributes(
      indices: Uint32Array,
      positions: Float32Array,
      positionStride: number,
      attributes: Float32Array,
      attributeStride: number,
      weights: number[],
      lock: Uint8Array | null,
      count: number,
      error: number,
    ): [Uint32Array, number]
  }
}
