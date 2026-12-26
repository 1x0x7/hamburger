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
function mix(a, b, t) {
  const [p, q] = [rgb(a), rgb(b)];
  return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}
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

// 평평하게: 외곽선, 테두리 한 색, 안쪽 한 색. 음영은 아래·오른쪽 한 단계만 둔다.
const INK = '#2e1b1d';
const FRAMES = {
  panel: { rings: [[INK, INK], ['#9c6540', '#8a5736'], ['#9c6540', '#8a5736'], ['#9c6540', '#8a5736']], fill: '#f0dcb2' },
  btn: { rings: [[INK, INK], ['#f0b04a', '#d4923a']], fill: '#f0b04a' },
  'btn-gray': { rings: [[INK, INK], ['#94817a', '#7f6d68']], fill: '#94817a' },
  board: { rings: [[INK, INK], ['#6b4330', '#5c3828']], fill: '#6b4330' },
  cell: { rings: [[INK, INK], ['#5e3a2b', '#523225']], fill: '#5e3a2b', cut: 1 },
  'cell-empty': { rings: [[INK, INK], ['#74343a', '#662c32']], fill: '#74343a', cut: 1 },
  metal: { rings: [[INK, INK], ['#737885', '#646976'], ['#737885', '#646976']], fill: '#5f6471' },
  well: { rings: [[INK, INK]], fill: '#3a3440', cut: 1 },
  tray: { rings: [[INK, INK], ['#a84a48', '#96403f']], fill: '#a84a48' },
  paper: { rings: [[INK, INK], ['#fbf0d2', '#e6d6b0']], fill: '#fbf0d2', cut: 3 },
  'dark-skin': { rings: [[INK, INK]], fill: '#46302f', cut: 3 },
};

// ---------- 가게 배경 480×270 ----------
function shop() {
  const { node, dot } = canvas(480, 270);
  const rand = noise(7);

  // 나무 널벽
  for (let x = 0; x < 480; x += 20) {
    dot(x, 0, '#7a4c37', 20, 92);
    dot(x, 0, '#6e4331', 1, 92);
  }
  dot(0, 66, '#8a5a40', 480, 2);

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
      dot(bx, 42, c, 5, 10);
      dot(bx + 1, 38, c, 3, 4);
    }
  }

  // 조리실 바닥 타일
  for (let y = 104; y < 270; y += 16) {
    for (let x = 0; x < 480; x += 16) {
      dot(x, y, '#4a3234', 16, 16);
      dot(x, y, '#422b2e', 16, 1);
      dot(x, y, '#422b2e', 1, 16);
    }
  }

  // 계산대
  dot(0, 91, INK, 480, 13);
  dot(0, 92, '#b87a4a', 480, 6);
  dot(0, 98, '#a0683f', 480, 5);

  // 매달린 등
  for (const x of [34, 292, 384]) {
    dot(x, 0, INK, 1, 20);
    dot(x - 3, 19, INK, 7, 2);
    for (let i = 0; i < 5; i++) dot(x - 4 - i, 21 + i, i ? '#b5452f' : INK, 9 + i * 2, 1);
      dot(x - 8, 26, INK, 17, 1);
    dot(x - 4, 27, '#fff0b0', 9, 2);
    dot(x - 2, 29, '#ffc85a', 5, 1);
  }

  return node;
}

// 화면 밖 여백에 까는 널판
function plank() {
  const { node, dot } = canvas(32, 32);
  dot(0, 0, '#2e1f22', 32, 32);
  for (let y = 0; y < 32; y += 8) {
    dot(0, y, '#281a1d', 32, 1);
    dot((y * 3) % 32, y, '#281a1d', 1, 8);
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
  dot(1, 2, '#c98f58', 82, 6);
  dot(2, 1, '#c98f58', 80, 1);
  dot(1, 8, '#b57d4a', 82, 4);
  dot(2, 12, '#b57d4a', 80, 1);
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
  for (const [name, make] of Object.entries({ shop, plank, fire, plate })) setVar(name, make().toDataURL());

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
