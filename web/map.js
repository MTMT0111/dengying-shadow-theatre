// The scene doors, paths and feet share the original 1600 × 900 scroll coordinates.
import {butterfly} from './butterfly-paper.js';
import {preparePreview} from './art.js';
import {L,isEn} from './lang.js';
import {landmark,plaque,selector} from './scroll-marks.js';
import {breathe,stageLamps} from './scroll-motion.js';
const point = (x, y) => ({ x, y });
const shortNames = {
  '借火渡':'Borrowing a Flame', '哪吒闹海':'Nezha', '三借芭蕉扇':'Borrowing the Fan',
  '梁祝':'Butterfly Lovers', '梁山伯与祝英台':'Butterfly Lovers', '西厢记':'Western Chamber',
  '武家坡':'Wujiapo', '白蛇传':'The White Snake', '白蛇传·断桥':'The White Snake'
};
const signName = zh => isEn() ? (shortNames[zh] || L(zh)) : zh;
const length = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const blend = (a, b, t) => point(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

const doors = [
  // Play, seal position, landmark hit ellipse.
  ['jiehuodu','借火渡',692,628,740,655,77,60],
  ['nezha','哪吒闹海',1034,152,1278,145,220,122],
  ['wukong','三借芭蕉扇',565,149,353,149,218,125],
  ['liangzhu','梁祝',1029,676,1184,658,192,139],
  ['xixiang','西厢记',583,722,414,711,233,126],
  ['wjiapo','武家坡',393,413,242,428,170,115],
  ['baishe','白蛇传',1178,410,1341,445,183,109]
].map(([key,name,x,y,cx,cy,rx,ry]) => ({key,name,x,y,cx,cy,rx,ry}));

const stops = [
  [812, 622], [1265, 246], [353, 251], [1183, 757], [435, 819],
  [262, 512], [1332, 524], [828, 696], [1065, 507], [558, 548]
].map(([x, y]) => point(x, y));

const roads = [
  [0, 8, 876, 567, 965, 525, 1], [0, 7, 855, 598, 846, 640, 2],
  [0, 9, 718, 569, 648, 542, 0], [8, 6, 1164, 487, 1254, 538, 0],
  [8, 1, 1131, 408, 1130, 280, 3], [7, 3, 963, 710, 1054, 786, 2],
  [7, 4, 751, 802, 593, 834, 0], [9, 5, 454, 531, 357, 522, 0],
  [9, 2, 486, 403, 498, 313, 3]
].map(([a, b, x1, y1, x2, y2, style]) => {
  const path = [], sums = [0];
  for (let i = 0; i <= 64; i++) {
    const t = i / 64, u = 1 - t;
    const x = u ** 3 * stops[a].x + 3*u*u*t*x1 + 3*u*t*t*x2 + t**3*stops[b].x;
    let y = u ** 3 * stops[a].y + 3*u*u*t*y1 + 3*u*t*t*y2 + t**3*stops[b].y;
    if (style === 1 && t > .23 && t < .8) y -= 14 * Math.sin(Math.PI*(t-.23)/.57);
    path.push(point(x, y));
    if (i) sums.push(sums[i-1] + length(path[i-1], path[i]));
  }
  return {a, b, path, sums, style, total:sums[sums.length-1]};
});

function along(road, distance) {
  if (distance <= 0) return road.path[0];
  if (distance >= road.total) return road.path[64];
  let low = 1, high = 64;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (road.sums[mid] < distance) low = mid + 1;
    else high = mid;
  }
  const before = road.sums[low-1];
  return blend(road.path[low-1], road.path[low], (distance-before)/(road.sums[low]-before));
}
const endOf = (road, node) => node === road.a ? 0 : road.total;
const neighbors = stops.map(() => []);
roads.forEach((road, i) => {neighbors[road.a].push(i); neighbors[road.b].push(i);});

// This painted route network is a tree. The unique traversal is its shortest path.
function nodePath(start, finish, parent = -1) {
  if (start === finish) return [];
  for (const edge of neighbors[start]) {
    const road = roads[edge], next = road.a === start ? road.b : road.a;
    if (next === parent) continue;
    const child = nodePath(next, finish, start);
    if (child) return [{edge, distance:endOf(road, next)}, ...child];
  }
  return null;
}
function projectRoad(x, y) {
  let best = null;
  for (let edge = 0; edge < roads.length; edge++) {
    const r = roads[edge];
    for (let i = 0; i < 64; i++) {
      const a = r.path[i], b = r.path[i+1];
      const dx = b.x-a.x, dy = b.y-a.y;
      const f = clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy), 0, 1);
      const px = a.x+dx*f, py = a.y+dy*f, gap = Math.hypot(x-px, y-py);
      if (gap <= 37 && (!best || gap < best.gap)) {
        best = {edge, distance:r.sums[i]+(r.sums[i+1]-r.sums[i])*f, gap, x:px, y:py};
      }
    }
  }
  return best;
}
function hitTest(x, y) {
  for (let i = 0; i < doors.length; i++) {
    const d = doors[i];
    if (Math.hypot(x-d.x,y-d.y) <= 39) return {door:i};
  }
  let best = -1, score = 1;
  for (let i = 0; i < doors.length; i++) {
    const d = doors[i], s = ((x-d.cx)/d.rx)**2 + ((y-d.cy)/d.ry)**2;
    if (s < score) {score=s; best=i;}
  }
  if (score < .32) return {door:best};
  const road = projectRoad(x,y);
  if (road) return {road};
  return best >= 0 ? {door:best} : null;
}
function line(ctx, points, color, width) {
  if (!points.length) return;
  ctx.beginPath(); ctx.moveTo(points[0].x,points[0].y);
  for (let i=1; i<points.length; i++) ctx.lineTo(points[i].x,points[i].y);
  ctx.lineWidth=width; ctx.strokeStyle=color; ctx.stroke();
}
function paintRoads(ctx) {
  ctx.save();ctx.lineCap='round';
  for(const road of roads){
    ctx.setLineDash([1,11]);
    line(ctx,road.path,'rgba(41,24,12,.48)',3.7);
    line(ctx,road.path,'rgba(255,222,141,.73)',2.1);
  }
  ctx.restore();
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const kai='"Theatre Kai",KaiTi,STKaiti,serif';
const sealFont='bold 16px '+kai;
function seal(ctx,x,y,text,size=22) {
  ctx.save();ctx.translate(x,y);ctx.rotate(-.05);ctx.scale(size/22,size/22);
  ctx.fillStyle='#ad2b18';ctx.fillRect(-11,-11,22,22);
  ctx.strokeStyle='#ffdda0';ctx.lineWidth=1;ctx.strokeRect(-9.5,-9.5,19,19);
  ctx.font=sealFont;ctx.fillStyle='#fff0bb';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(text,0,1);ctx.restore();
}
function light(ctx,x,y,r,color) {
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'rgba(255,160,40,0)');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
}
// Stage the same articulated figures used in the plays behind the little proscenium.
function playbill(puppet) {
  let role='',ready=false,arrival=0;
  let lead=null,previous=0;

  function draw(ctx,index,t,aria,aim,syllable,voice) {
    const key=index>=0?doors[index].key:'';
    if(key!==role){
      role=key;ready=false;lead=null;
      if(key)preparePreview(key).then(()=>{
        if(key===role){ready=true;arrival=null;}
      }).catch(()=>{/* A missing preview leaves the title in place. */});
    }
    if(!ready||!key)return;
    arrival??=t;
    const elapsed=t-arrival, step=reduced.matches?1:1-Math.pow(1-clamp(elapsed/.62,0,1),3);
    const dt=clamp(t-previous,0,.1);previous=t;
    const phrase=Math.sin(syllable*2.24-.6);
    const beat=aria?phrase*(.24+.54*voice):Math.sin(elapsed*2.1);
    const singing=aria&&!reduced.matches;
    const leap=index===1||index===2 ? Math.max(0,beat)**3:0;
    ctx.save();ctx.beginPath();ctx.rect(705,369,185,104);ctx.clip();
    light(ctx,798,429,84+voice*13,'rgba(255,250,192,'+(.6+voice*.31)+')');
    const options={time:t,rods:true,rodEnd:490,alpha:.98};
    puppet(ctx,key,'partner',883-step*40,471,index===0?68:88,{...options,lean:-3-2*beat,reach:.36-.28*beat});
    const x=719+step*34+leap*6,y=471-leap*8;
    // Wrist and sleeve describe the sung phrase. Keep a short following motion
    // after a pointer drag without applying it to the hands in live gameplay.
    const wrist=aim?point(clamp((aim.x-x)*.7,14,36),-clamp((y-aim.y)*.93,36,78)):
      singing?point(27+phrase*5+voice*7,-44-voice*16-phrase*5):point(28+5*beat,-51-10*beat);
    lead=lead?blend(lead,wrist,1-Math.exp(-dt*(aim?29:12))):wrist;
    const hand=point(x+lead.x,y+lead.y);
    const actor=puppet(ctx,key,'hero',x,y,92,{...options,front:hand,lean:2+beat*3-voice*3,reach:.5+.45*beat});
    if(actor&&index===1){
      const r=actor.front;
      const travel=Math.max(0,Math.sin(elapsed*2.46));
      ctx.lineWidth=2.4;ctx.strokeStyle='#883311';ctx.beginPath();
      ctx.ellipse(Math.min(815,r.x+travel*26),r.y-4-Math.sin(travel*Math.PI)*14,7.5,7,0,0,Math.PI*2);ctx.stroke();
      ctx.lineWidth=1.3;ctx.strokeStyle='#ffc557';ctx.stroke();
    }else if(actor&&index===2){
      const r=actor.front,dx=16-14*beat;
      const ends=[point(r.x-dx,r.y+29),point(r.x+dx,r.y-32)];
      line(ctx,ends,'#863319',3.2);line(ctx,ends,'#ffb42c',1.3);
    }
    ctx.restore();
  }
  function reset(){role='';ready=false;}
  return {draw,reset};
}

export function createMap({enter, sprite, img, puppet, completed = new Set(),programme=doors.map(d=>d.key)}) {
  const preview=playbill(puppet);
  const sequence=programme.map(name=>doors.findIndex(d=>d.key===name));
  const cycleIndex=i=>(i+sequence.length)%sequence.length;
  let ariaOn=false,arrow=0,previewHand=null;
  let nowTime=0,pace=0,drift=0;const touches=[];
  let node=0, edge=-1, distance=0, moving=false, facing=1, phase=0;
  let selected=sequence[0], hovered=-1, roadHover=null, target=null, plan=[];
  let keyboardFocus=false, roadLayer=null;
  let lastPos=stops[0], track=[], manualSign=1;
  const held=new Set();
  function position(){return node>=0 ? stops[node] : along(roads[edge],distance);}
  function arrive(index=0){
    let i=typeof index==='string'?doors.findIndex(d=>d.key===index):index;
    if(!Number.isInteger(i)||i<0||i>=doors.length)i=0;
    touches.length=0;preview.reset();ariaOn=false;arrow=0;previewHand=null;
    node=i;edge=-1;distance=0;pace=drift=0;plan=[];target=null;moving=false;track=[];lastPos=stops[i];
    selected=i;hovered=-1;roadHover=null;keyboardFocus=false;held.clear();
  }
  function route(to){
    const starts=node>=0?[node]:[roads[edge].a,roads[edge].b];
    const destRoad=roads[to.edge], ends=[destRoad.a,destRoad.b];
    let best=Infinity, chosen=[];
    if(edge===to.edge){best=Math.abs(to.distance-distance);chosen=[{edge,distance:to.distance}];}
    for(const start of starts)for(const end of ends){
      const middle=nodePath(start,end);
      const cost=(node>=0?0:Math.abs(endOf(roads[edge],start)-distance))
        +middle.reduce((sum,leg)=>sum+roads[leg.edge].total,0)
        +Math.abs(endOf(destRoad,end)-to.distance);
      if(cost>=best)continue;
      best=cost;
      chosen=node>=0?[]:[{edge,distance:endOf(roads[edge],start)}];
      chosen.push(...middle,{edge:to.edge,distance:to.distance});
    }
    plan=chosen;target=point(to.x,to.y);keyboardFocus=false;
  }
  function direction(dx,dy){
    let best=.18, chosen=-1;
    for(const e of neighbors[node]){
      const r=roads[e], p=along(r,node===r.a?75:r.total-75), a=stops[node];
      const score=((p.x-a.x)*dx+(p.y-a.y)*dy)/Math.max(1,length(a,p));
      if(score>best){best=score;chosen=e;}
    }
    return chosen;
  }
  function update(dt,keys){
    const has = c => held.has(c) || !!(keys?.has?keys.has(c):keys?.[c]);
    const dx=Number(has('ArrowRight')||has('KeyD'))-Number(has('ArrowLeft')||has('KeyA'));
    const dy=Number(has('ArrowDown')||has('KeyS'))-Number(has('ArrowUp')||has('KeyW'));
    const manual=dx!==0||dy!==0;
    if(manual){plan=[];target=null;keyboardFocus=false;hovered=-1;roadHover=null;}
    const h=clamp(Number(dt)||0,0,.16);
    const remaining=plan.length===1?Math.abs(plan[0].distance-(node<0?distance:endOf(roads[plan[0].edge],node))):Infinity;
    const speed=manual?235:plan.length?Math.min(235,Math.max(5,Math.sqrt(2*1450*remaining))):0;
    pace+=clamp(speed-pace,-h*1800,h*1420);
    let budget=h*pace;
    const was=position();
    for(let i=0;i<8&&budget>.001;i++){
      if(!manual&&!plan.length)break;
      if(node>=0){
        const e=manual?direction(dx,dy):plan[0].edge;
        if(e<0)break;
        edge=e;distance=endOf(roads[e],node);manualSign=node===roads[e].a?1:-1;node=-1;
      }
      const r=roads[edge];
      if(manual){
        const a=along(r,distance-18), b=along(r,distance+18);
        const score=((b.x-a.x)*dx+(b.y-a.y)*dy)/Math.max(1,length(a,b));
        if(Math.abs(score)>.22)manualSign=score>0?1:-1;
      }
      const end=manual?(manualSign>0?r.total:0):plan[0].distance;
      const delta=end-distance, travel=Math.min(Math.abs(delta),budget);
      distance+=Math.sign(delta)*travel;budget-=travel;phase+=travel*.074;
      if(Math.abs(distance-end)>.01)break;
      if(distance<.011||distance>r.total-.011){
        node=distance<.011?r.a:r.b;edge=-1;
        if(node<doors.length)selected=node;
      }
      if(!manual)plan.shift();else break;
    }
    const now=position();moving=length(was,now)>.01;
    if(Math.abs(now.x-was.x)>.015)facing=now.x>was.x?1:-1;
    if(moving && (!track.length||length(lastPos,now)>2)){
      if(!track.length)track.push(point(was.x-55*facing,was.y+3));
      track.push(now);lastPos=now;
      if(track.length>65)track.shift();
    }
    if(!plan.length)target=null;
    drift+=((moving?pace/235:0)-drift)*(1-Math.exp(-h*19));
  }
  function previousFeet(now){
    let from=now, remaining=52;
    for(let i=track.length-1;i>=0;i--){
      const l=length(from,track[i]);
      if(l>remaining)return blend(from,track[i],remaining/l);
      remaining-=l;from=track[i];
    }
    return point(from.x-remaining*facing,from.y+(track.length?0:3));
  }
  function open(i){
    if(i<0||i>=doors.length)return false;
    selected=i;plan=[];target=null;held.clear();
    enter(doors[i].key);return true;
  }
  // Centre stage is a playable preview. Direct landmark taps and the
  // historic digit keys always refer to the fixed seven doors.
  function resolve(x,y){
    if(!ariaOn&&Math.abs(y-516)<34&&Math.abs(Math.abs(x-800)-132)<33)return {change:x>800?1:-1};
    if((Math.abs(x-800)<174&&y>=321&&y<=490)||(Math.abs(x-800)<101&&Math.abs(y-516)<28))return {stage:true};
    return hitTest(x,y);
  }
  function turn(dir){
    selected=sequence[cycleIndex(sequence.indexOf(selected)+dir)];
    keyboardFocus=true;hovered=-1;roadHover=null;plan=[];target=null;
  }
  function featured(){return ariaOn?5:hovered>=0?hovered:selected;}
  function start(){return open(featured());}
  function press(x,y,button=0){
    if(button!==0 && button!=='left' && button!=='primary')return false;
    const hit=resolve(x,y);
    if(hit?.change){turn(hit.change);return true;}
    if(hit?.stage)return start();
    if(hit?.door!==undefined)return open(hit.door);
    if(hit?.road){route(hit.road);return true;}
    brush(x,y);return false;
  }
  function hover(x,y){
    const hit=resolve(x,y);
    hovered=hit?.door??-1;roadHover=hit?.road??null;arrow=hit?.change||0;
    if(hit?.stage&&!reduced.matches) {
      previewHand=point(clamp(x,710,891),clamp(y,375,464));
    }else previewHand=null;
    return !!hit;
  }
  function key(code,down=true){
    if(!down){held.delete(code);return false;}
    if(held.has(code))return true;
    held.add(code);
    if(code==='BracketLeft'||code==='BracketRight'){
      turn(code==='BracketLeft'?-1:1);return true;
    }
    if(code==='Enter'||code==='NumpadEnter'||code==='Space')return start();
    const digit=/^(?:Digit|Numpad)?([1-7])$/.exec(code);
    if(digit)return open(Number(digit[1])-1);
    return ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'].includes(code);
  }
  function brush(x,y){
    const last=touches.at(-1);
    if(reduced.matches||last&&nowTime-last.time<.04)return;
    touches.push({x,y,time:nowTime});
    if(touches.length>28)touches.shift();
  }
  let myMask=null;
  function setButterfly(value){myMask=Number.isInteger(value)&&value>=0&&value<=127?value:null;}
  function draw(ctx,time=0,aria=false,viewing=false,syllable=0,voice=0){
    if(reduced.matches)time=syllable=voice=0;
    nowTime=time;
    while(touches.length&&time-touches[0].time>1.18)touches.shift();
    ctx.save();
    const paper=img('map');
    if(paper)ctx.drawImage(paper,0,0,1600,900);
    ariaOn=aria;
    const focus=featured();
    if(!reduced.matches)breathe(ctx,time,viewing?-1:focus,moving?facing:0,touches);
    if(viewing){ctx.restore();return;}
    if(myMask!==null){
      butterfly(ctx,1111+27*Math.sin(.93*time),609+13*Math.cos(time*1.76),.108,myMask,
        {beat:.8+.2*Math.cos(6*time),tilt:-.35+.2*Math.sin(time*1.7)});
    }
    if(!roadLayer){
      roadLayer=document.createElement('canvas');roadLayer.width=1600;roadLayer.height=900;
      paintRoads(roadLayer.getContext('2d'));
    }
    ctx.save();ctx.globalAlpha=moving||roadHover?1:0;ctx.drawImage(roadLayer,0,0);ctx.restore();
    const mark=target||roadHover;
    if(mark){
      const t=(Math.sin(time*3)+1)*.5;
      ctx.beginPath();ctx.ellipse(mark.x,mark.y,8+t*5,2.8+t*2,0,0,Math.PI*2);
      ctx.strokeStyle='rgba(83,59,35,.8)';ctx.lineWidth=3;ctx.stroke();
      ctx.strokeStyle='#ffdc8a';ctx.lineWidth=1.4;ctx.stroke();
    }
    // Put the title in the sky, so the puppets can stay on stage from launch.
    ctx.save();
    ctx.translate(800,121);ctx.scale(1.76,.76);
    const wash=ctx.createRadialGradient(0,0,8,0,0,133);
    wash.addColorStop(0,'#ffeac5fa');wash.addColorStop(.36,'#ffebc9de');wash.addColorStop(1,'#ffeac100');
    ctx.fillStyle=wash;ctx.fillRect(-140,-140,280,280);
    ctx.restore();
    ctx.drawImage(img('map-title'),698,86,201,67);
    seal(ctx,902,146,'光',19);
    stageLamps(ctx,time,voice);
    preview.draw(ctx,focus,time,aria,previewHand,syllable,voice);
    const label=signName(doors[focus].name);
    plaque(ctx,800,516,isEn()?195:174,label,isEn(),true);
    if(!aria){selector(ctx,-1,arrow===-1);selector(ctx,1,arrow===1);}
    for(let i=0;i<doors.length;i++){
      const d=doors[i];
      landmark(ctx,i,d.x,d.y,time,focus===i,completed.has(d.key));
    }
    if(hovered>=0&&ariaOn&&hovered!==5){
      const d=doors[hovered], text=signName(d.name);
      const w=isEn()?Math.min(220,13*text.length+24):text.length*24+37;
      plaque(ctx,d.x,d.y-65,w,text,isEn());
    }
    const p=position(), back=previousFeet(p), swing=drift*Math.sin(phase);
    const mirror=facing<0;
    ctx.save();ctx.imageSmoothingQuality='high';
    light(ctx,p.x-20*facing,p.y-30,77,'rgba(255,207,104,.82)');
    ctx.shadowColor='#261405';ctx.shadowBlur=3;ctx.shadowOffsetY=2;
    for(const [at,w] of [[p,21],[back,28]]){
      ctx.beginPath();ctx.ellipse(at.x,at.y+1,w,3,0,0,Math.PI*2);
      ctx.fillStyle='rgba(53,41,31,.26)';ctx.fill();
    }
    const donkey=()=>sprite(ctx,'npc-donkey',back.x,back.y-Math.abs(swing)*.9,47,mirror,-swing*.027,1);
    const porter=()=>sprite(ctx,'npc-porter',p.x,p.y-Math.abs(swing)*1.7,75,mirror,swing*.023,1);
    if(back.y>p.y){porter();donkey();}else{donkey();porter();}
    ctx.restore();
    ctx.restore();
  }
  function getState(){
    const p=position(), door=doors[selected];
    return {selected,hovered,docked:node>=0&&node<doors.length?node:-1,key:door.key,selection:point(door.x,door.y),featured:doors[featured()].key,
      moving: moving||plan.length>0, position:point(p.x,p.y), target:target?{...target}:null,
      completed:doors.filter(d=>completed.has(d.key)).map(d=>d.key), keyboardFocus};
  }
  return {draw,update,press,hover,key,arrive,start,brush,getState,setButterfly};
}
