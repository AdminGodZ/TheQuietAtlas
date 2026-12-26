import * as T from 'three'
import { picture } from '../../world/detail'

// Twelve fixed samples instead of five scattered ones. The edge of a shadow is
// so wide in this low sun that the scatter would show as a pattern of dots.
export const penumbra = T.ShaderChunk.shadowmap_pars_fragment.replace(
  /float phi = interleavedGradientNoise\([\s\S]*?\) \* 0\.2;/,
  `shadow=0.;
  for(int i=0;i<12;i++)shadow+=texture(shadowMap,vec3(shadowCoord.xy+vogelDiskSample(i,12,.7)*radius,shadowCoord.z));
  shadow/=12.;`,
)

// The picture in the water cannot hold anything brighter than white. Sunlit
// varnish has to be dimmed for it as a whole, or its gold would turn pale.
const mirrored = { value: 0 }
export function evenLight<M extends T.Material>(m: M): M {
  const { onBeforeCompile } = m
  const key = m.customProgramCacheKey()
  m.customProgramCacheKey = () => key + ' even'
  m.onBeforeCompile = (s, r) => {
    onBeforeCompile.call(m, s, r)
    s.uniforms.mirrored = mirrored
    s.fragmentShader = s.fragmentShader
      .replace('#include <shadowmap_pars_fragment>', () => penumbra + '\nuniform float mirrored;')
      .replace(
        '#include <opaque_fragment>',
        `if(mirrored>.5){
          float top=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
          if(top>.55)outgoingLight*=(.55+.3*(1.-exp(-(top-.55)*1.4)))/top;
        }
        #include <opaque_fragment>`,
      )
  }
  return m
}
export function watched(mesh: T.Object3D) {
  mesh.onBeforeRender = (_r, _s, camera) => {
    mirrored.value = camera === picture.eye ? 0 : 1
  }
}
