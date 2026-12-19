import {englishCopy} from './english-copy.js';

const han = /[\u3400-\u9fff]/;
const cache = new Map();
export const englishFont = '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';

export function translate(value) {
  const text = String(value ?? '').trim();
  if (!text || !han.test(text)) return '';
  if (cache.has(text)) return cache.get(text);
  const result = lookup(text);
  // Numeric readouts change during play; keep this presentation cache bounded.
  if (cache.size > 1000) cache.clear();
  cache.set(text, result);
  return result;
}

function lookup(text) {
  if (englishCopy.has(text)) return englishCopy.get(text);
  let m;
  if ((m = /^下一折 · (.+)$/.exec(text))) return 'Next · '+translate(m[1]);
  if ((m = /^(.+) · 已通关$/.exec(text))) return translate(m[1])+' · Complete';
  if ((m = /^已点亮\s*(\d+)\/(\d+)$/.exec(text))) return `Seals Lit ${m[1]}/${m[2]}`;
  if ((m = /^转去(.+)？$/.exec(text))) return `Enter ${translate(m[1])}?`;
  if ((m = /^(.+)，当前戏目$/.exec(text))) return `${translate(m[1])}, Current Play`;
  if ((m = /^(.+)，已通关$/.exec(text))) return `${translate(m[1])}, Completed`;
  if ((m = /^([1-5])\s*([宫商角徵羽])$/.exec(text))) return `${m[1]} ${translate(m[2])}`;
  if ((m = /^错弦，试试([1-5])弦$/.exec(text))) return `Wrong String · Try ${m[1]}`;
  if ((m = /^(剩余\s*)?(\d+) 秒$/.exec(text))) return `${m[2]} s${m[1] ? ' Remaining' : ''}`;
  if ((m = /^(合弦|稍早|稍迟) ([+−-]?\d+ ms)$/.exec(text))) return `${translate(m[1])} ${m[2]}`;
  if ((m = /^冷却 (\d+) 秒$/.exec(text))) return `Cooldown ${m[1]} s`;
  if ((m = /^蓄势 (\d+)\/(\d+)$/.exec(text))) return `Energy ${m[1]}/${m[2]}`;
  if ((m = /^(迎击格挡|受到攻击) · 气血 −(\d+)$/.exec(text))) return `${m[1] === '迎击格挡' ? 'Blocked' : 'Hit'} · Vitality −${m[2]}`;
  if ((m = /^(击退山妖|击退海妖)\s+(\d+\/\d+)$/.exec(text))) return `${m[1] === '击退山妖' ? 'Mountain Spirits' : 'Sea Spirits'} ${m[2]}`;
  if ((m = /^(.+)，或连击破护$/.exec(text))) return `${translate(m[1])}, or break the guard with repeated hits`;
  if ((m = /^(气血|赤焰牛王|震海鼓龟|跃起破火印|近身破火印|跃起套潮眼|近身套潮眼)\s+([\d /]+)$/.exec(text))) return `${translate(m[1])} ${m[2]}`;
  if ((m = /^回到(.+)，继续交谈$/.exec(text))) return 'Return to your companion to resume the conversation.';
  if ((m = /^(J|点按) · (.+)$/.exec(text))) return `${m[1] === 'J' ? 'J' : 'Tap'} · ${translate(m[2])}`;
  if ((m = /^K (.+)$/.exec(text))) return `K ${translate(m[1])}`;
  if ((m = /^‹\s+(.+)$/.exec(text))) return `‹ ${translate(m[1])}`;
  if ((m = /^(.+)\s+›$/.exec(text))) return `${translate(m[1])} ›`;
  if (text.includes('\n')) {
    const rows = text.split('\n').map(t => translate(t) || t);
    return rows.some(t => han.test(t)) ? '' : rows.join('\n');
  }
  if (text.includes(' · ')) {
    const parts = text.split(' · ').map(t => translate(t) || t);
    if (!parts.some(t => han.test(t))) return parts.join(' · ');
  }
  // Score readouts retain their numbers, order and timing.
  if (/^(准确率|正拍|连奏|合拍) /.test(text)) {
    const translated = text.replace(/最长连奏|准确率|连奏|合拍|正拍|近拍|漏音|空弦/g, t => englishCopy.get(t) || t);
    if (!han.test(translated)) return translated;
  }
  const clean = text.replace(/[，。！？；]+$/u, '');
  if (englishCopy.has(clean)) return englishCopy.get(clean);
  // A paired poem is assembled from the same two source lines as the Chinese.
  const clauses = clean.split(/[，。]/u);
  if (clauses.length > 1 && clauses.every(t => englishCopy.has(t)))
    return clauses.map(t => englishCopy.get(t)).join('; ');
  return '';
}

export function dialogueTranslation(text) {
  const exact = translate(text);
  if (exact) return exact;
  // Saved Chinese transcripts can contain an individual typeset page.
  // Recover the speech only if that fragment identifies one translation.
  const fragment = String(text ?? '').trim();
  if (fragment.length < 3) return '';
  const entries = [...englishCopy].filter(([source]) => source.includes(fragment));
  return entries.length === 1 ? entries[0][1] : '';
}

export function wrapEnglish(c, text, maxWidth) {
  const out = [];
  for (const paragraph of String(text ?? '').split('\n')) {
    let row = '';
    for (const word of paragraph.split(/\s+/)) {
      if (row && c.measureText(row + ' ' + word).width > maxWidth) { out.push(row); row = ''; }
      row += (row ? ' ' : '') + word;
    }
    if (row) out.push(row);
  }
  return out;
}

export function englishLine(c, source, x, y, options = {}) {
  const text = options.literal ? source : translate(source);
  if (!text) return 0;
  const {size = 17, width = 520, align = c.textAlign, color = c.fillStyle, outline = false} = options;
  c.save();
  c.font = `${size}px ${englishFont}`;
  c.textAlign = align; c.textBaseline = 'top'; c.fillStyle = color;
  const rows = wrapEnglish(c, text, width);
  for (let i = 0; i < rows.length; i++) {
    if (outline) { c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = '#33271de8'; c.strokeText(rows[i], x, y + i * size * 1.18); }
    c.fillText(rows[i], x, y + i * size * 1.18);
  }
  c.restore();
  return rows.length * size * 1.18;
}
