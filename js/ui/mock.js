// js/game이 없을 때 쓰는 흉내 API. 화면 확인용이라 규칙은 대강만 따른다. 통합 때 교체한다.
export const balance = { stages: [4000, 5000, 7000, 9000], toastMs: 4000, drinkMs: 3000 };

const RECIPES = {
  basic: ['patty_beef', 'sauce_ketchup'],
  cheese: ['patty_beef', 'cheese', 'sauce_ketchup'],
  veggie: ['sauce_mayo', 'patty_beef', 'tomato', 'lettuce'],
  bulgogi: ['sauce_mayo', 'patty_beef', 'sauce_bulgogi', 'lettuce'],
};
const BURGER_PRICE = { basic: 3000, cheese: 3500, veggie: 4000, bulgogi: 4500 };
const ANIMALS = ['rabbit', 'cat', 'dog', 'bear', 'fox', 'panda'];
const STAR_POINTS = [0, 12, 40, 90, 160];
const BASIC_STOCK = { bun_bottom: 20, bun_top: 20, patty_beef: 20, sauce_ketchup: 20, cheese: 10 };

const SHOP = [
  ['bun_bottom', 'ingredient', 200, 1], ['bun_top', 'ingredient', 200, 1], ['patty_beef', 'ingredient', 500, 1],
  ['cheese', 'ingredient', 300, 1], ['sauce_ketchup', 'ingredient', 100, 1],
  ['lettuce', 'ingredient', 200, 2], ['tomato', 'ingredient', 200, 2], ['onion', 'ingredient', 200, 2], ['pickle', 'ingredient', 200, 2],
  ['sauce_mayo', 'ingredient', 100, 2], ['sauce_bulgogi', 'ingredient', 150, 2], ['cola', 'side', 400, 2],
  ['menu_basic', 'menu', 0, 1], ['menu_cheese', 'menu', 0, 1], ['menu_veggie', 'menu', 8000, 2], ['menu_bulgogi', 'menu', 10000, 2],
  ['machine_drink', 'machine', 12000, 2], ['upgrade_grill', 'upgrade', 15000, 2], ['decor_plant', 'decor', 5000, 1],
];

export function createGame({ save = null, random = Math.random, params } = {}) {
  const listeners = new Set();
  const emit = (type, data = {}) => listeners.forEach((fn) => fn({ type, ...data }));
  const startStars = Math.min(2, Math.max(1, Number(params?.get('stars')) || 1));
  const dayMs = (Number(params?.get('day')) || 150) * 1000;

  const s = {
    phase: 'ready', day: 1, timeLeft: dayMs, money: 30000, debt: 0, stars: startStars, repPoints: STAR_POINTS[startStars - 1],
    queue: [], delivery: null, grill: [null, null],
    toaster: { status: 'empty', progress: 0, bottom: false, top: false }, drink: null,
    assembly: [], tray: [], stock: { ...BASIC_STOCK },
    shop: SHOP.map(([id, type, price, starReq]) => ({
      id, type, price, starReq,
      owned: (type === 'ingredient' && starReq === 1) || id === 'menu_basic' || id === 'menu_cheese',
    })),
    summary: null,
  };
  let pending = {}; // 다음 날 도착
  let rush = []; // 긴급 배달
  let nextId = 1;
  let arriveIn = 800;
  let deliveryIn = 12000;
  let deliveryDone = false;
  let tally;

  const item = (id) => s.shop.find((it) => it.id === id);
  function own(id) {
    const it = item(id);
    if (!it || it.owned) return;
    it.owned = true;
    const extra = {
      menu_veggie: ['sauce_mayo', 'tomato', 'lettuce', 'onion', 'pickle'],
      menu_bulgogi: ['sauce_mayo', 'sauce_bulgogi', 'lettuce'],
      machine_drink: ['cola'],
    }[id] ?? [];
    extra.forEach((x) => {
      if (item(x).owned) return;
      item(x).owned = true;
      s.stock[x] = 10;
    });
    if (id === 'upgrade_grill') s.grill.push(null);
  }
  if (save?.version === 1) {
    Object.assign(s, structuredClone(save.state));
    pending = { ...save.pending };
  } else if (startStars >= 2) {
    ['menu_veggie', 'menu_bulgogi', 'machine_drink'].forEach(own);
  }

  const money = (delta) => {
    s.money += delta;
    emit('moneyChanged', { money: s.money, delta });
  };
  const pick = (list) => list[Math.floor(random() * list.length)];

  function makeItem() {
    const menus = Object.keys(RECIPES).filter((b) => item(`menu_${b}`).owned);
    const burger = pick(menus);
    const it = { burger, toasted: random() < 0.5, add: [], remove: [] };
    if (s.stars >= 2 && random() < 0.35) {
      if (random() < 0.5) it.add.push(pick(['cheese', 'lettuce', 'tomato'].filter((x) => item(x).owned)));
      else it.remove.push(pick(RECIPES[burger].filter((x) => !x.startsWith('patty'))));
    }
    return it;
  }
  function makeOrder(id, count = 1, rate = 1) {
    const items = Array.from({ length: count }, makeItem);
    if (item('machine_drink').owned && random() < 0.6) items.push({ side: 'cola' });
    const price = items.reduce((sum, it) => sum + (it.side ? 1500 : BURGER_PRICE[it.burger] + it.add.length * 500), 0);
    return { id, items, price: price * rate };
  }

  function grade(want, got) {
    const layers = got.layers;
    const noBun = want.remove.includes('bun');
    const ids = layers.map((l) => l.id);
    const filling = layers.filter((l) => !l.id.startsWith('bun_'));
    if (!noBun && (ids[0] !== 'bun_bottom' || ids.at(-1) !== 'bun_top' || filling.length !== ids.length - 2)) {
      return ['wrong', ['structure']];
    }
    const expect = [...RECIPES[want.burger], ...want.add];
    want.remove.forEach((x) => expect.includes(x) && expect.splice(expect.indexOf(x), 1));
    const have = filling.map((l) => l.id);
    const diff = [...expect].sort().join() !== [...have].sort().join();
    if (diff) {
      const left = [...have];
      const hit = expect.filter((x) => left.includes(x) && left.splice(left.indexOf(x), 1)).length;
      if (hit < expect.length / 2) return ['wrong', ['menu']];
    }
    const mistakes = diff ? ['ingredient'] : [];
    const done = layers.flatMap((l) => l.doneness ?? []);
    if (done.some((d) => d === 'raw' || d === 'burnt')) mistakes.push('doneness');
    const buns = layers.filter((l) => l.id.startsWith('bun_'));
    if (noBun ? buns.length : buns.some((b) => !!b.toasted !== want.toasted)) mistakes.push('toast');
    if (mistakes.length) return ['normal', mistakes];
    return [done.length && done.every((d) => d === 'perfect') ? 'perfect' : 'good', []];
  }

  const RANK = ['wrong', 'normal', 'good', 'perfect'];
  function serve(orderId) {
    const isDelivery = s.delivery?.id === orderId && s.delivery.accepted;
    const target = isDelivery ? s.delivery : s.queue[0]?.id === orderId ? s.queue[0] : null;
    if (!target) return 'slot_empty';
    const { items, price } = target.order;
    const burgers = items.filter((i) => i.burger);
    const sides = items.filter((i) => i.side);
    const have = s.tray.filter((t) => t.type === 'burger');
    const haveSides = s.tray.filter((t) => t.type === 'side');
    if (have.length < burgers.length || haveSides.length < sides.length) return 'not_ready';
    let worst = 3;
    const mistakes = [];
    const used = [];
    for (const want of burgers) {
      const best = have.filter((t) => !used.includes(t))
        .map((t) => ({ t, g: grade(want, t) }))
        .sort((a, b) => RANK.indexOf(b.g[0]) - RANK.indexOf(a.g[0]))[0];
      used.push(best.t);
      worst = Math.min(worst, RANK.indexOf(best.g[0]));
      mistakes.push(...best.g[1]);
    }
    for (const want of sides) {
      const found = haveSides.find((t) => !used.includes(t) && t.id === want.side);
      used.push(found ?? haveSides.find((t) => !used.includes(t)));
      if (!found) { worst = 0; mistakes.push('side'); }
    }
    s.tray = s.tray.filter((t) => !used.includes(t));
    const result = RANK[worst];
    const tip = result === 'perfect' ? Math.round(price * 0.3) : result === 'good' ? Math.round(price * 0.1) : 0;
    const refund = result === 'wrong' ? price / 2 : 0;
    const total = price - refund + tip;
    tally.sales += price;
    tally.tips += tip;
    tally.refunds += refund;
    const paid = Math.min(s.debt, total);
    s.debt -= paid;
    tally.debtPaid += paid;
    if (isDelivery) {
      s.delivery = null;
    } else {
      s.queue.shift();
      tally.served += 1;
      reputation(result === 'wrong' ? -3 : result === 'normal' ? -1 : result === 'good' ? 2 : 3);
    }
    money(total - paid);
    emit('served', { orderId, result, money: total, mistakes });
    if (isDelivery) emit('deliveryEnded', { result: result === 'wrong' ? 'wrong' : 'done' });
    checkEnd();
    return null;
  }

  function reputation(delta) {
    s.repPoints = Math.max(0, s.repPoints + delta);
    const stars = Math.min(2, STAR_POINTS.filter((p) => s.repPoints >= p).length);
    if (stars !== s.stars) {
      s.stars = stars;
      emit('starsChanged', { stars });
    }
  }

  function checkEnd() {
    if (s.phase !== 'open' || s.timeLeft > 0 || s.queue.length) return;
    if (s.delivery) {
      s.delivery = null;
      emit('deliveryEnded', { result: 'expired' });
    }
    arrive(rush.splice(0));
    s.phase = 'closed';
    s.summary = { ...tally };
    emit('dayEnded', { summary: s.summary });
  }

  function arrive(list) {
    if (!list.length) return;
    list.forEach(({ id, qty }) => { s.stock[id] = (s.stock[id] ?? 0) + qty; });
    emit('truckArrived', { items: list.map(({ id, qty }) => ({ id, qty })) });
  }

  function use(id) {
    s.stock[id] -= 1;
    if (s.stock[id] === 0) emit('stockEmpty', { id });
  }
  const has = (id) => (s.stock[id] ?? 0) > 0;

  const actions = {
    startDay() {
      s.phase = 'open';
      s.timeLeft = dayMs;
      for (const [id, n] of Object.entries(BASIC_STOCK)) {
        const short = 10 - (s.stock[id] ?? 0);
        if (short > 0 && s.money < short * item(id).price) {
          s.stock[id] = Math.min(10, n);
          s.debt += short * item(id).price;
        }
      }
      tally = { sales: 0, tips: 0, refunds: 0, debtPaid: 0, served: 0, left: 0 };
      arriveIn = 800;
      deliveryIn = 12000;
      deliveryDone = false;
    },
    grillPlace({ slot, patty }) {
      if (s.grill[slot]) return 'slot_busy';
      if (!has(patty)) return 'no_stock';
      use(patty);
      s.grill[slot] = { patty, side: 0, progress: 0, sides: [], stage: 'raw' };
    },
    grillFlip({ slot }) {
      const g = s.grill[slot];
      if (!g || g.side === 1) return 'slot_empty';
      Object.assign(g, { side: 1, sides: [g.stage], progress: 0, stage: 'raw' });
    },
    grillDiscard({ slot }) {
      if (!s.grill[slot]) return 'slot_empty';
      s.grill[slot] = null;
    },
    grillTake({ slot }) {
      const g = s.grill[slot];
      if (!g) return 'slot_empty';
      const doneness = g.side === 0 ? [g.stage, 'raw'] : [g.sides[0], g.stage];
      s.assembly.push({ id: g.patty, doneness });
      s.grill[slot] = null;
    },
    toastStart() {
      if (s.toaster.bottom || s.toaster.top) return 'slot_busy';
      if (!has('bun_bottom') || !has('bun_top')) return 'no_stock';
      use('bun_bottom');
      use('bun_top');
      s.toaster = { status: 'toasting', progress: 0, bottom: true, top: true };
    },
    addIngredient({ id, toasted }) {
      if (toasted) {
        const key = id === 'bun_bottom' ? 'bottom' : 'top';
        if (s.toaster.status !== 'ready' || !s.toaster[key]) return 'slot_empty';
        s.toaster[key] = false;
        if (!s.toaster.bottom && !s.toaster.top) s.toaster = { status: 'empty', progress: 0, bottom: false, top: false };
      } else {
        if (!has(id)) return 'no_stock';
        use(id);
      }
      s.assembly.push(toasted ? { id, toasted: true } : { id });
    },
    drinkStart({ id }) {
      if (!item('machine_drink').owned) return 'locked';
      if (s.drink) return 'slot_busy';
      if (!has(id)) return 'no_stock';
      use(id);
      s.drink = { id, progress: 0, full: false };
    },
    drinkTake() {
      if (!s.drink?.full) return 'not_ready';
      if (s.tray.length >= 6) return 'full';
      s.tray.push({ type: 'side', id: s.drink.id });
      s.drink = null;
    },
    plate() {
      if (!s.assembly.length) return 'slot_empty';
      if (s.tray.length >= 6) return 'full';
      s.tray.push({ type: 'burger', layers: s.assembly });
      s.assembly = [];
    },
    trash({ target, index }) {
      if (target === 'assembly') s.assembly = [];
      else s.tray.splice(index, 1);
    },
    serve: ({ orderId }) => serve(orderId),
    dismiss() {
      if (!s.queue.length) return 'slot_empty';
      s.queue.shift();
      tally.left += 1;
      reputation(-2);
      checkEnd();
    },
    acceptDelivery() {
      if (!s.delivery) return 'slot_empty';
      s.delivery.accepted = true;
      s.delivery.timeLeft = 75000;
    },
    declineDelivery() {
      if (!s.delivery) return 'slot_empty';
      s.delivery = null;
      emit('deliveryEnded', { result: 'declined' });
    },
    emergencyBuy({ id, qty }) {
      const cost = item(id).price * qty * 2;
      if (s.money < cost) return 'no_money';
      money(-cost);
      rush.push({ id, qty, left: 10000 });
    },
    buy({ id, qty }) {
      const it = item(id);
      if (!it) return 'locked';
      if (it.starReq > s.stars) return 'locked';
      const stockable = it.type === 'ingredient' || it.type === 'side';
      const cost = it.price * (stockable ? qty : 1);
      if (!stockable && it.owned) return 'full';
      if (s.money < cost) return 'no_money';
      money(-cost);
      if (stockable) pending[id] = (pending[id] ?? 0) + qty;
      else own(id);
    },
    nextDay() {
      s.day += 1;
      s.phase = 'ready';
      s.summary = null;
      s.timeLeft = dayMs;
      s.assembly = [];
      s.tray = [];
      s.grill = s.grill.map(() => null);
      s.drink = null;
      s.toaster = { status: 'empty', progress: 0, bottom: false, top: false };
      arrive(Object.entries(pending).map(([id, qty]) => ({ id, qty })));
      pending = {};
    },
  };
  const PHASE = { startDay: 'ready', buy: 'closed', nextDay: 'closed' };

  return {
    getState: () => s,
    on(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    dispatch({ type, ...data }) {
      if (s.phase !== (PHASE[type] ?? 'open')) return { ok: false, reason: 'phase' };
      const reason = actions[type](data);
      return reason ? { ok: false, reason } : { ok: true };
    },
    serialize: () => ({ version: 1, state: structuredClone(s), pending: { ...pending } }),
    tick(ms) {
      if (s.phase !== 'open') return;
      s.timeLeft = Math.max(0, s.timeLeft - ms);
      const open = s.timeLeft > 0;

      if (open && (arriveIn -= ms) <= 0 && s.queue.length < 6) {
        const id = `c${s.day}-${nextId++}`;
        const animal = pick(ANIMALS);
        s.queue.push({ id, animal, patience: 45000, patienceMax: 45000, order: makeOrder(id) });
        arriveIn = 9000 + random() * 4000;
        emit('customerArrived', { id });
      }
      const front = s.queue[0];
      if (front && open && (front.patience -= ms) <= 0) {
        s.queue.shift();
        tally.left += 1;
        reputation(-2);
        emit('customerLeft', { id: front.id });
      }

      if (open && s.stars >= 2 && !deliveryDone && (deliveryIn -= ms) <= 0) {
        deliveryDone = true;
        const id = `d${s.day}`;
        s.delivery = { id, order: makeOrder(id, 2, 1.5), timeLeft: 15000, accepted: false };
        emit('deliveryOffered', { id });
      }
      if (s.delivery && (s.delivery.timeLeft -= ms) <= 0) {
        s.delivery = null;
        emit('deliveryEnded', { result: 'expired' });
      }

      s.grill.forEach((g, slot) => {
        if (!g) return;
        g.progress += ms;
        const n = balance.stages.filter((t) => g.progress >= t).length;
        const stage = ['raw', 'good', 'perfect', 'good', 'burnt'][n];
        if (stage !== g.stage) {
          g.stage = stage;
          emit('pattyStage', { slot, doneness: stage });
        }
      });
      if (s.toaster.status === 'toasting' && (s.toaster.progress += ms) >= balance.toastMs) {
        s.toaster.status = 'ready';
        emit('toastDone');
      }
      if (s.drink && !s.drink.full && (s.drink.progress += ms) >= balance.drinkMs) {
        s.drink.full = true;
        emit('drinkDone');
      }
      rush.forEach((r) => { r.left -= ms; });
      arrive(rush.filter((r) => r.left <= 0));
      rush = rush.filter((r) => r.left > 0);
      checkEnd();
    },
  };
}
