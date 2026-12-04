/* Borrowed Flame. All figures, cut masks, rods and water below are drawn in Canvas 2D. */
(() => {
  'use strict';

  const palette = {
    ink: '#392a26', soot: '#302d2c', red: '#a8372c', cinnabar: '#bf4a31',
    henna: '#84362d', saffron: '#d59142', gilt: '#e9c17e', flesh: '#e6b784',
    jade: '#38695d', glaze: '#64877a', indigo: '#304f5c', foam: '#d2c6a0'
  };
  const P = palette;
  const tau = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const number = (v, fallback) => Number.isFinite(v) ? v : fallback;
  const point = (x, y) => ({x, y});
  const penCache = new Map();
  function shape(path) {
    if (typeof path !== 'string') return path;
    let result = penCache.get(path);
    if (!result) { result = new Path2D(path); penCache.set(path, result); }
    return result;
  }
  const petal = (x,y,w,h) => `M ${x} ${y-h} Q ${x+w} ${y} ${x} ${y+h} Q ${x-w} ${y} ${x} ${y-h} Z `;
  const diamond = (x,y,w,h) => `M ${x-w} ${y} l ${w} ${-h} l ${w} ${h} l ${-w} ${h} Z `;
  function flowers(x,y,r) {
    let cut=diamond(x,y,r*.24,r*.26);
    for(let j=0;j<6;j++){
      const a=j*tau/6,p=new Path2D(petal(0,-r*.66,r*.26,r*.31));
      const transform=new DOMMatrix().translate(x,y).rotate(a*180/Math.PI);
      const tmp=new Path2D();tmp.addPath(p,transform);
      cut=typeof cut==='string'?new Path2D(cut):cut;cut.addPath(tmp);
    }
    return cut;
  }
  const armsFloret=flowers(33,1,10), backFloret=flowers(30,-1,8);
  const coatFlowers=[flowers(-11,-40,12),flowers(5,-15,9),flowers(-26,-19,8),flowers(-2,-62,7)];
  const skirtHoles=[flowers(-5,15,8),flowers(-20,33,10),flowers(-30,48,7)];
  const crownHoles=[flowers(-28,-16,9),flowers(0,-40,6)];
  const childHoles=[flowers(-5,-14,7),flowers(-9,8,8)];

  function create(canvas) {
    const c=canvas.getContext('2d', {alpha:false});
    const bg=new Image();
    const base=document.currentScript?.src || Array.from(document.scripts).find(s=>/stage\.js(?:\?|$)/.test(s.src))?.src || document.baseURI;
    const assetURL=name=>window.ShadowMedia?.[name] || new URL('assets/'+name,base).href;
    bg.src=assetURL('渡口.jpg');
    const bodyArt=new Image();bodyArt.src=assetURL('渡娘身片.png');
    const upperArt=new Image();upperArt.src=assetURL('渡娘上臂袖.png');
    const lowerArt=new Image();lowerArt.src=assetURL('渡娘下臂手片.png');
    // Pixels in the trimmed 625 × 1495 hide. Placing via the shoulder and sole
    // keeps the printed joint head in registration while the boat rocks.
    const hide={w:625,h:1495,front:point(575,397),back:point(356,404),sole:1487,chest:point(466,446)};
    const upperPins=[point(78,86),point(837,135)];
    const lowerPins=[point(49,144),point(908,132)];
    const litPalm=point(1107,114);
    const ready=im=>im.complete && im.naturalWidth>0;
    const specks=document.createElement('canvas');specks.width=128;specks.height=128;
    const nc=specks.getContext('2d');let seed=31867;
    function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
    for(let i=0;i<1850;i++){
      const x=random()*128,y=random()*128;
      nc.fillStyle=i%3?'rgba(54,33,22,.14)':'rgba(255,237,203,.18)';
      nc.fillRect(x,y,.5+random()*2,.45+random()*.6);
    }
    const pigment=c.createPattern(specks,'repeat');
    const spots=Array.from({length:35},()=>({x:random(),y:random(),speed:random(),r:random()}));
    let viewWidth=1600, sx=1, left=0, top=0;
    let pixelWidth=0,pixelHeight=0,viewportWidth=0,viewportHeight=0;
    const forwardSleeve='M -3 -4 Q 0 -8 8 -6 Q 23 -3 36 -4 L 61 -9 Q 66 -6 65 -1 L 63 10 Q 46 18 26 12 Q 12 6 3 6 Q -5 6 -3 -4 Z';
    const rearSleeve='M -3 -4 Q 2 -8 10 -5 L 29 -4 52 -8 Q 59 -5 57 1 L 53 10 Q 40 16 24 11 L 3 6 Q -4 4 -3 -4 Z';
    const forearm='M -4 -4 Q 7 -7 20 -5 L 42 -4 52 -3 52 1 43 3 15 5 Q 3 7 -4 4 Z';
    const hand='M -4 -3 Q 2 -6 8 -5 L 12 -7 18 -10 Q 22 -12 22 -10 L 17 -5 14 -2 Q 20 -2 27 -6 L 32 -8 Q 34 -8 32 -6 L 24 -1 31 -4 Q 34 -4 31 -2 L 23 3 29 1 Q 32 1 29 3 L 21 7 Q 13 11 6 7 L -2 5 Z';
    const rearHand='M -3 -6 Q 5 -9 12 -8 L 21 -11 25 -10 22 -6 16 -4 23 -3 23 2 16 3 14 8 7 9 0 5 Z';
    function fill(d,col){c.fillStyle=col;c.fill(shape(d));}
    function stroke(d,col,w=1.5){
      c.strokeStyle=col;c.lineWidth=w;c.lineJoin='round';c.lineCap='round';c.stroke(shape(d));
    }
    const dot=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill();};
    function cut(d,col,holes=[],weight=1.65){
      const outline=shape(d);
      c.save();c.clip(outline);
      const mask=new Path2D(outline);
      for(const h of holes)mask.addPath(shape(h));
      c.clip(mask,'evenodd');c.fillStyle=col;c.fill(outline);
      c.fillStyle=pigment;c.fill(outline);
      c.restore();
      if(weight)stroke(outline,P.ink,weight);
    }
    function at(x,y,a,fn,xx=1,yy=xx){
      c.save();c.translate(x,y);c.rotate(a);c.scale(xx,yy);fn();c.restore();
    }
    function pin(x,y,r=4.6){
      dot(x+.5,y+1,r+1.3,'#513c30');dot(x,y,r,'#b88748');
      dot(x-.66,y-.9,r*.66,'#eabc76');dot(x-.1,y+.05,r*.24,'#51392c');
    }
    function blossom(x,y,r){
      at(x,y,0,()=>{
        for(let n=0;n<7;n++)at(0,0,n*tau/7,()=>{
          fill('M 0 -.8 Q -3 -2 -2.1 -4.6 Q -.7 -6.4 .2 -4.5 Q 3 -6.2 3.1 -3.9 Q 3.4 -2.4 0 -.8 Z','#e6aa80');
          stroke('M 0 -1.5 Q -1 -2.5 -.8 -3.7','#a65439',.55);
        });
        dot(0,0,1.6,'#e9bb68');dot(0,0,.64,P.henna);
      },r/6);
    }
    function sleeveForearm(isRear){
      cut(forearm,isRear?'#d3a476':P.flesh,[],1);
      const flare='M -3 -6 Q 9 -8 20 -6 L 36 -7 Q 38 1 42 16 Q 46 29 39 36 Q 31 41 21 34 Q 14 30 9 23 Q -3 9 -4 2 Z';
      cut(flare,isRear?'#99352a':'#b43b2c',[flowers(19,14,7.6),petal(5,5,2.5,3.4),
        petal(26,27,3.4,3.5),petal(31,18,2.2,4),diamond(12,0,2.1,2.8)],1.18);
      cut('M 32 -6 L 37 -7 Q 39 5 43 18 Q 46 30 39 36 Q 33 41 25 37 L 23 33 Q 41 40 39 23 Z','#c78c48',
        [petal(38,18,1.6,2.2),petal(39,25,1.7,2.1),petal(34,34,2.1,1.5),petal(39,31,1.6,1.8)],.65);
      stroke('M 30 -5 Q 33 10 37 22 Q 41 36 29 35 M 1 0 Q 12 5 12 10 M 19 23 Q 22 32 30 31',P.gilt,1.18);
      blossom(20,12,6.8);stroke('M 42 1 L 51 0','#c38a5d',.86);
    }
    function tube(a,b,color,width){
      c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
    }
    function rod(a,b,strength=1){
      c.save();c.globalAlpha*=strength;
      tube(a,b,'#614b36',3.4);tube(point(a.x-.45,a.y),point(b.x-.45,b.y),'#b09762',1.05);
      const g=point(mix(a.x,b.x,.81),mix(a.y,b.y,.81));tube(g,b,'#5d4233',5.4);c.restore();
    }
    function polygon(points,col,out=null,width=1){
      c.beginPath();points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();
      c.fillStyle=col;c.fill();if(out){c.lineWidth=width;c.strokeStyle=out;c.stroke();}
    }
    function gradient(y0,y1,stops){
      const g=c.createLinearGradient(0,y0,0,y1);stops.forEach(([p,v])=>g.addColorStop(p,v));return g;
    }

    function womanHead(){
      const hair='M -39 -31 Q -44 -48 -28 -54 Q -37 -69 -20 -74 Q -1 -81 16 -73 Q 34 -68 45 -51 L 41 -35 34 -31 13 -36 -8 -19 -28 -8 Z';
      const face='M -13 -51 Q 3 -69 24 -57 Q 39 -51 42 -38 L 40 -27 Q 44 -22 55 -16 L 59 -12 49 -9 44 -9 46 -4 52 -2 50 1 44 3 49 6 44 9 38 10 Q 33 23 25 23 L 9 15 -4 8 -13 13 -23 8 -27 -3 -25 -21 Z';
      cut('M -30 -33 Q -50 -54 -62 -39 Q -74 -25 -59 -13 Q -52 -5 -39 -9 Q -61 1 -55 20 L -47 37 -37 38 -43 25 -39 28 -39 9 -24 -3 Z',P.soot,
        ['M -58 -33 Q -47 -43 -42 -26 Q -49 -34 -58 -27 Z','M -49 13 Q -45 12 -46 21 L -49 19 Z']);
      cut('M -31 -45 Q -47 -57 -52 -46 Q -59 -38 -51 -26 L -36 -17 -26 -28 Z',P.henna,[flowers(-42,-38,6)]);
      cut(face,P.flesh,
        ['M 12 -29 Q 23 -34 35 -25 Q 27 -21 18 -21 Z','M 3 -13 Q -5 -23 -12 -15 Q -15 -8 -5 -5 Q -13 -11 -8 -14 Q -2 -17 3 -13 Z']);
      cut(hair,P.soot,['M -19 -64 Q 0 -71 19 -60 Q 0 -65 -19 -60 Z','M -34 -46 Q -25 -59 -11 -58 Q -23 -53 -30 -43 Z',...crownHoles]);
      fill('M -37 -35 Q -15 -46 1 -58 Q 18 -62 38 -48 Q 18 -53 2 -48 Q -10 -38 -22 -30 L -34 -21 Z',P.ink);
      stroke('M 9 -34 Q 23 -42 37 -30 Q 25 -35 12 -29',P.ink,2.8);
      stroke('M 12 -28 Q 25 -32 36 -25 Q 24 -22 17 -22',P.ink,1.5);dot(27,-26,2.5,P.ink);
      stroke('M 47 -7 Q 43 -6 42 -4 M 41 3 Q 46 0 51 -1 M 38 11 Q 36 14 32 15',P.henna,1.9);
      fill('M -17 -24 Q -23 -25 -22 -17 Q -20 -10 -12 -12 L -10 -19 Z',P.flesh);
      stroke('M -18 -19 Q -16 -22 -14 -18 M -41 -30 Q -34 -34 -31 -41 M -39 -22 Q -25 -33 -20 -39','#967451',1.1);
      dot(-16,-9,2.3,P.gilt);stroke('M -16 -7 Q -21 2 -16 8',P.gilt,1.4);dot(-16,9,2.4,P.red);
      stroke('M -45 -53 L -19 -62','#e6b85e',2);stroke('M -48 -52 L -56 -52 M -47 -53 L -55 -57',P.red,2);
      fill('M -36 -67 Q -48 -80 -56 -78 Q -53 -70 -39 -64 Z',P.red);
      cut('M -16 4 Q -2 15 11 16 L 11 31 -9 35 -26 19 Z',P.flesh,[],1);
    }
    function torso(){
      cut('M -22 -80 Q -3 -88 12 -77 Q 27 -70 22 -53 L 9 -22 9 -8 19 12 -6 22 -23 15 -44 19 -37 -5 -33 -29 -44 -62 Z',P.cinnabar,coatFlowers,2.3);
      fill('M -27 -77 Q -16 -68 -8 -66 L 13 -76 19 -71 5 -58 -16 -58 -31 -71 Z',P.henna);
      stroke('M -26 -77 Q -15 -66 -8 -66 L 13 -76 M 17 -67 Q -5 -47 -5 -26 L 3 -6',P.gilt,2.8);
      stroke('M -34 -24 Q -26 -22 -22 -24 M -30 -6 Q -22 -4 -17 -6',P.henna,2.2);
      cut('M -37 -1 Q -17 1 8 -8 L 12 1 -6 9 -39 13 Z',P.indigo,[diamond(-14,4,3,2)],1.6);
      fill('M -38 4 Q -51 5 -60 24 L -44 17 -46 32 -33 11 Z',P.jade);
      pin(10,-60,6);
    }
    function legs(rock){
      at(-20,7,.12+rock*.023,()=>{
        cut('M -12 -9 Q -4 -17 8 -11 L 24 5 31 44 39 68 30 74 19 68 4 45 -15 23 Z',P.indigo,
          ['M 6 6 Q 21 27 24 46 Q 15 27 6 18 Z']);
        cut('M 25 65 L 38 58 48 73 64 80 68 86 Q 50 92 37 83 L 24 76 Z',P.soot);
        stroke('M 32 80 Q 49 92 65 85',P.gilt,2);pin(27,43,3.1);
      });
      at(-16,4,-.11-rock*.02,()=>{
        cut('M -12 -9 Q 5 -14 17 2 L 8 32 -12 55 -35 76 -45 68 -28 43 -23 21 Z',P.indigo,
          ['M -9 23 Q -11 36 -23 48 L -16 34 Z']);
        cut('M -41 65 Q -36 68 -30 74 L -39 82 -53 88 -72 89 -83 85 Q -80 80 -66 77 L -55 74 Z',P.soot);
        stroke('M -82 86 Q -62 92 -42 82',P.gilt,2);pin(-21,44,3.4);
      });
      cut('M -34 1 Q -13 8 2 1 L -3 20 -26 49 -44 61 -33 36 -41 37 -38 22 -48 27 Z',P.henna,skirtHoles);
      stroke('M -43 58 Q -23 39 -5 11',P.gilt,2);
    }
    function elbowFor(start,end,len1,len2,side){
      const dx=end.x-start.x,dy=end.y-start.y,dd=Math.max(.01,Math.hypot(dx,dy));
      const reach=Math.min(dd,len1+len2-.01),along=(len1*len1-len2*len2+reach*reach)/(2*reach);
      const height=Math.sqrt(Math.max(0,len1*len1-along*along));
      return point(start.x+dx/dd*along-side*dy/dd*height,start.y+dy/dd*along+side*dx/dd*height);
    }
    function segment(a,b,length,fn){
      const dx=b.x-a.x,dy=b.y-a.y;
      at(a.x,a.y,Math.atan2(dy,dx),fn,Math.hypot(dx,dy)/length,1);
    }
    function registered(a,b,pins,mirror=false){
      const [p,q]=pins;
      const dx=b.x-a.x,dy=b.y-a.y,vx=q.x-p.x,vy=q.y-p.y;
      const ratio=Math.hypot(dx,dy)/Math.hypot(vx,vy);
      const to=Math.atan2(dy,dx),from=Math.atan2(vy,vx);
      return new DOMMatrix().translate(a.x,a.y).rotate(to*180/Math.PI)
        .scale(ratio,ratio*(mirror?-1:1)).rotate(-from*180/Math.PI).translate(-p.x,-p.y);
    }
    function pieceImage(im,transform,clipWidth){
      c.save();c.transform(transform.a,transform.b,transform.c,transform.d,transform.e,transform.f);
      if(clipWidth){c.beginPath();c.rect(0,0,clipWidth,im.naturalHeight);c.clip();}
      c.drawImage(im,0,0);c.restore();
    }
    function palmContact(shoulder,wrist){
      if(!ready(lowerArt))return point(wrist.x+17,wrist.y-6);
      const elbow=elbowFor(shoulder,wrist,62,53,1);
      return registered(elbow,wrist,lowerPins).transformPoint(litPalm);
    }
    function limb(shoulder,palm,isRear=false){
      const elbow=elbowFor(shoulder,palm,isRear?56:62,isRear?45:53,isRear?-1:1);
      if(ready(upperArt))pieceImage(upperArt,registered(shoulder,elbow,upperPins,isRear&&elbow.x<shoulder.x));
      else segment(shoulder,elbow,isRear?55:65,()=>{
        cut(isRear?rearSleeve:forwardSleeve,isRear?'#9c372b':'#b03b2c',[petal(20,3,2.5,2.3),
          petal(44,5,3.2,2.8),diamond(14,0,1.75,1.9)],1.2);
        stroke('M 8 -4 Q 20 0 29 -1 Q 39 -1 51 -5 M 16 6 Q 25 9 33 9',P.gilt,.95);
        blossom(isRear?34:35,4,4.7);
      });
      if(ready(lowerArt))pieceImage(lowerArt,registered(elbow,palm,lowerPins,isRear&&palm.x<elbow.x),isRear?916:null);
      else segment(elbow,palm,50,()=>sleeveForearm(isRear));
      if(!ready(upperArt))pin(shoulder.x,shoulder.y,4.1);
      if(!ready(lowerArt)){
        pin(elbow.x,elbow.y,isRear?3.2:3.7);
        at(palm.x,palm.y,isRear?-1.6:-.05,()=>cut(isRear?rearHand:hand,P.flesh,[],1.2));
        pin(palm.x,palm.y,3);
      }else if(isRear){
        at(palm.x,palm.y,-.45,()=>{
          cut('M -7 -2 Q -8 -8 -5 -10 Q -3 -13 0 -10 L 3 -12 Q 7 -12 7 -8 L 9 -4 7 -1 6 4 3 7 -3 7 -6 3 Z','#dfb387',[],1.0);
          stroke('M -3 -7 Q 1 -10 5 -7 M -4 -4 Q 1 -7 6 -4 M -3 -1 Q 1 -4 6 -1','#976947',.9);
        });
      }
    }
    function oilFlame(x,y,s,t,glow=true){
      at(x,y,0,()=>{
        if(glow){
          const halo=c.createRadialGradient(0,-6,1,0,-6,50);halo.addColorStop(0,'rgba(255,214,105,.55)');halo.addColorStop(.37,'rgba(249,183,74,.19)');halo.addColorStop(1,'rgba(255,178,51,0)');
          c.fillStyle=halo;c.fillRect(-51,-59,102,103);
        }
        at(0,0,.055*Math.sin(t*7),()=>{
          fill('M 0 0 Q -9 -3 -5 -12 Q -1 -17 1 -25 Q 2 -16 6 -12 Q 11 -3 0 0 Z','#fbb642');
          fill('M 0 -1 Q -4 -5 0 -10 L 1 -16 Q 1 -11 4 -8 Q 6 -3 0 -1 Z','#fff5ca');
        });
        cut('M -20 1 Q 0 5 21 0 Q 17 9 5 11 L 2 15 9 19 -7 19 -3 15 -5 11 Q -16 8 -20 1 Z','#9b5c34',[],1.2);
        stroke('M -21 1 Q -1 5 22 0',P.gilt,2.5);
        stroke('M -14 5 Q -1 10 13 5','#e7a950',.9);
      },s);
    }
    function coin(x,y,s,t){
      at(x,y,Math.sin(t*1.5)*.11,()=>{
        const disc=new Path2D();disc.arc(0,0,10,0,tau);
        cut(disc,'#ba8639',['M -2.9 -2.9 L 2.9 -2.9 2.9 2.9 -2.9 2.9 Z',
          'M 4 -11 L 5 -6.9 7 -9 Z M 8 -8 L 7 -4.5 11 -5 Z M 11 -3 L 7.6 -1.6 11 .3 Z'],.95);
        stroke('M -7 2 Q -8 -6 -1 -7 M 4 -6 L 6 -3 M 3 6 L 6 3 M -4 5 L -6 2','#efcd7e',1.1);
      },s);
    }
    function childActor(x,y,s,t,reach,offer){
      at(x,y,0,()=>{
        const swing=Math.sin(t*2)*1.4,page=clamp(reach);
        const wrist=offer ? point((offer.x-x)/s,(offer.y-y)/s) : point(-50-page*19,-43-page*10+swing*.4);
        rod(point(1,-35),point(22,105),.48);
        rod(point(wrist.x,wrist.y),point(-16,101),.50);
        cut('M -8 -1 Q 4 -5 10 5 L 13 25 24 47 15 53 3 36 -8 24 Z',P.henna);
        cut('M 14 48 L 22 44 34 49 40 49 Q 44 54 30 56 L 17 55 Z',P.soot);
        cut('M -7 1 Q 4 -2 10 8 L -1 34 -15 56 -25 50 -19 28 -23 16 Z',P.red);
        cut('M -25 48 L -16 51 -17 57 -32 61 -41 59 Q -43 55 -34 53 Z',P.soot);
        stroke('M -39 59 Q -31 62 -18 57',P.gilt,1.2);
        const chest='M -6 -46 Q 7 -52 17 -37 L 24 -13 28 3 13 13 0 7 -13 12 -22 0 -15 -15 -23 -36 Z';
        cut(chest,P.jade,childHoles,1.8);
        stroke('M -17 -40 Q -5 -31 1 -34 L 7 -45 M 1 -33 Q 9 -19 4 0 M -18 1 Q -7 12 2 3',P.gilt,2.1);
        cut('M -4 -48 L -10 -61 -26 -56 -23 -43 -14 -37 Z',P.flesh);
        at(-15,-67,-.035+Math.sin(t*1.6)*.012,()=>{
          cut('M 18 -16 Q 11 -34 -8 -31 Q -24 -29 -30 -15 L -31 -6 -39 1 -42 5 -34 7 -35 12 -30 14 -32 17 -26 20 Q -16 27 -6 23 L 6 17 15 15 22 7 Z',P.flesh,
            ['M -29 -9 Q -24 -15 -15 -12 L -19 -8 -27 -6 Z']);
          cut('M 24 9 Q 21 -3 15 -5 Q 8 -1 -1 -7 L -5 -12 -10 -8 -13 -18 Q -25 -22 -32 -16 Q -27 -30 -12 -34 Q 4 -41 18 -30 Q 27 -24 28 -10 Z',P.soot,
            ['M -6 -30 Q 8 -38 19 -25 Q 9 -31 -3 -26 Z']);
          cut('M 14 -30 Q 9 -47 22 -51 Q 34 -53 38 -43 Q 43 -34 32 -28 L 25 -25 Z',P.ink,[petal(27,-40,4,5)]);
          fill('M 20 -29 Q 31 -34 40 -27 L 38 -23 25 -25 35 -16 30 -15 Z',P.red);
          stroke('M -30 -11 Q -25 -15 -18 -14 M -29 -8 Q -23 -11 -17 -10',P.ink,1.7);
          dot(-25,-9,1.6,P.ink);
          stroke('M -34 11 Q -30 12 -26 11 M 6 4 Q 13 -3 15 5',P.henna,1.65);dot(13,8,1.8,P.gilt);
        });
        const sh=point(-11,-33), elbow=elbowFor(sh,wrist,29,44,-1);
        segment(sh,elbow,49,()=>cut('M -4 -8 Q 3 -15 16 -11 L 52 -12 54 4 47 11 18 11 0 7 Z',P.glaze,[diamond(25,-1,4,4)]));
        segment(elbow,wrist,49,()=>cut('M -2 -5 Q 11 -8 21 -5 L 47 -4 50 1 44 4 20 5 0 6 Z',P.flesh,[],1.2));
        at(wrist.x,wrist.y,Math.PI+.07,()=>cut(hand,P.flesh,[],1),.62);
        pin(sh.x,sh.y,4);pin(elbow.x,elbow.y,3.4);pin(wrist.x,wrist.y,2.1);
      },s);
    }
    function canopy(){
      const cover='M -164 -14 Q -178 -48 -155 -76 Q -141 -90 -113 -87 L -75 -85 Q -105 -68 -104 -41 L -103 -17 Z';
      const holes=[];
      for(let i=0;i<5;i++)for(let j=0;j<4;j++)holes.push(diamond(-151+i*10+j*2,-28-j*11,3.1,3));
      cut(cover,'#ae7443',holes,2.6);
      stroke('M -163 -16 Q -173 -47 -152 -76 Q -141 -87 -125 -86 M -149 -17 Q -153 -59 -133 -82 M -129 -17 Q -132 -59 -112 -84',P.gilt,1.3);
      stroke('M -104 -18 Q -114 -66 -77 -84',P.ink,5);
      stroke('M -102 -18 Q -112 -65 -76 -85','#cd9550',2);
      stroke('M -78 -83 L -65 -80 M -78 -80 L -73 -73',P.ink,2);
    }
    function ferry(){
      const hull='M -225 -24 Q -203 -17 -183 -20 L -161 -15 Q -39 -1 71 -10 Q 139 -12 170 -25 Q 195 -31 209 -54 L 222 -63 218 -46 Q 204 -19 179 1 Q 153 22 118 30 Q 18 47 -106 39 Q -162 35 -187 20 Q -208 7 -225 -24 Z';
      const etch=[];
      for(let i=0;i<12;i++){const x=-138+i*25; etch.push(petal(x,23-Math.max(0,x-20)*.095,4.5,2.8));}
      cut(hull,'#663e32',etch,3);
      fill('M -208 -14 Q -119 2 -42 1 Q 150 2 202 -33 Q 176 -10 147 -4 Q 67 20 -61 17 Q -159 14 -192 3 Z','#a76642');
      stroke('M -210 -17 Q -93 2 34 -3 Q 169 -4 206 -39',P.gilt,3.1);
      stroke('M -189 12 Q -118 37 -28 33 Q 124 31 169 6','#cb9855',2.1);
      stroke('M -155 25 Q -39 52 110 33','#422f2c',3.3);
      for(let j=0;j<4;j++){
        const x=-24+j*32;
        at(x,24-Math.max(0,x)*.03,-.04,()=>stroke('M -10 0 Q -5 -5 0 -2 Q 5 2 10 -2 M -6 2 Q -2 -1 2 1','#c99b57',1.3));
      }
      at(176,-5,-.62,()=>{
        cut('M -12 -3 Q -3 -11 12 -6 Q 17 -3 20 -6 Q 16 0 12 2 Q 1 7 -12 2 L -19 5 -17 -1 -22 -5 Z','#bb854a',[diamond(0,-.8,4,2.1)],.9);
        dot(11,-3,1.4,P.ink);
      });
      stroke('M -225 -25 Q -231 -27 -230 -31 M 213 -54 Q 219 -63 227 -64',P.ink,3);
    }
    function mother(t,st,baseX,baseY,z,phase){
      const turn=number(st.turn,.12),split=number(st.split,0),pole=number(st.pole,.36);
      const w=number(st.wrist,.3);
      const float=Math.sin(t*1.7)*1.25;
      const moving=phase==='ferry',done=phase==='end',catching=phase==='catch';
      let reachX=108, reachY=-69, backX=-67,backY=-80;
      if(phase==='turn'){reachX=91+turn*23;reachY=-64-turn*10;backX-=turn*8;}
      if(catching){reachX=109;reachY=15-w*66;}
      if(moving){reachX=98+pole*9;reachY=-66-pole*17;backX=-75+pole*20;backY=-79-pole*46;}
      if(done){reachX=106;reachY=-65+float;backX=-64;backY=-91;}
      const artReady=ready(bodyArt);
      const shoulder=artReady?point(10,-78):point(10,-68);
      const hideScale=(91-shoulder.y)/(hide.sole-hide.front.y);
      const hideShift=point(shoulder.x-hide.front.x*hideScale,shoulder.y-hide.front.y*hideScale);
      const anchor=p=>point(hideShift.x+p.x*hideScale,hideShift.y+p.y*hideScale);
      const backShoulder=artReady?anchor(hide.back):point(-20,-66);
      const wrist=point(reachX,reachY+float),rear=point(backX,backY+float);
      const polePitch=moving?mix(-.64,-.20,pole):-.40+Math.sin(t*.5)*.012;
      const residualShadow=phase==='turn'?1:catching?1-ease(number(st.phaseTime,0)/.9):0;
      at(baseX,baseY,0,()=>{
        const spread=phase==='turn'?split:catching||moving||done?1:0;
        const ghostY=wrist.y+2+spread*23, ghostX=wrist.x-2-spread*7;
        rod(artReady?anchor(hide.chest):point(-4,-59),point(-40,119),.72);
        rod(rear,point(-109,118),.66);
        rod(wrist,point(63,121),.78);
        if(residualShadow>0){
          c.save();c.globalAlpha=(.67+spread*.25)*residualShadow;
          const join=point(shoulder.x-7,shoulder.y+7),gx=ghostX-11;
          c.beginPath();c.moveTo(join.x,join.y);c.quadraticCurveTo(gx-53,ghostY-7,gx+1,ghostY-5);
          c.lineTo(gx+2,ghostY+5);c.quadraticCurveTo(gx-47,ghostY+7,join.x-4,join.y+9);c.closePath();
          c.fillStyle='#8b805b';c.fill();c.strokeStyle='#514b3a';c.lineWidth=1.1;c.stroke();
          at(ghostX-11,ghostY,.10+spread*.10,()=>{
            cut(hand,'#ad9259',[],1.2);stroke('M -8 -7 Q -5 -1 -6 8 M -5 -6 Q -2 -1 -4 7','#316d72',2);
            stroke('M -6 7 Q 2 18 -6 23 Q -11 28 -7 33','#3c7981',1.15);
          });
          c.restore();
        }
        at(rear.x,rear.y,polePitch,()=>{
          cut('M -3 -142 Q -1 -149 2 -146 L 3 148 1 158 -1 157 Z','#99622d',[],1.5);
          stroke('M -.4 -139 L .2 149','#ecc889',1.05);
          for(let j=0;j<5;j++)stroke(`M -2 ${-107+j*43} l 4 -.7`,'#76512c',1.5);
        });
        limb(backShoulder,rear,true);
        if(artReady)c.drawImage(bodyArt,hideShift.x,hideShift.y,hide.w*hideScale,hide.h*hideScale);
        else{
          legs(Math.sin(t*1.1));torso();
          at(1,-79,-.085+(catching?-.025*w:0)+Math.sin(t*1.3)*.008,womanHead,.85);
        }
        limb(shoulder,wrist);
        if(st.caught){
          const loc=palmContact(shoulder,wrist);
          oilFlame(loc.x,loc.y-13, .69, t);
        }
      },z);
    }
    function gongMaster(x,y,s,t,phase){
      at(x,y,0,()=>{
        c.save();c.globalAlpha=.93;
        cut('M -28 0 L -25 -23 -17 -33 -23 -45 -18 -60 -7 -68 6 -63 12 -53 11 -45 18 -38 13 -34 14 -29 6 -25 4 -23 20 -16 29 5 35 38 22 51 4 43 -11 51 -34 48 -27 24 Z','#59433a',
          [petal(-17,7,3,7),petal(0,15,3,6),diamond(12,-47,2,1)],1.6);
        cut('M -21 -53 Q -25 -72 -15 -79 L -8 -82 2 -77 9 -78 13 -61 19 -57 21 -52 1 -51 -8 -54 Z','#493933',[diamond(-6,-69,4,5)]);
        fill('M -10 -51 Q 0 -55 10 -52 L 10 -45 17 -38 11 -36 8 -30 3 -28 -2 -25 -9 -29 -10 -36 Z','#c18e5c');
        fill('M 7 -35 L 13 -36 14 -34 6 -32 9 -26 4 -17 0 -24 -4 -14 -8 -29 -4 -34 Z','#bfb49a');
        stroke('M 1 -46 Q 6 -48 10 -44 M 2 -44 L 7 -43 M -22 -57 Q -8 -60 12 -56','#574637',1.5);
        stroke('M -22 -21 Q -16 -10 -5 -9 L 3 -18 M -9 -10 Q -11 8 -4 27','#b69354',1.65);
        stroke('M -24 44 L -28 78 -36 87 -16 87 -8 57 M 6 49 L 12 82 26 84 29 81 19 76 16 46','#45382e',5);
        tube(point(21,-8),point(28,-36),P.ink,3);tube(point(29,-37),point(58,-37),P.ink,3);
        tube(point(41,-37),point(43,-23),P.henna,1.8);tube(point(52,-36),point(50,-23),P.henna,1.8);
        const disc=new Path2D();disc.ellipse(48,-1,21,25,-.09,0,tau);cut(disc,'#ad803b',[],2.1);
        stroke('M 33 -13 Q 42 -30 54 -18 M 36 12 Q 48 23 60 10','#d6aa57',1.8);dot(48,-1,6,'#947039');dot(46,-3,2,'#e3b66b');
        const beat=phase==='end'?Math.abs(Math.sin(t*2.7)):.15+.07*Math.sin(t);
        at(-4,-14,-.8+beat*1.30,()=>{
          cut('M -3 -4 Q 7 -11 13 -6 L 25 -1 28 3 19 5 7 3 Z','#7a503b',[],1.2);
          tube(point(24,1),point(50,-3),'#6b4f34',2.3);dot(52,-4,4.4,'#a34d35');
        });
        c.restore();
      },s);
    }
    function fit(){
      const w=canvas.clientWidth||window.innerWidth,h=canvas.clientHeight||window.innerHeight;
      const density=Math.min(1.8,window.devicePixelRatio||1),pw=Math.max(1,Math.round(w*density)),ph=Math.max(1,Math.round(h*density));
      if(pw!==pixelWidth||ph!==pixelHeight){canvas.width=pw;canvas.height=ph;pixelWidth=pw;pixelHeight=ph;}
      viewportWidth=w;viewportHeight=h;viewWidth=clamp(900*w/h,925,1950);
      sx=Math.min(w/viewWidth,h/900);
      left=(w-viewWidth*sx)/2;
      top=(h-900*sx)*.50;
      c.setTransform(pw/w,0,0,ph/h,0,0);
    }
    function fallback(w,h,t){
      c.fillStyle=gradient(0,h,[[0,'#202c4a'],[.46,'#506477'],[.62,'#a8af8c'],[.64,'#739c92'],[1,'#6c9589']]);
      c.fillRect(0,0,w,h);
      const zenith=h*.24;
      dot(w*.80,zenith,w*.026,'#ebbd75');
      for(let k=0;k<2;k++){
        c.beginPath();c.moveTo(0,h*.67);
        for(let i=-1;i<70;i++){
          const u=i/65;
          const y=.60-.073*Math.pow(Math.abs(Math.sin(u*13+k*.9)),1.5)-.072*Math.exp(-Math.pow((u-.20-k*.10)*5.5,2))+.012*Math.sin(u*56+k);
          c.lineTo(u*w,y*h);
        }
        c.lineTo(w,h*.67);c.closePath();c.fillStyle=k?'#486c65':'#66827f';c.fill();
      }
      c.fillStyle=pigment;c.save();c.globalAlpha=.19;c.fillRect(0,0,w,h);c.restore();
    }
    function scenery(t,phase){
      const w=viewportWidth,h=viewportHeight;
      if(bg.complete && bg.naturalWidth){
        const scale=Math.max(w/bg.naturalWidth,h/bg.naturalHeight);
        const imgW=bg.naturalWidth*scale,imgH=bg.naturalHeight*scale;
        // In portrait the frame retains a little of the moon-side riverbank.
        const focalX=w/h<.84?.65:.5;
        c.drawImage(bg,(w-imgW)*focalX,(h-imgH)*.51,imgW,imgH);
      }else fallback(w,h,t);
      const wash=c.createLinearGradient(0,0,0,h);
      wash.addColorStop(0,'rgba(22,32,45,.06)');wash.addColorStop(.55,'rgba(168,146,111,0)');wash.addColorStop(1,'rgba(22,66,72,.10)');
      c.fillStyle=wash;c.fillRect(0,0,w,h);
      for(const dotSpec of spots){
        const u=dotSpec.x+(Math.sin(t*.17+dotSpec.y*8)*.003);
        const v=.24+dotSpec.y*.49+Math.cos(t*.24+dotSpec.x*30)*.005;
        const alpha=clamp(.14+.14*Math.sin(t*.9+dotSpec.x*60));
        c.globalAlpha=alpha;dot(u*w,v*h,.36+dotSpec.r*.54,'#ffda84');
      }
      c.globalAlpha=1;
    }
    function ripples(t,amp,horizon,foreground=false){
      const width=viewWidth;
      c.save();c.lineCap='round';
      const count=foreground?22:34;
      for(let j=0;j<count;j++){
        const u=foreground?((j*37)%23)/22:((j*29)%35)/34;
        const x=(j*97.73)%width + Math.sin(t*.36+j)*5;
        const y=horizon+(foreground?u*94:u*123)+Math.sin(j*2.9+t*.4)*(2+amp*2);
        const len=(foreground?28:11)+((j*13)%57);
        c.globalAlpha=(foreground?.22:.18)*(1-.45*u);
        c.strokeStyle=j%4===0?'#edcf82':j%3?'#294f59':'#d9d0a1';c.lineWidth=foreground?1.7:.95;
        c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+len*.31,y-2-amp*3,x+len*.65,y+1,x+len,y-1);c.stroke();
      }
      c.restore();
    }
    function wake(x,y,boatScale,t,amp){
      at(x,y,0,()=>{
        const shadow=c.createRadialGradient(-3,0,1,-3,0,227);
        shadow.addColorStop(0,'rgba(32,65,59,.39)');shadow.addColorStop(.62,'rgba(32,65,59,.23)');shadow.addColorStop(1,'rgba(32,65,59,0)');
        at(0,12,0,()=>{c.fillStyle=shadow;c.beginPath();c.arc(0,0,228,0,tau);c.fill();},1,.115);
        for(let i=0;i<6;i++){
          const sway=Math.sin(t*.86+i)*2;
          c.globalAlpha=.29-i*.027;c.strokeStyle=i%2?'#326765':'#e4d1a5';c.lineWidth=1.25;
          const x0=-226-i*6,y0=4+i*3.7;
          c.beginPath();c.moveTo(x0,y0);c.bezierCurveTo(-199,y0+5+sway,-166,y0+3,-143+i*3,y0+2);c.stroke();
          c.beginPath();c.moveTo(86+i*7,y0+1);c.bezierCurveTo(148,y0+4,192,y0-3,219+i*5,y0-6-sway);c.stroke();
        }
        c.globalAlpha=1;
      },boatScale);
    }
    function approachingWave(t,amp,origin,waterline,scale){
      if(amp<.015)return;
      at(origin,waterline,0,()=>{
        c.globalAlpha=clamp(.32+amp*.62);
        for(let i=0;i<3;i++){
          const spread=i*108,mag=(.74+i*.20)*amp;
          at(spread-i*15+Math.sin(t*.9+i)*4,i*6,0,()=>{
            const lobe='M -122 6 Q -67 0 -44 -10 Q -20 -23 0 -42 Q 19 -58 37 -52 Q 49 -47 45 -36 Q 38 -25 29 -30 Q 23 -35 29 -40 Q 6 -36 10 -21 Q 17 -4 64 -5 Q 89 -2 115 -1 Q 63 7 35 12 Q -30 18 -83 13 Z';
            cut(lobe,i%2?'#3e726a':'#487e74',[petal(6,-13,3.4,1.4)],1);
            stroke('M -65 2 Q -23 -2 3 -31 Q 21 -49 35 -46 Q 42 -43 39 -39',P.foam,2.2);
            stroke('M -18 8 Q 13 5 27 0 Q 51 -7 73 -6','#98a993',1.5);
          },.93,Math.max(.06,mag));
        }
      },scale);
    }
    function dock(x,y,s,t,phase){
      at(x,y,0,()=>{
        for(let i=0;i<3;i++){
          const xx=4+48*i;
          cut(`M ${xx-5} 1 l 12 -1 -1 45 -7 6 Z`,'#685043',[],1.45);
          stroke(`M ${xx+1} 12 l -.5 25`,'#9e825a',1.1);
        }
        cut('M -22 -1 Q 17 -2 54 -4 L 151 -8 163 1 152 7 51 11 -20 9 Z','#73543c',[],2);
        stroke('M -21 0 Q 32 -3 55 -3 L 153 -8',P.gilt,2.0);
        for(let i=0;i<12;i++)stroke(`M ${-11+i*14} 1 l 4 5`,'#aa8c65',1);
        gongMaster(74,-72,.85,t,phase);
      },s);
    }
    function render(state={},dt=0){
      fit();
      const phase=state.phase||'title',t=number(state.time,0),travel=clamp(number(state.boat,0)),amp=clamp(number(state.wave,0));
      const title=phase==='title',end=phase==='end',ferryPhase=phase==='ferry',portrait=viewportWidth<viewportHeight;
      scenery(t,phase);
      if(portrait&&!title)top+=viewportHeight*.070;
      c.translate(left,top);c.scale(sx,sx);
      const W=viewWidth;
      const scale=portrait?(title?1.23:1.34):clamp(W/1080,1.12,1.59);
      let x=title?W*.665:mix(W*(portrait?.37:.395),W*(portrait?.55:.635),travel);
      let y=title?638:672;
      if(portrait)y=title?690:635;
      const boatSize=scale*(title?.90:1);
      const z=boatSize*1.075,childZ=boatSize*.73;
      const warmth=Math.sin(t*1.21)*1.25;
      const heave=(warmth+amp*Math.sin(t*3)*3.2)*boatSize;
      const rock=(Math.sin(t*.85)*.004+amp*Math.sin(t*2.8)*.015);
      ripples(t,amp,532);
      if(!title){dock(W*.845,642,portrait?.76:scale*.79,t,phase);}
      if(!title || !state.coverFigure){
        wake(x,y+31*boatSize,boatSize,t,amp);
        c.save();c.translate(x,y+heave);c.rotate(rock);
        at(0,0,0,canopy,boatSize);
        const hips=point(-37*boatSize,-91*z);
        const childX=hips.x+126*z+62*childZ;
        const childY=-68*childZ-8*boatSize;
        const targetWrist=point(109,15-number(state.lampY,.65)*66+Math.sin(t*1.7)*1.25);
        const targetPalm=palmContact(ready(bodyArt)?point(10,-78):point(10,-68),targetWrist);
        const lampX=hips.x+targetPalm.x*z, lampY=hips.y+targetPalm.y*z;
        let handOff=null;
        if(phase==='catch'&&!state.caught)handOff=point(lampX+8*childZ,lampY+7*childZ);
        if(end)handOff=point(childX-69*childZ,childY-53*childZ);
        childActor(childX,childY,childZ,t,phase==='catch'||end?.9:.36,handOff);
        mother(t,state,hips.x,hips.y,z,phase);
        if(!state.caught){
          if(phase==='catch')oilFlame(lampX,lampY-13*z,z*.69,t);
          else{
            const childHand=point(childX-74*childZ,childY-50*childZ);
            oilFlame(childHand.x,childHand.y-13*childZ,childZ*.86,t);
          }
        }
        if(end){
          const ex=childX-84*childZ,ey=childY-41*childZ;
          stroke(new Path2D(`M ${ex+10} ${ey-14} Q ${ex-6} ${ey-8} ${ex} ${ey+6}`),'#316b79',2.5);
          coin(ex,ey+12*childZ,childZ*1.45,t);
        }
        at(0,0,0,ferry,boatSize);
        c.restore();
        if(ferryPhase){
          approachingWave(t,amp,x+90*boatSize,y+22*boatSize,boatSize*.81);
          if(state.strokeState==='recover'){
            for(let j=0;j<6;j++){
              const n=(t*1.7+j*.12)%1;
              at(x+(-180-60*n+j*8)*boatSize,y+8*boatSize-48*Math.sin(n*Math.PI),-.4,()=>fill('M 0 0 Q -4 -6 1 -11 Q 5 -2 0 0 Z',P.foam),.7);
            }
          }
        }
      }
      ripples(t,amp,title?722:y+39*boatSize,true);
    }
    return {render};
  }
  window.ShadowStage=Object.freeze({create});
})();
