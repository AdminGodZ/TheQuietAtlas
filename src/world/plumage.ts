import * as T from 'three'
import { sequence } from './random'

// One small, mipmapped strip for the whole flock. Across it are a plain
// feather, a dusky spot for the breast and a cream one for the wings.
// Paint the markings and fine barbs here instead of adding faces to every tip.
export function plumage() {
  const width = 256,
    height = 128
  const pixels = new Uint8Array(width * height * 4)
  const { smoothstep } = T.MathUtils
  const random = sequence(443)
  for (let j = 0; j < height; j++) {
    const t = j / height
    for (let i = 0; i < width; i++) {
      const tile = Math.floor(i / 64)
      const x = Math.abs(((i % 64) - 32) / 29)
      const r = Math.hypot(x * (1.1 - t * 0.65), t - 0.803)
      const spot = 1 - smoothstep(r, 0.082, 0.125)
      const bar = t - x * 0.18 + x * x * 0.05
      const shaft = 1 - smoothstep(x, 0.007, 0.065)
      const fringe = smoothstep(t + x * x * 0.22, 0.89, 0.98)
      const grain = Math.sin(122 * bar + Math.sin(bar * 40) * 2 + random()) * 0.13
      const tone = 1 + grain + 0.18 * shaft + 0.21 * fringe - 0.12 * x
      const index = (j * width + i) * 4
      pixels[index] = Math.min(255, Math.round(tone * 164))
      pixels[index + 1] = tile === 1 ? Math.round(spot * 255) : 0
      pixels[index + 2] = tile === 2 ? Math.round(spot * 255) : 0
      pixels[index + 3] = 255
    }
  }
  const map = new T.DataTexture(pixels, width, height)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  const cloth = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 1,
    map,
  })
  cloth.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '').replace(
      '#include <color_fragment>',
      `
        #include <color_fragment>
        vec3 pigment = texture2D(map, vMapUv).rgb;
        diffuseColor.rgb *= pigment.r * 1.55;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19,.063,.027), pigment.g);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.,.85,.60), pigment.b);
      `,
    )
  }
  cloth.addEventListener('dispose', () => map.dispose())
  return cloth
}
