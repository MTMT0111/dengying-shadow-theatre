import {Stage, actionKeys} from './theatre-base.js';
import {pt, clamp, glint, line, oval, light} from './theatre-ink.js';
import {sceneLight} from './story-light.js';
import {isEn} from './lang.js';

// Each blossom is tied to the same two neighbours for the entire act.
// Only their seats change. The ends are pinned to the puppets' front hands.
const sets = [
  {seats:[[650,238],[650,558],[950,238],[950,558]], order:[0,3,1,2],
    line:['平贵，我的信，你可收到？','Pinggui, did my letter reach you?']},
  {seats:[[598,284],[598,567],[800,179],[800,643],[1002,284],[1002,567]], order:[0,3,5,2,1,4],
    line:['这袖口的针脚……是你。','Those stitches on your cuff… It’s you.']},
  {seats:[[563,298],[563,549],[712,169],[712,627],[888,169],[888,627],[1037,298],[1037,549]],order:[0,3,5,6,1,4,2,7],
    line:['十八年了。这回，换你听我说。','Eighteen years. This time, listen to me.']}
];
const portrait=matchMedia('(orientation: portrait) and (pointer: coarse)');
// On a phone the flowers hang above the actors. This affine projection
// preserves every crossing and seat index if the phone rotates mid-move.
const project=p=>portrait.matches?pt(800+(p.x-800)*.82,70+p.y*.67):p;
const unproject=p=>portrait.matches?pt(800+(p.x-800)/.82,(p.y-70)/.67):p;
const ends=[pt(464,487),pt(1136,487)];
const mix=(a,b,k)=>a+(b-a)*k;
function ease(k){k=clamp(k,0,1);return k*k*(3-2*k);}
const lerp=(a,b,k)=>pt(mix(a.x,b.x,k),mix(a.y,b.y,k));
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y);
function crossings(points) {
  const hits=[], red=new Set();
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1];
    for(let j=i+2;j<points.length-1;j++){
      const c=points[j],d=points[j+1];
      const p=cross(c,d,a), q=cross(c,d,b);
      if(p*q>=0 || cross(a,b,c)*cross(a,b,d)>=0)continue;
      red.add(i);red.add(j);hits.push(lerp(a,b,p/(p-q)));
    }
  }
  return {hits,red};
}
function swap(list,a,b){
  const next=list.slice();[next[a],next[b]]=[list[b],list[a]];return next;
}
// Two orderly rows can be interleaved without crossing. Choose a shortest
// sequence of swaps to one of those paths. Minimising just the number of red
// segments can trap the third puzzle in a cycle after a player's free moves.
function routes(n){
  const result=[];
  function weave(row,top,bottom){
    if(row.length===n)result.push(row);
    if(top<n)weave([...row,top],top+2,bottom);
    if(bottom<n)weave([...row,bottom],top,bottom+2);
  }
  weave([],0,1);
  return result;
}
function distance(order,goal){
  const work=order.slice();
  let swaps=0;
  for(let i=0;i<goal.length;i++)if(work[i]!==goal[i]){
    const j=work.indexOf(goal[i]);
    work[j]=work[i];work[i]=goal[i];swaps++;
  }
  return swaps;
}
function suggest(order,seats){
  let best=Infinity, pair;
  const goals=routes(order.length);
  for(let a=0;a<order.length;a++)for(let b=a+1;b<order.length;b++){
    const next=swap(order,a,b);
    const hits=crossings([ends[0],...next.map(i=>seats[i]),ends[1]]).hits.length;
    if(!hits)return [order[a],order[b]];
    const steps=Math.min(...goals.map(goal=>distance(next,goal)));
    const score=steps*100+hits;
    if(score<best){best=score;pair=[order[a],order[b]];}
  }
  return pair;
}

const petal=new Path2D('M0 0 C-5 -8 -20 -18 -16 -32 Q-13 -46 0 -40 Q13 -46 16 -32 C20 -18 5 -8 0 0 Z');
const cut=new Path2D('M0 -9 Q-10 -17 -9 -30 Q-9 -36 -3 -32 Q1 -24 0 -9 Z');
const dyes=[['#942318','#dd4230'],['#17484c','#308379'],['#763046','#c35a60'],['#773119','#d27621']];
function bloom(c,p,i,bright,t){
  c.save();c.translate(p.x,p.y);c.rotate(i*.84+.055*Math.sin(t*1.4+i));
  const [edge,fill]=dyes[i%4];
  const grad=c.createRadialGradient(0,0,2,0,0,44);
  grad.addColorStop(0,edge);grad.addColorStop(.72,fill);grad.addColorStop(1,edge);
  for(let k=0;k<5;k++){
    c.rotate(2*Math.PI/5);
    c.lineWidth=6;c.strokeStyle='#57251b';c.stroke(petal);
    c.lineWidth=2.8;c.strokeStyle=bright?'#ffffcf':'#ffc978';c.stroke(petal);
    c.fillStyle=grad;c.fill(petal);
    c.fillStyle=bright?'#ffffd8':'#ffe4a6';c.fill(cut);
    c.save();c.scale(-.75,.89);c.fill(cut);c.restore();
    oval(c,0,-35,2.2,2.2,'#ffe18d');
    oval(c,0,-17,2.6,5,edge);
  }
  oval(c,0,0,11,11,'#ffdd88','#652c15',2.5);
  oval(c,0,0,5,5,edge);glint(c,0,0,3,'#fffad9');
  c.restore();
}
function thread(c,a,b,tangled){
  line(c,a.x,a.y,b.x,b.y,'#4e1a0fe0',9);
  line(c,a.x,a.y,b.x,b.y,tangled?'#cb241e':'#f3b64b',6);
  line(c,a.x,a.y-1.4,b.x,b.y-1.4,tangled?'#ff7352':'#fff6bb',1.9);
}
function caption(c,words,alpha){
  if(alpha<=0)return;
  c.save();c.globalAlpha=alpha;
  c.font=isEn()?'39px Georgia':'42px "Theatre Kai",KaiTi,serif';
  c.textAlign='center';c.textBaseline='middle';c.lineWidth=6;
  c.shadowBlur=8;c.shadowColor='#2c140d';c.strokeStyle='#2e1611ca';
  const y=portrait.matches?834:806, width=portrait.matches?632:840;
  if(portrait.matches)c.font=isEn()?'35px Georgia':'34px "Theatre Kai",KaiTi,serif';
  c.strokeText(words,800,y,width);c.fillStyle='#ffedbc';c.fillText(words,800,y,width);
  c.restore();
}

export class RedThread extends Stage {
  start(){
    const saved=this.api.resumeCheckpoint;
    if(saved?.key===this.id && [1,2].includes(saved.act))this.act=saved.act;
    this.api.act?.(this.act);this.begin();
  }
  begin(){
    const set=sets[this.act];
    this.seats=set.seats.map(([x,y])=>pt(x,y));
    this.order=set.order.slice();
    this.phaseTo(0,'untangle','');
    this.moves=0;this.picked=-1;this.choice=0;this.keyboard=false;
    this.hovered=-1;this.lastMove=0;this.motion=null;this.help=null;
    this.tangle=crossings(this.path);
    this.initial=this.tangle.hits.length;
    this.playerX=365;this.mateX=1235;this.walkSpeed=this.stride=0;this.sceneryPan=.5;
    this.distance=0;this.join=0;
    if(this.act)this.api.saveCheckpoint?.({version:1,key:this.id,act:this.act});
  }
  get path(){return [ends[0],...this.order.map(i=>this.seats[i]),ends[1]];}
  hit(x,y,r=73){
    let slot=-1;
    if(portrait.matches)r*=.78;
    this.seats.forEach((p,i)=>{
      const q=project(p);
      const d=Math.hypot(q.x-x,q.y-y);
      if(d<r){slot=i;r=d;}
    });
    return slot;
  }
  choose(slot){
    if(slot<0||slot===this.picked){this.picked=-1;return;}
    if(this.picked<0){
      this.choice=this.picked=slot;
      this.sound('wood');return;
    }
    this.exchange(this.picked,slot);
  }
  exchange(a,b,from=null){
    const i=this.order.indexOf(a), j=this.order.indexOf(b);
    const old=this.tangle.hits.length;
    this.order=swap(this.order,i,j);
    this.motion={i,j,from:from||this.seats[a],to:this.seats[b],at:this.time};
    this.tangle=crossings(this.path);
    this.lastMove=this.age;this.help=null;this.picked=-1;this.choice=b;this.moves++;
    const n=this.tangle.hits.length;
    this.progress=clamp(1-n/this.initial,0,1);
    this.sound(n<old?'qin'+(n===0?3:this.act):'wood');
    if(!n){
      this.phase='reunion';this.step=1;this.age=0;this.hovered=-1;
    }
  }
  down(x,y){
    if(this.phase!=='untangle')return;
    this.keyboard=false;
    this.drag.slot=this.hit(x,y);this.hovered=-1;
  }
  moved(x,y){
    const d=this.drag;
    if(this.phase!=='untangle'||!(d?.slot>=0))return;
    if(Math.hypot(x-d.fromX,y-d.fromY)>18)d.moving=true;
    if(d.moving)this.hovered=this.hit(x,y,88);
  }
  up(x,y,d){
    if(this.phase!=='untangle')return;
    this.hovered=-1;
    const dest=this.hit(x,y,88);
    if(d.slot<0){this.picked=-1;return;}
    if(!d.moving){this.choose(d.slot);return;}
    if(dest>=0&&d.slot!==dest)this.exchange(d.slot,dest,unproject(pt(x,y)));
    else this.picked=-1;
  }
  hover(x,y){
    this.hovered=this.phase==='untangle'?this.hit(x,y):-1;
    return this.hovered>=0;
  }
  cancelAction(){this.hovered=-1;this.picked=-1;}
  edge(code){
    if(this.phase!=='untangle')return;
    this.keyboard=true;
    const n=this.seats.length;
    if(['ArrowRight','KeyD'].includes(code))this.choice=(this.choice+2)%n;
    else if(['ArrowLeft','KeyA'].includes(code))this.choice=(this.choice+n-2)%n;
    else if(['ArrowUp','ArrowDown','KeyW','KeyS'].includes(code))this.choice^=1;
    else if(actionKeys.includes(code))this.choose(this.choice);
    else if(code==='KeyL')this.picked=-1;
  }
  tick(dt){
    if(this.motion&&this.time-this.motion.at>.22)this.motion=null;
    if(this.phase==='untangle'){
      if(!this.help&&this.age-this.lastMove>9)this.help=suggest(this.order,this.seats);
      return;
    }
    const finish=this.act===2;
    this.join=ease((this.age-.44)/.94);
    const length=finish?322:132+this.act*70;
    const before=this.distance;
    this.distance=ease((this.age-.62)/(finish?1.38:1.03))*length;
    this.walkSpeed=(this.distance-before)/dt;
    this.stride=this.distance*.029;
    this.playerX=365+this.distance;this.mateX=1600-this.playerX;
    if(this.age>(finish?3.36:2.40))this.actEnd('',.62);
  }
  detail(){
    const spread=portrait.matches?185:380;
    return {cameraFull:false,cameraActor:pt(800-spread,465),cameraFocus:pt(800+spread,465),
      cameraCompanion:pt(800,450),mateX:this.mateX,stageAction:this.phase,knots:{seats:this.seats.map(project),order:this.order,
        crossings:this.tangle.hits.length,moves:this.moves,selected:this.picked,hint:this.help}};
  }
  paint(c){
    sceneLight(c,this);
    const still=this.api.reducedMotion?.matches, t=still?0:this.time;
    const voice=still?0:this.api.music?.ariaLevel||0;
    const solved=this.phase==='reunion', pull=this.join;
    const narrow=portrait.matches,hands=[];
    for(const side of [1,-1]){
      const x=narrow?800-side*(210-.39*this.distance):side>0?this.playerX:this.mateX;
      const y=narrow?766:[723,721,681][this.act], h=narrow?255:side>0?364:356;
      const front=narrow?pt(x+side*68,614+pull*10-voice*13):pt(x+side*99,487+pull*18-voice*20);
      // Carry the outer loops behind the profiles, clear of the faces.
      if(narrow)thread(c,front,lerp(project(ends[hands.length]),front,pull),false);
      oval(c,x,y,54,6,'#37180f42');
      this.renderActor(c,side>0?'hero':'partner',x,y,h,{time:t,facing:side,front,
        lean:side*(1+2*pull+voice*3),speed:this.walkSpeed*side*(narrow?.39:1),stride:this.stride,
        rear:pt(x-side*16,y-h*.5)});
      hands.push(front);
    }
    const points=this.path.map(project);
    const moving=this.drag?.moving;
    const active=moving?this.drag.slot:this.picked;
    const m=this.motion;
    if(m&&!still){
      const k=ease((this.time-m.at)/.22);
      points[m.i+1]=lerp(project(m.from),points[m.i+1],k);
      points[m.j+1]=lerp(project(m.to),points[m.j+1],k);
      points[m.j+1].y+=Math.sin(k*Math.PI)*33;
    }
    if(moving)points[this.order.indexOf(active)+1]=pt(clamp(this.drag.x,400,1200),clamp(this.drag.y,70,760));
    const tangles=moving?crossings(points):this.tangle;
    for(let k=0;k<2;k++){
      const i=k*(points.length-1);
      points[i]=lerp(points[i],hands[k],narrow?pull:1);
      if(narrow){
        oval(c,points[i].x,points[i].y,9,9,'#b62c16','#ffdf92',3);
      }
    }
    if(solved){
      for(let i=1;i<points.length-1;i++){
        const u=i/(points.length-1),p=lerp(...hands,u);
        p.y+=Math.sin(u*Math.PI)*58;
        points[i]=lerp(points[i],p,pull);
      }
    }
    for(let i=0;i<points.length-1;i++)thread(c,points[i],points[i+1],tangles.red.has(i));
    for(const hit of tangles.hits){
      const p=moving?hit:project(hit);
      oval(c,p.x,p.y,13,13,'#a51c18','#ffcc8a',2);
      glint(c,p.x,p.y,7+Math.sin(t*5),'#fff1ad');
    }
    if(moving)oval(c,project(this.seats[active]).x,project(this.seats[active]).y,37,37,'#80231a33','#ffedaa',3);
    const idle=this.help&&active<0&&!solved;
    for(let i=0;i<this.order.length;i++){
      const slot=this.order[i],p=points[i+1];
      const focus=slot===active||slot===this.hovered||this.keyboard&&slot===this.choice&&!solved;
      const hint=idle&&this.help.includes(slot);
      if(focus||hint){
        oval(c,p.x,p.y,57,57,'#3b140e6b','#fff2bf',2.7);
        light(c,p.x,p.y,63,t,'#ffec93');
      }
      const s=(focus?1.15:1)*(1-pull*.81)*(narrow?.81:1);
      c.save();c.translate(p.x,p.y);c.scale(s,s);bloom(c,pt(0,0),i,focus||hint,t);c.restore();
    }
    if(solved){
      const u=clamp((this.age-.22)/1.14,0,1)*(points.length-1),a=Math.min(points.length-2,Math.floor(u));
      const p=lerp(points[a],points[a+1],u-a);
      if(!still&&this.age<1.5)glint(c,p.x,p.y,15,'#fff9b1');
      caption(c,sets[this.act].line[isEn()?1:0],ease((this.age-.27)/.42));
    }else if(!this.moves||idle){
      const prompt=this.keyboard?['方向键选花 · 回车交换','Arrows to move · Enter to swap']:['交换花结，解开红线','Swap flowers to untangle the thread'];
      caption(c,prompt[isEn()?1:0],moving?0:1);
    }
  }
}
