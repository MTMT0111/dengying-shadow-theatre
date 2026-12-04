import {prepareMap,prepareStage,img,sprite,background,puppet} from './art.js';
import {createMap} from './map.js';
import {createTheatre} from './theatre.js';
import {StageSound} from './sound.js';
import {createCamera} from './camera.js';

const $=id=>document.getElementById(id);
const canvas=$('screen'), ctx=canvas.getContext('2d',{alpha:false});
const camera=createCamera(canvas);
const names={jiehuodu:'借火渡',nezha:'哪吒闹海',wukong:'三借芭蕉扇',liangzhu:'梁祝',xixiang:'西厢听琴',wjiapo:'武家坡',baishe:'游湖借伞'};
const route=Object.keys(names);
const guides={
  map:'点戏台开演，点桥路行走。拖动画面看戏图，数字 1–7 直接选戏。',
  jiehuodu:'按住发亮的签头，顺灯影提腕、压篙、挂灯。方向键也能操签。',
  nezha:'点敌人或按空格掷圈，点高处或按上方向键起跳。打通后往右入阵。',
  wukong:'走近妖怪挥棍，对空中的火蛾要跳起来。点敌人也能追上出招。',
  liangzhu:'走近同伴或发亮的物件，点它演下去。送别时可以选择同行的方式。',
  xixiang:'走到琴案，听示范，再按先后拨弦。琴弦可以直接点。',
  wjiapo:'到窑前认物，看纹样，挑出能与对方相合的那半件。',
  baishe:'到湖边接伞，走近同伴后递伞。两种演法都能抵达断桥。'
};
const icons={
  map:'<path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15"/>',
  audio:'<path d="M3 9h4l5-4v14l-5-4H3zM15 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/>',
  silent:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6-5 6"/>',
  levels:'<path d="M6 3v7m0 4v7m6-18v12m0 4v2m6-18v2m0 4v12M3 10h6m0 9h6m0-14h6M3 14h6m0 1h6m0-6h6"/>',
  full:'<path d="M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="2.7"/>'
};
function icon(id,key){$(id).innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[key]+'</svg>';}
icon('mapButton','map');icon('soundSettings','levels');icon('full','full');icon('pause','pause');
function stored(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
function store(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
const remembered=stored('dengying.seals.v1',[]);
const seals=new Set(Array.isArray(remembered)?remembered.filter(key=>route.includes(key)):[]);
const sound=new StageSound(), keys=new Set(),coarse=matchMedia('(pointer:coarse)');
const audioDialog=$('audioDialog'), soundSettings=$('soundSettings'), menuSoundSettings=$('menuSoundSettings');
let mode='loading', current='map', act=0, scene=null, map=null, paused=false, pointer=null;
let generation=0, requestKey='map', cueTime=0, t=0, previous=0, currentHint='';
let mapGesture=null, mapPosition=null;
let muted=stored('dengying.muted.v1',false)===true;
function setVolume(){sound.mute(muted);icon('mute',muted?'silent':'audio');$('mute').setAttribute('aria-label',muted?'开启声音':'静音');$('mute').setAttribute('aria-pressed',String(muted));}
setVolume();
function openSound(){void sound.unlock();}

const audioKey = 'dengying.audio.v1';
const savedAudio = stored(audioKey, {});
const audioControls = ['music', 'effects'].map(channel => {
  const volume = $(channel + 'Volume'), enabled = $(channel + 'Enabled'), percent = $(channel + 'Percent');
  const saved = savedAudio[channel];
  const level = saved?.volume;
  volume.value = Number.isFinite(level) ? Math.round(Math.max(0, Math.min(100, level))) : 100;
  enabled.checked = saved?.enabled !== false;
  for (const control of [volume, enabled]) control.addEventListener('input', () => {
    applyAudioSettings();
    store(audioKey, Object.fromEntries(audioControls.map(({channel, volume, enabled}) =>
      [channel, {volume: volume.valueAsNumber, enabled: enabled.checked}])));
  });
  return {channel, volume, enabled, percent};
});
function applyAudioSettings() {
  const levels = audioControls.map(({volume, enabled, percent}) => {
    const value = volume.valueAsNumber;
    percent.textContent = value + '%';
    volume.setAttribute('aria-valuetext', percent.textContent);
    return enabled.checked ? value / 100 : 0;
  });
  sound.setLevels(...levels);
}
applyAudioSettings();

let audioOpener;
function showAudioSettings(opener) {
  if (audioDialog.open || mode === 'loading') return;
  releaseInputs();
  audioOpener = opener;
  openSound();
  audioDialog.showModal();
}
soundSettings.addEventListener('click', () => showAudioSettings(soundSettings));
menuSoundSettings.addEventListener('click', () => showAudioSettings(menuSoundSettings));
audioDialog.addEventListener('close', () => {
  const target = paused && audioOpener !== menuSoundSettings ? $('resume') : audioOpener;
  target?.focus({preventScroll: true});
});

function say(text,seconds=4.1){$('cue').textContent=text;$('cue').classList.toggle('visible',!!text);cueTime=seconds;}
function resize(){
  if(camera.resize()&&pointer!==null)releaseInputs();
}
window.addEventListener('resize',resize);resize();
new ResizeObserver(resize).observe(canvas);
coarse.addEventListener('change',()=>setMode(mode));
function setMode(value){
  mode=value;$('stage').dataset.mode=value;
  $('loading').hidden=value!=='loading';$('curtainCall').hidden=value!=='end';
  $('stageDots').hidden=!['play','end'].includes(value);
  $('mapButton').hidden=current==='map';
  $('pad').hidden=!(coarse.matches&&value==='play'&&!paused);
  $('pause').disabled=soundSettings.disabled=value==='loading';$('menu').hidden=!paused;
}
function releaseInputs(){
  for(const code of keys){if(mode==='map')map?.key(code,false);else scene?.key(code,false);}
  for(const code of ['ShiftLeft','ShiftRight'])map?.key(code,false);
  keys.clear();scene?.cancel?.();pointer=null;mapGesture=null;canvas.style.cursor='';
}
function resume(){
  if(!paused)return;
  paused=false;sound.pause(false);setMode(mode);
  canvas.focus({preventScroll:true});
}
function menu(){
  if(mode==='loading'||mode==='end')return;
  if(paused){resume();return;}
  releaseInputs();paused=true;sound.pause(true);
  $('menuTitle').textContent=mode==='map'?'选戏':'歇台';
  $('menuHelp').textContent=mode==='map'?guides.map:(currentHint||guides[current]);
  for(const id of ['assist','back','replay'])$(id).hidden=mode==='map';
  $('folds').open=mode==='map';setMode(mode);$('resume').focus({preventScroll:true});
}
function loading(key){
  requestKey=key;releaseInputs();paused=false;sound.pause(false);current=key;setMode('loading');
  $('retry').hidden=true;$('loadBar').hidden=false;$('loadBar').value=0;
  $('loadTitle').textContent=names[key]||'点灯';
  say('',0);
  return ++generation;
}
async function showMap(arrival){
  const version=loading('map');scene=null;
  sound.scene('map');
  try{
    await prepareMap(v=>{if(version===generation)$('loadBar').value=v;});
    if(version!==generation)return;
    if(!map)map=createMap({enter, sprite, img,completed:seals});
    if(arrival!==undefined)map.arrive(arrival);
    mapPosition=null;setMode('map');
    $('travelStatus').textContent='山水戏图，七处戏台';
    if(!stored('dengying.visited',false))say('点戏台开演 · 拖动看戏图',7);
    canvas.focus({preventScroll:true});
  }catch(error){failed(error,version);}
}
function failed(error,version){
  if(version!==generation)return;
  console.error(error);$('loadTitle').textContent='画幕未展开';$('retry').hidden=false;$('loadBar').hidden=true;
}
function sceneAct(next){
  act=next;
  $('stageDots').querySelectorAll('i').forEach((el,i)=>el.classList.toggle('lit',i<=next));
  $('stageDots').setAttribute('aria-label',['第一幕','第二幕','第三幕'][next]);
  if(current==='jiehuodu'&&next===2)sound.scene('bridge');else sound.act(next);
}
async function enter(key){
  if(!route.includes(key))return;
  const version=loading(key);
  store('dengying.visited',true);openSound();currentHint='';scene=null;act=0;
  sound.scene(key,{restart:true});
  try{
    await prepareStage(key,v=>{if(version===generation)$('loadBar').value=v;});
    if(version!==generation)return;
    scene=createTheatre(key,{img,sprite,background,puppet,
      sfx:id=>sound.cue(id),act:sceneAct,finish,hint(text){currentHint=text;say(text);}
    });
    setMode('play');canvas.focus({preventScroll:true});
  }catch(error){failed(error,version);}
}
function finish(){
  if(mode!=='play')return;
  seals.add(current);store('dengying.seals.v1',Array.from(seals));releaseInputs();say('',0);setMode('end');
  $('endTitle').textContent=seals.size===7?'七灯齐明':'演毕';$('continue').textContent=seals.size===7?'看七灯':'下一折';
  $('travelStatus').textContent='演毕，已得'+seals.size+'枚戏印';
  $('continue').focus({preventScroll:true});
}
function nextOpera(){
  if(seals.size>=7){showMap(current);return;}
  const id=route.indexOf(current);
  for(let i=1;i<=route.length;i++){const next=route[(id+i)%route.length];if(!seals.has(next)){enter(next);return;}}
}
function pixels(e){
  const r=canvas.getBoundingClientRect();
  return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height];
}
function coords(e){return camera.coord(...pixels(e));}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
  if(paused||mode==='loading'||mode==='end'||pointer!==null)return;
  if(mode==='map'&&e.button!==0)return;
  e.preventDefault();canvas.focus({preventScroll:true});openSound();pointer=e.pointerId;
  try{canvas.setPointerCapture(pointer);}catch{}
  if(mode==='map')mapGesture={startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,dragged:false};
  else scene.press(...coords(e),e.button);
});
canvas.addEventListener('pointermove',e=>{
  if(paused)return;const [x,y]=coords(e);
  if(mode==='map'){
    if(mapGesture&&pointer===e.pointerId){
      const g=mapGesture;
      if(!g.dragged&&Math.hypot(e.clientX-g.startX,e.clientY-g.startY)<7)return;
      const r=canvas.getBoundingClientRect();
      camera.panMap((e.clientX-g.x)*canvas.width/r.width,(e.clientY-g.y)*canvas.height/r.height);
      g.x=e.clientX;g.y=e.clientY;g.dragged=true;
      map.hover(-200,-200);canvas.style.cursor='grabbing';
    }else if(e.pointerType!=='touch')canvas.style.cursor=map.hover(x,y)?'pointer':'default';
  }
  else if(mode==='play'&&pointer===e.pointerId)scene.move(x,y);
});
canvas.addEventListener('pointerleave',()=>{if(mode==='map')map?.hover(-200,-200);});
canvas.addEventListener('pointerup',e=>{
  if(e.pointerId!==pointer)return;
  pointer=null;
  if(!paused&&mode==='map'){
    const tap=mapGesture&&!mapGesture.dragged;
    mapGesture=null;canvas.style.cursor='default';
    if(tap)map.press(...coords(e),e.button);
  }else if(!paused&&mode==='play')scene.release(...coords(e));
});
for(const event of ['pointercancel','lostpointercapture']){
  canvas.addEventListener(event,e=>{if(e.pointerId===pointer)releaseInputs();});
}
function input(code,down){
  if(down){if(keys.has(code))return;keys.add(code);}else keys.delete(code);
  if(mode==='map'){
    map.key(code,down);
    if(code==='Tab'&&down)camera.focusMap(map.getState().selection);
  }else if(mode==='play')scene.key(code,down);
}
const controls=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter','NumpadEnter','KeyW','KeyA','KeyS','KeyD','KeyJ','ShiftLeft','ShiftRight']);
window.addEventListener('keydown',e=>{
  if(audioDialog.open||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.code==='Escape'){e.preventDefault();if(!e.repeat)menu();return;}
  if(paused || mode==='loading')return;
  if(e.code==='KeyO'&&(e.target===canvas||e.target===soundSettings)){
    if(!e.repeat)showAudioSettings(e.target);return;
  }
  if(e.code==='Backspace'){e.preventDefault();if(current!=='map')showMap(current);return;}
  if(e.code==='KeyM'){if(!e.repeat)$('mute').click();return;}
  if(e.code==='KeyF'){if(!e.repeat)$('full').click();return;}
  if(e.target.closest?.('button,summary'))return;
  if(mode==='end')return;
  if(e.code==='Tab'&&mode==='map'&&!e.altKey){e.preventDefault();if(!e.repeat)input('Tab',true);return;}
  const numberKey=mode==='map' ? /^(Digit|Numpad)[1-7]$/ : /^(Digit|Numpad)[1-4]$/;
  if(!controls.has(e.code)&&!numberKey.test(e.code))return;
  e.preventDefault();if(!e.repeat){openSound();input(e.code,true);}
});
window.addEventListener('keyup',e=>{if(keys.has(e.code))input(e.code,false);});
window.addEventListener('blur',releaseInputs);
document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseInputs();if(mode==='play'&&!paused)menu();}});
for(const button of document.querySelectorAll('[data-code]')){
  button.addEventListener('pointerdown',e=>{e.preventDefault();if(paused||mode!=='play')return;openSound();button.setPointerCapture(e.pointerId);input(button.dataset.code,true);});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,()=>{if(keys.has(button.dataset.code))input(button.dataset.code,false);});
}
for(const key of route){const b=document.createElement('button');b.textContent=names[key];b.onclick=()=>enter(key);$('operaLinks').append(b);}
$('retry').onclick=()=>requestKey==='map'?showMap():enter(requestKey);
$('mapButton').onclick=$('back').onclick=$('endMap').onclick=()=>showMap(current);
$('pause').onclick=menu;$('resume').onclick=resume;$('replay').onclick=()=>enter(current);
$('assist').onclick=()=>{resume();scene?.assist();say(currentHint||guides[current],6);};
$('continue').onclick=nextOpera;
$('mute').onclick=()=>{openSound();muted=!muted;store('dengying.muted.v1',muted);setVolume();};
if(!document.documentElement.requestFullscreen&&!document.documentElement.webkitRequestFullscreen)$('full').hidden=true;
$('full').onclick=async()=>{
  try{
    if(document.fullscreenElement||document.webkitFullscreenElement){await (document.exitFullscreen?.()||document.webkitExitFullscreen?.());return;}
    const root=document.documentElement;
    await (root.requestFullscreen?.()||root.webkitRequestFullscreen?.());
  }catch{say('可在浏览器菜单中开启全屏');}
};
function frame(now){
  const dt=previous?Math.min(.09,(now-previous)/1000):0;previous=now;
  if(!paused&&!audioDialog.open&&!document.hidden){
    t+=dt;if(mode==='play')scene.update(dt,keys);else if(mode==='map')map.update(dt,keys);
    if(cueTime>0){cueTime-=dt;if(cueTime<=0)$('cue').classList.remove('visible');}
  }
  if(mode==='map'){
    const state=map.getState();
    camera.frame(mode,state,dt,false);
    const {position}=state;
    if(!mapGesture&&mapPosition&&(mapPosition.x!==position.x||mapPosition.y!==position.y))camera.focusMap(position);
    mapPosition=position;
    camera.draw(ctx,c=>map.draw(c,t));
  }else if((mode==='play'||mode==='end')&&scene){
    camera.frame(mode,scene.getState(),dt,pointer!==null);
    camera.draw(ctx,c=>scene.draw(c));
  }else{
    camera.frame(mode,null,dt,false);
    camera.draw(ctx,c=>{
      const paper=img('map');
      if(paper)c.drawImage(paper,0,0,1600,900);
      else{c.fillStyle='#695539';c.fillRect(0,0,1600,900);}
    });
  }
  requestAnimationFrame(frame);
}
window.dengyingState=()=>({...((mode==='map'?map:scene)?.getState?.()||{}),mode,key:current,ready:mode!=='loading',paused,seals:Array.from(seals),act});
requestAnimationFrame(frame);showMap();
