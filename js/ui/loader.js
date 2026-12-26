// 로직·데이터·사운드 모듈을 불러온다. 아직 없으면 mock/기본값으로 대신한다.
import * as mock from './mock.js';
import { fallbackNames } from './names.js';

async function optional(path) {
  try {
    return await import(path);
  } catch (err) {
    console.warn(`[ui] ${path} 없음`, err.message);
    return null;
  }
}

const silentSound = { play: () => () => {}, music: () => {}, setMuted: () => {} };

export async function loadModules({ forceMock = false } = {}) {
  const [logic, names, balance, soundMod] = await Promise.all([
    forceMock ? null : optional('../game/index.js'),
    optional('../data/names.js'),
    optional('../data/balance.js'),
    optional('../sound/index.js'),
  ]);

  let sound = silentSound;
  try {
    if (soundMod?.createSound) sound = soundMod.createSound();
  } catch (err) {
    console.warn('[ui] 사운드 초기화 실패', err);
  }

  return {
    createGame: logic?.createGame ?? mock.createGame,
    isMock: !logic?.createGame,
    names: fallbackNames(names),
    // 게이지 눈금 표시에만 쓴다. balance.js의 키 이름은 계약에 없어 초기값을 둔다.
    gauge: { ...mock.balance, ...(balance?.gauge ?? {}) },
    sound,
  };
}
