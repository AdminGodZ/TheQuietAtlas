import * as T from 'three'

// Three softens a shadow with a few samples turned at random in every pixel. On pale
// stone and on petals that shows as a fine weave, so these samples keep still.
const still = `
float softly(sampler2DShadow map,vec4 at,float bias,float radius,vec2 size){
  vec3 p=at.xyz/at.w;
  p.z+=bias;
  if(p.x<0.||p.y<0.||p.x>1.||p.y>1.||p.z>1.)return 1.;
  vec2 d=.57*radius/size;
  return (4.*texture(map,p)
    +2.*(texture(map,p+vec3(d.x,0.,0.))+texture(map,p-vec3(d.x,0.,0.))
        +texture(map,p+vec3(0.,d.y,0.))+texture(map,p-vec3(0.,d.y,0.)))
    +texture(map,p+vec3(d,0.))+texture(map,p-vec3(d,0.))
    +texture(map,p+vec3(d.x,-d.y,0.))+texture(map,p+vec3(-d.x,d.y,0.)))/16.;
}
#define getShadow(map,size,share,bias,radius,at) mix(1.,softly(map,at,bias,radius,size),share)
`

// A triangle smaller than a pixel is often measured outside its own corners, where a
// baked colour can fall below nothing and leave a black speck. Read it within the triangle.
export function steady(s: T.WebGLProgramParametersWithUniforms) {
  const read = (stage: 'vertex' | 'fragment') =>
    T.ShaderChunk[`color_pars_${stage}`].replace('varying vec4', 'centroid varying vec4')
  s.vertexShader = s.vertexShader.replace('#include <color_pars_vertex>', read('vertex'))
  s.fragmentShader = s.fragmentShader
    .replace('#include <color_pars_fragment>', read('fragment'))
    .replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>' + still)
}

// The model carries its own textures. This adds how its materials catch the light and
// throw their shadows.
export function surface(m: T.MeshStandardMaterial) {
  m.onBeforeCompile = steady
  // Closed solids cast from behind, so that stone the sun only grazes is not striped.
  if (m.name === 'Limestone' || m.name === 'Castiron') m.shadowSide = T.BackSide
  if (m.name === 'Gilding') m.envMapIntensity = 1.4
  if (m.name === 'BellGlass')
    Object.assign(m, {
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      envMapIntensity: 3,
      side: T.DoubleSide,
    })
}
