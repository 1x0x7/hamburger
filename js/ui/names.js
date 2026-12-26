// js/data/names.js(로직 소유)가 없을 때 쓰는 표시용 한글 이름.
const base = {
  bun_bottom: '아랫빵', bun_top: '윗빵', bun: '빵',
  patty_beef: '패티', patty_chicken: '치킨 패티', patty_shrimp: '새우 패티',
  cheese: '치즈', bacon: '베이컨', egg: '계란', lettuce: '양상추', tomato: '토마토', onion: '양파', pickle: '피클',
  sauce_ketchup: '케첩', sauce_mayo: '마요네즈', sauce_mustard: '머스타드', sauce_bulgogi: '불고기 소스', sauce_bbq: '바비큐 소스', sauce_chili: '칠리 소스',
  basic: '기본 버거', cheese_burger: '치즈 버거', veggie: '야채 버거', bulgogi: '불고기 버거', chicken: '치킨 버거', double_cheese: '더블 치즈', bacon_bbq: '베이컨 바비큐', shrimp: '새우 버거', spicy_egg: '스파이시 에그', tower: '스페셜 타워',
  cola: '콜라', fries: '감자튀김', cider: '사이다', cheeseball: '치즈볼', shake: '밀크셰이크',
  rabbit: '토끼', cat: '고양이', dog: '강아지', bear: '곰', fox: '여우', panda: '판다',
  raw: '덜 익음', good: '좋음', perfect: '완벽', burnt: '탐',
  machine_drink: '음료 디스펜서', upgrade_grill: '그릴 확장', decor_plant: '화분 장식',
};

const lines = {
  ingredient: '어… 내가 시킨 거랑 좀 달라.',
  doneness: '고기 굽기가 아쉬워…',
  toast: '빵은 그렇게 말한 적 없는데?',
  structure: '이건 버거가 아니잖아!',
  menu: '내가 시킨 메뉴가 아니야!',
  side: '사이드는 어디 갔어?',
};
const praise = { good: '맛있어!', perfect: '최고야!! 또 올게!' };

export function fallbackNames(mod) {
  const data = mod?.names ?? mod?.default ?? mod ?? {};
  const find = (id) => {
    for (const key of ['ingredients', 'burgers', 'sides', 'customers', 'doneness', 'shop']) {
      if (data[key]?.[id]) return data[key][id];
    }
    return typeof data[id] === 'string' ? data[id] : null;
  };
  const burger = (id) => data.burgers?.[id] ?? base[id === 'cheese' ? 'cheese_burger' : id] ?? id;
  const name = (id) => find(id) ?? base[id] ?? id;
  return {
    name,
    burger,
    shopItem(item) {
      if (item.type === 'menu') return `${burger(item.id.replace(/^menu_/, ''))} 메뉴`;
      if (item.id.startsWith('decor_')) return find(item.id) ?? base[item.id] ?? `장식 ${item.id.slice(6)}`;
      return name(item.id);
    },
    disappoint: (m) => data.disappoint?.[m] ?? data.mistakes?.[m] ?? lines[m] ?? '음…',
    praise: (r) => praise[r] ?? '',
  };
}

// 그림이 없을 때 주문 창의 버거 모습을 색 띠로 그리기 위한 속재료(아래부터). 판정에는 쓰지 않는다.
export const burgerLook = {
  basic: ['patty_beef', 'sauce_ketchup'],
  cheese: ['patty_beef', 'cheese', 'sauce_ketchup'],
  veggie: ['sauce_mayo', 'patty_beef', 'tomato', 'lettuce'],
  bulgogi: ['sauce_mayo', 'patty_beef', 'sauce_bulgogi', 'lettuce'],
  chicken: ['sauce_mayo', 'patty_chicken', 'lettuce'],
  double_cheese: ['patty_beef', 'cheese', 'patty_beef', 'cheese', 'pickle', 'sauce_mustard'],
  bacon_bbq: ['patty_beef', 'cheese', 'bacon', 'onion', 'sauce_bbq'],
  shrimp: ['sauce_mayo', 'patty_shrimp', 'lettuce'],
  spicy_egg: ['patty_beef', 'egg', 'tomato', 'onion', 'sauce_chili'],
  tower: ['sauce_mayo', 'patty_beef', 'cheese', 'bacon', 'egg', 'tomato', 'lettuce', 'sauce_bbq'],
};
