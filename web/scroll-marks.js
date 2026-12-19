// Gold-leaf silhouettes on the seven clickable seals. Paths use a common
// 48-unit die, so keyboard focus, artwork and pointer regions share a centre.
const red='#a13019', ink='#452616', ivory='#fff2ca';
const seals=[
  // ferry
  ['M-21 4Q-15 20 10 13Q17 10 22 2Q16 7 -21 4Z',
    'M-15 2Q-15 -16 -2 -16Q10 -16 10 2M-10 2Q-10 -14 -2 -16M-20 16Q-13 14 -4 17T17 16M14 -7V3M9 -7H19'],
  // lotus
  ['M0 7Q-11 -4 0 -20Q11 -4 0 7ZM-4 10Q-19 6 -18 -10Q-8 -9 -4 10ZM4 10Q19 6 18 -10Q8 -9 4 10Z',
    'M-20 3Q-15 14 0 14Q15 14 20 3M-10 18H10'],
  // leaf fan
  ['M-15 10Q-26 -1 -13 -11L-8 -11L-9 -15Q3 -22 19 -15Q14 7 5 10L4 6L1 12Q-8 17 -15 10Z',
    'M-17 18Q-9 4 12 -10'],
  // butterflies
  ['M-3 -1C-18 -24 -28 -9 -12 2Q-25 17 -10 14Q-3 11 -3 -1ZM3 -1C18 -24 28 -9 12 2Q25 17 10 14Q3 11 3 -1Z',
    'M0 11V-5Q0 -13 -6 -16M0 -5Q0 -13 6 -16'],
  // zheng
  ['M-19 -10Q-13 -7 -14 10L-19 12Q-24 -1 -19 -10ZM19 -10Q13 -7 14 10L19 12Q24 -1 19 -10Z',
    'M-16 -7H16M-16 -2H16M-16 3H16M-16 8H16M-9 -10L-4 11M3 -10L8 11'],
  // persimmons
  ['M-16 -1C-30 19 -5 22 0 8Q5 -4 -16 -1ZM8 -10C-2 2 16 10 20 0Q22 -11 8 -10Z',
    'M-19 -15Q5 -10 15 -17M-4 -13L-10 1M9 -14L12 -8M-16 -5L-10 -1L-4 -3'],
  // umbrella
  ['M-21 1Q-16 -14 0 -14Q16 -14 21 1Q10 -2 0 2Q-10 -2 -21 1Z',
    'M0 -18V11Q0 21 8 14']
].map(parts=>parts.map(part=>new Path2D(part)));
const kai='"Theatre Kai",KaiTi,STKaiti,serif';
function disc(c,r,ink,edge,w){
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=ink;c.fill();
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke();}
}
// Short broken contours and dry corners give the seals the quality of
// impressions from the same stone. No extra plate is placed over the scene.
const stone=new Path2D('M-24 -22L-20 -25 L-3 -24L7 -25L22 -24L25 -21L24 -8L25 2L24 21L21 24L-4 25L-21 24L-25 21L-24 5L-25 -14Z');
const border=new Path2D('M-20 -17L-20 -20L8 -21M12 -21L20 -20L21 -4M21 0L20 20L-11 20M-14 21L-20 21L-21 11L-20 5L-21 -13');
export function landmark(c,i,x,y,t,hot,lit){
  c.save();c.translate(x,y);c.lineCap='round';c.lineJoin='round';
  const s=hot?1.04+.03*Math.sin(t*2):.77;
  c.scale(s,s);c.rotate(Math.sin(26*i+2)*.071);
  c.shadowColor='#45201170';c.shadowBlur=3;c.shadowOffsetY=1.5;
  c.globalAlpha=hot?1:.91;
  c.fillStyle=hot?red:'#f8e3b4';c.strokeStyle=hot?ivory:'#8a301b';c.lineWidth=1.7;c.fill(stone);c.stroke(stone);
  c.shadowColor='transparent';c.strokeStyle=hot?'#ffc984':'#ac4927';c.lineWidth=1.2;c.stroke(border);
  c.scale(.79,.79);
  const [fill,detail]=seals[i];
  c.fillStyle=hot?ivory:red;c.fill(fill);
  c.lineWidth=2.7;c.strokeStyle=hot?ivory:red;c.stroke(detail);
  c.strokeStyle=hot?red:ivory;c.lineWidth=1.6;
  if(i===2)c.stroke(new Path2D('M-14 10Q-4 0 13 -11M-8 5L-10 -4M-2 1L9 1M4 -5L3 -12'));
  if(i===6)c.stroke(new Path2D('M-10 2Q-8 -11 0 -14Q8 -11 10 2'));
  if(i===3)for(const d of [-1,1]){c.save();c.translate(d*11,-3);disc(c,2.8,hot?red:ivory);c.restore();}
  if(lit){
    c.translate(28,-26);disc(c,11,'#bc3318',ivory,1.5);
    c.strokeStyle=ivory;c.lineWidth=2.3;c.stroke(new Path2D('M-5 0L-1 4L6 -4'));
  }
  c.restore();
}
const wash=new Path2D('M-105 -19L-49 -22L-66 -24L63 -23L97 -20L85 -18L110 -15L100 -8L112 -10L101 -3L108 4L95 13L110 13L88 19L95 21L24 22L55 24L-96 21L-86 18L-109 14L-104 8L-111 5L-102 2L-109 -2L-98 -8L-114 -9L-92 -16Z');
function swipe(c,x,y,w,h,dye){
  c.save();c.translate(x,y);c.scale(w/204,h/44);
  c.fillStyle=dye;c.globalAlpha=.93;c.fill(wash);
  for(let i=0;i<11;i++){
    c.globalAlpha=.33+.3*Math.cos(i*16);c.fillRect(-98-15*Math.sin(i*24),-22+i*4.3,200+22*Math.sin(i*64),.9);
  }
  c.restore();
}
export function plaque(c,x,y,w,txt,en,main=false){
  c.save();c.translate(x,y);
  swipe(c,0,0,w,main?43:39,main?'#f9e9c1':'#7a2619');
  c.fillStyle=main?ink:ivory;c.textAlign='center';c.textBaseline='middle';
  c.font=en?'600 19px Georgia,serif':('bold '+(main?27:23)+'px '+kai);
  c.fillText(txt,0,1,w-19);
  if(main){
    c.fillStyle=red;c.beginPath();c.moveTo(-w*.46,21);c.quadraticCurveTo(0,16,w*.5,20);
    c.lineTo(w*.26,21);c.quadraticCurveTo(0,19,-w*.42,22);c.fill();
  }
  c.restore();
}
export function selector(c,dir,hot){
  c.save();c.translate(800+dir*132,516);c.scale(dir,1);
  c.shadowColor='#32140570';c.shadowBlur=3;c.shadowOffsetY=1;
  c.fillStyle=hot?'#9d2915':'#ffedc4';c.strokeStyle=hot?'#ffedc4':'#5c2d1a';c.lineWidth=1.85;
  const p=new Path2D('M-9 -15Q-1 -13 12 -1Q0 11 -10 15L1 0Z');
  c.fill(p);c.stroke(p);c.restore();
}
