// 화면 조립: 배치 확대, 입력 → action, event → 연출·소리.
import { el, button, place, won } from './dom.js';
import { setupDrag } from './drag.js';
import { names } from './names.js';
import { createPlayView } from './play.js';
import { createScreens } from './screens.js';
import { createTutorial } from './tutorial.js';

const REASONS = {
  phase: '지금은 할 수 없어요', no_stock: '재료가 없어요', no_money: '돈이 모자라요', slot_busy: '자리가 차 있어요',
  slot_empty: '비어 있어요', full: '더는 안 돼요', locked: '아직 잠겨 있어요', not_ready: '아직 준비가 덜 됐어요',
};

export function createApp({ stage, game, sound, persist }) {
  let scale = 1;
  let muted = localStorage.getItem('hamburger:muted') === '1';
  let musicOn = null;
  const loops = new Map(); // 반복음 key -> stop
  sound.setMuted(muted);

  function fit() {
    const view = document.getElementById('viewport');
    const box = view.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const full = Math.min(box.width / 480, box.height / 270);
    // 도트 하나가 기기 픽셀의 정수배가 되게 한다. 그러면 화면이 너무 작아질 때만 꽉 채운다.
    const whole = Math.floor(full * dpr + 0.001) / dpr;
    scale = whole >= full * 0.85 ? whole : full;
    const snap = (n) => Math.round(n * dpr) / dpr;
    stage.style.left = `${snap((box.width - 480 * scale) / 2)}px`;
    stage.style.top = `${snap((box.height - 270 * scale) / 2)}px`;
    stage.style.transform = `scale(${scale})`;
    view.style.setProperty('--tile', `${snap(32 * scale)}px`);
  }
  addEventListener('resize', fit);
  addEventListener('orientationchange', fit);
  fit();

  // 첫 입력 전의 소리는 사운드 모듈이 알아서 막는다.
  const play = (id) => sound.play(id);

  const toastLayer = el('div', 'toasts');
  function toast(text) {
    const node = el('div', 'toast', text);
    toastLayer.replaceChildren(node);
    setTimeout(() => node.remove(), 1400);
  }

  function act(type, data = {}, okSound) {
    const res = game.dispatch({ type, ...data });
    if (!res.ok) {
      toast(REASONS[res.reason] ?? res.reason);
      play('angry');
    } else {
      if (okSound) play(okSound);
      persist();
    }
    return res;
  }

  const ctx = {
    game, names, act, toast, play, stage,
    guide: null, // 튜토리얼이 설명 중인 큰 버튼 이름
    dismissed: false, // 보내기로 나간 손님인지(대사 구분)
    state: () => game.getState(),
    toggleMute() {
      muted = !muted;
      localStorage.setItem('hamburger:muted', muted ? '1' : '0');
      sound.setMuted(muted);
    },
    muted: () => muted,
  };

  const playView = createPlayView(ctx);
  const screens = createScreens(ctx);
  const tutorial = createTutorial(ctx, stage);
  stage.append(playView.root, screens.root, playView.mute, tutorial.root, toastLayer);

  setupDrag(stage, {
    getScale: () => scale,
    payloadOf: playView.payload,
    onTap: playView.tap,
    onDrop: playView.drop,
  });

  game.on((ev) => {
    switch (ev.type) {
      case 'customerArrived': play('click'); break;
      case 'customerLeft':
        play('angry');
        playView.leave(ev.id, ctx.dismissed ? '다른 가게 갈래…' : '너무 오래 걸려!', 'angry');
        break;
      case 'pattyStage':
        playView.pattyStage(ev.slot, ev.doneness);
        if (ev.doneness === 'perfect') play('perfect');
        if (ev.doneness === 'burnt') play('burnt');
        break;
      case 'toastDone': play('toast'); break;
      case 'drinkDone': play('drop'); break;
      case 'served': {
        play(ev.result === 'wrong' || ev.result === 'normal' ? 'angry' : 'serve');
        const text = ev.result === 'wrong' || ev.result === 'normal'
          ? names.disappoint(ev.mistakes[0])
          : names.praise(ev.result);
        const money = ev.money ? ` +${won(ev.money)}` : '';
        const label = { wrong: '틀림', normal: '보통', good: '좋음', perfect: '완벽' }[ev.result];
        playView.served(ev.orderId, text, ev.result, `${label}${money}`);
        break;
      }
      case 'moneyChanged': if (ev.delta > 0) play('coin'); break;
      case 'starsChanged': play('star'); toast(`평판 ★${ev.stars}`); break;
      case 'stockEmpty': toast(`${names.name(ev.id)} 재고가 바닥났어요`); break;
      case 'deliveryOffered': play('click'); break;
      case 'deliveryEnded':
        toast({ done: '배달 완료!', wrong: '배달이 틀렸어요', expired: '배달 시간 초과', declined: '배달 거절' }[ev.result]);
        break;
      case 'truckArrived': play('truck'); screens.truck(ev.items); break;
      case 'dayEnded': persist(); break;
    }
  });

  // 지글지글·따르는 소리는 상태를 보고 켜고 끈다.
  function syncLoops(s) {
    const want = new Set();
    if (s.phase === 'open' && !paused()) {
      s.grill.forEach((g, i) => g && want.add(`sizzle:${i}`));
      if (s.drink && !s.drink.full) want.add('pour:0');
    }
    for (const [key, stop] of loops) {
      if (!want.has(key)) { stop?.(); loops.delete(key); }
    }
    for (const key of want) {
      if (!loops.has(key)) loops.set(key, sound.play(key.split(':')[0]));
    }
  }

  const portrait = matchMedia('(orientation: portrait)');
  function paused() {
    return portrait.matches || document.hidden || tutorial.active();
  }

  return {
    paused,
    render() {
      const s = game.getState();
      playView.render(s);
      screens.render(s);
      tutorial.render(s);
      syncLoops(s);
      if (musicOn !== (s.phase === 'open')) {
        musicOn = s.phase === 'open';
        sound.music(musicOn);
      }
    },
  };
}
