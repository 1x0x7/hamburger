// 모든 수치는 임시값. 시간은 ms, 돈은 원.
export const BALANCE = {
  // 첫 출시 범위: ★1~2 버거와 콜라만 켠다.
  release: { maxStars: 2, sides: ['cola'] },

  dayLength: 150_000,
  patience: 45_000,
  queueMax: 6, // 응대 중 1명 + 뒤 5명
  arrival: { first: 1_000, base: 16_000, perDay: 800, min: 8_000, jitter: 4_000, emptyWait: 3_000 },

  // 패티 한 면: [끝나는 시각, 익힘]
  pattyStages: [[4_000, 'raw'], [5_000, 'good'], [7_000, 'perfect'], [9_000, 'good'], [Infinity, 'burnt']],
  toastTime: 4_000,
  drinkTime: 3_000,
  grillSlots: 2,
  grillSlotsUpgraded: 3,
  assemblyMax: 16,
  trayMax: 6,

  order: { sideChance: 0.5, toastedChance: 0.5, modChance: 0.4, secondModChance: 0.35, addPrice: 500 },
  tipRate: { good: 0.1, perfect: 0.3 },
  refundRate: 0.5,

  // ★n 이 되는 점수. 점수는 0 ~ (최대 ★ 점수 + repBuffer) 로 제한.
  starPoints: [0, 30, 80, 160, 280],
  repBuffer: 30,
  rep: { perfect: 3, good: 2, normal: -1, wrong: -3, left: -3 },

  delivery: {
    minStars: 2,
    first: 30_000,
    interval: 40_000,
    jitter: 30_000,
    baseTime: 40_000,
    timePerItem: 20_000,
    minItems: 2,
    maxItems: 4,
    priceRate: 1.5,
  },

  emergency: { delay: 10_000, priceRate: 2 },
  credit: { servings: 10 },

  start: {
    money: 5_000,
    stock: { bun_bottom: 15, bun_top: 15, patty_beef: 15, cheese: 10, sauce_ketchup: 15 },
    owned: ['menu_basic', 'menu_cheese', 'bun_bottom', 'bun_top', 'patty_beef', 'cheese', 'sauce_ketchup'],
  },
  // 메뉴·기계를 살 때 처음 해금되는 재료를 이만큼 함께 배달한다.
  starterQty: 5,
};
