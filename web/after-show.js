import {puppet,background,sprite} from './art.js';
import {isEn,L} from './lang.js';
import {pt,clamp,ring,fan,light,umbrella,oval} from './theatre-ink.js';
import {butterfly} from './butterfly-paper.js';
import {lantern} from './ferry-props.js';

const $=id=>document.getElementById(id);
const lang=(a,b)=>isEn()?b:a;
function download(url,name){
  const link=document.createElement('a');link.href=url;link.download=name;
  document.body.append(link);link.click();link.remove();
}
export function saveStill(canvas,title){
  canvas.toBlob(blob=>{
    if(!blob)return;
    const url=URL.createObjectURL(blob);download(url,'灯影录-'+title+'.png');
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  },'image/png');
}
const gestures={
  liangzhu:['借影传情','Offering the butterfly','抬腕送蝶，放低手再收回','Lift the butterfly. Lower it and draw back.'],
  wjiapo:['听唱收袖','Withdrawing the sleeve','试试急收和慢收，哪一种更像犹豫？','Try a quick and a slow retreat. Which feels uncertain?'],
  baishe:['桥边相让','A courteous bow','向前递手，再轻轻俯身','Extend your wrist and lean into a bow.'],
  xixiang:['隔窗回礼','A reply at the window','抬手到胸前，停一拍再转身','Raise one hand, pause and turn.'],
  jiehuodu:['提灯引路','A guiding light','把灯提到眼前，再缓缓走两步','Lift the lamp to eye level, then walk.'],
  nezha:['亮圈','Presenting the ring','扬圈亮相，停一拍再落手','Hold the ring aloft for a beat, then lower it.'],
  wukong:['扇风','The fan','从头顶扇到膝前，看看腕和肘','Sweep the fan down. Watch the elbow follow.']
};
// These are performance prompts and production notes, not accredited lessons.
const folios={
  liangzhu:[
    ['十八相送','Eighteen Miles of Farewell'],
    ['英台借景传情，山伯只看见沿途风景。游戏添了一张蝶笺。折好再剪，左右两翼就有了相同的留白。','Yingtai hints at love through the scenery. Shanbo sees only the view. Our folded butterfly turns one cut into a matched pair.'],
    ['选「看影」，举起蝶笺。哪些地方能透光？','Try Shadow. Which parts of the wings let light through?'],
    ['原创纸样与新编情节 · 竹笛 Carlos Carty','Original paper design · Dizi by Carlos Carty']
  ],
  wjiapo:[
    ['十八年后','Eighteen years later'],
    ['薛平贵归来却先试探王宝钏。她伸出的手又收了回来。唱声停顿时，一点袖口的变化也能接上前一句。','Xue Pinggui returns in disguise to test his wife. A sleeve can answer in the pause between sung phrases.'],
    ['同一句等候，试着演出盼望和迟疑。','Play the same wait twice, first as hope and then as doubt.'],
    ['京剧西皮选段 · 王宝钏 孙钰竹 · 薛平贵 田昊','Peking opera · Xipi · Sun Yuzhu and Tian Hao']
  ],
  baishe:[
    ['一伞两人','An umbrella for two'],
    ['断桥相见，许仙和白素贞之间还隔着一场误会。这一版把和解的第一步藏在两人交换伞柄的动作里。','At the Broken Bridge, Xu Xian and Bai Suzhen are divided by a misunderstanding. In our telling, the first step back to one another is passing an umbrella.'],
    ['伸手以前先低头，把伞向身旁移一点。','Bow before reaching out. Leave a little room under the umbrella.'],
    ['共伞为游戏改编 · 京剧《断桥》京胡选段','Game adaptation · Jinghu from Broken Bridge']
  ],
  xixiang:[
    ['隔墙有知音','Across the wall'],
    ['张生抚弦，莺莺应声。把最后一音留出来，另一人的回答就成了同一首曲子的一部分。','Zhang Sheng plays and Yingying answers. Leave the last note open and her reply becomes part of the same tune.'],
    ['试奏时听一遍宫、商、角、徵、羽，再换个顺序回答。','Try the five notes, then play a reply in a different order.'],
    ['《月过西厢》为游戏原创曲 · 古筝采样','Moon over the West Chamber · Original guzheng arrangement']
  ],
  nezha:[
    ['锣响，亮相','The gong and the pose'],
    ['哪吒要用去而复返的乾坤圈解开水索。两声鼓催动作，一声锣让你看清他出手的一刻。','Nezha sends his ring out and brings it back to cut the bonds. Two beats prepare the move and the gong marks the strike.'],
    ['试试出手后立即收回，再试着把身段定住。','Compare pulling back immediately with holding the pose.'],
    ['锣鼓点为游戏编排 · 单皮鼓与锣钹录音','Game rhythm · Recorded drum, gong and cymbals']
  ],
  wukong:[
    ['三借芭蕉扇','Three attempts to borrow the fan'],
    ['火焰山拦路，悟空三次求扇。先察风向，再辨真假，末了要把火送离山路。','Flaming Mountain blocks the way. Wukong reads the wind, finds the true fan and sweeps the fire away from the path.'],
    ['先轻探再猛挥，只看剪影，分得出两次力道吗？','Test a breeze, then sweep hard. Can you see the difference in shadow?'],
    ['扇法为游戏新编 · 京剧锣鼓录音','Game choreography · Recorded Peking opera percussion']
  ],
  jiehuodu:[
    ['把火传过去','Carry the light'],
    ['渡船上的小灯要过六道水门。顺风时借力，逆风时停一桨。带过河的光，会在桥下重新亮起来。','A little lamp travels six gates. Row with the breeze or shelter the flame. The lights you kept will glow under the bridge.'],
    ['让手上的灯先到，脚步再跟上。','Lead with the lamp and let your steps follow.'],
    ['原创故事 · 取意黄梅戏《对花》的器乐改编','Original story · Instrumental adaptation of Dui Hua']
  ]
};
export function createStudio(resume){
  const root=$('studio'),view=$('workbench'),ink=view.getContext('2d'),note=$('studioNote');
  const film=$('filmRod'),take=$('takeFilm');
  const layer=document.createElement('canvas'),g=layer.getContext('2d');
  const folio=$('folio'),folioOpen=$('folioOpen');
  function reveal(on){
    folio.hidden=!on;folioOpen.setAttribute('aria-expanded',String(on));
    folioOpen.textContent=on?lang('收起','Close'):lang('戏笺','Notes');
    if(on)Array.from(folio.children).forEach((el,i)=>el.textContent=lang(...folios[key][i]));
  }
  folioOpen.onclick=()=>reveal(folio.hidden);
  const held=new Set();
  let frame,key,title,mask,side,turn,mouse,mode,body,wrist,now,last,shot,free,elapsed,shadow;
  let record,videoUrl,serial=0,zoom,base,lastTap;
  const prefersReduced=matchMedia('(prefers-reduced-motion: reduce)');
  function size(){
    const box=view.getBoundingClientRect();
    const d=Math.min(2,1440/Math.max(box.width,box.height),devicePixelRatio||1);
    view.width=layer.width=2*Math.round(box.width*d/2);
    view.height=layer.height=2*Math.round(box.height*d/2);
    zoom=Math.min(view.height/900,view.width/685);
    base=pt(view.width/2,view.height/2);
  }
  function labels(){
    const a=gestures[key];
    $('studioHeading').textContent=L(title)+' · '+lang(a[0],a[1]);
    $('studioClose').setAttribute('aria-label',lang('离开幕后','Close studio'));
    $('mirrorRod').textContent=lang('转身','Turn');
    $('swapLight').textContent=shadow?lang('彩偶','Colour'):lang('看影','Shadow');
    $('photoRod').textContent=lang('留影','Photo');
    if(!record)film.textContent=lang('录 8 秒','Film 8s');
    note.textContent=lang('拖腕操手，拖身移步 · 游戏演绎','Drag hand or body · Game interpretation');
    take.textContent=lang('保存无声短片','Save silent clip');
  }
  function open(scene,name,lastMask){
    if(root.open||!scene)return;
    key=scene.id;title=name;mask=lastMask??73;
    side=turn=1;shadow=false;mouse=null;elapsed=now=0;free=false;shot=false;
    body={x:743,y:718,tx:743,lean:0,aim:0,stride:0};wrist={x:132,y:-248,tx:132,ty:-248};
    held.clear();take.hidden=true;
    film.hidden=!(view.captureStream&&typeof MediaRecorder==='function');
    film.disabled=false;film.dataset.retry='';labels();reveal(false);root.showModal();size();view.focus();
    last=performance.now();lastTap=last;paint(last);
  }
  function stop(){
    if(record?.state==='recording')record.stop();
    // Wait for the final dataavailable event before retiring capture tracks.
    record=null;
  }
  function clearVideo(){
    if(videoUrl)URL.revokeObjectURL(videoUrl);
    take.removeAttribute('href');take.hidden=true;videoUrl=null;
  }
  root.addEventListener('close',()=>{
    cancelAnimationFrame(frame);serial++;stop();held.clear();clearVideo();resume();
  });
  root.addEventListener('cancel',e=>{if(!folio.hidden){e.preventDefault();reveal(false)}});
  function close(){if(root.open)root.close()}
  $('studioClose').onclick=close;
  $('mirrorRod').onclick=()=>{side*=-1;free=true};
  $('swapLight').onclick=()=>{shadow=!shadow;labels();free=true};
  $('photoRod').onclick=()=>{shot=true};
  window.addEventListener('resize',()=>{if(root.open&&!record)size()});
  window.addEventListener('blur',()=>{mouse=null;held.clear()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&root.open)stop()});
  film.onclick=()=>{
    if(record||!root.open)return;
    reveal(false);
    film.dataset.retry='';clearVideo();const tag=++serial,chunks=[];
    let stream;
    try{
      stream=view.captureStream(25);
      const config=['video/webm;codecs=vp8','video/webm','video/mp4'].find(x=>MediaRecorder.isTypeSupported(x));
      const r=new MediaRecorder(stream,config?{mimeType:config}:{});
      record=r;
      r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      r.onstop=()=>{
        stream.getTracks().forEach(t=>t.stop());
        if(!root.open||tag!==serial)return;
        film.disabled=false;film.textContent=lang('重录','Retake');record=null;
        if(!chunks.length){film.dataset.retry='true';note.textContent=lang('录制未完成，可重新试试','No frames saved. Try again.');return}
        const blob=new Blob(chunks,{type:r.mimeType});
        videoUrl=URL.createObjectURL(blob);
        take.download='灯影录-'+title+(r.mimeType.includes('mp4')?'.mp4':'.webm');
        take.href=videoUrl;take.hidden=false;
        size();
      };
      r.start(500);film.disabled=true;free=true;elapsed=performance.now();
      note.textContent=lang('无声录制中 · 拖腕或移步','Silent film · Move the wrist or walk');
    }catch{
      stream?.getTracks().forEach(t=>t.stop());record=null;film.hidden=true;
      note.textContent=lang('设备不支持录制，可留影','Recording unavailable. Try a photo.');
    }
  };
  function point(e){
    const r=view.getBoundingClientRect();
    return pt(800+((e.clientX-r.left)*view.width/r.width-base.x)/zoom,450+((e.clientY-r.top)*view.height/r.height-base.y)/zoom);
  }
  view.onpointerdown=e=>{
    if(!folio.hidden){reveal(false);return}
    if(mouse!==null)return;
    const p=point(e);view.focus();mouse=e.pointerId;view.setPointerCapture(mouse);
    mode=Math.abs(p.x-body.x)<72&&p.y>265?'move':'hand';
    free=true;view.onpointermove(e);
  };
  view.onpointermove=e=>{
    if(mouse!==e.pointerId)return;
    const p=point(e);
    if(mode==='move'){
      body.tx=p.x;body.aim=clamp((p.y-460)*.07,-10,13);
    }else{wrist.tx=(p.x-body.x)*side;wrist.ty=p.y-body.y;}
  };
  view.onpointercancel=view.onlostpointercapture=view.onpointerup=e=>{if(mouse===e.pointerId)mouse=null};
  root.addEventListener('keydown',e=>{
    if(e.code==='Escape')return;
    if(e.target!==view&&['Space','Enter'].includes(e.code))return;
    if(e.code==='Space'){e.preventDefault();if(!e.repeat)$('mirrorRod').click();return}
    if(!['KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return;
    e.preventDefault();held.add(e.code);free=true;
  });
  root.addEventListener('keyup',e=>held.delete(e.code));
  function paint(stamp){
    if(!root.open)return;
    frame=requestAnimationFrame(paint);
    const dt=clamp((stamp-last)/1000,0,.06);last=stamp;now+=dt;
    const dir=(a,b)=>Number(held.has(a))-Number(held.has(b));
    const spread=Math.min(540,view.width/(2*zoom)-199);
    body.tx=clamp(body.tx+dir('KeyD','KeyA')*dt*360,800-spread,800+spread);
    wrist.tx=clamp(wrist.tx+dir('ArrowRight','ArrowLeft')*side*dt*285,wrist.ty<-373?86:0,207);
    wrist.ty=clamp(wrist.ty+dir('ArrowDown','ArrowUp')*dt*303,key==='baishe'?-357:-490,-122);
    const k=1-Math.exp(-dt*15),step=(body.tx-body.x)*k;
    body.x+=step;body.stride+=Math.abs(step)*.016;body.lean+=(body.aim-body.lean)*k;
    wrist.x+=(wrist.tx-wrist.x)*k;wrist.y+=(wrist.ty-wrist.y)*k;
    turn+=clamp(side-turn,-dt*11,dt*11);
    if(record){
      const left=8-(stamp-elapsed)/1000;
      film.textContent=Math.max(0,Math.ceil(left))+' s';
      if(left<=0)stop();
    }else if(film.dataset.retry!=='true'&&(free||stamp-lastTap>4300)){
      const line=gestures[key][isEn()?3:2];if(note.textContent!==line)note.textContent=line;
    }
    const w=view.width,h=view.height;
    ink.setTransform(1,0,0,1,0,0);
    const paper=ink.createRadialGradient(w/2,h*.44,0,w/2,h*.46,Math.max(w,h)*.78);
    paper.addColorStop(0,'#ffedbd');paper.addColorStop(.45,'#d4a867');paper.addColorStop(1,'#321f13');
    ink.fillStyle=paper;ink.fillRect(0,0,w,h);
    ink.save();
    // Keep the deck or painted path under the soles when rotating a tall phone.
    const floor={nezha:728,xixiang:727,baishe:763,wukong:668,liangzhu:715,wjiapo:713,jiehuodu:684}[key];
    const ground=h/2+(body.y-450)*zoom;
    const z=Math.max(w/1600,ground/floor,(h-ground)/(900-floor));
    ink.setTransform(z,0,0,z,w/2-800*z,ground-floor*z);
    ink.globalAlpha=shadow?.18:.86;
    background(ink,key,1,.5+(body.x-800)/1820,now);ink.restore();
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);
    g.setTransform(zoom,0,0,zoom,w/2-800*zoom,h/2-450*zoom);
    const face=turn<0?-1:1,flip=face<0,hand=pt(body.x+face*wrist.x,body.y+wrist.y);
    if(key==='jiehuodu')sprite(g,'jiehuodu-boat',body.x+55,body.y+65,181);
    else oval(g,body.x,body.y+3,96,9,'#38190632');
    g.save();g.translate(body.x,0);g.scale(.15+.85*Math.abs(turn),1);g.translate(-body.x,0);
    const who=key==='liangzhu'?'partner':'hero';
    const actor=puppet(g,key,who,body.x,body.y,526,{
      facing:face,mirror:who==='partner'?!flip:flip,lean:body.lean*face,
      time:now,stride:body.stride,speed:clamp(step/Math.max(.001,dt),-244,244),
      front:hand,rodEnd:450+h/(2*zoom)+20,lightX:860,lightY:516
    });
    const q=actor?.front||hand;
    if(key==='liangzhu')butterfly(g,q.x,q.y-21,.218,mask,{beat:prefersReduced.matches?1:.9+.1*Math.cos(now*5)});
    if(key==='baishe')umbrella(g,q.x,q.y,-face,2.12);
    if(key==='jiehuodu')lantern(g,q.x,q.y+50,1.25,now);
    if(key==='nezha')ring(g,q.x+13*face,q.y-16,now);
    if(key==='wukong')fan(g,q.x,q.y,face,1.6);
    if(!free&&!shot)light(g,q.x,q.y,50,now,'#fff0bc');
    g.restore();
    if(shadow){
      g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-in';
      g.fillStyle='#341b15';g.fillRect(0,0,w,h);g.restore();
    }
    ink.drawImage(layer,0,0);
    if(shot){shot=false;saveStill(view,title+'-身段')}
  }
  return {open,active:()=>root.open};
}
