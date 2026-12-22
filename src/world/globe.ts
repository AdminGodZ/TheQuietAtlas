import * as T from 'three'
import { action, brass, cos, Craft, mat, PI, radiance, sin, tau, type Point } from './craft'
import { noiseMap } from './materials'

// Sample in the sphere's own space. The coast and the sky reflected in the
// enamel move independently, and there is no join at the date line.
function enamel() {
  return new T.ShaderMaterial({
    uniforms: { grain: { value: noiseMap } },
    vertexShader: `
      varying vec3 site, surface, eye;
      void main() {
        site = normal;
        surface = mat3(modelMatrix) * normal;
        vec4 world = modelMatrix * vec4(position, 1.);
        eye = cameraPosition - world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      varying vec3 site, surface, eye;
      uniform sampler2D grain;
      void main() {
        vec3 p = normalize(site);
        vec3 n = normalize(surface);
        vec3 v = normalize(eye);
        vec2 map = p.xy + p.z * vec2(.51, -.38);
        vec4 a = texture2D(grain, map * .46);
        vec4 b = texture2D(grain, p.zy * .62 + a.ga * .09);
        vec4 c = texture2D(grain, p.xz * 1.39);
        float height = .61*a.r + .38*b.r + .15*c.r + .061*a.g + .046*b.g;
        float edge = max(.003, fwidth(height)*.54);
        float land = smoothstep(.653-edge, .653+edge, height);
        float coast = 1.-smoothstep(.004, .012+edge, abs(height-.653));
        float shallow = smoothstep(.37,.68,height);
        vec3 sea = mix(vec3(.006,.032,.119), vec3(.014,.38,.43), shallow*shallow);
        vec3 islands = mix(vec3(.97,.573,.175), vec3(.53,.21,.051), smoothstep(.68,.88,height));
        vec3 ink = mix(sea, islands*(.57+.79*c.g), land);
        ink += coast*vec3(.96,.59,.20);
        vec2 grid = vec2(atan(p.x, p.z), asin(p.y))*vec2(12.,8.);
        vec2 line = 1.-smoothstep(vec2(.016), vec2(.042)+fwidth(grid), abs(sin(grid)));
        ink += max(line.x,line.y)*vec3(.31,.187,.064)*(.34+.66*abs(p.y));
        vec3 sun = normalize(vec3(-.89, .93, .13));
        float light = .57+.49*max(0.,dot(n,sun));
        float rim = pow(1.-clamp(dot(v,n),0.,1.), 2.3);
        float shine = pow(max(0.,dot(reflect(-v,n),sun)), 29.);
        vec3 color = ink * light + vec3(.054,.67,.96)*rim + vec3(.53,.97,1.)*shine;
        gl_FragColor = vec4(color,1.);
      }`,
  })
}

export function celestialGlobe(parent: T.Group) {
  const stand = new Craft(parent, 'Meridian', [0, 7.6, 0])
  const gold = 0xf1bc63
  const y = (h: number): Point => [0, h, 0]
  const flat: Point = [PI / 2, 0, 0]
  stand.root.rotation.y = -0.46
  stand.rod(y(-2.44), y(-2.04), 0.72, brass, mat.gold, 0.28, 32)
  for (const h of [-2.28, -2.16, -2.06]) stand.ring(y(h), 0.41, 0.055, gold, mat.gold, flat)
  for (const r of [1.94, 2.055]) stand.ring(y(0), r, 0.032, gold)
  for (let i = 0; i < 120; i++) {
    const t = (i * tau) / 120
    const at = (r: number): Point => [cos(t) * r, sin(t) * r, 0]
    stand.rod(at(i % 5 ? 1.986 : 1.87), at(2.049), i % 5 ? 0.012 : 0.023, gold)
    if (i % 15 === 0) stand.ball(at(2), [0.085, 0.085, 0.096], gold, mat.gold)
  }
  stand.build()
  const axle = new Craft(stand.root, 'Polar axis')
  axle.root.rotation.z = -0.34
  axle.rod(y(-2.03), y(2.21), 0.061, brass)
  for (const sign of [-1, 1]) {
    axle.rod(y(sign * 1.51), y(sign * 1.72), 0.285, brass, mat.gold, 0.109, 24)
    axle.ring(y(sign * 1.63), 0.198, 0.036, gold, mat.gold, flat)
    axle.ball(y(sign * 1.98), [0.14, 0.165, 0.14], gold, mat.gold)
  }
  const north = y(2.34)
  for (let i = 0; i < 8; i++) {
    const t = (i * PI) / 4
    const r = i % 2 ? 0.18 : 0.354
    axle.rod(north, [cos(t) * r, 2.34 + sin(t) * r, 0], 0.076, 0xffe18c, mat.glow, 0.002, 6)
  }
  radiance(axle.root, north, 1.58, 0xffb74b, 1.15)
  axle.build()
  const globe = new T.Mesh(new T.SphereGeometry(1.585, 80, 48), enamel())
  axle.root.add(globe)
  const orbit = new Craft(axle.root, 'Ecliptic')
  orbit.root.rotation.x = 0.09
  for (const [r, thickness] of [
    [2.36, 0.053],
    [2.48, 0.017],
  ] as const)
    orbit.ring(y(0), r, thickness, gold, mat.gold, flat)
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48
    orbit.rod([2.34 * sin(a), 0, 2.34 * cos(a)], [2.49 * sin(a), 0, 2.49 * cos(a)], 0.018, gold)
  }
  const moon: Point = [-2.42, 0, 0]
  orbit.ball(moon, [0.241, 0.241, 0.241], 0xffedb0, mat.glow)
  radiance(orbit.root, moon, 2.42, 0xffaa39, 1.24)
  orbit.ball([2.42, 0, 0], [0.164, 0.164, 0.164], 0xe17943, mat.gold)
  orbit.build()
  action(stand.root, 'atlas', 'Spin the globe')
  return (rotation: number) => {
    globe.rotation.y = rotation
    orbit.root.rotation.y = rotation * 0.68 + 0.13
  }
}
