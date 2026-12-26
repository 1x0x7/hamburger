// 아직 없는 그림을 대신하는 임시 도트. 아트 파일이 들어오면 쓰이지 않는다.
import { canvas, lighter, darker } from './pixels.js';

const cache = new Map();

// 납작하게 칠한 모양에 외곽선과 위쪽 빛·아래쪽 그늘을 넣는다.
function finish({ node, g, dot, w, h }) {
  const { data } = g.getImageData(0, 0, w, h);
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 0;
  const hex = (x, y) => `#${[0, 1, 2].map((k) => data[(y * w + x) * 4 + k].toString(16).padStart(2, '0')).join('')}`;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!solid(x, y)) continue;
      const c = hex(x, y);
      const edge = !solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1);
      if (edge) dot(x, y, darker(c, 0.6));
      else if (!solid(x, y - 2) || !solid(x - 2, y)) dot(x, y, lighter(c, 0.45));
      else if (!solid(x, y + 2) || !solid(x, y + 3)) dot(x, y, darker(c, 0.3));
    }
  }
  return node;
}

function oval({ dot }, cx, cy, rx, ry, c) {
  for (let y = Math.ceil(cy - ry); y < cy + ry; y++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((y + 0.5 - cy) / ry) ** 2)));
    if (half > 0) dot(cx - half, y, c, half * 2, 1);
  }
}

// 문자 그림: 글자마다 색 하나
function bitmap(rows, colors, w, h) {
  const c = canvas(w, h);
  const ox = Math.floor((w - rows[0].length) / 2);
  const oy = Math.floor((h - rows.length) / 2);
  rows.forEach((row, y) => [...row].forEach((ch, x) => colors[ch] && c.dot(ox + x, oy + y, colors[ch])));
  return c.node;
}

function ingredient(id, c, toasted) {
  const p = canvas(48, 16);
  const { dot } = p;
  if (id === 'bun_top') {
    oval(p, 24, 14, 22, 13, c);
    p.g.clearRect(0, 15, 48, 1);
  } else if (id === 'bun_bottom') {
    dot(2, 7, c, 44, 6);
    dot(4, 13, c, 40, 2);
  } else if (id === 'lettuce') {
    for (let x = 1; x < 47; x++) dot(x, 8 + ((x >> 2) & 1), c, 1, 6 + ((x >> 1) & 1));
  } else if (id === 'cheese') {
    dot(2, 7, c, 44, 6);
    dot(8, 13, c, 7, 2);
    dot(30, 13, c, 9, 3);
  } else if (id === 'tomato' || id === 'pickle' || id === 'onion') {
    dot(3, 7, c, 21, 7);
    dot(24, 7, c, 21, 7);
  } else if (id === 'egg') {
    dot(3, 10, c, 42, 4);
    dot(16, 8, '#f7b52e', 14, 4);
  } else if (id === 'bacon') {
    for (let x = 1; x < 47; x++) dot(x, 9 + ((x >> 3) & 1), x % 9 < 3 ? '#f0b8a0' : c, 1, 5);
  } else if (id.startsWith('sauce_')) {
    dot(4, 7, c, 40, 6);
    for (const x of [8, 19, 33]) dot(x, 12, c, 6, 4);
  } else {
    dot(2, 8, c, 44, 6);
  }
  const node = finish(p);
  if (id === 'bun_top') for (const [x, y] of [[14, 6], [22, 4], [31, 5], [18, 9], [27, 8], [36, 9]]) dot(x, y, '#fff0c8', 2, 1);
  if (toasted) for (let x = 6; x < 42; x += 6) dot(x, 13, '#5e3216', 3, 1);
  return node;
}

function patty(c, stage) {
  const p = canvas(48, 24);
  oval(p, 24, 13, 22, 10, c);
  const node = finish(p);
  if (stage === 'perfect' || stage === 'burnt') {
    for (const x of [13, 21, 29]) for (let i = 0; i < 8; i++) p.dot(x + 4 - (i >> 1), 7 + i, darker(c, 0.6), 2, 1);
  }
  return node;
}

function animal(id, c, mood) {
  const p = canvas(64, 64);
  const { dot } = p;
  const pale = ['panda', 'sheep', 'rabbit'].includes(id);
  const ear = id === 'panda' ? '#3a3340' : id === 'dog' ? darker(c, 0.35) : c;
  if (id === 'rabbit') { oval(p, 23, 13, 5, 13, ear); oval(p, 41, 13, 5, 13, ear); }
  else if (id === 'cat' || id === 'fox') for (let i = 0; i < 14; i++) { dot(13, 6 + i, ear, 2 + i, 1); dot(49 - i, 6 + i, ear, 2 + i, 1); }
  else if (id === 'dog') { oval(p, 12, 26, 6, 13, ear); oval(p, 52, 26, 6, 13, ear); }
  else { oval(p, 15, 13, 7, 7, ear); oval(p, 49, 13, 7, 7, ear); }
  oval(p, 32, 52, 16, 13, c);
  oval(p, 32, 27, 22, 18, c);
  const node = finish(p);
  oval(p, 32, 34, 9, 7, pale ? '#fff8ec' : '#fff0d8');
  oval(p, 32, 54, 8, 8, '#fff0d8');
  if (id === 'panda') { oval(p, 22, 26, 6, 6, '#3a3340'); oval(p, 42, 26, 6, 6, '#3a3340'); }
  for (const x of [20, 40]) {
    if (mood === 'happy') { dot(x, 24, '#1c0f16', 4, 2); dot(x - 1, 26, '#1c0f16', 1, 2); dot(x + 4, 26, '#1c0f16', 1, 2); }
    else { dot(x, 23, '#1c0f16', 5, 7); dot(x + 1, 24, '#ffffff', 2, 2); }
    if (mood === 'angry') for (let i = 0; i < 6; i++) dot(x < 32 ? x + i : x + 5 - i, 18 + (i >> 1), '#1c0f16', 1, 2);
    if (mood === 'sad') dot(x + 1, 30, '#7fc8f0', 3, 6);
  }
  dot(14, 32, '#f08a8a', 5, 3);
  dot(45, 32, '#f08a8a', 5, 3);
  dot(30, 31, '#7a2f3a', 4, 2);
  const up = mood === 'happy' || mood === 'wait';
  dot(29, up ? 36 : 37, '#5a2430', 6, mood === 'happy' ? 3 : 1);
  dot(28, up ? 35 : 38, '#5a2430');
  dot(35, up ? 35 : 38, '#5a2430');
  return node;
}

function cup(c, full) {
  const p = canvas(32, 32);
  for (let y = 0; y < 21; y++) p.dot(8 + (y >> 2), 8 + y, full && y > 2 ? c : '#d8e4ea', 16 - (y >> 2) * 2, 1);
  const node = finish(p);
  if (full) { p.dot(19, 1, '#e8483a', 2, 9); p.dot(11, 12, '#ffffff', 1, 9); } else p.dot(11, 12, '#ffffff', 2, 9);
  return node;
}

function station(id) {
  if (id === 'toaster') {
    const p = canvas(48, 48);
    p.dot(4, 16, '#b8705a', 40, 26);
    p.dot(7, 13, '#b8705a', 34, 4);
    p.dot(7, 41, '#4a3a44', 6, 4);
    p.dot(35, 41, '#4a3a44', 6, 4);
    const node = finish(p);
    p.dot(10, 16, '#1c0f16', 28, 3);
    p.dot(12, 17, '#f08a3a', 24, 1);
    p.dot(10, 26, '#ffe0a0', 12, 2);
    p.dot(34, 28, '#ffd45c', 4, 4);
    return node;
  }
  if (id === 'drink') {
    const p = canvas(48, 64);
    p.dot(5, 2, '#b5452f', 38, 24);
    p.dot(9, 26, '#6b4a4a', 30, 24);
    p.dot(5, 50, '#8a8f9c', 38, 12);
    const node = finish(p);
    p.dot(10, 8, '#ffe9b8', 28, 10);
    p.dot(13, 11, '#b5452f', 14, 1);
    p.dot(13, 14, '#b5452f', 20, 1);
    p.dot(12, 28, '#2a1a22', 24, 21);
    p.dot(22, 26, '#c9ced6', 4, 6);
    p.dot(10, 53, '#2a1a22', 28, 2);
    return node;
  }
  if (id === 'trash') {
    const p = canvas(32, 32);
    p.dot(5, 5, '#8e96a2', 22, 5);
    p.dot(13, 2, '#8e96a2', 6, 4);
    p.dot(7, 10, '#6f7684', 18, 20);
    const node = finish(p);
    for (const x of [11, 15, 19]) p.dot(x, 13, '#474a58', 2, 13);
    return node;
  }
  if (id === 'truck') {
    const p = canvas(96, 48);
    p.dot(28, 4, '#e0bb7c', 64, 34);
    p.dot(4, 16, '#c4493f', 26, 22);
    p.dot(8, 10, '#c4493f', 22, 8);
    oval(p, 18, 39, 7, 7, '#3a3340');
    oval(p, 74, 39, 7, 7, '#3a3340');
    const node = finish(p);
    p.dot(9, 14, '#a9d8e8', 12, 9);
    p.dot(50, 13, '#f2ab38', 20, 5);
    p.dot(48, 19, '#6b8a3a', 24, 2);
    p.dot(48, 21, '#7a3f1e', 24, 4);
    p.dot(48, 25, '#d98a2b', 24, 4);
    return node;
  }
  return null;
}

const ICONS = {
  heart: () => bitmap(['.kkk...kkk.', 'krrrk.krrrk', 'krwrrkrrrrk', 'krwrrrrrrdk', 'krrrrrrrrdk', '.krrrrrrdk.', '..krrrrdk..', '...krrdk...', '....kdk....', '.....k.....'],
    { k: '#3a0f1c', r: '#e8404f', w: '#ffc4b8', d: '#a82440' }, 16, 16),
  coin: () => {
    const p = canvas(16, 16);
    oval(p, 8, 8, 6, 6, '#f7c23c');
    const node = finish(p);
    p.dot(7, 5, '#a8641a', 2, 6);
    return node;
  },
  star: () => bitmap(['.....k.....', '....kwk....', '....kwk....', 'kkkkwyykkkk', 'kwwwyyyyyok', '.kwyyyyyok.', '..kyyyyok..', '..kyyyyok..', '.kyyokyyok.', '.kyok.kyok.', '.kkk...kkk.'],
    { k: '#4a2412', w: '#fff0b0', y: '#f7c23c', o: '#c27a1e' }, 16, 16),
  hand: () => {
    const p = canvas(32, 32);
    p.dot(12, 3, '#ffe0c0', 6, 16);
    p.dot(6, 15, '#ffe0c0', 20, 11);
    p.dot(9, 26, '#ffe0c0', 14, 4);
    const node = finish(p);
    for (const x of [17, 21]) p.dot(x, 16, '#b07860', 1, 5);
    return node;
  },
  cup_empty: () => cup('#d8e4ea', false),
  cup_full: (c) => cup(c, true),
};

function draw(path, c) {
  const [dir, name] = path.replace('.png', '').split('/');
  if (dir === 'ing') return ingredient(name.replace('_toasted', ''), c, name.endsWith('_toasted'));
  if (dir === 'patty') return patty(c, name.split('_').at(-1));
  if (dir === 'customer') return animal(name.split('_')[0], c, name.split('_')[1]);
  if (dir === 'side') return cup(c, true);
  if (dir === 'station') return station(name);
  if (dir === 'ui') return ICONS[name]?.(c);
  return null;
}

export function placeholder(path, c) {
  const key = `${path}|${c}`;
  if (!cache.has(key)) cache.set(key, /^#/.test(c) ? draw(path, c)?.toDataURL() ?? null : null);
  return cache.get(key);
}
