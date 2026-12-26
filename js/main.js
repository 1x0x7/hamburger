// 진입점: 저장 연결, 프레임 루프.
import { createGame, SAVE_KEY } from './game/index.js';
import { loadSound } from './ui/loader.js';
import { createApp } from './ui/app.js';

function readSave() {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY));
  } catch {
    return null;
  }
}

async function start() {
  const sound = await loadSound();
  const game = createGame({ save: readSave(), random: Math.random });

  // 저장은 closed·ready에서만 한다.
  const persist = () => {
    if (game.getState().phase === 'open') return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(game.serialize()));
    } catch (err) {
      console.warn('저장 실패', err);
    }
  };

  const app = createApp({ stage: document.getElementById('stage'), game, sound, persist });

  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(100, Math.max(0, now - last));
    last = now;
    if (!app.paused()) game.tick(dt);
    app.render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

start();
