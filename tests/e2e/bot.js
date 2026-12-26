// 실제 마우스/터치 입력으로 주문을 만드는 봇.
import { BURGERS } from '../../js/data/menu.js';

const bin = (id) => `[data-drag="${id.startsWith('patty_') ? 'patty' : 'ing'}:${id}"]`;

export const expected = (item) => [...BURGERS[item.burger].fillings.filter((f) => !item.remove.includes(f)), ...item.add];

export async function cookPatties(p, ids) {
  for (let i = 0; i < ids.length; i++) await p.drag(bin(ids[i]), `[data-drop="slot:${i}"]`);
  await p.advance(5300);
  for (let i = 0; i < ids.length; i++) await p.tap(`[data-drag="grill:${i}"]`);
  await p.advance(5300);
}

export async function toast(p) {
  const s = await p.state();
  if (s.toaster.status === 'empty') await p.tap('.toaster');
  await p.advance(4200);
}

/** 버거 하나를 조립대에 쌓고 담는다. patties 는 이미 그릴에 구워져 있어야 한다(slot 순서). */
export async function buildBurger(p, item, { slots = [] } = {}) {
  const noBun = item.remove.includes('bun');
  const bun = async (id) => {
    if (noBun) return;
    if (item.toasted) await p.tap(`[data-drag="toasted:${id}"]`);
    else await p.tap(bin(id));
  };
  await bun('bun_bottom');
  let next = 0;
  for (const id of expected(item)) {
    if (id.startsWith('patty_')) await p.drag(`[data-drag="grill:${slots[next++]}"]`, '.assembly');
    else await p.tap(bin(id));
  }
  await bun('bun_top');
  await p.tap('.main-btn'); // 담기
}

export async function pourDrink(p, id = 'cola') {
  await p.tap(`[data-drag="drink:${id}"]`);
  await p.advance(3200);
  await p.tap(`[data-drag="drink:${id}"]`);
}

/** 주문 전체를 tray 에 만든다. 패티는 버거마다 따로 굽는다. */
export async function makeOrder(p, order) {
  for (const item of order.items) {
    if (item.side) {
      await pourDrink(p, item.side);
      continue;
    }
    const patties = expected(item).filter((id) => id.startsWith('patty_'));
    const needToast = item.toasted && !item.remove.includes('bun');
    for (let i = 0; i < patties.length; i++) await p.drag(bin(patties[i]), `[data-drop="slot:${i}"]`);
    if (needToast) await p.tap('.toaster');
    if (patties.length) {
      await p.advance(5300);
      for (let i = 0; i < patties.length; i++) await p.tap(`[data-drag="grill:${i}"]`);
      await p.advance(5300);
    } else if (needToast) await p.advance(4200);
    await buildBurger(p, item, { slots: patties.map((_, i) => i) });
  }
}

/** 영업이 끝날 때까지 손님과 배달을 처리한다. */
export async function playDay(p, { onLoop } = {}) {
  for (;;) {
    let s = await p.state();
    if (s.phase !== 'open') return s;
    await onLoop?.(s);
    const customer = s.queue[0];
    if (!customer) {
      await p.advance(1000);
      continue;
    }
    await makeOrder(p, customer.order);
    s = await p.state();
    if (s.phase !== 'open') return s;
    if (s.queue[0]?.id !== customer.id) {
      // 만드는 사이에 손님이 나갔다. 만든 것은 버린다.
      for (let i = s.tray.length - 1; i >= 0; i--) await p.drag(`[data-drag="tray:${i}"]`, '.trash');
      continue;
    }
    await p.tap('.main-btn'); // 서빙
    s = await p.state();
    if (s.queue[0]?.id === customer.id) throw new Error(`서빙 실패: ${JSON.stringify({ order: customer.order, tray: s.tray })}`);
  }
}
