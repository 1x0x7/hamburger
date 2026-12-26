import test from 'node:test';
import assert from 'node:assert/strict';
import { doneness, judgeBurger, judgeOrder, payment } from '../../js/game/scoring.js';

const item = (burger, extra = {}) => ({ burger, toasted: false, add: [], remove: [], ...extra });
const patty = (front = 'perfect', back = 'perfect') => ({ id: 'patty_beef', doneness: [front, back] });
const bun = (id, toasted = false) => ({ id, toasted });
const burger = (fillings, toasted = false) => [
  bun('bun_bottom', toasted),
  ...fillings.map((f) => (typeof f === 'string' ? { id: f } : f)),
  bun('bun_top', toasted),
];
const grade = (i, layers) => judgeBurger(i, layers).result;

test('패티 익힘 구간', () => {
  const cases = [[0, 'raw'], [3999, 'raw'], [4000, 'good'], [5000, 'perfect'], [6999, 'perfect'], [7000, 'good'], [9000, 'burnt']];
  for (const [ms, expected] of cases) assert.equal(doneness(ms), expected, `${ms}`);
});

test('완벽·좋음·덜 익음·탐', () => {
  const basic = item('basic');
  assert.equal(grade(basic, burger([patty(), 'sauce_ketchup'])), 'perfect');
  assert.equal(grade(basic, burger(['sauce_ketchup', patty()])), 'perfect', '순서는 보지 않는다');
  assert.equal(grade(basic, burger([patty('good'), 'sauce_ketchup'])), 'good');
  for (const bad of ['raw', 'burnt']) {
    assert.deepEqual(judgeBurger(basic, burger([patty('perfect', bad), 'sauce_ketchup'])), { result: 'normal', mistakes: ['doneness'] });
  }
});

test('구조가 틀리면 틀림', () => {
  const basic = item('basic');
  const ok = burger([patty(), 'sauce_ketchup']);
  for (const layers of [ok.slice(1), ok.slice(0, -1), [...ok].reverse(), [...ok, { id: 'sauce_ketchup' }], []]) {
    assert.deepEqual(judgeBurger(basic, layers), { result: 'wrong', mistakes: ['structure'] });
  }
});

test('부족·초과는 보통, 다른 메뉴는 틀림', () => {
  assert.deepEqual(judgeBurger(item('basic'), burger([patty()])).mistakes, ['ingredient']);
  assert.equal(grade(item('basic'), burger([patty(), 'sauce_ketchup', 'tomato'])), 'normal');
  assert.deepEqual(judgeBurger(item('cheese'), burger([patty(), 'sauce_ketchup'])).mistakes, ['menu'], '기본 버거 구성');
  assert.equal(grade(item('veggie'), burger([patty()])), 'wrong', '절반 미만');
  assert.equal(grade(item('veggie'), burger([patty(), 'tomato'])), 'normal', '절반');
});

test('추가·빼기 주문', () => {
  const added = item('basic', { add: ['cheese'] });
  assert.equal(grade(added, burger([patty(), 'cheese', 'sauce_ketchup'])), 'perfect', '치즈 버거 구성이어도 주문과 같으면 통과');
  const removed = item('cheese', { remove: ['cheese'] });
  assert.equal(grade(removed, burger([patty(), 'sauce_ketchup'])), 'perfect');
  const noPatty = item('cheese', { remove: ['patty_beef'] });
  assert.equal(grade(noPatty, burger(['cheese', 'sauce_ketchup'])), 'good', '패티 없으면 좋음까지');
});

test('구움 여부', () => {
  const toasted = item('basic', { toasted: true });
  assert.equal(grade(toasted, burger([patty(), 'sauce_ketchup'], true)), 'perfect');
  const half = burger([patty(), 'sauce_ketchup'], true);
  half[0] = bun('bun_bottom', false);
  assert.deepEqual(judgeBurger(toasted, half).mistakes, ['toast']);
});

test('빵 빼기 주문', () => {
  const noBun = item('basic', { remove: ['bun'] });
  assert.equal(grade(noBun, [patty(), { id: 'sauce_ketchup' }]), 'perfect');
  assert.equal(grade(noBun, burger([patty(), 'sauce_ketchup'], true)), 'normal');
});

test('주문 짝짓기: 순서 없이, 최저 등급, 사이드', () => {
  const order = { items: [item('basic'), item('cheese'), { side: 'cola' }] };
  const basic = { type: 'burger', layers: burger([patty(), 'sauce_ketchup']) };
  const cheese = { type: 'burger', layers: burger([patty('good'), 'cheese', 'sauce_ketchup']) };
  const cola = { type: 'side', id: 'cola' };
  assert.equal(judgeOrder(order, [cheese, basic]), null);
  assert.equal(judgeOrder(order, [cheese, cola]), null);
  const judged = judgeOrder(order, [cola, cheese, basic]);
  assert.equal(judged.result, 'good');
  assert.deepEqual([...judged.used].sort(), [0, 1, 2]);
  const wrongSide = judgeOrder(order, [cheese, basic, { type: 'side', id: 'cider' }]);
  assert.equal(wrongSide.result, 'wrong');
  assert.deepEqual(wrongSide.mistakes, ['side']);
});

test('환불과 팁', () => {
  assert.deepEqual(payment(3000, 'wrong'), { sale: 3000, refund: 1500, tip: 0, total: 1500 });
  assert.equal(payment(3000, 'normal').total, 3000);
  assert.equal(payment(3000, 'good').total, 3300);
  assert.equal(payment(3000, 'perfect').total, 3900);
});
