import {preparePreview,img,puppet} from './art.js';
import {butterfly} from './butterfly-paper.js';
import {ring,fan,oval,umbrella} from './theatre-ink.js';
import {lantern} from './ferry-props.js';
import {isEn} from './lang.js';
import {saveStill} from './after-show.js';

// Compose the last print from the real articulated plates and the player's own stencil.
export async function finalScroll(names,mask){
  const dlg=document.getElementById('finalScroll'),paper=dlg.querySelector('canvas');
  const close=dlg.querySelector('button'),save=dlg.querySelector('button:last-child'),status=dlg.querySelector('p');
  close.onclick=()=>dlg.close();save.onclick=()=>saveStill(paper,'七折同台');
  close.textContent=isEn()?'Return':'返回';save.textContent=isEn()?'Save scroll':'收藏长卷';
  save.disabled=true;paper.style.opacity=0;status.hidden=false;status.textContent=isEn()?'Gathering the cast…':'七折同台';
  dlg.showModal();
  try{await Promise.all(Object.keys(names).map(preparePreview));}
  catch{status.textContent=isEn()?'Could not load the cast. Please reopen.':'画件未齐，请稍后重开';return}
  if(!dlg.open)return;
  const c=paper.getContext('2d');
  c.setTransform(1.6,0,0,1.6,0,0);
  c.drawImage(img('map'),0,0,1600,900);
  const wash=c.createRadialGradient(800,104,36,800,100,172);
  wash.addColorStop(0,'#ffeac9');wash.addColorStop(.45,'#ffeac8d6');wash.addColorStop(1,'#ffeac800');
  c.fillStyle=wash;c.fillRect(590,0,420,300);
  c.drawImage(img('map-title'),672,68,256,86);
  function role(key,x,y,h,dir,reach=.35,second=false){
    oval(c,x,y,h*.23,h*.028,'#3c23175f');
    const body=second?'partner':'hero';
    const at=puppet(c,key,body,x,y,h,{rods:false,lean:dir*2,facing:dir,mirror:dir!==(second?-1:1),reach,lightX:x,lightY:y});
    return at.front;
  }
  const monkey=role('wukong',472,260,164,-1,.83);
  fan(c,monkey.x,monkey.y,-1,.77);
  const child=role('nezha',1141,271,155,1,.96);
  ring(c,child.x+15,child.y-9,2);
  role('wjiapo',185,512,153,1,.56);
  role('wjiapo',350,511,162,-1,.31,true);
  const handle=role('baishe',1300,434,131,1,.38);
  role('baishe',1371,433,128,-1,.7,true);
  umbrella(c,handle.x,handle.y,0,.84);
  const wick=role('jiehuodu',746,474,121,1,.68);
  role('jiehuodu',850,474,84,-1,.7,true);
  lantern(c,wick.x,wick.y+21,.54,0);
  role('xixiang',278,821,167,1,.23);
  role('xixiang',474,808,163,-1,.36,true);
  role('liangzhu',1085,784,168,1,.47);
  role('liangzhu',1278,795,171,-1,.6,true);
  butterfly(c,1212,688,.13,mask,{tilt:-.19});
  save.disabled=false;status.hidden=true;paper.style.opacity=1;
}
