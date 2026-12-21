import { P,L,O,Q,C,B,mirror,grad,glow,u,star,save,ring,inDish } from './kit.mjs'
const ink='#1a1440',g1='#ffffff',g2='#dcd8fa',g3='#928cc8'
const defs=[inDish,'<clipPath id="ID-eye"><path d="M608 462L500 392C500 452 540 494 600 494Z"/></clipPath>',grad('rim',[[0,'#ffffff'],[.5,'#c9cdf0'],[1,'#8288bd']]),grad('band',[[0,'#e3b4ea'],[1,'#7d63b4']]),grad('sky',[[0,'#1c1650'],[.6,'#4a4096'],[1,'#c48fd0']]),glow('halo',[[0,'#e8fbff',.95],[.4,'#b9c4ff',.5],[1,'#4a4096',0]]),glow('sun',[[0,'#ffffff',1],[.3,'#cdd6ff',.6],[1,'#b9c4ff',0]])].join('')
const pt=(x,y,a,l)=>[x+Math.sin(a*Math.PI/180)*l,y-Math.cos(a*Math.PI/180)*l]
// A fan of feathers from the wrist down along the arm.
const fan=(n,wrist,shoulder,a0,a1,l0,l1,w,c1,c2)=>Array.from({length:n},(_,i)=>{const t=i/(n-1),x=wrist[0]+(shoulder[0]-wrist[0])*t,y=wrist[1]+(shoulder[1]-wrist[1])*t,a=a0+(a1-a0)*t,l=l0+(l1-l0)*t;return B([[x,y],pt(x,y,a-14,l*.35),pt(x,y,a-10,l*.7),pt(x,y,a+8,l)],w,c1,c2,ink,.62,9)}).reverse()
const crystal=(a,l,w,c1,c2)=>{const p=(r,d)=>pt(627,640,a+d,r).map(n=>n.toFixed(0)).join(' ');return O(`M${p(400,-w)}L${p(l-50,-w)}L${p(l,0)}L${p(l-50,w)}L${p(400,w)}Z`,c1,ink,12)+P(`M${p(400,0)}L${p(l,0)}L${p(l-50,w)}L${p(400,w)}Z`,c2)}
const ray=(a,l,w)=>{const p=(r,d)=>pt(627,640,a+d,r).map(n=>n.toFixed(0)).join(' ');return O(`M${p(436,-w)}L${p(l,0)}L${p(436,w)}Z`,g1,ink,10)+P(`M${p(436,0)}L${p(l,0)}L${p(436,w)}Z`,g3)}
// A long tail plume that ends in a jewelled eye.
const plume=(p,w,c1,c2,a)=>{const [x,y]=p[3];return [B(p,w,c1,c2,ink,.5),`<g transform="translate(${x} ${y}) rotate(${a})">`,O('M0 -74C40 -30 36 20 0 62C-36 20 -40 -30 0 -74Z',g2,ink,10),P('M0 -74C40 -30 36 20 0 62Z',g3),P('M0 -36L18 0L0 32L-18 0Z','#f2a5e6'),P('M0 -36L0 32L-18 0Z','#fff'),'</g>']}
save('diamond-phoenix','m17',defs,[
 mirror(r=>[
  // Castle towers and crystal trees at the foot
  [[150,860,64,'#8fc6ea','#4d86bd'],[330,1010,60,'#8fc6ea','#4d86bd'],[235,930,76,'#f0a3dc','#b05aa8']].map(([x,y,w,c1,c2])=>[O(`M${x-w/2} ${y}H${x+w/2}V1190H${x-w/2}Z`,'#d6daf4',ink,12),P(`M${x} ${y}H${x+w/2}V1190H${x}Z`,'#9aa2d4'),P(`M${x-10} ${y+50}Q${x} ${y+30} ${x+10} ${y+50}V${y+92}H${x-10}Z`,'#4a4096'),O(`M${x-w*.72} ${y}C${x-w*.7} ${y-50} ${x-14} ${y-70} ${x} ${y-150}C${x+14} ${y-70} ${x+w*.7} ${y-50} ${x+w*.72} ${y}Z`,c1,ink,12),P(`M${x} ${y-150}C${x+14} ${y-70} ${x+w*.7} ${y-50} ${x+w*.72} ${y}H${x}Z`,c2)]),
  [[88,1090,58],[186,1140,50],[300,1165,44]].map(([x,y,s])=>[O(`M${x-9} ${y}H${x+9}V1215H${x-9}Z`,'#7d63b4',ink,12),[0,1,2].map(k=>[[-.72,.28,.62],[.72,.28,.62],[0,-.3,.8]].map(([a,b,c])=>k?C(Math.round(x+a*s-(k-1)*s*.12),Math.round(y+b*s-(k-1)*s*.14),Math.round(s*c*(k>1?.58:1)),k>1?'#ffc4ea':'#ee86cc'):C(Math.round(x+a*s),Math.round(y+b*s),Math.round(s*c)+7,ink)))]),
 ]),
 ring(ink,u('rim'),'',u('band'),'#54408c',u('sky')),
 C(627,560,330,u('halo')),
 mirror(()=>[star(352,800,20,17,'#fff'),star(520,960,15,12,'#cfe9ff')]),
 mirror(r=>[
  plume([[590,800],[540,980],[380,960],[262,1060]],80,'#e6eafb','#8b96d0',52),
  plume([[600,820],[580,1010],[490,1030],[430,1160]],84,'#ffffff','#aab5e2',28),
  // wings
  fan(10,[196,420],[570,660],-2,-150,400,300,104,'#b4c0ea','#6672b4'),
  fan(9,[236,450],[575,665],-10,-140,275,215,90,'#e9edfb','#a4b0de'),
  fan(7,[290,490],[580,670],-20,-126,165,140,80,'#ffffff','#d3d9f3'),
  O('M150 400C190 470 300 500 420 540C500 566 560 610 584 730L627 680V580C560 530 470 500 380 480C280 458 200 440 150 400Z',g2,ink,10),P('M150 400C200 440 280 458 380 480C470 500 560 530 627 580V606C550 556 460 526 372 504C270 480 190 455 150 400Z',g1),
  '<g transform="translate(627 560) scale(1.2) translate(-627 -545)">',
  // body
  O('M627 520L540 590L520 710L570 810L627 870Z','#e0e5f8',ink),P('M627 520L540 590L584 690Z',r?'#d0d6f2':'#ffffff'),P('M540 590L520 710L584 690Z',r?'#8b96d0':'#dfe4f8'),P('M520 710L570 810L584 690Z',r?'#6a72b8':'#bcc6ec'),P('M584 690L570 810L627 870Z',r?'#7a84c4':'#d0d6f2'),P('M627 520L584 690L627 870Z',r?'#b4bde8':'#eaf7ff'),
  // crest
  B([[575,350],[530,290],[470,260],[396,270]],58,'#d6dcf5','#7681c0',ink,.6),B([[590,330],[560,240],[510,190],[436,172]],64,'#eef1fd','#8b96d0',ink,.6),B([[606,310],[590,220],[562,160],[520,122]],66,'#ffffff','#aab5e2',ink,.6),B([[627,310],[627,250],[627,180],[627,122]],80,'#ffffff',r?'#aab5e2':'#ffffff',ink,.6),
  // head
  O('M627 290C570 290 520 330 508 400L460 416L502 452L472 496L528 504L556 566L627 610Z','#e8f6ff',ink),P('M508 400L460 416L502 452L472 496L528 504L556 566C545 500 520 450 508 400Z',r?'#7a84c4':'#bcc6ec'),P('M627 290C600 290 575 298 556 314L590 400L627 440Z',r?'#dfe4f8':'#ffffff'),
  O('M608 462L500 392C500 452 540 494 600 494Z',ink,ink,8),C(556,452,54,u('halo'),` clip-path="${u('eye')}"`),star(556,453,25,25,'#fff',.24),
  P('M614 452L560 396L488 356L500 396Z',g2),P('M614 452L560 396L488 356L552 412Z',g1),
  O('M627 430C602 440 586 468 580 504C592 526 606 536 612 562L627 604Z',g2,ink,10),P('M627 430C602 440 586 468 580 504C600 492 616 488 627 488Z',g1),P('M590 516L612 562L627 604V526Z',g3),
  '</g>',
 ]),
 Q('M627 648L668 720L627 812L586 720Z',g2,ink),Q('M627 672L653 720L627 784L601 720Z','#fff'),Q('M627 672L653 720L627 784Z','#e79be0'),
 mirror(r=>B([[627,900],[627,960],[627,1050],[627,1110]],110,'#ffffff',r?'#b4bde8':'#fff',ink,.5)),
 `<g transform="translate(627 1130) scale(1.35)">`,Q('M0 -74C40 -30 36 20 0 74C-36 20 -40 -30 0 -74Z',g2,ink,8),Q('M0 -74C40 -30 36 20 0 74Z',g3),Q('M0 -36L18 0L0 32L-18 0Z','#f2a5e6'),Q('M0 -36L0 32L-18 0Z','#fff'),'</g>',
 C(627,62,60,u('sun')),star(627,62,54,50,'#fff',.15),
])
