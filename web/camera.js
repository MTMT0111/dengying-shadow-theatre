const WIDTH = 1600;
const HEIGHT = 900;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function createCamera(canvas) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  // Extend the scene colours softly behind the portrait controls.
  const wash = document.createElement('canvas');
  wash.width = 9;
  wash.height = 8;
  const tint = wash.getContext('2d');
  let mode;
  let mapCenter;
  let actorFrame;
  let view = {x: 0, y: 0, scale: 1};

  function resize() {
    const {width, height} = canvas.getBoundingClientRect();
    const density = Math.min(devicePixelRatio || 1, 2, 2400 / Math.max(width, height, 1));
    const nextWidth = Math.max(1, Math.round(width * density));
    const nextHeight = Math.max(1, Math.round(height * density));
    if (canvas.width === nextWidth && canvas.height === nextHeight) return false;
    canvas.width = nextWidth;
    canvas.height = nextHeight;
    actorFrame = null;
    return true;
  }

  function frameMap() {
    const scale = Math.max(canvas.width / WIDTH, canvas.height / HEIGHT);
    const halfWidth = canvas.width / (2 * scale);
    const halfHeight = canvas.height / (2 * scale);
    const x = clamp(mapCenter.x, halfWidth, WIDTH - halfWidth);
    const y = clamp(mapCenter.y, halfHeight, HEIGHT - halfHeight);
    mapCenter = {x, y};
    view = {x: x - halfWidth, y: y - halfHeight, scale};
  }

  function focusMap(at) {
    if (!at || mode !== 'map') return;
    mapCenter = {...at};
    frameMap();
  }

  function panMap(dx, dy) {
    if (mode !== 'map') return;
    focusMap({x: mapCenter.x - dx / view.scale, y: mapCenter.y - dy / view.scale});
  }

  function frameScene(state, dt, held) {
    const battle = state.touchControls === 'battle';
    const key = `${state.key}/${state.act}/${state.phase}`;
    if (!held || !actorFrame) {
      const playerX = state.cameraActor?.x ?? ((state.playerX ?? 800) - (state.camera ?? 0));
      const player = clamp(playerX, 120, 1510);
      const focus = clamp(state.cameraFocus?.x ?? state.focusX ?? player, 120, 1510);
      const companion = clamp(state.cameraCompanion?.x ?? state.mateX ?? player, 120, 1510);
      const targets = [player, focus, companion];
      if(battle) {
        for(const foe of state.foes) if(foe.hp>0)targets.push(foe.screenX);
        for(const seal of state.crests) if(seal.alive && seal.open)targets.push(seal.x);
      }
      const margin = battle?235:165;
      const left = Math.min(...targets) - margin;
      const right = Math.max(...targets) + margin;
      const center = (left + right) / 2;
      const span = clamp(right - left, battle?990:560, WIDTH);
      if (!actorFrame || actorFrame.key !== key || reducedMotion.matches) {
        actorFrame = {center, span, key};
      } else {
        const ease = 1 - Math.exp(-dt * 9);
        actorFrame.center += (center - actorFrame.center) * ease;
        actorFrame.span += (span - actorFrame.span) * ease;
      }
    }
    // The play keeps a single scale, so props, rods and actors stay in register.
    // Reserve space above and below the stage for the caption and finger controls.
    const scale = Math.min(canvas.width / actorFrame.span, canvas.height * .655 / HEIGHT);
    const width = canvas.width / scale;
    const x = clamp(actorFrame.center - width / 2, 0, WIDTH - width);
    const y = (HEIGHT - canvas.height / scale) / 2;
    view = {x, y, scale};
  }

  function frame(nextMode, state, dt, held, fullFrame = false) {
    if (nextMode !== mode) {
      mode = nextMode;
      actorFrame = null;
      if (mode === 'map') mapCenter = {x: state?.position?.x ?? 800, y: 470};
    }
    if (mode === 'map') {
      frameMap();
    } else if (state && ((!state.cameraFull && !fullFrame) || state.touchControls==='battle')) {
      frameScene(state, dt, held);
    } else {
      actorFrame = null;
      const scale = Math.min(canvas.width / WIDTH, canvas.height / HEIGHT);
      view = {scale, x: (WIDTH - canvas.width / scale) / 2,
        y: (HEIGHT - canvas.height / scale) / 2};
    }
  }

  function coord(pixelX, pixelY) {
    const {scale, x, y} = view;
    return [pixelX / scale + x, pixelY / scale + y];
  }

  function draw(ctx, paint) {
    const {scale, x, y} = view;
    const top = -y * scale, framed = top > .5;
    if (framed) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.save();
      ctx.beginPath();ctx.rect(0,top,canvas.width,HEIGHT*scale);ctx.clip();
    }
    ctx.setTransform(scale,0,0,scale,-x*scale,top);
    paint(ctx);
    if (!framed) return;
    ctx.restore();

    const {width, height} = canvas;
    const bottom = height - top;
    // A tiny copy of the painted edges diffuses the colour across the
    // thumb zones. No full-resolution blur or pixel readback on the phone.
    const sample = HEIGHT * scale * .19;
    const rows = wash.height / 2;
    tint.drawImage(canvas, 0, top, width, sample, 0, 0, wash.width, rows);
    tint.drawImage(canvas, 0, bottom - sample, width, sample, 0, rows, wash.width, rows);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    for (const above of [true, false]) {
      ctx.save();
      ctx.translate(0, above ? top : bottom);
      if (above) ctx.scale(1, -1);
      const fade = ctx.createLinearGradient(0, 0, 0, top);
      fade.addColorStop(0, '#0d141558');
      fade.addColorStop(.42, '#0d1415bb');
      fade.addColorStop(1, '#0d1415eb');
      ctx.save();
      if (!above) { ctx.translate(0,top);ctx.scale(1,-1); }
      ctx.drawImage(wash, 0, above ? 0 : rows, wash.width, rows, 0, 0, width, top);
      ctx.restore();
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, width, top);
      ctx.restore();
    }
    ctx.restore();
  }

  return {resize, frame, coord, draw, focusMap, panMap};
}
