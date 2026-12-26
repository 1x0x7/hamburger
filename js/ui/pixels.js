// UI 그림 변수: 아트의 배경·창 틀·버튼을 CSS에 잇고, 규격에 없는 작은 판은 캔버스에 찍는다.
function canvas(w, h) {
  const node = document.createElement('canvas');
  node.width = w;
  node.height = h;
  const g = node.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = false;
  const dot = (x, y, c, dw = 1, dh = 1) => { g.fillStyle = c; g.fillRect(x, y, dw, dh); };
  return { node, g, dot, w, h };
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
const FRAMES = {
  board: { rings: [[INK, INK], ['#c08a5c', '#6c4030'], ['#8f5e40', '#7e5038']], fill: '#8f5e40' },
  metal: { rings: [[INK, INK], ['#b6c4c8', '#56647f'], ['#8494a6', '#6c7a90']], fill: '#8494a6' },
  paper: { rings: [[INK, INK], ['#fffbee', '#dcc098']], fill: '#fbf0d2', cut: 3 },
  'dark-skin': { rings: [[INK, INK], ['#6c4c4c', '#352024']], fill: '#4c3336', cut: 3 },
};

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

function loadArt(file, onLoad) {
  const url = new URL(`../../assets/img/${file}`, import.meta.url).href;
  return new Promise((done) => {
    const img = new Image();
    img.onload = () => { onLoad(img, url); done(); };
    img.onerror = done;
    img.src = url;
  });
}

const center = (g) => {
  const [r, gr, b, a] = g.getImageData(12, 12, 1, 1).data;
  return `rgba(${r},${gr},${b},${a / 255})`;
};

export function installPixels() {
  for (const [name, spec] of Object.entries(FRAMES)) {
    setVar(name, frame(spec).toDataURL());
    setFill(name, spec.fill);
  }
  const pictures = { plank: plank(), 'sound-on': speaker(true), 'sound-off': speaker(false) };
  for (const [name, node] of Object.entries(pictures)) setVar(name, node.toDataURL());

  const jobs = ['day', 'evening'].flatMap((mood) => [
    loadArt(`bg/shop_${mood}.png`, (img, url) => setVar(`shop-${mood}`, url)),
    loadArt(`ui/panel_${mood}.png`, (img, url) => {
      const { g } = canvas(24, 24);
      g.drawImage(img, 0, 0);
      setVar(`panel-${mood}`, url);
      setFill(`panel-${mood}`, center(g));
    }),
  ]);
  jobs.push(loadArt('ui/button.png', (img, url) => {
    const { node, g } = canvas(24, 24);
    g.drawImage(img, 0, 0);
    setVar('btn', url);
    setFill('btn', center(g));
    // 보조 버튼은 같은 그림의 색을 뺀 것
    const px = g.getImageData(0, 0, 24, 24);
    for (let i = 0; i < px.data.length; i += 4) {
      const grey = px.data[i] * 0.3 + px.data[i + 1] * 0.6 + px.data[i + 2] * 0.1;
      [1, 0.86, 0.8].forEach((k, c) => { px.data[i + c] = grey * k * 0.95; });
    }
    g.putImageData(px, 0, 0);
    setVar('btn-gray', node.toDataURL());
    setFill('btn-gray', center(g));
  }));
  return Promise.all(jobs);
}
