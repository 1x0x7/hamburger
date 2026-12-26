// 실행: npm run e2e  (화면 캡처를 남기려면 SHOTS=폴더)
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, serve, open } from './harness.js';
import { buildBurger, cookPatties, expected, makeOrder, playDay, pourDrink } from './bot.js';
import { save, star2 } from './fixtures.js';
import { MISTAKE_LINES } from '../../js/data/names.js';

const SHOTS = process.env.SHOTS;
let server;
let browser;
before(async () => {
  server = await serve();
  browser = await chromium.launch();
  if (SHOTS) await mkdir(SHOTS, { recursive: true });
});
after(async () => {
  await browser?.close();
  server?.close();
});

for (const profile of ['pc', 'phone']) {
  describe(profile, () => {
    const shot = (p, name) => SHOTS && p.shot(`${SHOTS}/${profile}-${name}.png`);
    const start = (options) => open(browser, server.url, profile, options);
    const startDay = async (p) => {
      await p.tap('.screen .btn.big');
      await p.advance(1300);
    };
    const bubbles = (p) => p.page.locator('.bubble').allTextContents();

    test('첫날 안내 → 150초 영업 → 정산 → 상점 → 트럭 → 다음 날', async () => {
      const p = await start({ tutorial: true });
      await shot(p, 'ready');
      await startDay(p);
      assert.equal(await p.page.locator('.tutorial').isVisible(), true);
      const paused = (await p.state()).timeLeft;
      await shot(p, 'tutorial');
      for (let i = 0; i < 8 && await p.page.locator('.tutorial').isVisible(); i++) await p.tap('.tutorial .btn:not(.gray)');
      assert.equal(await p.page.locator('.tutorial').isVisible(), false);
      assert.ok(paused - (await p.state()).timeLeft < 600, '안내 중에는 시간이 멈춘다');

      let shotPlay = false;
      let sawEvening = false;
      const end = await playDay(p, {
        onLoop: async (s) => {
          const evening = await p.page.locator('#stage.evening').count() === 1;
          if (s.timeLeft > 60_000) assert.equal(evening, false, `낮이어야 함 ${s.timeLeft}`);
          else {
            assert.equal(evening, true, `저녁이어야 함 ${s.timeLeft}`);
            if (!sawEvening) { await p.advance(3500); await shot(p, 'evening'); }
            sawEvening = true;
          }
          if (!shotPlay && s.queue.length) {
            await p.tap('.customer.front');
            await shot(p, 'play');
            shotPlay = true;
          }
        },
      });
      assert.equal(sawEvening, true);
      assert.equal(end.phase, 'closed');
      assert.ok(end.summary.served >= 6, `served=${end.summary.served}`);
      const served = await p.events('served');
      assert.deepEqual([...new Set(served.map((e) => e.result))], ['perfect']);
      const { sales, tips, refunds, debtPaid } = end.summary;
      assert.equal(end.money, 5000 + sales + tips - refunds - debtPaid);
      await shot(p, 'summary');

      await p.tap('.screen .btn.big'); // 상점으로
      await shot(p, 'shop-stock');
      const card = (name) => `.card:has(b:text-is("${name}"))`;
      await p.tap(`${card('소고기 패티')} .btn`);
      await p.tap('.shop-head .tab >> nth=1');
      await shot(p, 'shop-store');
      await p.tap('.shop-head .tab >> nth=0');
      const before = await p.state();
      await p.tap('.shop-foot .btn'); // 다음 날
      const next = await p.state();
      assert.equal(next.phase, 'ready');
      assert.equal(next.day, 2);
      assert.equal(next.stock.patty_beef, before.stock.patty_beef + 5);
      assert.deepEqual((await p.events('truckArrived')).at(-1).items, [{ id: 'patty_beef', qty: 5 }]);
      assert.equal(await p.page.locator('.truck').isVisible(), true);
      await p.advance(1200);
      await shot(p, 'truck');
      await startDay(p);
      assert.equal((await p.state()).phase, 'open');
      assert.equal(await p.page.locator('.tutorial').isVisible(), false);
      assert.equal(await p.page.locator('#stage.evening').count(), 0, '다음 날은 다시 낮');
      assert.deepEqual(p.errors, []);
      await p.close();
    });

    test('배달 주문: 수락 → 만들기 → 배달 서빙, 거절', async () => {
      const p = await start({ save: star2() });
      await startDay(p);
      await waitDelivery(p);
      const { delivery, money, repPoints } = await p.state();
      const lefts = (await p.events('customerLeft')).length;
      assert.ok(delivery, '배달 제안');
      await shot(p, 'delivery-offer');
      await p.tap('.delivery-box .btn >> nth=0');
      assert.equal((await p.state()).delivery.accepted, true);
      await shot(p, 'delivery-order');
      await p.tap('.close');
      await makeOrder(p, delivery.order);
      const s = await p.state();
      assert.ok(s.delivery, '제한 시간 안에 만들 수 있어야 함');
      await shot(p, 'delivery-ready');
      await p.drag('[data-drag="tray:0"]', '.delivery-box .delivery-text');
      const done = await p.state();
      assert.equal(done.delivery, null);
      const served = (await p.events('served')).at(-1);
      // 패티를 뺀 버거가 섞이면 '좋음'까지다.
      const noPatty = delivery.order.items.some((i) => i.burger && !expected(i).some((id) => id.startsWith('patty_')));
      assert.equal(served.result, noPatty ? 'good' : 'perfect', JSON.stringify({ order: delivery.order, served }));
      assert.equal(done.money - money, served.money);
      // 만드는 동안 떠난 손님 몫(-3)만 빼면 평판은 줄지 않는다.
      assert.ok(done.repPoints + ((await p.events('customerLeft')).length - lefts) * 3 >= repPoints);
      assert.equal((await p.events('deliveryEnded')).at(-1).result, 'done');

      assert.deepEqual(p.errors, []);
      await p.close();
    });

    test('배달 거절·시간 초과는 불이익이 없다', async () => {
      const p = await start({ save: star2() });
      await startDay(p);
      const same = async (act, result) => {
        await waitDelivery(p);
        const before = await p.state();
        const lefts = (await p.events('customerLeft')).length;
        await act(before);
        const after = await p.state();
        assert.equal(after.delivery, null);
        assert.equal((await p.events('deliveryEnded')).at(-1).result, result);
        assert.equal(after.money, before.money);
        // 그 사이에 떠난 손님 몫은 뺀다.
        const left = ((await p.events('customerLeft')).length - lefts) * 3;
        assert.equal(after.repPoints, before.repPoints - left);
      };
      await same(() => p.tap('.delivery-box .btn.gray'), 'declined');
      await same((s) => p.advance(s.delivery.timeLeft + 200), 'expired');
      assert.deepEqual(p.errors, []);
      await p.close();
    });

    test('실수 대사: 덜 익음·구움·재료·구조·메뉴, 보내기', async () => {
      const p = await start({ save: star2({ repPoints: 0, owned: save().owned, stock: save().stock }) });
      await startDay(p);
      const waitCustomer = async () => {
        for (let i = 0; i < 40 && !(await p.state()).queue.length; i++) await p.advance(1000);
        const c = (await p.state()).queue[0];
        assert.ok(c);
        return c;
      };
      const lineFor = async (kind) => {
        const texts = await bubbles(p);
        assert.ok(texts.some((t) => MISTAKE_LINES[kind].some((line) => t.startsWith(line))), `${kind}: ${texts}`);
      };
      const serveAndCheck = async (result, kind, name) => {
        await p.tap('.main-btn');
        const served = (await p.events('served')).at(-1);
        assert.equal(served.result, result);
        assert.equal(served.mistakes[0], kind, JSON.stringify(served.mistakes));
        await lineFor(kind);
        await shot(p, `mistake-${name ?? kind}`);
        await p.advance(2500);
      };
      const plate = async (ids) => {
        for (const id of ids) await p.tap(`[data-drag="ing:${id}"]`);
        await p.tap('.main-btn');
      };

      // 뒤집지 않은 패티 = 덜 익음
      let c = await waitCustomer();
      let item = c.order.items[0];
      await p.drag('[data-drag="patty:patty_beef"]', '[data-drop="slot:0"]');
      if (item.toasted) { await p.tap('.toaster'); await p.advance(4200); }
      const bun = (id, toasted) => p.tap(toasted ? `[data-drag="toasted:${id}"]` : `[data-drag="ing:${id}"]`);
      await bun('bun_bottom', item.toasted);
      await p.drag('[data-drag="grill:0"]', '.assembly');
      for (const id of BURGER_FILLINGS[item.burger].slice(1)) await p.tap(`[data-drag="ing:${id}"]`);
      await bun('bun_top', item.toasted);
      await p.tap('.main-btn');
      await serveAndCheck('normal', 'doneness');

      // 구움 반대
      c = await waitCustomer();
      item = c.order.items[0];
      await cookPatties(p, ['patty_beef']);
      await buildBurger(p, { ...item, toasted: !item.toasted, ...(await toastIf(p, !item.toasted)) }, { slots: [0] });
      await serveAndCheck('normal', 'toast');

      // 빵 없이
      await waitCustomer();
      await plate(['sauce_ketchup']);
      await serveAndCheck('wrong', 'structure');

      // 빵 두 장뿐 = 속재료 절반 미만 = 다른 메뉴
      await waitCustomer();
      await plate(['bun_bottom', 'bun_top']);
      await serveAndCheck('wrong', 'menu');

      // 재료 하나 더
      c = await waitCustomer();
      item = c.order.items[0];
      await cookPatties(p, ['patty_beef']);
      const extra = { ...item, add: ['sauce_ketchup'] };
      await buildBurger(p, { ...extra, ...(await toastIf(p, item.toasted)) }, { slots: [0] });
      await serveAndCheck('normal', 'ingredient');

      // 보내기
      await waitCustomer();
      const rep = (await p.state()).repPoints;
      await p.tap('.customer.front');
      await p.tap('.order-window .btn.gray');
      assert.ok((await bubbles(p)).some((t) => t.includes('다른 가게')), await bubbles(p));
      assert.ok((await p.state()).repPoints <= rep);
      assert.deepEqual(p.errors, []);
      await p.close();
    });

    test('저장 후 새로고침: ready · open · closed(주문 대기)', async () => {
      const p = await start({ save: star2() });
      const pick = ({ day, money, debt, repPoints, stars, stock }) => ({ day, money, debt, repPoints, stars, stock });
      const initial = pick(await p.state());
      await p.reload();
      assert.deepEqual(pick(await p.state()), initial);

      await startDay(p);
      await pourDrink(p);
      await p.reload();
      let s = await p.state();
      assert.equal(s.phase, 'ready', '영업 중 새로고침은 그날을 다시 시작');
      assert.deepEqual(pick(s), initial);

      await startDay(p);
      await playDay(p);
      await p.tap('.screen .btn.big');
      await p.tap('.card:has(b:text-is("콜라")) .btn');
      const closed = pick(await p.state());
      const summary = (await p.state()).summary;
      await p.reload();
      s = await p.state();
      assert.equal(s.phase, 'closed');
      assert.deepEqual(pick(s), closed);
      assert.deepEqual(s.summary, summary);
      await p.tap('.screen .btn.big');
      await p.tap('.shop-foot .btn');
      assert.equal((await p.state()).stock.cola, closed.stock.cola + 5, '대기 주문이 새로고침 뒤에도 도착');
      await p.reload();
      assert.equal((await p.state()).day, initial.day + 1);
      assert.deepEqual(p.errors, []);
      await p.close();
    });

    test('긴급 배달(2배 값, 10초)과 외상', async () => {
      const p = await start({ save: save({ money: 100, stock: {} }) });
      await startDay(p);
      let s = await p.state();
      assert.equal(s.money, 100);
      assert.equal(s.debt, 7500);
      assert.equal(s.stock.patty_beef, 10);
      await p.close();

      const q = await start({ save: save({ money: 50000, stock: { bun_bottom: 15, bun_top: 15 } }) });
      await startDay(q);
      await q.tap('[data-drag="patty:patty_beef"]');
      assert.equal(await q.page.locator('.dialog').isVisible(), true);
      await q.tap('.dialog .btn >> nth=0');
      s = await q.state();
      assert.equal(s.money, 50000 - 500 * 5 * 2);
      assert.equal(s.incoming[0].qty, 5);
      await q.advance(10_200);
      assert.equal((await q.state()).stock.patty_beef, 5);
      assert.deepEqual(q.errors, []);
      await q.close();
    });

    test('M1: 배달 창이 열려 있어도 서빙은 손님에게, 배달은 버튼과 창 끌기로', async () => {
      const p = await start({ save: star2() });
      await startDay(p);
      await waitDelivery(p);
      await dismissAll(p);
      await p.advance(4000);
      await p.tap('.delivery-box .btn >> nth=0'); // 수락 → 배달 창이 열린다
      assert.equal(await p.page.locator('.order-window').isVisible(), true);
      const { queue, delivery } = await p.state();
      await makeOrder(p, queue[0].order);
      await p.tap('.main-btn');
      assert.equal((await p.events('served')).at(-1)?.orderId, queue[0].order.id);
      assert.ok((await p.state()).delivery, '배달은 그대로');

      await makeOrder(p, delivery.order);
      if (!(await p.page.locator('.order-window').isVisible())) await p.tap('.delivery-box .btn >> nth=0');
      await shot(p, 'delivery-buttons');
      await p.drag('[data-drag="tray:0"]', '.order-window');
      assert.equal((await p.events('served')).at(-1).orderId, delivery.order.id);
      assert.equal((await p.events('deliveryEnded')).at(-1).result, 'done');
      assert.deepEqual(p.errors, []);
      await p.close();
    });

    test('마감 뒤 배달: 조리해서 완료하면 정산', async () => {
      const p = await lateDelivery(start, startDay);
      let s = await p.state();
      assert.equal(s.phase, 'open');
      assert.equal(s.timeLeft, 0);
      assert.equal(await p.page.locator('.closing').isVisible(), true);
      await shot(p, 'closing');
      const { order } = s.delivery;
      await makeOrder(p, order);
      await p.tap('.delivery-box .btn >> nth=1'); // 배달
      s = await p.state();
      assert.equal(s.phase, 'closed', JSON.stringify({ order, tray: s.tray, delivery: s.delivery }));
      assert.equal((await p.events('deliveryEnded')).at(-1).result, 'done');
      const { sales, tips, refunds } = s.summary;
      assert.ok(sales >= order.price);
      assert.equal(s.money, 40000 + sales + tips - refunds);
      assert.deepEqual(p.errors, []);
      await p.close();
    });

    test('마감 뒤 배달: 시간 초과면 정산, 불이익 없음', async () => {
      const p = await lateDelivery(start, startDay);
      const before = await p.state();
      await p.advance(before.delivery.timeLeft + 300);
      const s = await p.state();
      assert.equal(s.phase, 'closed');
      assert.equal(s.money, before.money);
      assert.equal(s.repPoints, before.repPoints);
      assert.equal((await p.events('deliveryEnded')).at(-1).result, 'expired');
      assert.equal(await p.page.locator('.closing').isVisible(), false);
      assert.deepEqual(p.errors, []);
      await p.close();
    });

    test('마감 순간 미수락 배달 제안은 만료', async () => {
      for (let seed = 1; ; seed++) {
        assert.ok(seed <= 12, '마감 때 남은 제안을 만들지 못함');
        const p = await start({ save: star2(), seed });
        await startDay(p);
        while ((await p.state()).timeLeft > 500) await p.advance(Math.min(1000, (await p.state()).timeLeft - 400));
        const offered = Boolean((await p.state()).delivery);
        if (offered) {
          await p.advance(1000);
          assert.equal((await p.state()).delivery, null);
          assert.equal((await p.events('deliveryEnded')).at(-1).result, 'expired');
        }
        await p.close();
        if (offered) break;
      }
    });

    test('L1: 남은 구운 빵을 쓰레기통에 버린다', async () => {
      const p = await start({ save: star2() });
      await startDay(p);
      const stockBefore = (await p.state()).stock.bun_top;
      for (const source of ['[data-drag="toasted:bun_top"]', '.toaster']) {
        await p.tap('.toaster');
        await p.advance(4200);
        await p.tap('[data-drag="toasted:bun_bottom"]');
        await p.drag(source, '.trash');
        const s = await p.state();
        assert.equal(s.toaster.status, 'empty', source);
        assert.equal(s.assembly.length, 1, '조립대는 그대로');
        await p.drag('[data-drag="stack"]', '.trash');
      }
      assert.equal((await p.state()).stock.bun_top, stockBefore - 2);
      assert.deepEqual(p.errors, []);
      await p.close();
    });

    test('L2: 터치 영역 32px 이상', async () => {
      const p = await start({ save: star2() });
      await startDay(p);
      await p.tap('.toaster');
      await p.advance(4200);
      await p.tap('.customer.front');
      const small = () => p.page.evaluate(() => {
        const k = document.getElementById('stage').getBoundingClientRect().width / 480;
        return [...document.querySelectorAll('#stage [data-drag], #stage button')]
          .filter((n) => n.getClientRects().length)
          .map((n) => {
            const r = n.getBoundingClientRect();
            const a = getComputedStyle(n, '::after');
            const extra = (v) => (a.content === 'none' ? 0 : -(parseFloat(v) || 0));
            return [n.dataset.drag ?? `${n.className} ${n.textContent}`, r.width / k + extra(a.left) + extra(a.right), r.height / k + extra(a.top) + extra(a.bottom)];
          })
          .filter(([, w, h]) => w < 31.9 || h < 31.9);
      });
      assert.deepEqual(await small(), []);
      // 겹친 구운 빵 두 개는 각각 눌린다.
      await p.tap('[data-drag="toasted:bun_bottom"]');
      await p.tap('[data-drag="toasted:bun_top"]');
      assert.deepEqual((await p.state()).assembly.map((l) => l.id), ['bun_bottom', 'bun_top']);
      await p.close();
    });

    test('L4·L5·L6: 음소거 버튼, 가게 탭 8칸, 0원', async () => {
      const p = await start({ save: star2({ phase: 'closed', summary: { sales: 0, tips: 0, refunds: 0, debtPaid: 0, served: 0, left: 0 } }) });
      const muted = () => p.page.evaluate(() => localStorage.getItem('hamburger:muted'));
      await p.tap('.mute'); // 정산 화면
      assert.equal(await muted(), '1');
      assert.equal(await p.page.locator('.screen dl').textContent().then((t) => t.includes('-0원')), false);
      await p.tap('.screen .btn.big');
      // 상점: 탭 버튼의 왼쪽 끝을 눌러도 음소거가 아니라 탭이 눌려야 한다.
      const hits = await p.page.evaluate(() => [...document.querySelectorAll('.shop-head .tab')].map((tab) => {
        const r = tab.getBoundingClientRect();
        return [0.04, 0.5, 0.96].every((f) => document.elementFromPoint(r.x + r.width * f, r.y + r.height / 2) === tab);
      }));
      await p.tap('.shop-head .tab >> nth=1');
      await shot(p, 'shop-store');
      const clipped = await p.page.evaluate(() => {
        const list = document.querySelector('.shop-list').getBoundingClientRect();
        const cards = [...document.querySelectorAll('.shop-list .card')];
        return [cards.length, cards.filter((c) => c.getBoundingClientRect().bottom > list.bottom + 1).length];
      });
      assert.deepEqual(clipped, [8, 0]);
      assert.deepEqual(hits, [true, true], '음소거 터치 영역이 상점 탭을 가림');
      await p.tap('.shop-foot .btn');
      await p.tap('.mute'); // 시작 화면
      assert.equal(await muted(), '0');
      assert.deepEqual(p.errors, []);
      await p.close();
    });

    test('그릴 3칸 업그레이드: 구매 → 세 칸 굽기 → 유지', async () => {
      const p = await start({ save: star2({ phase: 'closed', summary: { sales: 0, tips: 0, refunds: 0, debtPaid: 0, served: 0, left: 0 } }) });
      await p.tap('.screen .btn.big');
      await p.tap('.shop-head .tab >> nth=1');
      await p.tap('.card:has(b:text-is("그릴 한 칸 추가")) .btn');
      assert.equal((await p.state()).grill.length, 3);
      await p.tap('.shop-foot .btn');
      await p.reload();
      assert.equal((await p.state()).grill.length, 3);
      await startDay(p);
      await p.advance(3500);
      for (let i = 0; i < 3; i++) await p.drag('[data-drag="patty:patty_beef"]', `[data-drop="slot:${i}"]`);
      assert.equal((await p.state()).grill.filter(Boolean).length, 3);
      await p.advance(5300);
      await shot(p, 'grill3');
      for (let i = 0; i < 3; i++) await p.tap(`[data-drag="grill:${i}"]`);
      assert.deepEqual((await p.state()).grill.map((g) => g.side), [1, 1, 1]);
      await p.advance(5300);
      for (let i = 0; i < 3; i++) await p.drag(`[data-drag="grill:${i}"]`, '.assembly');
      const s = await p.state();
      assert.equal(s.assembly.length, 3);
      assert.deepEqual(s.assembly.map((l) => l.doneness), Array(3).fill(['perfect', 'perfect']));
      assert.deepEqual(p.errors, []);
      await p.close();
    });
  });
}

async function waitDelivery(p) {
  for (let i = 0; i < 100 && !(await p.state()).delivery; i++) await p.advance(1000);
  assert.ok((await p.state()).delivery, '배달 제안');
}

async function dismissAll(p) {
  await p.page.evaluate(() => { while (window.__game.getState().queue.length) window.__game.dispatch({ type: 'dismiss' }); });
}

/** 수락한 배달을 남긴 채 영업 시간을 넘긴다. 만들 시간이 남는 배달이 올 때까지 앞선 제안은 거절한다. */
async function lateDelivery(start, startDay) {
  for (let seed = 1; seed <= 12; seed++) {
    const p = await start({ save: star2(), seed });
    await startDay(p);
    for (let s = await p.state(); s.timeLeft > 0; s = await p.state()) {
      const d = s.delivery;
      if (d && !d.accepted) {
        if (d.timeLeft - s.timeLeft >= 15_000 * d.order.items.length) {
          await p.tap('.delivery-box .btn >> nth=0');
          await p.tap('.close');
          await p.advance((await p.state()).timeLeft + 200);
          await dismissAll(p);
          await p.advance(100);
          return p;
        }
        await p.tap('.delivery-box .btn.gray');
      }
      await p.advance(Math.min(2000, s.timeLeft));
    }
    await p.close();
  }
  throw new Error('마감 뒤까지 남는 배달을 만들지 못함');
}

const BURGER_FILLINGS = { basic: ['patty_beef', 'sauce_ketchup'], cheese: ['patty_beef', 'cheese', 'sauce_ketchup'] };
async function toastIf(p, on) {
  if (on) { await p.tap('.toaster'); await p.advance(4200); }
  return {};
}
