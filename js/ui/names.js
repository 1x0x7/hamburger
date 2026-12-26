// 화면 표시 이름. 한글 이름·대사는 js/data/names.js(로직 소유)를 그대로 쓴다.
import {
  INGREDIENT_NAMES, BURGER_NAMES, SIDE_NAMES, ANIMAL_NAMES, SHOP_NAMES, MISTAKE_LINES,
  TOAST_NAMES, ADD_LABEL, REMOVE_LABEL,
} from '../data/names.js';

const DONENESS = { raw: '덜 익음', good: '좋음', perfect: '완벽', burnt: '탐' };
const PRAISE = { good: '맛있어!', perfect: '최고야!! 또 올게!' };

export const names = {
  name: (id) => INGREDIENT_NAMES[id] ?? SIDE_NAMES[id] ?? ANIMAL_NAMES[id] ?? DONENESS[id] ?? id,
  burger: (id) => BURGER_NAMES[id] ?? id,
  shopItem: (item) => SHOP_NAMES[item.id] ?? item.id,
  bread: (toasted) => `빵 ${TOAST_NAMES[toasted]}`,
  add: ADD_LABEL,
  remove: REMOVE_LABEL,
  disappoint(mistake) {
    const list = MISTAKE_LINES[mistake] ?? ['음…'];
    return list[Math.floor(Math.random() * list.length)];
  },
  praise: (result) => PRAISE[result] ?? '',
};
