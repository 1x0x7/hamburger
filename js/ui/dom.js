import { sprite } from './sprites.js';

export function el(tag, cls = '', text = '') {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== '') node.textContent = text;
  return node;
}

export function button(label, cls, onClick) {
  const node = el('button', cls, label);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

export function place(node, x, y, w, h) {
  Object.assign(node.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
  return node;
}

// sig가 바뀔 때만 다시 그린다. 매 프레임 DOM을 갈아끼우면 탭·끌기가 끊긴다.
export function update(node, sig, build) {
  const key = JSON.stringify(sig);
  if (node.dataset.sig === key) return;
  node.dataset.sig = key;
  node.replaceChildren(...[build()].flat().filter(Boolean));
}

export const won = (n) => `${Math.round(n).toLocaleString('ko-KR')}원`;
export const minus = (n) => (n > 0 ? `-${won(n)}` : won(0));
export const clock = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function stars(count, max = 5) {
  const node = el('span', 'stars');
  for (let i = 0; i < max; i++) node.append(sprite('ui/star.png', { w: 16, h: 16, bg: '#f7c23c', cls: i < count ? '' : 'off' }));
  return node;
}
