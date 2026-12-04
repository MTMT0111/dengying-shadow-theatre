import {Stage, floor, horizontal, vertical} from './theatre-base.js';
import {clamp,toward,pt,path,oval,line,curve,book,willow,leaf,umbrella,butterfly,light,glint,directions,gold,ink,cream,jade,red} from './theatre-ink.js';

const action = key => ['KeyJ','Space','Enter','NumpadEnter'].includes(key);
const mark = (kind,x,y,id=kind) => ({kind,x,y,id});
const dist = (x,y,p) => Math.hypot(x-p.x,(y-p.y)*1.3);
const leaves = [mark('page',706,674,'page0'),mark('page',1390,622,'page1'),mark('page',1060,731,'page2')];
const flowers = [mark('bloom',995,499,'bloom0'),mark('bloom',543,371,'bloom1'),mark('bloom',1270,311,'bloom2'),mark('bloom',1770,420,'bloom3')];
const shoals = [{x:930,y:645},{x:1210,y:719},{x:1510,y:621}];
const shelters = [mark('willow',723,649,'haven0'),mark('shelter',1250,716,'haven1'),mark('willow',1720,651,'haven2')];
const branch = (key,x,y) => mark(key,x,y,'branch-'+key);

function sheet(c,x,y,i,t,s=1){
  c.save();c.translate(x,y);c.rotate(.08*Math.sin(t*2+i));c.scale(s,s);
  const lift=3*Math.sin(t*2+i);
  path(c,[[-24,-16],[-1,-18],[27,-13+lift],[22,15],[0,13],[-23,16]],'#f2ddb2',ink,2);
  curve(c,[-19,-12],[-9,-9],[6,-15],[23,-9+lift],'#bba075',1);
  for(let j=0;j<4;j++)line(c,-13+j*8,-7,-14+j*8,5-j%2*3,'#796344',1.4);
  if(i%2===0)oval(c,13,7,3,3,red);else glint(c,13,5,3,jade);
  c.restore();
}
function tassel(c,x,y,t,d=1){
  curve(c,[x,y],[x+d*14,y-15],[x+d*36,y+15],[x+d*49,y+4],red,3.7);
  for(let j=0;j<4;j++)curve(c,[x+d*45,y+5],[x+d*48,y+13],[x+d*(52+j),y+8],[x+d*(57+j),y+17+Math.sin(t*3+j)*2],red,1.3);
}
function blossom(c,x,y,s=1,color='#c98076'){
  for(let i=0;i<5;i++){const a=i*Math.PI*.4-.4;oval(c,x+Math.cos(a)*6*s,y+Math.sin(a)*6*s,5*s,5*s,color,ink,.9);}
  oval(c,x,y,3*s,3*s,gold);
}
function sprig(c,x,y,s=1){
  curve(c,[x,y],[x+3*s,y-14*s],[x-7*s,y-35*s],[x+10*s,y-54*s],ink,2.7);
  leaf(c,x,y-14*s,.60*s,1);leaf(c,x+1*s,y-29*s,.54*s,-1);blossom(c,x+10*s,y-54*s,s);
}
function post(c,x,y){
  path(c,[[x-6,y],[x-6,y-58],[x-9,y-63],[x,y-69],[x+8,y-63],[x+6,y-57],[x+6,y]],'#846447',ink,2);
  for(let j=0;j<3;j++)line(c,x-7,y-54+j*4,x+8,y-56+j*4,gold,2.3);
  curve(c,[x-5,y-49],[x-22,y-45],[x-13,y-19],[x-32,y-11],ink,2.6);
}
function desk(c,x,y){
  path(c,[[x-85,y-96],[x+72,y-96],[x+87,y-89],[x+73,y-83],[x-82,y-83]],'#8f5437',ink,2.8);
  for(const d of [-1,1]){line(c,x+d*62,y-82,x+d*65,y-2,ink,8);curve(c,[x+d*69,y-80],[x+d*27,y-50],[x+d*52,y-87],[x+d*34,y-83],gold,2);}
  book(c,x,y-99,1);oval(c,x+48,y-102,8,4,ink);
}
function closedUmbrella(c,x,y,d=1,s=1){
  c.save();c.translate(x,y);c.scale(d*s,s);c.rotate(.28);
  line(c,0,15,0,-95,ink,4.2);
  path(c,[[0,-89],[-12,-20],[-7,-10],[0,-16],[8,-10],[14,-21]],'#d7a752',ink,2.3);
  line(c,0,-84,3,-14,'#e7c584',1.8);line(c,-8,-31,9,-31,red,3);
  curve(c,[0,10],[0,28],[12,25],[12,15],ink,2.7);c.restore();
}
function stand(c,x,y){
  for(const d of [-1,1])line(c,x+d*37,y,x+d*34,y-96,ink,5);
  line(c,x-48,y-88,x+48,y-88,ink,5);closedUmbrella(c,x-9,y-35,1,.77);closedUmbrella(c,x+19,y-35,1,.76);
}
function oar(c,x,y,lean){
  const dx=lean*48;
  line(c,x-dx,y-128,x+dx*.45,y-13,ink,5);
  path(c,[[x+dx*.21-2,y-39],[x+dx*.29+4,y-37],[x+dx*.62+4,y-9],[x+dx*.57-2,y-6]],'#ac8351',ink,1.4);
}
function buckle(c,x,y,t){
  oval(c,x,y,8,10,null,ink,3.7);oval(c,x,y,8,10,null,gold,2);
  tassel(c,x+3,y+7,t);glint(c,x-4,y-7,3,cream);
}
function stone(c,x,y,lit=false,s=1){
  path(c,[[x-47*s,y+4],[x-32*s,y-8*s],[x-3*s,y-12*s],[x+39*s,y-7*s],[x+50*s,y+2],[x+28*s,y+8*s],[x-26*s,y+9*s]],lit?'#a7b492':'#829589',ink,1.9);
  curve(c,[x-30*s,y-5*s],[x-5*s,y-10*s],[x+8*s,y-9*s],[x+28*s,y-6*s],lit?cream:'#bad0b4',1.4);
}
function footFlower(c,x,y,i){
  curve(c,[x,y+25],[x-6,y+3],[x+4,y-10],[x,y-2],jade,2);leaf(c,x,y+15,.45,-1);
  blossom(c,x,y,1.1,i%2?'#cd98a0':'#d8b774');
}
function smallShrine(c,x,y){
  stone(c,x,y,false,1.28);path(c,[[x-29,y-4],[x-24,y-63],[x-18,y-74],[x+17,y-74],[x+25,y-63],[x+29,y-4]],'#788c79',ink,2);
  curve(c,[x-14,y-57],[x+6,y-68],[x-8,y-36],[x+12,y-31],'#aeae83',2);
  sprig(c,x-37,y, .70);willow(c,x+24,y-1,1,.49);
}
function drawObject(c,t,x,y,time){
  switch(t.kind){
  case 'page': sheet(c,x,y-37+Math.sin(time*2+t.x)*5,Number(t.id.slice(-1)),time,1.09);break;
  case 'desk':desk(c,x,y);break;
  case 'willow':willow(c,x-10,y-16,1,1.03);break;
  case 'flower':sprig(c,x-4,y-.5,1.15);break;
  case 'stone':stone(c,x,y);break;
  case 'grave':smallShrine(c,x,y);break;
  case 'bloom':footFlower(c,x,y,Number(t.id.slice(-1)));break;
  case 'rack':stand(c,x,y);break;
  case 'oar':oar(c,x,y,.77);break;
  case 'buckle':buckle(c,x,y-43,time);break;
  case 'moor':post(c,x,y);break;
  case 'shelter':post(c,x-24,y);willow(c,x+24,y-9,1,.8);break;
  case 'silk':tassel(c,x-20,y-46,time);break;
  default:break;
  }
}
const heights={page:38,desk:101,willow:61,flower:56,stone:11,grave:57,bloom:3,rack:62,buckle:42,moor:59,shelter:63,silk:47,mate:162,boat:71,gate:66,oar:79};

class Scene extends Stage{
  reset(x,y,mateX,mateY){
    this.playerX=x;this.feet=y;this.mate=pt(mateX,mateY);this.face=1;this.slowCamera=0;this.walkSpeed=0;
    this.stride=0;this.mateStride=0;this.mateSpeed=0;this.targets=[];this.goalPoint=null;this.queued=null;
    this.gesture=null;this.burst=null;this.actClock=0;
    this.step=-1;this.flight=false;this.score=this.score||{actions:0,strokes:0,landings:0};
  }
  phaseAt(name,targets){
    this.phaseTo(this.step+1,name,'');this.goalPoint=null;this.goal=null;this.queued=null;
    this.targets=targets;this.refreshFocus();
  }
  foot(){return pt(this.playerX,this.feet);}
  nearest(p=this.foot()){
    return this.targets.reduce((best,t)=>!best||dist(p.x,p.y,t)<dist(p.x,p.y,best)?t:best,null);
  }
  refreshFocus(){
    const t=this.gesture?.anchor||this.queued||this.nearest();
    if(t)this.focus=pt(t.x,t.y-(heights[t.kind]??45));
  }
  near(t){
    const rx=this.flight?78:112,ry=this.flight?69:51;
    const a=this.assisted?1.42:1;return Math.abs(this.playerX-t.x)<rx*a&&Math.abs(this.feet-t.y)<ry*a;
  }
  pulse(p,sound='light'){
    this.burst={x:p.x,y:p.y,age:0};if(sound)this.sound(sound);
  }
  edge(code){
    if(!action(code)||this.transition)return;
    this.score.actions++;this.perform();
  }
  perform(){
    if(this.gesture)return;
    if(this.specialAction?.())return;
    const t=this.nearest();if(!t)return;
    if(this.near(t)){this.goalPoint=null;this.queued=null;this.use(t);}
    else {this.flash=.6;this.refreshFocus();}
  }
  down(x,y){
    if(this.gesture)return;
    y-=this.planeOffset;
    if(this.specialTouch?.(x,y))return;
    const wx=x+this.slowCamera;
    let hit=null,best=Infinity;
    for(const t of this.targets){
      const dy=Math.min(Math.abs(t.y-y),Math.abs(t.y-(heights[t.kind]||45)-y));
      const d=Math.hypot(wx-t.x,dy*.8);
      if(Math.abs(wx-t.x)<145&&dy<(this.flight?88:136)&&d<best){best=d;hit=t;}
    }
    if(hit){this.queued=hit;this.goalPoint=pt(hit.x,hit.y);if(this.near(hit)){this.score.actions++;this.queued=null;this.goalPoint=null;this.use(hit);}}
    else {this.queued=null;this.goalPoint=pt(clamp(wx,170,1920),clamp(y,this.flight?226:612,this.flight?670:739));}
  }
  moved(x,y,dx,dy){
    if(this.gesture)this.trace(dx,dy,1/60,true);
  }
  cancelAction(){this.goalPoint=null;this.queued=null;this.heldTouch=false;}
  moveFeet(dt,held,speed=214){
    let dx=horizontal(held),dy=vertical(held);
    if(dx||dy){this.goalPoint=null;this.queued=null;}
    else if(this.goalPoint){
      const x=this.goalPoint.x-this.playerX,y=this.goalPoint.y-this.feet;
      if(Math.hypot(x,y)<4)this.goalPoint=null;
      else {const d=Math.hypot(x,y);dx=x/d;dy=y/d;}
    }
    const mag=Math.max(1,Math.hypot(dx,dy));dx/=mag;dy/=mag;
    const ox=this.playerX,oy=this.feet;
    this.playerX=clamp(this.playerX+dx*speed*dt,165,1950);
    this.feet=clamp(this.feet+dy*(this.flight?speed:speed*.78)*dt,this.flight?216:610,this.flight?675:742);
    this.walkSpeed=(this.playerX-ox)/dt;this.stride+=Math.hypot(this.playerX-ox,this.feet-oy)*.030;
    if(Math.abs(dx)>.14)this.face=Math.sign(dx);
    if(this.queued&&this.near(this.queued)){
      const t=this.queued;this.goalPoint=null;this.queued=null;this.score.actions++;this.use(t);
    }
  }
  moveMate(dt,target,speed=215){
    const d=Math.hypot(target.x-this.mate.x,target.y-this.mate.y),walk=Math.min(d,speed*dt);
    this.mateSpeed=walk/dt;
    if(d>.01){this.mate.x+=(target.x-this.mate.x)*walk/d;this.mate.y+=(target.y-this.mate.y)*walk/d;this.mateStride+=walk*.030;}
  }
  startTrace(t,steps,done){
    this.goalPoint=null;this.queued=null;this.gesture={anchor:t,steps,n:0,f:0,done};
    this.walkSpeed=0;this.face=this.playerX>t.x?-1:1;this.sound('wood');
  }
  trace(dx,dy,dt,pointer=false){
    const g=this.gesture;if(!g)return;
    const [vx,vy,distance]=g.steps[g.n];const aligned=dx*vx+dy*vy;
    if(aligned<=0)return;
    g.f=clamp(g.f+aligned*(pointer?1:138*dt)/distance,0,1);this.progress=(g.n+g.f)/g.steps.length;
    if(g.f>=.999){
      g.n++;g.f=0;this.score.strokes++;this.sound(g.n%2?'qin1':'light');
      if(g.n>=g.steps.length){this.gesture=null;g.done();}
    }
  }
  tick(dt,held){
    this.actClock+=dt;if(this.burst){this.burst.age+=dt;if(this.burst.age>.72)this.burst=null;}
    if(this.gesture)this.trace(horizontal(held),vertical(held),dt);
    else this.advance(dt,held);
    this.slowCamera=toward(this.slowCamera,clamp(this.playerX-720,0,440),Math.max(450,Math.abs(this.walkSpeed)+43)*dt);
    this.refreshFocus();
  }
  actor(c,who,w,y,opts={}){
    const player=who==='hero',x=this.screen(w);
    const facing=opts.facing??(player?this.face:(this.playerX<w?-1:1));
    const h=(player?322:308)*(.90+(y-610)*.00072);
    const stride=player?this.stride:this.mateStride,speed=player?this.walkSpeed:this.mateSpeed;
    const wave=Math.sin(stride)*Math.min(1,Math.abs(speed)/170);
    const target=opts.hand||pt(x+facing*(73+15*wave),y-h*.53+4*wave);
    oval(c,x,y+2,30,3.4,'#432b222d');
    const rig=this.api.puppet?.(c,this.id,who,x,y,h,{facing,front:target,rear:pt(x-facing*13,y-h*.52),
      stride,speed,alpha:opts.alpha??1,lean:opts.lean??clamp(speed*.009,-3,3),time:this.time});
    return rig?.front||target;
  }
  drawMarks(c,skip=[]){for(const t of this.targets)if(!skip.includes(t.kind))drawObject(c,t,this.screen(t.x),t.y,this.time);}
  cues(c){
    const g=this.gesture;
    if(g){
      const [dx,dy]=g.steps[g.n],x=this.screen(g.anchor.x),y=g.anchor.y-(heights[g.anchor.kind]??70)-34;
      const a=pt(x-dx*54,y-dy*45),b=pt(x+dx*54,y+dy*45),q=pt(a.x+(b.x-a.x)*g.f,a.y+(b.y-a.y)*g.f);
      line(c,a.x,a.y,b.x,b.y,'#604f38',5);line(c,a.x,a.y,b.x,b.y,'#e6ca90',2);
      line(c,a.x,a.y,q.x,q.y,cream,4.3);glint(c,q.x,q.y,6.5);directions(c,b.x-dx*19,b.y-dy*19,dx,dy,this.time);
      return;
    }
    if(this.transition||this.done)return;
    if(this.onboard){this.sailingCue(c);return;}
    const target=this.queued||this.nearest();if(!target)return;
    for(const t of this.targets){
      const x=this.screen(t.x),y=t.y-(heights[t.kind]??45);
      if(t===target){
        if(x<65||x>1535)directions(c,x<65?96:1505,595,x<65?-1:1,0,this.time);
        else {
          light(c,x,y,19+this.flash*8,this.time,'#ffe6a4');
          if(this.near(t))glint(c,x,y,4+1.2*Math.sin(this.time*5),cream);
        }
      }else if(x>40&&x<1560)glint(c,x,y-2,4+Math.sin(this.time*3)*1.3,cream);
    }
    if(this.burst){const p=this.burst,a=1-p.age/.72;for(let i=0;i<6;i++){
      const theta=i*Math.PI/3+.2;glint(c,this.screen(p.x)+Math.cos(theta)*(12+40*(1-a)),p.y+Math.sin(theta)*(8+25*(1-a)),a*5,cream);
    }}
  }
  get planeOffset(){
    if(this.id==='baishe')return this.act===2?73:this.act===0?27:0;
    return this.act===1?52:this.act===2&&!this.flight?16:0;
  }
  paint(c){c.save();c.translate(0,this.planeOffset);this.picture(c);this.cues(c);c.restore();}
  getState(){const s=super.getState();s.focusY+=this.planeOffset;return s;}
  detail(){
    const s=this.gesture,q=this.queued||this.nearest();
    return {choices:[...(this.routes||[])],mateX:this.screen(this.mate.x),feetY:this.feet,
      task:q?{id:q.id,x:q.x,y:q.y}:null,available:this.targets.map(({id,x,y})=>({id,x,y})),
      gesture:s?{direction:s.steps[s.n].slice(0,2),part:s.n,progress:s.f}:null,
      flight:this.flight,onboard:!!this.onboard,wind:this.wind||0,umbrella:this.tilt??0,
      operations:{...this.score},...this.extra?.()};
  }
}
class Scholars extends Scene{
  begin(){
    this.routes??=[];this.petals=new Set();this.pages=new Set();this.carry='';this.tether=false;
    this.gift=this.routes[1]||'willow';this.onboard=false;
    this.reset(this.act===2?322:372,704,this.act===0?899:this.act===1?825:593,663);
    if(this.act===0)this.phaseAt('gather',leaves.slice());
    else if(this.act===1)this.phaseAt('break-willow',[mark('willow',587,626)]);
    else this.phaseAt('return-token',[mark('grave',809,663)]);
  }
  use(t){
    this.pulse(pt(t.x,t.y-(heights[t.kind]??50)),'light');
    switch(this.phase){
    case 'gather':
      this.pages.add(t.id);this.targets=this.targets.filter(p=>p!==t);this.score.landings++;
      if(!this.targets.length)this.phaseAt('match-torn-leaf',[mark('mate',1625,666)]);
      break;
    case 'match-torn-leaf':
      this.startTrace(t,[[0,-1,159],[-1,0,189]],()=>{
        this.carry='book';this.phaseAt('bind-book',[mark('desk',678,640)]);
      });
      break;
    case 'bind-book':
      this.startTrace(t,[[1,0,185],[0,1,152],[-1,0,184]],()=>{
        this.carry='book';this.phaseAt('read-together',[mark('mate',1258,705)]);
      });break;
    case 'read-together':
      this.mate=pt(t.x+105,t.y-6);this.startTrace(t,[[0,-1,125],[1,0,155]],()=>{
        this.routes[0]='book';this.actEnd('',1.02);
      });break;
    case 'break-willow':
      this.carry='willow';this.phaseAt('tie-sleeves',[mark('mate',845,702)]);
      break;
    case 'tie-sleeves':
      this.startTrace(t,[[1,0,126],[0,-1,122]],()=>{
        this.tether=true;this.crossed=[];this.phaseAt('share-steps',[mark('stone',1125,620,'stone0')]);
      });break;
    case 'share-steps':
      if(Math.hypot(this.mate.x-this.playerX,this.mate.y-this.feet)>224){this.signalling=true;return;}
      this.signalling=false;
      this.startTrace(t,[[this.crossed.length?-1:1,0,159],[0,-1,137]],()=>{
        this.crossed.push(t);
        this.phaseAt(this.crossed.length===2?'parting-gift':'share-steps',
          this.crossed.length===2?[branch('willow',1155,625),branch('flower',1690,704)]:[mark('stone',1465,722,'stone1')]);
      });break;
    case 'parting-gift':
      this.gift=t.kind;this.routes[1]=t.kind;this.carry=t.kind;
      this.phaseAt('untie',[mark('gate',1880,650)]);break;
    case 'untie':
      this.startTrace(t,[[0,1,143],[-1,0,204]],()=>{
        this.tether=false;this.carry='';this.actEnd('',1.25);
      });break;
    case 'return-token':
      this.startTrace(t,[[0,1,139],[1,0,127]],()=>{
        this.carry='';this.phaseAt('recall',[mark('silk',1260,705)]);
      });break;
    case 'recall':
      this.routes[2]='butterflies';this.flight=true;this.launched=this.actClock;
      this.playerX=t.x;this.feet=568;this.mate=pt(t.x-62,579);
      this.phaseAt('paired-flight',[flowers[0]]);break;
    case 'paired-flight':
      this.petals.add(t.id);this.score.landings++;this.sound(this.petals.size%2?'qin2':'qin3');
      if(this.petals.size===2)this.phaseAt('cross-wings',[mark('bloom',910,427,'echo')]);
      else if(this.petals.size<flowers.length)this.phaseAt('paired-flight',[flowers[this.petals.size]]);
      else this.actEnd('',1.25);break;
    case 'cross-wings':
      this.startTrace(t,[[0,-1,142],[1,0,153],[0,1,141]],()=>{
        this.phaseAt('paired-flight',[flowers[this.petals.size]]);
      });break;
    }
  }
  advance(dt,held){
    this.moveFeet(dt,held,this.flight?252:this.tether?192:222);
    if(this.flight){
      this.moveMate(dt,pt(this.playerX-57+12*Math.sin(this.time*1.7),this.feet+8+12*Math.sin(this.time*2.9)),294);
    }else if(this.tether){
      const delta=this.mate.x-this.playerX;
      const trailing=delta>25?1:delta< -25?-1:-this.face;
      this.moveMate(dt,pt(this.playerX+trailing*91,this.feet-8),this.signalling?270:181);
      if(this.signalling&&this.near(this.targets[0])&&Math.abs(delta)<180){this.signalling=false;this.use(this.targets[0]);}
    }else if(['read-together','match-torn-leaf','tie-sleeves'].includes(this.phase)){
      const t=this.targets[0];this.moveMate(dt,pt(t.x+103,t.y-2),252);
    }else if(this.act===2)this.moveMate(dt,pt(this.playerX+99,this.feet-5),189);
  }
  picture(c){
    const time=this.time,parting=this.act===1&&this.transition?1-this.transition.left/this.transition.span:0;
    const m=parting?pt(this.mate.x+parting*104,this.mate.y-parting*12):this.mate;
    if(this.act===0){
      desk(c,this.screen(678),640);
      if(this.phase==='gather')for(const [i,t] of leaves.entries())if(this.pages.has(t.id))sheet(c,this.screen(656)+i*8,540-i*2,i,time,.73);
    }
    if(this.act===1){
      for(const [x,y] of [[1125,620],[1465,722]])stone(c,this.screen(x),y,!!this.crossed?.some(s=>s.x===x));
      const gate=this.screen(1870);post(c,gate+36,650);willow(c,gate-22,654,1,.59);
    }
    if(this.act===2){
      smallShrine(c,this.screen(809),663);
      if(this.flight){
        const w=this.screen(1270);sprig(c,w,704,1.0);
        for(const t of flowers){
          const x=this.screen(t.x),y=t.y;
          if(this.petals.has(t.id)){footFlower(c,x,y,Number(t.id.slice(-1)));for(let i=0;i<4;i++)blossom(c,x+Math.cos(i*1.6)*19,y+Math.sin(i*1.6)*13,.56);}
          else if(this.targets[0]===t){for(let i=0;i<3;i++)glint(c,x-30-i*15,y+Math.sin(time*2+i)*12,3.7,cream);}
        }
      }
    }
    this.drawMarks(c,['grave','desk','stone','gate']);
    if(this.flight){
      const x=this.screen(this.playerX),mx=this.screen(m.x),f=this.transition?1-this.transition.left/this.transition.span:0;
      const emergence=clamp(this.actClock-this.launched,0,1);
      if(emergence<1){
        this.actor(c,'hero',1260,705,{alpha:1-emergence});
        this.actor(c,'partner',1354,700,{alpha:1-emergence});
      }
      if(!this.transition){
        curve(c,[mx,m.y],[mx+8,m.y+19],[x-22,this.feet+17],[x,this.feet],'#d2b67177',1.8);
      }
      const turn=this.phase==='cross-wings'&&this.gesture?(this.gesture.n+this.gesture.f)*Math.PI*.66:0;
      butterfly(c,x+f*83+Math.sin(turn)*29,this.feet-3*Math.sin(time*3)-f*90+Math.sin(turn*2)*19,1.46,jade,time*1.23);
      butterfly(c,mx+f*126-Math.sin(turn)*42,m.y+9-f*115-Math.sin(turn*2)*22,1.40,this.gift==='flower'?'#bc6480':red,time*1.14+.73);return;
    }
    const wx=this.screen(this.playerX),mx=this.screen(m.x),face=m.x>this.playerX?1:-1;
    let targetHand,partnerHand;
    if(this.gesture||this.phase==='read-together'){
      targetHand=pt(wx+face*84,this.feet-150-(this.gesture?.f||0)*26);
      partnerHand=pt(mx-face*87,m.y-150+4*Math.sin(time*2));
    }
    const mateHand=this.actor(c,'partner',m.x,m.y,{hand:partnerHand});
    const hand=this.actor(c,'hero',this.playerX,this.feet,{hand:targetHand});
    if(parting){
      if(this.gift==='willow')willow(c,mateHand.x,mateHand.y,-1,.63);
      else sprig(c,mateHand.x,mateHand.y,.65);
    }
    if(this.phase==='match-torn-leaf'){
      sheet(c,mateHand.x,mateHand.y,2,time,.73);
      sheet(c,hand.x,hand.y,1,time,.74);
      if(this.gesture)glint(c,(hand.x+mateHand.x)/2,(hand.y+mateHand.y)/2,5.5,cream);
    }
    if(this.tether){
      const dx=mateHand.x-hand.x,stretch=Math.min(Math.abs(dx)/220,1);
      curve(c,[hand.x,hand.y],[hand.x+dx*.30,hand.y+37*(1-stretch)],[mateHand.x-dx*.3,mateHand.y+42*(1-stretch)],[mateHand.x,mateHand.y],red,3.2);
      if(stretch>.80)glint(c,(hand.x+mateHand.x)/2,(hand.y+mateHand.y)/2+6,5.4,cream);
    }
    if(this.carry==='book')book(c,hand.x,hand.y,.63);
    else if(this.carry==='willow')willow(c,hand.x,hand.y,-face,.63);
    else if(this.carry==='flower')sprig(c,hand.x,hand.y,.61);
    else if(this.phase==='gather'&&this.pages.size)sheet(c,hand.x,hand.y,0,time,.66);
    if(this.act===2&&!this.flight){
      if(this.gift==='flower')sprig(c,hand.x,hand.y,.63);else willow(c,hand.x,hand.y,face,.59);
      if(this.phase==='recall')butterfly(c,this.screen(1260),624+8*Math.sin(time*2),.8,jade,time);
    }
  }
}
class Lake extends Scene{
  begin(){
    this.routes??=[];this.onboard=false;this.tilt=0;this.wind=0;this.heldTouch=false;this.folded=false;
    this.reset(this.act===1?356:330,700,this.act===2?661:910,671);
    this.nextShoal=0;this.havens=0;this.covered=0;this.splashes=[];
    if(this.act===0)this.phaseAt('meet-at-pier',[mark('mate',800,668)]);
    else if(this.act===1){this.boatX=590;this.boatY=694;this.phaseAt('fetch-oar',[mark('oar',1100,634)]);}
    else {this.wind=-1;this.phaseAt('share-canopy',[mark('mate',563,677)]);}
  }
  use(t){
    this.pulse(pt(t.x,t.y-(heights[t.kind]??54)),'water');
    switch(this.phase){
    case 'meet-at-pier':
      this.phaseAt('find-umbrella',[mark('rack',426,621)]);break;
    case 'find-umbrella':
      this.folded=true;this.phaseAt('catch-clasp',[mark('buckle',1345,728)]);break;
    case 'catch-clasp':
      this.startTrace(t,[[0,-1,151],[-1,0,185]],()=>{
        this.phaseAt('lend-umbrella',[mark('mate',785,643)]);
      });break;
    case 'lend-umbrella':
      this.startTrace(t,[[0,-1,184],[1,0,156]],()=>{
        this.tilt=1;this.folded=false;this.routes[0]='lent';this.phaseAt('reach-ferry',[mark('moor',1676,701)]);
      });break;
    case 'reach-ferry':
      this.startTrace(t,[[0,1,130]],()=>this.actEnd('',1));break;
    case 'fetch-oar':
      this.phaseAt('cast-off',[mark('moor',621,683)]);break;
    case 'cast-off':
      this.startTrace(t,[[-1,0,149],[0,-1,102]],()=>{
        this.onboard=true;this.playerX=this.boatX-41;this.feet=this.boatY;
        this.mate=pt(this.boatX+84,this.boatY-4);this.oarClock=.8;this.power=0;this.strokes=0;this.aimLane=null;
        this.phaseAt('row-between-reeds',[mark('boat',shoals[0].x,shoals[0].y)]);
      });break;
    case 'tie-boat':
      this.startTrace(t,[[0,1,131],[1,0,142]],()=>{this.routes[1]='moored';this.actEnd('',1.03);});break;
    case 'share-canopy':
      this.tilt=this.wind;this.covered=0;this.phaseAt('cross-gusts',[shelters[0]]);break;
    case 'cross-gusts':
      if(this.tilt!==this.wind){this.tilt=this.wind;this.sound('wood');return;}
      if(this.covered<.97){this.covered=Math.min(1,this.covered+.18);this.coverShelter=true;return;}
      this.havens++;this.coverShelter=false;this.covered=0;
      if(this.havens===3){this.phaseAt('give-back',[mark('mate',1478,693)]);return;}
      if(this.havens===2){
        this.phaseAt('right-canopy',[t]);this.tilt=0;
        this.startTrace(t,[[0,-1,163],[-1,0,152]],()=>{
          this.wind=-this.wind;this.tilt=this.wind;this.phaseAt('cross-gusts',[shelters[this.havens]]);
        });
      }else{this.wind=-this.wind;this.phaseAt('cross-gusts',[shelters[this.havens]]);}break;
    case 'give-back':
      this.startTrace(t,[[-1,0,161],[0,1,147]],()=>{
        this.routes[2]='returned';this.actEnd('',1.4);
      });break;
    }
  }
  specialAction(){
    if(this.onboard){if(this.oarClock>=.33)this.strokeOar();return true;}
    if(this.phase==='cross-gusts'){
      const t=this.targets[0];
      if(this.tilt!==this.wind){this.tilt=this.wind;this.pulse(pt(this.playerX,this.feet-254),'wood');return true;}
      if(this.near(t))return false;
      this.tilt=this.tilt===this.wind?0:this.wind;this.sound('wood');return true;
    }
    return false;
  }
  specialTouch(x,y){
    if(!this.onboard)return false;
    this.heldTouch=true;this.aimLane=clamp(y,618,735);
    if(this.oarClock>=.33)this.strokeOar();return true;
  }
  moved(x,y,dx,dy){
    if(this.gesture)super.moved(x,y,dx,dy);
    else if(this.onboard)this.aimLane=clamp(y,618,735);
    else super.moved(x,y,dx,dy);
  }
  up(){this.heldTouch=false;}
  strokeOar(){
    const complete=clamp(this.oarClock/.94,.36,1);
    this.power=Math.max(this.power,101*complete);this.oarClock=0;this.strokes++;
    this.sound('water');this.splashes.push({x:this.boatX+63,y:this.boatY+15,t:0});
  }
  sail(dt,held){
    this.oarClock+=dt;const canAuto=['KeyJ','Space','Enter','NumpadEnter'].some(k=>held.has(k))||this.heldTouch;
    if(canAuto&&this.oarClock>=1.21)this.strokeOar();
    const dy=vertical(held);if(dy)this.aimLane=null;
    this.boatY=toward(this.boatY,dy?this.boatY+dy*220:(this.aimLane??this.boatY),113*dt);
    this.boatY=clamp(this.boatY,618,735);
    const dx=horizontal(held),wave=shoals[this.nextShoal];
    let stride=Math.min(this.power,116*dt);this.power-=stride;
    if(dx<0)stride-=28*dt;else if(dx>0&&this.power>0)stride+=13*dt;
    const old=this.boatX;
    if(wave&&old+stride>wave.x-22){
      if(Math.abs(this.boatY-wave.y)>29)stride=Math.min(stride,Math.max(0,wave.x-22-old));
      else {this.nextShoal++;this.score.landings++;this.pulse(pt(wave.x,wave.y),'light');
        const next=shoals[this.nextShoal]||{x:1815,y:684};
        this.targets=[mark('boat',next.x,next.y)];this.refreshFocus();
        if(this.nextShoal===2){
          this.power=0;const snag=mark('boat',this.boatX+69,this.boatY);
          this.startTrace(snag,[[0,-1,152],[1,0,147]],()=>this.pulse(pt(snag.x,snag.y-32),'water'));
        }}
    }
    this.boatX=clamp(old+stride,507,1820);this.playerX=this.boatX-41;this.feet=this.boatY;
    this.walkSpeed=(this.boatX-old)*.55/dt;this.face=1;
    this.mate=pt(this.boatX+83,this.boatY-4);
    if(this.boatX>=1788&&Math.abs(this.boatY-684)<=43){
      this.onboard=false;this.heldTouch=false;this.phaseAt('tie-boat',[mark('moor',1815,684)]);
    }
  }
  advance(dt,held){
    for(const w of this.splashes)w.t+=dt;this.splashes=this.splashes.filter(w=>w.t<1.3);
    if(this.onboard){this.sail(dt,held);return;}
    const escort=['reach-ferry','cross-gusts','give-back'].includes(this.phase);
    this.moveFeet(dt,held,this.phase==='cross-gusts'?176:223);
    if(escort){
      const desired=this.phase==='give-back'?pt(1567,685):pt(this.playerX+111,this.feet-7);
      this.moveMate(dt,desired,239);
    }else if(this.phase==='lend-umbrella'){
      this.moveMate(dt,pt(891,643),194);
    }
    if(this.phase==='cross-gusts'){
      const t=this.targets[0], sheltered=this.tilt===this.wind&&Math.abs(this.mate.x-this.playerX)<157;
      if(sheltered){
        const bracing=['KeyJ','Space','Enter','NumpadEnter'].some(k=>held.has(k))||!!this.drag;
        if(Math.abs(this.walkSpeed)>8||bracing&&this.near(t))this.covered=clamp(this.covered+dt*(bracing?.64:.27),0,1);
      }else if(Math.abs(this.walkSpeed)>8)this.covered=clamp(this.covered-.08*dt,0,1);
      if(this.coverShelter&&sheltered&&this.near(t)&&this.covered>.97)this.use(t);
    }
  }
  sailingCue(c){
    const t=this.targets[0],x=this.screen(t.x),y=t.y;
    light(c,clamp(x,76,1515),y-4,19,this.time,cream);
    if(Math.abs(this.boatY-y)>24)directions(c,this.screen(this.boatX)+29,this.boatY-55,0,Math.sign(y-this.boatY),this.time);
  }
  rainLines(c,grip){
    const strong=this.act===1?.74:this.act===2?1:.28;
    const wind=this.wind||1,n=this.act?66:26;
    const coverX=grip?grip.x+this.tilt*24:0,coverY=grip?grip.y-102:0;
    for(let i=0;i<n;i++){
      const x=((i*137+this.time*wind*83+3200)%1640)-16,y=((i*139+this.time*(270+strong*66))%790)-32;
      if(grip&&this.tilt&&y>coverY&&y<floor+18&&Math.abs(x-coverX-(y-coverY)*wind*.14)<121)continue;
      line(c,x,y,x+wind*8*strong,y+13+7*strong,this.act===1?'#d5eee362':'#497b8272',1.4);
    }
  }
  river(c){
    const boatX=this.screen(this.boatX);
    const bob=Math.sin(this.time*2.1)*2;
    if(this.onboard||this.phase==='tie-boat'){
      c.save();c.translate(0,this.boatY+16);c.scale(1,.42);
      for(let i=0;i<5;i++)curve(c,[boatX-280-i*19,26+i*9],[boatX-148,17+i*7],[boatX+35,9+i*13],[boatX+169-i*9,24+i*13],'#bee2cf97',1.8);
      c.restore();
    }
    this.sprite(c,'jiehuodu-boat',boatX,this.boatY+50+bob,160);
    for(let i=0;i<shoals.length;i++){
      const s=shoals[i],x=this.screen(s.x);
      for(let j=0;j<2;j++){
        const sign=j?1:-1, y=s.y+sign*43;
        oval(c,x,y+1,21,3.6,'#b1c9aa99');
        for(let k=0;k<4;k++)curve(c,[x+k*4,y],[x+k*4,y-10],[x+k*6-3,y-22],[x+k*7-7,y-29-k%2*11],i<this.nextShoal?'#849979':'#567859',2);
        if(j)blossom(c,x+13,y-16,.70);
      }
    }
    const dock=this.screen(1815);post(c,dock+10,684);
    for(const w of this.splashes)oval(c,this.screen(w.x),w.y,8+w.t*28,2+w.t*4,null,'rgba(223,232,188,'+(.9-w.t*.62)+')',1.6);
  }
  picture(c){
    const t=this.time,m=this.mate,x=this.screen(this.playerX);
    const y=this.feet,cover=this.tilt!==0,rowing=this.onboard||this.phase==='tie-boat';
    if(this.act===0)stand(c,this.screen(426),621);
    if(this.act===1)this.river(c);
    if(this.act===2){
      for(let i=0;i<shelters.length;i++){
        const s=shelters[i],sx=this.screen(s.x);stone(c,sx,s.y,i<this.havens,.85);
        if(i<this.havens){sprig(c,sx+23,s.y-6,.57);oval(c,sx,s.y-3,16,3,null,gold,1.6);}
      }
    }
    this.drawMarks(c,['rack','boat','mate','moor']);
    if(this.act!==1&&this.targets[0]?.kind==='moor')post(c,this.screen(this.targets[0].x),this.targets[0].y);
    let front;
    if(cover||this.phase==='give-back')front=pt(x+54,y-180);
    else if(rowing)front=pt(x+61+13*Math.sin(this.oarClock*4),y-152+18*Math.sin(this.oarClock*4));
    else if(this.gesture)front=pt(x+this.face*84,y-154-this.gesture.f*28);
    const mateHand=this.actor(c,'partner',m.x,m.y,{facing:this.playerX<m.x?-1:1});
    const hand=this.actor(c,'hero',this.playerX,y,{hand:front,facing:cover?(m.x>=this.playerX?1:-1):this.face,
      lean:rowing?4*Math.sin(Math.min(this.oarClock,1)*4):undefined});
    const transfer=this.phase==='give-back'?(this.routes[2]==='returned'?1:this.gesture?clamp((this.gesture.n+this.gesture.f)*.5,0,1):0):0;
    const grip=pt(hand.x+(mateHand.x-hand.x)*transfer,hand.y+(mateHand.y-hand.y)*transfer);
    if(cover){
      c.save();c.translate(grip.x,grip.y);c.rotate(-this.tilt*.095);umbrella(c,0,0,1,1.22);c.restore();
    }else if(this.folded||this.phase==='lend-umbrella'||this.phase==='right-canopy')closedUmbrella(c,hand.x,hand.y,this.face,.93);
    if(this.phase==='cast-off')oar(c,hand.x+7,hand.y+44,.83);
    if(rowing){
      const phase=Math.min(this.oarClock??1,1.18),sweep=Math.sin(phase*2.69-.8);
      const end=pt(hand.x+58-99*sweep,hand.y+171),d=pt(end.x-hand.x,end.y-hand.y);
      line(c,hand.x-d.x*.34,hand.y-d.y*.34,end.x,end.y,ink,5);line(c,hand.x-d.x*.34-1,hand.y-d.y*.34,end.x-1,end.y,gold,2);
      line(c,end.x-d.x*.13,end.y-d.y*.13,end.x,end.y,ink,9);
      if(this.onboard&&this.oarClock>.40){
        const ripple=.5+.5*Math.sin(this.time*4.5);
        oval(c,end.x,end.y+2,8+ripple*10,2+ripple*2,null,'#dae8c697',1.8);
      }
      umbrella(c,mateHand.x,mateHand.y,1,.85);
      if(this.gesture&&this.onboard){for(let i=0;i<3;i++)willow(c,end.x-8+i*9,end.y+2,i%2?1:-1,.46);}
    }
    this.rainLines(c,cover?grip:null);
    if(this.phase==='cross-gusts'){
      const sheen=this.covered;for(let i=0;i<3;i++)if(sheen>(i+1)*.27)glint(c,hand.x+21+i*18,hand.y-144+Math.abs(i-1)*7,3,cream);
      if(!cover||this.tilt!==this.wind){
        const xx=x-67, yy=y-230;directions(c,xx,yy,this.wind,0,t);
      }
    }
  }
  extra(){return {boatX:this.boatX,boatY:this.boatY,shoal:this.nextShoal,oarReady:(this.oarClock??0)>=.5,strokes:this.strokes||0,havens:this.havens,covered:this.covered};}
}

// The public constructor remains compatible with the theatre registry.
export function Story(key,api){
  if(key==='liangzhu')return new Scholars(key,api);
  if(key==='baishe')return new Lake(key,api);
  throw new RangeError('未知折目 '+key);
}
