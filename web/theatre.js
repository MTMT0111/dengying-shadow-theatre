import {ButterflyPlay} from './butterfly-play.js';
import {WujiaVoice} from './wujia-voice.js';
import {RedThread} from './red-thread.js';
import {Battle} from './theatre-battles.js';
import {Story} from './theatre-stories.js';
import {Chamber} from './theatre-table.js';
import {Ferry} from './theatre-ferry.js';

/** Create one episode on a 1600 × 900 stage. Pointer coordinates are canvas-design pixels.
 *  The host owns the frame clock, pausing, asset loading, sound and the curtain call. */
export function createTheatre(key, api){
  if(key==='river'||key==='ferry')key='jiehuodu';
  const Cast={
    jiehuodu:Ferry,nezha:Battle,wukong:Battle,liangzhu:api.preview||api.classic?Story:ButterflyPlay,baishe:Story,
    xixiang:Chamber,wjiapo:api.preview?Story:api.classic?RedThread:WujiaVoice
  };
  const Episode=Cast[key];if(!Episode)throw new RangeError('未知戏目 '+key);
  const stage=new Episode(key,api);stage.start();return stage;
}
