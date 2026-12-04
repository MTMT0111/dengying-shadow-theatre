(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const theatre = $('theatre'), canvas = $('stage'), sheet = $('sheet');
  const game = new ShadowPlay(), renderer = ShadowStage.create(canvas), sound = new StageSound();
  const allPhases = {
    turn: {name:'捻杆辨影',beat:'第一拍',controls:[['left','←','左捻'],['right','→','右捻']]},
    catch: {name:'托腕接灯',beat:'第二拍',controls:[['up','↑','抬腕'],['down','↓','落腕'],['action','␣','收腕']]},
    ferry: {name:'举篙撑渡',beat:'第三拍',controls:[['up','↑','举篙'],['down','↓','压篙']]}
  };
  const gameCodes = new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','KeyU','KeyJ','Space','Enter']);
  let lastPhase = '', drag = null, coverReady = false;
  const cover = $('cover-figure');
  function setCover() {
    coverReady = cover.naturalWidth > 50;
    cover.classList.toggle('ready',coverReady);
  }
  cover.addEventListener('load',setCover); cover.addEventListener('error',setCover); setCover();
  function text(el, value) { if (el.textContent !== value) el.textContent = value; }
  function show(el, visible) { if (el.hidden === visible) el.hidden = !visible; }
  function storage(key, value) {
    try { if (value === undefined) return localStorage.getItem('dengying.2d.' + key);
      localStorage.setItem('dengying.2d.' + key,String(value));
    } catch (_) { /* Offline gameplay also works with storage disabled. */ }
  }
  if (storage('assist') === 'true') game.act('assist');
  if (storage('muted') === 'true') game.act('mute');
  function unlock() { try { sound.unlock(); } catch (_) { /* Captions remain available. */ } }
  function clearKeys() {
    drag=null;
    game.releaseAll();
    document.querySelectorAll('.handles .pressed').forEach(el => el.classList.remove('pressed'));
  }
  function openSheet() {
    if (sheet.open) return;
    clearKeys(); game.pause();
    const playing = ['intro','turn','catch','ferry'].includes(game.state.phase);
    text($('sheet-title'),playing ? '歇一拍' : '操杆谱');
    text($('sheet-lead'),playing ? '杆已托住，合上戏谱就从这一拍继续。' : '每一拍，只管手里这根杆。');
    text($('continue'),playing ? '接着演' : '合上戏谱');
    show($('reset'),playing);
    sheet.showModal();
    $('continue').focus({preventScroll:true});
  }
  function closeSheet() { if (sheet.open) sheet.close(); }
  sheet.addEventListener('close',() => { clearKeys(); game.resume(); });
  sheet.addEventListener('cancel',e => { e.preventDefault(); closeSheet(); });
  sheet.addEventListener('click',e => { if(e.target === sheet) closeSheet(); });
  $('start').addEventListener('click',() => { unlock(); game.act('start'); });
  $('help').addEventListener('click',openSheet);
  $('pause').addEventListener('click',openSheet);
  $('close-sheet').addEventListener('click',closeSheet);
  $('continue').addEventListener('click',closeSheet);
  $('reset').addEventListener('click',() => { closeSheet(); unlock(); game.restart(); });
  $('skip').addEventListener('click',() => game.act('skip'));
  $('again').addEventListener('click',() => { unlock(); game.restart(); });
  $('return-home').addEventListener('click',() => { clearKeys(); game.reset(); });
  $('easy').addEventListener('click',() => {
    game.act('assist'); storage('assist',game.state.assist); refresh();
  });
  $('sound').addEventListener('click',() => {
    unlock(); game.act('mute'); storage('muted',game.state.muted); refresh();
  });
  function fullStatus() {
    const active = !!(document.fullscreenElement || document.webkitFullscreenElement);
    const btn=$('fullscreen'), label = active ? '退出全屏' : '全屏显示';
    btn.title=label; btn.setAttribute('aria-label',label); btn.setAttribute('aria-pressed',String(active));
  }
  if (!document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen) $('fullscreen').hidden=true;
  $('fullscreen').addEventListener('click',async () => {
    try {
      if(document.fullscreenElement || document.webkitFullscreenElement) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else await (theatre.requestFullscreen || theatre.webkitRequestFullscreen).call(theatre);
    } catch (_) { text($('announcer'),'浏览器当前限制全屏，仍可继续操杆。'); }
    fullStatus();
  });
  document.addEventListener('fullscreenchange',fullStatus); fullStatus();
  function setPads(details) {
    const handles=$('handles'); handles.replaceChildren();
    if (!details) return;
    for (const [control,key,label] of details.controls) {
      const button=document.createElement('button'), kbd=document.createElement('kbd'), caption=document.createElement('span');
      button.type='button'; button.dataset.key=control; button.setAttribute('aria-label',label);
      if (control === 'action') kbd.setAttribute('aria-label','空格');
      kbd.textContent=key; caption.textContent=label; button.append(kbd,caption); handles.append(button);
      button.addEventListener('pointerdown',e => {
        if (e.button !== 0 || game.state.paused) return;
        e.preventDefault(); unlock(); button.setPointerCapture(e.pointerId);
        button.classList.add('pressed'); game.input(control,true);
      });
      button.addEventListener('pointerup',e => {
        if (!button.classList.contains('pressed')) return;
        button.classList.remove('pressed'); game.input(control,false);
        if(button.hasPointerCapture(e.pointerId)) button.releasePointerCapture(e.pointerId);
      });
      button.addEventListener('pointercancel',clearKeys);
      button.addEventListener('click',e => {
        if(e.detail !== 0 || game.state.paused) return;
        if(control === 'action') game.act('confirm');
        else {
          const d = control === 'left' || control === 'down' ? -1 : 1;
          const s = game.state;
          if (s.phase === 'turn') game.drag(.07*d,0);
          else game.drag(0,-.07*d);
          if (s.turnReady || s.inReach) game.endDrag();
        }
      });
    }
  }
  canvas.addEventListener('pointerdown',e => {
    if(e.button !== 0 || drag || sheet.open || !allPhases[game.state.phase]) return;
    e.preventDefault(); unlock(); canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  canvas.addEventListener('pointermove',e => {
    if(!drag || e.pointerId !== drag.id) return;
    game.drag((e.clientX-drag.x)/canvas.clientWidth,(e.clientY-drag.y)/canvas.clientHeight);
    drag.x=e.clientX; drag.y=e.clientY;
  });
  canvas.addEventListener('pointerup',e => {
    if (!drag || e.pointerId !== drag.id) return;
    drag=null; game.endDrag();
    if(canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointercancel',clearKeys);
  window.addEventListener('blur',clearKeys);
  document.addEventListener('visibilitychange',() => {
    if(document.hidden) {
      clearKeys();
      if(['intro','turn','catch','ferry'].includes(game.state.phase)) openSheet();
      sound.update(game.state,[]);
    }
  });
  window.addEventListener('keydown',e => {
    if (sheet.open) return;
    if (e.code === 'Escape' && ['intro','turn','catch','ferry'].includes(game.state.phase)) { e.preventDefault(); openSheet(); return; }
    if (!allPhases[game.state.phase] || !gameCodes.has(e.code)) return;
    if (['Space','Enter'].includes(e.code) && e.target.closest?.('button')) return;
    e.preventDefault(); if (!e.repeat) { unlock(); game.input(e.code,true); }
  });
  window.addEventListener('keyup',e => {
    if (!allPhases[game.state.phase] || sheet.open || !gameCodes.has(e.code)) return;
    if (['Space','Enter'].includes(e.code) && e.target.closest?.('button')) return;
    e.preventDefault(); game.input(e.code,false);
  });
  function refresh() {
    const s=game.state, details=allPhases[s.phase];
    if (s.phase !== lastPhase) {
      lastPhase=s.phase; theatre.dataset.phase=s.phase;
      show($('home'),s.phase==='title'); show($('signature'),s.phase==='title');
      show($('play'),s.phase!=='title' && s.phase!=='end');
      show($('ending'),s.phase==='end'); show($('skip'),s.phase==='intro');
      show($('pause'),s.phase!=='title' && s.phase!=='end'); show($('playbar'),!!details);
      show($('dialogue'),s.phase==='intro'); setPads(details);
      if(details) { text($('verb'),details.name); text($('beat'),details.beat); }
      text($('announcer'),s.phase==='end' ? '靠岸。小满收下三缺渡钱。' : s.cue);
    }
    if (s.phase==='intro') { text($('speaker'),s.lineSpeaker); text($('line'),s.line); }
    if(details) { text($('hint'),s.hint); text($('beat'),s.phase==='ferry'? (s.strokes?'第三拍　／　第二篙':'第三拍　／　第一篙') : details.beat); }
    text($('act-tag'),s.phase==='intro'?'烟雨江南　·　借火渡':'借火渡');
    const slabel=s.muted?'开启声音':'关闭声音', soundBtn=$('sound');
    if(soundBtn.title!==slabel || !soundBtn.hasAttribute('aria-pressed')) {
      soundBtn.title=slabel; soundBtn.setAttribute('aria-label',slabel); soundBtn.setAttribute('aria-pressed',String(s.muted));
      soundBtn.querySelector('use').setAttribute('href',s.muted?'#ico-muted':'#ico-sound');
    }
    $('easy').setAttribute('aria-checked',String(s.assist));
  }
  let last=performance.now();
  function frame(now) {
    const dt=Math.max(0,Math.min((now-last)/1000,.085)); last=now;
    game.tick(dt);
    const s=game.state;
    s.coverFigure = s.phase==='title' && coverReady;
    renderer.render(s,dt);
    sound.update(s,game.drainEvents()); refresh();
    requestAnimationFrame(frame);
  }
  refresh(); requestAnimationFrame(frame);
})();
