import * as T from 'three'
import { shared, weather, heavens } from './air'
import { weld } from './weld'

// Snow that has settled on the village. It grows out of the roof it lies on
// and sinks back into it, and it is there whether the roof can be seen or not.
const powder = new T.MeshStandardMaterial({ color: 0xf4f6ff, roughness: 0.86, vertexColors: true })
powder.name = 'Settled snow'
powder.envMapIntensity = 0.7
powder.customProgramCacheKey = () => 'unseen-powder'
powder.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, shared)
  // The colours of this model are no colours: how deep the snow is here, how
  // steep the roof under it, and which way that slopes.
  s.vertexShader = `uniform vec4 weather,coming;uniform float clock;varying vec3 site;varying float deep,thin;
${s.vertexShader
  .replace(
    '#include <color_vertex>',
    `vColor=vec4(1.);
  deep=color.r;`,
  )
  .replace(
    '#include <project_vertex>',
    `float patch_=.5+.25*sin(transformed.x*2.1+transformed.y*1.3)+.25*sin(transformed.z*2.7-transformed.y*.9+1.);
  // Coming, it grows out of the roof, here a little sooner than there. Going,
  // it lets go in sheets, slips down the slope and thins out as it slides.
  float grown=mix(weather.z,smoothstep(.10+.3*patch_,.62+.38*patch_,weather.z),coming.z);
  float loose=(1.-coming.z)*smoothstep(0.,1.,(1.-weather.z)*1.5-.5*patch_);
  float slope=6.2831853*color.b;
  float level_=sqrt(max(0.,1.-color.g*color.g));
  transformed.y-=(1.-grown)*(color.r*.35+.05)*mix(1.,.8,loose);
  transformed+=loose*loose*1.15*smoothstep(.12,.5,color.g)*vec3(cos(slope)*level_,-color.g,sin(slope)*level_);
  thin=loose;
  site=(modelMatrix*vec4(transformed,1.)).xyz;
  #include <project_vertex>`,
  )}`
  s.fragmentShader = `varying vec3 site;varying float deep,thin;
uniform sampler2D grain;uniform float clock;
${heavens}
${s.fragmentShader
  .replace(
    '#include <normal_fragment_maps>',
    `#include <normal_fragment_maps>
  // It melts through where it is thinnest, and the holes grow together.
  if(thin>.01&&texture2D(grain,site.xz*.21+site.y*.17).r+.22*texture2D(grain,site.xz*.9-site.y*.4).g+.14*deep<.18+.95*thin*thin)discard;
  vec3 speck=texture2D(grain,site.xz*1.3+site.y*.9).rgb;
  normal=normalize(normal+(viewMatrix*vec4(speck.r-.5,0.,speck.g-.5,0.)).xyz*.16);
  vec3 face=transformDirectionByInverseViewMatrix(normal,viewMatrix);`,
  )
  .replace(
    '#include <opaque_fragment>',
    `vec3 eye=normalize(cameraPosition-site);
  // Light sinks in and comes out blue on the shaded side, rosy at the rim.
  float wrap=clamp(dot(face,towardsSun)*.5+.5,0.,1.);
  outgoingLight+=mix(vec3(.05,.09,.22),vec3(.13,.09,.07),wrap)*.55;
  outgoingLight+=pow(1.-abs(dot(eye,face)),3.)*vec3(.16,.17,.24);
  outgoingLight+=pow(texture2D(grain,site.xz*3.7+site.y*2.3+eye.xz*.9).b,34.)*2.2*wrap;
  #include <opaque_fragment>`,
  )}`
}
const ice = new T.MeshStandardMaterial({
  color: 0xc9e2ff,
  roughness: 0.08,
  metalness: 0.1,
  transparent: true,
  opacity: 0.78,
})
ice.name = 'Icicle'
ice.envMapIntensity = 2.2
export function settled(root: T.Group, layers: T.Object3D[]) {
  const [snow, frozen] = ['Snow', 'Ice'].map((kind) => {
    const { geometry } = weld(layers, (name) => name === kind)
    const mesh = new T.Mesh(geometry, kind === 'Ice' ? ice : powder)
    mesh.name = kind === 'Ice' ? 'Icicles' : 'Snow on nothing'
    mesh.castShadow = mesh.receiveShadow = kind === 'Snow'
    mesh.raycast = () => {}
    root.add(mesh)
    return mesh
  })
  return () => {
    snow!.visible = weather.value.z > 0.05
    frozen!.visible = weather.value.z > 0.7
    ice.opacity = 0.78 * T.MathUtils.smoothstep(weather.value.z, 0.7, 1)
  }
}
