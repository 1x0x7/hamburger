// 픽셀 질감: 9-slice 테두리와 가게 배경을 작은 캔버스에 찍어 CSS 변수로 넘긴다.
export function canvas(w, h) {
  const node = document.createElement('canvas');
  node.width = w;
  node.height = h;
  const g = node.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = false;
  const dot = (x, y, c, dw = 1, dh = 1) => { g.fillStyle = c; g.fillRect(x, y, dw, dh); };
  return { node, g, dot, w, h };
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export function mix(a, b, t) {
  const [p, q] = [rgb(a), rgb(b)];
  return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}
export const lighter = (c, t = 0.35) => mix(c, '#fff2cc', t);
export const darker = (c, t = 0.35) => mix(c, '#2a1220', t);

// 매번 같은 무늬가 나오는 난수
function noise(seed) {
  let n = seed;
  return () => {
    n = (n * 1103515245 + 12345) & 0x7fffffff;
    return n / 0x7fffffff;
  };
}

// ---------- 9-slice 테두리 24×24, 조각 8px ----------
// rings: 바깥부터 [위·왼쪽 색, 아래·오른쪽 색]
function frame({ rings, fill, cut = 2 }) {
  const { node, dot } = canvas(24, 24);
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      const dx = Math.min(x, 23 - x);
      const dy = Math.min(y, 23 - y);
      const d = Math.min(dx, dy, dx + dy - cut);
      if (d < 0) continue;
      const lit = dy <= dx ? y < 12 : x < 12;
      dot(x, y, rings[d]?.[lit ? 0 : 1] ?? fill);
    }
  }
  return node;
}

// 면마다 밝은 색·본색·어두운 색 세 단계. rings는 [위·왼쪽, 아래·오른쪽]
const INK = '#3a2226';
const brass = [[INK, INK], ['#f0c07c', '#a8703f'], ['#c98a4a', '#c98a4a'], ['#a8703f', '#f0c07c'], ['#5a3426', '#5a3426']];
const FRAMES = {
  'panel-day': { rings: brass, fill: '#fff4d8' },
  'panel-evening': { rings: [['#2c1a2a', '#2c1a2a'], ['#dc9a48', '#7e4824'], ['#a8622a', '#a8622a'], ['#7e4824', '#dc9a48'], ['#2c1a2a', '#2c1a2a']], fill: '#4a3040' },
  btn: { rings: [[INK, INK], ['#6cd8a4', '#17735f'], ['#2fae84', '#1f8a6c']], fill: '#2fae84' },
  'btn-gray': { rings: [[INK, INK], ['#c8b4a4', '#6e5a56'], ['#9c8880', '#84706a']], fill: '#9c8880' },
  board: { rings: [[INK, INK], ['#c08a5c', '#6c4030'], ['#8f5e40', '#7e5038']], fill: '#8f5e40' },
  metal: { rings: [[INK, INK], ['#b6c4c8', '#56647f'], ['#8494a6', '#6c7a90']], fill: '#8494a6' },
  paper: { rings: [[INK, INK], ['#fffbee', '#dcc098']], fill: '#fbf0d2', cut: 3 },
  'dark-skin': { rings: [[INK, INK], ['#6c4c4c', '#352024']], fill: '#4c3336', cut: 3 },
};

// ---------- 임시 배경 480×270: 아트의 bg/shop_*.png가 오면 바뀐다 ----------
const MOODS = {
  day: {
    wall: ['#fdf7e8', '#f2e8d2', '#dccfb6'], dado: ['#a0d8c4', '#84c6b4', '#69b0a2'], trim: ['#f0c07c', '#e2aa66', '#b87c48'],
    floor: ['#f0c892', '#e6b880', '#d6a26c'], rug: ['#ffb8a4', '#f0887a', '#d8605a'], sky: '#94d2f0', city: '#a0cedc', lit: '#c8e8f0',
    steel: ['#dce6e2', '#cad8d8', '#a8b8be'], wood: ['#f4c88c', '#eab678', '#d09a60'], shelf: ['#e6c094', '#dab07e', '#c09068'],
  },
  evening: {
    wall: ['#ca8c74', '#b87864', '#a06658'], dado: ['#a47260', '#8c6052', '#744c46'], trim: ['#dca068', '#ca8c56', '#94603c'],
    floor: ['#aa7a60', '#9a6a56', '#84584c'], rug: ['#e08c7c', '#b85c5c', '#96444c'], sky: '#b480a6', city: '#504e84', lit: '#ffd888',
    steel: ['#929ab0', '#8088a2', '#6a728e'], wood: ['#dca674', '#ce9464', '#b07c50'], shelf: ['#ae826c', '#9e7260', '#845c50'],
  },
};

function shop(t) {
  const { node, dot } = canvas(480, 270);
  const rand = noise(7);
  // 벽돌 벽, 띠벽, 바닥
  dot(0, 0, t.wall[1], 480, 54);
  for (let y = 0, r = 0; y < 54; y += 9, r++) {
    dot(0, y, t.wall[2], 480, 1);
    for (let x = (r % 2) * 10; x < 480; x += 20) {
      dot(x, y, t.wall[2], 1, 9);
      if (rand() > 0.7) dot(x + 1, y + 1, t.wall[0], 19, 8);
    }
  }
  dot(0, 52, t.trim[0], 480, 1);
  dot(0, 53, t.trim[1], 480, 4);
  dot(0, 57, t.trim[2], 480, 1);
  dot(0, 58, t.dado[1], 480, 18);
  for (let x = 0; x < 480; x += 12) { dot(x, 58, t.dado[2], 1, 18); dot(x + 1, 58, t.dado[0], 1, 18); }
  dot(0, 76, t.floor[1], 480, 60);
  for (let y = 76, r = 0; y < 136; y += 10, r++) {
    dot(0, y, t.floor[2], 480, 1);
    for (let x = (r * 37) % 74; x < 480; x += 74) dot(x, y, t.floor[2], 1, 10);
  }
  // 창
  dot(172, 2, t.trim[2], 128, 50);
  dot(173, 2, t.trim[1], 126, 49);
  dot(176, 8, t.sky, 120, 40);
  for (let x = 176; x < 296; x += 11) {
    const h = 8 + Math.floor(rand() * 14);
    dot(x, 48 - h, t.city, Math.min(11, 296 - x), h);
    for (let y = 51 - h; y < 46; y += 5) if (rand() > 0.5) dot(x + 3 + 4 * Math.floor(rand() * 2), y, t.lit, 2, 2);
  }
  for (const x of [214, 255]) dot(x, 8, t.trim[1], 3, 40);
  dot(168, 50, t.trim[0], 136, 2);
  dot(168, 52, t.trim[1], 136, 5);
  dot(168, 57, t.trim[2], 136, 2);
  // 문
  dot(404, 22, t.trim[1], 44, 56);
  dot(409, 26, '#38988a', 34, 52);
  dot(415, 31, t.sky, 22, 20);
  dot(415, 56, '#2f8276', 20, 16);
  // 깔개
  dot(150, 118, t.rug[1], 324, 17);
  dot(150, 118, t.rug[0], 324, 1);
  dot(150, 134, t.rug[0], 324, 1);
  // 카운터
  dot(0, 135, t.trim[2], 480, 1);
  dot(0, 136, t.trim[0], 480, 2);
  dot(0, 138, t.trim[1], 480, 18);
  dot(0, 145, t.trim[2], 480, 1);
  for (let x = 0; x < 480; x += 96) dot(x, 138, t.trim[2], 1, 18);
  dot(0, 156, t.trim[2], 480, 6);
  // 작업대 세 칸
  const desk = (x, w, c, stepX, stepY) => {
    dot(x, 161, c[1], w, 109);
    dot(x, 161, c[0], w, 1);
    if (stepX) for (let i = x + stepX; i < x + w; i += stepX) dot(i, 162, c[2], 1, 108);
    if (stepY) for (let y = 161 + stepY; y < 270; y += stepY) dot(x, y, c[2], w, 1);
  };
  desk(0, 137, t.steel, 20, 15);
  desk(143, 144, t.wood, 0, 19);
  desk(293, 187, t.shelf, 44, 0);
  for (const x of [137, 287]) { dot(x, 159, '#eaae40', 6, 111); dot(x, 159, '#ffd76c', 1, 111); dot(x + 5, 159, '#c27a2a', 1, 111); }
  return node;
}

// 화면 밖 여백에 까는 널판
function plank() {
  const { node, dot } = canvas(32, 32);
  dot(0, 0, '#4a3034', 32, 32);
  for (let y = 0; y < 32; y += 8) {
    dot(0, y, '#40282c', 32, 1);
    dot((y * 3) % 32, y, '#40282c', 1, 8);
  }
  return node;
}

// 주문표 118×104: 빨간 머리띠, 톱니 모양 아래쪽
function ticket() {
  const { node, g, dot } = canvas(118, 104);
  dot(0, 0, INK, 118, 104);
  dot(1, 1, '#f8e6c0', 116, 101);
  dot(1, 1, '#f07a62', 116, 1);
  dot(1, 2, '#c83a40', 116, 3);
  dot(1, 5, '#8a2038', 116, 1);
  dot(115, 6, '#e4c698', 2, 96);
  g.clearRect(0, 98, 118, 6);
  for (let x = 0; x < 118; x++) {
    const y = x % 6 < 3 ? 102 : 99;
    dot(x, 94, '#e4c698', 1, y - 94);
    dot(x, y, INK);
  }
  dot(0, 94, INK, 1, 6);
  dot(117, 94, INK, 1, 6);
  return node;
}

function speaker(on) {
  const { node, dot } = canvas(16, 16);
  const c = '#b87c48';
  dot(2, 6, c, 3, 4);
  for (let i = 0; i < 4; i++) dot(5 + i, 5 - i, c, 1, 6 + i * 2);
  if (on) { dot(10, 6, c, 1, 4); dot(12, 4, c, 1, 8); } else for (let i = 0; i < 5; i++) { dot(10 + i, 5 + i, '#d2502e'); dot(14 - i, 5 + i, '#d2502e'); }
  return node;
}

const ellipses = new Map();
export function ellipse(rx, ry) {
  const key = `${rx},${ry}`;
  if (!ellipses.has(key)) {
    const { node, dot } = canvas(rx * 2, ry * 2);
    for (let y = 0; y < ry * 2; y++) {
      const half = Math.round(rx * Math.sqrt(1 - ((y + 0.5 - ry) / ry) ** 2));
      dot(rx - half, y, 'rgba(24,8,40,.17)', half * 2, 1);
    }
    ellipses.set(key, node.toDataURL());
  }
  return ellipses.get(key);
}

const root = document.documentElement;
const setVar = (name, url) => root.style.setProperty(`--${name}`, `url("${url}")`);
// 배율이 정수가 아니면 9조각 사이에 실금이 보인다. 뒤에 같은 색을 깔아 가린다.
const setFill = (name, color) => root.style.setProperty(`--${name}-fill`, color);

// 아트 그림이 있으면 바꿔 끼운다. 없으면 위에서 찍은 것을 그대로 쓴다.
function useArt(file, onLoad) {
  const url = new URL(`../../assets/img/${file}`, import.meta.url).href;
  const img = new Image();
  img.onload = () => onLoad(img, url);
  img.src = url;
}

export function installPixels() {
  for (const [name, spec] of Object.entries(FRAMES)) {
    setVar(name, frame(spec).toDataURL());
    setFill(name, spec.fill);
  }
  const pictures = { plank: plank(), ticket: ticket(), 'sound-on': speaker(true), 'sound-off': speaker(false) };
  for (const [name, node] of Object.entries(pictures)) setVar(name, node.toDataURL());

  for (const mood of ['day', 'evening']) {
    setVar(`shop-${mood}`, shop(MOODS[mood]).toDataURL());
    useArt(`bg/shop_${mood}.png`, (img, url) => setVar(`shop-${mood}`, url));
    useArt(`ui/panel_${mood}.png`, (img, url) => {
      setVar(`panel-${mood}`, url);
      const { g } = canvas(24, 24);
      g.drawImage(img, 0, 0);
      const [r, gr, b, a] = g.getImageData(12, 12, 1, 1).data;
      setFill(`panel-${mood}`, `rgba(${r},${gr},${b},${a / 255})`);
    });
  }
  useArt('ui/button.png', (img, url) => {
    setVar('btn', url);
    const { node, g } = canvas(24, 24);
    g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, 24, 24);
    for (let i = 0; i < px.data.length; i += 4) {
      const grey = px.data[i] * 0.3 + px.data[i + 1] * 0.6 + px.data[i + 2] * 0.1;
      for (let k = 0; k < 3; k++) px.data[i + k] = grey * 0.8 + px.data[i + k] * 0.08;
    }
    const [r, gr, b, a] = g.getImageData(12, 12, 1, 1).data;
    setFill('btn', `rgba(${r},${gr},${b},${a / 255})`);
    g.putImageData(px, 0, 0);
    setVar('btn-gray', node.toDataURL());
    setFill('btn-gray', `rgba(${g.getImageData(12, 12, 1, 1).data.slice(0, 3).join()},${a / 255})`);
  });
}
