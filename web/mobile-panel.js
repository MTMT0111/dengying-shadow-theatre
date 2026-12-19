import {translate,dialogueTranslation} from './english.js';
import {isEn} from './lang.js';

export function createMobilePanel(root, activate) {
  const copy = root.querySelector('.mobile-copy');
  const title = root.querySelector('.mobile-title');
  const quote = root.querySelector('.mobile-quote');
  const gloss = document.createElement('p');
  gloss.className = 'mobile-gloss';
  gloss.lang = 'en';
  quote.after(gloss);
  const source = root.querySelector('.mobile-source');
  const text = root.querySelector('.mobile-text');
  const hint = root.querySelector('.mobile-hint');
  const score = root.querySelector('.mobile-score');
  const controls = root.querySelector('.mobile-buttons');
  const buttons = new Map();
  const notes = new Map();
  const strings = new Map();
  let order = '';
  root.setAttribute('data-no-i18n', '');
  hint.setAttribute('aria-live', 'polite');

  score.append(...Array.from({length: 5}, () => document.createElement('div')));

  const shown = value => isEn() ? (translate(value) || dialogueTranslation(value) || value) : value;
  function setText(element, value = '', literal = false) {
    const next = literal ? value : shown(value);
    if (element.textContent !== next) element.textContent = next;
    element.toggleAttribute('hidden', !value);
  }

  function setNotes(next = []) {
    for (const {id, lane, progress} of next) {
      if (!notes.has(id)) {
        const element = document.createElement('i');
        notes.set(id, element);
        score.children[lane - 1].append(element);
      }
      notes.get(id).style.top = (progress * 100).toFixed(2) + '%';
    }
    const visible = new Set(next.map(({id}) => id));
    for (const [id, element] of notes) {
      if (visible.has(id)) continue;
      element.remove();
      notes.delete(id);
    }
  }

  function createButton(id) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.action = id;
    button.addEventListener('pointerdown', event => {
      if (!button.dataset.lane || button.disabled || event.button !== 0) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      strings.set(event.pointerId, Number(button.dataset.lane));
      activate(id);
    });
    button.addEventListener('pointermove', sweep);
    button.addEventListener('pointerup', sweep);
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
      button.addEventListener(name, event => strings.delete(event.pointerId));
    // Touch browsers can suppress the next click after a long glissando.
    // Commit the adjacent mode button on release inside the same button.
    const touchAction=event=>event.pointerType==='touch'&&root.dataset.kind==='rhythm'&&!button.dataset.lane;
    button.addEventListener('pointerup', event => {
      if (touchAction(event)&&!button.disabled&&document.elementFromPoint(event.clientX,event.clientY)===button) activate(id);
    });
    button.addEventListener('click', event => {
      if (event.detail!==0&&touchAction(event)) return;
      if (!button.dataset.lane || event.detail === 0) activate(id);
    });
    buttons.set(id, button);
    return button;
  }

  function sweep(event) {
    let current = strings.get(event.pointerId);
    if (!current) return;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('button[data-lane]');
    if (!target || target.disabled || !controls.contains(target)) return;
    const lane = Number(target.dataset.lane);
    if (lane === current) return;
    const direction = Math.sign(lane - current);
    while (lane !== current) {
      current += direction;
      activate('lane-' + current);
    }
    strings.set(event.pointerId, lane);
  }

  function update(panel) {
    root.toggleAttribute('hidden', !panel);
    if (panel?.kind !== 'rhythm') strings.clear();
    if (!panel) return;

    if (root.dataset.kind !== panel.kind) {
      root.dataset.kind = panel.kind;
      text.setAttribute('aria-live', panel.kind === 'dialogue' ? 'polite' : 'off');
    }
    const heading = [panel.title, panel.speaker].filter(Boolean).join(' · ');
    if (text.textContent !== shown(panel.text ?? '') || title.textContent !== shown(heading)) copy.scrollTop = 0;
    const poetry = panel.kind === 'verse' || panel.kind === 'paired';
    setText(title, heading);
    setText(quote, panel.quote, poetry);
    quote.lang = poetry || !isEn() ? 'zh-CN' : 'en';
    setText(gloss, poetry && panel.reading ? translate(panel.quote) : '', true);
    setText(source, panel.source);
    setText(text, panel.text);
    setText(hint, panel.hint);
    copy.toggleAttribute('hidden', ![heading, panel.quote, panel.source, panel.text, panel.hint].some(Boolean));
    score.toggleAttribute('hidden', panel.kind !== 'rhythm' || !panel.notes);
    setNotes(panel.notes);

    const nextOrder = JSON.stringify(panel.buttons.map(({id}) => id));
    if (nextOrder !== order) {
      const focused = controls.contains(document.activeElement) ? document.activeElement : null;
      const visible = new Set(panel.buttons.map(({id}) => id));
      for (const [id, button] of buttons) {
        if (visible.has(id)) continue;
        button.remove();
        buttons.delete(id);
      }
      for (const {id} of panel.buttons) {
        const button = buttons.get(id) ?? createButton(id);
        controls.append(button);
      }
      if (focused) (visible.has(focused.dataset.action) ? focused :
        controls.querySelector('button'))?.focus({preventScroll: true});
      order = nextOrder;
    }
    const previousFocus = document.activeElement;
    for (const {id, label, lane, active, disabled} of panel.buttons) {
      const button = buttons.get(id);
      const isSlip = panel.kind === 'verse' && id.startsWith('option:');
      if (isSlip) {
        if (!button.classList.contains('verse-slip')) {
          const original = document.createElement('span');
          original.lang = 'zh-CN';
          const translation = document.createElement('small');
          translation.lang = 'en';
          button.replaceChildren(original, translation);
          button.classList.add('verse-slip');
        }
        setText(button.firstElementChild, label, true);
        setText(button.lastElementChild, panel.reading ? translate(label) : '', true);
      } else {
        const name = shown(label);
        const shortcut = id === 'previous' ? '↶' : id === 'leave' ? '↗'
          : id === 'next' && /^(继续|下一句)$/.test(label) ? '›' : '';
        const nextLabel = shortcut || name;
        if (shortcut) button.setAttribute('aria-label', name);
        else button.removeAttribute('aria-label');
        if (button.classList.contains('verse-slip') || button.textContent !== nextLabel) button.textContent = nextLabel;
        button.classList.remove('verse-slip');
      }
      if (id === 'reading') button.setAttribute('aria-expanded', String(Boolean(panel.reading)));
      if (lane && button.dataset.lane !== String(lane)) button.dataset.lane = lane;
      if (!lane && button.dataset.lane) delete button.dataset.lane;
      button.classList.toggle('active', Boolean(active));
      button.toggleAttribute('disabled', Boolean(disabled));
    }
    if (panel.kind === 'verse' && controls.contains(previousFocus) && previousFocus.disabled) {
      controls.querySelector('.verse-slip:not(:disabled)')?.focus({preventScroll:true});
    }
    controls.toggleAttribute('hidden', panel.buttons.length === 0);
  }

  return {update};
}
