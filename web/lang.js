import {translate} from './english.js';

const KEY = 'dengying-language';
const han = /[\u3400-\u9fff]/;
const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CANVAS']);

const query = new URLSearchParams(location.search).get('lang');
let lang = query === 'en' || query === 'zh'
  ? query
  : (() => { try { return localStorage.getItem(KEY) === 'en' ? 'en' : 'zh'; } catch { return 'zh'; } })();

export const isEn = () => lang === 'en';
export const currentLang = () => lang;
export const L = zh => isEn() ? (translate(zh) || zh) : zh;

function translated(zh) { return translate(zh) || zh; }

function updateToggle() {
  for (const button of document.querySelectorAll('.lang-toggle')) {
    button.textContent = isEn() ? '中' : 'EN';
    button.setAttribute('aria-label', isEn() ? '切换到中文' : 'Switch to English');
    button.setAttribute('title', isEn() ? '切换到中文' : 'Switch to English');
    button.setAttribute('aria-pressed', String(isEn()));
  }
}

function translateNode(node) {
  if (node.nodeType !== 3) return;
  const parent = node.parentElement;
  if (!parent || parent.closest('[data-no-i18n]') || SKIP.has(parent.tagName)) return;
  if (!isEn()) {
    if (node.__zh !== undefined) {
      node.nodeValue = node.__zh;
      delete node.__zh;
    }
    return;
  }
  const raw = node.nodeValue;
  if (!raw || !han.test(raw)) return;
  const core = raw.trim();
  const english = translate(core);
  if (!english) return;
  if (node.__zh === undefined) node.__zh = raw;
  const lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0];
  node.nodeValue = lead + english + trail;
}

function translateTree(root = document.body) {
  if (!root) return;
  if (root.nodeType === 3) { translateNode(root); return; }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) translateNode(node);
}

function applyDataText() {
  for (const el of document.querySelectorAll('[data-zh]')) {
    const zh = el.dataset.zh;
    if (zh) el.textContent = isEn() ? translated(zh) : zh;
  }
}

/** Set text that changes every frame without fighting the DOM translator. */
export function setText(el, zh) {
  if (!el) return;
  el.dataset.zh = zh;
  const next = isEn() ? translated(zh) : zh;
  if (el.textContent !== next) el.textContent = next;
}

function applyLanguage() {
  document.documentElement.lang = isEn() ? 'en' : 'zh-CN';
  document.body.classList.toggle('lang-en', isEn());
  updateToggle();
  if (isEn()) translateTree(document.body);
  else translateTree(document.body);
  applyDataText();
  const title = document.querySelector('title');
  if (title) title.textContent = isEn() ? translated('灯影录 · 万象戏匣') : '灯影录 · 万象戏匣';
}

export function setLang(next, {persist = true} = {}) {
  lang = next === 'en' ? 'en' : 'zh';
  if (persist) { try { localStorage.setItem(KEY, lang); } catch {} }
  applyLanguage();
  window.dispatchEvent(new CustomEvent('langchange', {detail: lang}));
}

let started = false;
export function initLanguage() {
  if (started) return;
  started = true;
  for (const button of document.querySelectorAll('.lang-toggle')) {
    button.addEventListener('click', () => setLang(isEn() ? 'zh' : 'en'));
  }
  applyLanguage();
  const observer = new MutationObserver(changes => {
    if (!isEn()) return;
    for (const change of changes) {
      const target = change.target.nodeType === 3 ? change.target.parentElement : change.target;
      if (target) translateTree(target);
    }
  });
  observer.observe(document.body, {subtree: true, childList: true, characterData: true});
}
