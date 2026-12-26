import * as T from 'three'
import type { Painter } from './paint'
import { sequence } from '../../world/random'

// Rain in one world, snow in another. Every drop asks which world it is
// falling through, so it can be seen through an arch and ends at its edge.
const low = [-10, 0.3, -11.5] as const,
  size = [20, 9, 20.5] as const
const falling = `
in vec3 seed;
uniform float world;
out vec2 vAt;
out float vFade;
void main(){
  vec3 s=seed;
  #ifdef SNOW
    float speed=.055+.03*fract(seed.x*71.);
    s.y=fract(s.y-time*speed);
    vec3 p=vec3(${low.join(',')})+s*vec3(${size.map((n) => n.toFixed(1)).join(',')});
    p.x+=.22*sin(time*.7+seed.z*40.)+.1*sin(time*1.9+seed.x*60.);
    p.z+=.2*cos(time*.6+seed.x*50.);
  #else
    float speed=.95+.3*fract(seed.x*71.);
    s.y=fract(s.y-time*speed);
    vec3 p=vec3(${low.join(',')})+s*vec3(${size.map((n) => n.toFixed(1)).join(',')});
    p.x+=(p.y-3.)*.17;
  #endif
  Place at=where(p);
  bool mine=at.f<.5?at.w==int(world):at.o==int(world);
  vec4 v=viewMatrix*vec4(p,1.);
  float near=-v.z;
  #ifdef SNOW
    float big=(.017+.022*fract(seed.z*37.))*mix(1.,1.7,smoothstep(12.,34.,near));
    v.xy+=position.xy*big;
  #else
    vec3 way=mat3(viewMatrix)*normalize(vec3(.17,1.,0.));
    vec2 up=normalize(way.xy+vec2(0.,1e-4));
    // Never thinner than a dot of the screen, only paler.
    float wide=max(.0055,near*.0007);
    v.xy+=up*position.y*(.24+.2*fract(seed.z*37.))+vec2(up.y,-up.x)*position.x*wide;
  #endif
  vAt=position.xy;
  vFade=smoothstep(1.5,4.,near)*mix(1.,.5,smoothstep(8.,30.,near))*smoothstep(0.,.05,s.y)*smoothstep(1.,.9,s.y);
  gl_Position=mine?projectionMatrix*v:vec4(2.,2.,2.,1.);
}`
const drop = `
in vec2 vAt;
in float vFade;
out vec4 result;
uniform float world;
void main(){
  #ifdef SNOW
    float a=smoothstep(1.,.35,length(vAt));
    result=vec4(vec3(.98,1.,1.06),a*vFade*.95);
  #else
    float a=(1.-abs(vAt.x))*(1.-vAt.y*vAt.y);
    result=vec4(vec3(.74,.74,.95),a*vFade*.5);
  #endif
}`

export function weather(root: T.Group, painter: Painter, bolt: T.Vector2) {
  const random = sequence(53)
  const made = (
    [
      ['RAIN', 2, 3000],
      ['SNOW', 3, 3600],
    ] as const
  ).map(([kind, world, count]) => {
    const g = new T.InstancedBufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    g.setAttribute(
      'seed',
      new T.InstancedBufferAttribute(Float32Array.from({ length: count * 3 }, random), 3),
    )
    g.instanceCount = count
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        name: kind === 'RAIN' ? 'Rain' : 'Snowfall',
        glslVersion: T.GLSL3,
        uniforms: { ...painter.shared, world: { value: world } },
        defines: { [kind]: 1 },
        transparent: true,
        depthWrite: false,
        vertexShader: painter.common + falling,
        fragmentShader: drop,
      }),
    )
    m.name = 'Weather'
    m.renderOrder = 8
    m.frustumCulled = false
    m.raycast = () => {}
    root.add(m)
    return { m, world }
  })
  // Now and then a flash far away, twice in a row like most of them, and long
  // after it the thunder.
  let wait = 3.4,
    since = 9,
    count = 0
  return {
    tick(dt: number, seen: boolean, way: T.Vector3, rumble: () => void) {
      const before = since
      since += dt
      if (before < 1.3 && since >= 1.3) rumble()
      wait -= dt
      if (wait < 0) {
        wait = 6.5 + 8 * random()
        if (seen) {
          since = 0
          count++
          bolt.set(
            (Math.atan2(way.x, -way.z) / (2 * Math.PI) + 0.07 * Math.sin(count * 2.4) + 1) % 1,
            count % 7,
          )
        }
      }
      painter.shared.flash.value =
        since < 1.2
          ? 0.85 * Math.exp(-13 * since) + (since > 0.17 ? 0.6 * Math.exp(-5 * (since - 0.17)) : 0)
          : 0
    },
    show(seen: number) {
      for (const { m, world } of made) m.visible = ((seen >> world) & 1) === 1
    },
  }
}
