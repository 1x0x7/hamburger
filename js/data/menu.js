import { BALANCE } from './balance.js';

export const BUNS = ['bun_bottom', 'bun_top'];
export const PATTIES = ['patty_beef', 'patty_chicken', 'patty_shrimp'];
export const ADDABLE = ['cheese', 'lettuce', 'tomato', 'onion', 'pickle'];
export const ANIMALS = ['rabbit', 'cat', 'dog', 'bear', 'fox', 'panda', 'tiger', 'sheep', 'hamster', 'white_tiger'];

// 재료 1개 값
export const INGREDIENT_PRICE = {
  bun_bottom: 100, bun_top: 100,
  patty_beef: 500, patty_chicken: 600, patty_shrimp: 700,
  cheese: 200, bacon: 300, egg: 200, lettuce: 150, tomato: 150, onion: 100, pickle: 100,
  sauce_ketchup: 50, sauce_mayo: 50, sauce_mustard: 50, sauce_bulgogi: 100, sauce_bbq: 100, sauce_chili: 100,
};

// fillings: 아래부터
export const BURGERS = {
  basic: { star: 1, price: 3000, fillings: ['patty_beef', 'sauce_ketchup'] },
  cheese: { star: 1, price: 3500, fillings: ['patty_beef', 'cheese', 'sauce_ketchup'] },
  veggie: { star: 2, price: 4000, fillings: ['sauce_mayo', 'patty_beef', 'tomato', 'lettuce'] },
  bulgogi: { star: 2, price: 4500, fillings: ['sauce_mayo', 'patty_beef', 'sauce_bulgogi', 'lettuce'] },
  chicken: { star: 3, price: 4500, fillings: ['sauce_mayo', 'patty_chicken', 'lettuce'] },
  double_cheese: { star: 3, price: 5500, fillings: ['patty_beef', 'cheese', 'patty_beef', 'cheese', 'pickle', 'sauce_mustard'] },
  bacon_bbq: { star: 4, price: 6000, fillings: ['patty_beef', 'cheese', 'bacon', 'onion', 'sauce_bbq'] },
  shrimp: { star: 4, price: 5000, fillings: ['sauce_mayo', 'patty_shrimp', 'lettuce'] },
  spicy_egg: { star: 5, price: 6500, fillings: ['patty_beef', 'egg', 'tomato', 'onion', 'sauce_chili'] },
  tower: { star: 5, price: 9000, fillings: ['sauce_mayo', 'patty_beef', 'cheese', 'bacon', 'egg', 'tomato', 'lettuce', 'sauce_bbq'] },
};

export const SIDES = {
  cola: { star: 2, price: 1500, unitCost: 300, machine: 'machine_drink' },
  fries: { star: 3, price: 2000, unitCost: 400, machine: 'machine_fryer' },
  cider: { star: 4, price: 1500, unitCost: 300, machine: 'machine_drink' },
  cheeseball: { star: 4, price: 2500, unitCost: 500, machine: 'machine_fryer' },
  shake: { star: 5, price: 3000, unitCost: 700, machine: 'machine_shake' },
};

export const enabledBurgers = Object.keys(BURGERS).filter((id) => BURGERS[id].star <= BALANCE.release.maxStars);
export const enabledSides = BALANCE.release.sides;

// 재료는 그 재료를 처음 쓰는 버거의 ★부터 살 수 있다. 출시 범위에서 안 쓰는 재료는 목록에 없다.
function ingredientStars() {
  const stars = { bun_bottom: 1, bun_top: 1 };
  for (const id of enabledBurgers) {
    for (const f of BURGERS[id].fillings) stars[f] = Math.min(stars[f] ?? 5, BURGERS[id].star);
  }
  return stars;
}

const MENU_PRICE = { veggie: 8000, bulgogi: 10000 };

export const SHOP = [
  ...Object.entries(ingredientStars()).map(([id, starReq]) => ({ id, type: 'ingredient', price: INGREDIENT_PRICE[id], starReq })),
  ...enabledSides.map((id) => ({ id, type: 'side', price: SIDES[id].unitCost, starReq: SIDES[id].star })),
  ...enabledBurgers.map((id) => ({ id: `menu_${id}`, type: 'menu', price: MENU_PRICE[id] ?? 0, starReq: BURGERS[id].star })),
  { id: 'machine_drink', type: 'machine', price: 12000, starReq: 2 },
  { id: 'upgrade_grill', type: 'upgrade', price: 15000, starReq: 2 },
  { id: 'decor_plant', type: 'decor', price: 4000, starReq: 1 },
  { id: 'decor_sign', type: 'decor', price: 7000, starReq: 2 },
];
