// 사운드만 선택 모듈이다. 아직 병합 전이면 소리 없이 돌아간다.
const silentSound = { play: () => () => {}, music: () => {}, setMuted: () => {} };

export async function loadSound() {
  try {
    const mod = await import('../sound/index.js');
    return mod.createSound();
  } catch (err) {
    console.warn('[ui] 사운드 없음', err.message);
    return silentSound;
  }
}
