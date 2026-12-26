import * as T from 'three'
import { picture } from '../../world/detail'
import { action } from '../../world/craft'
import type { Visit } from '../../world/isles/stage'
import { header, heaven, shared, tide } from './noon'

// The far edge of the world: sky, and the sea that runs out to meet it.
// The dome goes with the player, so that its far side is never out of sight.
export function horizon({ root }: Visit['world']) {
  const dome = new T.Mesh(
    new T.SphereGeometry(108, 64, 40),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: shared,
      vertexShader: `varying vec3 way;
      void main(){way=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 way;
      ${header}${heaven}
      void main(){
        gl_FragColor=vec4(heaven(normalize(way)),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  dome.name = 'Noon sky'
  dome.renderOrder = -10
  dome.raycast = () => {}
  root.add(dome)
  return dome
}

// The painted sheet knows how far each point is from the shore, how deep it is
// and how much sky it sees. What lies below colours itself, see noon.ts.
export function sea(v: Visit, hidden: T.Object3D[]) {
  const root = action(v.parts.piece('Sea'), 'lake', 'The sea')
  let sheet!: T.Mesh
  root.traverse((n) => {
    if (n instanceof T.Mesh) sheet = n
  })
  // Beyond the reef there is no ground to be seen, only blue.
  const abyss = new T.Mesh(
    new T.CircleGeometry(120, 48).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: shared,
      vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `${header}
      void main(){
        gl_FragColor=vec4(water(8.,1.),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  abyss.position.y = -9.05
  abyss.raycast = () => {}
  v.world.root.add(abyss)
  const glass = new T.WebGLRenderTarget(16, 16, { type: T.HalfFloatType })
  const mirror = new T.PerspectiveCamera()
  const project = new T.Matrix4()
  const uniforms = {
    ...shared,
    glass: { value: glass.texture },
    project: { value: project },
    mirrored: { value: 0 },
  }
  sheet.material = new T.ShaderMaterial({
    name: 'Sea',
    transparent: true,
    premultipliedAlpha: true,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    uniforms,
    vertexShader: `
    attribute vec4 color;
    uniform mat4 project;
    varying vec3 site;varying vec4 chart,seen;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      site=p.xyz;chart=color;seen=project*p;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `
    varying vec3 site;varying vec4 chart,seen;
    uniform sampler2D glass;uniform float mirrored;
    ${header}${heaven}
    vec2 slope(vec2 p){return texture2D(waves,p).xy*2.-1.;}
    void main(){
      vec3 e=cameraPosition-site;
      float away=length(e);e/=away;
      vec2 p=site.xz;
      float shore=chart.r*3.,depth=chart.g*9.,open=chart.b;
      float calm=mix(.3,1.,smoothstep(0.,1.5,shore))*mix(.45,1.,open);
      vec2 s=slope(p*.093+vec2(.0061,.0097)*clock)+.8*slope(p.yx*.21+vec2(-.013,.0083)*clock)
            +.65*slope(p*.53+vec2(.023,-.017)*clock);
      s*=.17*calm;
      // Far away many waves share one pixel. Their average is flat but bright.
      float flat_=1./(1.+pow(away*.013,2.));
      vec3 n=normalize(vec3(-s.x*flat_,1.,s.y*flat_));
      float c=clamp(dot(n,e),0.,1.);
      float gleam=(.02+.98*pow(1.-c,5.))*.86;
      vec3 r=reflect(-e,n);r.y=abs(r.y);
      vec3 seenAbove=heaven(normalize(r+vec3(0.,.05,0.)));
      vec2 uv=seen.xy/seen.w*.5+.5+vec2(n.x,n.z)*vec2(.16,.3);
      vec4 m=texture2D(glass,clamp(uv,.002,.998));
      seenAbove=mix(seenAbove*mix(.35,1.,open),m.rgb,clamp(m.a,0.,1.)*mirrored);
      float cave=grotto(site);

      // Lace where the water meets the land, and a second, thinner line behind it.
      vec3 cloudy=texture2D(noises,p*.19).rgb;
      float lap=.5+.5*sin(clock*.62+7.*cloudy.r+.16*p.x);
      float net=texture2D(ripples,p*.36+vec2(.004,.002)*clock+.02*s).b;
      float fine=texture2D(ripples,p*.93-vec2(.003,.005)*clock).b;
      float lace=sqrt(max(net,0.))*.75+.45*sqrt(max(fine,0.));
      float edge=.1+.16*lap+.12*(cloudy.g-.5);
      float foam=(1.-smoothstep(edge*.5,edge,shore))*smoothstep(.12,.6,lace+.5*(1.-shore/max(edge,.02)));
      float ring=.46+.3*lap+.3*(cloudy.g-.5);
      foam=max(foam,.75*exp(-pow((shore-ring)/.09,2.))*smoothstep(.42,.86,lace));
      foam*=.35+.65*open;

      // A flat look goes a long way through the water and never reaches the ground.
      float solid=max(smoothstep(4.,6.5,depth),smoothstep(5.,13.,depth/max(e.y,.03)))*(1.-.92*cave);
      vec3 deep=water(depth,1.);
      // Broad bands of wind and cloud keep the open sea from being one colour.
      float band=texture2D(noises,p*vec2(.006,.021)+.2).r;
      deep*=.72+.62*band;
      deep=mix(deep,heaven(vec3(0.,.02,0.)),.55*smoothstep(48.,125.,length(p)));
      float under=(1.-gleam)*(1.-foam);
      vec3 col=seenAbove*gleam*(1.-foam)+vec3(1.32,1.38,1.36)*foam+deep*solid*under;
      // Crests are thin enough for the sun to shine through.
      col+=vec3(.02,.30,.27)*max(0.,s.x*2.2+.12)*under*open*(1.-.6*solid);
      col+=vec3(.0,.21,.42)*cave*(.2+2.6*max(0.,s.x))*under;
      // Points of sunlight, more of them towards the open sea.
      vec2 cell=p*mix(7.,2.4,smoothstep(20.,90.,away));
      float spark=texture2D(noises,cell*.0317+vec2(.013,-.009)*clock).b*texture2D(noises,cell*.041-vec2(.011,.017)*clock).b;
      col+=vec3(1.5,1.45,1.3)*smoothstep(.44,.62,spark)*smoothstep(16.,46.,away)*smoothstep(.5,3.,shore)*open;
      gl_FragColor=vec4(col,1.-under*(1.-solid));
      #include <colorspace_fragment>
    }`,
  })
  sheet.castShadow = sheet.receiveShadow = false
  sheet.renderOrder = 2

  const plane = new T.Plane(),
    clip = new T.Vector4(),
    corner = new T.Vector4(),
    ahead = new T.Vector3(),
    seenFrom = new T.Matrix4(),
    size = new T.Vector2()
  let drawn = -1,
    shaded = false
  // Shadows and mirror are the two dear parts of a picture. Not both in one.
  v.world.root.getObjectByName('Beach')?.traverse((n) => (n.onBeforeShadow = () => (shaded = true)))
  // Draw the island upside down, but only for the player's own view.
  sheet.onBeforeRender = (renderer, scene, camera) => {
    if (camera !== picture.eye || !(camera instanceof T.PerspectiveCamera)) return
    if (v.world.software) return
    const now = shared.clock.value
    const same = seenFrom.equals(camera.matrixWorld)
    const wait = shaded ? 0.16 : 0.09
    shaded = false
    if (same && drawn >= 0 && Math.abs(now - drawn) < wait) return
    drawn = now
    seenFrom.copy(camera.matrixWorld)
    const target = renderer.getRenderTarget()
    renderer.getDrawingBufferSize(size)
    const w = Math.min(1024, Math.ceil((target?.width ?? size.x) * 0.5)),
      h = Math.ceil((w * (target?.height ?? size.y)) / (target?.width ?? size.x))
    if (glass.width !== w || glass.height !== h) glass.setSize(w, h)
    mirror.copy(camera, false)
    camera.getWorldDirection(ahead)
    mirror.position.set(camera.position.x, 2 * tide.value - camera.position.y, camera.position.z)
    mirror.up.set(0, 1, 0)
    mirror.lookAt(ahead.set(ahead.x, -ahead.y, ahead.z).add(mirror.position))
    mirror.updateMatrixWorld()
    // Nothing below the waterline may show in the mirror.
    plane.setComponents(0, 1, 0, 0.03 - tide.value).applyMatrix4(mirror.matrixWorldInverse)
    clip.set(...plane.normal.toArray(), plane.constant)
    const lens = mirror.projectionMatrix.elements
    corner.set(Math.sign(clip.x), Math.sign(clip.y), 1, 1).applyMatrix4(mirror.projectionMatrixInverse)
    clip.multiplyScalar(2 / clip.dot(corner))
    lens[2] = clip.x
    lens[6] = clip.y
    lens[10] = clip.z + 1
    lens[14] = clip.w
    project.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
    const shown = hidden.map((o) => o.visible)
    for (const o of hidden) o.visible = false
    sheet.visible = false
    const updates = renderer.shadowMap.needsUpdate
    renderer.shadowMap.needsUpdate = false
    const alpha = renderer.getClearAlpha()
    renderer.setClearAlpha(0)
    renderer.setRenderTarget(glass)
    renderer.clear()
    renderer.render(scene, mirror)
    renderer.setClearAlpha(alpha)
    renderer.shadowMap.needsUpdate = updates
    renderer.setRenderTarget(target)
    sheet.visible = true
    hidden.forEach((o, i) => (o.visible = shown[i]!))
    uniforms.mirrored.value = 1
  }
  return {
    draw(time: number) {
      tide.value = v.world.still ? 0 : 0.022 * Math.sin(time * 0.62)
      root.position.y = tide.value
    },
    dispose() {
      glass.dispose()
    },
  }
}
