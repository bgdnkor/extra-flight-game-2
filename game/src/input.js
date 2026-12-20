export function createInputController(canvas, handlers) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    boost: false,
    fire: false,
    mouseNudgeX: 0,
    mouseNudgeY: 0,
  };

  function onKeyDown(e) {
    const code = e.code;
    if (handlers.onAnyGesture) handlers.onAnyGesture();

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (code === 'ArrowUp' || code === 'KeyW') input.up = true;
    if (code === 'ArrowDown' || code === 'KeyS') input.down = true;
    if (code === 'ArrowLeft' || code === 'KeyA') input.left = true;
    if (code === 'ArrowRight' || code === 'KeyD') input.right = true;
    if (code === 'ShiftLeft' || code === 'ShiftRight') input.boost = true;

    if (code === 'Space') {
      if (handlers.onSpaceOrEnter && handlers.isTitle()) {
        handlers.onSpaceOrEnter();
      } else {
        input.fire = true;
      }
    }
    if (code === 'Enter') {
      if (handlers.onSpaceOrEnter) handlers.onSpaceOrEnter();
    }
    if (code === 'KeyF' && handlers.onRocket) handlers.onRocket();
    if (code === 'KeyC' && handlers.onToggleCamera) handlers.onToggleCamera();
    if (code === 'KeyG' && handlers.onToggleGear) handlers.onToggleGear();
    if (code === 'KeyV' && handlers.onToggleFlaps) handlers.onToggleFlaps();
    if (code === 'KeyH' && handlers.onToggleHangar) handlers.onToggleHangar();
    if ((code === 'KeyP' || code === 'Escape') && handlers.onTogglePause) handlers.onTogglePause();
    if (code === 'KeyM' && handlers.onToggleMute) handlers.onToggleMute();
    if (code === 'KeyR' && handlers.onRestart) handlers.onRestart();
    if (code === 'KeyT' && handlers.onTitle) handlers.onTitle();
  }

  function onKeyUp(e) {
    const code = e.code;
    if (code === 'ArrowUp' || code === 'KeyW') input.up = false;
    if (code === 'ArrowDown' || code === 'KeyS') input.down = false;
    if (code === 'ArrowLeft' || code === 'KeyA') input.left = false;
    if (code === 'ArrowRight' || code === 'KeyD') input.right = false;
    if (code === 'ShiftLeft' || code === 'ShiftRight') input.boost = false;
    if (code === 'Space') input.fire = false;
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    input.mouseNudgeX = Math.max(-1, Math.min(1, nx));
    input.mouseNudgeY = Math.max(-1, Math.min(1, ny));
  }

  function onMouseDown(e) {
    if (handlers.onAnyGesture) handlers.onAnyGesture();
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width;
    const cy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height;

    if (e.button === 2) {
      if (handlers.onRocket) handlers.onRocket();
      return;
    }

    if (handlers.onCanvasClick && handlers.onCanvasClick(cx, cy)) {
      return;
    }
    input.fire = true;
  }

  function onMouseUp(e) {
    if (e.button === 0) input.fire = false;
  }

  function onContextMenu(e) {
    e.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('contextmenu', onContextMenu);

  return input;
}
