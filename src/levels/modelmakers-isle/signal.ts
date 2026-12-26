import * as T from 'three'
import { nested, nesting } from './nest'

/** The glow around a small lamp, bright enough to be seen in sunlight. It faces every camera. */
export function glimmer(parent: T.Object3D, levels: readonly number[], size = 0.62) {
  const strength = { value: 0 }
  const m = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: T.AdditiveBlending,
  })
  m.name = 'Glimmer'
  m.onBeforeCompile = (shader) => {
    shader.uniforms.strength = strength
    nesting(shader)
    shader.vertexShader =
      'varying vec2 vRay;\n' +
      shader.vertexShader.replace(
        /gl_Position=projectionMatrix\*mvPosition;/,
        `vRay=position.xy*2.;
 vec4 middle=viewMatrix*vec4(nestAt((modelMatrix*vec4(0.,0.,0.,1.)).xyz,nest.x),1.);
 float wide=${size.toFixed(2)}*pow(7.,-nest.x);
 // A little nearer than the lamp, so that its cage does not cut the glow.
 mvPosition=middle+vec4(position.xy*wide,wide*.18,0.);
 gl_Position=projectionMatrix*mvPosition;`,
      )
    shader.fragmentShader =
      'uniform float strength;varying vec2 vRay;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     float d=length(vRay);
     float core=exp(-d*d*${(38 * (size / 0.62) ** 1.6).toFixed(1)}),halo=pow(max(0.,1.-d),2.6);
     float rays=pow(max(0.,1.-abs(vRay.x*vRay.y)*42.),3.)*pow(max(0.,1.-d),2.);
     gl_FragColor=vec4(strength*(vec3(5.,3.4,1.5)*core+vec3(1.5,.72,.2)*(.55*halo+.5*rays)),1.);`,
      )
  }
  m.customProgramCacheKey = () => 'nest-glimmer' + size
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), m)
  mesh.renderOrder = 4
  parent.add(mesh)
  return {
    ...nested(mesh, levels, false),
    shine(value: number) {
      strength.value = value
      mesh.visible = value > 0.01
    },
  }
}

/** Short, short, long, and a pause: the way a lamp asks a question across the water. */
export function call(time: number) {
  const t = (time * 0.8 + 1.7) % 4
  const flash = (from: number, long: number) =>
    T.MathUtils.smoothstep(t, from, from + 0.08) *
    (1 - T.MathUtils.smoothstep(t, from + long, from + long + 0.16))
  return Math.max(flash(0.1, 0.22), flash(0.75, 0.22), flash(1.4, 0.9))
}
