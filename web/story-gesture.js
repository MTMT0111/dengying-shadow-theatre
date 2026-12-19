import catalog from './assets/art/catalog.js';
import { pt, clamp, path, line, curve, oval, book, willow, glint } from './theatre-ink.js';
import { prop } from './story-paint.js';

const rad = Math.PI / 180;
export const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const tween = (a, b, t) => pt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);

// Positions are in stage coordinates, including while the camera is travelling.
// The partner only has a forearm. Rotate the original cut-out around its pin.
export function forearm(id, x, y, h, facing, lean, angle) {
  const rig = catalog.rigs[id + '-partner'];
  const [w, height] = catalog.sizes[rig.body];
  const [aw, ah] = catalog.sizes[rig.arm];
  const scale = h / height;
  const dx = (rig.sole[0] - rig.elbow[0]) * w * scale * facing;
  const dy = (rig.elbow[1] - rig.sole[1]) * h;
  const len = scale * Math.hypot((rig.armTip[0] - rig.armRoot[0]) * aw, (rig.armTip[1] - rig.armRoot[1]) * ah);
  const a = lean * rad;
  return pt(x + dx * Math.cos(a) - dy * Math.sin(a) + facing * len * Math.cos(angle),
            y + dx * Math.sin(a) + dy * Math.cos(a) + len * Math.sin(angle));
}

// A long downward pull first bows the figure, then extends the arm. Cap the
// radius at the reach of both original segments, keeping the feet pinned.
export function reachPose(id, x, y, h, facing, aim, lean) {
  const rig = catalog.rigs[id + '-hero'];
  const [w, height] = catalog.sizes[rig.body];
  const dx = (rig.shoulder[0] - rig.sole[0]) * w * h / height * facing;
  const dy = (rig.shoulder[1] - rig.sole[1]) * h;
  const a = lean * rad;
  const shoulder = pt(x + dx * Math.cos(a) - dy * Math.sin(a), y + dx * Math.sin(a) + dy * Math.cos(a));
  const u = Math.max(14, (aim.x - shoulder.x) * facing);
  const v = Math.max(-75, aim.y - shoulder.y);
  const r = Math.hypot(u, v);
  const scale = clamp(r, h * .15, h * .38) / r;
  return pt(shoulder.x + facing * u * scale, shoulder.y + v * scale);
}

// Separate movable pieces from the stage furniture. The handle on a low
// object can be picked up without sending the arm all the way to the floor.
export function desk(c, x, y) {
  path(c, [[x-62,y-72],[x+62,y-72],[x+69,y-64],[x-60,y-59]], '#865438', '#513822', 2);
  for (const side of [-1, 1]) {
    line(c, x + side * 48, y - 60, x + side * 52, y - 1, '#694a36', 6);
    curve(c, [x+side*24,y-61], [x+side*37,y-45], [x+side*45,y-56], [x+side*49,y-34], '#694a36', 4);
  }
}

export function heldItem(c, item, p, angle, t) {
  c.save();
  c.translate(p.x, p.y);
  c.rotate(angle);
  switch (item) {
    case '课卷': case '诗卷': case '遗卷':
      book(c, 0, -3, .87);
      break;
    case '菜篮':
      prop(c, 'basket', 0, 89, t);
      break;
    case '柳枝':
      willow(c, 0, 7, 1, .84);
      break;
    case '蓝布': case '旧袖':
      prop(c, 'sleeve', 0, 17, t);
      break;
    case '白绫': {
      const wave = Math.sin(t * 3) * 8;
      for (const [color,width] of [['#766655',12],['#f9edcf',9],['#bba372',1]])
        curve(c, [-4,-2], [42+wave,29], [-41,41], [7+wave,78], color, width);
      break;
    }
    case '粗碗':
      prop(c, 'hearth', 0, 3, t);
      break;
    case '镇纸': case '旧家书':
      path(c, [[-24,-14],[24,-14],[24,14],[-24,14]], '#f4dcb0', '#644232', 2);
      line(c, -24,-14,1,3,'#876543',1.5);
      line(c, 24,-14,1,3,'#876543',1.5);
      oval(c, 0,1,4,4,'#9e4027');
      break;
  }
  c.restore();
}

export function contact(c, pin, grasped, time) {
  const r = (grasped ? 14 : 20) + 2 * Math.sin(time * 4);
  c.save();
  c.translate(pin.x, pin.y);
  c.rotate(Math.PI / 4);
  for (let i=0; i<4; i++) {
    c.rotate(Math.PI / 2);
    glint(c, 0, -r, grasped ? 4 : 2.8, grasped ? '#fff4ae' : '#f4c67f');
  }
  c.restore();
}
