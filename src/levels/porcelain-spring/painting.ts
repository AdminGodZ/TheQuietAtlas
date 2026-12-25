import * as T from 'three'
import { eyes, middle, reach } from './gaze'
import { paintings } from './rules'

// Metres across the middle of the island, and pixels of the canvas.
export const sheet = { wide: 24, high: 16 }
const page = [1536, 1024] as const
const small = [1024, 683] as const
const files = import.meta.glob<string>('../../assets/porcelain-spring/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
})
// What each picture is made of, from the back to the front. The last layer is
// the creature itself. It leaves the others behind when it comes alive.
const layers = [['crane'], ['waves', 'carp'], ['clouds', 'dragon']]

async function drawing(name: string) {
  const image = new Image()
  image.src = files[`../../assets/porcelain-spring/${name}.svg`]!
  await image.decode()
  return image
}
function album([wide, high]: readonly [number, number], pictures: HTMLImageElement[][]) {
  const canvas = document.createElement('canvas')
  canvas.width = wide
  canvas.height = high * pictures.length
  const pen = canvas.getContext('2d')!
  pictures.forEach((images, i) => images.forEach((image) => pen.drawImage(image, 0, high * i, wide, high)))
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export type Easel = ReturnType<typeof easel>
export async function loadEasel() {
  const pictures = await Promise.all(layers.map((names) => Promise.all(names.map(drawing))))
  return easel(
    album(page, pictures),
    album(
      small,
      pictures.map((images) => images.slice(-1)),
    ),
  )
}

const varyings = 'varying vec3 paintAt,paintFace;\n'
const brushwork = `
uniform sampler2D picture,sight;
uniform vec3 ink,eyes[3];
uniform mat4 spots[3],carry[3];
uniform float shine;
// Paint lies only on what the painter saw first along each line of sight.
vec4 brushwork(int i,vec2 across,vec2 down,vec3 p,vec3 n,vec2 at){
  if(at.x<.002||at.y<.002||at.x>.998||at.y>.998)return vec4(0.);
  vec3 ray=p-eyes[i];
  float far=length(ray);
  float facing=-dot(n,ray)/far;
  if(facing<.05)return vec4(0.);
  vec2 cell=vec2(at.x,(float(2-i)+at.y)/3.);
  vec2 seen=texture2D(sight,cell).rg;
  if(abs(far-(seen.r*255.+seen.g)*.25)>.17)return vec4(0.);
  vec4 c=textureGrad(picture,cell,across,down);
  c.a*=smoothstep(.05,.17,facing)*ink[i];
  return c;
}
`

function easel(picture: T.Texture, creatures: T.Texture) {
  const sight = new T.WebGLRenderTarget(1152, 768 * 3, {
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
    generateMipmaps: false,
  })
  const painters = eyes.map((eye) => {
    const lens = new T.PerspectiveCamera(
      T.MathUtils.radToDeg(2 * Math.atan(sheet.high / 2 / reach)),
      sheet.wide / sheet.high,
      12,
      62,
    )
    lens.position.copy(eye)
    lens.lookAt(middle)
    lens.updateMatrixWorld()
    return lens
  })
  const uniforms = {
    picture: { value: picture },
    sight: { value: sight.texture },
    ink: { value: new T.Vector3(1, 0, 0) },
    eyes: { value: eyes },
    spots: {
      value: painters.map((p) => new T.Matrix4().multiplyMatrices(p.projectionMatrix, p.matrixWorldInverse)),
    },
    shine: { value: 0 },
  }
  const fixed = { value: paintings.map(() => new T.Matrix4()) }
  const bare = new WeakMap<T.Material, { compile: T.Material['onBeforeCompile']; key: string }>()

  function coat(material: T.Material, carry: { value: T.Matrix4[] }) {
    const { onBeforeCompile } = material
    const key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => 'painted ' + key
    material.onBeforeCompile = (shader, renderer) => {
      onBeforeCompile.call(material, shader, renderer)
      Object.assign(shader.uniforms, uniforms, { carry })
      shader.vertexShader =
        varyings +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
  paintAt=(modelMatrix*vec4(transformed,1.)).xyz;
  paintFace=mat3(modelMatrix)*objectNormal;`,
        )
      shader.fragmentShader =
        varyings +
        brushwork +
        shader.fragmentShader.replace(
          '#include <lights_physical_fragment>',
          `
  for(int i=0;i<3;i++){
    vec3 p=(carry[i]*vec4(paintAt,1.)).xyz;
    vec4 q=spots[i]*vec4(p,1.);
    vec2 at=q.xy/q.w*.5+.5;
    // Measured outside the branch, where neighbouring pixels still agree.
    vec2 fold=vec2(1.,1./3.),across=dFdx(at)*fold,down=dFdy(at)*fold;
    if(ink[i]<.004)continue;
    vec4 c=brushwork(i,across,down,p,normalize(mat3(carry[i])*paintFace),at);
    diffuseColor.rgb=mix(diffuseColor.rgb,c.rgb,c.a);
    roughnessFactor=mix(roughnessFactor,.34,c.a);
    metalnessFactor*=1.-c.a;
    totalEmissiveRadiance=mix(totalEmissiveRadiance,c.rgb*(.035+shine),c.a);
  }
  #include <lights_physical_fragment>`,
        )
    }
  }

  return {
    creatures,
    uniforms,
    // Lay the pictures over a material of the island.
    paint(material: T.MeshStandardMaterial) {
      if (bare.has(material)) return
      bare.set(material, { compile: material.onBeforeCompile, key: material.customProgramCacheKey() })
      coat(material, fixed)
      // The page readies every texture it finds on a material ahead of time.
      Object.assign(material, { picture })
    },
    // The same surface on something that moves takes its strokes along.
    loose(material: T.Material, carry: { value: T.Matrix4[] }) {
      const own = material.clone()
      const plain = bare.get(material)
      if (!plain) return own
      own.onBeforeCompile = plain.compile
      own.customProgramCacheKey = () => plain.key
      coat(own, carry)
      return own
    },
    // Hand the memory back. All of it is drawn again when the island returns.
    release() {
      for (const it of [picture, creatures, sight]) it.dispose()
    },
    // Measure how far every painter could see. The poses are those of the
    // moment each picture was made. Pieces without one were not there yet.
    survey(renderer: T.WebGLRenderer, scene: (painting: number) => [T.BufferGeometry, T.Matrix4][]) {
      const ruler = new T.ShaderMaterial({
        side: T.DoubleSide,
        vertexShader: `varying vec3 at;
void main(){vec4 p=modelMatrix*vec4(position,1.);at=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
        fragmentShader: `varying vec3 at;
void main(){float d=distance(at,cameraPosition)*4.;gl_FragColor=vec4(floor(d)/255.,fract(d),0.,1.);}`,
      })
      const before = {
        target: renderer.getRenderTarget(),
        color: renderer.getClearColor(new T.Color()),
        alpha: renderer.getClearAlpha(),
        shadows: renderer.shadowMap.enabled,
      }
      renderer.shadowMap.enabled = false
      renderer.setClearColor(0xffffff, 1)
      painters.forEach((lens, i) => {
        const model = new T.Scene()
        for (const [geometry, pose] of scene(i)) {
          const mesh = new T.Mesh(geometry, ruler)
          mesh.matrixAutoUpdate = false
          mesh.matrix.copy(pose)
          mesh.frustumCulled = false
          model.add(mesh)
        }
        sight.viewport.set(0, 768 * (2 - i), 1152, 768)
        sight.scissor.copy(sight.viewport)
        sight.scissorTest = true
        renderer.setRenderTarget(sight)
        renderer.render(model, lens)
      })
      renderer.shadowMap.enabled = before.shadows
      renderer.setClearColor(before.color, before.alpha)
      renderer.setRenderTarget(before.target)
      ruler.dispose()
    },
  }
}
