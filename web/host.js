import {prepareMap,prepareStage,img,sprite,background,puppet} from './art.js';
import {createMap} from './map.js';
import {finalScroll} from './final-scroll.js';
import {createStudio,saveStill} from './after-show.js';
import {printButterfly} from './butterfly-paper.js';
import {createTheatre} from './theatre.js';
import {StageSound} from './sound.js';
import {createPauseMenu} from './pause-menu.js';
import {createCamera} from './camera.js';
import {createMobilePanel} from './mobile-panel.js';
import {createThumbPad} from './thumb-pad.js';
import {initLanguage,setText,isEn,setLang} from './lang.js';

const $=id=>document.getElementById(id);
const stage=$('stage'), canvas=$('screen'), output=canvas.getContext('2d',{alpha:false});
const camera=createCamera(canvas), portrait=matchMedia('(orientation: portrait) and (pointer: coarse)');
const touch=matchMedia('(pointer: coarse)');
const touchObjective=$('touchObjective');
initLanguage();
const typeReady=document.fonts.load('24px "Theatre Kai"','灯').catch(()=>[]);
// Programme order is independent of the original 1–7 shortcuts on the map.
const names={nezha:'哪吒闹海',wukong:'三借芭蕉扇',xixiang:'西厢记',liangzhu:'梁祝',wjiapo:'武家坡',baishe:'白蛇传·断桥',jiehuodu:'借火渡'};
const route=Object.keys(names);
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
const sealKey='dengying.seals.v1',seals=new Set();
// Only the two rewritten plays have incompatible saves. Their old slots stay playable.
const checkpointKey=(key,classic=false)=>'dengying.checkpoint.'+
  (!classic&&['liangzhu','wjiapo'].includes(key)?'v2.':'v1.')+key;
function checkpoint(key,classic=false){
  const entry=read(checkpointKey(key,classic),null);
  return entry?.version===1&&entry.key===key&&(entry.act===1||entry.act===2)?entry:null;
}
function clearCheckpoint(key,classic){try{localStorage.removeItem(checkpointKey(key,classic));}catch{}}
function readSeals(){
  const saved=read(sealKey,[]);
  if(Array.isArray(saved))for(const key of saved)if(route.includes(key))seals.add(key);
}
readSeals();
window.addEventListener('storage',e=>{if(e.key===sealKey){readSeals();updateProgress();}});
const sound=new StageSound(),keys=new Set();
const paperKey='dengying.paper.v1';
function showScroll(){return finalScroll(names,read(paperKey,73)??73)}
$('allPlays').onclick=showScroll;
$('finalScroll').onclose=()=>{if(paused)menu.focus();else $('curtainTitle').focus({preventScroll:true})};
const studio=createStudio(()=>{
  if(paused)menu.focus();
  else {sound.pause(false);$('curtainTitle').focus({preventScroll:true});}
});
function openStudio(){
  if(!scene||studio.active())return;
  cancelInput();sound.pause(true);
  studio.open(scene,names[current],scene.mask??read(paperKey,73));
}
$('studioOpen').onclick=openStudio;
$('printWings').onclick=()=>printButterfly(scene.mask);
$('saveStill').onclick=()=>{
  const frame=document.createElement('canvas');frame.width=1920;frame.height=1080;
  const ctx=frame.getContext('2d');ctx.scale(1.2,1.2);scene.draw(ctx);
  saveStill(frame,names[current]);
};
let mode='loading',current='map',scene=null,map=null,act=0,paused=false,request=0;
let pointer=null,askedFull=false,muted=read('dengying.muted.v1',false)===true;
let mapGesture=null,mapPosition=null,dialogueTap=null;
let previous=0,time=0,pauseFrom=null,mobilePanelOn=false;
let viewing=false,previewing=false,classicMode=false;
const muteButton=$('mute'),ariaButton=$('hearAria');
function toolbarLabels(){
  const labels = [
    [muteButton,'静音','Mute','M'],[$('menuToggle'),'暂停菜单','Pause','Esc / P'],
    [$('soundSettings'),'声音设置','Sound settings','O'],
  ];
  for(const [button,zh,en,shortcut] of labels){
    const text=isEn()?en:zh;
    button.setAttribute('aria-label',text);
    button.title=text+' · '+shortcut;
  }
  $('selectPlay').title=isEn()?'Choose a play':'选戏';
  ariaButton.title=isEn()?'Wujiapo · Wang Baochuan, sung by Sun Yuzhu':'京剧《武家坡》· 王宝钏唱段 · 孙钰竹';
  $('themePlaque').title=isEn()?'Light · The show begins with a single lamp.':'灯一亮，戏就开场。光在，影才有戏。';
}
toolbarLabels();
window.addEventListener('langchange',()=>{toolbarLabels();focusStage();});
ariaButton.onclick=()=>{
  if(!audioControls[0].enabled.checked||!audioControls[0].volume.valueAsNumber){
    showAudioSettings(ariaButton);return;
  }
  if(muted)toggleMute();
  if(portrait.matches&&!sound.ariaPlaying)camera.focusMap({x:799,y:450});
  void sound.toggleAria();focusStage();
};
function applyMute(){sound.mute(muted);muteButton.setAttribute('aria-pressed',String(muted));}
function toggleMute(){muted=!muted;applyMute();save('dengying.muted.v1',muted);}
muteButton.addEventListener('click',event=>{toggleMute();if(event.detail)focusStage();});
applyMute();
const audioDialog=$('audioDialog'), soundSettings=$('soundSettings'), stageActions=$('stageActions');
const pad=createThumbPad($('touchControls'),input,()=>{focusStage();void sound.unlock();},
  ()=>mode==='play'&&!paused&&!audioDialog.open);
const mapActions=$('mapActions'),curtain=$('curtainCall'),nextPlay=$('nextPlay'),returnMap=$('returnMap');
const mobilePanel=createMobilePanel($('mobilePanel'),action=>{
  if(mode==='play'&&!paused&&!audioDialog.open){
    void sound.unlock();
    scene.mobileAction?.(action);
  }
});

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
  // Stop the audio clock together with all performances, including the map aria.
  if (!paused) sound.pause(true);
  audioDialog.showModal();
}
soundSettings.addEventListener('click', event => showAudioSettings(event.detail ? canvas : soundSettings));
audioDialog.addEventListener('close', () => {
  if (!paused) sound.pause(false);
  if (paused && !$('rest').contains(audioOpener)) menu.focus();
  else if (!paused && mode === 'play') focusStage();
  else audioOpener?.focus({preventScroll: true});
});

const menu=createPauseMenu({
  root:$('rest'),names,completed:seals,checkpoint:(key,old=classicMode&&key===current)=>checkpoint(key,old),resume:()=>pause(false),
  leave:()=>openMap(current),enter,preview:key=>enter(key,{preview:true}),
  backstage:openStudio,showScroll,
  restart:()=>enter(current,previewing?{preview:true}:{fromStart:true,classic:classicMode}),
  settings:e=>showAudioSettings(e.currentTarget),
  mobileTools:()=>touch.matches?[
    {label:isEn()?'中文':'English',perform:()=>setLang(isEn()?'zh':'en')},
    {label:isEn()?(muted?'Unmute':'Mute'):(muted?'开声':'静音'),perform:toggleMute}
  ]:[]
});

function updateProgress(){
  const label='已点亮 '+seals.size+'/'+route.length;
  $('sealCount').textContent=seals.size+'/'+route.length;
  setText($('curtainProgress'),label);
  $('allPlays').hidden=seals.size!==route.length;
}
function viewPainting(on){
  viewing=on;
  stage.classList.toggle('viewing',on);
  if(on){
    cancelInput();map.hover(-200,-200);void sound.unlock();
    camera.focusMap({x:800,y:450});
  }
  canvas.setAttribute('aria-label',on?(isEn()?'Return to play with a tap or Esc':'轻点或按 Esc 回到戏图'):screenLabel);
  focusStage();
}
const screenLabel=canvas.getAttribute('aria-label');
function artLabel(){
  const label=isEn()?'View painting':'赏画';
  $('viewArt').title=label+' · V';$('viewArt').setAttribute('aria-label',label);
}
artLabel();window.addEventListener('langchange',artLabel);
$('viewArt').onclick=()=>viewPainting(true);
function syncInteractivity(){
  stageActions.inert=mapActions.inert=curtain.inert=paused;
  canvas.inert=paused||mode==='end'||mode==='loading';
  $('menuToggle').setAttribute('aria-expanded',String(paused));
}
function setMode(next){
  mode=next;stage.dataset.mode=next;$('loading').hidden=next!=='loading';stageActions.hidden=next==='loading';
  $('viewArt').hidden=next!=='map';mapActions.hidden=next!=='map';curtain.hidden=next!=='end';
  syncInteractivity();
}
function cancelInput(){
  for(const code of keys)(mode==='map'?map:scene)?.key(code,false);
  keys.clear();pad.reset();scene?.cancel();pointer=null;mapGesture=null;dialogueTap=null;
  canvas.style.cursor='';
}
function focusStage(){canvas.focus({preventScroll:true});}
function pause(value,select=false){
  if(!['play','map','end'].includes(mode))return;
  cancelInput();paused=value;sound.pause(value);
  if(value){
    pauseFrom=select?$('selectPlay'):null;
    syncInteractivity();
    menu.open(current,select);
  }else{
    menu.close();syncInteractivity();
    if(mode==='end')$('curtainTitle').focus({preventScroll:true});
    else if(pauseFrom&&!pauseFrom.closest('[hidden]'))pauseFrom.focus({preventScroll:true});
    else focusStage();
    pauseFrom=null;
  }
}
function requestExit(){
  if(current==='map'||mode==='loading')return;
  if(!paused)pause(true);
  menu.exit();
}
$('menuToggle').onclick=()=>pause(!paused);
$('selectPlay').onclick=()=>pause(true,true);
$('startFirst').onclick=()=>map?.start();
nextPlay.onclick=()=>enter(nextPlay.dataset.follow);
returnMap.onclick=()=>openMap(current);
function loading(key){
  cancelInput();menu.close();paused=false;pauseFrom=null;sound.pause(false);
  current=key;stage.dataset.scene=key;scene=null;setMode('loading');
  $('loadBar').hidden=false;$('loadBar').value=0;$('retry').hidden=true;$('backFromLoad').hidden=true;
  $('loadInk').style.backgroundImage=key==='map'?'none':'url("./assets/shadows/'+key+'.webp")';
  return ++request;
}
function failed(error,id){
  if(id!==request)return;
  console.error(error);$('loadBar').hidden=true;$('retry').hidden=false;$('backFromLoad').hidden=current==='map';$('retry').focus();
}
async function openMap(arrival){
  previewing=classicMode=false;
  const id=loading('map');sound.scene('map');
  try{
    await Promise.all([typeReady,prepareMap(n=>{if(request===id)$('loadBar').value=n;})]);
    if(request!==id)return;
    if(!map)map=createMap({enter,sprite,img,puppet,completed:seals,programme:route});
    map.setButterfly(read(paperKey,null));
    if(arrival)map.arrive(arrival);
    mapPosition=null;
    updateProgress();setMode('map');$('travelStatus').textContent='山水戏图';focusStage();
  }catch(error){failed(error,id);}
}
async function full(){
  const root=document.documentElement;
  try{
    if(root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'});
    else await root.webkitRequestFullscreen?.();
  }catch{/* The canvas still occupies the entire browser viewport. */}
}
async function enter(key,{fromStart=false,preview=false,classic=false}={}){
  if(!route.includes(key))return;
  previewing=preview;classicMode=classic;
  if(fromStart&&!preview)clearCheckpoint(key,classic);
  if(!touch.matches&&!askedFull&&navigator.userActivation?.isActive!==false){
    askedFull=true;void full();
  }
  const id=loading(key);act=0;const unlocked=sound.unlock();sound.scene(key,{restart:true});
  try{
    await prepareStage(key,n=>{if(id===request)$('loadBar').value=n;});
    if(id!==request)return;
    void Promise.resolve(unlocked).then(()=>{if(id===request&&!paused)sound.cue('gong');});
    scene=createTheatre(key,{preview,classic,img,sprite,background,puppet,hasObjectiveHUD:true,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)'),music:sound,sfx:name=>sound.cue(name),
      isPortraitUI:()=>mobilePanelOn,
      resumeCheckpoint:preview?null:checkpoint(key,classic),
      returnFromPreview(){if(preview&&request===id)void openMap(key);},
      saveCheckpoint(data){if(!preview&&request===id&&mode==='play')save(checkpointKey(key,classic),data);},
      restart(){if(request===id&&mode==='play')void enter(key,{classic});},
      act(next){if(request!==id)return;act=next;if(key==='jiehuodu'&&next===2)sound.scene('bridge');else sound.act(next);},
      finish(){
        if(request!==id||mode!=='play')return;
        if(preview){void openMap(key);return;}
        readSeals();seals.add(key);save(sealKey,[...seals]);clearCheckpoint(key,classic);cancelInput();
        const handmade=key==='liangzhu'&&!classic;
        $('printWings').hidden=!handmade;
        if(handmade)save(paperKey,scene.mask);
        setText($('curtainTitle'),names[key]+' · 已通关');
        // From any starting theatre keep offering the next unseen play, wrapping once.
        const n=route.indexOf(key);
        const following=route.slice(n+1).concat(route.slice(0,n)).find(k=>!seals.has(k));
        nextPlay.hidden=!following;nextPlay.dataset.follow=following||'';
        if(following)setText(nextPlay,'下一折 · '+names[following]);
        updateProgress();setMode('end');$('travelStatus').textContent=names[key]+'，已通关';
        $('curtainTitle').focus({preventScroll:true});
      }
    });
    if(preview)scene.previewInterlude();
    if(location.search.includes('debug'))window.__dengyingScene=scene;
    previous=performance.now();
    setMode('play');$('travelStatus').textContent=names[key];focusStage();
  }catch(error){failed(error,id);}
}
$('backFromLoad').onclick=()=>openMap(current);
$('retry').onclick=()=>current==='map'?openMap():enter(current,{preview:previewing,classic:classicMode});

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
portrait.addEventListener('change',()=>{mapPosition=null;updateProgress();resize();});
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
  if(mode==='map'&&down&&(code==='BracketLeft'||code==='BracketRight')&&portrait.matches)camera.focusMap({x:800,y:450});
}
window.addEventListener('keydown',e=>{
  if(studio.active()||$('finalScroll').open||audioDialog.open||e.altKey||e.ctrlKey||e.metaKey||mode==='loading')return;
  const k=e.code;
  if(mode==='map'&&!paused&&k==='KeyV'){if(!e.repeat)viewPainting(!viewing);e.preventDefault();return;}
  if(viewing&&k!=='KeyF'&&k!=='KeyM'){
    if(['Escape','Enter','Space','Backspace'].includes(k)){e.preventDefault();viewPainting(false);}
    return;
  }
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
  if(e.target instanceof HTMLButtonElement||mode==='end')return;
  const select=mode==='map'&&(k==='BracketLeft'||k==='BracketRight'),digit=/^(Digit|Numpad)[1-7]$/.test(k);
  if(!select&&!digit&&!controls.has(k))return;
  e.preventDefault();if(!e.repeat){void sound.unlock();input(k,true);}
});
window.addEventListener('keyup',e=>{if(keys.has(e.code))input(e.code,false);});
window.addEventListener('blur',cancelInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelInput();if(mode==='play'&&!paused)pause(true);}});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointer!==null||!['map','play'].includes(mode)||paused||audioDialog.open)return;
  // A new, deliberate tap on the painting can advance a single reply.
  // A tap that opened the dialogue, a swipe, or a choice cannot skip a line.
  if(mobilePanelOn){
    const panel=scene?.mobilePanel?.();
    if(panel?.kind==='dialogue'&&panel.buttons.some(b=>b.id==='next')){
      e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture(pointer);
      dialogueTap={x:e.clientX,y:e.clientY,text:panel.text};
    }
    return;
  }
  const [x,y]=coords(e);
  if(x<0||x>1600||y<0||y>900)return;
  e.preventDefault();focusStage();void sound.unlock();
  pointer=e.pointerId;canvas.setPointerCapture(pointer);
  if(mode==='map')mapGesture={startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,dragged:false};
  else scene.press(x,y,0);
});
canvas.addEventListener('pointermove',e=>{
  if(paused)return;
  if(dialogueTap&&pointer===e.pointerId){
    if(Math.hypot(e.clientX-dialogueTap.x,e.clientY-dialogueTap.y)>10)dialogueTap.moved=true;
    return;
  }
  if(mode==='map'){
    const g=mapGesture;
    if(g&&pointer===e.pointerId){
      if(!g.dragged&&Math.hypot(e.clientX-g.startX,e.clientY-g.startY)<7)return;
      const r=canvas.getBoundingClientRect();
      if(portrait.matches)camera.panMap((e.clientX-g.x)*canvas.width/r.width,(e.clientY-g.y)*canvas.height/r.height);
      g.x=e.clientX;g.y=e.clientY;g.dragged=true;
      if(portrait.matches||viewing)map.hover(-200,-200);
      else map.hover(...coords(e));
      map.brush(...coords(e));
    }else if(!viewing&&e.pointerType!=='touch')canvas.style.cursor=map.hover(...coords(e))?'pointer':'default';
  }else if(mode==='play'){
    if(pointer===e.pointerId)scene.move(...coords(e));
    else if(e.pointerType!=='touch')canvas.style.cursor=scene.hover?.(...coords(e))?'pointer':'default';
  }
});
canvas.addEventListener('pointerleave',()=>{if(mode==='map')map?.hover(-200,-200);});
canvas.addEventListener('pointerup',e=>{
  if(pointer!==e.pointerId)return;pointer=null;
  if(dialogueTap){
    const tap=dialogueTap;dialogueTap=null;
    if(!paused&&!tap.moved&&mobilePanelOn&&scene.mobilePanel?.()?.text===tap.text)scene.mobileAction('next');
    return;
  }
  const tap=mapGesture&&!mapGesture.dragged;
  mapGesture=null;
  if(!paused&&mode==='map'&&tap){
    if(viewing)viewPainting(false);
    else map.press(...coords(e),0);
  }
  else if(!paused&&mode==='play')scene.release(...coords(e));
});
for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(e.pointerId===pointer)cancelInput();});

function draw(ctx){
  if(mode==='map')map.draw(ctx,time,sound.ariaPlaying,viewing,sound.ariaTime,sound.ariaLevel);
  else if((mode==='play'||mode==='end')&&scene)scene.draw(ctx);
  else{ctx.fillStyle='#55452f';ctx.fillRect(0,0,1600,900);const paper=img('map');if(paper)ctx.drawImage(paper,0,0,1600,900);}
}

function frame(now){
  if(studio.active()){previous=now;requestAnimationFrame(frame);return;}
  const dt=previous?Math.min(.09,(now-previous)/1000):0;previous=now;
  if(!paused&&!audioDialog.open&&!document.hidden){
    time+=dt;
    if(mode==='play')scene.update(dt,keys);else if(mode==='map'&&!viewing)map.update(dt,keys);
  }
  if(mode==='map'){
    const playing=!!sound.ariaPlaying;
    if(ariaButton.getAttribute('aria-pressed')!==String(playing)){
      ariaButton.setAttribute('aria-pressed',String(playing));setText($('ariaLabel'),playing?'收声':'听戏');
    }
  }
  const state=(touch.matches||portrait.matches)?(mode==='map'?map:scene)?.getState():null;
  const panel=portrait.matches&&mode==='play'&&!paused&&!audioDialog.open ? scene.mobilePanel?.() : null;
  mobilePanelOn=Boolean(panel);
  mobilePanel.update(panel);
  const touchMode=touch.matches&&mode==='play'&&!paused&&!audioDialog.open ? state?.touchControls ?? '' : '';
  pad.update(touchMode,state);
  const exploring=mode==='play'&&!paused&&!audioDialog.open&&!mobilePanelOn&&!scene.transition&&!scene.done;
  const objective=exploring&&touchMode!=='battle' ? scene.objective??'' : '';
  if((touchObjective.dataset.zh||'')!==objective){
    setText(touchObjective,objective);touchObjective.hidden=!objective;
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
window.dengyingState=()=>({...((mode==='map'?map:scene)?.getState()||{}),mode,viewing,previewing,classic:classicMode,ariaTime:sound.ariaTime,ariaLevel:sound.ariaLevel,key:current,ready:mode!=='loading',paused,menu:paused?menu.state():null,seals:[...seals],act});
requestAnimationFrame(frame);void openMap();
