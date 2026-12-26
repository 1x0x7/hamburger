# 연결 규칙

세션이 동시에 작업하기 위한 약속. 바꾸려면 기획 세션에 요청한다.

## 파일 주인
| 세션 | 고칠 수 있는 곳 |
|---|---|
| 기획 | `README.md`, `docs/contract.md`, `docs/prompts.md` |
| 아트 | `assets/img/`, `tools/art/` |
| UI | `index.html`, `css/`, `js/main.js`, `js/ui/` |
| 로직 | `js/game/`, `js/data/`, `tests/game/` |
| 사운드 | `js/sound/` |
| 통합·QA | 병합, `tests/e2e/`, `docs/bugs.md` |
| 검토 | `docs/review.md` (문서·코드는 읽기만) |

## 공통
- ES 모듈, 외부 라이브러리·CDN 없음, 상대 경로만.
- 논리 화면 480×270, 비율 유지 확대, `image-rendering: pixelated`.
- 입력은 Pointer Events. PC는 키보드도 지원.
- `localStorage` 키는 `hamburger:` 로 시작.

## ID
- 재료: `bun_bottom bun_top patty_beef patty_chicken patty_shrimp cheese bacon egg lettuce tomato onion pickle sauce_ketchup sauce_mayo sauce_mustard sauce_bulgogi sauce_bbq sauce_chili`
- 버거: `basic cheese veggie bulgogi chicken double_cheese bacon_bbq shrimp spicy_egg tower`
- 사이드: `cola fries cider cheeseball shake`
- 익힘: `raw good perfect burnt`
- 손님: `rabbit cat dog bear fox panda`

## 그림 (`assets/img/`, 투명 PNG)
| 파일 | 크기 |
|---|---|
| `ing/<재료>.png` 쌓는 재료 | 48×16 |
| `ing/bun_bottom_toasted.png`, `ing/bun_top_toasted.png` | 48×16 |
| `patty/<패티>_<익힘>.png` 그릴 위(위에서 본 모습) | 48×24 |
| `burger/<버거>.png`, `burger/<버거>_toasted.png` 주문 창 | 64×64 |
| `side/<사이드>.png` (`fries`·`cheeseball`은 `_<익힘>` 추가) | 32×32 |
| `customer/<손님>_<happy\|wait\|angry>.png` | 48×48 |
| `station/<grill\|toaster\|drink\|counter\|trash\|truck>.png`, `bg/shop.png`(480×270) | 자유 |

## 로직 API (`js/game/index.js`, DOM 접근 금지)
```js
const game = createGame({ save, random }); // save: 저장 데이터 또는 null
game.getState();        // 읽기 전용
game.dispatch(action);  // { ok: true } | { ok: false, reason }
game.tick(ms);          // UI가 매 프레임 호출
game.on(listener);      // listener({ type, ...data }), 해제 함수 반환
game.serialize();       // 저장 데이터
```
**action**: `startDay` `grillPlace{slot,patty}` `grillFlip{slot}` `grillTake{slot}`(조립대로) `grillDiscard{slot}` `toastStart` `addIngredient{id}` `drinkStart{id}` `drinkTake` `serve{orderId}` `trash` `buy{id,qty}` `emergencyBuy{id,qty}` `acceptDelivery` `nextDay`

**state**: `phase`(`ready|open|closed`), `day`, `timeLeft`, `money`, `debt`, `stars`, `repPoints`, `queue[{id,animal,patience,order}]`, `delivery`, `grill[{patty,side,progress,sides[]}]`, `toaster`, `drink`, `assembly[{id,toasted?,doneness?}]`, `tray[]`, `stock{}`, `owned[]`

**order**: `{ items:[{burger, toasted, add:[], remove:[]} | {side}], price }`

**event**: `customerArrived customerLeft pattyStage toastDone drinkDone served{result} moneyChanged starsChanged stockEmpty deliveryOffered truckArrived dayEnded`

- 토스터에서 나온 빵은 자동으로 조립대 맨 아래에 놓인다. `bun_top`은 `addIngredient`.
- 조립대가 비어 있고 빵을 굽지 않으면 `addIngredient{bun_bottom}`부터.
- `grillTake` 때 뒷면 익힘이 확정된다.
- 수치는 모두 `js/data/balance.js`. 초기값: 영업 150초, 손님 대기 45초, 패티 한 면 덜 익음 0~4초 / 좋음 4~5 / 완벽 5~7 / 좋음 7~9 / 탐 9~.

## UI ↔ 사운드 (`js/sound/index.js`)
```js
const sound = createSound(); // play(id), music(on), setMuted(on)
```
id: `click drop sizzle flip perfect burnt toast pour serve coin angry star truck`. 첫 입력 전에는 소리를 내지 않는다.
