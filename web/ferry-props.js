import {oval, curve, line} from './theatre-ink.js';

const umber = '#482d24', oxblood = '#874431', bronze = '#ad8047', patina = '#536960';
const cuts = new Map();

// Reuse the same carved contours at each scale, like a jointed shadow figure.
function paint(c, outline, fill, stroke = umber, width = 1.4) {
  if (!cuts.has(outline)) cuts.set(outline, new Path2D(outline));
  const shape = cuts.get(outline);
  if (fill) { c.fillStyle = fill; c.fill(shape, 'evenodd'); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(shape); }
}

function glaze(c, top, bottom, colors) {
  const gradient = c.createLinearGradient(0, top, 0, bottom);
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
  return gradient;
}

function glow(c, x, y, radius, strength) {
  const bloom = c.createRadialGradient(x, y, 0, x, y, radius);
  bloom.addColorStop(0, 'rgba(255,206,112,' + strength + ')');
  bloom.addColorStop(0.48, 'rgba(246,156,70,' + strength * 0.45 + ')');
  bloom.addColorStop(1, 'rgba(225,148,73,0)');
  c.fillStyle = bloom; c.fillRect(x-radius, y-radius, radius*2, radius*2);
}

function flame(c, x, y, scale, time) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(time * 3.3) * 0.11);
  c.scale(scale, scale * (0.94 + 0.06 * Math.sin(time * 4.3)));
  paint(c, 'M0 1 C-13 -2 -9 -15 -3 -21 Q-3 -14 0 -14 Q5 -22 3 -31 C17 -18 14 -2 0 1Z', '#e17e37', '#a84d29', 0.8);
  paint(c, 'M0 -1 C-5 -5 -5 -9 0 -16 Q1 -11 3 -12 Q7 -8 6 -4 Z', '#ffe3a2', null);
  c.restore();
}

export function wick(c, x, y, lit, time) {
  curve(c, [x-7,y+6],[x-1,y+2],[x-2,y-12],[x+8,y-22], '#775535', 4);
  curve(c, [x-7,y+6],[x-1,y+2],[x-2,y-12],[x+8,y-22], '#efd9a4', 2);
  if (lit) { glow(c,x+8,y-29,26,.3); flame(c,x+8,y-22,.48,time); }
}

// A six-sided palace lantern. The translucent panels carry the same lotus cuts on both faces.
export function lantern(c, x, y, size = 1, time = 0, blue = false, lit = true) {
  c.save(); c.translate(x,y); c.scale(size,size); c.rotate(.018*Math.sin(time*1.7+x*.01));
  const lacquer = blue ? '#42665e' : oxblood;
  if(lit)glow(c,0,3,52,.26);
  paint(c,'M-11 -26 C-12 -51 12 -51 11 -26',null,umber,2.7);
  paint(c,'M-10 -28 C-10 -47 9 -48 10 -28',null,bronze,1);
  const skin = c.createRadialGradient(-4,2,1,1,4,35);
  skin.addColorStop(0,lit?'#ffdfa1':'#bea687');
  skin.addColorStop(.5,lit?'#e9ac58':'#aa8967');
  skin.addColorStop(1,lit?'#b46c3b':'#76503b');
  paint(c,'M-17 -25 Q-25 -20 -28 -10 L-25 17 Q-23 22 -14 26 L13 26 Q23 22 25 16 L28 -10 Q25 -20 17 -25Z',skin,umber,2);
  paint(c,'M-14 -24 Q-22 0 -14 24 M14 -24 Q22 0 14 24 M-26 -14 Q0 -9 26 -14 M-25 16 Q0 21 25 16',null,'#975b37',1.35);
  paint(c,'M0 13 C-5 7 -6 4 -1 -4 C0 -8 1 -10 0 -12 C8 -5 9 4 0 13ZM-2 12 Q-18 11 -16 -2 Q-5 0 -2 12ZM3 12 Q15 9 16 -3 Q7 -1 3 12Z',lacquer,null);
  paint(c,'M-22 -25 Q-16 -28 -13 -30 L13 -30 Q17 -27 23 -25 L22 -21 Q0 -17 -22 -21ZM-21 22 Q0 26 21 22 L17 28 Q0 33 -17 28Z',lacquer,umber,1.6);
  for (const height of [-25,26]) {
    line(c,-16,height,16,height,bronze,1.4);
    for (let i=-2;i<=2;i++) oval(c,i*6,height,1.1,1.2,'#ead094');
  }
  const sway=2.2*Math.sin(time*2);
  line(c,0,30,sway,37,bronze,1.8);
  oval(c,sway,38,2.8,3.5,lacquer,umber,.7);
  for (let i=-2;i<=2;i++) curve(c,[sway,40],[i+sway,44],[i*1.8+sway,48],[i*1.8+sway*1.5,52-Math.abs(i)],blue?'#4c7872':'#ab543b',1.3);
  c.restore();
}

// Light is cast by the wick and the lit lanterns, never by the operator.
export function lamplight(c,x,y,time,power=1){
  c.save();c.globalCompositeOperation='screen';
  glow(c,x,y,108,.41*power);
  glow(c,x,y,36,.57*power*(.94+.06*Math.sin(time*8)));
  c.restore();
}

export function blueLamp(c,x,ringY,time) { lantern(c,x,ringY+24,.69,time,true); }

const scroll = 'M0 0 C5 7 9 12 14 12 C20 12 23 8 20 5 C18 3 15 4 15 6 C16 9 19 8 19 6 M0 0 Q4 15 12 18 C21 22 26 14 27 10';
function ruyi(c,x,y,size,mirror,color) {
  c.save(); c.translate(x,y); c.scale(size*mirror,size);
  paint(c,scroll,null,color,1.65); c.restore();
}

export function emberPot(c, x, y, time, heat) {
  c.save(); c.translate(x,y);
  oval(c,0,1,53,4,'#503c343d');
  glow(c,0,-69,73,.17+.09*heat);
  for (const dir of [-1,1]) {
    c.save(); c.scale(dir,1);
    paint(c,'M18 -24 Q18 -13 23 -5 Q20 0 17 1 L31 1 Q28 -3 27 -9 L28 -23Z',oxblood);
    paint(c,'M34 -51 C52 -53 56 -73 48 -75 C39 -80 35 -68 42 -65 Q48 -64 48 -69 Q42 -67 44 -71 C54 -75 48 -58 34 -57Z',bronze);
    c.restore();
  }
  paint(c,'M-45 -56 C-42 -45 -43 -35 -29 -25 Q-20 -16 0 -18 Q29 -17 38 -34 Q41 -40 45 -56Z',glaze(c,-59,-18,['#ac7351','#713e31','#9b6350','#3d5049']),umber,2.4);
  paint(c,'M-40 -46 Q0 -35 40 -46 M-34 -33 Q0 -23 34 -33',null,'#cd9b5d',1.25);
  for(let i=-2;i<=2;i++) {
    const py=-39 - Math.abs(i)*1.5;
    ruyi(c,i*13,py,.22,1,'#e0b572'); ruyi(c,i*13,py,.22,-1,'#e0b572');
  }
  oval(c,0,-55,45,9,bronze,umber,2);
  oval(c,0,-56,41,6.7,'#713f2c','#c59d65',1);
  for(let i=-2;i<=2;i++) {
    const dx=i*13, height=(.88+heat*.38)*(1-Math.abs(i)*.21);
    flame(c,dx,-57+2*Math.sin(i),height,time+i*2.1);
  }
  curve(c,[-44,-55],[-32,-48],[26,-47],[44,-55],'#ebbd74',2.2);
  c.restore();
}

export function wickRack(c,x,deck,time,stocked) {
  c.save(); c.translate(x,deck);
  oval(c,-17,0,65,4,'#44352832');
  for(const px of [-42,39]) {
    c.save();c.translate(px,0);
    paint(c,'M-7 0 L-6 -133 Q0 -139 5 -133 L6 -1Z',glaze(c,-135,0,['#935639','#6c382a','#9b654a']),umber,2);
    paint(c,'M-10 -7 L9 -7 L12 1 L-12 1Z M-7 -117 L6 -117 L6 -111 L-7 -111Z',bronze,umber,.9);
    line(c,-2,-107,-3,-13,'#c59358',.95);
    c.restore();
  }
  paint(c,'M-59 -135 Q-50 -134 -47 -145 Q-40 -133 -28 -133 L25 -133 Q43 -133 46 -145 Q47 -136 55 -136 Q49 -124 38 -125 L-42 -125 Q-51 -124 -59 -135Z',oxblood,umber,2);
  paint(c,'M-52 -134 Q-44 -128 -33 -130 L28 -130 Q41 -129 48 -134',null,'#e0a658',1.3);
  for (const dir of [-1,1]) {
    c.save();c.scale(dir,1);c.translate(-37,-124);
    paint(c,'M0 0 L23 0 Q13 3 14 9 Q13 14 8 11 Q5 10 7 7 Q12 6 10 9 C16 8 10 0 6 5 Q3 9 4 21 L0 27Z',bronze,umber,1);
    c.restore();
  }
  for(let i=0;i<(stocked?5:2);i++){
    const dx=-20+i*10, cy=-118, length=33+(i%3)*7, sway=Math.sin(time*1.1+i*.67)*1.4;
    line(c,dx,cy-6,dx,cy+3,'#674329',2);
    curve(c,[dx-2,cy],[dx-3,cy+length+2],[dx+sway+7,cy+length+14],[dx+sway+5,cy], '#8f653a',3.8);
    curve(c,[dx-2,cy],[dx-3,cy+length+2],[dx+sway+7,cy+length+14],[dx+sway+5,cy], '#f0dfb1',2.4);
  }
  c.restore();
}

export function lampStandard(c,x,ringY,deck) {
  c.save();c.translate(x,ringY);
  const base=deck-ringY;
  c.fillStyle=oxblood;c.fillRect(27,-56,7,base+55);
  line(c,27.4,-55,27.4,base,umber,1.8);line(c,31,-54,31,base-5,'#c99b58',1.3);
  oval(c,30,-59,4.2,6,bronze,umber,1);
  for(const h of [-51,-33,base-11]){
    c.fillStyle=bronze;c.fillRect(25,h,11,3);c.strokeStyle=umber;c.lineWidth=.8;c.strokeRect(25,h,11,3);
  }
  c.save(); c.translate(30,base);
  paint(c,'M-13 1 L-12 -3 Q-7 -4 -7 -11 L-7 -27 Q-6 -34 -3 -36 L3 -36 Q7 -33 7 -27 L7 -11 Q7 -4 12 -3 L13 1Z',patina,umber,1.2);
  paint(c,'M-8 -6 Q0 -3 8 -6 M-6 -27 Q0 -31 6 -27 M0 -10 Q-5 -17 0 -23 Q5 -17 0 -10Z',null,bronze,1.1);
  c.restore();
  paint(c,'M32 -52 Q18 -47 8 -49 Q-3 -51 -10 -41 Q-12 -38 -16 -40 Q-13 -30 -5 -34 Q2 -41 9 -40 Q18 -37 22 -26 L26 -11 L29 -13 L27 -36 Q17 -45 7 -44 Q13 -47 22 -44 L31 -46Z',oxblood,umber,1.5);
  paint(c,'M-12 -36 Q-5 -35 -2 -41 Q1 -46 10 -46 M21 -35 Q17 -37 19 -31 Q22 -30 22 -33',null,bronze,1.2);
  ruyi(c,24,-43,-.33,1,bronze);
  line(c,-4,-35,-4,-9,umber,2.2);
  paint(c,'M-4 -9 C-10 6 5 9 6 -1',null,bronze,2.5);
  c.restore();
}

export function bridgePanel(c,x,y,angle,size) {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
  paint(c,'M-32 0 Q-27 -6 -19 -4 Q-13 -11 -7 -6 L0 -13 L7 -6 Q13 -11 19 -4 Q27 -6 32 0 Q27 6 19 4 Q13 11 7 6 L0 13 L-7 6 Q-13 11 -19 4 Q-27 6 -32 0Z M-22 0 Q-17 -4 -12 0 Q-17 5 -22 0Z M22 0 Q17 -4 12 0 Q17 5 22 0Z M-5 0 L0 -6 L5 0 L0 6Z',oxblood,umber,1.15);
  paint(c,'M-8 0 L0 -9 L8 0 L0 9Z',null,bronze,1.1);
  c.restore();
}

export function landing(c) {
  c.save();
  for(const x of [791,979,1233,1478]) {
    c.save();c.translate(x,707);
    paint(c,'M-12 -3 L10 -4 Q6 50 9 92 L5 104 L-10 109 Q-6 57 -12 -3Z',glaze(c,0,111,['#715544','#785c49','#536359','#51695c']),umber,1.6);
    paint(c,'M-7 15 Q-2 40 -5 63 M2 30 Q-3 57 2 82 M-9 76 Q-6 86 -9 98',null,'#9a8b68',1);
    for(let i=0;i<4;i++) line(c,-13,12+i*2.7,11,9+i*2.7,i%2?'#9f8057':'#513d2c',1.65);
    c.restore();
  }
  paint(c,'M754 709 L806 687 Q1170 692 1605 686 L1605 706 Q1130 711 754 714Z',glaze(c,687,714,['#af8a5d','#c2a579','#886348']),umber,2);
  paint(c,'M754 710 Q1140 707 1604 701 L1604 716 Q1135 724 758 722Z',glaze(c,704,722,['#80543e','#72472f','#54392a']),umber,1.8);
  for(let i=0;i<26;i++){
    const x=765+i*34, y=708-(x-765)*.006;
    line(c,x,y,x+38,y-17,'#7d6041',1.2);
    if(i%2===0)curve(c,[x+7,y-3],[x+17,y-5],[x+28,y-9],[x+33,y-13],'#9a7b54',1.05);
    oval(c,x+12,y+6,1.5,1.2,'#bb9256');
  }
  curve(c,[769,715],[1030,714],[1320,711],[1604,707],'#b5854c',1.3);
  for(const x of [787,1250]){
    c.save();c.translate(x,706);
    paint(c,'M-8 -1 L-7 -43 Q-8 -49 -4 -54 Q0 -58 6 -52 L8 -48 L6 -1Z',glaze(c,-55,0,['#9c7d52','#714c35','#594332']),umber,1.5);
    for(let i=0;i<4;i++)line(c,-8,-42+i*2,8,-45+i*2, i%2?bronze:'#684e31',1.2);
    c.restore();
  }
  c.restore();
}

export function paddle(c, x1, y1, x2, y2) {
  const length=Math.hypot(x2-x1,y2-y1);
  c.save();c.translate(x1,y1);c.rotate(Math.atan2(y2-y1,x2-x1));
  line(c,0,0,length-16,0,umber,5.2);line(c,1,-.7,length-16,-.7,'#ab8557',2.3);
  c.translate(length,0);
  paint(c,'M-50 0 Q-38 -2 -34 -6 Q-16 -9 3 -3 Q9 0 3 3 Q-22 9 -35 6 Q-39 2 -50 1Z',oxblood,umber,1.3);
  paint(c,'M-37 0 Q-20 -1 2 0',null,bronze,1.25);
  c.restore();
}

export function waterMarker(c,x,y,active,time) {
  c.save(); c.translate(x,y);
  const dye=active?oxblood:patina;
  oval(c,0,17,14,2,null,'#f4deb89d',1);
  curve(c,[0,20],[-1,5],[1,-23],[0,-47],umber,3.5);
  line(c,-.5,-42,-.7,16,bronze,1);
  c.save(); c.translate(0,-44); c.scale(1,1+.05*Math.sin(time*2+x*.02));
  paint(c,'M1 0 C13 0 21 8 35 5 C29 11 23 12 18 12 Q24 16 28 16 Q13 20 1 13Z',dye,umber,1.1);
  paint(c,'M2 3 Q10 3 15 6 M2 10 Q9 14 16 13',null,'#dfb475',1);
  paint(c,'M6 8 Q9 5 12 8 Q9 11 6 8Z','#e7c288',null);
  c.restore(); oval(c,0,-48,2.1,3.4,bronze,umber,1); c.restore();
}

export function shoal(c,x,y,side) {
  c.save();c.translate(x,y);c.scale(side,1);
  paint(c,'M-77 0 Q-68 -8 -60 -9 Q-48 -11 -41 -18 Q-34 -26 -21 -23 Q-12 -31 0 -22 Q6 -11 17 -12 Q26 -10 30 -4 Q43 -1 52 3 Q22 7 -3 4 Q-44 6 -77 0Z',glaze(c,-26,6,['#809080','#697b6e','#526860']), '#53594c',1.5);
  paint(c,'M-63 -5 Q-44 -12 -35 -17 Q-28 -21 -21 -20 M-22 -20 Q-16 -8 -24 -2 M-16 -17 Q-5 -11 5 -12 M-7 0 Q7 -5 19 -3',null,'#a19877',1.3);
  paint(c,'M-45 -14 Q-41 -23 -45 -29 M-44 -15 Q-38 -25 -33 -25 M-44 -14 Q-50 -20 -54 -19',null,'#687263',1.25);
  curve(c,[-88,4],[-55,10],[-13,11],[18,6],'#f0deb38c',1.5);
  c.restore();
}

// Each bridge bay carries two pierced cloud shoulders between the curved timbers.
export function bridgeBay(c,x,top,angle,width,height) {
  c.save();c.translate(x,top);c.rotate(angle);c.scale(width/86,height/56);
  const wood=glaze(c,0,54,['#80573e','#a16c43','#7c4933']);
  paint(c,'M0 0 L86 0 L86 52 Q72 44 66 44 Q54 44 51 36 Q49 28 55 23 Q62 18 66 24 Q70 30 64 32 Q59 34 59 29 Q61 32 63 29 Q63 24 59 25 Q52 27 56 34 Q62 40 70 35 Q78 30 74 19 Q68 10 56 11 Q46 11 43 19 Q40 11 30 11 Q18 10 12 19 Q8 30 16 35 Q24 40 30 34 Q34 27 27 25 Q23 24 23 29 Q25 32 27 29 Q27 34 22 32 Q16 30 20 24 Q24 18 31 23 Q37 28 35 36 Q32 44 20 44 Q14 44 0 52Z M4 6 Q9 7 13 7 Q9 11 7 16Z M82 6 L79 16 Q77 11 73 7Z',wood,umber,1.45);
  paint(c,'M3 45 Q10 39 18 40 M83 45 Q76 39 68 40 M8 5 L29 5 Q38 5 43 9 Q48 5 57 5 L78 5',null,'#c99b5e',1.3);
  c.restore();
}

export function bridgePier(c,x,y,mirror) {
  c.save(); c.translate(x,y);c.scale(mirror,1);
  paint(c,'M-23 0 Q-13 -6 7 -4 L22 5 L17 24 L13 81 Q-7 89 -31 89 L-26 51Z',glaze(c,0,90,['#927b59','#766e56','#4f5c50']), '#4e4736',1.7);
  paint(c,'M-24 6 L4 2 L20 7 M-24 29 L14 23 M-26 55 L13 49 M-28 77 L12 71 M0 6 L-2 27 M-16 29 L-15 53 M-1 53 L-2 74',null,'#555542',1.45);
  paint(c,'M-23 7 L1 4 M-23 31 L-8 28 M-25 58 L-8 55',null,'#b29a71',1);
  c.restore();
}
