# 연결 규칙

세션이 동시에 작업하기 위한 약속. 바꾸려면 기획 세션에 요청한다.

## 파일 주인
| 세션 | 고칠 수 있는 곳 |
|---|---|
| 기획 | `README.md`, `docs/contract.md`, `docs/prompts.md` |
| 아트 | `assets/img/`, `tools/art/` |
| UI | `index.html`, `css/`, `js/main.js`, `js/ui/` |
| 로직 | `js/game/`, `js/data/`, `tests/game/`, `package.json`·`.gitignore` 생성 |
| 사운드 | `js/sound/` |
| 통합·QA | 병합, mock 교체 등 연결 수정, `tests/e2e/`, `docs/bugs.md`, 이후 `package.json`·`.gitignore` |
| 검토 | `docs/review.md` (문서·코드는 읽기만) |

## 공통
- ES 모듈, 외부 라이브러리·CDN 없음, 상대 경로만.
- 논리 화면 480×270, 비율 유지 확대, `image-rendering: pixelated`.
- 입력은 Pointer Events(마우스·터치). 키보드는 다음 단계.
- 터치 영역은 그림보다 크게(논리 32px 이상). 글꼴은 도트 글꼴 Galmuri(OFL, `css/fonts/`).
- 세로 화면에서는 "가로로 돌려주세요"를 표시한다.
- UI는 `js/data/`를 읽을 수 있다. 화면에 쓰는 한글 이름은 `js/data/names.js`(로직 소유).
- `localStorage` 키는 `hamburger:` 로 시작.

## ID
- 재료: `bun_bottom bun_top patty_beef patty_chicken patty_shrimp cheese bacon egg lettuce tomato onion pickle sauce_ketchup sauce_mayo sauce_mustard sauce_bulgogi sauce_bbq sauce_chili`
- 버거: `basic cheese veggie bulgogi chicken double_cheese bacon_bbq shrimp spicy_egg tower`
- 사이드: `cola fries cider cheeseball shake`
- 익힘: `raw good perfect burnt`
- 손님: `rabbit cat dog bear fox panda tiger sheep hamster white_tiger`

## 그림 (`assets/img/`, 투명 PNG)
기준 시안: `claude/art`의 3단계 명암 A·C안(c297ab2의 `tools/art/preview_a.png`, `preview_c.png`).

| 파일 | 크기 |
|---|---|
| `ing/<재료>.png` 쌓는 모습(빵·치즈·채소·소스). `ing/bun_bottom_toasted.png`, `ing/bun_top_toasted.png` | 48×32 |
| `ing/offsets.json` 재료별 쌓는 간격(px). 예: `{"bun_bottom":5,"patty_beef":4}` | 아트가 작성, UI가 읽음 |
| `patty/<패티 ID>_<익힘>.png` 그릴과 조립대에 같이 쓴다 | 48×32 |
| `bin/<재료>.png` 재료통 / `bin/<소스>.png` 소스통 | 40×34 / 24×40 |
| `burger/<버거>.png`, `burger/<버거>_toasted.png` 주문 창 | 64×64 |
| `side/<사이드>.png` (`fries`·`cheeseball`은 `_<익힘>` 추가) | 32×32 |
| `customer/<손님>_<happy\|wait\|sad\|angry>.png` | 64×64 |
| `station/grill.png` / `toaster.png` / `drink.png` | 112×64 / 48×48 / 48×64 |
| `station/counter.png` / `trash.png` / `truck.png` | 96×32 / 32×34 / 96×48 |
| `station/grill3.png` (그릴 3칸 업그레이드) | 134×64 |
| `ui/heart.png` `ui/coin.png` `ui/star.png` / `ui/hand.png` | 16×16 / 32×32 |
| `ui/cup_empty.png` `ui/cup_full.png` | 32×32 |
| `ui/panel_day.png` `ui/panel_evening.png` `ui/button.png` 9-slice, 테두리 8px | 24×24 |
| `bg/shop_day.png` `bg/shop_evening.png` 영업 화면 배경 | 480×270 |
| `decor/decor_plant.png` / `decor/decor_sign.png`. 화면 (138,7) / (312,56), 배경 위·손님 뒤 | 24×40 / 64×24 |

- 첫 출시 재료: 빵, 소고기 패티, 치즈, 양상추, 토마토, 케첩, 마요네즈, 불고기 소스. 양파·피클은 다음 단계.
- 물건 밑 그림자는 UI가 옅은 타원으로 그린다.
- 화면 배치는 시안을 따른다. 응대 손님 1명 + 대기 5명이 가로 한 줄. 주문·배달 창은 줄을 가리지 않는다.

## 로직 API (`js/game/index.js`, DOM 접근 금지)
```js
const game = createGame({ save, random }); // save: 저장 데이터 또는 null
game.getState();        // 읽기 전용
game.dispatch(action);  // { ok: true } | { ok: false, reason }
game.tick(ms);          // UI가 매 프레임 호출
game.on(listener);      // listener({ type, ...data }), 해제 함수 반환
game.serialize();       // 저장 데이터
```
**action**
| action | 가능 phase | 뜻 |
|---|---|---|
| `startDay` | ready | open으로 |
| `grillPlace{slot,patty}` `grillFlip{slot}` `grillDiscard{slot}` | open | 뒤집기는 1회 |
| `grillTake{slot}` | open | 조립대 맨 위에 올림. 뒷면 익힘 확정(뒤집기 전이면 `back:"raw"`) |
| `toastStart` | open | 위·아래 빵을 함께 굽는다 |
| `addIngredient{id,toasted?}` | open | 조립대 맨 위에 올림. `toasted:true`는 토스터의 구운 빵을 꺼냄 |
| `drinkStart{id}` `drinkTake` | open | 디스펜서 1칸. 가득 차면 `drinkTake`로 tray에 |
| `plate` | open | 조립대의 버거를 tray로 (tray 최대 6) |
| `trash{target,index?}` | open | `target`: `assembly`, `tray`, `toaster`(남은 구운 빵 버리기) |
| `serve{orderId}` (`orderId`는 `order.id`) | open | tray에서 주문에 맞는 것을 꺼내 채점 |
| `dismiss` | open | 응대 중 손님을 그냥 보냄(평판 감소) |
| `acceptDelivery` `declineDelivery` | open | |
| `emergencyBuy{id,qty}` | open | 10초 뒤 도착, 2배 값 |
| `buy{id,qty}` | closed | 다음 날 아침 도착 |
| `nextDay` | closed | ready로 |

`serve`는 tray의 버거·사이드를 주문 항목에 순서 없이 짝짓는다. 버거는 가장 잘 맞는 것부터 짝짓고, 결과는 항목 중 가장 낮은 등급이다. 버거·사이드 수가 모자라면 채점하지 않고 `{ ok:false, reason:'not_ready' }`.

**state** (시간은 모두 ms)
```js
{
  phase: 'ready' | 'open' | 'closed', day, timeLeft, money, debt, stars, repPoints,
  queue: [{ id, animal, patience, patienceMax, order }],   // [0]이 응대 중, 뒤 최대 5명
  delivery: null | { id, order, timeLeft, accepted },
  incoming: [{ id, qty, timeLeft }],                        // 긴급 배달 대기
  grill: [null | { patty, side: 0 | 1, progress, sides: [] }], // progress: 현재 면 경과, sides: 확정된 익힘
  toaster: { status: 'empty' | 'toasting' | 'ready', progress, bottom, top }, // bottom/top: 남아 있는지
  drink: null | { id, progress, full },
  assembly: [{ id, toasted?, doneness? }],                  // 아래부터. 패티 doneness: [앞, 뒤]
  tray: [{ type: 'burger', layers: [] } | { type: 'side', id }],
  stock: { [재료·음료 ID]: 개수 },
  shop: [{ id, type: 'ingredient' | 'side' | 'menu' | 'machine' | 'upgrade' | 'decor', price, starReq, owned }],
  summary: null | { sales, tips, refunds, debtPaid, served, left } // sales: 정가 합, refunds: 돌려준 금액
}
```
**order**: `{ id, items:[{ burger, toasted, add:[], remove:[] } | { side }], price }` — `remove`의 `bun`은 위·아래 빵 모두. 손님과 배달이 같은 형식.

**상점 ID**: 재료·사이드는 위 ID 그대로, 그 밖은 `menu_<버거>`, `machine_drink`, `upgrade_grill`, `decor_<이름>`.
- 버거 주문은 `menu_<버거>`를 사야 들어온다. 콜라 주문은 `machine_drink`를 사야 들어온다.
- 재료·`cola` 구매는 재고 늘리기다. `owned`는 해금 여부이며, `starReq`를 넘어야 살 수 있다.

**event**
`customerArrived{id}` `customerLeft{id}` `pattyStage{slot,doneness}` `toastDone` `drinkDone` `served{orderId,result,money,mistakes}` (`result`: `wrong|normal|good|perfect`, `mistakes`: `ingredient|doneness|toast|structure|menu|side`의 배열) `moneyChanged{money,delta}` `starsChanged{stars}` `stockEmpty{id}` `deliveryOffered{id}` `deliveryEnded{result}` (`done|wrong|expired|declined`) `truckArrived{items}` `dayEnded{summary}`

**reason** (dispatch 실패): `phase` `no_stock` `no_money` `slot_busy` `slot_empty` `full` `locked` `not_ready`

## 규칙 보충
- 채점·환불·추가·빼기는 README를 따른다.
- 영업 시간이 끝나면 새 손님·배달이 없고 하트가 줄지 않는다. 남은 손님을 모두 보내고 수락한 배달이 없으면 `closed`. 수락한 배달이 남아 있으면 배달이 끝날 때(완료·틀림·시간 초과)까지 `open`을 유지하고, 그동안 조리할 수 있다.
- 배달은 손님 응대와 동시에 진행. 놓치거나 거절해도 불이익 없음. 틀리면 일부 환불만(평판 감소 없음). 영업 시간이 끝나면 수락하지 않은 배달 제안은 `expired`.
- 빵·패티·토핑·소스·음료 모두 재고를 쓴다. `toastStart` 때 위·아래 빵이 1개씩 줄고, 토스터에 빵이 남아 있으면 `slot_busy`.
- `보통`일 때 UI는 `mistakes`에 맞는 실망 대사를 말풍선으로 보여준다. 대사는 `js/data/names.js`(로직)에 둔다.
- 외상: `startDay` 때 기본 버거 10인분이 안 되고 돈도 모자라면 채워 주고 `debt`에 더한다. 매출에서 먼저 갚는다.
- 튜토리얼 중에는 UI가 `tick`을 멈춘다. UI는 한 번에 100ms 이하만 넘긴다.
- 저장은 `closed`·`ready`에서만. 키 `hamburger:save`, 데이터에 `version`. 영업 중 새로고침하면 그날을 다시 시작.
- 튀김기·셰이크의 action·state는 다음 단계에 추가한다.
- 수치는 모두 `js/data/balance.js`(로직 세션이 임시값을 정한다). 초기값: 영업 150초, 손님 대기 45초, 패티 한 면 덜 익음 0~4초 / 좋음 4~5 / 완벽 5~7 / 좋음 7~9 / 탐 9~.

- 배달 `timeLeft`는 제안 때부터 돌고(40초 + 항목당 20초) 수락해도 늘지 않는다.
- 새 메뉴·기계를 사면 처음 필요한 재료·음료 5개가 함께 온다.
- 튜토리얼은 손가락으로 가리키며 설명하는 방식. `starReq`는 ★이 그 값 이상이면 충족.
- 음소거는 UI가 `hamburger:muted`에 저장. 배경음은 `startDay`에 켜고 `closed`에 끈다.

## UI ↔ 사운드 (`js/sound/index.js`)
```js
const sound = createSound(); // play(id), music(on), setMuted(on)
```
`sizzle`·`pour`는 반복음이고 `play`가 돌려주는 함수로 멈춘다. 나머지는 1회음.

id: `click drop sizzle flip perfect burnt toast pour serve coin angry star truck`. 첫 입력 전에는 소리를 내지 않는다.
