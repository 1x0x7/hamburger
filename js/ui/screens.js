// 영업 전, 정산, 상점, 트럭 도착 화면.
import { el, button, update, won, minus, stars } from './dom.js';
import { sprite, color } from './sprites.js';
import { BALANCE } from '../data/balance.js';

export function createScreens(ctx) {
  const { names, act } = ctx;
  const root = el('div', 'screens');
  const panel = el('div', 'screen');
  const truckBox = el('div', 'truck');
  truckBox.hidden = true;
  root.append(panel, truckBox);

  let view = 'summary'; // closed일 때 summary | shop
  let tab = 'stock';
  let ordered = {}; // 내일 올 수량. state에는 없고 저장 데이터의 pending에 있다.
  let truckTimer;

  const box = (children) => {
    const node = el('div', 'panel');
    node.append(...children);
    return node;
  };

  function ready(s) {
    return [
      el('div', 'sign', '햄버거 가게'),
      box([
        el('p', 'today', `${s.day}일차`),
        el('p', '', `가진 돈 ${won(s.money)}`),
        stars(s.stars, BALANCE.release.maxStars),
        button('영업 시작', 'btn big', () => act('startDay', {}, 'click')),
      ]),
    ];
  }

  function summary(s) {
    const r = s.summary ?? { sales: 0, tips: 0, refunds: 0, debtPaid: 0, served: 0, left: 0 };
    const table = el('dl');
    const row = (label, value) => table.append(el('dt', '', label), el('dd', '', value));
    row('응대한 손님', `${r.served}명`);
    row('떠난 손님', `${r.left}명`);
    row('매출', won(r.sales));
    row('팁', won(r.tips));
    row('환불', minus(r.refunds));
    row('외상 갚음', minus(r.debtPaid));
    row('남은 돈', won(s.money));
    return box([
      el('h2', '', `${s.day}일차 정산`),
      table,
      button('상점으로', 'btn big', () => { view = 'shop'; ctx.play('click'); }),
    ]);
  }

  // 원래 크기로만 그려 도트 굵기를 맞춘다. 큰 그림은 칸에 맞게 잘라 보여준다.
  function shopIcon({ id, type }) {
    const crop = (path, w, h, cls = '') => {
      const node = el('span', `icon ${cls}`);
      node.append(sprite(path, { w, h, bg: color(id) }));
      return node;
    };
    if (type === 'menu') return crop(`burger/${id.slice(5)}.png`, 64, 64);
    if (id === 'machine_drink') return crop('station/drink.png', 48, 64);
    if (id === 'upgrade_grill') return crop('station/grill.png', 112, 64);
    if (type === 'side') return sprite(`side/${id}.png`, { w: 48, h: 32, bg: color(id) });
    if (id.startsWith('patty_')) return sprite(`patty/${id}_raw.png`, { w: 48, h: 32, bg: color('raw') });
    if (type === 'ingredient') return sprite(`ing/${id}.png`, { w: 48, h: 32, bg: color(id) });
    return id === 'decor_sign' ? crop(`decor/${id}.png`, 64, 24, 'wide') : crop(`decor/${id}.png`, 24, 40);
  }

  function shopCard(s, item) {
    const stockable = item.type === 'ingredient' || item.type === 'side';
    const locked = !item.owned && item.starReq > s.stars;
    const card = el('div', `card${locked ? ' locked' : ''}`);
    const icon = shopIcon(item);
    const info = el('div', 'info');
    info.append(el('b', '', names.shopItem(item)));
    const note = locked ? `★${item.starReq}부터`
      : stockable ? `${won(item.price)} · ${s.stock[item.id] ?? 0}개${ordered[item.id] ? `+${ordered[item.id]}` : ''}`
      : item.owned ? '' : won(item.price);
    info.append(el('small', '', note));
    card.append(icon, info);
    const buy = (qty) => act('buy', { id: item.id, qty }, 'coin');
    if (stockable) card.append(button('+5', 'btn', () => buy(5)));
    else if (item.owned) card.append(el('span', 'owned', '보유'));
    else card.append(button('구매', 'btn', () => buy(1)));
    return card;
  }

  function shop(s) {
    const head = el('div', 'shop-head');
    head.append(el('h2', '', '상점'), el('span', 'money', won(s.money)));
    for (const [id, label] of [['stock', '재료'], ['store', '가게']]) {
      head.append(button(label, `btn tab${tab === id ? ' on' : ''}`, () => { tab = id; }));
    }
    const list = el('div', `shop-list ${tab}`);
    s.shop
      .filter((it) => (it.type === 'ingredient' || it.type === 'side') === (tab === 'stock'))
      .forEach((it) => list.append(shopCard(s, it)));
    const next = button('다음 날', 'btn big', () => {
      view = 'summary';
      act('nextDay', {}, 'click');
    });
    const foot = el('div', 'shop-foot');
    foot.append(el('p', 'note', '산 재료는 내일 아침 트럭으로 와요'), next);
    return [head, list, foot];
  }

  return {
    root,
    truck(items) {
      // 긴급 배달과 아침 배달 모두 화면을 막지 않고 지나간다.
      const list = Array.isArray(items) ? items.map((i) => [i.id, i.qty]) : Object.entries(items ?? {});
      const text = list.map(([id, qty]) => `${names.name(id)} +${qty}`).join(', ');
      truckBox.replaceChildren(
        sprite('station/truck.png', { w: 96, h: 48, bg: '#4f8fd0', label: '배달 트럭' }),
        el('span', '', text || '도착!'),
      );
      truckBox.hidden = false;
      truckBox.classList.remove('run');
      void truckBox.offsetWidth;
      truckBox.classList.add('run');
      clearTimeout(truckTimer);
      truckTimer = setTimeout(() => { truckBox.hidden = true; }, 3000);
    },
    render(s) {
      const mode = s.phase === 'ready' ? 'ready' : s.phase === 'closed' ? view : null;
      panel.hidden = !mode;
      if (!mode) { view = 'summary'; return; }
      panel.className = `screen ${mode}`;
      if (mode === 'shop') ordered = ctx.game.serialize().pending;
      const sig = [mode, tab, s.day, s.money, s.stars, s.summary,
        mode === 'shop' ? [s.stock, s.shop.map((i) => i.owned), ordered] : null];
      const scroll = panel.querySelector('.shop-list')?.scrollTop;
      update(panel, sig, () => ({ ready, summary, shop })[mode](s));
      const list = panel.querySelector('.shop-list');
      if (list && scroll) list.scrollTop = scroll;
    },
  };
}
