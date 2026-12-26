import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { action } from '../../world/craft'
import { shared, sunward } from './noon'

// What lives in the sea cave. The rock itself is in cliff.py, the bats, the
// flowers of the sea and the old painting are in grotto.py.
export function grotto(v: Visit) {
  const group = new T.Group()
  v.world.root.add(group)
  for (const name of ['Painting', 'Bats', 'Anemones', 'Flotsam'])
    action(v.parts.piece(name, group), 'cave', 'Sea cave').traverse((n) => {
      n.castShadow = false
    })

  // The sun looks in through the shaft. The damp air makes its way visible.
  const foot = new T.Vector3(-6.25, 0.42, -2.05),
    long = 4.4
  const shape = new T.CylinderGeometry(0.4, 0.5, long, 40, 1, true)
  shape.translate(0, long / 2, 0)
  const beam = new T.Mesh(
    shape,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { clock: shared.clock, noises: shared.noises },
      vertexShader: `varying vec2 at;varying vec3 face,eye,site;
      void main(){
        at=uv;
        vec4 p=modelViewMatrix*vec4(position,1.);
        face=normalMatrix*normal;eye=-p.xyz;site=position;
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: `varying vec2 at;varying vec3 face,eye,site;uniform float clock;uniform sampler2D noises;
      void main(){
        // Thick in the middle, nothing at the rim: a shaft of air, not a pipe.
        float thick=pow(abs(dot(normalize(face),normalize(eye))),2.2);
        float smoke=texture2D(noises,vec2(site.x*.35+.01*clock,site.y*.11-.016*clock)).r;
        float rays=texture2D(noises,vec2(at.x*1.6,.31)).g;
        float a=thick*(.35+.9*smoke)*(.55+.7*rays)*smoothstep(0.,.05,at.y)*smoothstep(1.,.62,at.y);
        gl_FragColor=vec4(vec3(1.,.86,.62)*.34*a,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  beam.name = 'Beam'
  beam.position.copy(foot)
  beam.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), sunward)
  beam.raycast = () => {}
  group.add(beam)
  return group
}
