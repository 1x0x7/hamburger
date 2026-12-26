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
export const lighter = (c, t = 0.35) => mix(c, '#ffe9b8', t);
export const darker = (c, t = 0.35) => mix(c, '#2a1220', t);

// 매번 같은 무늬가 나오는 난수
function noise(seed) {
  let n = seed;
  return () => {
    n = (n * 1103515245 + 12345) & 0x7fffffff;
    return n / 0x7fffffff;
  };
}

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const dither = (x, y) => (BAYER[y & 3][x & 3] + 0.5) / 16;

// ---------- 9-slice 테두리 24×24, 조각 8px ----------
// rings: 바깥부터 [위·왼쪽 색, 아래·오른쪽 색]
function frame({ rings, fill, cut = 2, rivet }) {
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
  if (rivet) {
    for (const x of [3, 19]) for (const y of [3, 19]) { dot(x, y, rivet[1], 2, 2); dot(x, y, rivet[0]); }
  }
  return node;
}

const INK = '#1c0f16';
const FRAMES = {
  panel: { rings: [[INK, INK], ['#c98a4b', '#7a4527'], ['#a8683a', '#8a5230'], ['#8a5230', '#6d3d25'], ['#4a2719', '#d9a468'], ['#d8b98a', '#f7e6c0']], fill: '#f0dcb2', cut: 2, rivet: ['#ffe08a', '#b9812f'] },
  btn: { rings: [[INK, INK], ['#ffe9a0', '#b5651d'], ['#f7bd45', '#d98a2b']], fill: '#f2ab38' },
  'btn-gray': { rings: [[INK, INK], ['#c9b8a8', '#5d4a4a'], ['#a08d84', '#7d6a68']], fill: '#94817a' },
  board: { rings: [[INK, INK], ['#8f5a36', '#3b2019'], ['#6e4029', '#53301f']], fill: '#5f3724' },
  cell: { rings: [[INK, INK], ['#3a211b', '#8a5836'], ['#4a2b20', '#6b4029']], fill: '#543123', cut: 1 },
  'cell-empty': { rings: [[INK, INK], ['#4a1420', '#b04a44'], ['#5e1c26', '#8a302f']], fill: '#6f2429', cut: 1 },
  metal: { rings: [[INK, INK], ['#a9b0b8', '#474a58'], ['#7f8794', '#5c6170'], ['#3b3d4b', '#8e96a2']], fill: '#565b69', rivet: ['#d8dde2', '#474a58'] },
  well: { rings: [[INK, INK], ['#17111c', '#4a4655'], ['#201a27', '#332e3d']], fill: '#2a2532', cut: 1 },
  tray: { rings: [[INK, INK], ['#e88058', '#7a2430'], ['#c4493f', '#96303a']], fill: '#a83a3c' },
  paper: { rings: [[INK, INK], ['#fffdf0', '#d8bd90']], fill: '#fbf0d2', cut: 3 },
  'dark-skin': { rings: [[INK, INK], ['#5b3a35', '#2b1820']], fill: '#3a2229', cut: 3 },
};

// ---------- 가게 배경 480×270 ----------
function shop() {
  const { node, g, dot } = canvas(480, 270);
  const rand = noise(7);

  // 나무 널벽
  for (let x = 0; x < 480; x += 20) {
    const base = mix('#6a3b2a', '#54301f', rand());
    dot(x, 0, base, 20, 92);
    dot(x, 0, darker(base, 0.55), 1, 92);
    dot(x + 1, 0, lighter(base, 0.12), 1, 92);
    for (let i = 0; i < 9; i++) dot(x + 3 + Math.floor(rand() * 13), Math.floor(rand() * 88), darker(base, 0.25), 1, 3 + Math.floor(rand() * 9));
  }
  dot(0, 66, '#8a5230', 480, 2);
  dot(0, 68, '#33191a', 480, 1);

  // 밤 창문
  const win = (x) => {
    dot(x, 24, INK, 62, 42);
    dot(x + 1, 25, '#9a6238', 60, 40);
    dot(x + 4, 28, '#1b2a4a', 54, 34);
    dot(x + 4, 46, '#22395c', 54, 16);
    for (let i = 0; i < 9; i++) dot(x + 6 + Math.floor(rand() * 50), 29 + Math.floor(rand() * 14), '#a9c4d8');
    let bx = x + 4;
    while (bx < x + 52) {
      const bh = 7 + Math.floor(rand() * 13);
      dot(bx, 62 - bh, '#131a30', 8, bh);
      for (let yy = 64 - bh; yy < 60; yy += 4) if (rand() > 0.4) dot(bx + 2 + 3 * Math.floor(rand() * 2), yy, '#f2b04a', 1, 2);
      bx += 9;
    }
    dot(x + 30, 28, '#9a6238', 2, 34);
    dot(x + 4, 44, '#9a6238', 54, 2);
    dot(x - 2, 64, '#b97a48', 66, 3);
    dot(x - 2, 67, INK, 66, 1);
  };
  win(394);
  win(206);

  // 병과 접시를 둔 선반
  for (const x of [148, 312]) {
    dot(x, 52, '#a8683a', 44, 3);
    dot(x, 55, INK, 44, 1);
    for (let i = 0; i < 5; i++) {
      const c = ['#7d9a4a', '#b5452f', '#d9a03a', '#4a7f8a', '#c9b28a'][Math.floor(rand() * 5)];
      const bx = x + 3 + i * 8;
      dot(bx, 41, darker(c, 0.5), 6, 11);
      dot(bx + 1, 42, c, 4, 10);
      dot(bx + 1, 43, lighter(c, 0.5), 1, 6);
      dot(bx + 2, 38, darker(c, 0.3), 2, 4);
    }
  }

  // 조리실 바닥 타일
  for (let y = 104; y < 270; y += 16) {
    for (let x = 0; x < 480; x += 16) {
      const c = mix('#40272a', '#331f26', rand());
      dot(x, y, c, 16, 16);
      dot(x, y, '#1f1219', 16, 1);
      dot(x, y, '#1f1219', 1, 16);
      dot(x + 1, y + 1, lighter(c, 0.1), 14, 1);
    }
  }

  // 등불 빛: 단계가 보이는 디더
  const light = (cx, cy, rx, ry, power) => {
    for (let y = 0; y < 270; y++) {
      for (let x = Math.max(0, cx - rx); x < Math.min(480, cx + rx); x++) {
        const d = 1 - Math.hypot((x - cx) / rx, (y - cy) / ry);
        if (d <= 0) continue;
        const step = Math.floor(d * 5 + dither(x, y)) / 5;
        if (step > 0) dot(x, y, `rgba(255,176,84,${(step * power).toFixed(3)})`);
      }
    }
  };
  light(98, 48, 120, 64, 0.5);
  light(292, 40, 110, 58, 0.34);
  light(205, 170, 190, 120, 0.16);

  // 계산대
  dot(0, 91, INK, 480, 13);
  dot(0, 92, '#e0a05c', 480, 2);
  dot(0, 94, '#b06c3b', 480, 4);
  dot(0, 98, '#7d4629', 480, 5);
  for (let x = 0; x < 480; x += 48) { dot(x, 94, '#7d4629', 1, 4); dot(x + 14, 95, '#c98048', 18, 1); }

  // 매달린 등
  for (const x of [34, 292, 384]) {
    dot(x, 0, INK, 1, 20);
    dot(x - 3, 19, INK, 7, 2);
    for (let i = 0; i < 5; i++) dot(x - 4 - i, 21 + i, i ? '#b5452f' : INK, 9 + i * 2, 1);
    dot(x - 6, 21 + 2, '#e8784a', 3, 1);
    dot(x - 8, 26, INK, 17, 1);
    dot(x - 4, 27, '#fff0b0', 9, 2);
    dot(x - 2, 29, '#ffc85a', 5, 1);
  }

  // 어두운 주변부
  for (let y = 0; y < 270; y++) {
    for (let x = 0; x < 480; x++) {
      const d = Math.hypot((x - 220) / 300, (y - 110) / 200) - 0.5;
      const step = Math.floor(d * 6 + dither(x, y)) / 6;
      if (step > 0) dot(x, y, `rgba(16,7,20,${Math.min(0.75, step * 1.1).toFixed(3)})`);
    }
  }
  g.globalAlpha = 1;
  return node;
}

// 손님 위로 덮는 가장자리 그늘 480×74
function shade() {
  const { node, dot } = canvas(480, 74);
  for (let y = 0; y < 74; y++) {
    for (let x = 0; x < 480; x++) {
      const d = Math.max((60 - x) / 60, (x - 250) / 230) * 0.7;
      const step = Math.floor(d * 5 + dither(x, y)) / 5;
      if (step > 0) dot(x, y, `rgba(16,7,20,${(step * 0.7).toFixed(3)})`);
    }
  }
  return node;
}

// 화면 밖 여백에 까는 널판
function plank() {
  const { node, dot } = canvas(32, 32);
  const rand = noise(3);
  for (let y = 0; y < 32; y += 8) {
    dot(0, y, '#1f1218', 32, 8);
    dot(0, y, '#130a10', 32, 1);
    dot((y * 3) % 32, y, '#130a10', 1, 8);
    for (let i = 0; i < 3; i++) dot(Math.floor(rand() * 24), y + 2 + i * 2, '#281820', 7, 1);
  }
  return node;
}

// 그릴 불꽃: 48×7 두 장면
function fire() {
  const { node, dot } = canvas(96, 7);
  const rows = [[2, 3, 5, 7, 4, 2, 4, 6, 7, 4, 3, 2], [3, 5, 3, 4, 6, 4, 2, 5, 4, 6, 2, 3]];
  rows.forEach((heights, f) => heights.forEach((h, i) => {
    const x = f * 48 + i * 4;
    dot(x, 7 - h, '#e0521a', 3, h);
    dot(x, 7 - Math.ceil(h * 0.7), '#f7a531', 2, Math.ceil(h * 0.7));
    dot(x + 1, 6, '#fff0a0', 1, 1);
  }));
  return node;
}

// 조립대 도마 84×14
function plate() {
  const { node, dot } = canvas(84, 14);
  dot(2, 0, INK, 80, 14);
  dot(0, 2, INK, 84, 10);
  dot(2, 1, '#f0c383', 80, 2);
  dot(1, 3, '#d99a58', 82, 4);
  dot(1, 7, '#a8683a', 82, 5);
  dot(2, 12, '#7d4629', 80, 1);
  for (const x of [10, 36, 58]) dot(x, 4, '#c4854a', 14, 1);
  return node;
}

const root = document.documentElement;
const setVar = (name, url) => root.style.setProperty(`--${name}`, `url("${url}")`);
// 배율이 정수가 아니면 9조각 사이에 실금이 보인다. 뒤에 같은 색을 깔아 가린다.
const setFill = (name, color) => root.style.setProperty(`--${name}-fill`, color);

// 아트의 24×24 그림이 있으면 바꿔 끼운다. 없으면 위에서 찍은 것을 그대로 쓴다.
function useArt(file, onLoad) {
  const url = new URL(`../../assets/img/ui/${file}`, import.meta.url).href;
  const img = new Image();
  img.onload = () => onLoad(img, url);
  img.src = url;
}

export function installPixels() {
  for (const [name, spec] of Object.entries(FRAMES)) {
    setVar(name, frame(spec).toDataURL());
    setFill(name, spec.fill);
  }
  for (const [name, make] of Object.entries({ shop, shade, plank, fire, plate })) setVar(name, make().toDataURL());

  useArt('panel.png', (img, url) => {
    setVar('panel', url);
    // 안쪽이 어두운 판이면 글자를 밝게 한다.
    const { g } = canvas(24, 24);
    g.drawImage(img, 0, 0);
    const [r, gr, b, a] = g.getImageData(12, 12, 1, 1).data;
    setFill('panel', `rgba(${r},${gr},${b},${a / 255})`);
    root.classList.toggle('dark-panel', a > 0 && r * 0.3 + gr * 0.6 + b * 0.1 < 120);
  });
  useArt('button.png', (img, url) => {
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
