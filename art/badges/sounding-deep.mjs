import { P,L,O,Q,C,E,B,line,star,blossom,mirror,grad,glow,u,around,at,polar,save,inDish } from './kit.mjs'
const ink='#0c1838',g1='#ffeaa0',g2='#f4b444',g3='#9c5a24'
const defs=[inDish,grad('sky',[[0,'#0d2458'],[.6,'#1a5a94'],[1,'#3cc0c4']]),grad('rim',[[0,g1],[.5,g2],[1,g3]]),grad('pipe',[[0,'#8fe0d8'],[.35,'#3f9aa4'],[1,'#1b4a70']],[0,0,1,0]),glow('pearl',[[0,'#ffffff'],[.6,'#f3e4ff'],[1,'#b9a4dc']]),glow('lit',[[0,'#fff6c0'],[.6,'#ffd062'],[1,'#f09a30']])].join('')
const pipe=(x,y,w)=>O(`M${x-w/2} ${y+26}L${x} ${y}L${x+w/2} ${y+26}V520H${x-w/2}Z`,u('pipe'),ink,12)+P(`M${x-w/2} ${y+58}H${x+w/2}V${y+74}H${x-w/2}Z`,g2)+P(`M${x-9} ${y+110}Q${x} ${y+92} ${x+9} ${y+110}V${y+146}H${x-9}Z`,ink)
// The spiral: each chamber is a slice between one turn and the next.
const cx=590,cy=590,R=432,b=Math.log(1/.42)/(2*Math.PI),end=2.15,q=(a,k=1)=>{const r=R*Math.exp(b*(a-end))*k;return [cx+Math.sin(a)*r,cy-Math.cos(a)*r].map(n=>n.toFixed(1)).join(' ')}
const n=17,st=2*Math.PI/n,slice=(a,k0,k1,c,x='')=>{const m=a+st/2,e=a+st,bow=1.018;return P(`M${q(a,k1)}Q${q(m,k1*bow*1.012)} ${q(e,k1)}L${q(e+.1,k0)}Q${q(m+.1,k0)} ${q(a+.1,k0)}Z`,c,x)}
const chambers=[];for(let i=52;i>0;i--){const a=end-i*st;chambers.push(slice(a,.42,1,i%2?'#8fd4cc':'#d9f4e6',line(ink,9)),slice(a,.74,1,i%2?'#4fa4ac':'#a4dccf'));if(i<=17)chambers.push(C(...q(a+st/2+.03,.87).split(' '),15,i%3?u('lit'):'#5fd8ff',line(ink,8)))}
save('sounding-deep','m8',defs,[
 // The great organ
 mirror(r=>[pipe(290,190,62),pipe(362,120,62),pipe(434,200,62),pipe(506,110,62),pipe(578,40,66)]),pipe(627,4,72),
 mirror(()=>[[[210,880],[140,860],[100,800],[90,710]],[[230,960],[150,960],[90,920],[40,860]],[[290,1060],[200,1090],[130,1070],[60,1080]],[[380,1120],[320,1170],[260,1170],[190,1200]]].map(p=>B(p,74,'#5fd0b0','#1f7a80',ink,.7))),
 [[190,1000,.95],[300,1110,.85],[1090,970,.9],[1130,850,.65]].map(([x,y,s],i)=>blossom(x,y,s,i*20,'#c9a4ff','#7a4ad0',ink)),
 C(627,640,452,ink),C(627,640,440,u('rim')),C(627,640,420,ink),C(627,640,412,'#143a68'),
 // a keyboard set into the ring
 Array.from({length:21},(_,i)=>{const a=110+i*7;return `<path transform="rotate(${a} 627 640)" d="M605 230H649V268H605Z" fill="#fffaf0" stroke="${ink}" stroke-width="7"/>`}),Array.from({length:20},(_,i)=>[2,6,9,13,16].includes(i)?'':`<path transform="rotate(${113.5+i*7} 627 640)" d="M615 244H639V270H615Z" fill="${ink}"/>`),
 Array.from({length:22},(_,i)=>{const a=-94+i*9;const [x,y]=polar(392,a);return C(x,y,12,u('lit'),line(ink,7))}),
 C(627,640,374,u('rim')),C(627,640,362,ink),C(627,640,354,u('sky')),
 // the shell
 `<g transform="translate(${cx-24} ${cy+16}) scale(1.2) translate(${-cx} ${-cy})">`,O(`M${q(end,1)}C${cx+470} ${cy+330} ${cx+420} ${cy+480} ${cx+250} ${cy+470}C${cx+130} ${cy+440} ${cx+100} ${cy+300} ${q(end+.1,.42)}Z`,'#fbe6d0',ink,16),
 chambers,
 P(`M${cx+352} ${cy+262}C${cx+400} ${cy+330} ${cx+370} ${cy+420} ${cx+254} ${cy+420}C${cx+170} ${cy+390} ${cx+160} ${cy+300} ${cx+190} ${cy+220}Z`,'#3a1c50',line(ink,9)),
 C(cx+270,cy+338,72,u('pearl'),line(ink,11)),C(cx+246,cy+312,18,'#fff'),
 // stained glass at its heart
 C(cx,cy,72,ink),C(cx,cy,62,g2),C(cx,cy,52,ink),...[0,45,90,135,180,225,270,315].map((a,i)=>`<path transform="translate(${cx} ${cy}) rotate(${a})" d="M0 -8C-18 -24 -14 -46 0 -50C14 -46 18 -24 0 -8Z" fill="${['#ff8a5a','#5fd8ff','#ffd062','#e07ad0'][i%4]}"/>`),C(cx,cy,12,u('lit')),'</g>',
],104)
