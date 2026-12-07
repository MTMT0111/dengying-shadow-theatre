import catalog from './assets/art/catalog.js';
import {eastSea,leaveEastSea,groundPrint,leatherPart,mountEastSea,mountLeather,unmountEastSea} from './nezha-scenery.js';

const assetRoot = new URL('./assets/art/', import.meta.url);
const screens = new Map();
const loading = new Map();
const paintedShadows = new Map();
const composed = new Map();
const stageUse = new Map();
const preparing = new Map();
const mapIds = ['map', 'npc-porter', 'npc-carrier', 'npc-donkey'];
const keepMap = new Set(mapIds);
const W = 1600, H = 900;
const RAD = Math.PI / 180;
const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const point = (x, y) => ({x, y});
const isPoint = p => p && Number.isFinite(p.x) && Number.isFinite(p.y);
const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const keyName = k => k === 'ferry' || k === 'river' ? 'jiehuodu' : k;

function canvas(w, h) {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h);
  const element = document.createElement('canvas');
  element.width = w; element.height = h;
  return element;
}

function load(id) {
  if (screens.has(id)) return Promise.resolve();
  if (loading.has(id)) return loading.get(id);
  const task = new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = async () => {
      try {
        if (image.decode) await image.decode();
        screens.set(id, image);
        resolve();
      } catch (e) { reject(e); }
    };
    image.onerror = () => reject(new Error('无法读取画件 ' + id));
    image.src = new URL(id + '.webp', assetRoot).href;
  }).finally(() => loading.delete(id));
  loading.set(id, task);
  return task;
}

async function prepare(ids, report) {
  let count = 0;
  report?.(0);
  // Limit the number of simultaneous WebP decodes, especially on mobile.
  let cursor = 0;
  const work = async () => {
    while (cursor < ids.length) {
      const id = ids[cursor++];
      await load(id);
      report?.(++count / ids.length);
    }
  };
  await Promise.all(Array.from({length: Math.min(4, ids.length)}, work));
}

function stageIds(key) {
  if (!Object.hasOwn(moods, key)) throw new RangeError('未知戏目 ' + key);
  const ids = new Set(catalog.residents);
  for (let i = 1; i <= 3; i++) {
    const id = key + '-bg-' + i;
    ids.add(id); ids.add(id + '-near');
  }
  for (const role of ['hero','partner']) {
    const rig = catalog.rigs[key + '-' + role];
    for (const id of [rig.body,rig.arm,rig.upper]) if (id) ids.add(id);
    if (rig.legs) for (const suffix of ['-stride-core','-leg-a','-leg-b']) ids.add(key+suffix);
  }
  if (key === 'jiehuodu') ids.add('jiehuodu-boat');
  if (key === 'nezha' || key === 'wukong') {
    catalog.monsters.filter(id => id.startsWith(key === 'nezha' ? 'sea-' : 'fire-')).forEach(id => ids.add(id));
  }
  return [...ids];
}

export function prepareMap(onProgress) {
  return prepare(mapIds, onProgress);
}

export async function prepareStage(key, onProgress) {
  key = keyName(key);
  const ids = stageIds(key);
  preparing.set(key, (preparing.get(key) || 0) + 1);
  try {
    const sea=key==='nezha';
    await prepare(ids,sea ? n=>onProgress?.(n*.80) : onProgress);
    if(sea){
      // Mount the scenery while the curtain is closed, before input and the
      // audio downbeat. Yield between plates so the loading view can paint.
      for(let i=0;i<3;i++){
        await new Promise(resolve=>setTimeout(resolve,0));
        const id='nezha-bg-'+(i+1);
        mountEastSea(screens.get(id),screens.get(id+'-near'),catalog.near[id],i);
        onProgress?.(.80+(i+1)*.05);
      }
      for(const id of ids){
        if(id.startsWith('nezha-')&&!id.startsWith('nezha-bg-'))mountLeather(screens.get(id),id);
      }
      onProgress?.(1);
    }
  } finally {
    const remaining = preparing.get(key) - 1;
    if (remaining) preparing.set(key, remaining);
    else preparing.delete(key);
  }
  stageUse.delete(key);
  stageUse.set(key, ids);
  while (stageUse.size > 2) stageUse.delete(stageUse.keys().next().value);
  const retained = new Set([...keepMap, ...[...stageUse.values()].flat()]);
  for (const active of preparing.keys()) for (const id of stageIds(active)) retained.add(id);
  for (const id of screens.keys()) {
    if (retained.has(id)) continue;
    if(id.startsWith('nezha-bg-'))unmountEastSea(screens.get(id));
    screens.delete(id);
    paintedShadows.delete(id);
    composed.delete(id);
  }
}

const aliases = {boat:'jiehuodu-boat', 'lantern-bearer':'npc-porter','pack-donkey':'npc-donkey'};

export function img(id) {
  id = aliases[id] || id;
  const base = screens.get(id);
  if (!base) return null;
  const cut = catalog.near[id];
  if (cut == null) return base;
  const near = screens.get(id + '-near');
  if (!near) return null;
  if (!composed.has(id)) {
    const flat = canvas(base.width, base.height);
    const g = flat.getContext('2d');
    g.drawImage(base, 0, 0);
    g.drawImage(near, 0, Math.round(base.height * cut));
    composed.set(id, flat);
  }
  return composed.get(id);
}

/** Draw a loose paper figure with the midpoint of its bottom edge on (x,y). */
export function sprite(g, id, x, y, height, mirror = false, angle = 0, alpha = 1) {
  const paper = img(id);
  if (!paper || height <= 0) return false;
  const width = height * paper.width / paper.height;
  g.save();
  g.globalAlpha *= clamp(alpha);
  if(id.startsWith('sea-')){
    g.imageSmoothingQuality='high';
    groundPrint(g,paper,x,y,height,[.5,1],mirror?-1:1,angle,Math.max(0,710-y));
  }
  g.translate(x,y); g.rotate(angle); g.scale(mirror ? -1 : 1, 1);
  g.drawImage(paper,-width / 2,-height,width,height);
  g.restore();
  return true;
}

const moods = {
  nezha: ['cave','surf','palace'], wukong: ['fire','leaves','clouds'],
  liangzhu: ['academy','blossoms','butterflies'], xixiang: ['temple','moon','window'],
  wjiapo: ['dust','dust','hearth'], baishe: ['willow','rain','rain'],
  jiehuodu: ['river','quay','lights'],
};
const wind = i => Math.sin(i * 17.218 + 1.38) * 1543.817 % 1;
const hash = i => Math.abs(wind(i));
const wrap = (x, span) => ((x % span) + span) % span;

function water(g, t, travel, night) {
  g.save();
  g.lineCap = 'round';
  for (let i = 0; i < 19; i++) {
    const x = wrap(hash(i+2)*1720 + travel*16 + t*(2+hash(i+40)*2), 1720)-55;
    const y = 719 + hash(i+4)*93 + Math.sin(t*.65+i)*1.4;
    const wave = (1+Math.sin(t*.94+i*1.8))*.5;
    g.strokeStyle = night ? 'rgba(255,197,107,' + (.05+.15*wave) + ')' : 'rgba(234,236,195,' + (.04+.17*wave) + ')';
    g.lineWidth = .75+wave;
    g.beginPath(); g.moveTo(x,y);
    g.quadraticCurveTo(x+8,y+1.6,x+10+hash(i+18)*19,y);
    g.stroke();
  }
  g.restore();
}

function rain(g, t, travel) {
  g.save(); g.lineWidth = 1.1; g.strokeStyle='rgba(185,223,214,.23)';
  g.beginPath();
  for (let i=0;i<58;i++) {
    const k = hash(i+177), top = wrap(1090*k + t*(235+90*k), 980)-75;
    const x = wrap(hash(i+70)*1740 + travel*24 - t*(62+40*k),1740)-70;
    g.moveTo(x,top); g.lineTo(x-3-k*4,top+11+k*10);
  }
  g.stroke(); g.restore();
}

function petals(g, t, travel, green) {
  g.save();
  for (let i=0;i<13;i++) {
    const k=hash(i+93);
    const x=wrap(1710*hash(i+38)+t*(8+9*k)+Math.sin(t*.7+i)*17+travel*40,1710)-45;
    const y=wrap(870*k+t*(9+11*k),805)-36;
    g.save();g.translate(x,y);g.rotate(i+t*(.4+k));
    g.scale(1,.3+.7*Math.abs(Math.cos(i+t*.62)));
    g.fillStyle=green?'rgba(105,120,66,.56)':'rgba(222,158,148,.74)';
    g.beginPath();g.moveTo(-4,0);g.quadraticCurveTo(-1,-3.5,4,-.4);g.quadraticCurveTo(.3,3.3,-4,0);g.fill();g.restore();
  }
  g.restore();
}

function atmosphere(g, mood, t, travel) {
  if (['river','quay','lights','surf','cave','palace','willow','rain'].includes(mood)) {
    water(g,t,travel,mood==='lights');
  }
  if (mood==='rain') rain(g,t,travel);
  if (['blossoms','butterflies','leaves','willow'].includes(mood)) {
    petals(g,t,travel,mood==='leaves'||mood==='willow');
  }
  if (mood==='fire') fireAir(g,t,travel);
  if (mood==='willow') willowSway(g,t);
  if (mood==='temple'||mood==='moon'||mood==='window') leafFall(g,t,travel);
  if (mood==='clouds'||mood==='cave'||mood==='palace') {
    g.save();
    for(let i=0;i<7;i++){
      const k=hash(i+73), x=wrap(k*1750 + t*(3+k*4) + travel*20,1810)-110;
      const y=(mood==='clouds'?540:280)+hash(i+16)*150+8*Math.sin(t*.17+i);
      const gradient=g.createRadialGradient(x,y,0,x,y,83+28*k);
      gradient.addColorStop(0,'rgba(240,233,196,.055)');gradient.addColorStop(1,'rgba(240,233,196,0)');
      g.fillStyle=gradient;g.fillRect(x-114,y-114,228,228);
    }
    g.restore();
  }
  if (mood==='fire'||mood==='hearth'||mood==='lights'||mood==='dust'||mood==='academy') {
    const ember=mood==='fire'||mood==='hearth';
    g.save();
    for(let i=0;i<(ember?20:8);i++){
      const k=hash(i+80), u=wrap(t*(ember?20+16*k:4+k*4)+k*800,800)/800;
      const x=wrap(hash(i+52)*1660+travel*22+Math.sin(t*.48+i)*13,1670)-30;
      const y=780-u*(ember?590:480);
      g.fillStyle=ember?'rgba(255,169,68,'+(.43*Math.sin(Math.PI*u))+')':'rgba(246,218,152,'+(.23*Math.sin(Math.PI*u))+')';
      g.beginPath();g.ellipse(x,y,1.3+k,ember?2.5+k:1.4+k,-.34,0,Math.PI*2);g.fill();
    }
    g.restore();
  }
}

/* ---- living scenery -------------------------------------------------------
   The painted plates stay still; these layers are what the lamp and wind move.
   Everything is drawn in plate space so the camera parallax carries it along. */
const smoothstep=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};

/** Warp only the bamboo seen through the academy window. Columns of the plate
 *  are redrawn a few pixels sideways; the carved frame outside the clip never
 *  moves, so the window keeps its edge while the grove breathes. */
function bambooWind(g,plate,t,dx){
  const x=238,y=206,w=842,h=246;
  g.save();
  const clip=new Path2D(),r=36;
  clip.moveTo(x+r,y);clip.lineTo(x+w-r,y);clip.quadraticCurveTo(x+w,y,x+w,y+r);
  clip.lineTo(x+w,y+h);clip.lineTo(x,y+h);clip.lineTo(x,y+r);
  clip.quadraticCurveTo(x,y,x+r,y);clip.closePath();
  g.clip(clip);
  const sx=plate.width/W,sy=plate.height/H,slice=12;
  for(let col=0;col<w;col+=slice){
    const edge=Math.min(1,smoothstep(0,62,col),smoothstep(0,62,w-col-slice));
    const top=smoothstep(0,26,y+8),bottom=smoothstep(0,24,y+h);
    const amp=6.4*edge*Math.min(top,bottom);
    const phase=(x+col)*.0072;
    const shift=amp*(Math.sin(t*1.02+phase)+.42*Math.sin(t*1.87+phase*2.3+1.1));
    g.drawImage(plate,(x+col)*sx,y*sy,(slice+2)*sx,h*sy,x+col+shift,y,slice+2.6,h);
  }
  // Loose leaves crossing the light, darker than the painted grove.
  for(let i=0;i<9;i++){
    const k=hash(i+311),px=x+((k*w+t*(11+7*k))%(w+40))-20;
    const py=y+30+hash(i+87)*(h-60)+Math.sin(t*.8+i)*9;
    g.save();g.translate(px,py);g.rotate(t*(.5+k)+i);
    g.fillStyle='rgba(42,63,38,'+(.16+.12*Math.sin(t*1.1+i))+')';
    g.beginPath();g.ellipse(0,0,7+3*k,1.9,0,0,Math.PI*2);g.fill();g.restore();
  }
  g.restore();
}

function fireAir(g,t,travel){
  // Heat above the lava plain: thin, slowly rising bands.
  g.save();g.lineCap='round';
  for(let i=0;i<15;i++){
    const y=470+i*15+Math.sin(t*.7+i)*4,x=690+((i*71+travel*24)%430);
    const w=110+hash(i+40)*120;
    g.strokeStyle='rgba(255,196,120,'+(.022+.02*(1+Math.sin(t*1.4+i))/2)+')';
    g.lineWidth=1.1;
    g.beginPath();g.moveTo(x,y);
    g.quadraticCurveTo(x+w*.35,y-5-Math.sin(t*1.6+i)*3,x+w*.7,y+2,x+w,y-2);
    g.stroke();
  }
  // Flame tongues in the cracks along the near ledge: soft overlapping
  // tongues rather than hard triangles, so they read as fire, not pennants.
  g.globalCompositeOperation='lighter';
  for(let c=0;c<5;c++){
    const cx=[36,50,64,82,104][c];
    for(let s=0;s<1;s++){
      const bx=cx+(s-1)*11+(hash(c*7+s)-.5)*10;
      const by=758+hash(c*3+s)*10;
      const hgt=44+hash(c*5+s*2)*48;
      const wide=5.2+hash(c*9+s)*2.4;
      const sway=Math.sin(t*(2.1+s*.3)+c*1.7+s)*7;
      const grad=g.createLinearGradient(bx,by,bx,by-hgt);
      grad.addColorStop(0,'rgba(255,94,30,.55)');
      grad.addColorStop(.45,'rgba(255,146,48,.34)');
      grad.addColorStop(.78,'rgba(255,196,92,.18)');
      grad.addColorStop(1,'rgba(255,230,160,0)');
      g.fillStyle=grad;
      g.beginPath();
      g.moveTo(bx-wide,by);
      let px=bx-wide,py=by;
      for(let k=1;k<=9;k++){
        const u=k/9,y=by-hgt*u;
        const x=bx-wide*Math.pow(1-u,.55)+sway*u*u+Math.sin(t*2.8+c+s+k*.8)*u*3;
        g.quadraticCurveTo(px+(x-px)*.35,py+(y-py)*.6,x,y);px=x;py=y;
      }
      for(let k=8;k>=0;k--){
        const u=k/9,y=by-hgt*u;
        const x=bx+wide*Math.pow(1-u,.55)+sway*u*u+Math.sin(t*2.5+c+s+k*.6)*u*2.6;
        g.quadraticCurveTo(px+(x-px)*.4,py+(y-py)*.6,x,y);px=x;py=y;
      }
      g.closePath();g.fill();
      // A hot core, thin and slightly off-centre.
      g.fillStyle='rgba(255,236,178,'+(.20+.08*Math.sin(t*3.7+c+s))+')';
      g.beginPath();
      g.moveTo(bx-2.2,by);
      g.quadraticCurveTo(bx-3+sway*.4,by-hgt*.32,bx+sway*.55,by-hgt*.62);
      g.quadraticCurveTo(bx+3+sway*.4,by-hgt*.3,bx+2.2,by);
      g.closePath();g.fill();
    }
  }
  const glow=g.createRadialGradient(150,745,6,150,745,230);
  glow.addColorStop(0,'rgba(255,150,58,'+(.10+.035*Math.sin(t*2.1))+')');glow.addColorStop(1,'rgba(255,120,30,0)');
  g.fillStyle=glow;g.fillRect(0,600,420,220);
  g.globalCompositeOperation='source-over';
  g.restore();
}

function willowSway(g,t){
  g.save();g.lineCap='round';
  const roots=[[36,34],[118,66],[206,40],[286,104],[382,58],[452,100]];
  for(let s=0;s<roots.length;s++){
    const [rx,ry]=roots[s],len=170+hash(s+13)*130,sway=Math.sin(t*.72+s*1.4)*14;
    const tipX=rx+18+sway,tipY=ry+len;
    g.strokeStyle='rgba(124,112,58,.72)';g.lineWidth=1.7;
    g.beginPath();g.moveTo(rx,ry);
    g.bezierCurveTo(rx+10,ry+len*.32,rx-8+sway*.4,ry+len*.68,tipX,tipY);
    g.stroke();
    for(let j=0;j<9;j++){
      const u=(j+1)/10,uu=1-u;
      const px=uu*uu*uu*rx+3*uu*uu*u*(rx+10)+3*uu*u*u*(rx-8+sway*.4)+u*u*u*tipX;
      const py=uu*uu*uu*ry+3*uu*uu*u*(ry+len*.32)+3*uu*u*u*(ry+len*.68)+u*u*u*tipY;
      const ang=.9+Math.sin(t*.9+s+j)*.22;
      g.save();g.translate(px,py);g.rotate(ang);
      g.fillStyle='rgba(196,178,96,.55)';
      g.beginPath();g.ellipse(9,0,10,1.9,0,0,Math.PI*2);g.fill();g.restore();
    }
  }
  g.restore();
}

function leafFall(g,t,travel){
  g.save();
  for(let i=0;i<11;i++){
    const k=hash(i+401);
    const x=wrap(1680*k+t*(6+8*k)+Math.sin(t*.6+i)*22+travel*30,1700)-50;
    const y=wrap(760*k+t*(7+9*k),720)-20;
    g.save();g.translate(x,y);g.rotate(i+t*(.35+k));
    g.fillStyle='rgba(84,70,96,'+(.20+.18*k)+')';
    g.beginPath();g.ellipse(0,0,5+3*k,1.7,0,0,Math.PI*2);g.fill();g.restore();
  }
  g.restore();
}

/**
 * Far silk, middle painted scenery and the separately cut downstage wing.
 * Unequal camera travel gives depth; backgrounds stay registered at rest.
 */
export function background(g, key, act = 0, camera = .5, time = 0) {
  key=keyName(key);
  const index=clamp(Math.floor(act),0,2), id=key+'-bg-'+(index+1);
  const plate=screens.get(id), near=screens.get(id+'-near');
  if(!plate || !near) return false;
  if(key==='nezha'){
    eastSea(g,plate,near,catalog.near[id],index,camera,time);
    return true;
  }
  leaveEastSea(g);
  const travel=(clamp(camera)-.5)*2;
  const top=catalog.near[id]*H;
  if(key==='xixiang'){
    g.drawImage(plate,0,0,W,H);
    atmosphere(g,moods[key][index],time,0);
    g.drawImage(near,0,top,W,H-top);
    return true;
  }
  g.save();
  // A common narrow overdraw allows each layer to move without exposing a canvas edge.
  const overscan=46, wide=W+2*overscan, distant=travel*-9, middle=travel*-23;
  // A continuous change in displacement across the horizon avoids cutting roofs and
  // mountains at a straight horizontal seam. All vertical coordinates stay fixed.
  const band=30;
  for(let y=0;y<H;y+=band){
    const height=Math.min(band,H-y);
    const progress=clamp(((y+height/2)/H-.23)/.48);
    const s=progress*progress*(3-2*progress);
    const dx=distant+(middle-distant)*s;
    const sy=y*plate.height/H, sh=height*plate.height/H;
    g.drawImage(plate,0,sy,plate.width,Math.min(plate.height-sy,sh+.8),-overscan+dx,y,wide,height+.65);
  }
  if(key==='liangzhu'&&index===0)bambooWind(g,plate,time,distant);
  atmosphere(g,moods[key][index],time,travel);
  const closeOffset=travel*-42, closeOver=overscan;
  g.drawImage(near,-closeOver+closeOffset,top,W+closeOver*2,H-top);
  g.restore();
  return true;
}

function inkShadow(id) {
  if(paintedShadows.has(id)) return paintedShadows.get(id);
  const im=screens.get(id);
  const shade=canvas(Math.max(1,Math.round(im.width/3)),Math.max(1,Math.round(im.height/3)));
  const s=shade.getContext('2d');
  s.drawImage(im,0,0,shade.width,shade.height);
  s.globalCompositeOperation='source-in'; s.fillStyle='#442d2b';s.fillRect(0,0,shade.width,shade.height);
  paintedShadows.set(id,shade);
  return shade;
}

function solveArm(start, goal, upper, lower, side) {
  const d=distance(start,goal);
  if(d<.1) return point(start.x+side*upper,start.y);
  const reach=clamp(d,Math.abs(upper-lower)+.01,upper+lower-.01);
  const along=(upper*upper-lower*lower+reach*reach)/(2*reach);
  const across=Math.sqrt(Math.max(0,upper*upper-along*along))*side;
  const ux=(goal.x-start.x)/d, uy=(goal.y-start.y)/d;
  return point(start.x+ux*along-uy*across,start.y+uy*along+ux*across);
}

function atPin(g,id,pin,at,scale,angle,flip,shadow,motion) {
  const im=shadow?inkShadow(id):screens.get(id);
  const [w,h]=catalog.sizes[id];
  g.save();g.translate(at.x,at.y);g.rotate(angle);g.scale(scale*flip,scale);
  if(!shadow&&id.startsWith('nezha-'))leatherPart(g,im,id,-pin[0]*w,-pin[1]*h,w,h,motion);
  else g.drawImage(im,-pin[0]*w,-pin[1]*h,w,h);
  g.restore();
}

function between(g,id,a,b,from,to,flip,shadow) {
  const [w,h]=catalog.sizes[id], dx=(b[0]-a[0])*w, dy=(b[1]-a[1])*h;
  const length=Math.hypot(dx,dy);
  if(length<1) return;
  const angle=Math.atan2(to.y-from.y,to.x-from.x)-Math.atan2(dy,dx*flip);
  atPin(g,id,a,from,distance(from,to)/length,angle,flip,shadow);
}

function bamboo(g,from,to,weight,alpha) {
  g.save();g.globalAlpha*=alpha;g.lineWidth=weight;g.strokeStyle='#472f1e';g.lineCap='round';
  g.beginPath();g.moveTo(from.x,from.y);g.lineTo(to.x,to.y);g.stroke();
  g.restore();
}

/** x,y anchor the sole in virtual screen pixels. Explicit front/rear targets use the same space. */
export function puppet(g,key,who,x,y,height,pose={}) {
  key=keyName(key);
  const partner=who==='partner'||who===1;
  const rig=catalog.rigs[key+'-'+(partner?'partner':'hero')];
  if(!rig||!screens.has(rig.body)||height<=0) return null;
  const foot=point(x,y), sole=rig.sole||[.51,.996], [bw,bh]=catalog.sizes[rig.body];
  const natural=partner?-1:1, flip=pose.mirror?-1:pose.facing && Math.sign(pose.facing)!==natural?-1:1;
  const breathing=key==='nezha'?Math.sin((pose.time||0)*1.85)*.51*(1-clamp(Math.abs(pose.speed||0)/140)):0;
  const facing=natural*flip, lean=((pose.lean||0)+breathing)*RAD, s=Math.sin(lean),c=Math.cos(lean),unit=height/bh;
  const onBody=uv=>{
    const lx=(uv[0]-sole[0])*bw*unit*flip, ly=(uv[1]-sole[1])*height;
    return point(x+lx*c-ly*s,y+lx*s+ly*c);
  };
  const shoulder=onBody(rig.shoulder||rig.elbow||[.48,.30]);
  let elbow=onBody(rig.elbow||[.49,.42]);
  let front=onBody(rig.rest||[.68,.51]), rear=onBody(rig.other||[.42,.52]);
  const depth=clamp(pose.depth||0), reach=clamp(pose.reach||0);
  const walk=clamp(pose.walk ?? Math.abs(pose.speed||0)/235);
  const stride=Math.sin(pose.stride||0)*walk, lift=clamp((pose.lift||0)/105);
  const legs=rig.legs&&(walk>.008||lift>.008);
  let rearShoulder, rearElbow;
  if(rig.arm) {
    let target=pose.front;
    if(!isPoint(target)) {
      if(partner && rig.rest) {
        const [aw,ah]=catalog.sizes[rig.arm];
        const dx=(rig.armTip[0]-rig.armRoot[0])*aw*unit*flip;
        const dy=(rig.armTip[1]-rig.armRoot[1])*ah*unit;
        target=point(elbow.x+dx*c-dy*s+facing*reach*height*.04,elbow.y+dx*s+dy*c-reach*height*.11);
      } else {
        target=point(shoulder.x+facing*height*(.20+.12*reach+.025*stride),
          shoulder.y+height*(.24-.23*reach+.024*stride));
      }
    }
    front=point(target.x,target.y);
    if(rig.upper) {
      const upper=rig.twoArms?height*.235:distance(shoulder,elbow);
      const lower=height*(rig.twoArms ? .224 : .234);
      // Keep the shape of the original plates while ensuring the hand really reaches the handle.
      const adaptation=Math.max(1,distance(shoulder,front)/(upper+lower)*1.015);
      elbow=solveArm(shoulder,front,upper*adaptation,lower*adaptation,facing);
      if(rig.twoArms){
        rearShoulder=point(shoulder.x-11*facing,shoulder.y+4);
        rear=isPoint(pose.rear)?pose.rear:point(rearShoulder.x+facing*height*.115,rearShoulder.y+height*.33);
        rearElbow=solveArm(rearShoulder,rear,height*.228,height*.218,facing);
      }
    }
  }
  g.save();g.globalAlpha*=clamp(pose.alpha??1);
  if(key==='nezha'){
    g.imageSmoothingQuality='high';
    groundPrint(g,screens.get(rig.body),x,y,height,sole,flip,lean,pose.lift||0);
  }
  if(pose.rods!==false){
    const end=Math.max(837,y+height*.22);
    bamboo(g,shoulder,point(x-facing*height*.19,end),2,.28);
    bamboo(g,front,point(x+facing*height*.22,end-5),1.8,.34);
    if(rig.other||rig.twoArms) bamboo(g,rear,point(x+facing*height*.065,end-1),1.5,.28);
  }
  for(const shadow of [true,false]){
    g.save();
    if(shadow) {
      const offset=key==='nezha'?1.7:3;
      g.globalAlpha*=(key==='nezha'?.12:.17)+depth*.14;g.translate(offset+depth*11,offset+depth*5);
    }
    else if(depth)g.globalAlpha*=1-depth*.11;
    if(legs){
      atPin(g,key+'-leg-b',rig.legs[3],onBody(rig.legs[1]),unit,lean+(.39*stride+.52*lift)*flip,flip,shadow);
    }
    if(rig.twoArms){
      g.save();
      if(!shadow)g.globalAlpha*=.85;
      between(g,rig.upper,rig.upperRoot,rig.upperTip,rearShoulder,rearElbow,flip,shadow);
      between(g,rig.arm,rig.armRoot,rig.armTip,rearElbow,rear,flip,shadow);
      g.restore();
    } else if(rig.upper){
      between(g,rig.upper,rig.upperRoot,rig.upperTip,shoulder,elbow,flip,shadow);
    }
    atPin(g,legs?key+'-stride-core':rig.body,sole,foot,unit,lean,flip,shadow,{time:pose.time,walk});
    if(legs) atPin(g,key+'-leg-a',rig.legs[2],onBody(rig.legs[0]),unit,lean-(.43*stride+.44*lift)*flip,flip,shadow);
    if(rig.twoArms) between(g,rig.upper,rig.upperRoot,rig.upperTip,shoulder,elbow,flip,shadow);
    if(rig.arm) between(g,rig.arm,rig.armRoot,rig.armTip,elbow,front,flip,shadow);
    g.restore();
  }
  g.restore();
  return {front,rear,shoulder,foot,elbow};
}
