import {prepareMap,prepareStage,img,sprite,background,puppet} from './art.js';
import {createMap} from './map.js';
import {createTheatre} from './theatre.js';
import {StageSound} from './sound.js';

const $=id=>document.getElementById(id);
const stage=$('stage'), canvas=$('screen'), output=canvas.getContext('2d',{alpha:false});
const plate=document.createElement('canvas'), painter=plate.getContext('2d',{alpha:false});
const names={jiehuodu:'借火渡',nezha:'哪吒闹海',wukong:'三借芭蕉扇',liangzhu:'梁祝',xixiang:'西厢听琴',wjiapo:'武家坡',baishe:'游湖借伞'};
const route=Object.keys(names);
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
const saved=read('dengying.seals.v1',[]);
const seals=new Set(Array.isArray(saved)?saved.filter(k=>route.includes(k)):[]);
const sound=new StageSound(),keys=new Set();
let mode='loading',current='map',scene=null,map=null,act=0,paused=false,request=0;
let pointer=null,askedFull=false,muted=read('dengying.muted.v1',false)===true;
let previous=0,time=0,endTime=0,projection=null;
sound.mute(muted);

function setMode(next){
  mode=next;stage.dataset.mode=next;$('loading').hidden=next!=='loading';$('rest').hidden=!paused;
}
function cancelInput(){
  for(const code of keys)(mode==='map'?map:scene)?.key(code,false);
  keys.clear();scene?.cancel();pointer=null;
}
function focusStage(){canvas.focus({preventScroll:true});}
function pause(value){
  if(mode!=='play'&&mode!=='map')return;
  cancelInput();paused=value;sound.pause(value);$('rest').hidden=!value;focusStage();
}
function loading(key){
  cancelInput();paused=false;sound.pause(false);current=key;scene=null;endTime=0;setMode('loading');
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
    await prepareMap(n=>{if(request===id)$('loadBar').value=n;});
    if(request!==id)return;
    if(!map)map=createMap({enter,sprite,img,completed:seals});
    if(arrival)map.arrive(arrival);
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
  if(!askedFull&&navigator.userActivation?.isActive!==false){
    askedFull=true;void full();
  }
  const id=loading(key);act=0;void sound.unlock();sound.scene(key,{restart:true});
  try{
    await prepareStage(key,n=>{if(id===request)$('loadBar').value=n;});
    if(id!==request)return;
    scene=createTheatre(key,{img,sprite,background,puppet,sfx:name=>sound.cue(name),
      act(next){act=next;if(key==='jiehuodu'&&next===2)sound.scene('bridge');else sound.act(next);},
      finish(){
        if(mode!=='play')return;
        seals.add(key);save('dengying.seals.v1',[...seals]);cancelInput();
        endTime=2;setMode('end');$('travelStatus').textContent=names[key]+'，演毕';
      }
    });
    setMode('play');$('travelStatus').textContent=names[key];focusStage();
  }catch(error){failed(error,id);}
}
$('retry').onclick=()=>current==='map'?openMap():enter(current);

// Extend only the outer painted margins on monitors wider or taller than the
// original composition. Puppets in the central playing area keep their proportions.
function resize(){
  const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;
  const density=Math.min(devicePixelRatio||1,2,2400/w,1500/h);
  canvas.width=Math.max(1,Math.round(w*density));canvas.height=Math.max(1,Math.round(h*density));
  const scale=Math.min(canvas.width/1600,canvas.height/900);
  plate.width=Math.max(1,Math.round(1600*scale));plate.height=Math.max(1,Math.round(900*scale));
  const wide=canvas.width/1600>canvas.height/900;
  const total=wide?1600:900, edge=wide?280:177;
  const dimension=wide?canvas.width:canvas.height;
  const margin=(dimension-(total-2*edge)*scale)/2;
  projection={wide,source:[0,edge,total-edge,total],dest:[0,margin,dimension-margin,dimension],direct:Math.abs(canvas.width*9-canvas.height*16)<17};
}
window.addEventListener('resize',resize);resize();
function coords(e){
  const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  if(projection.direct)return [x*1600,y*900];
  const {wide,source,dest}=projection,v=wide?x*canvas.width:y*canvas.height;
  const i=v<dest[1]?0:v<dest[2]?1:2;
  const pos=source[i]+(v-dest[i])*(source[i+1]-source[i])/(dest[i+1]-dest[i]);
  return wide?[pos,y*900]:[x*1600,pos];
}
function present(){
  const {wide,source,dest}=projection;
  for(let i=0;i<3;i++){
    const length=source[i+1]-source[i],start=Math.round(dest[i]),span=Math.round(dest[i+1])-start;
    if(wide){
      const ratio=plate.width/1600;
      output.drawImage(plate,source[i]*ratio,0,length*ratio,plate.height,start,0,span,canvas.height);
    }else{
      const ratio=plate.height/900;
      output.drawImage(plate,0,source[i]*ratio,plate.width,length*ratio,0,start,canvas.width,span);
    }
  }
}
const controls=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','KeyJ','KeyK','KeyL','Space','Enter','NumpadEnter','ShiftLeft','ShiftRight']);
function input(code,down){
  const receiver=mode==='map'?map:mode==='play'?scene:null;
  if(!receiver)return;
  if(down){if(keys.has(code))return;keys.add(code);}else keys.delete(code);
  receiver.key(code,down);
}
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||mode==='loading')return;
  const k=e.code;
  if(k==='Escape'||k==='KeyP'){e.preventDefault();if(!e.repeat)pause(!paused);return;}
  if(k==='Backspace'){e.preventDefault();if(!e.repeat&&current!=='map')openMap(current);return;}
  if(k==='KeyM'){
    if(!e.repeat){muted=!muted;sound.mute(muted);save('dengying.muted.v1',muted);}return;
  }
  if(k==='KeyF'){
    if(!e.repeat){
      askedFull=true;
      if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});
      else if(document.webkitFullscreenElement)document.webkitExitFullscreen();else void full();
    }return;
  }
  if(paused){
    if(!e.repeat&&['Space','Enter','KeyJ'].includes(k)){e.preventDefault();pause(false);}
    if(!e.repeat&&k==='KeyR'&&mode==='play')enter(current);
    return;
  }
  if(mode==='end'){if(['Space','Enter','KeyJ'].includes(k)){e.preventDefault();if(!e.repeat)openMap(current);}return;}
  const tab=mode==='map'&&k==='Tab',digit=/^(Digit|Numpad)[1-7]$/.test(k);
  if(!tab&&!digit&&!controls.has(k))return;
  e.preventDefault();if(!e.repeat){void sound.unlock();input(k,true);}
});
window.addEventListener('keyup',e=>{if(keys.has(e.code))input(e.code,false);});
window.addEventListener('blur',cancelInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelInput();if(mode==='play')pause(true);}});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointer!==null||mode==='loading')return;
  e.preventDefault();focusStage();void sound.unlock();
  if(paused){pause(false);return;}
  if(mode==='end'){openMap(current);return;}
  pointer=e.pointerId;canvas.setPointerCapture(pointer);
  const [x,y]=coords(e);if(mode==='map')map.press(x,y,0);else scene.press(x,y,0);
});
canvas.addEventListener('pointermove',e=>{
  if(paused)return;const [x,y]=coords(e);
  if(mode==='map')canvas.style.cursor=map.hover(x,y)?'pointer':'default';
  else if(mode==='play'&&pointer===e.pointerId)scene.move(x,y);
});
canvas.addEventListener('pointerleave',()=>{if(mode==='map')map?.hover(-200,-200);});
canvas.addEventListener('pointerup',e=>{
  if(pointer!==e.pointerId)return;pointer=null;
  if(!paused&&mode==='play')scene.release(...coords(e));
});
canvas.addEventListener('pointercancel',e=>{if(e.pointerId===pointer)cancelInput();});

function frame(now){
  const dt=previous?Math.min(.09,(now-previous)/1000):0;previous=now;
  if(!paused&&!document.hidden){
    time+=dt;
    if(mode==='play')scene.update(dt,keys);else if(mode==='map')map.update(dt,keys);
    else if(mode==='end'&&(endTime-=dt)<=0)void openMap(current);
  }
  const ctx=projection.direct?output:painter;
  ctx.setTransform(ctx.canvas.width/1600,0,0,ctx.canvas.height/900,0,0);
  if(mode==='map')map.draw(ctx,time);
  else if((mode==='play'||mode==='end')&&scene)scene.draw(ctx);
  else{ctx.fillStyle='#55452f';ctx.fillRect(0,0,1600,900);const paper=img('map');if(paper)ctx.drawImage(paper,0,0,1600,900);}
  if(!projection.direct)present();
  requestAnimationFrame(frame);
}
window.dengyingState=()=>({...((mode==='map'?map:scene)?.getState()||{}),mode,key:current,ready:mode!=='loading',paused,seals:[...seals],act});
requestAnimationFrame(frame);void openMap();
