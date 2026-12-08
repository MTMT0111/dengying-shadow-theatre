// The scene doors, paths and feet share the original 1600 × 900 scroll coordinates.
import {L,isEn} from './lang.js';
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
  // Play, sign on the painting, landmark hit ellipse, chop motif.
  ['jiehuodu', '借火渡', 796, 417, 795, 418, 204, 134, '渡'],
  ['nezha', '哪吒闹海', 1272, 208, 1278, 135, 208, 109, '海'],
  ['wukong', '三借芭蕉扇', 352, 217, 353, 149, 201, 112, '扇'],
  ['liangzhu', '梁山伯与祝英台', 1191, 715, 1184, 633, 183, 109, '蝶'],
  ['xixiang', '西厢记', 430, 758, 430, 705, 212, 119, '琴'],
  ['wjiapo', '武家坡', 257, 474, 258, 441, 166, 111, '坡'],
  ['baishe', '白蛇传', 1337, 478, 1341, 448, 183, 98, '伞']
].map(([key, name, x, y, cx, cy, rx, ry, chop]) => ({
  key, name, x, y, cx, cy, rx, ry, chop, width: name.length * 22 + 60
}));

const stops = [
  [794, 540], [1265, 246], [353, 251], [1183, 757], [435, 819],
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
    if (Math.abs(x-d.x) <= d.width/2+7 && Math.abs(y-d.y) <= 20) return {door:i};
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
function lamp(ctx, x, y, scale, time, lit) {
  ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
  ctx.rotate(Math.sin(time*1.3 + x*.009)*.045);
  const pulse = .92+.08*Math.sin(time*2.6+x);
  const glow = ctx.createRadialGradient(0,0,1,0,0,lit?33:22);
  glow.addColorStop(0,lit?'rgba(255,237,151,.9)':'rgba(255,230,146,.54)');
  glow.addColorStop(.5,'rgba(255,189,65,.22)'); glow.addColorStop(1,'rgba(255,177,61,0)');
  ctx.fillStyle=glow; ctx.fillRect(-34,-34,68,68);
  ctx.strokeStyle='#603c24'; ctx.lineWidth=1.6;
  ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(0,-10);ctx.stroke();
  ctx.beginPath();ctx.moveTo(-5,-9);ctx.quadraticCurveTo(-10,-1,-6,5);
  ctx.lineTo(-3,9);ctx.lineTo(3,9);ctx.lineTo(6,5);ctx.quadraticCurveTo(10,-1,5,-9);ctx.closePath();
  ctx.fillStyle=lit?'#ffdd7c':'#edb45d';ctx.fill();ctx.stroke();
  ctx.lineWidth=.8;ctx.strokeStyle='#ac612b';
  for (const dir of [-1,1]) {
    ctx.beginPath();ctx.moveTo(dir*1.5,-8);ctx.quadraticCurveTo(dir*5,0,dir*1.5,8);ctx.stroke();
  }
  ctx.fillStyle='#663d23';ctx.fillRect(-5.5,-11,11,3);ctx.fillRect(-4,8,8,2.5);
  ctx.fillStyle='#b44e33';ctx.fillRect(-1.4,10,2.8,6);
  ctx.fillStyle='rgba(255,249,192,'+pulse+')';ctx.fillRect(-.8,-5,1.6,10);
  ctx.restore();
}
function paintRoads(ctx) {
  ctx.lineCap='round'; ctx.lineJoin='round';
  for (const road of roads) {
    line(ctx,road.path,road.style===3?'rgba(116,77,43,.24)':'rgba(107,73,45,.36)',road.style===3?5:7);
    line(ctx,road.path,'rgba(236,208,158,.78)',road.style===3?3.1:4.8);
    if (road.style===0 || road.style===3) {
      for(let d=11;d<road.total;d+=road.style===3?14:23) {
        const p=along(road,d), j=Math.sin(d)*1.8;
        line(ctx,[point(p.x-2+j,p.y+1.3),point(p.x+2+j,p.y-.4)],'rgba(113,87,59,.69)',1.2);
      }
      continue;
    }
    const deck=[];
    for (let d=road.total*.23; d<road.total*.8; d+=3) deck.push(along(road,d));
    line(ctx,deck.map(p=>point(p.x,p.y+3)),'#745234',14);
    line(ctx,deck,'#c59a65',12);
    let prev=null, count=0;
    for(let d=road.total*.23; d<road.total*.80; d+=6.1, count++) {
      const p=along(road,d), q=along(road,d+1);
      const n=Math.max(.001,length(p,q)), sign=q.x>=p.x?1:-1;
      const nx=-(q.y-p.y)*sign/n, ny=(q.x-p.x)*sign/n;
      const near=point(p.x+nx*6,p.y+ny*6), far=point(p.x-nx*6,p.y-ny*6);
      line(ctx,[far,near],'#806342',1.6);
      line(ctx,[point(far.x+1,far.y-.7),point(near.x+1,near.y-.7)],'#d8b47c',.9);
      if(count%3===0){
        const head=point(far.x,far.y-(road.style===1?14:8));
        line(ctx,[far,head],'#765034',1.9);
        if(prev) line(ctx,[prev,head],'#895c37',1.5);
        ctx.fillStyle='#d7ad6a';ctx.fillRect(head.x-1.3,head.y-1,2.6,1.5);prev=head;
      }
    }
  }
}
function chop(ctx,x,y,char,stamped) {
  ctx.save();ctx.translate(x,y);ctx.rotate(-.045);
  ctx.fillStyle=stamped?'#a14130':'#5a4733';ctx.fillRect(-9,-9,18,18);
  ctx.strokeStyle=stamped?'#f2c095':'#a58b61';ctx.lineWidth=.9;ctx.strokeRect(-7.8,-7.8,15.6,15.6);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=stamped?'#ffe7b2':'#c3ab7c';
  ctx.font='bold 13px "Theatre Kai", KaiTi, STKaiti, serif';ctx.fillText(char,0,.8);ctx.restore();
}
function sign(ctx, i, time, active, stamped) {
  const d=doors[i], w=d.width, h=31, left=-w/2;
  const name=signName(d.name), en=isEn();
  ctx.save();ctx.translate(d.x,d.y);
  // Ends of the lacquered wooden sign are cut inwards like a tiny opera placard.
  ctx.beginPath();ctx.moveTo(left+4,-h/2);ctx.lineTo(-left-4,-h/2);ctx.lineTo(-left,-11);
  ctx.lineTo(-left-1,10);ctx.lineTo(-left-5,h/2);ctx.lineTo(left+4,h/2);
  ctx.lineTo(left,10);ctx.lineTo(left,-11);ctx.closePath();
  ctx.fillStyle=active?'#573724':'rgba(54,45,36,.9)';ctx.fill();
  ctx.strokeStyle=active?'#ffd792':'#b79664';ctx.lineWidth=active?1.8:1.2;ctx.stroke();
  ctx.fillStyle=active?'#ffebb2':'#f4e0ba';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font=en?'600 14px "Palatino Linotype", "Book Antiqua", Georgia, serif':'600 21px "Theatre Kai", KaiTi, STKaiti, SimSun, serif';
  if(en){ctx.textAlign='left';ctx.fillText(name,left+28,1,w-58);}
  else ctx.fillText(name,0,1);
  lamp(ctx,left+13,0,active||stamped?1.12:.91,time,active||stamped);
  if(stamped){
    ctx.fillStyle='#8d3f2f';ctx.fillRect(-43,20,86,26);
    ctx.strokeStyle='#d4b17a';ctx.lineWidth=1;ctx.strokeRect(-40,23,80,20);
    ctx.font=en?'13px "Palatino Linotype", "Book Antiqua", Georgia, serif':'19px "Theatre Kai", KaiTi, STKaiti, serif';
    ctx.fillStyle='#fff0c9';ctx.fillText(L('已通关'),0,33,80);
  }
  chop(ctx,-left-14,0,d.chop,stamped);
  ctx.restore();
}

function compactSign(ctx, i, time, active, stamped, keyboardFocus) {
  const door = doors[i], name = signName(door.name), en = isEn();
  const textEdge = en ? 0 : door.name.length * 12;
  ctx.save();
  ctx.translate(door.x, door.y);
  ctx.font = en ? '600 19px "Palatino Linotype", "Book Antiqua", Georgia, serif' : '600 24px "Theatre Kai", KaiTi, STKaiti, SimSun, serif';
  const signEdge = en ? ctx.measureText(name).width / 2 : textEdge;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#342818';
  ctx.fillStyle = active ? '#ffe3a2' : '#fff1d3';
  if (en) { ctx.strokeText(name, 0, 0, 320); ctx.fillText(name, 0, 0, 320); }
  else { ctx.strokeText(name, 0, 0); ctx.fillText(name, 0, 0); }
  lamp(ctx, -signEdge - 13, 0, active ? 1.12 : .91, time, active || stamped);
  if (stamped) {
    ctx.beginPath();
    ctx.moveTo(textEdge + 7, 1);
    ctx.lineTo(textEdge + 11, 5);
    ctx.lineTo(textEdge + 19, -5);
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffe3a2';
    ctx.stroke();
  }
  if (active && keyboardFocus) {
    ctx.font = en ? '600 14px "Palatino Linotype", "Book Antiqua", Georgia, serif' : '600 16px "Theatre Kai", KaiTi, STKaiti, SimSun, serif';
    ctx.strokeStyle = '#342818';
    ctx.lineWidth = 3;
    if (en) { ctx.strokeText(L('回车入戏'), 0, 24, 220); ctx.fillText(L('回车入戏'), 0, 24, 220); }
    else { ctx.strokeText('回车入戏', 0, 24); ctx.fillText('回车入戏', 0, 24); }
  }
  ctx.restore();
}

export function createMap({enter, sprite, img, completed = new Set()}) {
  let node=0, edge=-1, distance=0, moving=false, facing=1, phase=0;
  let selected=0, hovered=-1, roadHover=null, target=null, plan=[];
  let first=completed.size===0, keyboardFocus=false, roadLayer=null;
  let lastPos=stops[0], track=[], manualSign=1;
  const held=new Set();
  function position(){return node>=0 ? stops[node] : along(roads[edge],distance);}
  function arrive(index=0){
    let i=typeof index==='string'?doors.findIndex(d=>d.key===index):index;
    if(!Number.isInteger(i)||i<0||i>=doors.length)i=0;
    node=i;edge=-1;distance=0;plan=[];target=null;moving=false;track=[];lastPos=stops[i];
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
    if(manual){plan=[];target=null;keyboardFocus=false;first=false;}
    let budget=clamp(Number(dt)||0,0,.16)*235;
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
    selected=i;first=false;plan=[];target=null;held.clear();
    enter(doors[i].key);return true;
  }
  function press(x,y,button=0){
    if(button!==0 && button!=='left' && button!=='primary')return false;
    const hit=hitTest(x,y);if(!hit)return false;
    if(hit.door!==undefined)return open(hit.door);
    first=false;route(hit.road);return true;
  }
  function hover(x,y){
    const hit=hitTest(x,y);
    hovered=hit?.door??-1;roadHover=hit?.road??null;
    return !!hit;
  }
  function key(code,down=true){
    if(!down){held.delete(code);return false;}
    if(held.has(code))return true;
    held.add(code);
    if(code==='BracketLeft'||code==='BracketRight'){
      selected=(selected+(code==='BracketLeft'?-1:1)+doors.length)%doors.length;
      hovered=-1;roadHover=null;keyboardFocus=true;first=false;return true;
    }
    if(code==='Enter'||code==='NumpadEnter'||code==='Space'){
      // A hovered sign is a mouse cue; keyboard selection stays independently reachable.
      return open(keyboardFocus?selected:(node>=0&&node<doors.length?node:selected));
    }
    const digit=/^(?:Digit|Numpad)?([1-7])$/.exec(code);
    if(digit)return open(Number(digit[1])-1);
    return ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'].includes(code);
  }
  function draw(ctx,time=0,compact=false){
    ctx.save();
    const paper=img('map');
    if(paper)ctx.drawImage(paper,0,0,1600,900);
    if(!roadLayer){
      roadLayer=document.createElement('canvas');roadLayer.width=1600;roadLayer.height=900;
      paintRoads(roadLayer.getContext('2d'));
    }
    ctx.drawImage(roadLayer,0,0);
    for(const d of doors){
      if(!completed.has(d.key))continue;
      const glow=ctx.createRadialGradient(d.cx,d.cy,12,d.cx,d.cy,d.rx*.8);
      glow.addColorStop(0,'rgba(255,222,129,.25)');
      glow.addColorStop(1,'rgba(255,208,115,0)');
      ctx.fillStyle=glow;ctx.fillRect(d.cx-d.rx,d.cy-d.rx,d.rx*2,d.rx*2);
    }
    const mark=target||roadHover;
    if(mark){
      const t=(Math.sin(time*3)+1)*.5;
      ctx.beginPath();ctx.ellipse(mark.x,mark.y,8+t*5,2.8+t*2,0,0,Math.PI*2);
      ctx.strokeStyle='rgba(83,59,35,.8)';ctx.lineWidth=3;ctx.stroke();
      ctx.strokeStyle='#ffdc8a';ctx.lineWidth=1.4;ctx.stroke();
    }
    const active=hovered>=0?hovered:(keyboardFocus||first||node>=0&&node<doors.length?selected:-1);
    const drawSign=compact?compactSign:sign;
    for(let i=0;i<doors.length;i++) if(i!==active)drawSign(ctx,i,time,false,completed.has(doors[i].key));
    const p=position(), back=previousFeet(p), swing=moving?Math.sin(phase):0;
    const mirror=facing<0;
    for(const [at,w] of [[p,21],[back,28]]){
      ctx.beginPath();ctx.ellipse(at.x,at.y+1,w,3,0,0,Math.PI*2);
      ctx.fillStyle='rgba(53,41,31,.26)';ctx.fill();
    }
    const donkey=()=>sprite(ctx,'npc-donkey',back.x,back.y-Math.abs(swing)*.9,47,mirror,-swing*.027,1);
    const porter=()=>sprite(ctx,'npc-porter',p.x,p.y-Math.abs(swing)*1.7,75,mirror,swing*.023,1);
    if(back.y>p.y){porter();donkey();}else{donkey();porter();}
    if(active>=0){
      drawSign(ctx,active,time,true,completed.has(doors[active].key),keyboardFocus&&hovered<0);
    }
    ctx.restore();
  }
  function getState(){
    const p=position(), door=doors[selected];
    return {selected,hovered,docked:node>=0&&node<doors.length?node:-1,key:door.key,selection:point(door.x,door.y),
      moving: moving||plan.length>0, position:point(p.x,p.y), target:target?{...target}:null,
      completed:doors.filter(d=>completed.has(d.key)).map(d=>d.key), keyboardFocus};
  }
  return {draw,update,press,hover,key,arrive,getState};
}
