// 영업 화면: 손님 줄, 주문 창, 조리대, 트레이, 배달.
import { el, button, place, update, won, clock, stars } from './dom.js';
import { sprite, color, shadow, offset } from './sprites.js';
import { BALANCE } from '../data/balance.js';
import { BURGERS, SHOP } from '../data/menu.js';

const BREAD = ['bun_bottom', 'bun_top'];
const PATTIES = ['patty_beef', 'patty_chicken', 'patty_shrimp'];
const DRINKS = ['cola', 'cider'];

// 자리는 시안(claude/art preview_a·c)을 따른다. 논리 480×270.
const QUEUE_X = [148, 206, 259, 311, 362, 418];
const sold = new Set(SHOP.map((it) => it.id));
const BINS = ['bun_top', 'bun_bottom', 'patty_beef', 'cheese', 'lettuce', 'tomato'].filter((id) => sold.has(id));
const BOTTLES = ['sauce_ketchup', 'sauce_mayo', 'sauce_bulgogi'].filter((id) => sold.has(id));
const DECOR = { decor_plant: [138, 7, 24, 40], decor_sign: [312, 56, 64, 24] }; // [x, y, 너비, 높이]
const EVENING_MS = 60_000; // 남은 시간이 이보다 적으면 저녁

export function createPlayView(ctx) {
  const { names, act, toast } = ctx;
  const root = el('div', 'play');
  const zone = (cls, x, y, w, h) => {
    const node = place(el('div', cls), x, y, w, h);
    root.append(node);
    return node;
  };

  zone('bg day', 0, 0, 480, 270);
  zone('bg evening', 0, 0, 480, 270);
  const decor = zone('decor', 0, 0, 480, 270);

  const hudDay = zone('hud panel', 3, 3, 104, 26);
  const hudStars = zone('hud panel', 344, 3, 50, 26);
  const hudMoney = zone('hud panel', 395, 3, 82, 26);
  const closing = zone('closing', 190, 88, 130, 18);
  closing.textContent = '마감 · 배달 마무리 중';
  const debt = zone('debt', 395, 30, 82, 12);
  const mute = button('', 'mute panel', () => ctx.toggleMute());
  mute.append(el('span'));
  place(mute, 313, 3, 30, 26); // 시작·정산 화면에서도 눌리게 app.js가 맨 위에 붙인다

  const queue = zone('queue', 0, 56, 480, 80);
  const orderBox = zone('order-window panel', 3, 31, 118, 104);
  const deliveryBox = zone('delivery-box panel', 160, 3, 152, 48);

  const shade = (x, y, rx, ry) => root.append(shadow(x, y, rx, ry));
  const fixed = (path, x, y, w, h, bg) => {
    const node = sprite(path, { w, h, bg });
    root.append(place(node, x, y, w, h));
  };

  shade(36, 189, 25, 9);
  const toaster = zone('toaster', 8, 148, 50, 46);
  toaster.dataset.drop = 'toaster';
  toaster.dataset.drag = 'toaster';
  const toasted = zone('toasted', 54, 131, 46, 64);
  shade(112, 183, 14, 6);
  const trash = zone('trash', 94, 154, 40, 40);
  trash.dataset.drop = 'trash';
  trash.append(sprite('station/trash.png', { w: 32, h: 34, bg: '#7f8794' }));
  shade(68, 241, 62, 20);
  const grill = zone('grill', 3, 195, 134, 72);

  const assembly = zone('assembly', 143, 158, 144, 78);
  assembly.dataset.drop = 'assembly';
  shade(217, 224, 50, 16);
  fixed('station/counter.png', 168, 202, 96, 32, '#dc9450');
  const pile = zone('pile', 192, 101, 48, 128);
  pile.dataset.drop = 'assembly'; // 쌓인 버거 위에 놓아도 조립대다
  const tray = [zone('tray', 147, 158, 32, 108), zone('tray', 252, 158, 32, 108)];
  const mainBtn = button('담기', 'btn main-btn', () => {
    const s = ctx.state();
    if (s.assembly.length) return act('plate', {}, 'drop');
    if (s.queue[0]) return serve(s.queue[0].order.id);
    toast(s.delivery?.accepted ? '배달 창의 배달을 눌러 주세요' : '손님이 없어요');
  });
  root.append(place(mainBtn, 184, 236, 64, 32));

  const shelf = zone('shelf', 293, 157, 130, 112);
  shade(450, 232, 24, 12);
  const drinks = zone('drinks', 424, 176, 54, 92);

  const bubbles = zone('bubbles', 0, 0, 480, 270);
  const dialog = zone('dialog panel', 130, 80, 220, 110);
  dialog.hidden = true;

  let openOrder = null; // 'customer' | 'delivery' | null
  let openId = null;
  let page = 0;
  let buying = null;
  const pattyDone = []; // pattyStage로 받은 현재 면 익힘
  const sides = []; // 슬롯의 면이 바뀌면 익힘 표시를 되돌린다
  const animals = new Map();

  const ing = (id, toasted, w = 48, h = 32) => {
    if (PATTIES.includes(id)) return sprite(`patty/${id}_perfect.png`, { w, h, bg: color('perfect'), label: names.name(id), cls: 'layer' });
    const file = toasted ? `${id}_toasted` : id;
    return sprite(`ing/${file}.png`, {
      w, h, bg: color(toasted ? 'toasted' : id), label: (toasted ? '구운 ' : '') + names.name(id), cls: `layer ${id}`,
    });
  };

  function layerNode(layer) {
    if (!layer.doneness) return ing(layer.id, layer.toasted);
    const [front, back] = layer.doneness;
    return sprite(`patty/${layer.id}_${back}.png`, {
      w: 48, h: 32, bg: color(back), label: `${names.name(front)}/${names.name(back)}`, cls: 'layer',
    });
  }

  // 아래부터 쌓는다. 한 겹 높이는 ing/offsets.json을 따른다.
  function pileUp(node, layers, base) {
    let y = base;
    for (const [id, layer] of layers) {
      layer.style.bottom = `${y}px`;
      y += offset(id);
      node.append(layer);
    }
    return y - base;
  }

  function burgerPicture(item, size) {
    const look = BURGERS[item.burger]?.fillings ?? [];
    const file = `burger/${item.burger}${item.toasted ? '_toasted' : ''}.png`;
    const node = sprite(file, { w: size, h: size, bg: 'transparent', cls: 'burger-pic' });
    // 그림이 없으면 재료를 쌓아 보여준다.
    pileUp(node, ['bun_bottom', ...look, 'bun_top'].map((id) => [id, ing(id, item.toasted && BREAD.includes(id))]), 4);
    return node;
  }

  function itemLine(item) {
    if (item.side) {
      const node = el('div', 'order-item side');
      node.append(sprite(`side/${item.side}.png`, { w: 32, h: 32, bg: color(item.side) }), el('b', '', names.name(item.side)));
      return node;
    }
    const node = el('div', 'order-item');
    const text = el('div', 'order-text');
    text.append(el('b', '', names.burger(item.burger)));
    const noBun = item.remove.includes('bun');
    if (!noBun) text.append(el('span', item.toasted ? 'toasted' : '', names.bread(item.toasted)));
    item.add.forEach((id) => text.append(el('span', 'add', names.add(id))));
    item.remove.forEach((id) => text.append(el('span', 'remove', names.remove(id))));
    node.append(burgerPicture(item, 64), text);
    return node;
  }

  const serve = (orderId) => act('serve', { orderId });

  // ---------- 끌기 ----------
  function payload(key) {
    const [kind, arg] = key.split(':');
    const s = ctx.state();
    if (s.phase !== 'open') return null;
    if (kind === 'patty') return { kind, id: arg, ghost: () => sprite(`patty/${arg}_raw.png`, { w: 48, h: 32, bg: color('raw') }) };
    if (kind === 'ing') return { kind, id: arg, ghost: () => ing(arg) };
    if (kind === 'toasted') return s.toaster[arg === 'bun_bottom' ? 'bottom' : 'top'] ? { kind, id: arg, ghost: () => ing(arg, true) } : null;
    if (kind === 'grill') {
      const g = s.grill[+arg];
      return g && { kind, slot: +arg, ghost: () => sprite(`patty/${g.patty}_${pattyDone[+arg] ?? 'raw'}.png`, { w: 48, h: 32, bg: color(pattyDone[+arg] ?? 'raw') }) };
    }
    if (kind === 'toaster') {
      const id = !s.toaster.bottom || (s.toaster.top && s.assembly.length) ? 'bun_top' : 'bun_bottom';
      return { kind, id, ghost: () => (s.toaster.status === 'ready' ? ing(id, true) : el('span')) };
    }
    if (kind === 'stack') return s.assembly.length ? { kind, ghost: () => stackNode(s.assembly) } : null;
    if (kind === 'tray') {
      const item = s.tray[+arg];
      return item && { kind, index: +arg, ghost: () => trayPicture(item) };
    }
    if (kind === 'drink') {
      return { kind, id: arg, ghost: () => sprite('ui/cup_full.png', { w: 32, h: 32, bg: color(arg), label: names.name(arg) }) };
    }
    return null;
  }

  function tap(p) {
    const s = ctx.state();
    if (p.kind === 'toaster') {
      if (s.toaster.status === 'ready') return act('addIngredient', { id: p.id, toasted: true }, 'drop');
      if (s.toaster.status === 'empty') return act('toastStart', {}, 'click');
      return toast('굽는 중이에요');
    }
    if (p.kind === 'patty') {
      const slot = s.grill.indexOf(null);
      if (slot < 0) return toast('그릴이 가득 찼어요');
      return placePatty(slot, p.id);
    }
    if (p.kind === 'grill') {
      if (s.grill[p.slot]?.side === 0) return act('grillFlip', { slot: p.slot }, 'flip');
      return toast('끌어서 조립대로 꺼내세요');
    }
    if (p.kind === 'ing') {
      if (!(s.stock[p.id] > 0)) return askBuy(p.id);
      return act('addIngredient', { id: p.id }, 'drop');
    }
    if (p.kind === 'toasted') return act('addIngredient', { id: p.id, toasted: true }, 'drop');
    if (p.kind === 'drink') {
      if (s.drink?.id === p.id && s.drink.full) return act('drinkTake', {}, 'drop');
      if (!s.drink && !(s.stock[p.id] > 0)) return askBuy(p.id);
      if (!s.drink) return act('drinkStart', { id: p.id }, 'click');
      return toast(s.drink.full ? '컵을 먼저 옮기세요' : '따르는 중이에요');
    }
    if (p.kind === 'tray') return toast('손님이나 쓰레기통으로 끌어 주세요');
    if (p.kind === 'stack') return toast('담기를 누르면 접시로 가요');
  }

  function placePatty(slot, id) {
    const s = ctx.state();
    if (s.stock[id] !== undefined && !(s.stock[id] > 0)) return askBuy(id);
    const res = act('grillPlace', { slot, patty: id }, 'drop');
    if (res.ok) pattyDone[slot] = 'raw';
  }

  function drop(p, target) {
    let [to, arg] = target.split(':');
    // 접시 자리도 작업대 위다. 재료를 놓으면 조립대로 본다.
    if (to === 'tray' && !['stack', 'drink'].includes(p.kind)) to = 'assembly';
    if (p.kind === 'toaster') {
      if (ctx.state().toaster.status !== 'ready') return;
      if (to === 'assembly') tap(p);
      if (to === 'trash') act('trash', { target: 'toaster' }, 'drop');
      return;
    }
    if (p.kind === 'patty' && to === 'slot') return placePatty(+arg, p.id);
    if (p.kind === 'grill' && to === 'assembly') return act('grillTake', { slot: p.slot }, 'drop');
    if (p.kind === 'grill' && to === 'trash') return act('grillDiscard', { slot: p.slot }, 'drop');
    if (p.kind === 'toasted' && to === 'trash') return act('trash', { target: 'toaster' }, 'drop');
    if (p.kind === 'ing' && to === 'toaster' && BREAD.includes(p.id)) return act('toastStart', {}, 'click');
    if ((p.kind === 'ing' || p.kind === 'toasted') && to === 'assembly') return tap(p);
    if (p.kind === 'stack' && to === 'tray') return act('plate', {}, 'drop');
    if (p.kind === 'stack' && to === 'trash') return act('trash', { target: 'assembly' }, 'drop');
    if (p.kind === 'tray' && to === 'trash') return act('trash', { target: 'tray', index: p.index }, 'drop');
    if (p.kind === 'tray' && to === 'serve') {
      const s = ctx.state();
      const id = arg === 'delivery' ? s.delivery?.order.id : s.queue[0]?.order.id;
      if (id !== undefined) return serve(id);
    }
    if (p.kind === 'drink' && ['tray', 'assembly'].includes(to) && ctx.state().drink?.full) return act('drinkTake', {}, 'drop');
  }

  // ---------- 긴급 배달 ----------
  function askBuy(id) {
    buying = id;
    dialog.hidden = false;
    const row = el('div', 'row');
    for (const qty of [5, 10]) {
      row.append(button(`${qty}개`, 'btn', () => {
        if (act('emergencyBuy', { id, qty }, 'coin').ok) toast(`${names.name(id)} ${qty}개, ${BALANCE.emergency.delay / 1000}초 뒤 도착`);
        closeDialog();
      }));
    }
    row.append(button('취소', 'btn gray', closeDialog));
    dialog.replaceChildren(el('h3', '', `${names.name(id)} 긴급 배달`), el('p', '', `${BALANCE.emergency.delay / 1000}초 뒤 도착 · 값 ${BALANCE.emergency.priceRate}배`), row);
  }
  function closeDialog() {
    buying = null;
    dialog.hidden = true;
  }

  // ---------- 말풍선·퇴장 ----------
  function bubble(x, y, text, cls, sub) {
    const node = el('div', `bubble ${cls}`, text);
    if (sub) node.append(el('small', '', sub));
    place(node, x, y, 138, 'auto');
    node.style.height = '';
    bubbles.append(node);
    setTimeout(() => node.remove(), 2200);
  }

  function leaver(animal, mood) {
    const node = el('div', 'leaver');
    node.append(sprite(`customer/${animal}_${mood}.png`, { w: 64, h: 64, bg: color(animal), label: names.name(animal) }));
    place(node, 88, 68, 64, 64);
    bubbles.append(node);
    setTimeout(() => node.remove(), 1600);
  }

  function leave(id, text, mood) {
    const animal = animals.get(id);
    if (!animal) return;
    leaver(animal, mood);
    bubble(6, 40, text, 'sad');
  }

  function served(orderId, text, result, sub) {
    const bad = result === 'wrong' || result === 'normal';
    const animal = animals.get(orderId);
    if (animal) {
      leaver(animal, bad ? 'sad' : 'happy');
      bubble(6, 40, text, bad ? 'sad' : 'happy', sub);
    } else {
      bubble(162, 54, text, bad ? 'sad' : 'happy', sub);
    }
  }

  // ---------- 그리기 ----------
  // 버튼은 줄이 바뀔 때만 새로 만들고, 표정·하트는 안쪽만 바꾼다(탭이 씹히지 않게).
  function renderQueue(s) {
    update(queue, s.queue.map((c) => c.id), () =>
      s.queue.map((c, i) => {
        animals.set(c.id, c.animal);
        animals.set(c.order.id, c.animal);
        const node = el('button', `customer${i === 0 ? ' front' : ''}`);
        node.type = 'button';
        node.append(shadow(32, 71, 17, 6), el('span', 'face'));
        if (i === 0) {
          node.append(el('div', 'hearts'));
          node.dataset.drop = 'serve:customer';
          node.addEventListener('click', () => {
            openOrder = openOrder === 'customer' ? null : 'customer';
            openId = c.id;
            ctx.play('click');
          });
        }
        place(node, QUEUE_X[i], 0, i === 0 ? 74 : 64, 78); // 맨 앞은 하트 다섯 개 너비
        return node;
      }));
    s.queue.forEach((c, i) => {
      const node = queue.children[i];
      const ratio = c.patience / c.patienceMax;
      const mood = i > 0 ? 'wait' : ratio > 0.6 ? 'happy' : ratio > 0.3 ? 'wait' : 'angry';
      update(node.querySelector('.face'), mood, () =>
        sprite(`customer/${c.animal}_${mood}.png`, { w: 64, h: 64, bg: color(c.animal), label: names.name(c.animal) }));
      if (i > 0) return;
      const full = Math.ceil(ratio * 5);
      update(node.querySelector('.hearts'), full, () =>
        Array.from({ length: 5 }, (_, h) =>
          sprite('ui/heart.png', { w: 16, h: 16, bg: '#ef4565', cls: h < full ? '' : 'off' })));
    });
  }

  function renderOrder(s) {
    const target = openOrder === 'customer' ? s.queue[0] : openOrder === 'delivery' ? s.delivery : null;
    if (!target || target.id !== openId) openOrder = null;
    orderBox.hidden = !openOrder;
    if (!openOrder) { page = 0; return; }
    orderBox.dataset.drop = `serve:${openOrder}`;
    const { items, price } = target.order;
    // 손님 주문은 한 장, 배달은 품목마다 한 장씩 넘겨 본다.
    const pages = openOrder === 'delivery' ? items.map((item) => [item]) : [items];
    page %= pages.length;
    update(orderBox, [openOrder, target.id, page], () => {
      const act2 = openOrder === 'customer'
        ? button('보내기', 'btn gray small', () => {
          ctx.dismissed = true;
          act('dismiss', {}, 'click');
          ctx.dismissed = false;
        })
        : pages.length > 1 && button(`${page + 1}/${pages.length} ▶`, 'btn gray small', () => { page += 1; });
      return [
        ...pages[page].map(itemLine),
        el('div', 'price', won(price)),
        act2,
        button('×', 'close', () => { openOrder = null; }),
      ];
    });
  }

  function renderDelivery(s) {
    const d = s.delivery;
    deliveryBox.hidden = !d;
    if (!d) return;
    deliveryBox.dataset.drop = 'serve:delivery';
    update(deliveryBox, [d.id, d.accepted], () => {
      const text = el('div', 'delivery-text');
      text.append(el('b'), el('span', '', `${d.order.items.length}개`), el('span', '', won(d.order.price)));
      if (d.accepted) {
        return [text, button('주문', 'btn gray', () => {
          openOrder = openOrder === 'delivery' ? null : 'delivery';
          openId = d.id;
          page = 0;
        }), button('배달', 'btn', () => serve(d.order.id))];
      }
      return [
        text,
        button('수락', 'btn', () => {
          if (act('acceptDelivery', {}, 'click').ok) { openOrder = 'delivery'; openId = d.id; page = 0; }
        }),
        button('거절', 'btn gray', () => act('declineDelivery', {}, 'click')),
      ];
    });
    deliveryBox.querySelector('b').textContent = `배달 ${clock(d.timeLeft)}`;
  }

  function renderGrill(s) {
    s.grill.forEach((g, i) => {
      const side = g ? g.side : null;
      if (sides[i] !== side) {
        if (side === 1 || side === 0) pattyDone[i] = 'raw';
        sides[i] = side;
      }
    });
    // 마지막 '탐' 구간은 끝이 없어 2초만큼 그린다.
    const total = BALANCE.pattyStages.at(-2)[0] + 2000;
    const wide = s.grill.length > 2;
    update(grill, s.grill.map((g, i) => g && [g.patty, g.side, pattyDone[i], g.sides]).concat(s.grill.length), () => {
      const body = wide
        ? place(sprite('station/grill3.png', { w: 134, h: 64, bg: '#8494a6' }), -1, 0, 134, 64)
        : place(sprite('station/grill.png', { w: 112, h: 64, bg: '#8494a6' }), 7, 0, 112, 64);
      return [body, ...s.grill.map((g, i) => {
        const node = place(el('div', `slot${wide ? ' narrow' : ''}`), wide ? 1 + i * 43 : 13 + i * 51, 4, wide ? 43 : 50, 66);
        node.dataset.drop = `slot:${i}`;
        if (!g) return node;
        node.dataset.drag = `grill:${i}`;
        const done = pattyDone[i] ?? 'raw';
        const patty = sprite(`patty/${g.patty}_${done}.png`, { w: 48, h: 32, bg: color(done), label: names.name(done), cls: 'patty' });
        const gauge = el('div', 'gauge');
        let prev = 0;
        for (const [until, stage] of BALANCE.pattyStages) {
          const end = Math.min(until, total);
          const part = el('i', `z-${stage}`);
          part.style.width = `${((end - prev) / total) * 100}%`;
          prev = end;
          gauge.append(part);
        }
        gauge.append(el('s'));
        node.append(patty, gauge, el('span', 'hint', g.side === 0 ? '뒤집기' : `앞 ${names.name(g.sides[0])}`));
        return node;
      })];
    });
    s.grill.forEach((g, i) => {
      const needle = grill.querySelectorAll('.slot')[i]?.querySelector('s');
      if (g && needle) needle.style.left = `${Math.min(100, (g.progress / total) * 100)}%`;
    });
  }

  const unlocked = (s, id) => (s.stock[id] ?? 0) > 0 || s.shop.some((it) => it.id === id && it.owned);
  const owns = (s, id) => s.shop.some((it) => it.id === id && it.owned);

  const incomingText = (s, id) => {
    const list = s.incoming.filter((e) => e.id === id);
    return list.length ? `${Math.ceil(Math.min(...list.map((e) => e.timeLeft)) / 1000)}초` : '';
  };

  function stockLabel(s, id) {
    const n = s.stock[id] ?? 0;
    return el('small', n > 0 ? '' : 'none', incomingText(s, id) || (n > 0 ? String(n) : '긴급'));
  }

  // 자리는 고정하고, 아직 못 쓰는 재료 자리는 비워 둔다.
  function renderShelf(s) {
    const open = [...BINS, ...BOTTLES].filter((id) => unlocked(s, id));
    update(shelf, open.map((id) => [id, s.stock[id] ?? 0, incomingText(s, id)]), () =>
      open.flatMap((id) => {
        const sauce = BOTTLES.indexOf(id);
        const i = BINS.indexOf(id);
        const [x, y] = sauce >= 0 ? [3 + sauce * 42, 0] : [3 + (i % 3) * 42, 39 + Math.floor(i / 3) * 33];
        const node = place(el('div', `bin${sauce >= 0 ? ' bottle' : ''}${s.stock[id] > 0 ? '' : ' empty'}`), x, y, 40, sauce >= 0 ? 40 : 34);
        node.dataset.drag = `${PATTIES.includes(id) ? 'patty' : 'ing'}:${id}`;
        node.append(
          sprite(`bin/${id}.png`, sauce >= 0 ? { w: 24, h: 40, bg: color(id) } : { w: 40, h: 34, bg: color(PATTIES.includes(id) ? 'raw' : id) }),
          el('b', '', names.name(id).replace(' 소스', '').replace('소고기 ', '')),
          stockLabel(s, id),
        );
        return [sauce >= 0 ? shadow(x + 20, 35, 13, 5) : shadow(x + 21, y + 26, 21, 8), node];
      }));
  }

  function renderToaster(s) {
    const t = s.toaster;
    update(toaster, t.status, () => {
      const pic = place(sprite('station/toaster.png', { w: 48, h: 48, bg: '#38988a', label: '토스터' }), 4, 3, 48, 48);
      if (t.status !== 'toasting') return [pic, t.status === 'empty' ? el('b', '', '빵 굽기') : null];
      const bar = el('div', 'bar');
      bar.append(el('i'));
      return [pic, bar];
    });
    const bar = toaster.querySelector('.bar i');
    if (bar) bar.style.width = `${Math.min(100, (t.progress / BALANCE.toastTime) * 100)}%`;
    const ready = t.status === 'ready' ? [t.top && 'bun_top', t.bottom && 'bun_bottom'].filter(Boolean) : [];
    toasted.hidden = !ready.length;
    update(toasted, ready, () => ready.map((id) => {
      const bun = el('div', `toasted-bun ${id}`);
      bun.dataset.drag = `toasted:${id}`;
      bun.append(ing(id, true));
      return bun;
    }));
  }

  function stackNode(layers) {
    const node = el('div', 'stack');
    const top = pileUp(node, layers.map((layer) => [layer.id, layerNode(layer)]), 0);
    node.style.height = `${top + 22}px`;
    return node;
  }

  function renderAssembly(s) {
    update(pile, s.assembly, () => {
      if (!s.assembly.length) return null;
      const stack = stackNode(s.assembly);
      stack.dataset.drag = 'stack';
      return stack;
    });
    const label = ctx.guide ?? (s.assembly.length ? '담기' : '서빙');
    if (mainBtn.textContent !== label) mainBtn.textContent = label;
    mainBtn.disabled = !ctx.guide && !s.assembly.length && !s.tray.length;
  }

  function trayPicture(item) {
    if (item.type === 'burger') return stackNode(item.layers);
    return sprite(`side/${item.id}.png`, { w: 32, h: 32, bg: color(item.id), label: names.name(item.id) });
  }

  function renderTray(s) {
    tray.forEach((column, side) => update(column, s.tray, () =>
      [0, 1, 2].map((row) => {
        const i = row * 2 + side;
        const node = el('div', `tray-cell${s.tray[i] ? ' on' : ''}`);
        node.dataset.drop = 'tray';
        if (s.tray[i]) {
          node.dataset.drag = `tray:${i}`;
          node.append(s.tray[i].type === 'side' ? shadow(16, 28, 9, 4) : shadow(16, 24, 20, 7), trayPicture(s.tray[i]));
        }
        return node;
      })));
  }

  function renderDrinks(s) {
    const open = owns(s, 'machine_drink');
    const list = open ? DRINKS.filter((id) => unlocked(s, id)) : [];
    update(drinks, [open, s.drink && [s.drink.id, s.drink.full], list.map((id) => [id, s.stock[id], incomingText(s, id)])], () => {
      const machine = place(sprite('station/drink.png', { w: 48, h: 64, bg: '#e2504a', label: '음료' }), 2, 2, 48, 64);
      if (!open) {
        machine.classList.add('locked');
        return [machine, el('b', '', '상점에서')];
      }
      // 기계 전체가 버튼이다. 음료가 둘 이상이면 아래에 나눠 놓는다.
      const nodes = list.map((id, i) => {
        const mine = s.drink?.id === id;
        const node = el('div', `drink-btn${mine && s.drink.full ? ' full' : ''}`);
        if (list.length > 1) place(node, 0, 66 + i * 13, 54, 13);
        node.dataset.drag = `drink:${id}`;
        node.append(el('b', '', mine ? (s.drink.full ? '꺼내기' : '따르는 중') : names.name(id)));
        if (!mine) node.append(stockLabel(s, id));
        if (mine && !s.drink.full) {
          const bar = el('div', 'bar');
          bar.append(el('i'));
          node.append(bar);
        }
        return node;
      });
      const cup = s.drink && place(sprite(s.drink.full ? 'ui/cup_full.png' : 'ui/cup_empty.png', { w: 32, h: 32, bg: color(s.drink.id) }), 10, 24, 32, 32);
      return [machine, cup, ...nodes];
    });
    const bar = drinks.querySelector('.bar i');
    if (bar && s.drink) bar.style.width = `${Math.min(100, (s.drink.progress / BALANCE.drinkTime) * 100)}%`;
  }

  function renderDecor(s) {
    const mine = Object.keys(DECOR).filter((id) => owns(s, id));
    update(decor, mine, () => mine.map((id) => {
      const [x, y, w, h] = DECOR[id];
      return place(sprite(`decor/${id}.png`, { w, h }), x, y, w, h);
    }));
  }

  function renderHud(s) {
    const over = s.phase === 'open' && s.timeLeft <= 0;
    update(hudDay, [s.day, over || Math.ceil(s.timeLeft / 1000)], () => [
      el('span', '', `${s.day}일차`), el('span', 'hot', over ? '영업 끝!' : clock(s.timeLeft)),
    ]);
    update(hudStars, s.stars, () => stars(s.stars, BALANCE.release.maxStars));
    update(hudMoney, s.money, () => [
      sprite('ui/coin.png', { w: 16, h: 16, bg: '#f7c23c' }), el('span', '', Math.round(s.money).toLocaleString('ko-KR')),
    ]);
    closing.hidden = !(over && !s.queue.length && s.delivery?.accepted);
    debt.hidden = !(s.debt > 0);
    if (!debt.hidden) update(debt, s.debt, () => el('span', '', `외상 ${won(s.debt)}`));
    mute.classList.toggle('off', ctx.muted());
    mute.setAttribute('aria-label', ctx.muted() ? '소리 켜기' : '소리 끄기');
    ctx.stage.classList.toggle('evening', s.phase === 'closed' || (s.phase === 'open' && s.timeLeft <= EVENING_MS));
  }

  return {
    root,
    mute,
    payload,
    tap,
    drop,
    leave,
    served,
    pattyStage(slot, doneness) { pattyDone[slot] = doneness; },
    render(s) {
      if (s.phase !== 'open') {
        openOrder = null;
        if (buying) closeDialog();
        bubbles.replaceChildren();
      }
      renderHud(s);
      renderDecor(s);
      renderQueue(s);
      renderDelivery(s);
      renderOrder(s);
      renderGrill(s);
      renderToaster(s);
      renderAssembly(s);
      renderTray(s);
      renderShelf(s);
      renderDrinks(s);
    },
  };
}
