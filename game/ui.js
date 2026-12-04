(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const game = new LanternGame();
  const sound = new LanternAudio();
  const stage = new ShadowStage(byId('stage'));
  const dialog = byId('folio');
  const controls = all('[data-key]');
  const codeOf = code => code === 'ShiftLeft' || code === 'ShiftRight' ? 'Shift' : code;
  const held = new Map();
  const scoreKey = 'dengying.long-pavilion.v1';
  let archive = {};
  try { archive = JSON.parse(localStorage.getItem(scoreKey)) || {}; } catch (_) {}
  if (typeof archive !== 'object' || Array.isArray(archive)) archive = {};
  let muted = false, panel = '', lastPhase = '', lastFrame = 0, playTime = 0;
  let lastControls = '';
  const posePhase = phase => ['pose', 'offer', 'encore'].includes(phase);

  const parts = {
    backstage: ['阴台 · 候场','今折戏文','长亭雨起，戏卷偏偏缺了送别的最后一笔。你执三根竹杆，替亭中人把这柄伞稳稳送到她手里。'],
    approach: ['阳幕 · 入戏','移步至亭前','她站在亭边等雨停。向右牵动主杆，走到她跟前，才够得着接伞的手。'],
    pose: ['阳幕 · 起伞','执伞定势','先用前手引起伞柄，再用后手托住。两杆靠近朱砂刻线时松手，给她留一拍看清你的心意。'],
    wind: ['景后 · 风起','离幕避风','一阵横风卷入长亭。把影偶往景后带，护住伞面。待风歇，再送回幕前。'],
    offer: ['阳幕 · 递伞','把伞送到她手里','雨脚缓了。前手再伸一些，让伞柄正好落在她掌心。松手停一拍，这才算递到了。'],
    choice: ['阳幕 · 留白','戏文缺了一句','她接住伞，回身望你。依戏作别，或再调一次双杆，让伞下多容一个人。'],
    encore: ['阳幕 · 改折','把伞偏向两人之间','收回执伞的前手，抬高托伞的后手。等两人都在伞下，稳住这一式。'],
    ending: ['戏匣 · 定场','','']
  };
  const stepIndex = { backstage:0, approach:0, pose:1, wind:2, offer:3, choice:3, encore:3, ending:4 };
  const endingNames = {farewell:'长亭作别', together:'一伞同行'};
  const write = (id, value) => {
    const node = byId(id);
    if (node.textContent !== String(value)) node.textContent = value;
  };
  function putArchive(s) {
    const prior = Number(archive[s.ending]) || 0;
    archive[s.ending] = Math.max(s.score, prior);
    try { localStorage.setItem(scoreKey, JSON.stringify(archive)); } catch (_) {}
  }
  function displayPhase(s) {
    const phase = s.phase;
    const [space, title, story] = parts[phase];
    write('scene-space', space);
    write('cue-title', phase === 'ending' ? endingNames[s.ending] + ' · 收折' : title);
    write('story', phase === 'ending' ? s.hint + ' 本折身段 ' + s.score + ' 分。' : story);
    document.body.classList.toggle('playing', phase !== 'backstage');
    document.body.dataset.phase = phase;
    byId('start').hidden = phase !== 'backstage';
    byId('choices').hidden = phase !== 'choice';
    byId('ending-actions').hidden = phase !== 'ending';
    byId('meters').hidden = !(posePhase(phase) || phase === 'wind');
    byId('steady').hidden = !posePhase(phase);
    byId('pause').hidden = phase === 'backstage' || phase === 'ending';
    byId('voice').textContent = phase === 'backstage' || phase === 'ending' || phase === 'choice' ? '戏白' : '提词';
    byId('steady-label').textContent = '松杆悬停 · 0.4 秒';
    all('#steps li').forEach((li, index) => {
      li.className = index < stepIndex[phase] ? 'done' : index === stepIndex[phase] ? 'current' : '';
    });
    if (phase === 'ending') putArchive(s);
    for (const button of controls) {
      button.disabled = !['approach','pose','wind','offer','encore'].includes(phase);
    }
  }
  function renderHUD() {
    const s = game.state;
    if (s.phase !== lastPhase) { lastPhase = s.phase; displayPhase(s); }
    write('caption', s.phase === 'backstage' ? '“过了这座亭，再送你一程。”' : s.hint);
    if (s.phase === 'wind') {
      const windTitles = { warning:'风将至 · 预备离幕', gust:'穿堂风 · 护伞', retry:'伞影散了 · 再试', clear:'风已息 · 回幕' };
      write('cue-title', windTitles[s.windPhase]);
      write('scene-space', s.depth > 0.55 ? '景后 · 离幕' : '阳幕 · 贴幕');
    }
    const isPose = posePhase(s.phase);
    const names = document.querySelectorAll('.rod-name small');
    for (const [index, value, target] of [[1,s.front,s.targetFront],[2,s.back,s.targetBack]]) {
      const key = index === 1 ? 'front' : 'back';
      const angle = Math.round(value);
      const readout = isPose ? angle + '/' + target + '°' : index === 1 ? '执伞' : '托伞';
      if (names[index].textContent !== readout) names[index].textContent = readout;
      if (!byId('meters').hidden) {
        write(key + '-num', angle + '°');
        byId(key + '-value').style.width = value / 105 * 100 + '%';
        byId(key + '-goal').style.left = target / 105 * 100 + '%';
      }
    }
    if (!byId('meters').hidden) {
      byId('oil-value').style.width = s.oil + '%';
      write('oil-num', Math.ceil(s.oil));
    }
    if (isPose) {
      const rate = Math.round(s.holdProgress * 100) + '%';
      byId('steady-value').style.width = rate;
      write('steady-num', rate);
    }
    let suggested = '';
    if (s.phase === 'approach') suggested = 'KeyD';
    if (s.phase === 'wind' && ['warning','gust'].includes(s.windPhase)) suggested = 'Shift';
    if (isPose) {
      if (Math.abs(s.front - s.targetFront) > s.tolerance) suggested = s.front < s.targetFront ? 'KeyU' : 'KeyJ';
      else if (Math.abs(s.back - s.targetBack) > s.tolerance) suggested = s.back < s.targetBack ? 'KeyI' : 'KeyK';
      else if (s.hint.includes('按 U')) suggested = 'KeyU';
    }
    if (lastControls !== suggested) {
      for (const button of controls) button.classList.toggle('suggested', button.dataset.key === suggested);
      lastControls = suggested;
    }
  }
  function releaseAll() {
    held.clear(); game.releaseAll();
    for (const button of controls) button.classList.remove('held');
  }
  function setInput(rawCode, source, down) {
    const code = codeOf(rawCode);
    const button = controls.find(node => node.dataset.key === code);
    if (!button || (down && (dialog.open || button.disabled))) return;
    if (down) held.set(source, code); else held.delete(source);
    const active = [...held.values()].includes(code);
    game.input(code, active);
    button.classList.toggle('held', active);
  }
  for (const button of controls) {
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      setInput(button.dataset.key, event.pointerId, true);
    });
    for (const name of ['pointerup','pointercancel','lostpointercapture']) {
      button.addEventListener(name, event => setInput(button.dataset.key, event.pointerId, false));
    }
    button.addEventListener('contextmenu', event => event.preventDefault());
  }
  window.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || dialog.open) return;
    if (event.code === 'Escape' && !byId('pause').hidden) {
      event.preventDefault(); openFolio('pause'); return;
    }
    const button = controls.find(node => node.dataset.key === codeOf(event.code));
    if (button && !button.disabled) {
      event.preventDefault();
      if (!event.repeat) setInput(event.code, event.code, true);
    }
  });
  window.addEventListener('keyup', event => setInput(event.code, event.code, false));
  function pauseAway() {
    releaseAll();
    if (!dialog.open && !['backstage','ending'].includes(game.state.phase)) openFolio('pause');
  }
  window.addEventListener('blur', pauseAway);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseAway(); });
  byId('start').addEventListener('click', () => {
    sound.unlock(); game.start(); renderHUD();
    if (matchMedia('(max-width:760px)').matches) document.querySelector('.theatre').scrollIntoView({block:'start'});
  });
  byId('replay').addEventListener('click', () => {
    releaseAll(); game.reset(); renderHUD();
  });
  all('[data-ending]').forEach(button => button.addEventListener('click', () => {
    releaseAll(); game.choose(button.dataset.ending); renderHUD();
  }));
  byId('sound').addEventListener('click', () => {
    muted = !muted; sound.setMuted(muted); sound.unlock();
    const button = byId('sound');
    button.querySelector('use').setAttribute('href', muted ? '#i-mute' : '#i-sound');
    button.title = muted ? '开启戏台声音' : '关闭戏台声音';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', String(!muted));
  });
  byId('fullscreen').hidden = !document.fullscreenEnabled;
  byId('fullscreen').addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (_) { byId('fullscreen').hidden = true; }
  });
  document.addEventListener('fullscreenchange', () => {
    byId('fullscreen').title = document.fullscreenElement ? '退出全屏' : '全屏';
    byId('fullscreen').setAttribute('aria-label', byId('fullscreen').title);
  });
  function drawReview(row) {
    const plot = byId('trace'), ctx = plot.getContext('2d');
    const w = plot.width, h = plot.height;
    ctx.clearRect(0,0,w,h);
    ctx.strokeStyle = '#c8baa1'; ctx.lineWidth = 1;
    for (let i=1; i<4; i++) { ctx.beginPath(); ctx.moveTo(0,i*h/4); ctx.lineTo(w,i*h/4); ctx.stroke(); }
    for (const [points, color, dashed] of [[row.trace,'#97422f',false],[row.reference,'#657b70',true]]) {
      ctx.beginPath();ctx.setLineDash(dashed ? [8,5] : []);ctx.strokeStyle=color;ctx.lineWidth=3;
      points.forEach(([angle],i) => {
        const x=9+(w-18)*i/(points.length-1), y=h-8-angle*(h-16)/105;
        if (i === 0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      });
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  function showReview(index) {
    const row = game.state.reviews[index];
    write('review-score',row.score + ' 分');
    write('review-comment',row.feedback);
    write('review-units','收势精准 ' + row.accuracy + '　行杆轨迹 ' + row.path + '　悬停平稳 ' + row.steady);
    drawReview(row);
  }
  function openFolio(name) {
    panel = name; releaseAll(); sound.setPaused(true);
    const body = byId('folio-body');
    if (name === 'guide') {
      write('folio-title','操杆谱');
      body.innerHTML = '<p>可以按住键盘，也可以按住戏台下方的杆钮。双手杆能一根一根调。</p><dl class="guide-list"><dt>A ／ D</dt><dd>牵主杆，向左或向右走。</dd><dt>U ／ J</dt><dd>抬起或放低前手，控制伞柄。</dd><dt>I ／ K</dt><dd>抬起或放低后手，托稳伞身。</dd><dt>松开双杆</dt><dd>两手进入目标角度附近后，松杆稳住 0.4 秒。</dd><dt>Shift</dt><dd>横风来时按住离幕，风停松开。离幕消耗灯油，贴幕回复。</dd><dt>Esc</dt><dd>暂停操演，或合上正在读的册页。</dd></dl><p>杆钮旁两数依次是当前角度和目标角度；朱砂刻线也指向目标。</p>';
    } else if (name === 'book') {
      write('folio-title','长亭戏本');
      body.innerHTML = '<p>烟雨江南 · 掌灯人试演折</p><p>雨丝压低了柳梢，两个人只剩一把伞。戏卷写到“递伞”便缺了末句。执杆人可以照着分别的意思演下去，也可以把执伞人的肩膀送进伞底。</p><h3>已收入戏匣的结局</h3>';
      for (const [key,label] of Object.entries(endingNames)) {
        const line = document.createElement('div');line.className = 'folio-record';
        const value = document.createElement('em');value.textContent = Number.isFinite(archive[key]) ? '已收折 · 最高 ' + archive[key] + ' 分' : '尚未收折';
        line.append(label,value);body.append(line);
      }
      const note = document.createElement('p');note.textContent = '此折为取意长亭送别的游戏新编。身段示范曲线为本作设计。';body.append(note);
    } else if (name === 'review' && game.state.reviews.length) {
      write('folio-title','身段评点');
      body.innerHTML = '<label>回看身段　<select id="review-step"></select></label><h3 id="review-score"></h3><p id="review-comment"></p><p id="review-units"></p><h3>前手行杆轨迹</h3><div class="plot-legend"><span><i></i>你的行杆</span><span><i></i>设计示范</span></div><canvas id="trace" class="review-plot" width="640" height="155" aria-label="前手实际角度与示范角度的变化曲线"></canvas><p>从左到右是行杆进度，高低表示抬手角度。轨迹评分同时比较两根手杆。</p>';
      const select = byId('review-step');game.state.reviews.forEach((row,i) => select.add(new Option(row.name,i)));
      select.selectedIndex = select.length - 1;showReview(select.selectedIndex);
      select.onchange = () => showReview(select.selectedIndex);
    } else {
      write('folio-title','暂歇一锣');
      body.innerHTML = '<p>戏台已停在这一刻，合页便可接着演。</p><button class="primary" id="resume">继续操演 →</button>';
      byId('resume').onclick = () => dialog.close();
    }
    for (const button of all('nav button')) button.classList.toggle('selected', button.dataset.panel === name);
    if (!dialog.open) dialog.showModal();
  }
  all('[data-panel]').forEach(button => button.addEventListener('click', () => openFolio(button.dataset.panel)));
  byId('stage-tab').onclick = () => byId('stage').scrollIntoView({block:'nearest'});
  byId('pause').onclick = () => openFolio('pause');
  byId('close-folio').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    const rect=dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
  dialog.addEventListener('close', () => {
    panel='';lastFrame=performance.now();sound.setPaused(false);
    for (const button of all('nav button')) button.classList.toggle('selected', button.id === 'stage-tab');
  });
  function frame(now) {
    const dt = lastFrame ? Math.min(.1,(now-lastFrame)/1000) : 0; lastFrame=now;
    if (!panel && !document.hidden) {
      game.tick(dt); playTime+=dt; sound.update(game.state); renderHUD();
      stage.draw(game.state,playTime);
    }
    requestAnimationFrame(frame);
  }
  renderHUD();
  requestAnimationFrame(frame);
})();
