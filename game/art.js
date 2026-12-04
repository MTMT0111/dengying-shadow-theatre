/* A cut-paper shadow theatre. All scenery, stencils, puppets and animation are drawn locally. */
(() => {
  'use strict';
  const W = 1200, H = 620, TAU = Math.PI * 2, RAD = Math.PI / 180;
  const ink = '#372b26', gilt = '#d4a255';
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function random(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function surface(w = W, h = H) {
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    return canvas;
  }
  function path(c, d, fill, stroke, weight = 1) {
    const p = new Path2D(d);
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = weight; c.stroke(p); }
  }
  function line(c, x, y, xx, yy, color, width = 1) {
    c.beginPath(); c.moveTo(x,y); c.lineTo(xx,yy); c.strokeStyle=color; c.lineWidth=width; c.stroke();
  }
  function circle(c, x, y, r, color, stroke = null, w = 1) {
    c.beginPath(); c.arc(x,y,r,0,TAU);
    if (color) { c.fillStyle = color; c.fill(); }
    if (stroke) { c.strokeStyle=stroke; c.lineWidth=w; c.stroke(); }
  }
  function gradient(c, y1, y2, pairs) {
    const g = c.createLinearGradient(0,y1,0,y2);
    pairs.forEach(([t,color]) => g.addColorStop(t,color));
    return g;
  }
  function radial(c, x,y,rx, stops) {
    const g = c.createRadialGradient(x,y,0,x,y,rx);
    stops.forEach(([t,color]) => g.addColorStop(t,color));
    return g;
  }
  function texture(c, seed) {
    const rand = random(seed), tile = surface(256,256), t=tile.getContext('2d');
    const paper=t.createImageData(256,256);
    for (let i=0; i<paper.data.length; i+=4) {
      const n=rand(), light=n>.50;
      paper.data[i]=light?246:52; paper.data[i+1]=light?228:44;
      paper.data[i+2]=light?173:34; paper.data[i+3]=Math.round((.15+rand()*.85)*39);
    }
    t.putImageData(paper,0,0);
    for(let i=0;i<280;i++){
      const x=rand()*256,y=rand()*256;
      line(t,x,y,x+1+rand()*14,y+(rand()-.5)*2.5,rand()>.5?'rgba(247,225,163,.16)':'rgba(80,65,49,.10)',.45+rand()*.55);
    }
    c.fillStyle=c.createPattern(tile,'repeat'); c.fillRect(0,0,W,H);
  }
  // The ridges use the same uneven contour for the silhouette and its individual ink strokes.
  function mountains(c, knots, color, mark, seed, base, hatchCount) {
    const rand=random(seed), pts=[];
    for(let i=0;i<knots.length-1;i++){
      const [x,y]=knots[i], [nx,ny]=knots[i+1];
      const n=Math.max(3,Math.ceil((nx-x)/8));
      for(let k=0;k<n;k++) {
        const t=k/n; pts.push([x+(nx-x)*t, y+(ny-y)*t+Math.sin(t*Math.PI)*(rand()-.45)*7]);
      }
    }
    pts.push(knots[knots.length-1]); c.beginPath(); c.moveTo(pts[0][0],base);
    for(const [x,y] of pts)c.lineTo(x,y);
    c.lineTo(pts[pts.length-1][0],base); c.closePath(); c.fillStyle=color; c.fill();
    c.save(); c.clip(); c.strokeStyle=mark;
    for(let i=0;i<hatchCount;i++) {
      const j=Math.floor(rand()*(pts.length-1)), [x,y]=pts[j], z=rand(), run=8+rand()*29;
      const side=pts[j+1][1]>y?.64:-.64;
      const by=y+z*z*(base-y)*.90;
      c.beginPath();c.moveTo(x,by);c.bezierCurveTo(x+run*side,by+6,x-run*.2,by+run*.6,x+run*side*.53,by+run);
      c.lineWidth=.42+rand()*.6; c.stroke();
    }
    c.restore();
  }
  function tree(c, x,y,s,seed,shade) {
    const rng=random(seed);
    c.save(); c.translate(x,y); c.scale(s,s); c.lineCap='round'; c.strokeStyle=shade;
    function twig(x,y,length,a,size,level) {
      const tx=x+Math.cos(a)*length,ty=y+Math.sin(a)*length;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+(tx-x)*.7,y+(ty-y)*.25,tx,ty);
      c.lineWidth=size;c.stroke();
      if(level===0) {
        for(let k=0;k<5;k++){
          const px=tx+(rng()-.5)*10,py=ty+(rng()-.5)*5;
          c.beginPath();c.ellipse(px,py,2+rng()*4,.7+rng()*1.7,rng()*.5,0,TAU);c.fillStyle=shade;c.fill();
        }
        return;
      }
      twig(tx,ty,length*(.53+rng()*.2),a-.28-rng()*.45,size*.64,level-1);
      twig(tx,ty,length*(.54+rng()*.22),a+.23+rng()*.43,size*.63,level-1);
    }
    twig(0,0,22,-1.6,3.8,4); c.restore();
  }
  function roof(c, x, y, s, timber, tiles, glint) {
    c.save();c.translate(x,y);c.scale(s,s);
    path(c,'M-85 2 Q-61 -1 -38 -15 Q-16 -27 -7 -37 L4 -38 Q27 -18 52 -7 Q75 2 90 -5 Q85 4 74 8 Q18 3 -16 5 Q-61 13 -82 7 L-94 -4 Q-89 -2 -85 2Z',tiles,timber,1.9);
    path(c,'M-90 0 Q-63 7 -39 -5 T-6 -31 M2 -33 Q25 -15 50 -5 T88 -2',null,glint,1.6);
    for(let k=0;k<19;k++) {
      const dx=-76+k*8.6, yy=2-31*Math.pow(1-Math.abs(dx)/84,2);
      path(c,'M'+dx+' '+(yy+1)+' q-2 4 -4 7',null,glint,.85);
    }
    path(c,'M-7 -37 q-3 -3 -8 -4 q5 -1 10 1 l6 0 q5 -1 10 -1 q-4 1 -6 4Z',timber);
    line(c,-1,-37,-1,-43,timber,1.5); circle(c,-1,-43,1.4,glint);
    c.restore();
  }
  function pavilion(c, x,y,s,palette) {
    const [wood,tile,lit]=palette; c.save();c.translate(x,y);c.scale(s,s);
    path(c,'M-66 18L66 11L64 63L-64 68Z',lit);
    for(const xx of [-62,-39,30,61]){
      path(c,'M'+xx+' 4 v61 h4 V5Z',wood);
    }
    path(c,'M-67 7 L66 0 l-3 10 -128 8Z',wood);
    for(let i=0;i<12;i++)line(c,-58+i*10,51,-58+i*10,64,wood,1.15);
    path(c,'M-69 50L67 43 M-69 55L67 48 M-74 69L73 60l5 4 -151 10Z',null,wood,2);
    roof(c,0,4,1,wood,tile,lit);c.restore();
  }
  function boat(c,x,y,s) {
    c.save();c.translate(x,y);c.scale(s,s);
    path(c,'M-44 0 Q-27 7 30 1 Q39 1 46 -3 L40 3 Q10 12 -26 8 Q-38 7 -44 0Z','#555847');
    path(c,'M-14 2 Q-12 -15 0 -16 Q13 -16 17 1Z','#9b8b66','#5d6051',1.2);
    for(let i=0;i<5;i++)path(c,'M'+(-13+i*5.2)+' 2 q1 -10 6 -15',null,'#666a54',.8);
    path(c,'M24 2 l4 -14 3 0 2 14Z','#4b554a');circle(c,29,-15,2.7,'#475046');
    path(c,'M23 -14q6 -6 13 -1Z','#685745');line(c,29,-6,50,11,'#505647',1.1);
    c.restore();
  }
  function drawSky(c) {
    c.fillStyle=gradient(c,0,440,[[0,'#738b85'],[.30,'#adc0aa'],[.66,'#d8ccb0'],[1,'#e9d6ad']]);
    c.fillRect(0,0,W,H);
    c.fillStyle=radial(c,490,240,440,[[0,'rgba(255,233,186,.61)'],[1,'rgba(255,235,188,0)']]);c.fillRect(0,0,W,H);
    c.fillStyle=radial(c,806,131,113,[[0,'rgba(251,238,187,.65)'],[.43,'rgba(249,233,179,.23)'],[1,'rgba(255,247,201,0)']]);c.fillRect(0,0,W,H);
    circle(c,806,130,42,'#efdfb2');circle(c,806,130,45,null,'rgba(245,230,184,.39)',.9);
    const distant=gradient(c,107,334,[[0,'#90a49a'],[1,'#c5c5a9']]);
    mountains(c,[[-30,217],[30,173],[74,199],[136,152],[152,161],[194,131],[235,174],[280,161],[306,192],[353,173],[400,216],[444,195],[497,205],[550,179],[582,189],[634,139],[654,149],[686,112],[707,130],[729,124],[775,180],[800,162],[838,170],[880,142],[912,162],[960,104],[990,127],[1042,101],[1134,166],[1210,127]],distant,'rgba(65,100,89,.14)',2,348,630);
    mountains(c,[[-14,224],[30,199],[65,216],[100,185],[129,192],[149,164],[184,201],[213,184],[245,224],[265,216],[306,253],[350,243],[387,271],[421,260],[476,283],[520,272],[586,301],[650,278],[711,291],[771,270],[804,223],[839,240],[883,201],[912,216],[946,182],[982,203],[1031,163],[1104,218],[1153,183],[1210,200]],gradient(c,156,348,[[0,'#7c9990'],[1,'#b9bca2']]),'rgba(46,80,71,.16)',3,352,690);
    const fog=gradient(c,273,370,[[0,'rgba(218,214,181,0)'],[.52,'rgba(223,214,178,.58)'],[1,'rgba(223,214,178,0)']]);
    c.fillStyle=fog;c.fillRect(0,273,W,97);
    c.fillStyle=gradient(c,333,606,[[0,'#c5c6a7'],[.20,'#c4c2a1'],[.8,'#8caa99'],[1,'#78998d']]);c.fillRect(0,333,W,H-333);
    const rng=random(237);for(let i=0;i<620;i++) {
      const y=338+rng()*235,x=rng()*W, w=(6+rng()*52)*(.45+(y-300)/230);
      path(c,'M'+x+' '+y+' q'+(w*.6)+' -1 '+w+' '+((rng()-.5)*1.6),null,i%3===0?'rgba(245,230,182,.42)':'rgba(75,105,92,.16)',.6+rng()*.65);
    }
    mountains(c,[[-12,248],[45,240],[77,217],[118,232],[138,218],[175,261],[203,251],[264,286],[301,275],[337,297],[377,293],[422,323],[454,327],[534,341],[568,350]],gradient(c,207,354,[[0,'#657e70'],[1,'#9da88b']]),'rgba(49,71,57,.20)',15,358,440);
    mountains(c,[[721,352],[802,339],[835,324],[878,330],[913,306],[948,317],[979,286],[1012,296],[1056,253],[1101,263],[1161,213],[1220,220]],gradient(c,212,355,[[0,'#657e70'],[1,'#a0a98d']]),'rgba(35,61,56,.2)',11,360,355);
    for(let i=0;i<18;i++){
      const x=22+i*17+rng()*6;tree(c,x,322+Math.sin(i*.45)*5,.3+rng()*.32,i+230,'rgba(67,86,66,.71)');
    }
    for(let i=0;i<14;i++){
      const x=933+i*19+rng()*8;tree(c,x,337-Math.sin(i*.15)*11,.32+rng()*.38,i+89,'rgba(62,90,75,.7)');
    }
    path(c,'M-10 317 Q99 309 199 332 T379 346 Q432 345 494 353 Q409 361 276 353 Q149 350 -10 365Z','#798b74');
    path(c,'M1205 324 Q1085 319 1010 343 Q929 346 867 356 Q997 357 1084 349 Q1153 349 1210 357Z','#788f79');
    pavilion(c,200,301,.58,['#5b6551','#626e58','#b9b38d']);
    pavilion(c,113,317,.34,['#616b57','#73806b','#c3ba93']);
    pavilion(c,1030,315,.42,['#687462','#6c7b68','#c3bd9b']);
    boat(c,528,376,.68);boat(c,927,386,.42);
    for(const [x,y,s] of [[402,154,1.2],[426,143,.8],[445,150,.76],[467,137,.52],[489,140,.46]]){
      c.save();c.translate(x,y);c.scale(s,s);
      path(c,'M-9 -3 Q-4 -4 0 1 Q5 -3 10 -2 Q5 -3 0 3 Q-4 -2 -9 -3Z','#657363');
      c.restore();
    }
    texture(c,1051);
  }
  const deckY = x => 465 + 83*Math.pow((x-600)/515,2);
  function bridge(c) {
    const shape=new Path2D('M-20 591 Q95 557 155 522 Q594 352 1045 522 Q1114 555 1220 580 L1220 638H-20Z M271 642 Q301 580 366 548 Q598 437 837 547 Q907 582 934 642Z');
    c.fillStyle=gradient(c,438,619,[[0,'#84917b'],[.32,'#5c6b5b'],[1,'#3c5149']]);c.fill(shape,'evenodd');
    c.save();c.clip(shape,'evenodd');
    const rng=random(555);
    for(let i=0;i<850;i++) {
      const x=rng()*W,y=436+rng()*185,w=2+rng()*15;
      line(c,x,y,x+w,y+(rng()-.5)*4,i%4?'rgba(208,200,155,.18)':'rgba(33,52,43,.29)',.6+rng()*1.2);
    }
    for(let row=0;row<9;row++) {
      const y=439+row*23;
      path(c,'M10 '+y+' Q610 '+(y-5)+' 1220 '+(y+2),null,'rgba(38,56,47,.28)',1);
      for(let i=0;i<19;i++){
        const x=i*67+(row%2)*31+rng()*7;
        path(c,'M'+x+' '+y+' l-2 12 4 11',null,'rgba(35,53,44,.25)',1);
      }
    }
    c.restore();
    path(c,'M260 638 Q291 567 357 536 Q601 422 847 536 Q913 569 944 638',null,'#526151',11);
    path(c,'M264 638 Q294 570 361 540 Q601 426 842 541 Q910 570 940 638',null,'#a8ab88',2.5);
    for(let i=0;i<=16;i++){
      const x=327+i*34, y=485+.00079*(x-600)*(x-600);
      line(c,x,y,x+(x-600)*.03,y+10,'#535e4b',1.8);
    }
    // The paved top is the same parabola the puppet feet follow.
    for(const [offset,col,width] of [[2,'#5e6652',8],[-1,'#c4b991',3.8],[7,'#475c50',4],[14,'#b0ac83',1.7]]) {
      c.beginPath();
      for(let x=-30;x<=1240;x+=8){
        const y=deckY(x)+offset;if(x===-30)c.moveTo(x,y);else c.lineTo(x,y);
      }
      c.strokeStyle=col;c.lineWidth=width;c.stroke();
    }
    c.save();c.globalAlpha=.78;
    for(let x=40;x<1180;x+=72){
      const y=deckY(x)-4, nx=x+72, ny=deckY(nx)-4;
      path(c,'M'+x+' '+(y-18)+' Q'+(x+36)+' '+((y+ny)/2-14)+' '+nx+' '+(ny-18),null,'#5f7462',3.5);
      line(c,x,y-23,x,y+1,'#667562',6);line(c,x-1.5,y-21,x-1.5,y,'#b9b48d',1.6);
      path(c,'M'+(x-4)+' '+(y-23)+' q0 -3 4 -6 q4 3 4 6Z','#767f67');
    }
    c.restore();
  }
  function willow(c) {
    const rng=random(9844); c.save();
    path(c,'M1212 11 Q1116 6 1040 36 Q963 54 882 38 Q854 37 824 48 Q929 39 982 57 Q1009 63 1044 58 Q1105 41 1211 46Z','#465848');
    path(c,'M1202 29 Q1134 15 1052 47 T909 46',null,'#8b916d',2);
    for(let i=0;i<42;i++) {
      const x=833+i*8.4+rng()*9, y=39+Math.sin(i*.11)*10;
      const len=(42+rng()*89)*(x<920?.65:1),drop=12+rng()*26;
      const xAt=t=>x-drop*t*(1-t)*3.1+Math.sin(t*Math.PI*2+i)*2.2;
      const yAt=t=>y+len*t;
      c.beginPath();c.moveTo(x,y);
      for(let j=1;j<=11;j++)c.lineTo(xAt(j/11),yAt(j/11));
      c.strokeStyle=i%2?'#677965':'#516a56';c.lineWidth=.8+rng()*.8;c.stroke();
      for(let k=1;k<=15;k++) {
        const t=k/16,px=xAt(t),py=yAt(t),side=k%2?1:-1,reach=(5+rng()*8)*side;
        path(c,'M'+px+' '+py+'q'+(reach*.85)+' 2 '+reach+' 13q'+(-reach*.72)+' -2 '+(-reach)+' -13Z',i%3?'#748768':'#596f58');
      }
    }
    c.restore();
  }
  function medallion(c,x,y,r,outline,hole) {
    c.save();c.translate(x,y);
    for(let i=0;i<8;i++){
      c.rotate(Math.PI/4);
      c.beginPath();c.moveTo(0,-r*.2);c.quadraticCurveTo(-r*.49,-r*.66,0,-r);
      c.quadraticCurveTo(r*.43,-r*.62,0,-r*.2); c.fillStyle=outline;c.fill();
      if(hole){c.beginPath();c.ellipse(0,-r*.62,r*.074,r*.20,0,0,TAU);c.fillStyle=hole;c.fill();}
    }
    circle(c,0,0,r*.20,outline);c.restore();
  }
  function meander(c,x,y,length,size,color) {
    c.save();c.translate(x,y);c.scale(size,size);
    c.beginPath();const n=Math.ceil(length/(14*size));
    for(let i=0;i<n;i++){
      const a=i*14;c.moveTo(a,0);c.lineTo(a,6);c.lineTo(a+9,6);c.lineTo(a+9,2);c.lineTo(a+4,2);c.lineTo(a+4,4);
      c.moveTo(a+11,6);c.lineTo(a+11,0);c.lineTo(a+14,0);
    }
    c.strokeStyle=color;c.lineWidth=1.1;c.stroke();c.restore();
  }
  function corner(c, mirrored) {
    c.save();if(mirrored){c.translate(W,0);c.scale(-1,1);}
    const bracket='M0 0H232V20H201Q201 33 189 34H163Q149 35 142 49Q136 58 121 56Q111 55 106 68Q105 77 95 80Q75 70 65 90Q64 105 49 106L47 154Q45 165 28 168V204H0Z';
    path(c,bracket,'#50372e','#2e2924',3);
    path(c,'M17 177V29H205 M28 145V38H155 Q151 45 138 46Q126 44 116 53Q110 68 96 67Q79 65 68 78Q58 94 47 96L46 135Q42 146 35 148',null,'#b28c52',2);
    path(c,'M35 108V46H119Q106 49 100 59Q89 48 75 55Q55 63 59 76Q62 83 67 75Q70 67 64 65Q77 54 87 59Q79 65 78 72 M40 99Q57 94 55 81Q57 71 47 72Q37 73 42 81Q48 85 48 77',null,'#9a7543',2.7);
    medallion(c,38,36,10,'#aa8348','#573e2e');
    c.restore();
  }
  function lantern(c,x,y,s) {
    c.save();c.translate(x,y);c.scale(s,s);
    line(c,0,-57,0,-22,'#554137',1.9);
    path(c,'M-10 -22q10 -6 20 0l-1 4h-18Z','#594235',gilt,.7);
    const g=c.createLinearGradient(-18,0,19,0);
    [[0,'#7b3c2c'],[.23,'#bc6840'],[.52,'#e8a967'],[.88,'#b16b41'],[1,'#794732']].forEach(([v,col])=>g.addColorStop(v,col));
    path(c,'M-9 -18Q-20 -15 -18 6Q-16 15 -9 17H9Q19 12 19 0Q19 -13 10 -18Z',g,'#654332',1.4);
    for(const k of [-11,-6,0,6,11])path(c,'M'+(k*.64)+' -17 Q'+(k*1.65)+' 0 '+(k*.72)+' 16',null,'rgba(102,66,41,.64)',1.05);
    path(c,'M-10 15H10L9 20H-9Z','#725032',gilt,.8);
    line(c,0,20,0,29,'#5d4531',1.2);circle(c,0,29,2.6,'#a3773e');
    for(let i=-2;i<=2;i++)line(c,i*.4,31,i+1,46-Math.abs(i)*1.8,'#a66b3b',.9);
    c.restore();
  }
  function reeds(c,x,y,s,mirrored=false) {
    c.save();c.translate(x,y);c.scale(mirrored?-s:s,s);
    const rng=random(123);
    for(let i=0;i<25;i++){
      const dx=rng()*110, len=22+rng()*47, xx=dx-10-rng()*27;
      path(c,'M'+dx+' 5 Q'+(dx-1)+' '+(-len*.56)+' '+xx+' '+(-len)+'Q'+(dx+6)+' '+(-len*.52)+' '+(dx+2)+' 5Z',i%3?'#54634f':'#6e7357');
    }
    c.restore();
  }
  function frame(c) {
    const band=gradient(c,0,31,[[0,'#271f1d'],[.34,'#654336'],[.52,'#48322c'],[.87,'#6c4835'],[1,'#302925']]);
    c.fillStyle=band;c.fillRect(0,0,W,27);
    line(c,0,7,W,7,'#927147',1.3);line(c,0,22,W,22,'#b58a4d',1.4);
    meander(c,0,11,W,1.12,'#936e45');
    for(const x of [0,W-28]){
      const g=c.createLinearGradient(x,0,x+28,0);
      [[0,'#302522'],[.25,'#50352d'],[.55,'#86583d'],[.70,'#654331'],[1,'#3f332a']].forEach(([v,col])=>g.addColorStop(v,col));
      c.fillStyle=g;c.fillRect(x,0,28,H);line(c,x+22,31,x+22,577,'#a67f4f',1.1);
    }
    corner(c,false);corner(c,true);
    c.fillStyle=gradient(c,574,620,[[0,'#71503e'],[.07,'#b08b55'],[.12,'#46342e'],[.38,'#533c31'],[.88,'#342b27'],[1,'#594235']]);c.fillRect(0,574,W,46);
    path(c,'M30 584H1170 M30 609H1170',null,'#93754c',1.1);
    for(let x=79;x<W-25;x+=122){
      path(c,'M'+(x-45)+' 598 l7 -6h25l10 -4 8 4h25l8 6 -8 5h-25l-8 4 -10 -4h-25Z',null,'#80603f',.95);
      medallion(c,x-1,597,5.3,'#a17b49','#543a2e');
    }
  }
  const costumes={
    scholar:{base:'#9f402c',mid:'#b65c34',dark:'#6d3228',trim:'#dfaa59',edge:'#4c342a',hat:'#45382e',skin:'#ddb079',lining:'#4e7365'},
    maiden:{base:'#4b766a',mid:'#688e78',dark:'#35574f',trim:'#d4a858',edge:'#373d32',hat:'#343a32',skin:'#e1bb86',lining:'#a24f36'}
  };
  function pin(c,x,y,r=3) {
    circle(c,x,y,r+1,'#48382c');circle(c,x,y,r,'#c5a059','#785636',.7);
    circle(c,x-.6,y-.65,r*.36,'#ecd393');circle(c,x+.2,y+.2,.65,'#5d4931');
  }
  function cut(c,draw) {
    c.save();c.globalCompositeOperation='destination-out';draw();c.restore();
  }
  function petals(c,x,y,r,theme) {
    c.save();c.translate(x,y);
    for(let j=0;j<5;j++){
      c.rotate(TAU/5);
      c.beginPath();c.ellipse(0,-r*.64,r*.25,r*.45,0,0,TAU);
      c.fillStyle=theme.trim;c.fill();
      cut(c,()=>{c.beginPath();c.ellipse(0,-r*.70,r*.10,r*.22,0,0,TAU);c.fill();});
    }
    circle(c,0,0,r*.18,theme.edge);c.restore();
  }
  function feather(c,x,y,s,angle,t) {
    c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
    path(c,'M0 0Q-9 -6 -7 -15Q0 -13 2 -6Q4 -14 10 -14Q11 -4 0 0Z',t.trim,t.edge,.65);
    cut(c,()=>path(c,'M-1 -2Q-6 -7 -6 -11Q-1 -8 -1 -2ZM2 -3Q5 -9 8 -11Q8 -7 2 -3Z','#000'));
    c.restore();
  }
  function piercedBorder(c,x0,y0,x1,y1,num,theta=0) {
    cut(c,()=>{
      for(let i=1;i<=num;i++) {
        const t=i/(num+1),x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;
        c.save();c.translate(x,y);c.rotate(theta);path(c,'M0 -2.7L1.65 0 0 2.7 -1.65 0Z','#000');c.restore();
      }
    });
  }
  // Static body parts stay separate so a handle can actually rotate a shoulder and elbow.
  function part(x,y,w,h,paint) {
    const ss=1.5,im=surface(Math.ceil(w*ss),Math.ceil(h*ss)),c=im.getContext('2d');
    c.scale(ss,ss);c.translate(-x,-y);c.lineCap='round';c.lineJoin='round';paint(c);
    c.globalCompositeOperation='source-atop';
    const rng=random(w*131+h);
    for(let k=0;k<w*h*.13;k++){
      const px=x+rng()*w,py=y+rng()*h;
      line(c,px,py,px+.3+rng()*1.9,py+(rng()-.5)*.4,k%2?'rgba(53,40,33,.18)':'rgba(240,207,136,.23)',.35+rng()*.4);
    }
    return {im,x,y,w,h};
  }
  function stamp(c,p) {c.drawImage(p.im,p.x,p.y,p.w,p.h);}
  function buildHead(theme, female) {
    const t=theme;
    return part(-70,-260,120,122,c=>{
      if(female) {
        path(c,'M-17 -193Q-30 -173 -30 -150Q-36 -141 -50 -145Q-38 -149 -37 -163Q-39 -182 -26 -201Z',t.hat,t.edge,1.3);
        path(c,'M-25 -194Q-39 -168 -46 -159Q-54 -151 -62 -155Q-48 -142 -37 -151Q-32 -163 -24 -175Z',t.lining,t.edge,1);
      }else{
        path(c,'M-19 -212Q-37 -215 -45 -224Q-45 -212 -36 -206Q-47 -206 -53 -211Q-51 -200 -37 -198L-16 -200Z',t.hat,t.edge,1.4);
        path(c,'M-26 -201Q-36 -187 -40 -168L-34 -172 -30 -167Q-30 -181 -18 -193Z',t.base,t.edge,1.3);
        line(c,-29,-192,-36,-176,t.trim,1);
      }
      // A continuous carved profile gives the brow, nose, upper lip and tapered chin a single edge.
      path(c,'M-16 -207Q-8 -218 8 -213Q18 -210 20 -201L19 -197Q19 -194 27 -188Q28 -185 22 -185L19 -185L22 -182L19 -180L21 -178Q20 -176 17 -176Q16 -169 11 -168Q8 -167 2 -169L1 -157Q-6 -152 -17 -162L-14 -175Q-23 -183 -23 -192Z',t.skin,t.edge,1.8);
      path(c,'M-16 -207Q-7 -213 8 -211Q16 -211 20 -202Q11 -206 4 -202Q-2 -199 -6 -191Q-6 -185 -10 -182L-13 -188Q-17 -192 -19 -186Q-23 -175 -27 -176Q-24 -183 -25 -191Q-27 -199 -16 -207Z',t.hat,t.edge,.8);
      path(c,'M-5 -196Q5 -202 17 -199Q10 -200 -3 -193Z',t.edge);
      path(c,'M0 -190Q7 -196 16 -193Q8 -192 1 -187Q6 -192 13 -193',null,t.edge,1.2);
      circle(c,12,-192.7,1.3,t.edge);
      path(c,'M15 -196Q15 -193 13 -191 M17 -185q3 -1 6 -1 M15 -181q3 .3 6 -.2 M4 -173q4 3 8 2',null,t.edge,.9);
      path(c,'M-4 -184Q5 -187 11 -186M-6 -180Q1 -182 7 -183',null,'#b77b54',.6);
      path(c,'M-14 -191q-8 -4 -9 4q-1 7 5 8q4 -1 2 -6q-2 -2 -4 0',null,t.trim,1.7);
      if(female) {
        path(c,'M-23 -198Q-35 -196 -41 -205Q-48 -215 -43 -225Q-36 -238 -22 -236Q-15 -236 -11 -229Q-4 -235 6 -231Q15 -228 13 -217Q18 -213 18 -205Q7 -211 -4 -206Q-17 -202 -23 -198Z',t.hat,t.edge,1.7);
        path(c,'M-39 -210Q-45 -225 -31 -231Q-21 -234 -16 -225Q-12 -216 -20 -212Q-29 -207 -32 -216Q-34 -222 -27 -224Q-19 -222 -23 -217',null,t.trim,1.4);
        path(c,'M-38 -203 Q-24 -204 -17 -214Q-3 -230 9 -218 M-34 -199 Q-26 -197 -17 -205',null,'#af9a68',1);
        path(c,'M-25 -227L-43 -248q-3 -4 -5 -1L-29 -221Z',t.trim,t.edge,1);
        petals(c,-40,-241,7,t);petals(c,-9,-215,8,t);petals(c,4,-216,5.5,t);
        for(let k=0;k<3;k++){
          const x=-28+k*5,y=-207+k*1.5;
          line(c,x,y,x-2,y+19+k*2,t.trim,.8);circle(c,x-2,y+20+k*2,1.8,k%2?t.trim:t.lining);
        }
        line(c,-19,-182,-19,-170,t.trim,.9);circle(c,-19,-169,2.6,t.lining,t.trim,.9);
      } else {
        path(c,'M-27 -204Q-26 -213 -22 -220L-26 -237Q-28 -248 -16 -249L0 -251Q12 -252 13 -243L14 -229Q18 -220 15 -211L17 -205Q4 -213 -7 -207Q-19 -202 -27 -204Z',t.hat,t.edge,2.2);
        path(c,'M-22 -236Q-5 -241 11 -240 M-22 -232Q-4 -238 12 -236 M-25 -215Q-4 -224 15 -218 M-26 -209Q-6 -216 15 -212',null,t.trim,1.5);
        for(let i=0;i<6;i++){
          const x=-20+i*5.8; path(c,'M'+x+' -244 q-2 -4 1 -5',null,t.trim,1.4);
          path(c,'M'+x+' -224l3 -4 3 3 -3 3Z',null,t.trim,.85);
        }
        piercedBorder(c,-24,-213,13,-218,8,-.25);
        circle(c,3,-215,3.6,t.lining,t.trim,1);pin(c,-16,-206,2);
      }
    });
  }
  function buildBody(t,female) {
    return part(-72,-178,120,166,c=>{
      const d=female?
        'M-14 -168Q-1 -165 7 -161Q17 -158 17 -146L11 -124Q9 -111 13 -94Q19 -60 36 -27L27 -24L23 -19Q1 -21 -11 -26Q-32 -16 -55 -18Q-38 -47 -35 -72Q-30 -94 -23 -114L-28 -137Q-30 -154 -14 -168Z':
        'M-14 -168Q-3 -164 5 -163Q16 -160 17 -148L13 -120Q9 -109 13 -97Q20 -64 31 -46L38 -25Q21 -20 9 -23Q-18 -12 -45 -19L-58 -24Q-44 -44 -37 -67L-24 -112Q-33 -139 -25 -156Z';
      path(c,d,t.base,t.edge,2.6);c.save();c.clip(new Path2D(d));
      path(c,'M-21 -165L-6 -123L-9 -112Q-20 -69 -47 -18L-62 -13Q-34 -83 -28 -112L-36 -154Z',t.dark,t.edge,1.3);
      path(c,'M-5 -117Q8 -91 11 -71L31 -23L18 -24Q8 -48 4 -70Q0 -97 -10 -110Z',t.lining,t.edge,1.1);
      path(c,'M-18 -169 Q1 -151 13 -154L8 -148Q-3 -148 -20 -164Z',t.trim,t.edge,1.1);
      path(c,'M-11 -161Q-1 -145 -5 -130L-13 -119',null,t.trim,1.9);
      path(c,'M-18 -118L13 -124L12 -114L-19 -108Z',t.lining,t.edge,1.6);
      path(c,'M-19 -118L12 -124M-19 -111L12 -117',null,t.trim,1.5);
      path(c,'M-17 -109Q-17 -78 -37 -33M-13 -107Q-10 -74 -26 -34M-5 -104Q-3 -79 -4 -48 M1 -84Q4 -57 18 -36',null,t.trim,1);
      for(let j=0;j<7;j++){
        const x=-30+j*8;
        path(c,'M'+x+' -36q3 -8 8 -9q2 4 -3 8q4 -1 6 2q-6 6 -12 3Z',t.trim,t.edge,.65);
      }
      path(c,'M-60 -32Q-40 -25 -21 -29Q7 -34 38 -35L42 -22Q4 -21 -15 -19Q-37 -13 -65 -22Z',t.dark,t.trim,1.4);
      for(let i=0;i<14;i++){
        const x=-53+i*6.1, y=-25+Math.sin(i*.33)*2.8;
        path(c,'M'+x+' '+y+' l3 -3 3 2 -3 3Z',t.trim);
      }
      petals(c,-5,-137,6.5,t);petals(c,-12,-60,8,t);
      for(const [x,y,s,a] of [[-11,-95,.55,-.25],[-4,-79,.6,.1],[-22,-44,.55,-.35],[7,-49,.48,.22],[-18,-146,.45,-.5]])feather(c,x,y,s,a,t);
      piercedBorder(c,-33,-101,-51,-35,9,.35);piercedBorder(c,12,-98,28,-43,8,-.35);
      c.restore();pin(c,-6,-109,2.6);
      if(female) {
        path(c,'M-16 -119Q-5 -110 0 -97Q-7 -93 -17 -94Q-17 -105 -21 -110Z',t.lining,t.trim,1);
        for(let j=0;j<5;j++)line(c,-17+j*4,-95,-17+j*4,-89+j*.6,t.trim,.85);
      }
    });
  }
  function buildLeg(t) {
    return part(-13, -2,44,45,c=>{
      path(c,'M-7 0L8 0L6 24L10 30Q16 31 24 26Q27 27 23 32Q18 37 9 37L-9 37Q-12 35 -9 29L-7 24Z',t.dark,t.edge,2);
      path(c,'M-8 16L7 14L7 20L-8 22Z',t.trim,t.edge,.7);
      path(c,'M-9 30Q1 33 9 32Q17 32 24 27Q24 36 10 37H-10Z','#3c382d',t.edge,.9);
      path(c,'M-9 35Q15 38 23 31',null,t.trim,1);pin(c,0,5,2);
    });
  }
  function sleeve(t,lower,back) {
    const col=back?t.dark:t.mid;
    return lower?part(-19,-5,40,57,c=>{
      path(c,'M-5 -2Q-10 0 -9 9Q-9 26 -17 38Q-9 44 -4 45Q9 47 17 41Q11 25 9 6Q8 -3 -5 -2Z',col,t.edge,2);
      path(c,'M-16 34Q-1 41 15 36L17 42Q7 47 -4 46Q-13 43 -18 40Z',t.lining,t.trim,1.1);
      for(let i=0;i<5;i++)circle(c,-10+i*5.7,39+Math.sin(i*.8)*2,1,t.trim);
      petals(c,0,24,5.6,t);piercedBorder(c,-7,7,-10,32,4,.12);
      path(c,'M-3 43Q-4 47 0 49L3 51L5 50L7 45L12 48Q14 48 12 45L8 42Z',t.skin,t.edge,1);
      pin(c,0,3,2.6);
    }):part(-14,-9,33,55,c=>{
      path(c,'M-5 -5Q-14 -1 -11 10Q-7 23 -9 37Q2 41 12 34Q9 17 10 7Q8 -5 -5 -5Z',col,t.edge,2);
      path(c,'M-11 12Q0 17 11 12 M-9 34Q0 38 11 32',null,t.trim,1.4);
      feather(c,1,31,.56,.10,t);pin(c,0,0,3.2);
    });
  }
  function buildPuppet(female) {
    const t=female?costumes.maiden:costumes.scholar;
    return {t,body:buildBody(t,female),head:buildHead(t,female),leg:buildLeg(t),
      upper:sleeve(t,false,false),lower:sleeve(t,true,false),rearUpper:sleeve(t,false,true),rearLower:sleeve(t,true,true)};
  }
  function poseArm(angle, back, female) {
    const upper=clamp(angle*.72+(female?4:0)+(back?-17:0),-28,83)*RAD;
    const fore=(angle*1.13+(back?-19:1))*RAD;
    const sx=back?-13:3, sy=back?-149:-151;
    const ex=sx+Math.sin(upper)*34,ey=sy+Math.cos(upper)*34;
    return {sx,sy,ex,ey,hx:ex+Math.sin(fore)*46,hy:ey+Math.cos(fore)*46,upper,fore};
  }
  function paintArm(c,p,a,back) {
    c.save();c.translate(a.sx,a.sy);c.rotate(-a.upper);stamp(c,back?p.rearUpper:p.upper);c.restore();
    c.save();c.translate(a.ex,a.ey);c.rotate(-a.fore);stamp(c,back?p.rearLower:p.lower);c.restore();
  }
  function umbrella(c, hand, time, wind, tiltExtra=0, spread=1, height=1) {
    c.save();c.translate(hand.hx,hand.hy);c.rotate((24+wind*7+Math.sin(time*1.6)*.65+tiltExtra)*RAD);
    const lift=(height-1)*140;
    c.scale(spread,1);
    path(c,'M0 '+(-136-lift)+'V7q0 7 -6 7q-4 0 -4 -4',null,'#533c2c',4.2);
    path(c,'M1 '+(-132-lift)+'V5',null,'#b88f55',1.15);
    c.translate(0,-lift);
    path(c,'M-67 -103Q-53 -123 -24 -131Q-12 -134 0 -138Q28 -133 48 -121Q60 -114 69 -103Q58 -108 46 -100Q36 -105 22 -100Q10 -105 -1 -99Q-13 -105 -26 -99Q-38 -105 -47 -100Q-57 -106 -67 -103Z','#ab492f','#56392d',1.75);
    const panels=[[-67,-47,'#9e4930'],[-47,-26,'#bd6339'],[-26,-1,'#cf7847'],[-1,22,'#bc5b38'],[22,46,'#a34930'],[46,69,'#8d422d']];
    for(const [a,b,color] of panels){
      const ya=a===-67?-103:-100,yb=b===69?-103:-100;
      path(c,'M0 -137 Q'+(a*.74)+' -124 '+a+' '+ya+' Q'+((a+b)/2)+' -106 '+b+' '+yb+' Q'+(b*.65)+' -129 0 -137Z',color,'#80412e',.68);
      path(c,'M0 -136Q'+(a*.6)+' -129 '+a+' '+ya,null,'#e1a35e',.95);
    }
    path(c,'M-59 -108Q-4 -133 60 -108 M-61 -106Q-4 -128 61 -106',null,'#deb069',1.1);
    for(let i=-48;i<=48;i+=9){
      const y=-107-11*(1-Math.pow(i/58,2));
      circle(c,i,y,1.2,'#edbe72');
    }
    path(c,'M-3 -137l2 -6 2 -.2 2 7Z','#63472e','#533c28',.6);
    for(const x of [-65,68]){
      line(c,x,-103,x,-96,'#766044',.8);path(c,'M'+x+' -97 l-1.5 5h3Z','#b57b42');
    }
    c.restore();
  }
  function oilLamp(c, lit, time) {
    c.save();c.translate(104,534);
    const glow=.8+Math.sin(time*9.4)*.05+Math.sin(time*13.3)*.055;
    if(lit>.01){
      c.save();c.globalAlpha=lit*glow;
      c.fillStyle=radial(c,0,-91,69,[[0,'rgba(255,211,108,.8)'],[.27,'rgba(247,176,78,.38)'],[1,'rgba(253,194,100,0)']]);c.fillRect(-70,-162,140,150);
      c.restore();
    }
    path(c,'M-35 5Q-25 1 -21 -7Q-17 -13 -9 -14L-6 -47Q-12 -51 -10 -59L-7 -62H7L10 -57Q11 -50 6 -47L9 -14Q17 -13 21 -7Q25 1 35 5L37 9H-37Z','#614b34','#423e2f',2.2);
    path(c,'M-30 2Q0 -4 30 2M-19 -9Q0 -14 19 -9M-6 -43H6M-7 -52H7',null,'#b39456',1.5);
    path(c,'M-27 -73Q-14 -68 -5 -70Q8 -73 19 -83L25 -83Q18 -72 13 -66Q6 -60 -3 -60Q-17 -60 -26 -70Z','#8b6939','#4e412f',2.1);
    path(c,'M-27 -73Q-5 -66 21 -82',null,'#d6ae65',2.1);
    path(c,'M17 -80Q22 -83 22 -88',null,'#514234',2.2);
    if(lit>.035){
      c.save();c.globalAlpha=lit;c.translate(23,-85);c.rotate(Math.sin(time*6)*.07);
      path(c,'M0 1Q-6 -2 -3 -10Q1 -15 0 -22Q11 -9 5 -2Q3 1 0 1Z','#f7b453');
      path(c,'M0 0Q-2 -6 2 -12Q5 -4 2 0Z','#ffebac');c.restore();
    } else {circle(c,22,-86,1.6,'#c98549');}
    c.restore();
  }
  function rod(c,x1,y1,x2,y2,main=false) {
    line(c,x1+.55,y1+1.1,x2+1,y2+1,main?'rgba(56,52,38,.87)':'rgba(58,52,40,.82)',main?3.6:2.6);
    line(c,x1-.3,y1,x2-.35,y2,'rgba(178,152,91,.90)',main?1.1:.72);
    for(let j=1;j<=3;j++){
      const p=j/4, x=x1+(x2-x1)*p,y=y1+(y2-y1)*p;
      line(c,x-1.4,y,x+1.3,y+.6,'#635e42',1.1);
    }
  }
  function ankle(c,p,x,angle,front) {
    c.save();c.translate(x,-35);c.rotate(angle);stamp(c,p.leg);
    if(!front){c.fillStyle='rgba(69,63,48,.10)';} c.restore();
  }
  function makeFigure() {
    const hi=1.5, width=404,height=389, x=113,y=344;
    const canvas=surface(width*hi,height*hi);
    return {hi,width,height,x,y,canvas,ctx:canvas.getContext('2d')};
  }
  function animatePuppet(c,f,p,options) {
    const {x,y,scale,facing,front,back,female,step,walk,t,depth,wind,carries,bow}=options;
    const a=poseArm(front,false,female),b=poseArm(back,true,female);
    const bob=Math.sin(step)*Math.min(1,walk)*2.2+Math.sin(t*1.49+(female?4:0))*.7;
    const lean=bow+(female?.01:Math.sin(step)*walk*.029);
    const bodyY=bob-2;
    // Anchor rods to the joint world positions, including the lean of the torso.
    const world=(lx,ly)=>{
      const px=lx*Math.cos(lean)-ly*Math.sin(lean), py=lx*Math.sin(lean)+ly*Math.cos(lean);
      return {x:x+(px*facing)*scale,y:y+(bodyY+py)*scale};
    };
    const wrist=world(a.hx,a.hy), rear=world(b.hx,b.hy), root=world(-8,-132);
    c.save();c.globalAlpha=1-depth*.46;
    const tremble=Math.sin(t*7.3)*(.35+wind*.8);
    if(!female){
      rod(c,root.x,root.y,x-73*scale+tremble,600,true);
      rod(c,rear.x,rear.y,x-123*scale+tremble*2,600);
      rod(c,wrist.x,wrist.y,x+121*scale-tremble,600);
    }else{
      c.globalAlpha*=.74;
      rod(c,root.x,root.y,x+71*scale,600,true);rod(c,rear.x,rear.y,x+115*scale,600);
      rod(c,wrist.x,wrist.y,x-97*scale,600);
    }
    c.restore();
    const fc=f.ctx;fc.setTransform(1,0,0,1,0,0);fc.clearRect(0,0,f.canvas.width,f.canvas.height);
    fc.setTransform(f.hi,0,0,f.hi,f.x*f.hi,(f.y+bodyY)*f.hi);
    fc.rotate(lean);fc.lineCap='round';fc.lineJoin='round';
    if(carries)umbrella(fc,a,t,wind,options.umbrellaTilt||0,options.umbrellaSpread||1,options.umbrellaHeight||1);
    paintArm(fc,p,b,true);
    ankle(fc,p,-13,(-.10+Math.sin(step)*.39*walk),false);
    ankle(fc,p,5,.13-Math.sin(step)*.46*walk,true);
    stamp(fc,p.body);
    fc.save();fc.translate(-6,-160);fc.rotate(-lean*.35+Math.sin(t*1.15+(female?3:0))*.012);fc.translate(6,160);
    stamp(fc,p.head);fc.restore();
    paintArm(fc,p,a,false);
    pin(fc,a.hx,a.hy,1.6);
    c.save();c.translate(x,y);c.scale(facing*scale,scale);
    if(depth>.025){c.globalAlpha=1-depth*.49;c.filter='blur('+(depth*3.5).toFixed(2)+'px)';}
    c.drawImage(f.canvas,-f.x,-f.y,f.width,f.height);c.restore();
  }
  function moteLayer(c,t,strength,lit) {
    c.save();
    if(lit>.02){
      c.globalAlpha=lit*.65;
      for(let i=0;i<20;i++){
        const x=102+((i*169.3+t*(4+i%3))%970),y=83+((i*79.1+t*2.1)%344);
        circle(c,x,y,.65+(i%4)*.20,'rgba(255,230,162,.65)');
      }
    }
    c.globalAlpha=.11+strength*.68;c.lineCap='round';
    for(let i=0;i<23;i++){
      const x=28+((i*97.1-t*(167+strength*290))%1120+1120)%1120;
      const y=72+(i*67.32+t*(9+strength*2))%382;
      const length=10+strength*(18+i%6*6);
      line(c,x,y,x-length,y+4+strength*2,'#eef0c6',.64+strength*.52);
    }
    if(strength>.35){
      c.globalAlpha=strength*.72;
      for(let i=0;i<7;i++) {
        const x=30+((i*235-t*(126+strength*130))%1120+1120)%1120,y=110+(i*67+Math.sin(t*1.7+i)*29)%340;
        c.save();c.translate(x,y);c.rotate(Math.sin(t*3+i)*.77-.35);
        path(c,'M-6 -1Q-1 -5 6 0Q2 4 -6 -1Z','#657a54');c.restore();
      }
    }
    c.restore();
  }
  function footMark(c, t, x) {
    const y=deckY(x)-1;
    c.save();c.translate(x,y);c.globalAlpha=.55+Math.sin(t*2.5)*.15;
    c.strokeStyle='#d4a246';c.lineWidth=1.5;c.beginPath();c.ellipse(0,0,18,3.6,-.05,0,TAU);c.stroke();
    path(c,'M-9 -4l4 -3h10l4 3',null,'#f2d083',1.5);c.restore();
  }
  function butterfly(c,x,y,t) {
    c.save();c.translate(x,y);c.rotate(Math.sin(t)*.3);c.scale(.48+.46*Math.abs(Math.sin(t*5)),1);
    path(c,'M0 0Q-13 -14 -12 -3Q-10 3 -3 2Q-9 6 -5 8Q-1 8 0 2Q2 9 6 6Q8 3 3 1Q14 0 14 -8Q12 -14 0 0Z','#c88841','#6d6140',.8);
    line(c,0,-2,0,4,'#484a38',.9);c.restore();
  }
  class ShadowStage {
    constructor(canvas) {
      this.canvas=canvas;this.g=canvas.getContext('2d',{alpha:false});
      this.sky=surface();drawSky(this.sky.getContext('2d'));
      this.middle=surface();bridge(this.middle.getContext('2d'));
      this.screen=surface();
      const fg=this.screen.getContext('2d');willow(fg);
      reeds(fg,31,576,1.12);reeds(fg,1176,576,1.18,true);
      fg.fillStyle=radial(fg,605,269,657,[[0,'rgba(65,51,30,0)'],[.63,'rgba(65,51,30,0)'],[.9,'rgba(56,47,30,.12)'],[1,'rgba(44,39,29,.28)']]);fg.fillRect(0,0,W,H);
      frame(fg);
      this.left=buildPuppet(false);this.right=buildPuppet(true);this.figure=makeFigure();
      this.lastTime=null;this.light=0;this.step=0;this.walk=0;this.npcGive=0;this.share=0;
      this.motion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    }
    draw(state={},timeSeconds) {
      const t=Number.isFinite(timeSeconds)?timeSeconds:performance.now()/1000;
      const dt=this.lastTime===null?.016:clamp(t-this.lastTime,0,.08);this.lastTime=t;
      const phase=state.phase||'backstage',inactive=phase==='backstage',wind=Number(state.windStrength)||0;
      this.light+=(Number(!inactive)-this.light)*(1-Math.exp(-dt*2.5));
      const depth=clamp(Number(state.depth)||0,0,1),speed=Number(state.speed)||0;
      this.walk+=(Math.min(1,Math.abs(speed)*9)-this.walk)*(1-Math.exp(-dt*13));
      this.step+=dt*(2+this.walk*10);
      const reduced=this.motion?.matches;
      const clock=reduced?0:t;
      const cssWidth=this.canvas.clientWidth||W,cssHeight=this.canvas.clientHeight||cssWidth*H/W;
      const density=Math.min(window.devicePixelRatio||1,2,1600/cssWidth);
      const pw=Math.max(1,Math.round(cssWidth*density)),ph=Math.max(1,Math.round(cssHeight*density));
      if(this.canvas.width!==pw||this.canvas.height!==ph){this.canvas.width=pw;this.canvas.height=ph;}
      const c=this.g;c.setTransform(pw/W,0,0,ph/H,0,0);
      c.lineJoin='round';c.lineCap='round';c.save();
      // A brief push through the lit screen keeps the carved wooden frame fixed around the action.
      const age=state.phaseTime||0;
      if(!reduced&&phase==='approach'&&age<1){
        const push=.055*Math.sin(Math.PI*age);c.translate(W*.50,H*.53);c.scale(1+push,1+push);c.translate(-W*.50,-H*.53);
      }
      c.drawImage(this.sky,0,0);
      const loc=Number.isFinite(state.x)?state.x:.30;
      const scroll=(loc-.30)*16+depth*2.8;
      if(scroll>.2){c.drawImage(this.sky,-scroll*.42,0,W+scroll*.48,H);}
      if(this.light>.01){c.save();c.globalAlpha=this.light*.65;
        c.fillStyle=radial(c,603,285,480,[[0,'rgba(255,222,150,.5)'],[1,'rgba(255,222,150,0)']]);c.fillRect(0,0,W,H);c.restore();}
      c.drawImage(this.middle,-scroll*.34,0,W+scroll*.51,H);
      if(phase==='approach')footMark(c,clock,.55*W);
      if(wind>.05){c.fillStyle='rgba(61,91,95,'+(wind*.18).toFixed(3)+')';c.fillRect(0,0,W,H);}
      moteLayer(c,clock,wind,this.light);
      const gotUmbrella=['choice','encore','ending'].includes(phase);
      this.npcGive+=(Number(gotUmbrella)-this.npcGive)*(1-Math.exp(-dt*4.7));
      const shared=phase==='ending'&&state.ending==='together';
      // On the new ending both live handle angles draw the pair under the same canopy.
      // The unaltered ending turns the receiver toward the far end of the bridge.
      const sharing=phase==='encore'
        ? .48*clamp((88-state.front)/40,0,1)+.52*clamp((state.back-52)/28,0,1)
        : Number(shared);
      const formerShare=this.share;
      this.share+=(sharing-this.share)*(1-Math.exp(-dt*8));
      const leaving=phase==='ending'&&state.ending==='farewell';
      const u=leaving?clamp((age-.34)/3.2,0,1):0;
      const depart=u*u*(3-2*u);
      const turn=leaving?clamp(age/.65,0,1):0;
      const npcFacing=-Math.cos(Math.PI*turn);
      const nearX=loc*W+12*this.share,npcX=W*(.70-.064*this.share+.109*depart);
      const npcWalk=Math.max(2.7*u*(1-u),dt>0?Math.min(.55,Math.abs(this.share-formerShare)/dt):0);
      // Two rods on the arms and one on the chest remain visible through the projection.
      animatePuppet(c,this.figure,this.right,{x:npcX,y:deckY(npcX),scale:1.06-.1*depart,facing:npcFacing,
        front:31+this.npcGive*37-12*this.share+Math.sin(clock*1.2)*2.2,back:16+10*this.npcGive+23*this.share,
        female:true,step:clock*8.7,walk:npcWalk,t:clock,depth:.095*depart,wind,carries:gotUmbrella,
        umbrellaTilt:-32*this.share,umbrellaSpread:1+.27*this.share,umbrellaHeight:1+.49*this.share,
        bow:.015+this.npcGive*.021});
      animatePuppet(c,this.figure,this.left,{x:nearX,y:deckY(nearX)+depth*2,scale:1.08*(1+depth*.22),facing:1,
        front:Number.isFinite(state.front)?state.front:16,back:Number.isFinite(state.back)?state.back:10,
        female:false,step:this.step,walk:this.walk,t:clock,depth,wind,carries:!gotUmbrella,bow:shared?.035:0});
      if(shared){
        for(let i=0;i<2;i++)butterfly(c,729+Math.sin(clock*.65+i)*45,190+Math.cos(clock*.9+i*2)*15,clock+i);
      }
      oilLamp(c,.06+this.light*.94,clock);
      c.save();c.translate(80,54);c.rotate(Math.sin(clock*1.11)*(.012+wind*.14));lantern(c,0,37,.85);c.restore();
      c.save();c.translate(1139,59);c.rotate(Math.sin(clock*1.28+.6)*(.012+wind*.15));lantern(c,0,37,.75);c.restore();
      c.restore();
      c.drawImage(this.screen,0,0);
    }
  }
  window.ShadowStage=ShadowStage;
})();
