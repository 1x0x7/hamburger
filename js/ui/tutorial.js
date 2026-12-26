// 첫날 손가락 안내. 떠 있는 동안에는 UI가 tick을 멈춘다(계약).
import { el, button, place } from './dom.js';
import { sprite } from './sprites.js';

const KEY = 'hamburger:tutorial';
const STEPS = [
  ['.customer.front', '손님을 터치하면 주문이 보여요.'],
  ['[data-drag="patty:patty_beef"]', '패티를 그릴로 끌어다 놓아요. 터치해도 올라가요.'],
  ['.grill', '게이지를 보고 터치해 뒤집고, 다 구우면 조립대로 끌어요.'],
  ['.toaster', '구운 빵 주문이면 토스터를 터치해 빵을 구워요.'],
  ['.shelf', '아랫빵 → 속재료 → 윗빵 순서로 쌓아요.'],
  ['.main-btn', '다 쌓았으면 담기! 버거가 옆 접시로 가요.', '담기'],
  ['.trash', '잘못 만들었으면 여기로 끌어 버려요.'],
  ['.main-btn', '주문한 게 다 있으면 서빙! 손님에게 끌어도 돼요.', '서빙'],
];

export function createTutorial(ctx, stage) {
  const root = el('div', 'tutorial');
  root.hidden = true;
  const ring = el('div', 'ring');
  const hand = el('div', 'hand');
  hand.append(sprite('ui/hand.png', { w: 32, h: 32, bg: '#ffe0c0', label: '☝' }));
  const card = el('div', 'tip panel');
  const text = el('p');
  const next = button('다음', 'btn', () => go(step + 1));
  const skip = button('건너뛰기', 'btn gray', () => done());
  card.append(text, next, skip);
  root.append(ring, hand, card);

  let step = -1;
  let finished = localStorage.getItem(KEY) === '1';

  function close() {
    step = -1;
    ctx.guide = null;
    root.hidden = true;
  }

  function done() {
    finished = true;
    localStorage.setItem(KEY, '1');
    close();
  }

  function go(n) {
    if (n >= STEPS.length) return done();
    const [selector, message, label = null] = STEPS[n];
    const target = stage.querySelector(selector);
    if (!target) return go(n + 1);
    step = n;
    ctx.guide = label;
    root.hidden = false;
    text.textContent = message;
    next.textContent = n === STEPS.length - 1 ? '시작!' : '다음';
    const base = stage.getBoundingClientRect();
    const scale = base.width / 480;
    const r = target.getBoundingClientRect();
    const [x, y, w, h] = [(r.left - base.left) / scale, (r.top - base.top) / scale, r.width / scale, r.height / scale];
    place(ring, x - 2, y - 2, w + 4, h + 4);
    // 손끝은 그림의 (8, 1). 위아래로 5px 흔들려도 화면 안에 있게 한다.
    const low = y + h - 10 > 232;
    place(hand, Math.min(446, low ? x + w - 18 : x + w / 2 - 8), low ? 232 : y + h - 10, 32, 32); // 아래쪽 버튼은 글자를 피해 오른쪽
    place(card, 130, y > 90 ? 40 : 160, 220, 'auto');
    card.style.height = '';
  }

  return {
    root,
    active: () => step >= 0,
    render(s) {
      if (finished) return;
      if (s.day !== 1 || s.phase !== 'open') {
        close();
      } else if (step < 0 && s.queue.length) go(0);
    },
  };
}
