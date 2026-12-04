// Original recordings and attributions are in assets/audio/录音与授权.md.
const durations = {
  map: 44.16, jiehuodu: 29.24, bridge: 34.72, nezha: 35.84, wukong: 29.44,
  liangzhu: 32.1, xixiang: 36.8, wjiapo: 48, baishe: 30.25,
};
const layered = new Set(['nezha','wukong','liangzhu','xixiang','wjiapo','baishe']);
const sung = new Set(['wjiapo','baishe']);
const hits = new Set(['wood','light','water','coin','gong','finish','qin0','qin1','qin2','qin3']);
const track = key => key === 'jiehuodu' ? 'river' : key;
const fileURL = name => new URL('./assets/audio/' + name + '.mp3', import.meta.url);

function ramp(param, target, now, time) {
  if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(now);
  else {
    const value = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(value, now);
  }
  param.linearRampToValueAtTime(target, now + time);
}

export class StageSound {
  constructor() {
    this.key='map';
    this.index=0;
    this.ctx=null;
    this.enabled=false;
    this.paused=false;
    this.muted=false;
    this.away=false;
    this.active=null;
    this.cache=new Map();
    this.fx=new Set();
    this.voices=new Set();
    this.revision=0;
    this.request=null;
    this.hitEpoch=0;
    this.warming=false;
    this.gesture=()=>{if(!this.enabled || this.ctx?.state!=='running')void this.unlock();};
    this.visibility=()=>this.syncPower();
    this.leave=()=>{this.away=true;this.syncPower();};
    this.return=()=>{this.away=false;this.syncPower();};
    for(const e of ['pointerdown','pointerup','keydown','touchend'])window.addEventListener(e,this.gesture,{capture:true,passive:true});
    document.addEventListener('visibilitychange',this.visibility);
    window.addEventListener('pagehide',this.leave);
    window.addEventListener('pageshow',this.return);
  }
  unlock() {
    if(this.disposed || document.hidden || this.away)return Promise.resolve(false);
    if(!this.ctx){
      const Audio=window.AudioContext || window.webkitAudioContext;
      if(!Audio)return Promise.resolve(false);
      try{this.ctx=new Audio({latencyHint:'interactive'});}catch{return Promise.resolve(false);}
      this.master=this.ctx.createGain();
      this.master.gain.value=this.muted || this.paused ? 0 : .82;
      const limiter=this.ctx.createDynamicsCompressor();
      limiter.threshold.value=-3;limiter.knee.value=3;limiter.ratio.value=10;
      limiter.attack.value=.003;limiter.release.value=.09;
      this.master.connect(limiter).connect(this.ctx.destination);
    }
    if(this.enabled && this.paused)return Promise.resolve(true);
    const ctx=this.ctx;
    // Call resume in the original input stack. iOS may resume only on touchend.
    const resumed=ctx.state==='running' ? Promise.resolve() : ctx.resume();
    return resumed.then(()=>{
      if(ctx!==this.ctx || this.disposed)return false;
      this.enabled=true;
      if(this.paused||this.away||document.hidden){this.syncPower();return true;}
      this.startScene();
      if(!this.warming){
        this.warming=true;
        for(const id of hits)this.buffer(id).catch(()=>{});
      }
      return true;
    },()=>false);
  }
  buffer(name) {
    let promise=this.cache.get(name);
    if(!promise){
      const context=this.ctx;
      promise=fetch(fileURL(name)).then(response=>{
        if(!response.ok)throw new Error('Audio '+name+' HTTP '+response.status);
        return response.arrayBuffer();
      }).then(data=>context.decodeAudioData(data));
      this.cache.set(name,promise);
      promise.catch(()=>{if(this.cache.get(name)===promise)this.cache.delete(name);});
    }
    return promise;
  }
  scene(key) {
    if(!Object.prototype.hasOwnProperty.call(durations,key) || this.disposed)return;
    if(this.key===key){if(this.enabled)this.startScene();return;}
    this.key=key;this.index=0;this.revision++;this.hitEpoch++;
    this.request=null;
    for(const voice of this.voices)this.retire(voice,.12);
    if(this.active?.key===key){
      this.active.entranceId++;
      this.active.sung=false;
      ramp(this.active.bed.gain,.84,this.ctx.currentTime,.15);
      this.balance(this.active);
    }
    for(const name of this.cache.keys()){
      if(!hits.has(name) && ![track(key),key+'-accent',key+'-voice'].includes(name))this.cache.delete(name);
    }
    if(this.enabled)this.startScene();
  }
  startScene() {
    const ctx=this.ctx,key=this.key,revision=this.revision;
    if(!ctx || this.disposed || this.active?.key===key || this.request===key)return;
    this.request=key;
    this.buffer(track(key)).then(buffer=>{
      if(this.disposed || this.revision!==revision)return;
      const t=ctx.currentTime;
      const group={key,group:ctx.createGain(),bed:ctx.createGain(),start:t+.025,duration:durations[key],parts:[],sung:false,entranceId:0};
      group.group.gain.value=0;group.bed.gain.value=.84;group.bed.connect(group.group).connect(this.master);
      const main=this.loop(buffer,group.bed,group,group.start);group.parts.push(main);
      this.active?.fade();this.active=group;
      group.fade=()=>{
        ramp(group.group.gain,0,ctx.currentTime,.36);
        group.parts.forEach(source=>{try{source.stop(ctx.currentTime+.38);}catch{}});
        main.addEventListener('ended',()=>{group.group.disconnect();group.bed.disconnect();group.accent?.disconnect();},{once:true});
      };
      ramp(group.group.gain,1,t,.38);
      if(layered.has(key))this.buffer(key+'-accent').then(stem=>{
        if(this.active!==group || this.disposed)return;
        group.accent=ctx.createGain();group.accent.gain.value=0;group.accent.connect(group.bed);
        group.parts.push(this.loop(stem,group.accent,group,Math.max(group.start,ctx.currentTime+.025)));
        this.balance(group);
      }).catch(()=>{});
      this.balance(group);this.entrance(group);
    }).catch(()=>{}).finally(()=>{if(this.revision===revision)this.request=null;});
  }
  loop(buffer,node,group,when) {
    const source=this.ctx.createBufferSource();source.buffer=buffer;source.loop=true;
    source.loopEnd=Math.min(group.duration,buffer.duration);source.connect(node);
    source.onended=()=>source.disconnect();
    source.start(when,Math.max(0,when-group.start)%source.loopEnd);
    return source;
  }
  act(index) {
    const n=Math.max(0,Math.min(2,Math.floor(Number(index)||0)));
    if(this.index===n)return;
    this.index=n;
    const group=this.active;
    if(group?.key===this.key){
      if(n<2 && group.sung){
        group.entranceId++;
        group.sung=false;
        for(const voice of this.voices)this.retire(voice,.1);
      }
      this.balance(group);this.entrance(group);
    }
  }
  balance(group) {
    if(group?.accent)ramp(group.accent.gain,[0,.38,.78][this.index],this.ctx.currentTime,.48);
  }
  entrance(group) {
    if(this.index!==2 || !sung.has(group.key) || group.sung)return;
    group.sung=true;const id=++group.entranceId;
    this.buffer(group.key+'-voice').then(buffer=>{
      if(this.disposed || this.active!==group || this.index!==2 || this.key!==group.key || group.entranceId!==id)return;
      const t=this.ctx.currentTime;
      const v=this.oneShot(buffer,.98,this.voices);
      ramp(group.bed.gain,.29,t,.12);
      v.source.addEventListener('ended',()=>{
        if(this.active===group && !this.disposed && ![...this.voices].some(item=>item!==v&&!item.stopping))
          ramp(group.bed.gain,.84,this.ctx.currentTime,.33);
      },{once:true});
    }).catch(()=>{if(this.active===group)group.sung=false;});
  }
  oneShot(buffer,value,pool) {
    const source=this.ctx.createBufferSource(),gain=this.ctx.createGain();
    source.buffer=buffer;gain.gain.value=value;source.connect(gain).connect(this.master);
    const item={source,gain};pool.add(item);
    source.onended=()=>{pool.delete(item);source.disconnect();gain.disconnect();};
    source.start();return item;
  }
  retire(item,seconds) {
    if(item.stopping)return;
    item.stopping=true;
    ramp(item.gain.gain,0,this.ctx.currentTime,seconds);
    try{item.source.stop(this.ctx.currentTime+seconds+.01);}catch{}
  }
  cue(name) {
    if(!hits.has(name)||!this.ctx||this.paused||this.muted||this.away||document.hidden)return;
    const epoch=this.hitEpoch,requested=performance.now();
    this.buffer(name).then(buffer=>{
      if(this.hitEpoch!==epoch||!this.enabled||this.disposed||this.paused||this.muted||this.away||document.hidden||performance.now()-requested>450)return;
      const playing=[...this.fx].filter(s=>!s.stopping);
      if(playing.length>=7)this.retire(playing[0],.024);
      this.oneShot(buffer,name.startsWith('qin') ? 1 : .82,this.fx);
      const group=this.active;
      if(name.startsWith('qin') && group && !this.voices.size){
        const t=this.ctx.currentTime;
        ramp(group.bed.gain,.27,t,.035);
        group.bed.gain.setValueAtTime(.27,t+.53);
        group.bed.gain.linearRampToValueAtTime(.84,t+.98);
      }
    }).catch(()=>{});
  }
  pause(value) {this.paused=Boolean(value);this.hitEpoch++;this.syncPower();}
  mute(value) {this.muted=Boolean(value);this.hitEpoch++;this.syncPower();}
  syncPower() {
    if(!this.ctx||this.disposed)return;
    clearTimeout(this.sleepTimer);
    const ctx=this.ctx,sleep=this.paused||document.hidden||this.away;
    ramp(this.master.gain,sleep||this.muted ? 0 : .82,ctx.currentTime,.035);
    if(sleep){
      if(document.hidden||this.away)ctx.suspend().catch(()=>{});
      else this.sleepTimer=setTimeout(()=>{if(!this.disposed&&this.paused)ctx.suspend().catch(()=>{});},55);
    }else if(this.enabled){
      if(ctx.state!=='running')ctx.resume().then(()=>this.startScene(),()=>{});
      else this.startScene();
    }
  }
  dispose() {
    this.disposed=true;this.revision++;this.hitEpoch++;clearTimeout(this.sleepTimer);
    for(const e of ['pointerdown','pointerup','keydown','touchend'])window.removeEventListener(e,this.gesture,true);
    document.removeEventListener('visibilitychange',this.visibility);
    window.removeEventListener('pagehide',this.leave);window.removeEventListener('pageshow',this.return);
    this.cache.clear();this.ctx?.close().catch(()=>{});
  }
}
