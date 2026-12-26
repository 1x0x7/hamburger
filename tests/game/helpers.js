import { createGame } from '../../js/game/index.js';

export function seeded(seed = 1) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 상태를 지정한 저장 데이터 */
export function makeSave(patch = {}) {
  const base = createGame().serialize();
  return { ...base, ...patch, stock: { ...base.stock, ...patch.stock }, owned: [...base.owned, ...(patch.owned ?? [])] };
}

export const STAR2 = {
  repPoints: 40,
  money: 100_000,
  owned: ['menu_veggie', 'menu_bulgogi', 'machine_drink', 'cola', 'tomato', 'lettuce', 'sauce_mayo', 'sauce_bulgogi'],
  stock: { cola: 20, tomato: 20, lettuce: 20, sauce_mayo: 20, sauce_bulgogi: 20 },
};

export function setup({ save = null, random = seeded() } = {}) {
  const game = createGame({ save, random });
  const events = [];
  game.on((e) => events.push(e));
  const ofType = (type) => events.filter((e) => e.type === type);
  return { game, events, ofType };
}

export function must(game, action) {
  const result = game.dispatch(action);
  if (!result.ok) throw new Error(`${action.type}: ${result.reason}`);
}

export function cookPatty(game, patty = 'patty_beef', front = 6_000, back = 6_000, slot = 0) {
  must(game, { type: 'grillPlace', slot, patty });
  game.tick(front);
  must(game, { type: 'grillFlip', slot });
  game.tick(back);
  must(game, { type: 'grillTake', slot });
}

/** 주문 항목대로 버거를 만들어 tray 에 올린다. */
export function makeBurger(game, item, fillingsOf) {
  const bun = !item.remove.includes('bun');
  if (bun && item.toasted) {
    must(game, { type: 'toastStart' });
    game.tick(4_000);
  }
  if (bun) must(game, { type: 'addIngredient', id: 'bun_bottom', toasted: item.toasted });
  for (const id of fillingsOf(item)) {
    if (id.startsWith('patty_')) cookPatty(game, id);
    else must(game, { type: 'addIngredient', id });
  }
  if (bun) must(game, { type: 'addIngredient', id: 'bun_top', toasted: item.toasted });
  must(game, { type: 'plate' });
}

export function makeDrink(game, id = 'cola') {
  must(game, { type: 'drinkStart', id });
  game.tick(3_000);
  must(game, { type: 'drinkTake' });
}
