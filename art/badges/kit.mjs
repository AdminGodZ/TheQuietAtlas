import { writeFileSync } from 'node:fs'
// Shared drawing tools for the level medals. Everything is drawn on a square of
// 1254 units centered on 627, usually as a left half and its mirror image.
const out = new URL('../../src/assets/badges/', import.meta.url)
// Edges on the center line run on past it, and a mask trims each half, so no seam shows.
const past=d=>{d=d.replace(/627 (-?\d+)V(-?\d+)/g,'627 $1H660V$2H627');const a=d.match(/^M627 (-?\d+)/),b=d.match(/627 (-?\d+)Z$/)||d.match(/V(-?\d+)H627Z$/);return a&&b?d.replace(/Z$/,`H660V${a[1]}Z`):d}
export const P=(d,c,x='')=>`<path d="${past(d)}" fill="${c}"${x}/>`
export const L=(d,c,w,x='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${x}/>`
export const O=(d,c,ink,w=14)=>`<path d="${past(d)}" fill="${c}" stroke="${ink}" stroke-width="${w}" stroke-linejoin="round" paint-order="stroke"/>`
export const C=(x,y,r,c,x2='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${x2}/>`
// The same fill for shapes that sit on the centre line outside a mirrored pair.
export const Q=(d,c,ink,w=10)=>`<path d="${d}" fill="${c}"${ink?` stroke="${ink}" stroke-width="${w}" stroke-linejoin="round" paint-order="stroke"`:''}/>`
export const mirror=f=>`<g mask="url(#ID-l)">${[f(0)].flat(9).join('\n')}</g>\n<g transform="matrix(-1 0 0 1 1254 0)" mask="url(#ID-r)">${[f(1)].flat(9).join('\n')}</g>`
const st=s=>s.map(([o,c,a])=>`<stop offset="${o}" stop-color="${c}"${a==null?'':` stop-opacity="${a}"`}/>`).join('')
export const grad=(id,s,[x1,y1,x2,y2]=[0,0,0,1])=>`<linearGradient id="ID-${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${st(s)}</linearGradient>`
export const glow=(id,s)=>`<radialGradient id="ID-${id}">${st(s)}</radialGradient>`
export const u=id=>`url(#ID-${id})`
const f=n=>+n.toFixed(1)
const xy=q=>f(q[0])+' '+f(q[1])
// A smooth curve through every point.
const smooth=s=>s.slice(1).map((q,i)=>{const p=s[i],a=s[i-1]||p,z=s[i+2]||q;return `C${xy([p[0]+(q[0]-a[0])/6,p[1]+(q[1]-a[1])/6])} ${xy([q[0]-(z[0]-p[0])/6,q[1]-(z[1]-p[1])/6])} ${xy(q)}`}).join('')
// A curved blade from p0 to p3, widest near `belly`, returned as its two halves.
export function blade(p,w,belly=0){const a=[],b=[],c=[];for(let i=0;i<=5;i++){const t=i/5,v=1-t,q=[0,1].map(k=>v**3*p[0][k]+3*v*v*t*p[1][k]+3*v*t*t*p[2][k]+t**3*p[3][k]),d=[0,1].map(k=>3*v*v*(p[1][k]-p[0][k])+6*v*t*(p[2][k]-p[1][k])+3*t*t*(p[3][k]-p[2][k])),n=Math.hypot(...d)||1,s=belly?Math.sin(Math.PI*Math.min(1,(t*.93+.07))**belly):1-t**2.2,h=w*s/2;c.push([q[0],q[1]]);a.push([q[0]+d[1]/n*h,q[1]-d[0]/n*h]);b.push([q[0]-d[1]/n*h,q[1]+d[0]/n*h])}
 const back=s=>[...s].reverse(),join=(s,t)=>'M'+xy(s[0])+smooth(s)+'L'+xy(t[0])+smooth(t)+'Z';return {l:join(a,back(c)),r:join(b,back(c)),all:join(a,back(b))}}
export const B=(p,w,c1,c2,ink,belly=0,sw=12)=>{const q=blade(p,w,belly);return (ink?O(q.all,c1,ink,sw):'')+P(q.l,c1)+P(q.r,c2)}
export const star=(x,y,h,w,c,k=.17)=>{const a=Math.min(h,w)*k;return P(`M${x} ${y-h}L${x+a} ${y-a}L${x+w} ${y}L${x+a} ${y+a}L${x} ${y+h}L${x-a} ${y+a}L${x-w} ${y}L${x-a} ${y-a}Z`.replace(/\d+\.\d+/g,m=>(+m).toFixed(1)),c)}
export const save=(n,id,defs,body,z=100)=>writeFileSync(new URL(n+'.svg',out),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(50-z/2)} ${f(50-z/2)} ${z} ${z}">\n<defs><mask id="ID-l" maskUnits="userSpaceOnUse" x="-60" y="-60" width="689" height="1400"><path d="M-60-60H629V1340H-60Z" fill="#fff"/></mask><mask id="ID-r" maskUnits="userSpaceOnUse" x="-60" y="-60" width="687" height="1400"><path d="M-60-60H627V1340H-60Z" fill="#fff"/></mask>${defs}</defs>\n<g transform="scale(.07974)">\n${body.flat(9).join('\n')}\n</g>\n</svg>\n`.replaceAll('ID-',id+'-'))
// Ring and dish shared by every medal.
export const ring=(ink,rim,rimLit,band,bandDark,dish)=>[C(627,640,452,ink),C(627,640,440,rim),C(627,640,418,ink),C(627,640,411,band),`<circle cx="627" cy="640" r="390" fill="none" stroke="${bandDark}" stroke-width="18"/>`,C(627,640,372,rim),C(627,640,360,ink),C(627,640,354,dish)]
export const inDish='<clipPath id="ID-dish"><path d="M-60-60H1314V640H981A354 354 0 0 1 273 640H-60Z"/></clipPath><clipPath id="ID-hole"><circle cx="627" cy="640" r="354"/></clipPath>'
// A tapering tentacle or stem through a list of points.
export function ribbon(pts,w,c1,c2,ink,{end=.12,suckers=0,sc='#ffe3b8',side=1}={}){const n=[];for(let i=0;i<pts.length-1;i++){const a=pts[i-1]||pts[i],b=pts[i],c=pts[i+1],d=pts[i+2]||c;for(const t of [0,.5]){const q=k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t**3);n.push([q(0),q(1)])}}n.push(pts.at(-1))
 const A=[],M=[],Z=[],dots=[];n.forEach((q,i)=>{const p=n[i-1]||q,e=n[i+1]||q,dx=e[0]-p[0],dy=e[1]-p[1],l=Math.hypot(dx,dy)||1,t=i/(n.length-1),h=w*(1-(1-end)*t)/2,o=s=>[q[0]+dy/l*h*s,q[1]-dx/l*h*s];A.push(o(side));Z.push(o(-side));M.push(o(-side*.15));if(suckers&&i>1&&i<n.length-1){dots.push(C(f(o(-side*.52)[0]),f(o(-side*.52)[1]),f(h*.34),sc))}})
 const back=s=>[...s].reverse(),join=(s,t)=>'M'+xy(s[0])+smooth(s)+'L'+xy(t[0])+smooth(t)+'Z'
 return O(join(A,back(Z)),c1,ink,13)+P(join(M,back(Z)),c2)+dots.join('')}
export const at=(x,y,s,rot,body)=>`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${body}</g>`
// A maple leaf, one unit being its tip radius over a hundred.
export const maple=(x,y,s,rot,c1,c2,ink)=>{const h='L18-62L42-74L36-34L90-46L74-18L98 4L48 24L54 46L8 38L6 96',m=h.replace(/L(-?\d+) ?(-?\d+)/g,(_,a,b)=>`L${-a} ${b}`);return at(x,y,s,rot,Q(`M0-104${h}H0Z`,c2,ink,16)+Q(`M0-104${m}H0Z`,c1,ink,16)+Q(`M0-104${h}H0Z`,c2)+Q(`M0-104${m}H0Z`,c1)+L('M0-60V60M0 20L46-20M0 20L-46-20',c2,5))}
export const polar=(r,a)=>[f(627+Math.sin(a*Math.PI/180)*r),f(640-Math.cos(a*Math.PI/180)*r)]
export const around=(n,fn,from=0)=>Array.from({length:n},(_,i)=>{const a=from+i*360/n;return fn(a,...polar(400,a),i)})
export const E=(x,y,rx,ry,c,x2='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"${x2}/>`
export const line=(ink,w=10)=>` stroke="${ink}" stroke-width="${w}" stroke-linejoin="round" paint-order="stroke"`
export const blossom=(x,y,s,rot,c1,c2,ink)=>at(x,y,s,rot,[0,72,144,216,288].map(a=>`<path transform="rotate(${a})" d="M0 0C-60 -30 -54 -92 -16 -100L0 -84L16 -100C54 -92 60 -30 0 0Z" fill="${c1}" stroke="${ink}" stroke-width="16" stroke-linejoin="round" paint-order="stroke"/>`).join('')+[0,72,144,216,288].map(a=>`<path transform="rotate(${a})" d="M0 0C-60 -30 -54 -92 -16 -100L0 -84L16 -100C54 -92 60 -30 0 0Z" fill="${c1}"/><path transform="rotate(${a})" d="M0 0C-24 -20 -20 -52 0 -58C20 -52 24 -20 0 0Z" fill="${c2}"/>`).join('')+C(0,0,15,'#ffe27a'))
export const tower=(x,y,w,h,base,ink,c,roof)=>[O(`M${x-w/2} ${y}H${x+w/2}V${base}H${x-w/2}Z`,c[0],ink,12),P(`M${x} ${y}H${x+w/2}V${base}H${x}Z`,c[1]),...roof(x,y,w,h,ink),P(`M${x-w*.17} ${y+w*.9}Q${x} ${y+w*.35} ${x+w*.17} ${y+w*.9}V${y+w*1.5}H${x-w*.17}Z`.replace(/\d+\.\d+/g,m=>(+m).toFixed(0)),c[2],line(ink,7))]
export const pine=(x,y,s,ink)=>at(x,y,s,0,Q('M0 -200L50 -110H28L78 -20H44L100 80H-100L-44 -20H-78L-28 -110H-50Z','#2f6f96',ink,14)+Q('M0 -200L50 -110H28L78 -20H44L100 80H0Z','#1d4a70')+Q('M0 -200L50 -110L20 -122L0 -104L-20 -124L-50 -110ZM-28 -110M-78 -20L-28 -108L-6 -60L-30 -44L-44 -20ZM78 -20L30 -108L20 -56L44 -44L56 -24ZM-100 80L-44 -18L-20 30L-50 40L-64 72ZM100 80L46 -18L30 30L58 44L70 76Z','#eef8ff'))
