import { P,L,O,Q,C,E,line,mirror,grad,glow,u,at,save,inDish,polar,star } from './kit.mjs'
const ink='#160f33',go='#ffc93f',go2='#e0912a',go3='#a9561f',lit='#fff0b0',mar='#a62a30',mar2='#6e1830',wh='#fbf3e2',wh2='#cfc3dc',sn='#ffffff',sn2='#b9cdf2'
const cloth=[['#3a78ee','#2453b8'],['#fff8ea','#d3c8dc'],['#f04a38','#b32a30'],['#2fb469','#1b7f50'],['#ffd23e','#e09a24']]
const defs=[inDish,grad('sky',[[0,'#141650'],[.55,'#2f3c96'],[1,'#8f7fd0']]),grad('bowl',[[0,'#ffe06a'],[1,'#e08a26']]),glow('halo',[[0,'#ffd870',.95],[.45,'#ff9a3a',.5],[1,'#ff7a2a',0]]),grad('fire',[[0,'#ff8a26'],[.55,'#ffc23c'],[1,'#fff3b8']])].join('')
// Flags all the way round, each one blown a little aside, in the order they hang on the mountain.
const n=20,flag=k=>{const a=k*360/n+9,[c,d]=cloth[k%5],w=k%2?1:-1;return at(...polar(384,a),1,a,[
 O(`M-56 14C-30 6 30 6 56 14L${66+w*9} -118C${50+w*9} -128 ${38+w*9} -104 ${22+w*9} -116C${6+w*9} -128 ${-14+w*9} -104 ${-30+w*9} -118C${-44+w*9} -128 ${-56+w*9} -112 ${-66+w*9} -120Z`,c,ink,22),
 P(`M18 9C32 9 46 11 56 14L${66+w*9} -118C${50+w*9} -128 ${38+w*9} -104 ${22+w*9} -116C${32+w*4} -74 ${8} -40 18 9Z`,d),
 L(`M-38 -28L${-8+w*3} -30M-40 -56L${-10+w*5} -58M-43 -84L${-13+w*7} -86`,d,9)].join(''))}
// A hipped roof with swept corners. x is half its length at the eaves.
const roof=(y,x,h)=>[O(`M627 ${y-h}H${627-x*.5}C${627-x*.56} ${y-h*.4} ${627-x*.86} ${y-h*.02} ${627-x*1.12} ${y-h*.22}C${627-x*1.08} ${y+h*.2} ${627-x*.98} ${y+h*.34} ${627-x*.9} ${y+h*.36}H627Z`,go,ink,13),
 r=>r?P(`M627 ${y-h}H${627-x*.5}C${627-x*.56} ${y-h*.4} ${627-x*.86} ${y-h*.02} ${627-x*1.12} ${y-h*.22}C${627-x*1.08} ${y+h*.2} ${627-x*.98} ${y+h*.34} ${627-x*.9} ${y+h*.36}H627Z`,go2):'',
 L([.16,.4,.64].map(f=>`M${627-x*.5*f} ${y-h+10}C${627-x*.52*f} ${y-h*.5} ${627-x*.7*f} ${y-h*.1} ${627-x*.86*f} ${y+h*.2}`).join(''),go3,8),L(`M${627-x*.9} ${y+h*.36}H627`,go3,13)]
const wall=(y,x,h,c,d)=>[O(`M627 ${y}H${627-x}L${627-x*1.05} ${y+h}H627Z`,c,ink,13),r=>r?P(`M627 ${y}H${627-x}L${627-x*1.05} ${y+h}H627Z`,d):'']
const pane=(x,y,w,h)=>P(`M${x} ${y}H${x+w}L${x+w+5} ${y+h}H${x-5}Z`,'#ffd76a',line(ink,11))
const tier=(r,list)=>list.map(f=>typeof f==='function'?f(r):f)
const flame='M627 372C700 470 742 560 736 648C730 724 690 768 627 768C564 768 524 724 518 648C512 560 590 500 627 372Z'
save('thousand-lamps','tl',defs,[
 C(627,640,420,ink),Array.from({length:n},(_,k)=>k===9||k===10?'':flag(k)),
 // The cord they hang on, and the night behind it.
 C(627,640,392,ink),C(627,640,378,go),C(627,640,364,ink),C(627,640,354,u('sky')),
 `<g clip-path="${u('hole')}">`,
 [[352,470,16],[420,392,11],[908,452,15],[842,372,11],[330,600,9],[930,590,10],[486,340,9],[770,322,9]].map(([x,y,s])=>star(x,y,s*1.6,s*1.6,'#fff',.22)),
 // The mountain, with snow where the moon falls on it.
 Q('M250 900L372 640L436 690L520 470L627 300L734 470L818 690L882 640L1004 900Z','#4b4f9e',ink,12),Q('M627 300L734 470L818 690L882 640L1004 900H700L660 520Z','#36397f'),
 Q('M627 300L520 470L548 492L580 460L604 512L640 456L672 506L700 468L734 470Z',sn,ink,9),Q('M627 300L734 470L700 468L672 506L650 470Z',sn2),
 '</g>',
 // Three storeys, one on top of the other.
 mirror(r=>[...tier(r,wall(730,262,230,wh,wh2)),pane(410,800,40,66),pane(484,800,40,66),P(`M365 730H627V770H362Z`,r?mar2:mar,line(ink,10)),
  ...tier(r,roof(704,262,78)),...tier(r,wall(560,178,78,wh,wh2)),pane(484,584,32,40),...tier(r,roof(548,186,72)),...tier(r,wall(436,104,62,mar,mar2)),...tier(r,roof(426,118,70))]),
 Q('M627 262C612 288 606 300 606 316C606 334 614 344 602 362H652C640 344 648 334 648 316C648 300 642 288 627 262Z',go,ink,11),
 // Clouds around the foot.
 mirror(r=>[O('M627 1010C560 960 520 940 470 962C440 916 360 916 340 966C292 952 262 990 280 1024C320 1050 480 1066 627 1060Z',r?sn2:sn,ink,14)]),
 // The lamp in front of everything: its light, its flame, its lotus.
 C(627,620,330,u('halo')),
 Q(flame,'#ff8a26',ink,16),Q('M627 446C676 520 702 590 698 652C694 708 666 742 627 742C588 742 560 708 556 652C552 590 604 540 627 446Z','#ffc23c'),Q('M627 548C654 594 668 628 666 668C663 702 648 722 627 722C606 722 591 702 588 668C586 628 614 600 627 548Z',lit),
 mirror(r=>[
  // Foot and stem.
  O('M627 1002H578C574 1040 548 1066 500 1086C478 1096 470 1118 476 1140H627Z',r?go2:go,ink,16),L('M500 1112H627',go3,12),O('M627 984H566C552 992 552 1016 566 1024H627Z',r?go3:go2,ink,12),
  // The petals behind, then those in front.
  O('M452 906C376 880 336 812 330 742C400 748 456 786 486 850Z',r?go3:go2,ink,15),
  O('M627 1000C520 1004 432 960 398 868C388 836 390 806 398 776C470 790 530 830 560 896Z',r?go2:go,ink,15),P('M420 806C470 826 512 860 534 908',"none"),L('M424 812C470 832 508 864 530 910',r?go3:lit,11),
 ]),
 Q('M627 752C700 796 738 852 734 912C728 972 686 1004 627 1006C568 1004 526 972 520 912C516 852 554 796 627 752Z',go,ink,15),Q('M627 752C700 796 738 852 734 912C728 972 686 1004 627 1006Z',go2),L('M627 800V960',go3,10),L('M574 860C562 884 560 906 566 930',lit,13),
 C(627,1062,20,'#2fb0a6',line(ink,9)),
],95)
