import { BALANCE } from '../data/balance.js';
import { ANIMALS, BUNS, BURGERS, INGREDIENT_PRICE, PATTIES, SHOP, SIDES, enabledSides } from '../data/menu.js';
import { customerOrder, deliveryOrder, pick } from './orders.js';
import { doneness, judgeOrder, payment } from './scoring.js';

export const SAVE_KEY = 'hamburger:save';
export const SAVE_VERSION = 1;

const STEP = 100;
const DRINKS = enabledSides.filter((id) => SIDES[id].machine === 'machine_drink');
const STOCK_IDS = [...Object.keys(INGREDIENT_PRICE), ...enabledSides];
const ONE_TIME = ['menu', 'machine', 'upgrade', 'decor'];

const ok = () => ({ ok: true });
const fail = (reason) => ({ ok: false, reason });
const emptyToaster = () => ({ status: 'empty', progress: 0, bottom: false, top: false });
const emptySummary = () => ({ sales: 0, tips: 0, refunds: 0, debtPaid: 0, served: 0, left: 0 });

function starsFor(points) {
  let stars = 1;
  while (stars < BALANCE.release.maxStars && points >= BALANCE.starPoints[stars]) stars++;
  return stars;
}

function newSave() {
  return {
    version: SAVE_VERSION,
    phase: 'ready',
    day: 1,
    money: BALANCE.start.money,
    debt: 0,
    repPoints: 0,
    stock: { ...BALANCE.start.stock },
    owned: [...BALANCE.start.owned],
    pending: {},
    summary: null,
    seq: 0,
  };
}

export function createGame({ save = null, random = Math.random } = {}) {
  const data = structuredClone(save?.version === SAVE_VERSION ? save : newSave());
  const listeners = new Set();
  const events = [];
  const owned = new Set(data.owned);
  const pending = { ...data.pending };
  let seq = data.seq;
  let daySave = null; // 영업 중에 저장하면 돌려줄, 그날 시작 전 상태
  let today = emptySummary();
  let nextArrival = 0;
  let nextDelivery = 0;

  const s = {
    phase: data.phase,
    day: data.day,
    timeLeft: data.phase === 'closed' ? 0 : BALANCE.dayLength,
    money: data.money,
    debt: data.debt,
    stars: starsFor(data.repPoints),
    repPoints: data.repPoints,
    queue: [],
    delivery: null,
    grill: [],
    toaster: emptyToaster(),
    drink: null,
    assembly: [],
    tray: [],
    incoming: [], // 긴급 배달 대기
    stock: Object.fromEntries(STOCK_IDS.map((id) => [id, data.stock[id] ?? 0])),
    summary: data.summary,
  };
  clearStations();

  function emit(type, payload = {}) {
    events.push({ type, ...structuredClone(payload) });
  }

  // 상태 변경이 끝난 뒤에 알려서, listener 가 dispatch 해도 안전하다.
  function flush() {
    while (events.length) {
      const event = events.shift();
      for (const listener of listeners) listener(event);
    }
  }

  function clearStations() {
    const slots = owned.has('upgrade_grill') ? BALANCE.grillSlotsUpgraded : BALANCE.grillSlots;
    s.grill = Array(slots).fill(null);
    s.toaster = emptyToaster();
    s.drink = null;
    s.assembly = [];
    s.tray = [];
    s.queue = [];
    s.delivery = null;
  }

  function changeMoney(delta) {
    if (!delta) return;
    s.money += delta;
    emit('moneyChanged', { money: s.money, delta });
  }

  function earn(amount) {
    const repay = Math.min(s.debt, amount);
    s.debt -= repay;
    today.debtPaid += repay;
    changeMoney(amount - repay);
  }

  function changeRep(delta) {
    const cap = BALANCE.starPoints[BALANCE.release.maxStars - 1] + BALANCE.repBuffer;
    s.repPoints = Math.max(0, Math.min(cap, s.repPoints + delta));
    const stars = starsFor(s.repPoints);
    if (stars !== s.stars) {
      s.stars = stars;
      emit('starsChanged', { stars });
    }
  }

  function useStock(id) {
    s.stock[id] -= 1;
    if (s.stock[id] === 0) emit('stockEmpty', { id });
  }

  function addStock(items) {
    if (!items.length) return;
    for (const { id, qty } of items) s.stock[id] += qty;
    emit('truckArrived', { items });
  }

  function arrivalGap() {
    const { base, perDay, min, jitter } = BALANCE.arrival;
    return Math.max(min, base - (s.day - 1) * perDay) + random() * jitter;
  }

  function arrive() {
    const n = ++seq;
    s.queue.push({
      id: `c${n}`,
      animal: pick(random, ANIMALS),
      patience: BALANCE.patience,
      patienceMax: BALANCE.patience,
      order: customerOrder(`o${n}`, random, owned, s.stars),
    });
    emit('customerArrived', { id: `c${n}` });
  }

  function loseCustomer() {
    const customer = s.queue.shift();
    today.left += 1;
    emit('customerLeft', { id: customer.id });
    changeRep(BALANCE.rep.left);
  }

  function offerDelivery() {
    const n = ++seq;
    const order = deliveryOrder(`o${n}`, random, owned, s.stars);
    const { baseTime, timePerItem } = BALANCE.delivery;
    s.delivery = { id: `d${n}`, order, timeLeft: baseTime + timePerItem * order.items.length, accepted: false };
    emit('deliveryOffered', { id: s.delivery.id });
  }

  function endDelivery(result) {
    s.delivery = null;
    emit('deliveryEnded', { result });
    nextDelivery = BALANCE.delivery.interval + random() * BALANCE.delivery.jitter;
  }

  function closeIfDone() {
    // 영업 시간이 끝나면 미수락 제안은 바로 expired 되므로, 남은 배달은 수락한 것뿐이다.
    if (s.phase !== 'open' || s.timeLeft > 0 || s.queue.length || s.delivery) return;
    addStock(s.incoming.map(({ id, qty }) => ({ id, qty })));
    s.incoming = [];
    clearStations();
    s.phase = 'closed';
    s.summary = { ...today };
    daySave = null;
    emit('dayEnded', { summary: s.summary });
  }

  function startDay() {
    daySave = snapshot();
    clearStations();
    today = emptySummary();
    s.incoming = [];
    s.timeLeft = BALANCE.dayLength;
    nextArrival = BALANCE.arrival.first;
    nextDelivery = BALANCE.delivery.first + random() * BALANCE.delivery.jitter;
    s.phase = 'open';
    giveCredit();
    return ok();
  }

  // 기본 버거 10인분이 안 되고 살 돈도 없으면 외상으로 채운다.
  function giveCredit() {
    const items = [...BUNS, ...BURGERS.basic.fillings]
      .map((id) => ({ id, qty: BALANCE.credit.servings - s.stock[id] }))
      .filter((i) => i.qty > 0);
    const cost = items.reduce((sum, i) => sum + INGREDIENT_PRICE[i.id] * i.qty, 0);
    if (cost <= s.money) return;
    s.debt += cost;
    addStock(items);
  }

  function step(ms) {
    if (s.timeLeft > 0) {
      s.timeLeft = Math.max(0, s.timeLeft - ms);
      const first = s.queue[0];
      if (first) {
        first.patience = Math.max(0, first.patience - ms);
        if (first.patience === 0) loseCustomer();
      }
      if (s.timeLeft > 0) {
        if (!s.queue.length) nextArrival = Math.min(nextArrival, BALANCE.arrival.emptyWait);
        nextArrival -= ms;
        if (nextArrival <= 0 && s.queue.length < BALANCE.queueMax) {
          arrive();
          nextArrival = arrivalGap();
        }
        if (!s.delivery && s.stars >= BALANCE.delivery.minStars) {
          nextDelivery -= ms;
          if (nextDelivery <= 0) offerDelivery();
        }
      } else if (s.delivery && !s.delivery.accepted) {
        endDelivery('expired');
      }
    }

    if (s.delivery) {
      s.delivery.timeLeft = Math.max(0, s.delivery.timeLeft - ms);
      if (s.delivery.timeLeft === 0) endDelivery('expired');
    }

    s.grill.forEach((g, slot) => {
      if (!g) return;
      const before = doneness(g.progress);
      g.progress += ms;
      const after = doneness(g.progress);
      if (after !== before) emit('pattyStage', { slot, doneness: after });
    });

    const t = s.toaster;
    if (t.status === 'toasting') {
      t.progress += ms;
      if (t.progress >= BALANCE.toastTime) {
        t.status = 'ready';
        emit('toastDone');
      }
    }

    if (s.drink && !s.drink.full) {
      s.drink.progress += ms;
      if (s.drink.progress >= BALANCE.drinkTime) {
        s.drink.full = true;
        emit('drinkDone');
      }
    }

    for (const e of s.incoming) e.timeLeft = Math.max(0, e.timeLeft - ms);
    const arrived = s.incoming.filter((e) => e.timeLeft === 0);
    s.incoming = s.incoming.filter((e) => e.timeLeft > 0);
    addStock(arrived.map(({ id, qty }) => ({ id, qty })));

    closeIfDone();
  }

  function serve({ orderId }) {
    const isDelivery = s.delivery?.order.id === orderId;
    const index = s.queue.findIndex((c) => c.order.id === orderId);
    if (!isDelivery && index < 0) return fail('slot_empty');
    if (isDelivery ? !s.delivery.accepted : index > 0) return fail('locked');
    const order = isDelivery ? s.delivery.order : s.queue[0].order;
    const judged = judgeOrder(order, s.tray);
    if (!judged) return fail('not_ready');

    s.tray = s.tray.filter((_, i) => !judged.used.includes(i));
    const { result, mistakes } = judged;
    const pay = payment(order.price, result);
    today.sales += pay.sale;
    today.refunds += pay.refund;
    today.tips += pay.tip;
    emit('served', { orderId, result, money: pay.total, mistakes });
    earn(pay.total);

    if (isDelivery) {
      // 배달은 평판이 깎이지 않는다.
      changeRep(Math.max(0, BALANCE.rep[result]));
      endDelivery(result === 'wrong' ? 'wrong' : 'done');
    } else {
      s.queue.shift();
      today.served += 1;
      changeRep(BALANCE.rep[result]);
    }
    closeIfDone();
    return ok();
  }

  function buy({ id, qty = 1 }) {
    const item = SHOP.find((i) => i.id === id);
    if (!item || !Number.isInteger(qty) || qty < 1) return fail('locked');
    const oneTime = ONE_TIME.includes(item.type);
    if (oneTime && owned.has(id)) return fail('full');
    if (!owned.has(id) && s.stars < item.starReq) return fail('locked');
    const cost = item.price * (oneTime ? 1 : qty);
    if (cost > s.money) return fail('no_money');

    changeMoney(-cost);
    owned.add(id);
    if (!oneTime) pending[id] = (pending[id] ?? 0) + qty;
    else {
      const unlocks = item.type === 'menu' ? BURGERS[id.slice('menu_'.length)].fillings
        : id === 'machine_drink' ? DRINKS : [];
      for (const ing of new Set(unlocks)) {
        if (owned.has(ing)) continue;
        owned.add(ing);
        pending[ing] = (pending[ing] ?? 0) + BALANCE.starterQty;
      }
      if (id === 'upgrade_grill') clearStations();
    }
    return ok();
  }

  const actions = {
    ready: { startDay },

    open: {
      grillPlace({ slot, patty }) {
        if (s.grill[slot] === undefined || !PATTIES.includes(patty)) return fail('locked');
        if (s.grill[slot]) return fail('slot_busy');
        if (!(s.stock[patty] > 0)) return fail('no_stock');
        useStock(patty);
        s.grill[slot] = { patty, side: 0, progress: 0, sides: [] };
        return ok();
      },
      grillFlip({ slot }) {
        const g = s.grill[slot];
        if (!g) return fail('slot_empty');
        if (g.side === 1) return fail('locked');
        g.sides.push(doneness(g.progress));
        g.side = 1;
        g.progress = 0;
        return ok();
      },
      grillDiscard({ slot }) {
        if (!s.grill[slot]) return fail('slot_empty');
        s.grill[slot] = null;
        return ok();
      },
      grillTake({ slot }) {
        const g = s.grill[slot];
        if (!g) return fail('slot_empty');
        if (s.assembly.length >= BALANCE.assemblyMax) return fail('full');
        const sides = [...g.sides, doneness(g.progress)];
        if (g.side === 0) sides.push('raw');
        s.assembly.push({ id: g.patty, doneness: sides });
        s.grill[slot] = null;
        return ok();
      },
      toastStart() {
        if (s.toaster.status !== 'empty') return fail('slot_busy');
        if (BUNS.some((id) => !(s.stock[id] > 0))) return fail('no_stock');
        BUNS.forEach(useStock);
        s.toaster = { status: 'toasting', progress: 0, bottom: true, top: true };
        return ok();
      },
      addIngredient({ id, toasted = false }) {
        if (!(id in INGREDIENT_PRICE) || PATTIES.includes(id)) return fail('locked');
        if (s.assembly.length >= BALANCE.assemblyMax) return fail('full');
        if (toasted) {
          if (!BUNS.includes(id)) return fail('locked');
          const key = id === 'bun_bottom' ? 'bottom' : 'top';
          if (s.toaster.status === 'toasting') return fail('not_ready');
          if (!s.toaster[key]) return fail('slot_empty');
          s.toaster[key] = false;
          if (!s.toaster.bottom && !s.toaster.top) s.toaster = emptyToaster();
          s.assembly.push({ id, toasted: true });
          return ok();
        }
        if (!(s.stock[id] > 0)) return fail('no_stock');
        useStock(id);
        s.assembly.push(BUNS.includes(id) ? { id, toasted: false } : { id });
        return ok();
      },
      drinkStart({ id }) {
        if (!owned.has('machine_drink') || !DRINKS.includes(id)) return fail('locked');
        if (s.drink) return fail('slot_busy');
        if (!(s.stock[id] > 0)) return fail('no_stock');
        useStock(id);
        s.drink = { id, progress: 0, full: false };
        return ok();
      },
      drinkTake() {
        if (!s.drink) return fail('slot_empty');
        if (!s.drink.full) return fail('not_ready');
        if (s.tray.length >= BALANCE.trayMax) return fail('full');
        s.tray.push({ type: 'side', id: s.drink.id });
        s.drink = null;
        return ok();
      },
      plate() {
        if (!s.assembly.length) return fail('slot_empty');
        if (s.tray.length >= BALANCE.trayMax) return fail('full');
        s.tray.push({ type: 'burger', layers: s.assembly });
        s.assembly = [];
        return ok();
      },
      trash({ target, index = s.tray.length - 1 }) {
        if (target === 'assembly') {
          if (!s.assembly.length) return fail('slot_empty');
          s.assembly = [];
          return ok();
        }
        if (target === 'toaster') {
          if (s.toaster.status === 'empty') return fail('slot_empty');
          if (s.toaster.status === 'toasting') return fail('not_ready');
          s.toaster = emptyToaster();
          return ok();
        }
        if (target !== 'tray' || !s.tray[index]) return fail('slot_empty');
        s.tray.splice(index, 1);
        return ok();
      },
      serve,
      dismiss() {
        if (!s.queue.length) return fail('slot_empty');
        loseCustomer();
        closeIfDone();
        return ok();
      },
      acceptDelivery() {
        if (!s.delivery) return fail('slot_empty');
        if (s.delivery.accepted) return fail('slot_busy');
        s.delivery.accepted = true;
        return ok();
      },
      declineDelivery() {
        if (!s.delivery) return fail('slot_empty');
        endDelivery('declined');
        return ok();
      },
      emergencyBuy({ id, qty = 1 }) {
        if (!(id in s.stock) || !owned.has(id) || !Number.isInteger(qty) || qty < 1) return fail('locked');
        const cost = SHOP.find((i) => i.id === id).price * qty * BALANCE.emergency.priceRate;
        if (cost > s.money) return fail('no_money');
        changeMoney(-cost);
        s.incoming.push({ id, qty, timeLeft: BALANCE.emergency.delay });
        return ok();
      },
    },

    closed: {
      buy,
      nextDay() {
        s.day += 1;
        s.phase = 'ready';
        s.timeLeft = BALANCE.dayLength;
        s.summary = null;
        clearStations();
        addStock(Object.entries(pending).map(([id, qty]) => ({ id, qty })));
        for (const id of Object.keys(pending)) delete pending[id];
        return ok();
      },
    },
  };

  function snapshot() {
    return structuredClone({
      version: SAVE_VERSION,
      phase: s.phase,
      day: s.day,
      money: s.money,
      debt: s.debt,
      repPoints: s.repPoints,
      stock: s.stock,
      owned: [...owned],
      pending,
      summary: s.summary,
      seq,
    });
  }

  return {
    getState() {
      return structuredClone({ ...s, shop: SHOP.map((item) => ({ ...item, owned: owned.has(item.id) })) });
    },
    dispatch({ type, ...args }) {
      const handler = Object.hasOwn(actions[s.phase], type) ? actions[s.phase][type] : null;
      if (!handler) return fail('phase');
      const result = handler(args);
      flush();
      return result;
    },
    tick(ms) {
      for (let left = ms; left > 0 && s.phase === 'open'; left -= STEP) step(Math.min(STEP, left));
      flush();
    },
    on(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    serialize() {
      return s.phase === 'open' ? structuredClone(daySave) : snapshot();
    },
  };
}
