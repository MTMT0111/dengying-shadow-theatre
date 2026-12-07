// Colour separations and foreground scenery pieces for the three East Sea sets.
// All travelling scenery is sampled from a plate the player can already see.
const W=1600,H=900;
const sets=new WeakMap(), reflectionInk=new WeakMap(), playSurface=new WeakMap();
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function paper(w,h){
  if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(w,h);
  const a=document.createElement('canvas');a.width=w;a.height=h;return a;
}
function dry(c){
  // Flush the filtered plate at mounting time. Otherwise some browsers defer
  // all colour separation and mask blurs until the actor's first rendered frame.
  c.getContext('2d').getImageData(0,0,1,1);
  return typeof c.transferToImageBitmap==='function'?c.transferToImageBitmap():c;
}
// Coordinates follow the cut edges of the upper lotus, the harbour rigging and
// the two dragon columns. The soft outer margin carries neighbouring pigment
// so an edge never doubles as the two sheets move past one another.
const curtains=[
  [
    'M0 0H660 Q562 75 431 103 Q410 154 335 206 Q257 220 170 243 L128 310 Q88 300 0 360Z',
    'M0 323 Q132 317 192 379 Q275 462 329 571 L389 661 Q295 692 101 667 L0 733Z',
    'M1600 0L1486 0 Q1408 69 1397 183 Q1305 304 1345 408 Q1350 526 1253 592 L1171 661 Q1405 668 1600 619Z'
  ],
  [
    'M0 0H390 Q347 54 243 75 Q218 127 120 138 L45 235 0 247Z',
    'M0 427 Q71 417 130 430 L258 460 Q284 530 258 605 L320 698 0 701Z',
    'M1600 421 L1543 432 Q1458 482 1410 544 L1336 544 1284 591 1191 639 1174 687 1600 711Z'
  ],
  [
    'M0 0 H1600 V105 Q1497 88 1415 99 Q1317 51 1169 67 Q1044 55 948 91 Q837 116 744 102 Q640 104 527 57 Q343 60 221 91 Q97 79 0 125Z',
    'M0 0H230 Q270 108 178 171 Q195 288 162 385 L168 527 Q187 611 150 661 L179 702 0 704Z',
    'M1600 0H1386 Q1350 87 1411 157 Q1387 242 1419 341 Q1391 419 1447 516 Q1403 615 1434 665 L1394 701 1600 713Z'
  ]
];
const waterLine=[
  'M117 613 Q285 569 499 584 Q831 555 1125 554 L1390 562 1471 632 Q1135 648 861 677 L530 685 Q305 642 117 655Z',
  'M205 648 Q507 603 760 599 Q996 581 1260 598 L1467 623 1456 670 Q1202 688 951 686 L339 697Z',
  'M0 716 Q403 704 843 708 Q1289 711 1600 701 V735 Q1205 735 821 732 Q392 739 0 744Z'
];
const waterRanges=[[552,686],[585,700],[701,744]];
// A separate hanging sheet sits between the far view and the two scenic wings:
// water silk in the cave, the curling tide at the port, and the palace valance.
const middleCut=[
  'M1600 0 H1389 Q1380 138 1274 208 Q1231 265 1274 338 Q1378 392 1289 473 Q1212 531 1176 599 L1364 620 1600 549Z',
  'M267 646 Q407 565 571 544 Q635 437 755 434 Q855 423 900 363 Q960 303 1032 356 Q999 269 1091 250 Q1107 146 1217 69 Q1328 -11 1435 0 H1600 V644 Q1248 687 957 669 Q639 652 267 690Z',
  'M810 0 H1390 Q1370 72 1242 107 Q1232 181 1116 213 Q1037 229 1016 322 Q997 419 919 474 Q857 529 849 601 Q743 535 781 435 Q820 368 833 286 Q850 189 921 138 Q970 88 960 58Z'
];

function radial(g,x,y,rx,ry,color){
  g.save();g.translate(x,y);g.scale(rx,ry);
  const light=g.createRadialGradient(0,0,0,0,0,1);
  light.addColorStop(0,color);light.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=light;g.fillRect(-1,-1,2,2);g.restore();
}
function tint(g,source,i){
  g.filter=['contrast(.968) saturate(.93) brightness(1.017)','contrast(.94) saturate(.87) brightness(1.025)','contrast(.91) saturate(.78) brightness(1.04)'][i];
  g.drawImage(source,0,0,W,H);
  g.filter='none';
  g.save();g.globalCompositeOperation='source-atop';
  if(i===0){
    radial(g,258,73,705,513,'rgba(244,201,139,.17)');
    radial(g,1307,347,519,510,'rgba(72,103,171,.19)');
    radial(g,780,565,587,230,'rgba(190,224,213,.21)');
  }else if(i===1){
    radial(g,206,170,515,530,'rgba(239,151,82,.14)');
    radial(g,1112,430,530,335,'rgba(53,119,131,.095)');
  }else{
    radial(g,807,240,413,560,'rgba(222,235,211,.15)');
    radial(g,88,477,223,570,'rgba(34,83,94,.12)');
    radial(g,1522,477,213,570,'rgba(37,79,97,.13)');
  }
  const wash=g.createLinearGradient(0,696,0,903);
  wash.addColorStop(0,'rgba(0,0,0,0)');
  wash.addColorStop(1,['rgba(11,28,48,.24)','rgba(62,47,49,.20)','rgba(28,49,84,.21)'][i]);
  g.fillStyle=wash;g.fillRect(0,696,W,207);g.restore();
}
function makeScenery(plate,near,cut,index){
  // Restore the full painting at native resolution before moving any sheet.
  // The exported back has pigment underpaint below its original cut line.
  const print=paper(plate.width,plate.height),pg=print.getContext('2d');
  pg.drawImage(plate,0,0);
  pg.drawImage(near,0,Math.round(cut*plate.height));
  const groundY=Math.max(0,Math.round(cut*H)-18);
  const back=paper(W,H),front=paper(W,H-groundY),fg=front.getContext('2d');
  tint(back.getContext('2d'),print,index);
  fg.save();fg.translate(0,-groundY);fg.filter='contrast(1.045) saturate(1.065)';
  fg.drawImage(print,0,0,W,H);fg.restore();
  // A feathered overlap keeps the contact edge intact while the near shore
  // travels more quickly than the painted floor beneath it.
  const join=fg.createLinearGradient(0,0,0,86);
  join.addColorStop(0,'rgba(0,0,0,0)');join.addColorStop(.65,'rgba(0,0,0,.6)');join.addColorStop(1,'#000');
  fg.globalCompositeOperation='destination-in';fg.fillStyle=join;fg.fillRect(0,0,W,front.height);
  const layer=(edges,filter,blur)=>{
    const mask=paper(W,H),mg=mask.getContext('2d');
    mg.fillStyle='white';mg.filter='blur('+blur+'px)';
    for(const edge of edges)mg.fill(new Path2D(edge));
    const c=paper(W,H),wg=c.getContext('2d');
    wg.filter=filter;wg.drawImage(print,0,0,W,H);wg.filter='none';
    wg.globalCompositeOperation='destination-in';wg.drawImage(mask,0,0);
    return c;
  };
  const middle=layer([middleCut[index]],[
    'contrast(1.06) saturate(1.10) brightness(.98)',
    'contrast(1.105) saturate(1.15) brightness(.975)',
    'contrast(1.08) saturate(1.15) brightness(1.005)'
  ][index],23);
  const wings=layer(curtains[index],[
    'contrast(1.13) saturate(1.09) brightness(.91)',
    'contrast(1.105) saturate(1.08) brightness(.905)',
    'contrast(1.155) saturate(1.16) brightness(.91)'
  ][index],21);
  return {back:dry(back),front:dry(front),middle:dry(middle),wings:dry(wings),groundY,water:new Path2D(waterLine[index])};
}
// Interpolate the printed contours themselves: no screen-space spray or loops
// drift in front of a character's face.
function waterSilk(g,s,i,time){
  const [y0,y1]=waterRanges[i],count=i===2?6:12;
  g.save();g.clip(s.water);g.globalAlpha=i===2?.45:.72;
  for(let n=0;n<count;n++){
    const y=y0+(y1-y0)*n/count,dy=(y1-y0)/count;
    const displacement=(.36+.68*n/count)*(i===2?1.25:i===0?3.3:4.8)*
      (Math.sin(time*(i===2?.42:.71)+n*.74)+.32*Math.sin(time*.53-n*1.21));
    g.drawImage(s.back,0,y,W,dy+.9,displacement,y,W,dy+.7);
  }
  g.restore();
}
function stageLamp(g,i,t){
  g.save();g.globalCompositeOperation='screen';
  if(i===0){
    // The two leaves share the warm light from the opening at upper left.
    radial(g,316+Math.sin(t*.34)*3,141,250,116,'rgba(254,209,123,.14)');
    radial(g,743,610,400,33,'rgba(143,209,183,.095)');
  }else if(i===1){
    radial(g,258,199,115,113,'rgba(249,159,82,.10)');
    radial(g,527,651,295,38,'rgba(240,173,100,.12)');
  }else{
    radial(g,780,116,205,282,'rgba(218,235,205,.13)');
    radial(g,825+Math.sin(t*.4)*9,716,403,16,'rgba(183,213,217,.23)');
  }
  g.restore();
}
const rnd=i=>{const v=Math.sin(i*12.9898)*43758.5453;return v-Math.floor(v);};
/** Water light: slow shafts from the surface, rising bubbles, and weed that
 *  bends with the same current the silk water already follows. */
function seaAir(g,t,i){
  g.save();g.globalCompositeOperation='lighter';
  for(let n=0;n<5;n++){
    const x=170+n*310+Math.sin(t*.18+n*1.7)*22;
    const shafts=i===0?1:i===1?.62:.8;
    const grad=g.createLinearGradient(x,0,x-130,760);
    grad.addColorStop(0,'rgba(214,255,236,'+(.045*shafts)+')');
    grad.addColorStop(.55,'rgba(190,244,222,'+(.022*shafts)+')');
    grad.addColorStop(1,'rgba(190,244,222,0)');
    g.fillStyle=grad;
    g.beginPath();g.moveTo(x-34,0);g.lineTo(x+26,0);g.lineTo(x-176,820);g.lineTo(x-246,820);g.closePath();g.fill();
  }
  g.restore();
  g.save();
  for(let n=0;n<15;n++){
    const k=rnd(n+3),cycle=((t*(8+11*k)+k*900)%980);
    const x=(90+rnd(n+31)*1440)+Math.sin(t*.7+n)*12;
    const y=860-cycle;
    g.strokeStyle='rgba(213,247,232,'+(.10+.12*Math.sin(Math.PI*cycle/980))+')';
    g.lineWidth=1;
    g.beginPath();g.arc(x,y,1.6+2.6*k,0,Math.PI*2);g.stroke();
    g.fillStyle='rgba(245,255,246,.28)';
    g.beginPath();g.arc(x-.7,y-.8,.7,0,Math.PI*2);g.fill();
  }
  g.restore();
}
function seaweed(g,t,i){
  const tone=['rgba(30,86,74,.55)','rgba(66,54,40,.45)','rgba(28,64,82,.5)'][i];
  g.save();g.strokeStyle=tone;g.lineCap='round';
  for(const [bx,scale] of [[54,1],[168,.72],[1428,.9],[1540,.66]]){
    for(let s=0;s<4;s++){
      const x=bx+s*11,base=878,h=(118+((s*37)%52))*scale;
      g.lineWidth=3.2-s*.45;
      g.beginPath();g.moveTo(x,base);
      g.bezierCurveTo(x-16,base-h*.3,x+18+Math.sin(t*.9+s)*10,base-h*.68,x+Math.sin(t*.9+s*1.4)*14,base-h);
      g.stroke();
    }
  }
  g.restore();
}
export function mountEastSea(plate,near,cut,index){
  if(!sets.has(plate))sets.set(plate,makeScenery(plate,near,cut,index));
  return sets.get(plate);
}
export function unmountEastSea(plate){
  const s=sets.get(plate);if(!s)return;
  for(const layer of [s.back,s.front,s.middle,s.wings])layer.close?.();
  sets.delete(plate);
}
export function eastSea(g,plate,near,cut,index,camera,time){
  const s=mountEastSea(plate,near,cut,index);
  playSurface.set(g,index);
  const travel=clamp(camera)*2-1,zoom=1.048;
  const left=W*(1-zoom)/2,top=H*(1-zoom)*.79;
  g.save();g.translate(left,top);g.scale(zoom,zoom);
  g.save();g.translate(-travel*8,0);
  g.drawImage(s.back,0,0);waterSilk(g,s,index,time);g.restore();
  g.drawImage(s.middle,-travel*[19,17,19][index],0);
  g.drawImage(s.wings,-travel*[28,25,29][index],0);
  stageLamp(g,index,time);
  seaAir(g,time,index);
  g.drawImage(s.front,-travel*33,s.groundY);
  seaweed(g,time,index);
  g.restore();
}
export function leaveEastSea(g){playSurface.delete(g);}
const surfaceTones=['#294948','#574439','#375465'];
function floorInk(im,index){
  let dyes=reflectionInk.get(im);
  if(!dyes){dyes=[];reflectionInk.set(im,dyes);}
  if(dyes[index])return dyes[index];
  const ratio=Math.min(1,440/im.height),c=paper(Math.max(1,Math.round(im.width*ratio)),Math.max(1,Math.round(im.height*ratio)));
  const g=c.getContext('2d');g.drawImage(im,0,0,c.width,c.height);
  g.globalCompositeOperation='source-atop';g.globalAlpha=index===1?.85:.37;
  g.fillStyle=surfaceTones[index];g.fillRect(0,0,c.width,c.height);
  g.globalCompositeOperation='destination-in';g.globalAlpha=1;
  const fade=g.createLinearGradient(0,0,0,c.height);
  fade.addColorStop(0,'rgba(0,0,0,0)');fade.addColorStop(index===1?.28:.43,'rgba(0,0,0,0)');
  fade.addColorStop(.76,'rgba(0,0,0,.28)');fade.addColorStop(1,'rgba(0,0,0,.89)');
  g.fillStyle=fade;g.fillRect(0,0,c.width,c.height);dyes[index]=c;return c;
}
/** A shallow reflection of the actual carved outline registered on the soles. */
export function groundPrint(g,im,x,y,height,sole,flip,lean,lift=0,opacity=1){
  const i=playSurface.get(g);if(i==null||lift>19||opacity<=0)return;
  const w=height*im.width/im.height;
  const shade=floorInk(im,i);
  g.save();g.translate(x,y+.8);g.globalAlpha*=opacity*(1-clamp(lift/45))*[.41,.28,.47][i];
  g.transform(1,0,i===1?-.36:.065,-[.20,.13,.24][i],0,0);
  g.rotate(lean*.50);g.scale(flip,1);
  g.drawImage(shade,-w*sole[0],-height*sole[1],w,height);g.restore();
}

const leather=new WeakMap();
function cutLeather(im,split){
  const c=paper(im.width,im.height),g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(im,0,0);
  // Separate cinnabar, warm untreated hide and green inlay, preserving punched
  // holes and the dark knife line of the original cut sheet.
  const pixels=g.getImageData(0,0,c.width,c.height),a=pixels.data;
  for(let k=0;k<a.length;k+=4){
    if(!a[k+3])continue;
    const r=a[k],h=a[k+1],b=a[k+2],lum=.22*r+.69*h+.09*b;
    const red=clamp((r-h-22)/85),skin=clamp((r-124)/92)*clamp((h-b-16)/64)*(1-red);
    const before=k-4*(c.width+1),after=k+4*(c.width+1);
    const edge=(before<0?0:(a[k+3]-a[before+3])/255)*12-(after>=a.length?0:(a[k+3]-a[after+3])/255)*7;
    const contrast=(lum-111)*.045+edge;
    a[k]=r+contrast+8*red+7*skin;
    a[k+1]=h+contrast-6*red+6*skin;
    a[k+2]=b+contrast-2*red+5*skin;
  }
  g.putImageData(pixels,0,0);
  const result={body:c};
  if(split){
    const width=Math.round(c.width*.42),top=Math.round(c.height*.525),height=Math.round(c.height*.26);
    const tail=paper(width,height);
    tail.getContext('2d').drawImage(c,0,top,width,height,0,0,width,height);
    g.clearRect(0,top,width,height);Object.assign(result,{tail,width,top,height});
  }
  leather.set(im,result);return result;
}
/** Draw Nezha's original sash independently from the waist while keeping the
 *  fixed brass joints, carved openings, hand and shoes locked to their marks. */
export function leatherPart(g,im,id,left,top,w,h,motion){
  const split=id==='nezha-core'||id==='nezha-stride-core';
  const p=leather.get(im)||cutLeather(im,split);
  g.drawImage(p.body,left,top,w,h);
  if(!p.tail)return;
  const t=motion?.time||0, walk=motion?.walk||0;
  const sway=u=>h*u*u*((.009+.017*walk)*Math.sin(2.6*t-u*2.5)+.004*Math.sin(3.8*t-u*4)-.008*walk);
  const sx=w/im.width,sy=h/im.height;
  for(let i=0;i<9;i++){
    const a=Math.round(p.width*i/9),b=Math.round(p.width*(i+1)/9);
    const off=sway(1-a/p.width),next=sway(1-b/p.width),slope=(next-off)/((b-a)*sx);
    const x=left+a*sx;
    g.save();g.transform(1,slope,0,1,0,off-slope*x);
    g.drawImage(p.tail,a,0,b-a,p.height,x,top+p.top*sy,(b-a)*sx+.16,p.height*sy);g.restore();
  }
}
export function mountLeather(im,id){
  if(!leather.has(im))cutLeather(im,id==='nezha-core'||id==='nezha-stride-core');
}
