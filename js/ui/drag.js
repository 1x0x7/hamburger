// Pointer Events 끌어다 놓기. 원본은 data-drag, 놓는 곳은 data-drop.
const TAP_SLOP = 8; // CSS px

export function setupDrag(stage, { getScale, payloadOf, onTap, onDrop }) {
  const active = new Map();

  const toStage = (e) => {
    const r = stage.getBoundingClientRect();
    return [(e.clientX - r.left) / getScale(), (e.clientY - r.top) / getScale()];
  };
  const targetAt = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop]');

  const clearHover = () => stage.querySelectorAll('.over').forEach((n) => n.classList.remove('over'));

  function finish(id) {
    const d = active.get(id);
    d?.ghost?.remove();
    d?.source.classList.remove('dragging');
    active.delete(id);
    clearHover();
    return d;
  }

  // 빠르게 끌어 놓으면 브라우저가 관성 동작으로 보고 바로 다음 탭의 click을 삼킨다. 끄는 동안 막는다.
  stage.addEventListener('touchmove', (e) => {
    if (e.target.closest('[data-drag]')) e.preventDefault();
  }, { passive: false });

  stage.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    const source = e.target.closest('[data-drag]');
    if (!source) return;
    const payload = payloadOf(source.dataset.drag);
    if (!payload) return;
    e.preventDefault();
    active.set(e.pointerId, { source, payload, x: e.clientX, y: e.clientY, ghost: null });
  });

  addEventListener('pointermove', (e) => {
    const d = active.get(e.pointerId);
    if (!d) return;
    if (!d.ghost) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < TAP_SLOP) return;
      d.ghost = d.payload.ghost();
      d.ghost.classList.add('ghost');
      stage.append(d.ghost);
      d.source.classList.add('dragging');
    }
    const [x, y] = toStage(e);
    d.ghost.style.left = `${x}px`;
    // 터치는 손가락에 가리지 않게 위로 올려 보여준다.
    d.ghost.style.top = `${y - (e.pointerType === 'touch' ? 20 : 0)}px`;
    clearHover();
    targetAt(e)?.classList.add('over');
  });

  addEventListener('pointerup', (e) => {
    const d = finish(e.pointerId);
    if (!d) return;
    if (!d.ghost) return onTap(d.payload);
    const target = targetAt(e);
    if (target) onDrop(d.payload, target.dataset.drop);
  });
  addEventListener('pointercancel', (e) => finish(e.pointerId));
}
