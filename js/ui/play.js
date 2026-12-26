// 영업 화면: 손님 줄, 주문 창, 조리대, 트레이, 배달.
import { el, button, place, update, won, clock, stars } from './dom.js';
import { sprite, color } from './sprites.js';
import { BALANCE } from '../data/balance.js';
import { BURGERS } from '../data/menu.js';

const BREAD = ['bun_bottom', 'bun_top'];
const PATTIES = ['patty_beef', 'patty_chicken', 'patty_shrimp'];
const ADDABLE = ['bun_bottom', 'bun_top', 'cheese', 'bacon', 'egg', 'lettuce', 'tomato', 'onion', 'pickle',
  'sauce_ketchup', 'sauce_mayo', 'sauce_mustard', 'sauce_bulgogi', 'sauce_bbq', 'sauce_chili'];
const DRINKS = ['cola', 'cider'];
const STEP = 5; // 재료 한 겹 높이

export function createPlayView(ctx) {
  const { names, act, toast } = ctx;
  const root = el('div', 'play');
  const zone = (cls, x, y, w, h) => {
    const node = place(el('div', cls), x, y, w, h);
    root.append(node);
    return node;
  };

  zone('shade', 0, 18, 480, 74);
  const hud = zone('hud', 0, 0, 480, 18);
  const hudText = el('div', 'hud-text');
  const mute = button('', 'mute', () => ctx.toggleMute());
  hud.append(hudText, mute);

  const queue = zone('queue', 0, 18, 370, 86);
  const orderBox = zone('order-window panel', 134, 19, 238, 84);
  const deliveryBox = zone('delivery-box panel', 374, 34, 104, 68);

  const grill = zone('grill', 2, 106, 154, 66);
  const bins = zone('bins', 2, 174, 154, 34);
  const toaster = zone('station toaster', 2, 210, 154, 58);
  toaster.dataset.drop = 'toaster';

  const assembly = zone('assembly', 158, 106, 98, 126);
  assembly.dataset.drop = 'assembly';
  const plateBtn = button('담기', 'btn plate-btn', () => act('plate', {}, 'drop'));
  root.append(place(plateBtn, 158, 234, 98, 34));

  const tray = zone('tray', 258, 106, 72, 108);
  tray.dataset.drop = 'tray';
  const trash = zone('trash', 258, 216, 72, 52);
  trash.dataset.drop = 'trash';
  trash.append(sprite('station/trash.png', { w: 32, h: 32, bg: '#59606e' }), el('b', '', '버리기'));

  const shelf = zone('shelf', 332, 106, 146, 101);
  const drinks = zone('drinks', 332, 209, 146, 59);

  const bubbles = zone('bubbles', 0, 0, 480, 270);
  const dialog = zone('dialog panel', 130, 80, 220, 110);
  dialog.hidden = true;

  let openOrder = null; // 'customer' | 'delivery' | null
  let openId = null;
  let buying = null;
  const pattyDone = []; // pattyStage로 받은 현재 면 익힘
  const sides = []; // 슬롯의 면이 바뀌면 익힘 표시를 되돌린다
  const animals = new Map();

  const ing = (id, toasted, w = 48, h = 16) => {
    if (PATTIES.includes(id)) return sprite(`patty/${id}_perfect.png`, { w, h, bg: color('perfect'), label: names.name(id), cls: 'layer patty-layer' });
    const file = toasted ? `${id}_toasted` : id;
    return sprite(`ing/${file}.png`, {
      w, h, bg: color(toasted ? 'toasted' : id), label: (toasted ? '구운 ' : '') + names.name(id), cls: `layer ${id}`,
    });
  };

  function layerNode(layer, w, h) {
    if (!layer.doneness) return ing(layer.id, layer.toasted, w, h);
    const [front, back] = layer.doneness;
    const node = sprite(`patty/${layer.id}_${back}.png`, {
      w, h, bg: color(back), label: `${names.name(front)}/${names.name(back)}`, cls: 'layer patty-layer',
    });
    node.title = names.name(layer.id);
    return node;
  }

  function burgerPicture(item, size) {
    const look = BURGERS[item.burger]?.fillings ?? [];
    const file = `burger/${item.burger}${item.toasted ? '_toasted' : ''}.png`;
    const node = sprite(file, { w: size, h: size, bg: 'transparent', cls: 'burger-pic' });
    // 그림이 없으면 재료를 쌓아 보여준다.
    ['bun_bottom', ...look, 'bun_top'].forEach((id, i, all) => {
      const layer = ing(id, item.toasted && BREAD.includes(id));
      layer.style.bottom = `${Math.max(0, Math.floor((60 - all.length * STEP) / 2)) + i * STEP}px`;
      node.append(layer);
    });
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
    if (kind === 'patty') return { kind, id: arg, ghost: () => sprite(`patty/${arg}_raw.png`, { w: 48, h: 24, bg: color('raw') }) };
    if (kind === 'ing') return { kind, id: arg, ghost: () => ing(arg) };
    if (kind === 'toasted') return s.toaster[arg === 'bun_bottom' ? 'bottom' : 'top'] ? { kind, id: arg, ghost: () => ing(arg, true) } : null;
    if (kind === 'grill') {
      const g = s.grill[+arg];
      return g && { kind, slot: +arg, ghost: () => sprite(`patty/${g.patty}_${pattyDone[+arg] ?? 'raw'}.png`, { w: 48, h: 24, bg: color(pattyDone[+arg] ?? 'raw') }) };
    }
    if (kind === 'stack') return s.assembly.length ? { kind, ghost: stackNode } : null;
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
    if (p.kind === 'stack') return toast('담기를 누르면 트레이로 가요');
  }

  function placePatty(slot, id) {
    const s = ctx.state();
    if (s.stock[id] !== undefined && !(s.stock[id] > 0)) return askBuy(id);
    const res = act('grillPlace', { slot, patty: id }, 'drop');
    if (res.ok) pattyDone[slot] = 'raw';
  }

  function drop(p, target) {
    const [to, arg] = target.split(':');
    if (p.kind === 'patty' && to === 'slot') return placePatty(+arg, p.id);
    if (p.kind === 'grill' && to === 'assembly') return act('grillTake', { slot: p.slot }, 'drop');
    if (p.kind === 'grill' && to === 'trash') return act('grillDiscard', { slot: p.slot }, 'drop');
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
    if (p.kind === 'drink' && to === 'tray' && ctx.state().drink?.full) return act('drinkTake', {}, 'drop');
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
    place(node, x, y, 150, 'auto');
    node.style.height = '';
    bubbles.append(node);
    setTimeout(() => node.remove(), 2200);
  }

  function leaver(animal, mood) {
    const node = el('div', 'leaver');
    node.append(sprite(`customer/${animal}_${mood}.png`, { w: 64, h: 64, bg: color(animal), label: names.name(animal) }));
    place(node, 2, 21, 64, 64);
    bubbles.append(node);
    setTimeout(() => node.remove(), 1600);
  }

  function leave(id, text, mood) {
    const animal = animals.get(id);
    if (!animal) return;
    leaver(animal, mood);
    bubble(4, 80, text, 'sad');
  }

  function served(orderId, text, result, sub) {
    const bad = result === 'wrong' || result === 'normal';
    const animal = animals.get(orderId);
    if (animal) {
      leaver(animal, bad ? 'sad' : 'happy');
      bubble(4, 80, text, bad ? 'sad' : 'happy', sub);
    } else {
      bubble(322, 98, text, bad ? 'sad' : 'happy', sub);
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
        node.append(el('span', 'face'));
        if (i === 0) {
          node.append(el('div', 'hearts'));
          node.dataset.drop = 'serve:customer';
          node.addEventListener('click', () => {
            openOrder = openOrder === 'customer' ? null : 'customer';
            openId = c.id;
            ctx.play('click');
          });
        }
        place(node, i === 0 ? 66 : 132 + (i - 1) * 44, i === 0 ? 3 : 10, 64, i === 0 ? 83 : 64);
        node.style.zIndex = String(10 - i);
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
    if (!openOrder) return;
    orderBox.dataset.drop = `serve:${openOrder}`;
    update(orderBox, [openOrder, target.id, target.order], () => {
      const items = el('div', 'order-items');
      target.order.items.forEach((item) => items.append(itemLine(item)));
      const actions = el('div', 'order-actions');
      actions.append(button(openOrder === 'delivery' ? '배달하기' : '서빙', 'btn', () => serve(target.order.id)));
      if (openOrder === 'customer') {
        actions.append(button('보내기', 'btn gray', () => {
          ctx.dismissed = true;
          act('dismiss', {}, 'click');
          ctx.dismissed = false;
        }));
      }
      actions.append(button('닫기', 'btn gray', () => { openOrder = null; }));
      return [items, el('div', 'price', won(target.order.price)), actions];
    });
  }

  function renderDelivery(s) {
    const d = s.delivery;
    deliveryBox.hidden = !d;
    if (!d) return;
    deliveryBox.dataset.drop = 'serve:delivery';
    update(deliveryBox, [d.id, d.accepted], () => {
      const count = d.order.items.length;
      const title = el('b');
      const info = el('span', '', `${count}개 · ${won(d.order.price)}`);
      const row = el('div', 'row');
      if (d.accepted) {
        row.append(button('주문 보기', 'btn', () => {
          openOrder = openOrder === 'delivery' ? null : 'delivery';
          openId = d.id;
        }));
      } else {
        row.append(
          button('수락', 'btn', () => {
            if (act('acceptDelivery', {}, 'click').ok) { openOrder = 'delivery'; openId = d.id; }
          }),
          button('거절', 'btn gray', () => act('declineDelivery', {}, 'click')),
        );
      }
      return [title, info, row];
    });
    deliveryBox.querySelector('b').textContent = `${d.accepted ? '배달' : '배달 주문!'} ${clock(d.timeLeft)}`;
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
    update(grill, s.grill.map((g, i) => g && [g.patty, g.side, pattyDone[i], g.sides]).concat(s.grill.length), () =>
      s.grill.map((g, i) => {
        const node = el('div', `slot${g ? ' on' : ''}`);
        node.dataset.drop = `slot:${i}`;
        if (!g) {
          node.append(el('span', 'hint', '빈 자리'));
          return node;
        }
        node.dataset.drag = `grill:${i}`;
        const done = pattyDone[i] ?? 'raw';
        const patty = sprite(`patty/${g.patty}_${done}.png`, { w: 48, h: 24, bg: color(done), label: names.name(done), cls: 'patty' });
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
        const label = g.side === 0 ? '뒤집기' : `앞 ${names.name(g.sides[0])}`;
        node.append(patty, gauge, el('span', 'hint', label));
        return node;
      }));
    s.grill.forEach((g, i) => {
      const needle = grill.children[i]?.querySelector('s');
      if (g && needle) needle.style.left = `${Math.min(100, (g.progress / total) * 100)}%`;
    });
  }

  const unlocked = (s, id) => (s.stock[id] ?? 0) > 0 || s.shop.some((it) => it.id === id && it.owned);
  const owns = (s, id) => s.shop.some((it) => it.id === id && it.owned);

  const incomingText = (s, id) => {
    const list = s.incoming.filter((e) => e.id === id);
    return list.length ? `${Math.ceil(Math.min(...list.map((e) => e.timeLeft)) / 1000)}초` : '';
  };

  function renderBins(s) {
    const list = PATTIES.filter((id) => unlocked(s, id));
    update(bins, list.map((id) => [id, s.stock[id], incomingText(s, id)]), () =>
      list.map((id) => {
        const node = el('div', `bin${s.stock[id] > 0 ? '' : ' empty'}`);
        node.dataset.drag = `patty:${id}`;
        node.append(
          sprite(`patty/${id}_raw.png`, { w: 48, h: 24, bg: color('raw') }),
          el('b', '', s.stock[id] > 0 ? `${names.name(id)} ${s.stock[id]}` : incomingText(s, id) || '긴급 주문'),
        );
        return node;
      }));
  }

  function renderToaster(s) {
    const t = s.toaster;
    update(toaster, [t.status, t.bottom, t.top], () => {
      const pic = sprite('station/toaster.png', { w: 48, h: 48, bg: '#b9c0cc', label: '토스터' });
      const body = el('div', 'toaster-body');
      if (t.status === 'ready') {
        for (const [id, has] of [['bun_bottom', t.bottom], ['bun_top', t.top]]) {
          if (!has) continue;
          const bun = el('div', 'toasted-bun');
          bun.dataset.drag = `toasted:${id}`;
          bun.append(ing(id, true));
          body.append(bun);
        }
      } else if (t.status === 'toasting') {
        const bar = el('div', 'bar');
        bar.append(el('i'));
        body.append(el('span', '', '굽는 중…'), bar);
      } else {
        body.append(button('빵 굽기', 'btn wide', () => act('toastStart', {}, 'click')));
      }
      return [pic, body];
    });
    const bar = toaster.querySelector('.bar i');
    if (bar) bar.style.width = `${Math.min(100, (t.progress / BALANCE.toastTime) * 100)}%`;
  }

  function stackNode() {
    const layers = ctx.state().assembly;
    const node = el('div', 'stack');
    layers.forEach((layer, i) => {
      const n = layerNode(layer, 48, 16);
      n.style.bottom = `${i * STEP}px`;
      node.append(n);
    });
    node.style.height = `${(layers.length - 1) * STEP + 16}px`;
    return node;
  }

  function renderAssembly(s) {
    update(assembly, s.assembly, () => {
      if (!s.assembly.length) return el('span', 'hint', '조립대\n빵부터 쌓아요');
      const stack = stackNode();
      stack.dataset.drag = 'stack';
      return stack;
    });
    plateBtn.disabled = !s.assembly.length;
  }

  function trayPicture(item) {
    if (item.type === 'side') {
      return sprite(`side/${item.id}.png`, { w: 32, h: 32, bg: color(item.id), label: names.name(item.id) });
    }
    const node = el('div', 'mini');
    [...item.layers].reverse().forEach((l) => {
      const em = el('em');
      em.style.background = color(l.doneness ? l.doneness[1] : l.toasted ? 'toasted' : l.id);
      node.append(em);
    });
    return node;
  }

  function renderTray(s) {
    update(tray, s.tray, () => {
      const cells = [];
      for (let i = 0; i < 6; i++) {
        const node = el('div', 'tray-cell');
        if (s.tray[i]) {
          node.dataset.drag = `tray:${i}`;
          node.append(trayPicture(s.tray[i]));
        }
        cells.push(node);
      }
      return cells;
    });
  }

  function renderShelf(s) {
    const list = ADDABLE.filter((id) => unlocked(s, id));
    shelf.classList.toggle('dense', list.length > 9);
    update(shelf, list.map((id) => [id, s.stock[id] ?? 0, incomingText(s, id)]), () =>
      list.map((id) => {
        const n = s.stock[id] ?? 0;
        const node = el('div', `cell${n > 0 ? '' : ' empty'}`);
        node.dataset.drag = `ing:${id}`;
        node.append(
          sprite(`ing/${id}.png`, { w: 48, h: 16, bg: color(id) }),
          el('b', '', names.name(id).replace(' 소스', '')),
          el('small', '', incomingText(s, id) || (n > 0 ? String(n) : '긴급')),
        );
        return node;
      }));
  }

  function renderDrinks(s) {
    const open = owns(s, 'machine_drink');
    const list = open ? DRINKS.filter((id) => unlocked(s, id)) : [];
    update(drinks, [open, s.drink && [s.drink.id, s.drink.full], list.map((id) => [id, s.stock[id]])], () => {
      const machine = sprite('station/drink.png', { w: 48, h: 64, bg: '#3f6fb0', label: '음료' });
      if (!open) return [machine, el('span', 'locked', '음료 기계는 상점에서')];
      const nodes = list.map((id) => {
        const mine = s.drink?.id === id;
        const node = el('div', `drink-btn${mine && s.drink.full ? ' full' : ''}`);
        node.dataset.drag = `drink:${id}`;
        const cup = mine && s.drink.full ? 'ui/cup_full.png' : 'ui/cup_empty.png';
        node.append(sprite(cup, { w: 32, h: 32, bg: mine ? color(id) : '#dfe6ee' }));
        node.append(el('b', '', mine ? (s.drink.full ? '꺼내기' : '따르는 중') : `${names.name(id)} ${s.stock[id] ?? 0}`));
        if (mine && !s.drink.full) {
          const bar = el('div', 'bar');
          bar.append(el('i'));
          node.append(bar);
        }
        return node;
      });
      return [machine, ...nodes];
    });
    const bar = drinks.querySelector('.bar i');
    if (bar && s.drink) bar.style.width = `${Math.min(100, (s.drink.progress / BALANCE.drinkTime) * 100)}%`;
  }

  const money = (n) => {
    const node = el('span', 'money');
    node.append(sprite('ui/coin.png', { w: 16, h: 16, bg: '#f7c23c' }), won(n));
    return node;
  };

  function renderHud(s) {
    update(hudText, [s.day, Math.ceil(s.timeLeft / 1000), s.money, s.debt, s.stars, s.phase], () => [
      el('span', '', `${s.day}일차`),
      el('span', s.phase === 'open' && s.timeLeft <= 0 ? 'warn' : '', s.phase === 'open' && s.timeLeft <= 0 ? '영업 끝!' : clock(s.timeLeft)),
      money(s.money),
      stars(s.stars),
      s.debt > 0 ? el('span', 'warn', `외상 ${won(s.debt)}`) : null,
    ]);
    update(mute, ctx.muted(), () => el('span', '', ctx.muted() ? '소리 끔' : '소리 켬'));
  }

  return {
    root,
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
      renderQueue(s);
      renderDelivery(s);
      renderOrder(s);
      renderGrill(s);
      renderBins(s);
      renderToaster(s);
      renderAssembly(s);
      renderTray(s);
      renderShelf(s);
      renderDrinks(s);
    },
  };
}
