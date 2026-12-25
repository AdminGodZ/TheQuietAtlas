import * as T from 'three'
import map from './layout.json' with { type: 'json' }

// The fire in the gilded hoop. A single disc holds the thin veil inside the
// ring and the flames that lick outward from it.
export function blaze(root: T.Object3D) {
  const reach = map.gateWidth + 1.07
  const uniforms = {
    clock: { value: 0 },
    lit: { value: 0 },
    flare: { value: 0 },
    ring: { value: map.gateWidth / reach },
  }
  const disc = new T.Mesh(
    new T.CircleGeometry(reach, 56),
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `varying vec2 here;
      void main(){here=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 here;
      uniform float clock,lit,flare,ring;
      float hash(vec2 p){return fract(sin(dot(p,vec2(41.7,289.3)))*43758.5453);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        i.x=mod(i.x,26.);
        float next=mod(i.x+1.,26.);
        return mix(mix(hash(i),hash(vec2(next,i.y)),f.x),
          mix(hash(i+vec2(0.,1.)),hash(vec2(next,i.y+1.)),f.x),f.y);
      }
      void main(){
        float r=length(here);
        float a=atan(here.y,here.x)/6.2831853+.5;
        float d=(r-ring)/(1.-ring);
        // Draw the flames upward on both sides of the ring.
        float up=.44+.56*here.y/max(r,.001);
        up=max(up,.09);
        float n=.63*noise(vec2(a*26.,d*2.3-clock*2.1))+.37*noise(vec2(a*52.,d*4.7-clock*3.4));
        float height=.17+up*(.31+1.27*n*n)+.21*flare;
        float tongue=smoothstep(-.11,.03,d)*(1.-smoothstep(height*.31,height,d));
        float core=exp(-pow(abs(r-ring)*19.,2.));
        float veil=(1.-smoothstep(ring-.02,ring,r))*(.13+.31*flare)*(.5+.5*noise(vec2(a*26.,r*7.-clock)))
          *smoothstep(0.,ring,r);
        vec3 hot=mix(vec3(2.1,.31,.03),vec3(2.7,1.46,.36),clamp(1.21-d/height*1.4,0.,1.));
        vec3 col=hot*tongue*(.71+.87*n)+vec3(2.2,1.31,.47)*core*.67+vec3(1.4,.56,.14)*veil;
        gl_FragColor=vec4(col,clamp(max(max(tongue*(.53+n),core),veil*2.),0.,1.)*lit);
        #include <colorspace_fragment>
      }`,
    }),
  )
  disc.position.fromArray(map.gate)
  disc.rotation.set(map.gateLean, map.gateTurn, 0, 'YXZ')
  disc.renderOrder = 2
  disc.raycast = () => {}
  root.add(disc)
  return (t: number, lit: number, flare: number) => {
    disc.visible = lit > 0.001
    uniforms.clock.value = t
    uniforms.lit.value = lit * (0.91 + 0.09 * Math.sin(t * 7.1)) + flare * 0.4
    uniforms.flare.value = flare
  }
}
