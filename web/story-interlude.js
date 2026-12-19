// Miniature actions live inside the current set, with the same clock, camera and sound bus.
import {clamp, pt, line, oval, curve, leaf, glint, light} from './theatre-ink.js';
import {BridgeRain} from './bridge-rain.js';
import {silkWings} from './story-garden.js';
import {isEn} from './lang.js';

const {sin, cos, PI}=Math;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const cream='#ffebb6', gilt='#f1bd66', sepia='#552f1d';
const skip=pt(1072,116);
const pins=[[704,302],[856,335],[742,414],[896,451],[704,532],[856,564]].map(([x,y])=>pt(x,y));
const blooms=[320,561,293,485];
const titles={
  wjiapo:['循光缝袖','Trace the stitches'],
  liangzhu:['按住上飞 · 松开下落','Hold to rise · release to dip']
};
export function atInterlude(id,act,node,to){
  return id==='wjiapo' && act===1 && to==='identify' ||
    id==='liangzhu' && act===2 && to==='sky' ||
    id==='baishe' && act===1 && to==='@end';
}
function halo(c,x,y,r,colour){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,colour);g.addColorStop(1,'#ffad2900');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
const outerPetal=new Path2D('M0 -2 Q-18 -7 -16 -26 C-17 -35 -8 -42 -2 -34 Q2 -45 12 -37 Q21 -24 12 -12 Q7 -6 0 -2Z');
const petals=[['#b24535','#ffb176'],['#a23755','#ffbea9'],['#995912','#ffdc7c'],['#8a486f','#f7bdd0']];
function flower(c,x,y,s,bright,kind=0){
  c.save();c.translate(x,y);c.scale(s,s);
  const [edge,center]=bright?petals[kind]:['#984532','#ffcf92'];
  for(let i=0;i<6;i++){
    c.rotate(PI/3);
    c.fillStyle=edge;c.strokeStyle=sepia;c.lineWidth=1.55;
    c.fill(outerPetal);c.stroke(outerPetal);
    c.save();c.scale(.79,.87);
    c.fillStyle=center;c.fill(outerPetal);
    c.strokeStyle=cream;c.stroke(outerPetal);
    for(let k=-1;k<=1;k++)
      curve(c,[0,-4],[k*3,-11],[k*11,-18],[k*9,-28],edge,1.35);
    c.restore();
  }
  c.rotate(.73);
  for(let i=0;i<5;i++){
    c.rotate(PI*.4);oval(c,0,-11,7,11,edge,cream,1.65);
    oval(c,0,-15,2.4,3.8,gilt);
  }
  oval(c,0,0,7,7,gilt,sepia,1.6);glint(c,0,0,5,cream);c.restore();
}
function thread(c,a,x,y,u){
  const drape=Math.min(21,Math.abs(y-a.y)*.3)*(1-u);
  for (const [width,color,d] of [[8,'#612114',1],[6,'#ca361a',0],[1.6,'#ffbb65',-1.6]]){
    curve(c,[a.x,a.y+d],[a.x*.7+x*.3,a.y+d+drape],[a.x*.4+x*.6,y+d+drape],[x,y+d],color,width);
  }
}
function cloth(c,side,d){
  c.save();c.translate(side*d,0);
  const edge=[[796,226],[827,273],[778,318],[796,350],[766,386],[827,431],[781,479],[821,507],[798,558],[826,601],[799,636]];
  const x=800+side*260;
  const shape=new Path2D();
  shape.moveTo(x,238);shape.lineTo(800+side*150,221);
  for(const p of edge)shape.lineTo(...p);
  shape.lineTo(800+side*165,647);shape.lineTo(x,622);shape.closePath();
  c.shadowColor='#301911aa';c.shadowBlur=15;
  const silk=c.createLinearGradient(x,0,800,0);
  for(const [u,col] of [[0,'#16293b'],[.14,'#305475'],[.37,'#2a4761'],[.55,'#406982'],[.84,'#274563'],[1,'#162e44']])silk.addColorStop(u,col);
  c.fillStyle=silk;c.fill(shape);c.shadowBlur=0;
  c.strokeStyle='#d2ab6f';c.lineWidth=3;c.stroke(shape);
  c.clip(shape);
  for(let i=0;i<61;i++){
    line(c,x,220+i*7,800-side*40,223+i*7,'#b7e3ff1b',1.3);
    line(c,x-side*i*5,215,x-side*i*5,650,'#bfd8ee14',1);
  }
  c.save();c.globalAlpha=.25;
  for(let i=0;i<21;i++){
    const px=x-side*(112+i*83%151),py=234+((i*117)%390);
    curve(c,[px-16,py],[px-8,py+8],[px+9,py+8],[px+16,py],'#c4d9bc',1.4);
    curve(c,[px-16,py],[px-6,py-8],[px+6,py-8],[px+16,py],'#f4d185',1.3);
    glint(c,px,py,4,'#e7c778');
  }
  c.restore();
  for(let i=0;i<6;i++)line(c,x-i*side*6,210,x-i*side*6,655,i%2?'#b0804a':'#fff1b4',1.9);
  for(let i=0;i<4;i++){
    const a=x-side*68,y=286+94*i;
    curve(c,[a,y-66],[a+side*87,y-26],[a-side*74,y+13],[a,y+49],'#91ab8e',3);
    leaf(c,a,y-18,.94,side,'#ada775');leaf(c,a,y+18,.71,-side,'#cab579');
    flower(c,a,y,.48,i%2);
  }
  c.setLineDash([7,6]);c.beginPath();
  for(const [a,y] of edge)c.lineTo(a+side*9,y);
  c.strokeStyle='#b2d3db';c.lineWidth=2;c.stroke();c.restore();
}
function label(c,txt,x,y){
  c.save();c.font=(isEn()?'bold 25px Georgia':'bold 31px "Theatre Kai",KaiTi,serif');
  c.textAlign='center';c.textBaseline='middle';
  c.lineWidth=5;c.strokeStyle='#331b14d9';c.strokeText(txt,x,y,450);
  c.fillStyle=cream;c.fillText(txt,x,y,450);c.restore();
}
export class StoryInterlude{
  constructor(id,destination,sound){
    this.id=id;this.destination=destination;this.sound=sound;
    this.seam=id==='wjiapo';this.fly=id==='liangzhu';
    if(id==='baishe')this.rain=new BridgeRain();
    this.total=this.seam?pins.length:4;
    this.time=this.count=this.attempt=0;this.hitAt=-3;
    this.started=false;this.exit=null;this.held=false;
    this.cursor=pt(800,687);this.pull=0;
    this.x=this.aimX=800;this.y=453;this.vy=0;
    this.travel=0;this.misses=0;
  }
  get target(){
    if(this.count===this.total)return null;
    if(this.seam){
      const p=pins[this.count];return pt(p.x+this.offset(p),p.y);
    }
    if(this.fly)return pt(1076-this.travel*176,blooms[this.count]);
    return this.rain.target(this);
  }
  offset(p){return Math.sign(p.x-800)*23*(1-this.pull);}
  key(key){
    if(key==='Space'||key==='KeyL'){this.exit=0;return;}
    if(this.exit!==null)return;
    if(this.seam){
      if(!['ArrowRight','ArrowLeft','KeyA','KeyD'].includes(key))return;
      const dir=key==='ArrowRight'||key==='KeyD'?1:-1;
      if(dir===Math.sign(this.target.x-800))this.score();
    }else if(this.fly){
      if(['KeyJ','KeyW','ArrowUp','Enter'].includes(key)){this.started=true;this.vy=-165;}
    }else if(['KeyJ','Enter','ArrowUp'].includes(key)&&this.count===2){
      this.rain.steer(this,800);
    }else if(['KeyA','KeyD','ArrowRight','ArrowLeft'].includes(key)){
      this.aimX=(key==='KeyA'||key==='ArrowLeft')?675:925;
    }
  }
  press(x,y){
    if(Math.hypot(x-skip.x,y-skip.y)<53){this.exit=0;return;}
    this.held=true;
    if(this.fly){this.started=true;this.vy=-165;}
    this.aim(x,y);
  }
  release(){this.held=false;}
  aim(x,y){
    if(!this.held||this.exit!==null)return;
    if(this.seam){
      const a=this.cursor,b=this.target,dx=x-a.x,dy=y-a.y;
      const k=clamp(((b.x-a.x)*dx+(b.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
      if(Math.hypot(b.x-a.x-k*dx,b.y-a.y-k*dy)<37)this.score();
      this.cursor=pt(clamp(x,530,1070),clamp(y,188,715));
    }else if(this.rain)this.rain.steer(this,x);
  }
  score(){
    this.hitAt=this.time;
    this.hit=this.target;
    this.sound(this.seam?'wood':this.fly?'qin'+this.count:'guard');
    this.count++;this.travel=0;this.misses=0;
    if(this.count===this.total){this.exit=1;this.held=false;}
  }
  tick(dt,held){
    this.time+=dt;
    this.pull+=(this.count/this.total-this.pull)*(1-Math.exp(-dt*9));
    if(this.exit!==null){this.exit-=dt;return this.exit<=0;}
    if(this.seam)return;
    const v=this.target;
    if(this.fly){
      if(!this.started)return;
      const up=this.held||['KeyJ','KeyW','ArrowUp','Enter'].some(k=>held.has(k));
      this.vy+=((up?-232:211)-this.vy)*(1-Math.exp(-dt*6.8));
      this.y=clamp(this.y+this.vy*dt,207,654);
      this.travel+=dt;
      if(Math.abs(v.x-687)<72&&Math.abs(v.y-this.y)<71+this.misses*14)this.score();
      else if(v.x<535){this.travel=0;this.misses=Math.min(this.misses+1,4);}
    }else this.rain.tick(this,dt);
  }
  detail(){
    return {cameraFull:false,cameraActor:pt(615,430),cameraFocus:pt(985,440),cameraCompanion:pt(800,400),
      interlude:{kind:this.id,count:this.count,total:this.total,target:this.target,skip,
        shared:this.rain?.joined,preview:this.destination===null,y:this.y,x:this.x,started:this.started,misses:this.misses}};
  }
  paint(c,scene){
    c.save();
    c.fillStyle=this.seam?'#1c0f16a1':this.fly?'#3318114a':'#13324664';
    c.fillRect(0,0,1600,900);
    const t=reduce.matches?0:this.time;
    if(this.seam){
      // The two actors hold their sides of the torn sleeve while the seam closes.
      const narrow=c.canvas.width/c.getTransform().a<1080;
      if(narrow)this.stitches(c,t);
      for(const side of [-1,1]){
        const x=800+side*((narrow?233:420)-23*this.pull);
        const needle=this.count===this.total?0:4*sin(t*2.3);
        scene.renderActor(c,side<0?'hero':'partner',x,narrow?856:702,narrow?210:364,{
          time:scene.time,facing:-side,lean:-side*(5+2*this.pull),
          front:pt(x-side*(narrow?70:163),(narrow?717:511)+needle),alpha:.97});
      }
      if(!narrow)this.stitches(c,t);
    }
    else if(this.fly)this.butterflies(c,t);
    else this.rain.paint(c,t,scene,this,label);
    const age=this.time-this.hitAt;
    if(this.hit&&age<.64&&!reduce.matches){
      c.save();c.globalAlpha=1-age/.64;
      for(let i=0;i<12;i++){
        const r=(i%2?91:135)*age;
        glint(c,this.hit.x+r*cos(i*.52),this.hit.y+r*sin(i*.52)+age*age*81,6,gilt);
      }
      c.restore();
    }
    if(this.exit===null){
      if(!this.rain&&(!this.count||this.misses))label(c,titles[this.id][isEn()?1:0],800,116);
      oval(c,skip.x,skip.y,33,33,'#401b17cc',gilt,2);
      for(const u of [1058,1071]){
        line(c,u,104,u+13,116,cream,4);line(c,u+13,116,u,128,cream,4);
      }
    }
    if(!this.seam)for(let j=0;j<4;j++){
      const x=731+j*46;
      oval(c,x,765,12,12,'#573027d9',cream,2);
      if(j<this.count){if(this.fly)flower(c,x,765,.36,true,j);else glint(c,x,765,6,cream);}
    }
    c.restore();
  }
  stitches(c,t){
    for(const side of [-1,1])cloth(c,side,23*(1-this.pull));
    let a=pt(795,243);
    pins.forEach((p,i)=>{
      const x=p.x+this.offset(p), y=p.y;
      oval(c,x,y,8,8,'#122532',i===this.count?gilt:'#a6b3b7',2);
      if(i>=this.count)return;
      thread(c,a,x,y,i===this.count-1?clamp((this.time-this.hitAt)*4,0,1):1);
      a=pt(x,y);
    });
    const next=this.target;
    if(!next){
      const f=reduce.matches?1:clamp((this.time-this.hitAt)*2.6,0,1);
      halo(c,800,435,136*f+2,'#fed7968e');
      flower(c,800,435,.81*f,true);return;
    }
    const b=this.held?this.cursor:pt(next.x+sin(t*3)*7,next.y+8);
    curve(c,[a.x,a.y],[a.x+24,a.y+48],[b.x-47,b.y+77],[b.x,b.y],'#fc7440',5);
    halo(c,next.x,next.y,80,'#ffd26dbd');light(c,next.x,next.y,33,t,cream);
    glint(c,next.x,next.y,13,cream);
    const end=b.x+Math.sign(b.x-800)*73;
    line(c,end,b.y-41,b.x,b.y,'#092941',6);
    line(c,end,b.y-41,b.x,b.y,'#fffbdb',3);
    oval(c,end,b.y-41,5,4,sepia,cream,2);
    if(this.time-this.hitAt>6)label(c,isEn()?'←  Left   ·   Right  →':'←  左针    右针  →',800,720);
  }
  butterflies(c,t){
    const b=this.target;
    const x=687+(!b?240*(1-this.exit):0),y=this.y-(!b?110*(1-this.exit):0);
    if(b){
      halo(c,b.x,b.y,112,'#ffec97fb');
      c.save();c.translate(b.x,b.y);c.rotate(sin(t*2)*.18-.4);
      for(let k=0;k<5;k++){
        c.rotate(PI*.4);leaf(c,0,26,1.44,1,'#597452');
        curve(c,[0,27],[17,30],[47,22],[56,11],'#e4c76b',1.8);
      }
      flower(c,0,0,1.22,true,this.count);
      c.restore();light(c,b.x,b.y,61,t,cream);
    }
    if(!reduce.matches)for(let i=0;i<28;i++){
      const u=(t*.34+i*.421)%1;
      glint(c,x-230*u,y+sin(13*u+i)*37-this.vy*u*.36,5*(1-u),cream);
    }
    for(const j of [-1,1]){
      const u=x+32*j,v=y+j*25+7*sin(t*3+j);
      halo(c,u,v,88,'#ffeda4d0');
      silkWings(c,u,v,1.13,.8+j*.16+this.vy*.001,j===1,.48+.52*Math.abs(cos(t*8+j)));
    }
  }
}
