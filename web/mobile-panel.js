import {translate,dialogueTranslation} from './english.js';
import {isEn} from './lang.js';

export function createMobilePanel(root, activate) {
  const copy = root.querySelector('.mobile-copy');
  const title = root.querySelector('.mobile-title');
  const quote = root.querySelector('.mobile-quote');
  const source = root.querySelector('.mobile-source');
  const text = root.querySelector('.mobile-text');
  const hint = root.querySelector('.mobile-hint');
  const score = root.querySelector('.mobile-score');
  const controls = root.querySelector('.mobile-buttons');
  const buttons = new Map();
  const notes = new Map();
  let order = '';

  score.append(...Array.from({length: 5}, () => document.createElement('div')));

  const shown = value => isEn() ? (translate(value) || dialogueTranslation(value) || value) : value;
  function setText(element, value = '') {
    const next = shown(value);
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
      activate(id);
    });
    button.addEventListener('click', event => {
      if (!button.dataset.lane || event.detail === 0) activate(id);
    });
    buttons.set(id, button);
    return button;
  }

  function update(panel) {
    root.toggleAttribute('hidden', !panel);
    if (!panel) return;

    if (root.dataset.kind !== panel.kind) {
      root.dataset.kind = panel.kind;
      text.setAttribute('aria-live', panel.kind === 'dialogue' ? 'polite' : 'off');
    }
    const heading = [panel.title, panel.speaker].filter(Boolean).join(' · ');
    if (text.textContent !== (panel.text ?? '') || title.textContent !== heading) copy.scrollTop = 0;
    setText(title, heading);
    setText(quote, panel.quote);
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
    for (const {id, label, lane, active, disabled} of panel.buttons) {
      const button = buttons.get(id);
      const nextLabel = shown(label);
      if (button.textContent !== nextLabel) button.textContent = nextLabel;
      if (lane && button.dataset.lane !== String(lane)) button.dataset.lane = lane;
      if (!lane && button.dataset.lane) delete button.dataset.lane;
      button.classList.toggle('active', Boolean(active));
      button.toggleAttribute('disabled', Boolean(disabled));
    }
    controls.toggleAttribute('hidden', panel.buttons.length === 0);
  }

  return {update};
}
