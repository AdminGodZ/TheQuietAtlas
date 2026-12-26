import * as T from 'three'
import { picture } from '../../world/detail'
import { skyTime } from '../../world/materials'
import layout from './layout.json'
import { times } from './heart'
import { nested, nesting } from './nest'
import { heaven, skyLight } from './air'

// Thick pressed glass. What stands behind it is read back from the picture
// that is being drawn, and bent by the flutes, the walls and the heavy foot.
const shared = {
  behind: { value: null as T.Texture | null },
  seen: { value: 0 },
  size: { value: new T.Vector2(1, 1) },
}
function grab() {
  let copy: T.WebGLRenderTarget | undefined
  return {
    take(renderer: T.WebGLRenderer) {
      const from = renderer.getRenderTarget()
      const gl = renderer.getContext() as WebGL2RenderingContext
      if (!from) return false
      const { width, height } = from
      if (!copy || copy.width !== width || copy.height !== height) {
        copy?.dispose()
        copy = new T.WebGLRenderTarget(width, height, {
          type: from.texture.type,
          format: from.texture.format as T.PixelFormat,
          depthBuffer: false,
        })
        renderer.initRenderTarget(copy)
        // Making the copy lets go of the picture that is being drawn.
        renderer.setRenderTarget(from)
      }
      const internal = (
        renderer.properties as unknown as { get: (o: object) => { __webglFramebuffer?: WebGLFramebuffer } }
      ).get(copy).__webglFramebuffer
      if (!internal) return false
      const bound = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING) as WebGLFramebuffer | null
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, bound)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, internal)
      gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST)
      gl.bindFramebuffer(gl.FRAMEBUFFER, bound)
      shared.behind.value = copy.texture
      shared.size.value.set(width, height)
      return true
    },
    dispose() {
      copy?.dispose()
      shared.behind.value = null
    },
  }
}

// What a ray sees once it has left the glass: sky above, meadow below.
const bending = `
${heaven}
uniform sampler2D behind;uniform float seen;uniform vec2 size;
// How tall the glass stands in the picture. A small glass bends the view as much for its size.
varying float vTall;
vec3 around(vec3 n){return n.y>0.?heaven(n):mix(edge*.8,vec3(.2,.33,.13),smoothstep(0.,.5,-n.y));}
vec3 through(vec2 push){return texture2D(behind,clamp(gl_FragCoord.xy/size-push*vTall*1.2*vec2(size.y/size.x,1.),.002,.998)).rgb;}
`
const look = `
   vec3 look=normalize(vViewPosition);
   vec3 n=normalize(normal);
   float facing=clamp(dot(look,n),0.,1.),grazing=1.-facing;
   vec3 wn=transformDirectionByInverseViewMatrix(n,viewMatrix);
   vec3 wl=transformDirectionByInverseViewMatrix(look,viewMatrix);
   vec3 mirrored=around(reflect(-wl,wn));
   bool bubble=vColor.r>.3&&vColor.r<.7;
   float outer=step(.75,vColor.r),foot=bubble?0.:vColor.b;
   // The bright sky draws tall lines on a round glass, and each flute repeats them.
   float lines=exp(-pow((n.x+.56)/.05,2.))+.5*exp(-pow((n.x+.4)/.016,2.))+.55*exp(-pow((n.x-.7)/.03,2.));
   lines*=(1.-foot)*smoothstep(0.,.12,vColor.g)*(.55+.45*smoothstep(.2,.6,vColor.g));
   vec3 shine=max(vec3(0.),outgoingLight);
`
const thin = `${look}
   // Thin walls push the picture aside where they turn away. Seen edge on, one
   // looks through a lot of glass, and it is green.
   vec3 clear=mix(around(-wl),through(n.xy*(.012+.1*grazing*grazing)),seen);
   float thick=smoothstep(.42,.95,grazing);
   vec3 body=clear*mix(vec3(.94,.985,.97),vec3(.3,.56,.5),thick)+vec3(0.,.02,.018)*thick;
   // In the solid foot the world stands on its head, and light gathers in threads.
   vec3 bent=refract(-wl,wn,.66);
   float swirl=sin(vSpot.x*3.1+2.*sin(vSpot.z*2.3))*.5;
   vec3 deep=mix(around(-wl),through(n.xy*vec2(.12,.2)-vec2(0.,.03*swirl)),seen);
   // From above one looks straight through it, and hardly any sky gets in the way.
   float upturned=mix(.3,.05,smoothstep(.4,.95,wl.y));
   vec3 inside=mix(deep,around(vec3(bent.x,-bent.y,bent.z)),upturned)*mix(vec3(.84,.97,.93),vec3(.34,.62,.56),thick);
   inside+=pow(max(0.,sin(bent.x*13.+bent.z*9.+5.*bent.y+2.*swirl)),14.)*vec3(.34,.42,.38);
   body=mix(body,inside,foot);
   vec3 c=body+mirrored*(.03+.75*pow(grazing,4.))+lines*outer*vec3(.62,.64,.62)+shine*.55;
   if(bubble)c=mix(clear*1.08,mirrored*1.4+.1,pow(grazing,2.))+shine*.5;
   outgoingLight=c;
   diffuseColor.a=mix(clamp(.14+.8*thick+.5*foot+.5*lines,0.,1.),1.,seen);`
const farther = `${look}
   // The far wall only shows its edge and a glint of its own.
   float thick=smoothstep(.5,1.,grazing);
   outgoingLight=mix(vec3(.3,.52,.47)*around(-wl),mirrored,.35)+shine*.5+lines*.4;
   diffuseColor.a=clamp(.03+.42*thick+.16*foot+.22*lines,0.,1.);`
function glass(front: boolean) {
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.05,
    metalness: 0,
    transparent: true,
    depthWrite: front,
    side: front ? T.FrontSide : T.BackSide,
    envMapIntensity: 1,
    premultipliedAlpha: true,
  })
  m.name = 'Tumbler'
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, skyLight())
    nesting(shader)
    shader.vertexShader =
      'varying float vTall;\n' +
      shader.vertexShader.replace(
        'vInner=nest.x-nest.y;',
        `vInner=nest.x-nest.y;vTall=${(layout.things.glass.height / 2).toFixed(3)}*pow(${times.toFixed(1)},-nest.x)*projectionMatrix[1][1]/max(.01,-mvPosition.z);`,
      )
    shader.fragmentShader =
      bending +
      shader.fragmentShader
        .replace('#include <color_fragment>', 'diffuseColor.rgb=vec3(.0);')
        .replace(
          '#include <opaque_fragment>',
          `${front ? thin : farther}\n gl_FragColor=vec4(outgoingLight*diffuseColor.a,diffuseColor.a);`,
        )
        .replace('#include <premultiplied_alpha_fragment>', '')
  }
  m.customProgramCacheKey = () => 'nest-glass' + front
  return m
}

// Clear glass lets the light through. Only where it stands edge on to the sun
// does it throw a shadow, so the glass draws its outline on the grass.
const outline = new T.MeshDepthMaterial({ side: T.DoubleSide })

export function tumbler(
  root: T.Object3D,
  shadow: (shader: Parameters<T.Material['onBeforeCompile']>[0]) => void,
) {
  const source: T.Mesh[] = []
  root.traverse((o) => {
    if (o instanceof T.Mesh) source.push(o)
  })
  const picker = grab()
  const layers = source.flatMap((mesh) => {
    const far = new T.Mesh(mesh.geometry, glass(false))
    mesh.parent!.add(far)
    far.position.copy(mesh.position)
    far.quaternion.copy(mesh.quaternion)
    far.scale.copy(mesh.scale)
    far.raycast = () => {}
    mesh.material = glass(true)
    far.renderOrder = 4
    mesh.renderOrder = 5
    const a = nested(far, [0], false),
      b = nested(mesh, [0])
    const count = mesh.onBeforeRender
    mesh.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
      count.call(mesh, renderer, scene, camera, geometry, material, group)
      shared.seen.value = camera === picture.eye && picker.take(renderer) ? 1 : 0
    }
    return [a, b]
  })
  outline.onBeforeCompile = (shader) => {
    shadow(shader)
    shader.vertexShader =
      'varying float vEdge;\n' +
      shader.vertexShader.replace(
        'vInner=nest.x-nest.y;',
        'vInner=nest.x-nest.y;vEdge=abs(normalize((viewMatrix*vec4(mat3(modelMatrix)*normal,0.)).xyz).z);',
      )
    shader.fragmentShader =
      'varying float vEdge;\n' +
      shader.fragmentShader.replace(
        '#include <logdepthbuf_fragment>',
        'if(vEdge>.34)discard;\n#include <logdepthbuf_fragment>',
      )
  }
  outline.customProgramCacheKey = () => 'nest-glass-shadow'
  for (const mesh of source) (mesh.userData.shade as T.Mesh).customDepthMaterial = outline
  return {
    list: layers,
    dispose() {
      picker.dispose()
    },
  }
}

/** A quiet candle flame. Its colours are its own light, so it needs no lamp. */
export function flame(parent: T.Object3D) {
  const shape: T.Vector2[] = []
  for (let i = 0; i <= 14; i++) {
    const f = i / 14
    shape.push(new T.Vector2(0.021 * Math.sin(Math.PI * f ** 0.62) * (1 - 0.25 * f) + 0.0004, 0.115 * f))
  }
  const m = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })
  m.name = 'Flame'
  // How far it is blown to the side, and how tall it burns.
  const lean = { value: 0 },
    tall = { value: 1 }
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { clock: skyTime, lean, tall })
    nesting(shader)
    shader.vertexShader =
      'uniform float clock,lean,tall;varying float vRise;varying float vRim;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
     vRise=position.y/.115;
     float waver=vRise*vRise;
     transformed.x+=waver*(.011*(sin(clock*2.3)+.5*sin(clock*5.1))+lean*(.075+.03*sin(clock*31.)));
     transformed.z+=waver*(.009*sin(clock*1.7+1.)+lean*.02*sin(clock*23.));
     transformed.xz*=mix(.5,1.,tall);
     transformed.y*=tall*(1.-.45*lean)*(1.+.05*sin(clock*3.7)+.03*sin(clock*9.1));
     vRim=abs(normalize(normalMatrix*normal).z);`,
      )
    shader.fragmentShader =
      'varying float vRise;varying float vRim;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     vec3 c=mix(vec3(.2,.42,1.9),vec3(3.4,1.35,.22),smoothstep(.04,.3,vRise));
     c=mix(c,vec3(4.6,3.2,1.25),smoothstep(.45,.95,vRim)*smoothstep(.12,.4,vRise)*(1.-smoothstep(.62,.95,vRise)));
     float a=smoothstep(.05,.5,vRim)*(1.-.5*smoothstep(.75,1.,vRise));
     gl_FragColor=vec4(c,a);`,
      )
  }
  m.customProgramCacheKey = () => 'nest-flame'
  const mesh = new T.Mesh(new T.LatheGeometry(shape, 18), m)
  mesh.renderOrder = 3
  parent.add(mesh)
  return {
    ...nested(mesh, [0], false),
    /** A flame from nothing at 0 to its full height at 1, blown aside by "wind". */
    burn(height: number, wind = 0) {
      tall.value = height
      lean.value = wind
      mesh.visible = height > 0.02
    },
  }
}
