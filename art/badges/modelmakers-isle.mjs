import { P, L, O, Q, C, E, line, mirror, grad, u, at, save } from './kit.mjs'
const ink = '#22304a', gold = '#ffce54', gold2 = '#d8952a', gold3 = '#9c611c'
const skin = '#cfcb8d', skin2 = '#aca765', skin3 = '#7f7c46', beak = '#e8dba6', beak2 = '#c9b77c'
const wood = '#eab368', wood2 = '#cb8842', wood3 = '#965a2a'
const white = '#fffaf0', white2 = '#dbe3ea', blue = '#5b9bd6', blue2 = '#3a78b8'
const roof = '#f47a3f', roof2 = '#cf5228', stone = '#f7eed8', stone2 = '#d5c5a2', stone3 = '#a9946f'
const grass = '#8ed651', grass2 = '#58a83a', sea = '#35bfe0', sea2 = '#1687bb', red = '#e4483c', red2 = '#b32c2e'
const defs = [grad('air', [[0, '#bfeaf8'], [1, '#f4fcf6']]), '<clipPath id="ID-in"><path d="M404 612H850L892 1074C880 1096 374 1096 362 1074Z"/></clipPath>'].join('')

// One plate of the wooden shell: together they make the rim that stands out behind the shoulders.
const plate = (a, c, d) =>
  `<g transform="rotate(${a} 627 612)">` +
  O('M560 300L512 150C520 104 566 74 627 74C688 74 734 104 742 150L694 300Z', c, ink, 18) +
  P('M627 74C688 74 734 104 742 150L694 300H627Z', d) +
  L('M556 158C570 128 596 116 627 116C658 116 684 128 698 158', wood3, 8) +
  '</g>'
// The little island: a house with a warm roof, a tower with a gull on it, and a table between them.
const tiles = (x, y, n) => Array.from({ length: n }, (_, i) => `M${x + i * 26} ${y}q13 17 26 0`).join('')
const house = [
  O('M424 866H604V972H424Z', stone, ink, 12), P('M548 866H604V972H548Z', stone2),
  O('M436 972V900H494V972Z', blue, ink, 9), O('M520 896H582V940H520Z', gold, ink, 9), L('M551 896V940', ink, 7),
  O('M452 742L582 730L632 878L398 890Z', roof, ink, 14), P('M545 733L582 730L632 878L572 881Z', roof2),
  L(tiles(446, 780, 5) + tiles(434, 814, 6) + tiles(424, 848, 7), roof2, 8),
]
const tower = [
  O('M702 972L718 760H806L822 972Z', stone, ink, 12), P('M768 760H806L822 972H768Z', stone2),
  P('M712 838L716 794H808L812 838Z', red), P('M768 794H808L812 838H768Z', red2), L('M712 838H812M716 794H808', ink, 7),
  O('M742 972V926A20 20 0 0 1 782 926V972Z', blue2, ink, 9), O('M752 878A10 10 0 0 1 772 878V896H752Z', ink, ink, 2),
  O('M696 738H828L812 766H712Z', stone, ink, 11), P('M768 738H828L812 766H768Z', stone2),
  L('M704 736V706H820V736M733 706V736M762 706V736M791 706V736', ink, 8),
  // The gull.
  O('M722 690C736 668 760 660 772 662C776 644 800 640 806 658L824 666L806 672C804 696 782 706 758 704C744 703 732 698 722 690Z', white, ink, 9),
  P('M722 690C740 684 760 676 782 680C772 696 748 700 722 690Z', '#a9b8c6'), C(792, 660, 5, ink), P('M806 659L826 666L806 672Z', gold),
]
const table = [
  O('M606 960L622 928H702L718 960Z', sea, ink, 9), O('M602 960H722V974H602Z', wood, ink, 8), L('M618 978V996M706 978V996', ink, 16), L('M618 978V992M706 978V992', wood2, 7),
  P('M622 944C640 932 684 932 700 944Z', grass2), O('M632 938L642 916H664L672 938Z', roof, ink, 6), O('M680 938V908H692V938Z', white, ink, 6),
]
const island = [
  P('M340 1012C420 1000 834 1000 914 1012V1120H340Z', sea2), P('M340 1030C420 1018 834 1018 914 1030V1066C834 1080 420 1080 340 1066Z', sea),
  O('M392 984C372 1000 380 1018 392 1024C376 1040 384 1062 408 1064C520 1080 734 1080 846 1064C870 1062 878 1040 862 1024C874 1018 882 1000 862 984Z', stone, ink, 12),
  P('M716 990H862C882 1000 874 1018 862 1024C878 1040 870 1062 846 1064C806 1070 762 1074 716 1075Z', stone2),
  L('M392 1024C520 1040 734 1040 862 1024', stone3, 9), L('M462 1000V1030M556 1036V1074M640 1006V1034M724 1036V1072M800 1000V1028M470 1036V1068M806 1034V1066', stone3, 7),
  L('M372 1078q18-13 36 0t36 0M806 1082q18-13 36 0t36 0M590 1090q18-12 36 0t36 0', white, 8),
  O('M380 982C388 956 470 950 627 950C784 950 866 956 874 982C876 996 860 1004 846 1000C834 1012 812 1012 800 1002C770 1016 740 1012 720 1006C690 1018 640 1018 610 1006C580 1016 540 1016 520 1004C496 1014 470 1012 456 1000C430 1010 408 1008 400 998C386 1000 378 992 380 982Z', grass, ink, 11),
  P('M720 951C804 953 868 962 874 982C876 996 860 1004 846 1000C834 1012 812 1012 800 1002C770 1016 740 1012 720 1006Z', grass2),
  // Round trees behind the house and beside the tower.
  L('M640 960V880M850 972V930', wood3, 14), C(640, 846, 46, grass2, line(ink, 11)), C(628, 834, 24, grass),
  C(846, 912, 28, grass2, line(ink, 10)), C(840, 904, 13, grass),
]
save('modelmakers-isle', 'mm', defs, [
  [[-126, 126], [-101, 101], [-76, 76], [-51, 51], [-26, 26]].map(([a, b]) => [plate(a, wood, wood2), plate(b, wood2, wood3)]),
  C(627, 612, 372, ink), C(627, 612, 356, wood3),
  // Shoulders in a striped shirt.
  mirror((r) => [
    O('M627 470C470 480 300 540 226 680C176 780 184 930 246 1010H627Z', r ? white2 : white, ink, 18),
    L('M404 520C330 640 300 800 318 1000M318 580C246 690 226 850 262 1000M486 494C420 620 392 700 392 800', r ? blue2 : blue, 15),
    O('M430 486C500 560 560 580 627 584V480Z', r ? white2 : white, ink, 13),
  ]),
  // The head comes down to the glass.
  mirror((r) => [
    O('M627 66C492 66 398 150 396 276C394 352 424 410 462 446C492 520 550 566 627 570Z', r ? skin2 : skin, ink, 18),
    L('M627 96L570 124L560 172L627 196M570 124L506 112M560 172L500 190M506 112L450 166', skin3, 9),
    O('M627 330C560 330 506 372 490 432C486 500 550 552 627 556Z', r ? beak2 : beak, skin3, 9),
    E(594, 410, 9, 13, ink, ' transform="rotate(16 594 410)"'),
    L('M496 436C526 484 572 500 627 500', ink, 14), L('M482 424C486 440 496 446 508 444', ink, 11), E(486, 466, 21, 13, r ? '#c98a5c' : '#e3a273', ' transform="rotate(48 486 466)"'),
    // Eyes that look down, behind brass spectacles.
    C(508, 292, 84, white), C(520, 312, 54, '#f0a83a'), C(520, 312, 54, 'none', line('#b8701f', 8)), C(524, 322, 33, ink), C(506, 298, 13, white),
    P('M430 262A84 84 0 0 1 586 262C548 226 468 226 430 262Z', r ? skin2 : skin), L('M430 264C468 226 548 226 586 264', ink, 11),
    C(508, 292, 98, 'none', ` stroke="${ink}" stroke-width="42"`), C(508, 292, 98, 'none', ` stroke="${r ? gold2 : gold}" stroke-width="24"`),
  ]),
  L('M602 268C612 250 642 250 652 268', ink, 42), L('M602 268C612 250 642 250 652 268', gold, 24),
  // A loupe that is folded up, and a pencil behind the ear.
  L('M420 214L388 168', ink, 34), L('M420 214L388 168', '#b9c6d2', 14),
  C(350, 112, 66, '#d5f3fb', ` stroke="${ink}" stroke-width="44"`), C(350, 112, 66, 'none', ` stroke="#c5d0da" stroke-width="24"`), L('M318 116C320 96 332 84 350 80', white, 12),
  at(884, 170, 1, 30, Q('M-24-118H24V96L0 142L-24 96Z', red, ink, 20) + P('M4-118H24V96H4Z', red2) + P('M-24 96H24L0 142Z', beak) + P('M-9 125H9L0 142Z', ink) + Q('M-24-118H24V-92H-24Z', gold, ink, 8)),
  // The tumbler, upside down on the table.
  Q('M350 574C350 536 372 520 404 520H850C882 520 904 536 904 574L946 1066C962 1076 962 1120 944 1126H310C292 1120 292 1076 308 1066Z', '#dff6fc', ink, 40),
  Q('M350 574C350 536 372 520 404 520H850C882 520 904 536 904 574L946 1066C962 1076 962 1120 944 1126H310C292 1120 292 1076 308 1066Z', '#c3ebf6'),
  Q('M404 612H850L892 1074C880 1096 374 1096 362 1074Z', u('air')),
  '<g clip-path="url(#ID-in)">', island, house, tower, table, '</g>',
  P('M384 546C390 538 400 536 412 536H842C856 536 866 540 870 548L874 580H380Z', white), P('M600 536H842C856 536 866 540 870 548L874 580H640Z', '#a9dcee'),
  L('M388 640L352 1040', white, 26), L('M428 650L414 776', white, 16), L('M866 650L886 850', white, 14),
  L('M322 1098C420 1112 834 1112 932 1098', '#7fbfd6', 12),
  // Hands that hold it.
  mirror((r) => [
    O('M214 846C196 910 214 990 266 1010C300 1022 330 1008 340 984L320 832C290 806 232 806 214 846Z', r ? white2 : white, ink, 16), L('M250 832C236 890 242 950 270 1000M292 826C284 880 290 940 306 1000', r ? blue2 : blue, 14),
    O('M312 846C348 826 392 836 412 862C424 880 414 896 396 896C416 902 420 930 398 936C414 946 410 972 388 974C368 990 332 992 316 976Z', r ? skin2 : skin, ink, 15),
    L('M396 896C378 896 366 892 354 886M398 936C380 938 366 934 354 928', ink, 9),
    L('M404 864L420 870M404 914L418 916M394 958L406 960', beak, 9),
  ]),
  // The ruler it all stands on.
  O('M150 1126H1104V1236H150Z', gold, ink, 20), P('M150 1190H1104V1236H150Z', gold2),
  L(Array.from({ length: 23 }, (_, i) => `M${187 + i * 40} 1130v${i % 5 === 1 ? 44 : 24}`).join(''), ink, 9), C(1062, 1200, 13, ink), C(1062, 1200, 6, gold3),
], 108)
