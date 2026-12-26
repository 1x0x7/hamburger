import { BALANCE } from '../data/balance.js';
import { BURGERS, BUNS, PATTIES } from '../data/menu.js';

export const GRADES = ['wrong', 'normal', 'good', 'perfect'];
const rank = (result) => GRADES.indexOf(result);

export function doneness(progress) {
  return BALANCE.pattyStages.find(([until]) => progress < until)[1];
}

/** 추가·빼기를 반영한 속재료 */
export function expectedFillings(item) {
  return [...BURGERS[item.burger].fillings.filter((f) => !item.remove.includes(f)), ...item.add];
}

function counts(list) {
  const map = new Map();
  for (const id of list) map.set(id, (map.get(id) ?? 0) + 1);
  return map;
}

function sameMultiset(a, b) {
  if (a.length !== b.length) return false;
  const cb = counts(b);
  return [...counts(a)].every(([id, n]) => cb.get(id) === n);
}

function isOtherMenu(item, fillings, expected) {
  const other = Object.entries(BURGERS).some(([id, b]) => id !== item.burger && sameMultiset(fillings, b.fillings));
  if (other) return true;
  const want = counts(expected);
  const have = counts(fillings);
  const matched = [...want].filter(([id, n]) => have.get(id) === n).length;
  return matched < want.size / 2;
}

/** layers: 조립대와 같은 형식, 아래부터 */
export function judgeBurger(item, layers) {
  const noBun = item.remove.includes('bun');
  const fillings = layers.filter((l) => !BUNS.includes(l.id)).map((l) => l.id);
  const buns = layers.filter((l) => BUNS.includes(l.id));

  if (!noBun) {
    const structured = buns.length === 2 && layers[0].id === 'bun_bottom' && layers.at(-1).id === 'bun_top';
    if (!structured) return { result: 'wrong', mistakes: ['structure'] };
  }

  const mistakes = [];
  const expected = expectedFillings(item);
  if (!sameMultiset(fillings, expected)) {
    if (isOtherMenu(item, fillings, expected)) return { result: 'wrong', mistakes: ['menu'] };
    mistakes.push('ingredient');
  } else if (noBun && buns.length > 0) {
    mistakes.push('ingredient');
  }

  const patties = layers.filter((l) => PATTIES.includes(l.id));
  const sides = patties.flatMap((l) => l.doneness ?? ['raw', 'raw']);
  if (sides.some((d) => d === 'raw' || d === 'burnt')) mistakes.push('doneness');
  if (!noBun && buns.some((b) => Boolean(b.toasted) !== item.toasted)) mistakes.push('toast');

  if (mistakes.length) return { result: 'normal', mistakes };
  const perfect = patties.length > 0 && sides.every((d) => d === 'perfect');
  return { result: perfect ? 'perfect' : 'good', mistakes };
}

// 버거 항목과 tray 버거의 모든 짝 중 최저 등급이 가장 높고, 합이 높고, 실수가 적은 것.
function bestMatch(items, burgers) {
  const table = items.map((item) => burgers.map((b) => judgeBurger(item, b.layers)));
  let best = null;
  const used = new Set();
  const picked = [];
  const walk = (i) => {
    if (i === items.length) {
      const judged = picked.map((j, k) => table[k][j]);
      const score = [
        Math.min(3, ...judged.map((r) => rank(r.result))),
        judged.reduce((s, r) => s + rank(r.result), 0),
        -judged.reduce((s, r) => s + r.mistakes.length, 0),
      ];
      const diff = best ? score.map((v, k) => v - best.score[k]).find((d) => d !== 0) : 1;
      if (diff > 0) best = { score, judged, used: [...picked] };
      return;
    }
    for (let j = 0; j < burgers.length; j++) {
      if (used.has(j)) continue;
      used.add(j);
      picked.push(j);
      walk(i + 1);
      picked.pop();
      used.delete(j);
    }
  };
  walk(0);
  return best;
}

/**
 * 주문과 tray 를 채점한다. 버거·사이드 수가 모자라면 null.
 * 돌려주는 used 는 사용한 tray 위치.
 */
export function judgeOrder(order, tray) {
  const burgerItems = order.items.filter((i) => i.burger);
  const sideItems = order.items.filter((i) => i.side);
  const indexed = tray.map((t, index) => ({ ...t, index }));
  const burgers = indexed.filter((t) => t.type === 'burger');
  const sides = indexed.filter((t) => t.type === 'side');
  if (burgers.length < burgerItems.length || sides.length < sideItems.length) return null;

  const match = bestMatch(burgerItems, burgers);
  const used = match.used.map((j) => burgers[j].index);
  const judged = [...match.judged];

  const free = [...sides];
  const unmatched = [];
  for (const item of sideItems) {
    const k = free.findIndex((s) => s.id === item.side);
    if (k < 0) unmatched.push(item);
    else used.push(free.splice(k, 1)[0].index);
  }
  for (let n = 0; n < unmatched.length; n++) {
    used.push(free.shift().index);
    judged.push({ result: 'wrong', mistakes: ['side'] });
  }

  return {
    result: GRADES[Math.min(3, ...judged.map((r) => rank(r.result)))],
    mistakes: [...new Set(judged.flatMap((r) => r.mistakes))],
    used,
  };
}

/** 주문 값에 대한 정가·환불·팁 */
export function payment(price, result) {
  const refund = result === 'wrong' ? Math.round(price * BALANCE.refundRate) : 0;
  const tip = Math.round((price * (BALANCE.tipRate[result] ?? 0)) / 100) * 100;
  return { sale: price, refund, tip, total: price - refund + tip };
}
