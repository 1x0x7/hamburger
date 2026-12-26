// Web Audio로 합성한 8비트 효과음·배경음. 계약: docs/contract.md "UI ↔ 사운드".
import { SFX, LOOPS } from './sfx.js';
import { createMusic } from './music.js';
import { createVoices } from './synth.js';

const MASTER = 0.5;

export function createSound() {
  const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
  let ctx = null;
  let master = null;
  let voices = null;
  let music = null;
  let muted = false;
  let musicOn = false;
  let armed = false; // 첫 입력이 있었는지
  const loops = new Set(); // 켜 둔 반복음 { id, stopNow }

  function start() {
    if (!AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : MASTER;
      const limiter = ctx.createDynamicsCompressor(); // 소리가 겹쳐도 깨지지 않게
      master.connect(limiter);
      limiter.connect(ctx.destination);
      voices = createVoices(ctx);
      music = createMusic(ctx, voices, master);
    }
    if (ctx.state !== 'running' && !globalThis.document?.hidden) ctx.resume().catch(() => {});
    if (musicOn) music.start();
    for (const loop of loops) startLoop(loop);
  }

  function startLoop(loop) {
    loop.stopNow ??= LOOPS[loop.id](ctx, voices, master);
  }

  function onInput(e) {
    // 터치의 pointerdown은 브라우저가 입력으로 인정하지 않는다. pointerup에서 켠다.
    if (e.type === 'pointerdown' && e.pointerType !== 'mouse') return;
    armed = true;
    start();
  }

  for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) {
    globalThis.addEventListener?.(type, onInput, { capture: true, passive: true });
  }
  globalThis.document?.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
  });

  // createSound 전에 이미 입력이 있었던 경우
  const ready = () => {
    if (!armed && globalThis.navigator?.userActivation?.hasBeenActive) {
      armed = true;
      start();
    }
    return armed && ctx !== null;
  };

  return {
    // 반복음(sizzle, pour)은 멈추는 함수를 돌려준다. 1회음은 아무것도 하지 않는 함수를 돌려준다.
    play(id) {
      if (Object.hasOwn(LOOPS, id)) {
        const loop = { id, stopNow: null };
        loops.add(loop);
        if (ready()) startLoop(loop);
        return () => {
          if (loops.delete(loop)) loop.stopNow?.();
        };
      }
      if (!Object.hasOwn(SFX, id)) console.warn(`sound: unknown id "${id}"`);
      else if (ready() && !muted) SFX[id](voices, master, ctx.currentTime + 0.01);
      return () => {};
    },
    music(on) {
      musicOn = Boolean(on);
      if (!musicOn) music?.stop();
      else if (ready()) music.start();
    },
    setMuted(on) {
      muted = Boolean(on);
      master?.gain.setTargetAtTime(muted ? 0 : MASTER, ctx.currentTime, 0.015);
    },
  };
}
