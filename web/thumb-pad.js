import {isEn} from './lang.js';

// Each finger owns its own set of directions or one action. Releasing one
// pointer must not stop another thumb holding the same button.
export function createThumbPad(root, send, wake, enabled) {
  const stick=root.querySelector('.steer'),knob=stick.querySelector('i');
  const attack=root.querySelector('[data-code=KeyJ]');
  const cast=root.querySelector('[data-code=KeyK]');
  const evade=root.querySelector('[data-code=KeyL]');
  const health=root.querySelector('.vitality'), boss=root.querySelector('.boss-vitality');
  const fingers=new Map();
  let steering=null,mode='',locale='';
  function setCodes(id,next){
    const old=fingers.get(id)||[];
    fingers.set(id,next);
    for(const code of old)if(!next.includes(code)&&![...fingers.values()].some(set=>set.includes(code))){
      send(code,false);
      root.querySelector('[data-code='+code+']')?.classList.remove('held');
    }
    for(const code of next)if(!old.includes(code)){
      send(code,true);
      root.querySelector('[data-code='+code+']')?.classList.add('held');
    }
  }
  function position(event){
    const {left,top,width,height}=stick.getBoundingClientRect();
    const dx=event.clientX-left-width/2,dy=event.clientY-top-height/2;
    const r=Math.hypot(dx,dy),limit=width*.32,ratio=Math.min(1,limit/(r||1));
    knob.style.transform='translate('+dx*ratio+'px,'+dy*ratio+'px)';
    const next=[];
    // A soft dead zone and hysteresis suppress repeated jump/block edges
    // when dragging near a diagonal.
    const was=fingers.get(steering)||[];
    if(r>width*(was.length?.075:.115)){
      const x=dx<0?'ArrowLeft':'ArrowRight',y=dy<0?'ArrowUp':'ArrowDown';
      if(Math.abs(dx)>r*(was.includes(x)?.36:.46))next.push(x);
      if(Math.abs(dy)>r*(was.includes(y)?.46:.60))next.push(y);
    }
    setCodes(steering,next);
  }
  function press(e){
    if(!enabled()||!mode||e.button!==0)return;
    const target=e.target.closest('.steer,button[data-code]');
    if(!target||target===stick&&steering!==null)return;
    e.preventDefault();wake();target.setPointerCapture(e.pointerId);
    if(target===stick){
      steering=e.pointerId;stick.classList.add('active');position(e);
    }else setCodes(e.pointerId,[target.dataset.code]);
  }
  function release(id){
    if(!fingers.has(id))return;
    setCodes(id,[]);fingers.delete(id);
    if(steering===id){
      steering=null;knob.style.transform='';stick.classList.remove('active');
    }
  }
  function reset(){for(const id of fingers.keys())release(id);}
  root.addEventListener('pointerdown',press);
  root.addEventListener('pointermove',e=>{if(steering===e.pointerId)position(e);});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])
    root.addEventListener(name,e=>release(e.pointerId));
  root.addEventListener('contextmenu',e=>e.preventDefault());
  root.addEventListener('click',e=>{
    const code=e.target.closest('[data-code]')?.dataset.code;
    if(e.detail||!code||!mode||!enabled())return;
    wake();send(code,true);send(code,false);
  });

  function meter(el,value,max){
    const amount=Math.round(100*value/max);
    if(el.value!==amount)el.value=amount;
  }
  function update(type,state){
    const next=['battle','ferry'].includes(type)?type:'';
    if(next!==mode){
      reset();mode=next;root.dataset.controls=mode;root.hidden=!mode;locale='';
    }
    if(!mode)return;
    const fight=mode==='battle',en=isEn();
    const icon=fight?'strike':state.phase==='threadWater'?'paddle':'hand';
    if(locale!==icon+en){
      locale=icon+en;attack.dataset.icon=icon;
      for(const [el,zh,eng] of [
        [attack,fight?'攻击':icon==='paddle'?'划桨':'互动',fight?'Attack':icon==='paddle'?'Paddle':'Interact'],
        [cast,'使招','Special move'],[evade,'闪身','Dodge'],
        [stick,fight?'滑动移动，上跳下挡':'滑动移动',fight?'Move, up to jump, down to guard':'Move'],
        [health,'气血','Health'],[boss,'首领气血','Boss health']
      ])el.setAttribute('aria-label',en?eng:zh);
    }
    attack.classList.toggle('lit',fight?!!state.ring&&!state.ring.recalled:state.phase==='lightWick'&&state.heat>=.49);
    if(!fight)return;
    meter(health,state.hp,state.maxHp);
    const foe=state.foes.find(e=>e.boss&&e.hp>0);
    if(boss.hidden!==!foe)boss.hidden=!foe;
    if(foe)meter(boss,foe.hp,foe.maxHp);
    cast.classList.toggle('cooling',state.skillState!=='ready');
    evade.classList.toggle('cooling',state.dodgeCooldown>0);
    stick.classList.toggle('guard',!!state.guardCue);
  }
  return {reset,update};
}
