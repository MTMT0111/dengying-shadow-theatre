export const ink='#513822', gold='#dfaa59', cream='#ffe9b1', jade='#488a79', red='#ac513c';
export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const toward=(n,to,k)=>n<to?Math.min(n+k,to):Math.max(n-k,to);
export const pt=(x,y)=>({x,y});
export function path(c,points,fill,stroke=ink,width=2,close=true){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  if(close)c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
export function line(c,x,y,bx,by,color=ink,w=3){path(c,[[x,y],[bx,by]],null,color,w,false);}
export function curve(c,a,b,d,e,color,w=2){
  c.beginPath();c.moveTo(...a);c.bezierCurveTo(...b,...d,...e);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
export function oval(c,x,y,rx,ry,fill,stroke=null,w=2){
  c.beginPath();c.ellipse(x,y,Math.max(.05,rx),Math.max(.05,ry),0,0,2*Math.PI);
  if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke();}
}
export function light(c,x,y,r,time,color=gold){
  c.save();c.translate(x,y);c.rotate(time*.36);c.strokeStyle=color;c.lineWidth=2.5;
  const s=r+3*Math.sin(time*3);
  for(let i=0;i<3;i++){c.beginPath();c.arc(0,0,s,i*2.094+.13,i*2.094+.81);c.stroke();}
  c.restore();
}
export function glint(c,x,y,r=6,color=cream){path(c,[[x,y-r*1.6],[x+r*.5,y],[x,y+r*1.6],[x-r*.5,y]],color,null);}
export function ring(c,x,y,t){
  const ry=17+5*Math.cos(t*6);oval(c,x,y,25,ry,null,ink,7);oval(c,x,y,25,ry,null,gold,4);
  curve(c,[x-14,y+10],[x-22,y+21],[x-29,y+4],[x-40,y+16],red,3);
}
export function stick(c,h,face,arc){
  const dx=Math.cos(arc)*face,dy=Math.sin(arc);
  line(c,h.x-45*dx,h.y-45*dy,h.x+151*dx,h.y+151*dy,ink,8);
  line(c,h.x-45*dx,h.y-45*dy,h.x+151*dx,h.y+151*dy,red,5);
  line(c,h.x+126*dx,h.y+126*dy,h.x+151*dx,h.y+151*dy,gold,7);
  line(c,h.x-45*dx,h.y-45*dy,h.x-29*dx,h.y-29*dy,gold,7);
}
export function leaf(c,x,y,s=1,d=1,color=jade){
  path(c,[[x,y],[x+d*12*s,y-12*s],[x+d*26*s,y-15*s],[x+d*18*s,y-3*s]],color,ink,1.2);
}
export function willow(c,x,y,d=1,s=1){
  curve(c,[x,y],[x+6*s*d,y-21*s],[x+16*s*d,y-59*s],[x+43*s*d,y-68*s],ink,3);
  for(let i=0;i<5;i++)leaf(c,x+d*i*7*s,y-(16+10*i)*s,.67*s,d*(i%2?1:-1));
}
export function fan(c,x,y,face=1,s=1){
  c.save();c.translate(x,y);c.scale(face*s,s);
  path(c,[[0,0],[-30,-46],[-20,-70],[2,-88],[30,-86],[55,-71],[54,-43]],jade,ink,2.8);
  for(let i=-2;i<=2;i++)line(c,0,0,9+i*16,-77+4*Math.abs(i),gold,1.6);c.restore();
}
export function umbrella(c,x,y,d=1,s=1){
  const a=x+d*26,top=y-124*s,w=106*s;
  line(c,x,y,a,top-25*s,ink,5);line(c,x,y,a,top-25*s,gold,2.1);
  c.beginPath();c.moveTo(a-w,top+12*s);c.quadraticCurveTo(a-26*s,top-21*s,a,top-34*s);
  c.quadraticCurveTo(a+68*s,top-7*s,a+w,top+12*s);
  for(let i=3;i>=-3;i--){const l=a+i*w/3,r=l-w/3;if(i>-3)c.quadraticCurveTo((l+r)/2,top+4*s,r,top+12*s);}
  c.fillStyle='#daaa65';c.fill();c.lineWidth=2.6;c.strokeStyle=ink;c.stroke();
  for(let i=-2;i<=2;i++)line(c,a,top-32*s,a+i*w*.33,top+10*s,'#a47447',1.6);
}
export function butterfly(c,x,y,s,dye,time){
  const w=(.52+.48*Math.abs(Math.sin(time*5)))*28*s;
  for(const d of [-1,1]){
    path(c,[[x,y],[x+d*w*.46,y-16*s],[x+d*w,y-21*s],[x+d*w*.94,y-4*s],
      [x+d*w*.48,y+3*s],[x+d*w*.38,y+14*s],[x,y+4*s]],dye,ink,1.8);
    line(c,x,y,x+d*w*.73,y-12*s,cream,1.3);oval(c,x+d*w*.52,y-6*s,2.3*s,2*s,gold);
  }line(c,x,y-4*s,x,y+8*s,ink,1.8);
}
export function book(c,x,y,s=1){
  path(c,[[x-41*s,y-13*s],[x-6*s,y-8*s],[x,y-4*s],[x+37*s,y-16*s],
    [x+35*s,y+9*s],[x+2*s,y+15*s],[x-39*s,y+9*s]],'#f4dcb0',ink,2);
  line(c,x,y-4*s,x+2*s,y+14*s,ink,2);
  for(let i=0;i<3;i++)line(c,x-(27-7*i)*s,y-4*s,x-(26-7*i)*s,y+5*s,'#987953',1);
}
export function lantern(c,x,y,s=1,t=0){
  const w=24*s;oval(c,x,y+3*s,w*1.32,w*1.42,'#e2a158',ink,2.6);
  for(const d of [-1,1])curve(c,[x+d*11*s,y-26*s],[x+d*26*s,y-6*s],[x+d*21*s,y+24*s],[x+d*7*s,y+31*s],'#9d573b',2);
  line(c,x-14*s,y-26*s,x+14*s,y-26*s,ink,5);line(c,x-13*s,y+31*s,x+13*s,y+31*s,ink,5);
  oval(c,x,y-33*s,8*s,8*s,null,ink,2.3);line(c,x,y+32*s,x+Math.sin(t*2)*3,y+46*s,red,2);
  glint(c,x,y,6*s,cream);
}
export function coin(c,x,y,s=1,phase=1,marks=3){
  const w=(.23+.77*Math.abs(Math.cos((1-phase)*3.14)))*28*s,h=28*s;
  oval(c,x,y,w,h,'#b18a50',ink,3);oval(c,x,y,w*.8,h*.78,null,cream,2);
  path(c,[[x-w*.2,y-h*.19],[x+w*.21,y-h*.19],[x+w*.21,y+h*.19],[x-w*.20,y+h*.19]],ink,null);
  for(let i=0;i<marks;i++){const a=-.90+i*.52;line(c,x+w*.82*Math.cos(a),y+h*.82*Math.sin(a),x+w*1.05*Math.cos(a),y+h*1.05*Math.sin(a),cream,3);}
  curve(c,[x,y+h],[x-19*s,y+h+21*s],[x+20*s,y+h+26*s],[x+4*s,y+h+50*s],'#436d7a',3);
}
export function token(c,x,y,id,s=1){
  if(id===0){coin(c,x,y,s,.98,3);return;}
  c.save();c.translate(x,y);c.scale(s,s);
  if(id===1){
    path(c,[[-25,-18],[-3,-27],[21,-18],[24,16],[2,28],[-22,18]],jade,ink,3);
    oval(c,0,0,13,13,null,cream,2);glint(c,0,0,7,cream);
    curve(c,[2,27],[10,36],[-10,42],[0,49],red,3);
  }else{
    path(c,[[-15,20],[24,-27],[30,-22],[-6,25],[-18,28]],gold,ink,2.5);
    for(let i=0;i<3;i++)oval(c,22+i*4,-25-i%2*6,5,5,i%2?cream:red,ink,1);
  }c.restore();
}
export function directions(c,x,y,dx,dy,t){
  const n=Math.hypot(dx,dy)||1,d=18+28*(.5+.5*Math.sin(t*2.2));
  const a=x+dx/n*d,b=y+dy/n*d;
  line(c,x,y,a,b,'#f4d993',2);line(c,a,b,a-dx/n*10-dy/n*6,b-dy/n*10+dx/n*6,'#f4d993',2);
  line(c,a,b,a-dx/n*10+dy/n*6,b-dy/n*10-dx/n*6,'#f4d993',2);
}
