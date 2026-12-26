// 영업 전, 정산, 상점, 트럭 도착 화면.
import { el, button, update, won } from './dom.js';
import { sprite, color } from './sprites.js';

export function createScreens(ctx) {
  const { names, act } = ctx;
  const root = el('div', 'screens');
  const panel = el('div', 'screen');
  const truckBox = el('div', 'truck');
  truckBox.hidden = true;
  root.append(panel, truckBox);

  let view = 'summary'; // closed일 때 summary | shop
  let tab = 'stock';
  const ordered = {}; // 이번에 주문한 수량(표시용, state에는 없음)
  let truckTimer;

  function ready(s) {
    return [
      el('h1', '', '햄버거 가게'),
      el('p', '', `${s.day}일차 · ${won(s.money)} · ${'★'.repeat(s.stars)}`),
      button('영업 시작', 'btn big', () => act('startDay', {}, 'click')),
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
    row('환불', `-${won(r.refunds)}`);
    row('외상 갚음', `-${won(r.debtPaid)}`);
    row('남은 돈', won(s.money));
    return [
      el('h2', '', `${s.day}일차 정산`),
      table,
      button('상점으로', 'btn big', () => { view = 'shop'; ctx.play('click'); }),
    ];
  }

  function shopCard(s, item) {
    const stockable = item.type === 'ingredient' || item.type === 'side';
    const card = el('div', `card${item.starReq > s.stars ? ' locked' : ''}`);
    const icon = item.type === 'menu'
      ? sprite(`burger/${item.id.slice(5)}.png`, { w: 24, h: 24, bg: color('bun_top') })
      : sprite(item.type === 'side' ? `side/${item.id}.png` : `ing/${item.id}.png`, { w: 24, h: 12, bg: color(item.id) });
    const info = el('div', 'info');
    info.append(el('b', '', names.shopItem(item)));
    const note = item.starReq > s.stars ? `★${item.starReq}부터`
      : stockable ? `${won(item.price)} · 재고 ${s.stock[item.id] ?? 0}${ordered[item.id] ? ` (+${ordered[item.id]})` : ''}`
      : item.owned ? '' : won(item.price);
    info.append(el('small', '', note));
    card.append(icon, info);
    const buy = (qty) => {
      if (act('buy', { id: item.id, qty }, 'coin').ok && stockable) ordered[item.id] = (ordered[item.id] ?? 0) + qty;
    };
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
    const list = el('div', 'shop-list');
    s.shop
      .filter((it) => (it.type === 'ingredient' || it.type === 'side') === (tab === 'stock'))
      .forEach((it) => list.append(shopCard(s, it)));
    const next = button('다음 날 ▶', 'btn big', () => {
      view = 'summary';
      Object.keys(ordered).forEach((k) => delete ordered[k]);
      act('nextDay', {}, 'click');
    });
    return [head, list, el('p', 'note', '산 재료는 내일 아침 트럭으로 와요'), next];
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
      const sig = [mode, tab, s.day, s.money, s.stars, s.summary,
        mode === 'shop' ? [s.stock, s.shop.map((i) => i.owned), ordered] : null];
      const scroll = panel.querySelector('.shop-list')?.scrollTop;
      update(panel, sig, () => ({ ready, summary, shop })[mode](s));
      const list = panel.querySelector('.shop-list');
      if (list && scroll) list.scrollTop = scroll;
    },
  };
}
