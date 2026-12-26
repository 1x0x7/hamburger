import test from 'node:test';
import assert from 'node:assert/strict';
import { customerOrder, deliveryOrder, orderPrice } from '../../js/game/orders.js';
import { expectedFillings } from '../../js/game/scoring.js';
import { ANIMALS, BURGERS, SHOP, enabledBurgers } from '../../js/data/menu.js';
import { ANIMAL_NAMES, INGREDIENT_NAMES, SHOP_NAMES, MISTAKE_LINES } from '../../js/data/names.js';
import { createGame } from '../../js/game/index.js';
import { seeded } from './helpers.js';

const all = new Set(createGame().serialize().owned);
for (const item of SHOP) all.add(item.id);

test('메뉴 10종 데이터, 출시 범위만 켠다', () => {
  assert.equal(Object.keys(BURGERS).length, 10);
  assert.deepEqual(enabledBurgers, ['basic', 'cheese', 'veggie', 'bulgogi']);
  assert.ok(!SHOP.some((i) => ['fries', 'menu_chicken', 'onion', 'pickle'].includes(i.id)));
  for (const i of SHOP) assert.ok(SHOP_NAMES[i.id], i.id);
  for (const b of Object.values(BURGERS)) for (const f of b.fillings) assert.ok(INGREDIENT_NAMES[f], f);
  assert.deepEqual(Object.keys(MISTAKE_LINES).sort(), ['doneness', 'ingredient', 'menu', 'side', 'structure', 'toast']);
});

test('★1 주문에는 추가·빼기와 콜라가 없다', () => {
  const random = seeded(3);
  const owned = new Set(createGame().serialize().owned);
  for (let i = 0; i < 300; i++) {
    const order = customerOrder('o', random, owned, 1);
    assert.equal(order.items.length, 1);
    const [item] = order.items;
    assert.ok(['basic', 'cheese'].includes(item.burger));
    assert.deepEqual([item.add, item.remove], [[], []]);
  }
});

test('★2 주문: 추가·빼기 최대 1개, 값 계산', () => {
  const random = seeded(4);
  for (let i = 0; i < 500; i++) {
    const order = customerOrder('o', random, all, 2);
    const [item, side] = order.items;
    assert.ok(item.add.length + item.remove.length <= 1);
    assert.ok(item.add.every((id) => ['cheese', 'lettuce', 'tomato'].includes(id)));
    assert.ok(expectedFillings(item).length > 0);
    if (item.remove.includes('bun')) assert.equal(item.toasted, false);
    if (side) assert.equal(side.side, 'cola');
    assert.equal(order.price, BURGERS[item.burger].price + item.add.length * 500 + (side ? 1500 : 0));
  }
});

test('배달 주문: 2~4개, 1.5배', () => {
  const random = seeded(5);
  for (let i = 0; i < 200; i++) {
    const order = deliveryOrder('o', random, all, 2);
    assert.ok(order.items.length >= 2 && order.items.length <= 4);
    assert.ok(order.items[0].burger);
    assert.equal(order.price, Math.round(orderPrice(order.items) * 1.5));
  }
});

test('손님 10종과 한글 이름', () => {
  assert.deepEqual(ANIMALS, ['rabbit', 'cat', 'dog', 'bear', 'fox', 'panda', 'tiger', 'sheep', 'hamster', 'white_tiger']);
  assert.deepEqual(Object.keys(ANIMAL_NAMES), ANIMALS);
});
