// 그림(assets/img)이 있으면 쓰고, 없으면 임시 도트, 그것도 없으면 이름표로 대신한다.
import { placeholder } from './placeholder.js';
import { ellipse } from './pixels.js';

const ROOT = new URL('../../assets/img/', import.meta.url);
const cache = new Map(); // path -> 'ok' | 'no' | Set(대기 중 요소)

const COLORS = {
  bun_bottom: '#d99a4e', bun_top: '#e3a857', toasted: '#a9661f',
  patty_beef: '#8a4b32', patty_chicken: '#d9a441', patty_shrimp: '#f08a6c',
  raw: '#d9707a', good: '#9a5a36', perfect: '#7a3f1e', burnt: '#2b211d',
  cheese: '#f7c531', bacon: '#c0503f', egg: '#fff3c4', lettuce: '#6fbf45', tomato: '#e2483b', onion: '#e8dcf2', pickle: '#8a9a2e',
  sauce_ketchup: '#c9261c', sauce_mayo: '#f6efcf', sauce_mustard: '#dcae0a', sauce_bulgogi: '#6b3418', sauce_bbq: '#7c2414', sauce_chili: '#e0521a',
  cola: '#5a2a1c', cider: '#a8e0d8', fries: '#f2c94c', cheeseball: '#f0a92e', shake: '#f4a9c0',
  rabbit: '#f4c6cf', cat: '#f2b366', dog: '#c99a6b', bear: '#a9744f', fox: '#ee8444', panda: '#dfe3e8', tiger: '#f59f2c', sheep: '#e8e4dc', hamster: '#e8b98a',
};

export const color = (id) => COLORS[id] ?? '#8c8c9a';

const show = (node, path) => {
  node.style.backgroundImage = `url("${new URL(path, ROOT)}")`;
  node.classList.add('img');
  node.classList.remove('temp');
};

export function sprite(path, { w, h, bg, label = '', cls = '' }) {
  const node = document.createElement('span');
  node.className = `spr ${cls}`;
  node.style.width = `${w}px`;
  node.style.height = `${h}px`;
  node.style.setProperty('--c', bg ?? '#8c8c9a');
  if (label) {
    const text = document.createElement('i');
    text.textContent = label;
    node.append(text);
  }
  const temp = cache.get(path) !== 'ok' && placeholder(path, bg);
  if (temp) {
    node.style.backgroundImage = `url("${temp}")`;
    node.classList.add('temp');
  }
  const state = cache.get(path);
  if (state === 'ok') show(node, path);
  else if (state instanceof Set) state.add(node);
  else if (state !== 'no') {
    const waiting = new Set([node]);
    cache.set(path, waiting);
    const img = new Image();
    img.onload = () => { cache.set(path, 'ok'); waiting.forEach((n) => show(n, path)); };
    img.onerror = () => cache.set(path, 'no');
    img.src = new URL(path, ROOT);
  }
  return node;
}

// 물건 밑 옅은 타원 그림자(계약: UI가 그린다)
export function shadow(x, y, rx, ry) {
  const node = document.createElement('span');
  node.className = 'shadow';
  Object.assign(node.style, {
    left: `${x - rx}px`, top: `${y - ry}px`, width: `${rx * 2}px`, height: `${ry * 2}px`, backgroundImage: `url("${ellipse(rx, ry)}")`,
  });
  return node;
}

// 재료 한 겹 높이(px). 아트의 ing/offsets.json이 오면 그 값을 쓴다.
const offsets = {
  bun_bottom: 5, bun_top: 11, patty_beef: 4, patty_chicken: 4, patty_shrimp: 4, cheese: 2, lettuce: 2, tomato: 2,
  sauce_ketchup: 1, sauce_mayo: 1, sauce_bulgogi: 1, sauce_bbq: 1, sauce_mustard: 1, sauce_chili: 1,
};
export const offset = (id) => offsets[id] ?? 2;
export async function loadOffsets() {
  try {
    const res = await fetch(new URL('ing/offsets.json', ROOT));
    if (res.ok) Object.assign(offsets, await res.json());
  } catch { /* 없으면 임시값 */ }
}
