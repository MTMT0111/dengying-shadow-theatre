import catalog from './assets/art/catalog.js';
import {carveCostume} from './costume-cuts.js';
import {eastSea,leaveEastSea,groundPrint,leatherPart,mountEastSea,mountLeather,unmountEastSea} from './nezha-scenery.js';

// The perforated costume uses the original arm plates. Register its pins
// in the same normalized body space so hand targets stay in world coordinates.
catalog.sizes['jiehuodu-core']=[725,2170];
catalog.sizes['jiehuodu-child']=[987,1594];
Object.assign(catalog.rigs['jiehuodu-hero'],{shoulder:[.544,.248],sole:[.578,.996]});
catalog.rigs['jiehuodu-partner'].rest=[.118,.307];
const assetRoot = new URL('./assets/art/', import.meta.url);
const screens = new Map();
const loading = new Map();
const paintedShadows = new Map();
const composed = new Map();
const stageUse = new Map();
const preparing = new Map();
const mapIds = ['map', 'map-title', 'npc-porter', 'npc-carrier', 'npc-donkey'];
const keepMap = new Set(mapIds);
const plates = {
  'jiehuodu-core':'jiehuodu-carved', 'jiehuodu-child':'jiehuodu-carved-child',
  'jiehuodu-bg-1':'jiehuodu-lantern-1',
  'jiehuodu-bg-2':'jiehuodu-lantern-2', 'jiehuodu-bg-3':'jiehuodu-lantern-3'
};
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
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

function readPlate(id, file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = async () => {
      try {
        if (image.decode) await image.decode();
        screens.set(id, carveCostume(id,image));
        resolve();
      } catch (e) { reject(e); }
    };
    image.onerror = () => reject(new Error('无法读取画件 ' + id));
    image.src = new URL(file + '.webp', assetRoot).href;
  });
}

async function restorePlate(id) {
  const file=plates[id] || id;
  try {
    await readPlate(id, file);
    return;
  } catch {
    await new Promise(resolve=>setTimeout(resolve,200));
  }
  try {
    await readPlate(id, file);
  } catch(error) {
    // Preserve each opponent's outline, scale and behaviour when the full plate is unavailable.
    if (catalog.monsters.includes(id)) return readPlate(id, 'small/'+id+'-small');
    if (id.startsWith('jiehuodu-') && plates[id]) return readPlate(id, id);
    throw error;
  }
}

function load(id) {
  if (screens.has(id)) return Promise.resolve();
  if (loading.has(id)) return loading.get(id);
  const task = restorePlate(id).finally(() => loading.delete(id));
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

// Previews share the articulated cast. Only fetch the two selected roles,
// keeping them out of the critical path for opening the scroll.
export async function preparePreview(key) {
  const ids=new Set();
  for (const role of ['hero','partner']) {
    const rig = catalog.rigs[key + '-' + role];
    for (const id of [rig.body,rig.arm,rig.upper]) if (id) ids.add(id);
  }
  await prepare([...ids]);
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
    const y = Math.round(base.height * cut);
    g.drawImage(near, 0, y, base.width, base.height-y);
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

// Keep the carved window registered to the moving backplate.
function bambooWind(g,t){
  const x=238,y=206,w=842,h=246;
  g.save();
  const clip=new Path2D(),r=36;
  clip.moveTo(x+r,y);clip.lineTo(x+w-r,y);clip.quadraticCurveTo(x+w,y,x+w,y+r);
  clip.lineTo(x+w,y+h);clip.lineTo(x,y+h);clip.lineTo(x,y+r);
  clip.quadraticCurveTo(x,y,x+r,y);clip.closePath();
  g.clip(clip);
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
  if(reduce.matches){time=0;camera=.5;}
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
  if(key==='liangzhu'&&index===0)bambooWind(g,time);
  atmosphere(g,moods[key][index],time,travel);
  const closeOffset=travel*-42, closeOver=overscan;
  g.drawImage(near,-closeOver+closeOffset,top,W+closeOver*2,H-top);
  g.restore();
  return true;
}

import {piercedPlate,gait,walkPlate,sleeve} from './leather.js';

// A neckline support plus a control wire at each cuff. Points are normalized
// against the body, except for cuffs painted on a separate forearm piece.
//                    collar       front cuff     rear cuff (null for clasped hands)
const tethers = {
  'jiehuodu-core':       [[.589,.232],[.639,.483],[.639,.483]],
  'jiehuodu-child':      [[.576,.318],[.215,.319],[.847,.474]],
  'liangzhu-core':       [[.526,.267],[.630,.261],[.360,.477]],
  'liangzhu-partner-core':[[.474,.273],[.423,.119],[.918,.457]],
  'wjiapo-core':         [[.512,.246],[.631,.420],[.312,.483]],
  'wjiapo-partner-core': [[.548,.341],[.416,.262],[.805,.580]],
  'baishe-core':         [[.558,.253],[.713,.339],[.363,.478]],
  'baishe-partner-core': [[.465,.313],[.443,.165],[.579,.578]],
  'xixiang-core':        [[.525,.253],[.641,.232],[.393,.466]],
  'xixiang-partner':     [[.505,.325],[.310,.323],null],
  'nezha-core':          [[.579,.361],[.653,.524],[.452,.548]],
  'nezha-partner-core':  [[.546,.357],[.388,.135],[.738,.577]],
  'wukong-core':         [[.682,.371],[.600,.596],[.381,.561]],
  'wukong-partner-core': [[.569,.303],[.435,.139],[.754,.559]],
};

// The projection is taken from the same pierced parts as the visible figure.
// Alpha at every cutout survives, even inside the smallest sleeve patterns.
function inkShadow(id) {
  if(paintedShadows.has(id)) return paintedShadows.get(id);
  const im=piercedPlate(id,screens.get(id)), k=Math.min(1,600/Math.max(im.width,im.height));
  const shade=canvas(Math.max(1,Math.round(im.width*k)),Math.max(1,Math.round(im.height*k)));
  const s=shade.getContext('2d');
  s.drawImage(im,0,0,shade.width,shade.height);
  s.globalCompositeOperation='source-in';
  s.fillStyle='#291008';s.fillRect(0,0,shade.width,shade.height);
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
  const im=shadow?inkShadow(id):piercedPlate(id,screens.get(id));
  const [w,h]=catalog.sizes[id];
  g.save();g.translate(at.x,at.y);g.rotate(angle);g.scale(scale*flip,scale);
  if(id.startsWith('nezha-'))leatherPart(g,im,id,-pin[0]*w,-pin[1]*h,w,h,motion);
  else g.drawImage(im,-pin[0]*w,-pin[1]*h,w,h);
  g.restore();
}

// Resolve the cut plate's two pins before painting either pass. Only its
// longitudinal axis follows the hand's reach; the sleeve keeps its width.
function link(id,root,tip,from,to,flip,unit) {
  const [w,h]=catalog.sizes[id];
  const dx=(tip[0]-root[0])*w*flip, dy=(tip[1]-root[1])*h;
  const length=Math.hypot(dx,dy), span=Math.max(.001,distance(from,to));
  const a=dx/length,b=dy/length, c=(to.x-from.x)/span,s=(to.y-from.y)/span;
  const along=span/length,across=Math.sqrt(along*clamp(unit,along*.64,along*1.75));
  const xx=(c*a*along+s*b*across)*flip, xy=(s*a*along-c*b*across)*flip;
  const yx=c*b*along-s*a*across, yy=s*b*along+c*a*across;
  return {
    locate(uv){
      const x=(uv[0]-root[0])*w,y=(uv[1]-root[1])*h;
      return point(from.x+x*xx+y*yx,from.y+x*xy+y*yy);
    },
    paint(g,shadow){
      g.save();g.transform(xx,xy,yx,yy,from.x,from.y);
      if(id==='jiehuodu-arm'){
        // Keep the hand and its embroidered cuff above the hanging sleeve.
        g.beginPath();g.rect((.560-root[0])*w,-root[1]*h,w,h);g.clip();
      }
      g.drawImage(shadow?inkShadow(id):screens.get(id),-root[0]*w,-root[1]*h,w,h);
      g.restore();
    }
  };
}

function bamboo(g,pin,end,width,shadow) {
  const length=distance(pin,end);
  if(length<1)return;
  g.save();g.translate(pin.x,pin.y);g.rotate(Math.atan2(pin.x-end.x,end.y-pin.y));
  // Narrow wire loop to a tapered bamboo shaft. Lashings are fixed to the
  // shaft, so a lifted wrist carries its bindings along with it.
  const neck=width*4.5;
  g.beginPath();g.moveTo(-width*.20,0);g.lineTo(-width*.29,neck);
  g.lineTo(-width*.60,length);g.lineTo(width*.60,length);
  g.lineTo(width*.29,neck);g.lineTo(width*.20,0);g.closePath();
  g.fillStyle=shadow?'#2e1509':'#241007';g.fill();
  if(!shadow){
    g.beginPath();g.moveTo(-width*.18,neck);g.lineTo(-width*.36,length);
    g.lineTo(width*.08,length);g.lineTo(0,neck);g.closePath();
    g.fillStyle='#945228';g.fill();
    for(const at of [neck,neck+width*2.1,length-width*8]){
      if(at<neck||at+width>=length)continue;
      const span=width*(.99+.39*at/length);
      g.fillStyle='#321205';g.fillRect(-span*.5,at,span,width*1.55);
      g.fillStyle='#ba5326';g.fillRect(-span*.40,at+width*.26,span*.79,width*.93);
      g.fillStyle='#e0af5d';g.fillRect(-span*.50,at+width*.87,span,width*.24);
    }
  }
  g.restore();
}

// Oxhide washers and two crossing stitches over the rotating pivots.
function knot(g,pin,r) {
  g.save();g.translate(pin.x,pin.y);g.scale(r,r);
  for(const [radius,color] of [[1,'#34110a'],[.79,'#d99139'],[.55,'#60280c']]){
    g.beginPath();g.arc(0,0,radius,0,Math.PI*2);g.fillStyle=color;g.fill();
  }
  g.strokeStyle='#ffe6a2';g.lineWidth=.22;g.lineCap='round';
  g.beginPath();g.moveTo(-.32,-.33);g.lineTo(.32,.33);
  g.moveTo(.32,-.33);g.lineTo(-.32,.33);g.stroke();g.restore();
}


/** x,y anchor the sole in virtual screen pixels. Explicit front/rear targets use the same space. */
export function puppet(g,key,who,x,y,height,pose={}) {
  key=keyName(key);
  const partner=who==='partner'||who===1;
  const rig=catalog.rigs[key+'-'+(partner?'partner':'hero')];
  if(!rig||!screens.has(rig.body)||height<=0) return null;
  const step=gait(rig.body,pose,height);
  const foot=point(x,y), sole=rig.sole||[.51,.996], [bw,bh]=catalog.sizes[rig.body];
  const natural=partner?-1:1, flip=pose.mirror?-1:pose.facing && Math.sign(pose.facing)!==natural?-1:1;
  const t=reduce.matches?0:pose.time||0;
  const breathing=t?Math.sin(t*(partner?1.73:1.85)+(partner?.86:0))*.48*(1-clamp(Math.abs(pose.speed||0)/140)):0;
  const facing=natural*flip, lean=((pose.lean||0)+breathing)*RAD, s=Math.sin(lean),c=Math.cos(lean),unit=height/bh;
  const onBody=uv=>{
    const lx=(uv[0]-sole[0])*bw*unit*flip, ly=(uv[1]-sole[1])*height;
    return point(x+lx*c-ly*s,y+lx*s+ly*c+(step?.bob??0));
  };
  const shoulder=onBody(rig.shoulder||rig.elbow||[.48,.30]);
  let elbow=onBody(rig.elbow||[.49,.42]);
  let front=onBody(rig.rest||[.68,.51]), rear=onBody(rig.other||[.42,.52]);
  const depth=clamp(pose.depth||0), reach=clamp(pose.reach||0);
  const walk=clamp(pose.walk ?? Math.abs(pose.speed||0)/235);
  const stride=Math.sin(pose.stride||0)*walk, lift=clamp((pose.lift||0)/105);
  const legs=rig.legs&&(walk>.008||lift>.008)&&screens.has(key+'-stride-core');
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
      const upper=rig.twoArms?height*.202:Math.max(height*.135,distance(shoulder,elbow));
      const lower=height*(rig.twoArms ? .213 : .252);
      // Keep the shape of the original plates while ensuring the hand really reaches the handle.
      const adaptation=Math.max(1,distance(shoulder,front)/(upper+lower)*1.015);
      elbow=solveArm(shoulder,front,upper*adaptation,lower*adaptation,facing);
      if(rig.twoArms){
        rearShoulder=point(shoulder.x-height*.031*facing,shoulder.y+height*.013);
        rear=isPoint(pose.rear)?pose.rear:point(rearShoulder.x-facing*height*.064,rearShoulder.y+height*.25);
        rearElbow=solveArm(rearShoulder,rear,height*.188,height*.200,facing);
      }
    }
  }
  const [collarUV,cuffUV,backUV]=tethers[rig.body];
  const armUnit=rig.twoArms?unit*.39:unit;
  const upperLink=(a,b)=>link(rig.upper,rig.upperRoot,rig.upperTip,a,b,flip,armUnit);
  const lowerLink=(a,b)=>link(rig.arm,rig.armRoot,rig.armTip,a,b,flip,armUnit);
  const upper=rig.upper&&!rig.twoArms&&upperLink(shoulder,elbow), lower=rig.arm&&lowerLink(elbow,front);
  const farLower=rig.twoArms&&lowerLink(rearElbow,rear);
  const collar=onBody(collarUV);
  const cuff=lower?lower.locate(cuffUV):onBody(cuffUV);
  const back=farLower?farLower.locate(backUV):backUV&&onBody(backUV);
  const rods=pose.rods!==false;
  const rodEnd=Number.isFinite(pose.rodEnd)?pose.rodEnd:910;
  const size=clamp(height/350,.18,1.45);
  const support=point(x-facing*height*.28,rodEnd);
  const control=point(x+(cuff.x-x)*.43+facing*height*.13,rodEnd);
  const farControl=back&&point(x+(back.x-x)*.32-facing*height*.038,rodEnd);
  const motion={time:pose.time,walk};
  // Both sleeve layers hinge on the same elbow and wrist, including the shadow.
  const drift=reduce.matches?0:(pose.lag||0)*.16+Math.sin(t*2.47)*.029-walk*.096*facing;
  g.save();g.globalAlpha*=clamp(pose.alpha??1);
  if(key==='nezha'){
    g.imageSmoothingQuality='high';
    groundPrint(g,screens.get(rig.body),x,y,height,sole,flip,lean,pose.lift||0);
  }
  for(const shadow of [true,false]){
    g.save();
    if(shadow){
      // Project outward from the lamp at stage centre. Raising a figure away
      // from the screen spreads its shadow without moving the gameplay pins.
      const spread=1+(.009+depth*.02)*Math.min(size,1);
      const lightX=pose.lightX??800,lightY=pose.lightY??550;
      g.globalAlpha*=.31+depth*.08;
      g.translate(lightX,lightY);g.scale(spread,spread);g.translate(-lightX,-lightY);
    }else if(depth)g.globalAlpha*=1-depth*.11;
    if(rods){
      bamboo(g,collar,support,3.35*size,shadow);
      if(back)bamboo(g,back,farControl,2.4*size,shadow);
      bamboo(g,cuff,control,2.7*size,shadow);
    }
    if(legs)atPin(g,key+'-leg-b',rig.legs[3],onBody(rig.legs[1]),unit,lean+(.39*stride+.52*lift)*flip,flip,shadow);
    if(rig.twoArms){
      g.save();if(!shadow)g.globalAlpha*=.90;
      sleeve(g,rearShoulder,rearElbow,height,flip,false,shadow);
      sleeve(g,rearElbow,back,height,flip,true,shadow,drift*.76);
      farLower.paint(g,shadow);
      if(!shadow){
        knot(g,rearElbow,4.15*size);
        if(rods)knot(g,back,3.25*size);
      }
      g.restore();
    }else if(upper)upper.paint(g,shadow);
    if(step){
      const body=shadow?inkShadow(rig.body):piercedPlate(rig.body,screens.get(rig.body));
      walkPlate(g,body,step,foot,sole,[unit*bw,height],lean,flip,shadow);
    }else atPin(g,legs?key+'-stride-core':rig.body,sole,foot,unit,lean,flip,shadow,motion);
    if(legs)atPin(g,key+'-leg-a',rig.legs[2],onBody(rig.legs[0]),unit,lean-(.43*stride+.44*lift)*flip,flip,shadow);
    if(rig.twoArms){
      sleeve(g,shoulder,elbow,height,flip,false,shadow);
      sleeve(g,elbow,cuff,height,flip,true,shadow,drift);
    }
    if(lower)lower.paint(g,shadow);
    if(!shadow){
      if(rig.twoArms)knot(g,shoulder,4.45*size);
      if(lower)knot(g,elbow,4.55*size);
      if(rods){
        if(distance(collar,shoulder)>11*size || !rig.twoArms)knot(g,collar,3.6*size);
        knot(g,cuff,3.45*size);
        if(back&&!rig.twoArms)knot(g,back,3.25*size);
      }
    }
    g.restore();
  }
  g.restore();
  return {front,rear,shoulder,foot,elbow};
}
