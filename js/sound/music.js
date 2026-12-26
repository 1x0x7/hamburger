// 배경음: 8마디 반복. 8분음표 단위로 조금 앞서 예약한다.
import { freq } from './synth.js';

const STEP = 60 / 112 / 2; // 112 BPM의 8분음표
const _ = 0; // 쉼표

// prettier-ignore
const MELODY = [
  76, _, 79, 76, 72, _, 74, 76,   77, _, 81, 77, 74, _, _, _,
  74, _, 77, 74, 71, _, 72, 74,   76, _, 79, _,  72, _, _, _,
  76, _, 79, 76, 84, _, 83, 79,   81, _, 77, 81, 79, _, _, _,
  77, 76, 74, _, 79, _, 71, 74,   72, _, 76, _,  72, _, _, _,
];
// 마디별 베이스 (근음)
const BASS = [48, 53, 43, 48, 48, 53, 43, 48];

export function createMusic(ctx, voices, out) {
  let bus = null;
  let timer = null;
  let next = 0;
  let step = 0;

  function note(i, t) {
    const lead = MELODY[i];
    if (lead) voices.tone(bus, t, { f: freq(lead), dur: STEP * 0.9, vol: 0.07 });
    const root = BASS[i >> 3];
    const beat = i % 8;
    if (beat % 2 === 0) {
      const n = root + (beat === 2 || beat === 6 ? 7 : 0);
      voices.tone(bus, t, { f: freq(n), dur: STEP * 1.2, vol: 0.14, wave: 'triangle' });
    } else {
      voices.noise(bus, t, { dur: 0.03, vol: 0.035, type: 'highpass', f: 6000 });
    }
  }

  function schedule() {
    // 탭이 멈췄다 돌아오면 밀린 음표는 버린다.
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
    while (next < ctx.currentTime + 0.2) {
      note(step, next);
      step = (step + 1) % MELODY.length;
      next += STEP;
    }
  }

  return {
    start() {
      if (timer !== null) return;
      bus = ctx.createGain();
      bus.connect(out);
      step = 0;
      next = ctx.currentTime + 0.05;
      schedule();
      timer = setInterval(schedule, 50);
    },
    stop() {
      if (timer === null) return;
      clearInterval(timer);
      timer = null;
      const old = bus;
      old.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
      setTimeout(() => old.disconnect(), 400);
    },
  };
}
