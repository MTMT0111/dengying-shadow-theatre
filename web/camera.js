const WIDTH = 1600;
const HEIGHT = 900;
const SIDE_SCENERY = {size: WIDTH, start: 120, end: 1510, bias: .5};
const VERTICAL_SCENERY = {size: HEIGHT, start: 280, end: 800, bias: .64};
const MIN_ACTION_HEIGHT = 600;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function unproject(position, axis, extra) {
  if (!extra) return position;
  const {size, start, end, bias} = axis;
  const shift = extra * bias;
  if (position < start + shift) return position * start / (start + shift);
  if (position < end + shift) return position - shift;
  return end + (position - end - shift) * (size - end) / (size + extra - end - shift);
}

function bands(axis, offset, display, scale, extra) {
  const {size, start, end, bias} = axis;
  if (!extra) return [[offset, Math.min(size - offset, display / scale), 0, display]];
  const shift = extra * bias;
  const first = Math.round((start + shift) * scale);
  const last = Math.round((end + shift) * scale);
  return [[0, start, 0, first], [start, end - start, first, last - first],
    [end, size - end, last, display - last]];
}

export function createCamera(canvas) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let picture;
  let pictureContext;
  let mode;
  let mapCenter;
  let actorFrame;
  let view = {x: 0, y: 0, scale: 1, extraX: 0, extraY: 0};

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
    view = {x: x - halfWidth, y: y - halfHeight, scale, extraX: 0, extraY: 0};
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
    const key = `${state.key}/${state.act}/${state.phase}`;
    if (!held || !actorFrame) {
      const playerX = state.cameraActor?.x ?? ((state.playerX ?? 800) - (state.camera ?? 0));
      const player = clamp(playerX, 120, 1510);
      const focus = clamp(state.cameraFocus?.x ?? state.focusX ?? player, 120, 1510);
      const companion = clamp(state.cameraCompanion?.x ?? player, 120, 1510);
      const left = Math.min(player, focus, companion) - 165;
      const right = Math.max(player, focus, companion) + 165;
      const center = (left + right) / 2;
      const playerY = state.cameraActor?.y ?? 525;
      const focusY = state.cameraFocus?.y ?? playerY;
      const companionY = state.cameraCompanion?.y ?? playerY;
      const centerY = (Math.min(playerY, focusY, companionY) + Math.max(playerY, focusY, companionY)) / 2;
      const span = clamp(right - left, 545, 1450);
      if (!actorFrame || actorFrame.key !== key || reducedMotion.matches) {
        actorFrame = {center, centerY, span, key};
      } else {
        const ease = 1 - Math.exp(-dt * 9);
        actorFrame.center += (center - actorFrame.center) * ease;
        actorFrame.centerY += (centerY - actorFrame.centerY) * ease;
        actorFrame.span += (span - actorFrame.span) * ease;
      }
    }
    const cover = Math.max(canvas.width / WIDTH, canvas.height / HEIGHT);
    const scale = Math.min(cover, canvas.width / actorFrame.span, canvas.height / MIN_ACTION_HEIGHT);
    const width = canvas.width / scale;
    const height = canvas.height / scale;
    const x = clamp(actorFrame.center - width / 2, 0, Math.max(0, WIDTH - width));
    const y = clamp(actorFrame.centerY - height / 2, 0, Math.max(0, HEIGHT - height));
    view = {x, y, scale, extraX: Math.max(0, width - WIDTH), extraY: Math.max(0, height - HEIGHT)};
  }

  function frame(nextMode, state, dt, held, fullFrame = false) {
    if (nextMode !== mode) {
      mode = nextMode;
      actorFrame = null;
      if (mode === 'map') mapCenter = {x: state?.position?.x ?? 800, y: 470};
    }
    if (mode === 'map') {
      frameMap();
    } else if (state && !state.cameraFull && !fullFrame) {
      frameScene(state, dt, held);
    } else {
      actorFrame = null;
      const scale = Math.min(canvas.width / WIDTH, canvas.height / HEIGHT);
      view = {scale, x: (WIDTH - canvas.width / scale) / 2,
        y: (HEIGHT - canvas.height / scale) / 2, extraX: 0, extraY: 0};
    }
  }

  function coord(pixelX, pixelY) {
    const {scale, x, y, extraX, extraY} = view;
    return [unproject(pixelX / scale + x, SIDE_SCENERY, extraX),
      unproject(pixelY / scale + y, VERTICAL_SCENERY, extraY)];
  }

  function draw(ctx, paint) {
    const {scale, x, y, extraX, extraY} = view;
    if (extraX < 0.001 && extraY < 0.001) {
      const letterboxed = x < -0.001 || y < -0.001;
      if (letterboxed) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#30241c';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.save();
      }
      ctx.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);
      if (letterboxed) {
        ctx.beginPath();
        ctx.rect(0, 0, WIDTH, HEIGHT);
        ctx.clip();
      }
      paint(ctx);
      if (letterboxed) ctx.restore();
      return;
    }
    // Extend the outer scenery while keeping the interactive area in proportion.
    if (!picture) {
      picture = document.createElement('canvas');
      picture.width = WIDTH;
      picture.height = HEIGHT;
      pictureContext = picture.getContext('2d', {alpha: false});
    }
    paint(pictureContext);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const rows = bands(VERTICAL_SCENERY, y, canvas.height, scale, extraY);
    for (const [sx, sw, dx, dw] of bands(SIDE_SCENERY, x, canvas.width, scale, extraX)) {
      for (const [sy, sh, dy, dh] of rows) ctx.drawImage(picture, sx, sy, sw, sh, dx, dy, dw, dh);
    }
  }

  return {resize, frame, coord, draw, focusMap, panMap};
}
