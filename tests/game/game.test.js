import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../js/game/index.js';
import { expectedFillings } from '../../js/game/scoring.js';
import { STAR2, cookPatty, makeBurger, makeDrink, makeSave, must, seeded, setup } from './helpers.js';

function serveCorrectly(game, order) {
  for (const item of order.items) {
    if (item.side) makeDrink(game, item.side);
    else makeBurger(game, item, expectedFillings);
  }
  must(game, { type: 'serve', orderId: order.id });
}

function closeDay(game) {
  for (let i = 0; i < 2000 && game.getState().phase === 'open'; i++) {
    game.tick(1_000);
    if (game.getState().queue.length) game.dispatch({ type: 'dismiss' });
  }
  assert.equal(game.getState().phase, 'closed');
}

test('하루 주기: 영업 → 서빙 → 정산 → 상점 → 트럭 → 다음 날', () => {
  const { game, ofType } = setup();
  assert.equal(game.getState().phase, 'ready');
  must(game, { type: 'startDay' });
  game.tick(1_000);
  const [customer] = game.getState().queue;
  assert.equal(ofType('customerArrived')[0].id, customer.id);

  const money = game.getState().money;
  serveCorrectly(game, customer.order);
  const [served] = ofType('served');
  assert.equal(served.result, 'perfect');
  assert.equal(game.getState().money, money + served.money);
  assert.equal(game.getState().repPoints, 3);

  closeDay(game);
  const { summary } = ofType('dayEnded')[0];
  assert.equal(summary.served, 1);
  assert.equal(summary.sales, customer.order.price);
  assert.ok(summary.left > 0);

  const before = game.getState().stock.patty_beef;
  must(game, { type: 'buy', id: 'patty_beef', qty: 3 });
  assert.equal(game.getState().stock.patty_beef, before, '아직 안 옴');
  must(game, { type: 'nextDay' });
  const state = game.getState();
  assert.deepEqual([state.phase, state.day, state.summary, state.timeLeft], ['ready', 2, null, 150_000]);
  assert.equal(state.stock.patty_beef, before + 3);
  assert.deepEqual(ofType('truckArrived').at(-1).items, [{ id: 'patty_beef', qty: 3 }]);
});

test('phase 가 다르면 거절', () => {
  const { game } = setup();
  for (const type of ['plate', 'buy', 'nextDay', 'serve', 'toString']) {
    assert.deepEqual(game.dispatch({ type }), { ok: false, reason: 'phase' });
  }
});

test('손님 줄: 최대 6명, 응대 중인 손님만 하트가 준다', () => {
  const { game, ofType } = setup();
  must(game, { type: 'startDay' });
  game.tick(1_000);
  game.tick(20_000);
  const state = game.getState();
  assert.ok(state.queue.length >= 2);
  assert.ok(state.queue[0].patience < state.queue[0].patienceMax);
  assert.ok(state.queue.slice(1).every((c) => c.patience === c.patienceMax));
  assert.deepEqual(game.dispatch({ type: 'serve', orderId: state.queue[1].order.id }), { ok: false, reason: 'locked' });
  assert.deepEqual(game.dispatch({ type: 'serve', orderId: state.queue[0].order.id }), { ok: false, reason: 'not_ready' });
  game.tick(25_000);
  assert.equal(ofType('customerLeft')[0].id, state.queue[0].id);
  for (let i = 0; i < 100; i++) {
    game.tick(1_000);
    assert.ok(game.getState().queue.length <= 6);
  }
});

test('영업이 끝나면 새 손님이 없고 하트가 안 줄며, 다 보내면 closed', () => {
  const { game, ofType } = setup();
  must(game, { type: 'startDay' });
  for (let t = 0; t < 140; t++) game.tick(1_000);
  game.tick(10_000);
  const { queue, phase, timeLeft } = game.getState();
  assert.deepEqual([phase, timeLeft], ['open', 0]);
  const arrived = ofType('customerArrived').length;
  game.tick(100_000);
  assert.deepEqual(game.getState().queue, queue);
  assert.equal(ofType('customerArrived').length, arrived);
  queue.forEach(() => must(game, { type: 'dismiss' }));
  assert.equal(game.getState().phase, 'closed');
});

test('그릴: 단계 이벤트, 한 번만 뒤집기, 뒤집기 전에 꺼내면 뒷면 raw', () => {
  const { game, ofType } = setup();
  must(game, { type: 'startDay' });
  must(game, { type: 'grillPlace', slot: 0, patty: 'patty_beef' });
  assert.equal(game.dispatch({ type: 'grillPlace', slot: 0, patty: 'patty_beef' }).reason, 'slot_busy');
  assert.equal(game.dispatch({ type: 'grillPlace', slot: 2, patty: 'patty_beef' }).reason, 'locked');
  game.tick(10_000);
  assert.deepEqual(ofType('pattyStage').map((e) => e.doneness), ['good', 'perfect', 'good', 'burnt']);
  must(game, { type: 'grillFlip', slot: 0 });
  assert.equal(game.dispatch({ type: 'grillFlip', slot: 0 }).reason, 'locked');
  must(game, { type: 'grillDiscard', slot: 0 });
  assert.equal(game.dispatch({ type: 'grillTake', slot: 0 }).reason, 'slot_empty');
  must(game, { type: 'grillPlace', slot: 1, patty: 'patty_beef' });
  game.tick(6_000);
  must(game, { type: 'grillTake', slot: 1 });
  assert.deepEqual(game.getState().assembly, [{ id: 'patty_beef', doneness: ['perfect', 'raw'] }]);
});

test('토스터와 음료', () => {
  const { game, ofType } = setup({ save: makeSave(STAR2) });
  must(game, { type: 'startDay' });
  const buns = game.getState().stock.bun_top;
  must(game, { type: 'toastStart' });
  assert.equal(game.getState().stock.bun_top, buns - 1);
  assert.equal(game.dispatch({ type: 'addIngredient', id: 'bun_top', toasted: true }).reason, 'not_ready');
  game.tick(4_000);
  assert.equal(ofType('toastDone').length, 1);
  must(game, { type: 'addIngredient', id: 'bun_bottom', toasted: true });
  assert.equal(game.dispatch({ type: 'toastStart' }).reason, 'slot_busy');
  must(game, { type: 'addIngredient', id: 'bun_top', toasted: true });
  assert.equal(game.getState().toaster.status, 'empty');

  must(game, { type: 'drinkStart', id: 'cola' });
  assert.equal(game.dispatch({ type: 'drinkStart', id: 'cola' }).reason, 'slot_busy');
  assert.equal(game.dispatch({ type: 'drinkTake' }).reason, 'not_ready');
  game.tick(3_000);
  assert.equal(ofType('drinkDone').length, 1);
  must(game, { type: 'drinkTake' });
  assert.deepEqual(game.getState().tray, [{ type: 'side', id: 'cola' }]);
  for (let i = 0; i < 5; i++) makeDrink(game);
  must(game, { type: 'drinkStart', id: 'cola' });
  game.tick(3_000);
  assert.equal(game.dispatch({ type: 'drinkTake' }).reason, 'full');
  assert.equal(game.dispatch({ type: 'plate' }).reason, 'full');
  must(game, { type: 'trash', target: 'tray', index: 0 });
  must(game, { type: 'trash', target: 'assembly' });
  assert.equal(game.dispatch({ type: 'trash', target: 'assembly' }).reason, 'slot_empty');
});

test('틀린 음식: 절반 환불, 평판 감소', () => {
  const { game, ofType } = setup({ save: makeSave({ repPoints: 10 }) });
  must(game, { type: 'startDay' });
  game.tick(1_000);
  const { money, queue: [{ order }] } = game.getState();
  must(game, { type: 'addIngredient', id: 'sauce_ketchup' });
  must(game, { type: 'plate' });
  must(game, { type: 'serve', orderId: order.id });
  assert.deepEqual(ofType('served')[0].mistakes, ['structure']);
  assert.equal(game.getState().money, money + order.price / 2);
  assert.equal(game.getState().repPoints, 7);
});

test('평판으로 ★2, 해금해야 사고, 산 것은 ★이 내려가도 유지', () => {
  const { game, ofType } = setup({ save: makeSave({ repPoints: 29, money: 100_000, phase: 'closed' }) });
  assert.equal(game.dispatch({ type: 'buy', id: 'menu_veggie' }).reason, 'locked');
  assert.equal(game.dispatch({ type: 'buy', id: 'fries' }).reason, 'locked');

  const up = setup({ save: makeSave({ repPoints: 29 }) });
  must(up.game, { type: 'startDay' });
  up.game.tick(1_000);
  serveCorrectly(up.game, up.game.getState().queue[0].order);
  assert.deepEqual(up.ofType('starsChanged'), [{ type: 'starsChanged', stars: 2 }]);

  const rich = setup({ save: makeSave({ repPoints: 30, money: 100_000, phase: 'closed' }) }).game;
  must(rich, { type: 'buy', id: 'menu_veggie' });
  must(rich, { type: 'buy', id: 'machine_drink' });
  must(rich, { type: 'buy', id: 'upgrade_grill' });
  assert.equal(rich.dispatch({ type: 'buy', id: 'menu_veggie' }).reason, 'full');
  assert.equal(rich.getState().grill.length, 3);
  assert.ok(rich.getState().shop.find((i) => i.id === 'tomato').owned);
  must(rich, { type: 'nextDay' });
  const { stock } = rich.getState();
  assert.deepEqual([stock.tomato, stock.lettuce, stock.sauce_mayo, stock.cola], [5, 5, 5, 5]);

  const down = setup({ save: { ...rich.serialize(), repPoints: 0, phase: 'closed' } }).game;
  assert.equal(down.getState().stars, 1);
  must(down, { type: 'buy', id: 'tomato', qty: 2 });
  assert.ok(down.getState().shop.find((i) => i.id === 'menu_veggie').owned);
  assert.equal(ofType('moneyChanged').length, 0);
});

test('돈·재고 부족과 긴급 배달', () => {
  const { game, ofType } = setup({ save: makeSave({ money: 1_000, stock: { cheese: 1 } }) });
  must(game, { type: 'startDay' });
  must(game, { type: 'addIngredient', id: 'cheese' });
  assert.deepEqual(ofType('stockEmpty'), [{ type: 'stockEmpty', id: 'cheese' }]);
  assert.equal(game.dispatch({ type: 'addIngredient', id: 'cheese' }).reason, 'no_stock');
  assert.equal(game.dispatch({ type: 'emergencyBuy', id: 'tomato', qty: 1 }).reason, 'locked');
  assert.equal(game.dispatch({ type: 'emergencyBuy', id: 'cheese', qty: 3 }).reason, 'no_money');
  must(game, { type: 'emergencyBuy', id: 'cheese', qty: 2 });
  assert.equal(game.getState().money, 200);
  game.tick(9_900);
  assert.equal(game.getState().stock.cheese, 0);
  game.tick(100);
  assert.equal(game.getState().stock.cheese, 2);
  assert.deepEqual(ofType('truckArrived')[0].items, [{ id: 'cheese', qty: 2 }]);
});

test('외상: 기본 버거 10인분을 채우고 매출에서 먼저 갚는다', () => {
  const { game } = setup({ save: makeSave({ money: 0, stock: { patty_beef: 2, cheese: 0 } }) });
  must(game, { type: 'startDay' });
  let state = game.getState();
  assert.equal(state.stock.patty_beef, 10);
  assert.equal(state.debt, 4_000);
  game.tick(1_000);
  const { order } = game.getState().queue[0];
  makeBurger(game, order.items[0], () => ['patty_beef', 'sauce_ketchup']);
  must(game, { type: 'serve', orderId: order.id });
  state = game.getState();
  assert.equal(state.money, 0);
  assert.ok(state.debt < 4_000);
  closeDay(game);
  assert.equal(game.getState().summary.debtPaid, 4_000 - state.debt);

  const solvent = setup({ save: makeSave({ money: 50_000, stock: { patty_beef: 0 } }) }).game;
  must(solvent, { type: 'startDay' });
  assert.equal(solvent.getState().debt, 0);
});

function offered(seed = 2) {
  const ctx = setup({ save: makeSave(STAR2), random: seeded(seed) });
  must(ctx.game, { type: 'startDay' });
  for (let i = 0; i < 100 && !ctx.game.getState().delivery; i++) {
    ctx.game.tick(1_000);
  }
  assert.ok(ctx.game.getState().delivery);
  return ctx;
}

test('배달: ★1에는 없다', () => {
  const { game, ofType } = setup();
  must(game, { type: 'startDay' });
  game.tick(150_000);
  assert.equal(ofType('deliveryOffered').length, 0);
});

test('배달: 수락 후 성공, 값의 1.5배', () => {
  const { game, ofType } = offered();
  const { delivery, repPoints } = game.getState();
  assert.equal(ofType('deliveryOffered')[0].id, delivery.id);
  assert.equal(game.dispatch({ type: 'serve', orderId: delivery.order.id }).reason, 'locked');
  must(game, { type: 'acceptDelivery' });
  for (const item of delivery.order.items) {
    if (item.side) makeDrink(game, item.side);
    else makeBurger(game, item, expectedFillings);
  }
  assert.ok(game.getState().delivery, '제한 시간 안');
  must(game, { type: 'serve', orderId: delivery.order.id });
  assert.equal(game.getState().delivery, null);
  assert.equal(ofType('deliveryEnded')[0].result, 'done');
  assert.ok(game.getState().repPoints >= repPoints);
});

test('배달: 거절·만료·틀림은 평판이 깎이지 않는다', () => {
  const declined = offered();
  let rep = declined.game.getState().repPoints;
  must(declined.game, { type: 'declineDelivery' });
  assert.equal(declined.ofType('deliveryEnded')[0].result, 'declined');
  assert.equal(declined.game.getState().repPoints, rep);

  const late = offered();
  must(late.game, { type: 'acceptDelivery' });
  late.game.tick(late.game.getState().delivery.timeLeft);
  assert.equal(late.ofType('deliveryEnded')[0].result, 'expired');

  const wrong = offered();
  const { delivery } = wrong.game.getState();
  must(wrong.game, { type: 'acceptDelivery' });
  for (const item of delivery.order.items) {
    if (item.side) makeDrink(wrong.game);
    else {
      must(wrong.game, { type: 'addIngredient', id: 'cheese' });
      must(wrong.game, { type: 'plate' });
    }
  }
  rep = wrong.game.getState().repPoints;
  must(wrong.game, { type: 'serve', orderId: delivery.order.id });
  assert.equal(wrong.ofType('deliveryEnded')[0].result, 'wrong');
  assert.equal(wrong.game.getState().repPoints, rep);
});

test('저장: 영업 중에는 그날 시작 전 상태, closed 는 정산 유지', () => {
  const { game } = setup();
  const start = game.serialize();
  must(game, { type: 'startDay' });
  game.tick(1_000);
  cookPatty(game);
  assert.deepEqual(game.serialize(), start);
  const reloaded = createGame({ save: JSON.parse(JSON.stringify(game.serialize())) });
  assert.equal(reloaded.getState().phase, 'ready');
  assert.equal(reloaded.getState().stock.patty_beef, 15);

  closeDay(game);
  must(game, { type: 'buy', id: 'cheese', qty: 2 });
  const closed = createGame({ save: JSON.parse(JSON.stringify(game.serialize())) });
  assert.deepEqual(closed.getState(), game.getState());
  must(closed, { type: 'nextDay' });
  assert.equal(closed.getState().stock.cheese, 12);

  assert.equal(createGame({ save: { version: 999 } }).getState().day, 1);
});

test('getState 는 복사본이고 on 은 해제 함수를 돌려준다', () => {
  const game = createGame({ random: seeded() });
  game.getState().money = 0;
  assert.equal(game.getState().money, 5_000);
  let count = 0;
  const off = game.on(() => count++);
  off();
  must(game, { type: 'startDay' });
  game.tick(2_000);
  assert.equal(count, 0);
});

test('긴급 배달 대기 목록: state.incoming', () => {
  const { game } = setup({ save: makeSave({ money: 50_000 }) });
  assert.deepEqual(game.getState().incoming, []);
  must(game, { type: 'startDay' });
  must(game, { type: 'emergencyBuy', id: 'cheese', qty: 2 });
  game.tick(4_000);
  must(game, { type: 'emergencyBuy', id: 'patty_beef', qty: 1 });
  assert.deepEqual(game.getState().incoming, [
    { id: 'cheese', qty: 2, timeLeft: 6_000 },
    { id: 'patty_beef', qty: 1, timeLeft: 10_000 },
  ]);
  game.tick(6_000);
  assert.deepEqual(game.getState().incoming, [{ id: 'patty_beef', qty: 1, timeLeft: 4_000 }]);
  closeDay(game);
  assert.deepEqual(game.getState().incoming, []);
  assert.equal(game.getState().stock.patty_beef, 16);
});

test('토스터에 남은 구운 빵 버리기', () => {
  const { game } = setup();
  must(game, { type: 'startDay' });
  const discard = () => game.dispatch({ type: 'trash', target: 'toaster' });
  assert.equal(discard().reason, 'slot_empty');
  must(game, { type: 'toastStart' });
  assert.equal(discard().reason, 'not_ready');
  game.tick(4_000);
  must(game, { type: 'addIngredient', id: 'bun_bottom', toasted: true });
  const { stock } = game.getState();
  assert.equal(discard().ok, true);
  const state = game.getState();
  assert.deepEqual(state.toaster, { status: 'empty', progress: 0, bottom: false, top: false });
  assert.deepEqual(state.stock, stock, '재고는 돌려주지 않는다');
  assert.equal(state.assembly.length, 1);
  must(game, { type: 'toastStart' });
});

// 배달이 제안된 상태에서 영업 시간만 끝낸다. 배달 타이머는 넉넉하게 남긴다.
function lateDelivery(accept) {
  for (let seed = 1; seed < 200; seed++) {
    const ctx = setup({ save: makeSave(STAR2), random: seeded(seed) });
    must(ctx.game, { type: 'startDay' });
    // 일찍 온 제안은 거절하고, 끝나기 60초 안에 온 제안을 쓴다.
    while (ctx.game.getState().timeLeft > 0) {
      ctx.game.tick(1_000);
      const state = ctx.game.getState();
      if (state.delivery && state.timeLeft <= 60_000) break;
      if (state.delivery) ctx.game.dispatch({ type: 'declineDelivery' });
    }
    const { delivery, timeLeft } = ctx.game.getState();
    if (!timeLeft || !delivery || delivery.timeLeft <= timeLeft + 20_000) continue;
    if (accept) must(ctx.game, { type: 'acceptDelivery' });
    ctx.game.tick(timeLeft);
    while (ctx.game.getState().queue.length) must(ctx.game, { type: 'dismiss' });
    return { ...ctx, delivery };
  }
  throw new Error('늦은 배달이 나오는 seed 없음');
}

test('영업 종료: 미수락 배달 제안은 expired 되고 closed', () => {
  const { game, ofType } = lateDelivery(false);
  assert.equal(ofType('deliveryEnded').at(-1).result, 'expired');
  assert.equal(game.getState().phase, 'closed');
});

test('영업 종료: 수락한 배달은 마저 하고 closed', () => {
  const { game, ofType, delivery } = lateDelivery(true);
  let state = game.getState();
  assert.deepEqual([state.phase, state.timeLeft, state.queue], ['open', 0, []]);
  const offers = ofType('deliveryOffered').length;
  const arrivals = ofType('customerArrived').length;
  for (const item of delivery.order.items) {
    if (item.side) makeDrink(game, item.side);
    else makeBurger(game, item, expectedFillings);
  }
  assert.equal(game.getState().phase, 'open');
  must(game, { type: 'serve', orderId: delivery.order.id });
  state = game.getState();
  assert.equal(state.phase, 'closed');
  assert.equal(ofType('deliveryEnded').at(-1).result, 'done');
  assert.equal(ofType('deliveryOffered').length, offers);
  assert.equal(ofType('customerArrived').length, arrivals);
  assert.ok(state.summary.sales >= delivery.order.price);
});

test('영업 종료: 수락한 배달이 시간 초과되면 closed', () => {
  const { game, ofType } = lateDelivery(true);
  const left = game.getState().delivery.timeLeft;
  game.tick(left - 100);
  assert.equal(game.getState().phase, 'open');
  game.tick(100);
  assert.equal(ofType('deliveryEnded').at(-1).result, 'expired');
  assert.equal(game.getState().phase, 'closed');
});
