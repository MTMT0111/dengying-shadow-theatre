const operas = [
  ['jiehuodu','借火渡'], ['nezha','哪吒闹海'], ['wukong','三借芭蕉扇'],
  ['liangzhu','梁祝'], ['xixiang','西厢听琴'], ['wjiapo','武家坡'], ['baishe','游湖借伞']
];
const clamp = (value, lo, hi) => Math.max(lo,Math.min(hi,value));
const readers = new WeakMap();

// All scrolling and camera transforms are on the displayed canvas. The host's
// getBoundingClientRect() thus remains the inverse transform for direct play.
export function setupPortrait({enter,state,currentHint,canvas,stage}) {
  if(readers.has(stage))return readers.get(stage);
  const query=matchMedia('(orientation: portrait)');
  const world=canvas.parentElement;
  const windowFrame=document.createElement('div');
  windowFrame.className='folio-aperture';
  world.before(windowFrame);windowFrame.append(world);

  const list=document.createElement('nav');
  list.className='folio-book';list.setAttribute('aria-label','七折戏单');
  const leaves=document.createElement('div');leaves.className='folio-leaves';
  const buttons=new Map();
  for(const [key,name] of operas){
    const button=document.createElement('button');button.type='button';button.dataset.opera=key;
    const figure=document.createElement('span');figure.className='folio-figure';figure.setAttribute('aria-hidden','true');
    figure.style.backgroundImage='url("'+new URL('./assets/shadows/'+key+'.webp',import.meta.url).href+'")';
    const title=document.createElement('span');title.textContent=name;
    const seal=document.createElement('span');seal.className='folio-seal';seal.setAttribute('aria-hidden','true');seal.textContent='演';
    button.append(figure,title,seal);button.addEventListener('click',()=>enter(key));
    leaves.append(button);buttons.set(key,button);
  }
  list.append(leaves);stage.append(list);

  const rail=document.createElement('section');rail.className='folio-console';
  rail.setAttribute('aria-label','竖屏操演');
  const lenses=document.createElement('div');lenses.className='folio-lenses';lenses.setAttribute('role','group');lenses.setAttribute('aria-label','观影画幅');
  const lensButtons=[];
  let follow=true, lastFocus=null;
  for(const [id,label] of [['full','全幕'],['follow','跟镜']]){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.lens=id;
    b.addEventListener('click',()=>{follow=id==='follow';lastFocus=null;snapLens();});
    lenses.append(b);lensButtons.push(b);
  }
  function snapLens(){lensButtons.forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.lens==='follow')===follow)));}
  snapLens();
  const hint=document.createElement('p');hint.className='folio-action';
  rail.append(lenses,hint);stage.append(rail);

  // The original input handlers are bound to its four pre-existing buttons.
  // The lower rod stroke uses the same host keyboard path as a physical ↓.
  const down=document.createElement('button');
  down.type='button';down.dataset.code='ArrowDown';down.className='folio-down';
  down.textContent='↓';down.setAttribute('aria-label','向下压签');
  const moveGroup=stage.querySelector('#pad > div');
  const actionBtn=stage.querySelector('#pad [data-code="Space"]');
  const upBtn=stage.querySelector('#pad [data-code="ArrowUp"]');
  const send=(type)=>canvas.dispatchEvent(new KeyboardEvent(type,{
    code:'ArrowDown',key:'ArrowDown',bubbles:true,cancelable:true
  }));
  let downId=null;
  function releaseDown(){if(downId!==null){downId=null;send('keyup');}}
  down.addEventListener('pointerdown',e=>{
    if(downId!==null||stage.dataset.mode!=='play'||stage.dataset.folioPaused==='true')return;
    e.preventDefault();downId=e.pointerId;down.setPointerCapture(e.pointerId);send('keydown');
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])down.addEventListener(event,releaseDown);
  down.addEventListener('click',e=>{if(e.detail===0){send('keydown');requestAnimationFrame(()=>send('keyup'));}});
  function arrangePad(vertical){
    if(vertical){if(upBtn.parentElement!==moveGroup)moveGroup.append(upBtn,down);}
    else if(upBtn.parentElement===moveGroup){actionBtn.before(upBtn);down.remove();}
  }

  let active=false,lastMode='',lastKey='',lastSeals='',lastText='',priorFocusKey='';
  let w=0,h=0,head=0,mapHeight=0,sceneMax=0,sceneTop=0,mode='',af=0,lastT=0;
  let lastW=-1,lastH=-1,lastX=NaN,lastY=NaN,dragging=false,frozen=null;
  function freeze(e){
    if(!active||mode!=='play'||e.button!==0)return;
    dragging=true;frozen={w:lastW,h:lastH,x:lastX,y:lastY};
  }
  // Keeping the lens still during a signed stroke lets fingers retrace the
  // exact same skin joint all the way to release.
  function unfreeze(){dragging=false;frozen=null;}
  canvas.addEventListener('pointerdown',freeze,true);
  window.addEventListener('pointerup',unfreeze,true);
  window.addEventListener('pointercancel',unfreeze,true);
  function onBlur(){unfreeze();releaseDown();}
  window.addEventListener('blur',onBlur);
  function prop(k,v){stage.style.setProperty(k,v+'px');}
  function size(){
    const enabled=query.matches;
    if(enabled!==active){active=enabled;arrangePad(active);stage.toggleAttribute('data-folio',active);}
    if(!active){
      cancelAnimationFrame(af);af=0;lastT=0;lastW=lastH=-1;lastMode='';
      onBlur();return;
    }
    const bounds=stage.getBoundingClientRect();w=bounds.width;h=bounds.height;
    const safeTop=parseFloat(getComputedStyle(stage).getPropertyValue('--folio-safe-top'))||0;
    head=clamp(h*.087,57,80)+safeTop;
    // A near-4:3 crop keeps every painted hotspot in sight, including both
    // outer banks. Smaller phones give the seven finger-sized seats priority.
    mapHeight=Math.max(w*9/16,Math.min(w*1.31*9/16,h-head-215));
    sceneMax=clamp(Math.min(w*1.10,h-head-202),Math.min(200,w*9/16),h*.62);
    sceneTop=head;
    prop('--folio-head',head);prop('--folio-map-h',mapHeight);
    prop('--folio-band',sceneTop+sceneMax);
    lastW=lastH=-1;lastFocus=null;
    if(lastMode)backing(lastMode);
    if(!af)af=requestAnimationFrame(sync);
  }
  function backing(which){
    if(!active||!w)return;
    const maxWidth=which==='map'?mapHeight*16/9:Math.max(w,sceneMax*16/9);
    const pixelWidth=Math.max(1,Math.min(2000,Math.round(maxWidth*Math.min(2,devicePixelRatio||1))));
    const pixelHeight=Math.round(pixelWidth*9/16);
    if(canvas.width!==pixelWidth||canvas.height!==pixelHeight){canvas.width=pixelWidth;canvas.height=pixelHeight;}
  }
  function frame(width,height,left,top){
    if(Math.abs(lastW-width)>.1||Math.abs(lastH-height)>.1){
      prop('--folio-canvas-w',width);prop('--folio-canvas-h',height);lastW=width;lastH=height;
    }
    if(!Number.isFinite(lastX)||Math.abs(lastX-left)>.1){prop('--folio-left',left);lastX=left;}
    if(!Number.isFinite(lastY)||Math.abs(lastY-top)>.1){prop('--folio-top',top);lastY=top;}
  }
  function sceneFrame(s,dt){
    if(dragging&&frozen?.w>0){frame(frozen.w,frozen.h,frozen.x,frozen.y);return;}
    const player=clamp((s.playerX??800)-(s.camera??0),0,1600);
    const focus=clamp(s.focusX??player,0,1600);
    const key=s.key+'-'+s.act+'-'+s.phase;
    // Include both the actor and the actionable point, with room for the
    // head and forward arm. Table games also need the other strings/items.
    const table=['xixiang','wjiapo'].includes(s.key)&&s.phase!=='approach';
    const minX=table?Math.min(player,focus,530):Math.min(player,focus);
    const maxX=table?Math.max(player,focus,1130):Math.max(player,focus);
    const show=follow?clamp(Math.max(w*900/sceneMax,maxX-minX+355),w*900/sceneMax,1600):1600;
    const desiredCenter=follow?clamp((minX+maxX)/2+30,show/2,1600-show/2):800;
    const desiredScale=w/show;
    if(!lastFocus||key!==priorFocusKey){lastFocus={center:desiredCenter,scale:desiredScale};priorFocusKey=key;}
    const ease=1-Math.exp(-Math.min(.10,dt)*7.5);
    lastFocus.center+=(desiredCenter-lastFocus.center)*ease;
    lastFocus.scale+=(desiredScale-lastFocus.scale)*ease;
    const width=1600*lastFocus.scale,height=900*lastFocus.scale;
    const left=clamp(w/2-lastFocus.center*lastFocus.scale,w-width,0);
    frame(width,height,left,Math.max(0,(sceneMax-height)*.5));
  }
  function sync(t){
    const dt=lastT?(t-lastT)/1000:0;lastT=t;
    if(active){
      const s=state()||{};mode=s.mode||stage.dataset.mode;
      const changed=mode!==lastMode||s.key!==lastKey;
      if(changed){unfreeze();releaseDown();lastFocus=null;lastMode=mode;lastKey=s.key;backing(mode);}
      const paused=String(!!s.paused);
      if(stage.dataset.folioPaused!==paused)stage.dataset.folioPaused=paused;
      if(mode==='map'){
        frame(mapHeight*16/9,mapHeight,(w-mapHeight*16/9)/2,0);
        const seals=(s.seals||[]).join(',');
        if(changed||seals!==lastSeals){
          buttons.forEach((button,key)=>{
            const done=s.seals?.includes(key)||false;
            button.classList.toggle('stamped',done);
            button.setAttribute('aria-label',button.children[1].textContent+(done?'，已演':''));
          });lastSeals=seals;
        }
      }else if(mode==='play'||mode==='end'){
        sceneFrame(s,dt);
        const text=(currentHint?.()||s.hint||'').replace(/键盘可按\s*/g,'也可按 ');
        if(lastText!==text){hint.textContent=text;lastText=text;}
      }else{frame(w,w*9/16,0,(sceneMax-w*9/16)*.5);}
    }
    af=requestAnimationFrame(sync);
  }
  window.addEventListener('resize',size);query.addEventListener('change',size);
  size();
  const controls={getState:()=>({active,follow}),refresh:size,
    destroy(){cancelAnimationFrame(af);window.removeEventListener('resize',size);query.removeEventListener('change',size);
      releaseDown();canvas.removeEventListener('pointerdown',freeze,true);window.removeEventListener('pointerup',unfreeze,true);
      window.removeEventListener('pointercancel',unfreeze,true);window.removeEventListener('blur',onBlur);arrangePad(false);
      windowFrame.before(world);windowFrame.remove();list.remove();rail.remove();stage.removeAttribute('data-folio');readers.delete(stage);}
  };
  readers.set(stage,controls);return controls;
}
