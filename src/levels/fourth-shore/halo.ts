import * as T from 'three'

// Warm air around every flame. On a pale ground added light is lost, so the glow
// also covers a little of what lies behind it.
const room = 40
export function halos(root: T.Object3D) {
  const g = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(2, 2)
  g.setIndex(quad.index)
  g.setAttribute('position', quad.getAttribute('position'))
  const at = new T.InstancedBufferAttribute(new Float32Array(room * 4), 4)
  const power = new T.InstancedBufferAttribute(new Float32Array(room), 1)
  at.setUsage(T.DynamicDrawUsage)
  power.setUsage(T.DynamicDrawUsage)
  g.setAttribute('at', at)
  g.setAttribute('power', power)
  g.instanceCount = 0
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `
      attribute vec4 at;attribute float power;
      varying vec2 spot;varying float much;
      void main(){
        spot=position.xy;much=power;
        vec4 p=viewMatrix*vec4(at.xyz,1.);
        p.xy+=position.xy*at.w;
        // In front of the lantern itself, so that no part of it cuts the glow.
        p.z+=at.w*.62;
        gl_Position=projectionMatrix*p;
        // Close by one sees the lantern, not the air around it.
        much*=1.-.62*smoothstep(.2,.8,projectionMatrix[1][1]*at.w/-p.z);
      }`,
    fragmentShader: `
      varying vec2 spot;varying float much;
      void main(){
        float r=length(spot);
        float edge=1.-smoothstep(.55,1.,r);
        float a=(.46*exp(-r*r*26.)+.34*exp(-r*r*5.))*edge*much;
        vec3 c=mix(vec3(1.30,.62,.24),vec3(2.0,1.15,.50),exp(-r*r*34.));
        gl_FragColor=vec4(c*a,a*.72);
      }`,
  })
  const mesh = new T.Mesh(g, material)
  mesh.name = 'Halo'
  mesh.frustumCulled = false
  mesh.renderOrder = 8
  mesh.raycast = () => {}
  root.add(mesh)
  return {
    clear() {
      g.instanceCount = 0
    },
    put(x: number, y: number, z: number, wide: number, much: number) {
      const i = g.instanceCount
      if (i >= room || much < 0.02) return
      at.setXYZW(i, x, y, z, wide)
      power.setX(i, much)
      g.instanceCount = i + 1
    },
    flush() {
      at.needsUpdate = power.needsUpdate = true
      mesh.visible = g.instanceCount > 0
    },
    dispose() {
      g.dispose()
      quad.dispose()
      material.dispose()
    },
  }
}
