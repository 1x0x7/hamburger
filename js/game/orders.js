import { BALANCE } from '../data/balance.js';
import { ADDABLE, BURGERS, SIDES, enabledBurgers, enabledSides } from '../data/menu.js';

export const pick = (random, list) => list[Math.floor(random() * list.length)];

export const availableBurgers = (owned) => enabledBurgers.filter((id) => owned.has(`menu_${id}`));
export const availableSides = (owned) => enabledSides.filter((id) => owned.has(SIDES[id].machine));

export function maxMods(stars) {
  if (stars >= 4) return 2;
  return stars >= 2 ? 1 : 0;
}

export function burgerItem(random, owned, stars) {
  const burger = pick(random, availableBurgers(owned));
  const add = [];
  const remove = [];
  let mods = 0;
  if (maxMods(stars) > 0 && random() < BALANCE.order.modChance) {
    mods = maxMods(stars) > 1 && random() < BALANCE.order.secondModChance ? 2 : 1;
  }
  const { fillings } = BURGERS[burger];
  for (let i = 0; i < mods; i++) {
    const adds = ADDABLE.filter((id) => owned.has(id) && !add.includes(id) && !remove.includes(id));
    const removes = [...new Set(fillings), 'bun'].filter((id) => !add.includes(id) && !remove.includes(id));
    // 속재료가 모두 빠지는 주문은 만들지 않는다.
    const safe = removes.filter((id) => id === 'bun' || add.length || fillings.some((f) => f !== id && !remove.includes(f)));
    if (adds.length && (random() < 0.5 || !safe.length)) add.push(pick(random, adds));
    else if (safe.length) remove.push(pick(random, safe));
  }
  const toasted = !remove.includes('bun') && random() < BALANCE.order.toastedChance;
  return { burger, toasted, add, remove };
}

export function itemPrice(item) {
  if (item.side) return SIDES[item.side].price;
  return BURGERS[item.burger].price + item.add.length * BALANCE.order.addPrice;
}

export const orderPrice = (items) => items.reduce((sum, item) => sum + itemPrice(item), 0);

export function customerOrder(id, random, owned, stars) {
  const items = [burgerItem(random, owned, stars)];
  const sides = availableSides(owned);
  if (sides.length && random() < BALANCE.order.sideChance) items.push({ side: pick(random, sides) });
  return { id, items, price: orderPrice(items) };
}

export function deliveryOrder(id, random, owned, stars) {
  const { minItems, maxItems, priceRate } = BALANCE.delivery;
  const count = minItems + Math.floor(random() * (maxItems - minItems + 1));
  const sides = availableSides(owned);
  const items = [burgerItem(random, owned, stars)];
  while (items.length < count) {
    if (sides.length && random() < 0.3) items.push({ side: pick(random, sides) });
    else items.push(burgerItem(random, owned, stars));
  }
  return { id, items, price: Math.round(orderPrice(items) * priceRate) };
}
