// The colour of the void in a direction. Sea and sky are the same mother-of-pearl,
// so the water, the mirages and the far haze all ask this one function. It needs
// "grain" and "time".
export const pearl = `
vec3 pearl(vec3 d){
  float y=abs(d.y);
  vec2 p=d.xz/(y+.42);
  float m=texture2D(grain,p*.052+vec2(.0007*time,.21)).r;
  float n=texture2D(grain,p*vec2(.12,.21)+.23*m-vec2(.0011*time,0.)).r;
  vec3 c=mix(vec3(1.02,.90,.835),vec3(.60,.70,.735),smoothstep(.0,.70,y));
  // Growth layers of a shell: the hue wanders from rose over cream to green.
  float layer=m*2.6+n*1.1+y*1.5;
  vec3 sheen=.5+.5*cos(6.2832*(vec3(0.,.36,.70)+layer));
  c*=mix(vec3(1.),vec3(.80)+.40*sheen,.55+.45*smoothstep(.40,.66,n));
  c*=.93+.13*smoothstep(.3,.7,n);
  // A ring of light stands around a sun nobody can see.
  vec3 s=vec3(.318,.2955,-.901);
  float a=acos(clamp(dot(vec3(d.x,y,d.z),s),-1.,1.));
  c+=vec3(.30,.24,.16)*exp(-a*a*7.)+vec3(.34,.30,.24)*exp(-a*a*70.);
  vec3 ring=(a-vec3(.418,.408,.399))/.017;
  c+=vec3(.15,.145,.15)*exp(-ring*ring)+.05*smoothstep(.40,.44,a)*exp(-(a-.42)*7.);
  // Where they would meet, a breath of light.
  c+=vec3(.07,.05,.035)*exp(-y*22.);
  return c;
}
`
