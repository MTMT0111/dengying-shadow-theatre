// Local moving layers registered to the original ink wash on the
// scroll. All coordinates are in the same 1600 by 900 space as its landmarks.
const {sin,cos,PI}=Math;
const TAU=2*PI;
const cycle=(n,span=1)=>(n%span+span)%span;
const clamp=x=>Math.max(0,Math.min(1,x));
function paint(c,path,ink,edge,width=1){
  if(ink){c.fillStyle=ink;c.fill(path);}
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(path);}
}
function glow(c,x,y,r,colour){
  const g=c.createRadialGradient(x,y,1,x,y,r);
  g.addColorStop(0,colour);g.addColorStop(1,'rgba(255,172,56,0)');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function stroke(c,x,y,dx,dy,ink,width){
  c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.lineWidth=width;c.strokeStyle=ink;c.stroke();
}
// A crane's shoulder leads the upstroke. The outer pinions turn after the elbow.
const body=new Path2D('M-26 -2Q-8 -9 11 -3Q23 0 29 -4Q15 10 -3 6Q-16 7 -26 -2Z');
const tail=new Path2D('M-14 -3L-35 -6L-27 -1L-34 1L-15 4Z');
const neck=new Path2D('M8 -2Q20 1 25 -4T42 -10');
function crane(c,x,y,scale,beat){
  const dark='#413329',white='#fff0ce';
  c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(-.055);
  stroke(c,-10,0,-48,1,dark,1.65);stroke(c,-16,1,-39,3,dark,1.25);
  function wing(side){
    const flap=sin(beat),tip=sin(beat-.73);
    const ex=4+side*7,ey=flap*27-8;
    const dx=-22+side*9,dy=tip*29-10;
    const wing=new Path2D();wing.moveTo(6,0);
    wing.quadraticCurveTo(ex+12,ey*.66,ex,ey);
    wing.quadraticCurveTo(ex-11,ey*.57,-19,1);wing.quadraticCurveTo(-5,6,6,0);
    paint(c,wing,side<0?'#ddbf86':white,dark,1);
    c.save();c.translate(ex,ey);
    // A single folded vane with a shared leading edge and splayed ink tips.
    const outer=new Path2D();outer.moveTo(0,0);
    outer.quadraticCurveTo(dx*.34,dy*.68,dx,dy);
    outer.quadraticCurveTo(dx*.82-4,dy*.44,-18,5);outer.quadraticCurveTo(-8,2,0,0);
    paint(c,outer,side<0?'#e4c996':white,dark,.9);
    for(let i=0;i<6;i++){
      const q=i/5;
      const rootX=dx*.77*(1-q)-14*q,rootY=dy*.81*(1-q)+q*3;
      const tx=dx-9-q*6-4*sin(PI*q),ty=dy*(1.13-q*.7)+q*5;
      const feather=new Path2D();
      feather.moveTo(rootX+2,rootY);
      feather.quadraticCurveTo(tx+6,ty-2,tx,ty);
      feather.quadraticCurveTo(tx+6,ty+5,rootX+1,rootY+3.6);
      paint(c,feather,dark);
    }
    c.restore();
  }
  wing(-1);paint(c,tail,dark);paint(c,body,white,dark);
  paint(c,neck,null,dark,3.7);paint(c,neck,null,white,1.4);
  stroke(c,42,-10,17,2,dark,1.65);
  c.fillStyle=dark;c.beginPath();c.ellipse(42,-10,4.6,2.7,0,0,TAU);c.fill();
  stroke(c,40,-12,4,0,'#b82e17',2.4);wing(1);c.restore();
}
const petal=new Path2D('M-6 0Q-3 -6 5 -3L4 -1L7 0Q1 6 -6 0Z');
function orchard(c,t,breeze){
  for(let n=0;n<32;n++){
    const a=cycle(n*.618+t*(.077+.008*(n%6))),dir=n%2?-1:1;
    const x=(dir===1?66:1473)+dir*((n*73%171)+a*107+35*sin(a*6+n))+a*55*breeze;
    const y=(dir===1?601:588)+a*(154+(n*47%103))+15*cos(a*4+n);
    c.save();c.globalAlpha*=Math.min(1,sin(a*PI)*2);c.translate(x,y);c.rotate(n+a*6);
    c.scale(.56+n%3*.21,.19+.68*Math.abs(cos(a*8+n)));
    paint(c,petal,n%3?'#ce4b37':'#ffc9a5','#942923',.74);
    stroke(c,-4,0,5,-1,'#ffe3b087',.95);c.restore();
  }
}
function sea(c,t,active){
  const swell=1+active*.7;
  glow(c,1137,184,67+9*sin(t*2.5),'rgba(255,194,91,.56)');
  for(let n=0;n<30;n++){
    const a=cycle(.731*n+t*(.16+.024*(n%3)));
    const x=1080+n*83%238-a*74;
    const y=225+(n*19%39)+14*sin(PI*a*1.3+n);
    c.save();c.globalAlpha*=sin(PI*a)*.72;
    stroke(c,x,y,15+15*sin(n+1),-2.6*cos(n+t),'#ffefbc',1.8);
    c.restore();
  }
  for(let n=0;n<35;n++){
    const a=cycle(t*.69+n*.414);
    const x=[1103,1184,1284,1346][n%4]+(n%9-4)*6*a;
    const y=222+(n%4)*3-4*a*(1-a)*(9+n%6*3)*swell;
    c.fillStyle='rgba(255,247,217,'+sin(PI*a)*.81+')';
    c.beginPath();c.arc(x,y,1.1+n%3*.55,0,TAU);c.fill();
  }

  for(let i=0;i<37;i++){
    const a=cycle(i*.618+t*(.17+i%3*.028));
    const cx=1282+(i*47%116),cy=483+a*58;
    c.save();c.globalAlpha*=.66*sin(PI*a);
    stroke(c,cx+9*sin(i+t*2),cy,7+21*sin(PI*a),0,'#fcf4c2',1.4+i%2);
    c.restore();
  }
}
// Distance along a small path sampled at constant time steps. The highlight
// accelerates where the course steepens into a fall.
const course=[[500,534],[559,554],[672,582],[700,600],[736,624],[753,635],[756,664],[781,676]];
const lower=[[824,718],[913,749],[888,772],[813,797],[822,818],[952,855],[1040,858]];
function flow(c,route,t){
  for(let j=0;j<24;j++){
    const u=cycle(t*.25+j*.618),q=u*(route.length-1),i=Math.floor(q),k=q-i;
    const [x,y]=route[i],[ex,ey]=route[i+1];
    const a=x+(ex-x)*k+sin(j*12)*11,b=y+(ey-y)*k+cos(j*17)*6;
    const d=Math.hypot(ex-x,ey-y),length=5+sin(j)*3;
    c.save();c.globalAlpha*=sin(u*PI)*.72;
    stroke(c,a,b,(ex-x)*length/d,(ey-y)*length/d,'#fdf2c8',1.55);
    c.restore();
  }
}
function flume(c,x,y,t){
  for(let n=0;n<14;n++){
    const a=cycle(t*(1.14+(n%3)*.1)+n*.62);
    const px=x+((n*17)%46)-23,py=y+26*a*a;
    stroke(c,px+a*4,py,1+a*1.5,6+3*a,'rgba(255,246,202,'+sin(a*PI)*.75+')',1+n%2);
  }
  for(let i=0;i<10;i++){
    const a=cycle(t*.96+i*.618);
    c.fillStyle='#fff3bcbd';c.beginPath();c.arc(x+(i-4.5)*(4+a*4),y+28-8*sin(a*PI)+a*5,1.7-1.1*a,0,TAU);c.fill();
  }
}
function mountain(c,t,active){
  const heat=1+active*.45;
  c.save();c.globalCompositeOperation='screen';
  for(const [x,y,r] of [[333,123,74],[355,203,86],[287,101,50]]){
    glow(c,x,y,(r+sin(t*4+x)*9)*heat,'rgba(255,97,10,.48)');
  }
  c.restore();
  for(let i=0;i<36;i++){
    const a=cycle(i*.61+t*(.24+.028*(i%5)));
    const x=328+((i*83)%103-54)+sin(t*1.65+i)*a*19-a*46,y=164+(i*71%61)-a*(142+i%9*8)*heat;
    c.save();c.translate(x,y);c.rotate(sin(a*6+i)*.74);c.globalAlpha*=sin(PI*a);
    c.fillStyle=i%2?'#ffb738':'#cb4016';c.beginPath();c.moveTo(-2,2);c.lineTo(1,-4-i%5);c.lineTo(2,2);c.lineTo(0,4);c.fill();c.restore();
  }
}
function curl(c,x,y,s,t){
  c.save();c.translate(x,y);c.scale(s,s);
  c.globalAlpha*=.46+.11*sin(t);
  c.strokeStyle='#ffefd3';c.lineWidth=2;c.lineCap='round';
  c.beginPath();c.moveTo(-82,1);c.bezierCurveTo(-49,1,-45,-16,-27,-10);
  c.bezierCurveTo(-17,-29,9,-15,1,-6);c.bezierCurveTo(-5,0,-13,-7,-7,-10);
  c.moveTo(-23,-2);c.bezierCurveTo(-3,9,12,-14,33,-2);c.bezierCurveTo(42,4,53,7,75,0);c.stroke();c.restore();
}
const carp=new Path2D('M14 0Q12 -8 2 -7Q-9 -8 -19 0Q-4 10 7 6Q14 5 14 0Z');
// Turn through the bend in the swim path without mirroring the fish mid-stroke.
function swim(c,x0,y0,rx,ry,u,scale,t){
  const x=x0+rx*sin(u), y=y0+ry*cos(u);
  const angle=Math.atan2(-ry*sin(u),rx*cos(u));
  c.save();c.translate(x,y);c.scale(scale,scale*.65);c.rotate(angle);
  c.strokeStyle='#ffedb99e';c.lineWidth=1.3;
  c.beginPath();
  for(const dir of [-1,1]){
    c.moveTo(12,dir*4);c.quadraticCurveTo(5,dir*10,-7,dir*12);
  }
  c.stroke();
  const flick=sin(t*4)*5;
  c.rotate(sin(t*2)*.11);
  c.globalAlpha*=.72;
  const caudal=new Path2D();caudal.moveTo(-13,0);caudal.quadraticCurveTo(-21,flick,-36,flick-7);
  caudal.lineTo(-30,flick);caudal.lineTo(-38,flick+6);caudal.quadraticCurveTo(-24,flick+4,-13,2);
  paint(c,caudal,'#d07740','#844225',.7);paint(c,carp,'#fff0ba','#854227',.87);
  c.fillStyle='#b23d20';c.beginPath();c.ellipse(7,-1,5.1,3.6,.35,0,TAU);c.ellipse(-6,1,3,4,.4,0,TAU);c.fill();
  stroke(c,11,-2,-.25,-.2,'#422c1d',2.3);
  for(const dir of [-1,1])stroke(c,1,dir*3,-8,dir*(6+.41*flick),'#be5529',1.6);
  c.restore();
}
// Fine hanging twigs rooted in the two willows either side of the bridge.
const blade=new Path2D('M0 0Q-4 7 1 17Q-1 12 2 7Q3 3 0 0');
const sprigs=[[1379,322,65],[1395,318,84],[1413,334,57],[1427,309,105],[1454,353,69],
  [1468,331,94],[1499,319,79],[1514,350,87],[1584,332,102],[1165,400,57],
  [1207,373,54],[1221,386,59],[1255,365,49],[1268,378,57]];
function willow(c,t,wind){
  c.save();c.globalAlpha*=.83;
  for(const [x,y,h] of sprigs){
    const phase=t*1.86+x*.017, root=cos(x)*5;
    let lastX=x,lastY=y;
    for(let n=1;n<=9;n++){
      const f=n/9,dir=n%2?1:-1;
      const arc=sin(phase-f*1.8)+.5*cos(phase*1.35-f)+wind*.34;
      const px=x+root*f+f*f*9*arc,py=y+h*f-f*f*arc*arc*1.2;
      stroke(c,lastX,lastY,px-lastX,py-lastY,'#655321',1.5-f*.85);
      c.save();c.translate(px,py);c.rotate(dir*(.47-.29*f)-.17*arc);
      c.scale(dir*(1-.58*f),(1.1-.37*f)*(h/96)**.47);
      paint(c,blade,n%3?'#9c9b39':'#636a31','#555128',.77);
      stroke(c,0,2,-.2,6,'#ebc974',.79);
      c.restore();lastX=px;lastY=py;
    }
  }
  c.restore();
}
// Small broken brush strokes move along a wet edge. Long drags send petals
// downwind on land and concentric ripples across water.
function trail(c,t,touches){
  for(const [i,p] of touches.entries()){
    const a=clamp((t-p.time)/1.18);
    const water=p.x>1130&&p.y>440&&p.y<568||Math.abs(p.x-825)<123&&p.y>721;
    c.save();c.globalAlpha*=(1-a)*.9;
    c.translate(p.x,p.y);
    if(water){
      c.strokeStyle='#fff4cc';c.lineWidth=1.6*(1-a)+.4;
      c.beginPath();c.ellipse(0,0,5+52*a,2+14*a,0,a*3,a*3+4.9);c.stroke();
    }else{
      c.translate(sin(p.x)*19*a,48*a*a-13*a);c.rotate(p.x+t*2.13);
      c.scale(1.05,.55+.4*sin(p.y+2*t));paint(c,petal,i%2?'#e7895a':'#fff0c5','#9a4d2e',.85);
      stroke(c,-4,0,8,-.5,'#b85238',.76);
    }
    c.restore();
  }
}
export function breathe(c,t,focus,wind,touches){
  c.save();c.lineCap='round';c.lineJoin='round';
  const u=t*.53;
  swim(c,1280,516,83,16,u,.83,t);
  swim(c,1290,529,98,12,u-.47,.58,t+.48);
  sea(c,t,focus===1?1:0);mountain(c,t,focus===2?1:0);
  flow(c,course,t);flow(c,lower,t-1);
  flume(c,754,635,t);flume(c,1050,843,t+.18);
  willow(c,t,wind);orchard(c,t,wind);
  for(let i=0;i<3;i++){
    curl(c,[164,1020,617][i]+sin(t*.35+i*1.94)*51,[228,551,192][i]+7*sin(t*.74+i),.86+.16*i,t+i);
  }
  const x=cycle(t*74+466,2000)-200;
  for(let i=2;i>=0;i--){
    // Dip below the inscription without crossing the proscenium.
    const y=135+36*sin(x*.006+i*.28)+i*15+5*sin(t*.79-i)+107*Math.exp(-(((x-850)/224)**2));
    crane(c,x-i*64,y,[.69,.53,.43][i],t*4.3-i*.68);
  }
  trail(c,t,touches);
  c.restore();
}

// Two pendant lamps are suspended from the outer eaves. The light follows the
// voice, while the tassel trails the body of the lantern in a softer arc.
const shade=new Path2D('M-9 -15 C-25 -11 -24 12 -9 16 Q0 19 9 16 C24 12 25 -11 9 -15 Q0 -17 -9 -15Z');
const gilding=new Path2D('M-10 -14 Q0 -12 10 -14 M-10 15 Q0 13 10 15 M-5 0 Q0 -3 0 -8 Q0 -3 5 0 Q0 3 0 8 Q0 3 -5 0 Z');
export function stageLamps(c,t,voice){
  c.save();c.lineCap='round';
  for(const [x,y,q] of [[609,378,0],[990,378,1.5]]){
    c.save();c.translate(x,y);
    c.rotate(.062*sin(t*1.84+q)+.025*sin(t*3.1+q));
    stroke(c,0,0,0,16,'#602513',1.9);
    c.translate(0,33);
    glow(c,0,0,39+voice*25,'rgba(255,184,55,'+(.39+voice*.49)+')');
    const dye=c.createRadialGradient(-2,-1,0,0,0,21);
    dye.addColorStop(0,'rgb(255,'+(211+29*voice)+','+(103+58*voice)+')');
    dye.addColorStop(.52,'#f0601d');dye.addColorStop(1,'#941d0e');
    paint(c,shade,dye,'#582113',1.45);
    for(const i of [-2,-1,1,2]){
      c.beginPath();c.moveTo(i*3,-15);c.bezierCurveTo(i*10,-8,i*10,10,i*3,15);
      c.strokeStyle='#831e0da1';c.lineWidth=.82;c.stroke();
    }
    paint(c,gilding,null,'#ffed98',1.18);
    for(const i of [-1,1]){
      stroke(c,-8,i*17,16,0,'#632310',5);
      stroke(c,-8,i*17,16,0,'#ffc153',1.8);
    }
    c.translate(0,19);c.rotate(.13*sin(t*1.84+q-1.1));
    stroke(c,0,0,0,10,'#672317',1.7);
    for(let j=-2;j<=2;j++)stroke(c,j*.58,9,j*1.17,14+cos(j)*2,j%2?'#b62510':'#e44922',1.65);
    c.fillStyle='#efb72d';c.beginPath();c.arc(0,6,2.4,0,TAU);c.fill();
    c.restore();
  }
  c.restore();
}
