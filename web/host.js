import {prepareMap,prepareStage,img,sprite,background,puppet} from './art.js';
import {createMap} from './map.js';
import {createTheatre} from './theatre.js';
import {StageSound} from './sound.js';
import {createPauseMenu} from './pause-menu.js';
import {createCamera} from './camera.js';

const $=id=>document.getElementById(id);
const stage=$('stage'), canvas=$('screen'), output=canvas.getContext('2d',{alpha:false});
const camera=createCamera(canvas), portrait=matchMedia('(orientation: portrait) and (pointer: coarse)');
const touch=matchMedia('(pointer: coarse)'), pad=$('touchControls'), touchKeys=new Map();
const touchObjective=$('touchObjective');
const typeReady=document.fonts.load('24px "Theatre Kai"','灯').catch(()=>[]);
const names={jiehuodu:'借火渡',nezha:'哪吒闹海',wukong:'三借芭蕉扇',liangzhu:'梁祝',xixiang:'西厢记',wjiapo:'武家坡',baishe:'白蛇传·断桥'};
const route=Object.keys(names);
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
const sealKey='dengying.seals.v1', seals=new Set();
function readSeals(){
  const saved=read(sealKey,[]);
  if(Array.isArray(saved))for(const key of saved)if(route.includes(key))seals.add(key);
}
readSeals();
window.addEventListener('storage',e=>{if(e.key===sealKey)readSeals();});
const sound=new StageSound(),keys=new Set();
let mode='loading',current='map',scene=null,map=null,act=0,paused=false,request=0;
let pointer=null,askedFull=false,muted=read('dengying.muted.v1',false)===true;
let mapGesture=null,mapPosition=null;
let previous=0,time=0,endTime=0;
const muteButton=$('mute');
function applyMute(){sound.mute(muted);muteButton.setAttribute('aria-pressed',String(muted));}
function toggleMute(){muted=!muted;applyMute();save('dengying.muted.v1',muted);}
muteButton.addEventListener('click',event=>{toggleMute();if(event.detail)focusStage();});
applyMute();
const audioDialog=$('audioDialog'), soundSettings=$('soundSettings'), stageActions=$('stageActions');

const audioKey = 'dengying.audio.v1';
const savedAudio = read(audioKey, {});
const audioControls = ['music', 'effects'].map(channel => {
  const volume = $(channel + 'Volume'), enabled = $(channel + 'Enabled'), percent = $(channel + 'Percent');
  const saved = savedAudio[channel];
  const level = saved?.volume;
  volume.value = Number.isFinite(level) ? Math.round(Math.max(0, Math.min(100, level))) : 100;
  enabled.checked = saved?.enabled !== false;
  for (const control of [volume, enabled]) control.addEventListener('input', () => {
    applyAudioSettings();
    save(audioKey, Object.fromEntries(audioControls.map(({channel, volume, enabled}) =>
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
  cancelInput();
  audioOpener = opener;
  // The guzheng transport follows the audio clock, so suspend it with the scene.
  if (current === 'xixiang' && !paused) sound.pause(true);
  else void sound.unlock();
  audioDialog.showModal();
}
soundSettings.addEventListener('click', event => showAudioSettings(event.detail ? canvas : soundSettings));
audioDialog.addEventListener('close', () => {
  if (!paused && current === 'xixiang') sound.pause(false);
  if (paused && !$('rest').contains(audioOpener)) menu.focus();
  else if (!paused && mode === 'play') focusStage();
  else audioOpener?.focus({preventScroll: true});
});

const menu=createPauseMenu({
  root:$('rest'),names,completed:seals,resume:()=>pause(false),
  leave:()=>openMap(current),enter,restart:()=>enter(current),
  settings:e=>showAudioSettings(e.currentTarget)
});

function setMode(next){
  mode=next;stage.dataset.mode=next;$('loading').hidden=next!=='loading';stageActions.hidden=next==='loading';
}
function cancelInput(){
  for(const code of keys)(mode==='map'?map:scene)?.key(code,false);
  keys.clear();touchKeys.clear();scene?.cancel();pointer=null;mapGesture=null;
  canvas.style.cursor='';
}
function focusStage(){canvas.focus({preventScroll:true});}
function pause(value){
  if(!['play','map','end'].includes(mode))return;
  cancelInput();paused=value;sound.pause(value);
  stageActions.inert=value;
  $('menuToggle').setAttribute('aria-expanded',String(value));
  if(value)menu.open(current);else{menu.close();focusStage();}
}
function requestExit(){
  if(current==='map'||mode==='loading')return;
  if(!paused)pause(true);
  menu.exit();
}
$('menuToggle').onclick=()=>pause(!paused);
function loading(key){
  cancelInput();menu.close();paused=false;stageActions.inert=false;$('menuToggle').setAttribute('aria-expanded','false');sound.pause(false);current=key;stage.dataset.scene=key;scene=null;endTime=0;setMode('loading');
  $('loadBar').hidden=false;$('loadBar').value=0;$('retry').hidden=true;
  $('loadInk').style.backgroundImage=key==='map'?'none':'url("./assets/shadows/'+key+'.webp")';
  return ++request;
}
function failed(error,id){
  if(id!==request)return;
  console.error(error);$('loadBar').hidden=true;$('retry').hidden=false;$('retry').focus();
}
async function openMap(arrival){
  const id=loading('map');sound.scene('map');
  try{
    await Promise.all([typeReady,prepareMap(n=>{if(request===id)$('loadBar').value=n;})]);
    if(request!==id)return;
    if(!map)map=createMap({enter,sprite,img,completed:seals});
    if(arrival)map.arrive(arrival);
    mapPosition=null;
    setMode('map');$('travelStatus').textContent='山水戏图';focusStage();
  }catch(error){failed(error,id);}
}
async function full(){
  const root=document.documentElement;
  try{
    if(root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'});
    else await root.webkitRequestFullscreen?.();
  }catch{/* The canvas still occupies the entire browser viewport. */}
}
async function enter(key){
  if(!route.includes(key))return;
  if(!touch.matches&&!askedFull&&navigator.userActivation?.isActive!==false){
    askedFull=true;void full();
  }
  const id=loading(key);act=0;void sound.unlock();sound.scene(key,{restart:true});
  try{
    await prepareStage(key,n=>{if(id===request)$('loadBar').value=n;});
    if(id!==request)return;
    scene=createTheatre(key,{img,sprite,background,puppet,music:sound,sfx:name=>sound.cue(name),
      restart(){if(request===id&&mode==='play')void enter(key);},
      act(next){act=next;if(key==='jiehuodu'&&next===2)sound.scene('bridge');else sound.act(next);},
      finish(){
        if(request!==id||mode!=='play')return;
        readSeals();seals.add(key);save(sealKey,[...seals]);cancelInput();
        endTime=2;setMode('end');$('travelStatus').textContent=names[key]+'，已通关';
      }
    });
    setMode('play');$('travelStatus').textContent=names[key];focusStage();
  }catch(error){failed(error,id);}
}
$('retry').onclick=()=>current==='map'?openMap():enter(current);

function resize(){
  if(portrait.matches){if(camera.resize())cancelInput();return;}
  const rect=canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  const density=Math.min(devicePixelRatio||1,2);
  const unit=Math.max(1,Math.min(150,Math.round(Math.min(rect.width/16,rect.height/9)*density)));
  if(canvas.width!==16*unit||canvas.height!==9*unit){
    canvas.width=16*unit;canvas.height=9*unit;
    cancelInput();
  }
}
new ResizeObserver(resize).observe(canvas);
portrait.addEventListener('change',()=>{mapPosition=null;resize();});
window.addEventListener('resize',resize);resize();
function coords(e){
  const r=canvas.getBoundingClientRect();
  if(portrait.matches)return camera.coord((e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height);
  return [(e.clientX-r.left)*1600/r.width,(e.clientY-r.top)*900/r.height];
}
const controls=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','KeyJ','KeyK','KeyL','Space','Enter','NumpadEnter','ShiftLeft','ShiftRight']);
function input(code,down){
  const receiver=mode==='map'?map:mode==='play'?scene:null;
  if(!receiver)return;
  if(down){if(keys.has(code))return;keys.add(code);}else keys.delete(code);
  receiver.key(code,down);
  if(mode==='map'&&down&&code==='Tab'&&portrait.matches)camera.focusMap(map.getState().selection);
}
window.addEventListener('keydown',e=>{
  if(audioDialog.open||e.altKey||e.ctrlKey||e.metaKey||mode==='loading')return;
  const k=e.code;
  if(k==='KeyP'){e.preventDefault();if(!e.repeat)pause(!paused);return;}
  if(k==='Backspace'){e.preventDefault();if(!e.repeat)requestExit();return;}
  if(paused){menu.key(e);return;}
  if(k==='Escape'){e.preventDefault();if(!e.repeat)pause(true);return;}
  if(k==='KeyO'&&(e.target===canvas||e.target===soundSettings)){
    if(!e.repeat)showAudioSettings(e.target);
    return;
  }
  if(k==='KeyM'){
    if(!e.repeat)toggleMute();return;
  }
  if(k==='KeyF'){
    if(!e.repeat){
      askedFull=true;
      if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});
      else if(document.webkitFullscreenElement)document.webkitExitFullscreen();else void full();
    }return;
  }
  if(e.target instanceof HTMLButtonElement)return;
  if(mode==='end'){if(['Space','Enter','KeyJ'].includes(k)){e.preventDefault();if(!e.repeat)openMap(current);}return;}
  const tab=mode==='map'&&k==='Tab',digit=/^(Digit|Numpad)[1-7]$/.test(k);
  if(!tab&&!digit&&!controls.has(k))return;
  e.preventDefault();if(!e.repeat){void sound.unlock();input(k,true);}
});
window.addEventListener('keyup',e=>{if(keys.has(e.code))input(e.code,false);});
window.addEventListener('blur',cancelInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelInput();if(mode==='play'&&!paused)pause(true);}});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointer!==null||mode==='loading'||paused)return;
  const [x,y]=coords(e);
  if(x<0||x>1600||y<0||y>900)return;
  e.preventDefault();focusStage();void sound.unlock();
  if(mode==='end'){openMap(current);return;}
  pointer=e.pointerId;canvas.setPointerCapture(pointer);
  if(mode==='map'&&portrait.matches)mapGesture={startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,dragged:false};
  else if(mode==='map')map.press(x,y,0);
  else scene.press(x,y,0);
});
canvas.addEventListener('pointermove',e=>{
  if(paused)return;
  if(mode==='map'){
    const g=mapGesture;
    if(g&&pointer===e.pointerId){
      if(!g.dragged&&Math.hypot(e.clientX-g.startX,e.clientY-g.startY)<7)return;
      const r=canvas.getBoundingClientRect();
      camera.panMap((e.clientX-g.x)*canvas.width/r.width,(e.clientY-g.y)*canvas.height/r.height);
      g.x=e.clientX;g.y=e.clientY;g.dragged=true;map.hover(-200,-200);
    }else if(e.pointerType!=='touch')canvas.style.cursor=map.hover(...coords(e))?'pointer':'default';
  }else if(mode==='play'&&pointer===e.pointerId)scene.move(...coords(e));
});
canvas.addEventListener('pointerleave',()=>{if(mode==='map')map?.hover(-200,-200);});
canvas.addEventListener('pointerup',e=>{
  if(pointer!==e.pointerId)return;pointer=null;
  const tap=mapGesture&&!mapGesture.dragged;
  mapGesture=null;
  if(!paused&&mode==='map'&&tap)map.press(...coords(e),0);
  else if(!paused&&mode==='play')scene.release(...coords(e));
});
for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(e.pointerId===pointer)cancelInput();});

pad.addEventListener('pointerdown',e=>{
  const button=e.target.closest('button[data-code]');
  if(!button||mode!=='play'||paused||audioDialog.open||e.button!==0)return;
  e.preventDefault();focusStage();void sound.unlock();button.setPointerCapture(e.pointerId);
  const code=button.dataset.code;
  touchKeys.set(e.pointerId,code);input(code,true);
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(event,e=>{
  const code=touchKeys.get(e.pointerId);
  if(!code)return;
  touchKeys.delete(e.pointerId);
  if(![...touchKeys.values()].includes(code))input(code,false);
});
pad.addEventListener('click',e=>{
  const code=e.target.closest('button[data-code]')?.dataset.code;
  if(e.detail||!code||mode!=='play'||paused||audioDialog.open)return;
  void sound.unlock();input(code,true);input(code,false);
});

function draw(ctx){
  if(mode==='map')map.draw(ctx,time,portrait.matches);
  else if((mode==='play'||mode==='end')&&scene)scene.draw(ctx);
  else{ctx.fillStyle='#55452f';ctx.fillRect(0,0,1600,900);const paper=img('map');if(paper)ctx.drawImage(paper,0,0,1600,900);}
}

function frame(now){
  const dt=previous?Math.min(.09,(now-previous)/1000):0;previous=now;
  if(!paused&&!audioDialog.open&&!document.hidden){
    time+=dt;
    if(mode==='play')scene.update(dt,keys);else if(mode==='map')map.update(dt,keys);
    else if(mode==='end'&&(endTime-=dt)<=0)void openMap(current);
  }
  const state=(portrait.matches||touch.matches)&&(mode==='map'?map:scene)?.getState();
  const touchMode=touch.matches&&mode==='play'&&!paused&&!audioDialog.open ? state?.touchControls ?? '' : '';
  if((pad.dataset.controls||'')!==touchMode){
    for(const code of touchKeys.values())input(code,false);
    touchKeys.clear();pad.dataset.controls=touchMode;pad.hidden=!touchMode;
  }
  const objective=portrait.matches&&touchMode==='story' ? state.task ?? '' : '';
  if(touchObjective.textContent!==objective){
    touchObjective.textContent=objective;touchObjective.hidden=!objective;
  }
  if(portrait.matches){
    camera.frame(mode,state,dt,pointer!==null,state?.cameraFull);
    if(mode==='map'){
      const {position}=state;
      if(!mapGesture&&(!mapPosition||mapPosition.x!==position.x||mapPosition.y!==position.y))camera.focusMap(position);
      mapPosition=position;
    }
    camera.draw(output,draw);
  }else{
    output.setTransform(canvas.width/1600,0,0,canvas.height/900,0,0);
    draw(output);
  }
  requestAnimationFrame(frame);
}
window.dengyingState=()=>({...((mode==='map'?map:scene)?.getState()||{}),mode,key:current,ready:mode!=='loading',paused,menu:paused?menu.state():null,seals:[...seals],act});
requestAnimationFrame(frame);void openMap();
