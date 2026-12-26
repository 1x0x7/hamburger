// 저장 데이터 만들기(localStorage 'hamburger:save' 형식).
const stock = (n) => Object.fromEntries([
  'bun_bottom', 'bun_top', 'patty_beef', 'cheese', 'lettuce', 'tomato', 'sauce_ketchup', 'sauce_mayo', 'sauce_bulgogi', 'cola',
].map((id) => [id, n]));

export function save(overrides = {}) {
  return {
    version: 1, phase: 'ready', day: 1, money: 5000, debt: 0, repPoints: 0,
    stock: { bun_bottom: 15, bun_top: 15, patty_beef: 15, cheese: 10, sauce_ketchup: 15 },
    owned: ['menu_basic', 'menu_cheese', 'bun_bottom', 'bun_top', 'patty_beef', 'cheese', 'sauce_ketchup'],
    pending: {}, summary: null, seq: 0,
    ...overrides,
  };
}

/** ★2, 첫 출시 품목 전부 보유 */
export function star2(overrides = {}) {
  return save({
    day: 3, money: 40000, repPoints: 40,
    stock: stock(30),
    owned: ['menu_basic', 'menu_cheese', 'menu_veggie', 'menu_bulgogi', 'machine_drink', ...Object.keys(stock(0))],
    ...overrides,
  });
}
