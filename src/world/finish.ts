import * as T from 'three'

// Keep fine contact shading in screen space. Only the sun needs a shadow map.
export function finish(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    samples: 2,
  })
  const uniforms = {
    image: { value: target.texture },
    depth: { value: target.depthTexture },
    size: { value: new T.Vector2() },
    clip: { value: new T.Vector2(camera.near, camera.far) },
    focus: { value: 20 },
  }
  const screen = new T.Scene()
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  screen.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms,
        depthTest: false,
        depthWrite: false,
        vertexShader: `varying vec2 coord;
   void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader: `
   uniform sampler2D image,depth;
   uniform vec2 clip,size;
   uniform float focus;
   varying vec2 coord;
   float distanceAt(vec2 uv){
     float d=texture2D(depth,uv).x;
     return clip.x*clip.y/(clip.y-d*(clip.y-clip.x));
   }
   void main(){
     vec3 original=texture2D(image,coord).rgb;
     float z=distanceAt(coord);
     float occ=0.;
     float blur=smoothstep(focus+5.,focus+17.,z);
     vec2 stepUV=vec2(1.)/size;
     vec3 bloom=vec3(0.),soft=vec3(0.);
     vec2 dir=vec2(.71,.71);
     for(int i=0;i<12;i++){
       float f=(float(i)+.5)/12.;
       dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
       vec2 delta=dir*stepUV;
       float diff=z-distanceAt(coord+delta*(1.5+f*f*12.)*min(2.,18./z));
       occ+=smoothstep(.02,.092,diff)*(1.-smoothstep(.13,.8,diff));
       vec3 c=texture2D(image,coord+delta*(1.+26.*f*f)).rgb;
       bloom+=c*smoothstep(.56,.98,c.r);
       soft+=texture2D(image,coord+delta*(.67+f*4.5)).rgb;
     }
     vec3 color=mix(original,soft/12.,.93*blur);
     color*=1.-.065*occ;
     color+=bloom*.025;
     vec2 off=coord-.5;
     float track=coord.x-.50*(1.-coord.y)*size.y/size.x*2.;
     float beams=.036+.28*pow(abs(sin(track*21.+sin(track*47.))),5.)+.18*pow(abs(sin(track*57.+sin(track*84.))),6.);
     float shaft=exp(-pow(abs(track+.057)*7.,2.))*pow(coord.y,2.);
     color+=vec3(.146,.14,.082)*shaft*(.41+beams);
     color*=1.-1.19*dot(off,off);
     color=pow(max(vec3(0.),color),vec3(1.085,1.08,1.055));
     gl_FragColor=vec4(color,1.);
     #include <colorspace_fragment>
   }
   `,
      }),
    ),
  )
  return {
    begin(range: number) {
      renderer.getDrawingBufferSize(uniforms.size.value)
      const { x, y } = uniforms.size.value
      target.setSize(x, y)
      uniforms.focus.value = range
      renderer.setRenderTarget(target)
    },
    end() {
      renderer.setRenderTarget(null)
      renderer.render(screen, flat)
    },
  }
}
