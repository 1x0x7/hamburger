// 화면에 쓰는 한글 이름과 대사
export const INGREDIENT_NAMES = {
  bun_bottom: '아래 빵', bun_top: '위 빵', bun: '빵',
  patty_beef: '소고기 패티', patty_chicken: '치킨 패티', patty_shrimp: '새우 패티',
  cheese: '치즈', bacon: '베이컨', egg: '계란', lettuce: '양상추', tomato: '토마토', onion: '양파', pickle: '피클',
  sauce_ketchup: '케첩', sauce_mayo: '마요네즈', sauce_mustard: '머스타드',
  sauce_bulgogi: '불고기 소스', sauce_bbq: '바비큐 소스', sauce_chili: '칠리 소스',
};

export const BURGER_NAMES = {
  basic: '기본 버거', cheese: '치즈 버거', veggie: '야채 버거', bulgogi: '불고기 버거', chicken: '치킨 버거',
  double_cheese: '더블 치즈 버거', bacon_bbq: '베이컨 바비큐 버거', shrimp: '새우 버거',
  spicy_egg: '스파이시 에그 버거', tower: '스페셜 타워 버거',
};

export const SIDE_NAMES = { cola: '콜라', fries: '감자튀김', cider: '사이다', cheeseball: '치즈볼', shake: '밀크셰이크' };

export const ANIMAL_NAMES = { rabbit: '토끼', cat: '고양이', dog: '강아지', bear: '곰', fox: '여우', panda: '판다', tiger: '호랑이', sheep: '양', hamster: '햄스터', white_tiger: '백호' };

export const SHOP_NAMES = {
  ...INGREDIENT_NAMES,
  ...SIDE_NAMES,
  ...Object.fromEntries(Object.entries(BURGER_NAMES).map(([id, name]) => [`menu_${id}`, `${name} 메뉴`])),
  machine_drink: '음료 디스펜서',
  upgrade_grill: '그릴 한 칸 추가',
  decor_plant: '화분',
  decor_sign: '네온 간판',
};

export const TOAST_NAMES = { true: '구움', false: '안 구움' };
export const ADD_LABEL = (id) => `${INGREDIENT_NAMES[id]} 추가`;
export const REMOVE_LABEL = (id) => `${INGREDIENT_NAMES[id]} 빼기`;

// served 이벤트의 mistakes 별 실망 대사
export const MISTAKE_LINES = {
  ingredient: ['어라, 주문이랑 조금 달라요…', '뭔가 빠졌거나 더 들어간 것 같아요.'],
  doneness: ['패티 굽기가 아쉬워요…', '고기가 덜 익었거나 탄 것 같아요.'],
  toast: ['빵이 주문한 거랑 달라요.', '빵 굽기를 말씀드렸는데…'],
  structure: ['이건… 버거 모양이 아닌데요?', '빵이 있어야 할 자리에 없어요!'],
  menu: ['이건 제가 시킨 메뉴가 아니에요!', '다른 버거가 나왔어요…'],
  side: ['사이드가 다른 게 왔어요.', '제가 시킨 건 그게 아니에요.'],
};
