/** The host pauses time and sound before opening this keyboard-accessible paper menu. */
export function createPauseMenu({root,names,completed,checkpoint,resume,leave,enter,restart,settings}) {
  const title=root.querySelector('h2'), note=root.querySelector('p'), actions=root.querySelector('.pause-actions');
  let scene='map',view='main',pending=null,origin='main',direct=false;
  function button(label,action,{quiet=false,disabled=false}={}){
    const b=document.createElement('button');
    b.type='button';b.textContent=label;b.disabled=disabled;
    if(quiet)b.className='quiet';
    b.addEventListener('click',action);actions.append(b);return b;
  }
  function prepare(next,heading,message=''){
    view=next;title.textContent=heading;note.textContent=message;note.hidden=!message;
    actions.replaceChildren();actions.classList.toggle('scene-list',next==='switch');
  }
  function focusFirst(){actions.querySelector('button:not(:disabled)')?.focus({preventScroll:true});}
  function main(){
    pending=null;prepare('main','歇一歇');
    button('继续此刻',resume);
    button('换一折',chooseScene);
    if(scene!=='map'){
      button('重演本折',()=>confirm('restart'));
      button('回到戏图',()=>confirm('map'),{quiet:true});
    }
    const audio=button('声音设置',settings,{quiet:true});
    audio.setAttribute('aria-haspopup','dialog');
    audio.setAttribute('aria-controls','audioDialog');
    focusFirst();
  }
  function chooseScene(){
    pending=null;prepare('switch','选一折','已点亮 '+completed.size+'/'+Object.keys(names).length);
    for(const [key,name] of Object.entries(names)){
      const b=button(name,()=>direct?enter(key):confirm(key),{disabled:key===scene});
      const marks=[completed.has(key)?'已通关':'',checkpoint(key)?'可续演':''].filter(Boolean);
      if(marks.length){
        const mark=document.createElement('small');mark.textContent=marks.join(' · ');b.append(mark);
      }
      if(key===scene)b.setAttribute('aria-label',name+'，当前戏目');
    }
    button('返回',direct?resume:main,{quiet:true});focusFirst();
  }
  function confirm(target){
    origin=view==='switch'?'switch':'main';pending=target;
    const heading=target==='map'?'离场回图？':target==='restart'?'从头重演？':'转去'+names[target]+'？';
    const message=target==='restart'?'本折将从头开演，已通关戏印保留。':
      scene==='map'?'随你入戏。':
      checkpoint(scene)?'本折下次从已保存的幕次续演。':'本折下次从头再演，已通关戏印保留。';
    prepare('confirm',heading,message);
    button('再想想',()=>origin==='switch'?chooseScene():main());
    button(target==='map'?'回到戏图':target==='restart'?'重演':'入戏',()=>{
      const next=pending;
      close();
      if(next==='map')leave();else if(next==='restart')restart();else enter(next);
    });focusFirst();
  }
  function open(key,select=false){scene=key;direct=select;root.hidden=false;if(select)chooseScene();else main();}
  function close(){root.hidden=true;pending=null;view='main';direct=false;}
  function exit(){if(scene==='map'){main();return;}confirm('map');}
  function key(event){
    const code=event.code;
    if(code==='Escape'){
      event.preventDefault();if(event.repeat)return;
      if(view==='main'||direct)resume();else if(view==='confirm'&&origin==='switch')chooseScene();else main();return;
    }
    if(code==='KeyR'&&scene!=='map'){
      event.preventDefault();if(!event.repeat)confirm('restart');return;
    }
    const buttons=[...actions.querySelectorAll('button:not(:disabled)')];
    if(['Tab','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(code)){
      event.preventDefault();
      const backwards=code==='ArrowUp'||code==='ArrowLeft'||code==='Tab'&&event.shiftKey;
      const i=buttons.indexOf(document.activeElement);
      buttons[(i+(backwards?-1:1)+buttons.length)%buttons.length]?.focus();return;
    }
    if(['Enter','NumpadEnter','Space','KeyJ'].includes(code)){
      event.preventDefault();if(!event.repeat)buttons.find(b=>b===document.activeElement)?.click();
    }
  }
  return {open,close,exit,key,focus:focusFirst,state:()=>({view,pending})};
}
