// 효과음. SFX: 1회음 (v, out, t). LOOPS: 반복음 (ctx, v, out) → 멈추는 함수.
import { freq } from './synth.js';

// 음표(MIDI)를 일정 간격으로 이어 연주
function arp(v, out, t, notes, step, opts) {
  notes.forEach((n, i) => v.tone(out, t + i * step, { dur: step * 1.6, ...opts, f: freq(n) }));
}

export const SFX = {
  click(v, out, t) {
    v.tone(out, t, { f: 880, to: 1320, dur: 0.05, vol: 0.18 });
  },
  drop(v, out, t) {
    v.tone(out, t, { f: 420, to: 140, dur: 0.11, vol: 0.4, wave: 'triangle' });
    v.noise(out, t, { dur: 0.05, vol: 0.15, f: 900 });
  },
  flip(v, out, t) {
    v.noise(out, t, { dur: 0.14, vol: 0.25, type: 'bandpass', f: 600, to: 3500 });
    v.tone(out, t, { f: 300, to: 900, dur: 0.12, vol: 0.15 });
    v.tone(out, t + 0.16, { f: 500, to: 200, dur: 0.08, vol: 0.3, wave: 'triangle' });
  },
  perfect(v, out, t) {
    arp(v, out, t, [84, 88, 91, 96], 0.06, { vol: 0.16 });
    v.tone(out, t + 0.24, { f: freq(100), dur: 0.25, vol: 0.1 });
  },
  burnt(v, out, t) {
    arp(v, out, t, [55, 51, 46], 0.12, { vol: 0.2, wave: 'square' });
    v.noise(out, t, { dur: 0.4, vol: 0.15, f: 1500, to: 200 });
  },
  toast(v, out, t) {
    v.noise(out, t, { dur: 0.04, vol: 0.3, type: 'highpass', f: 2000 });
    v.tone(out, t + 0.02, { f: 200, to: 600, dur: 0.1, vol: 0.3, wave: 'triangle' });
    v.tone(out, t + 0.12, { f: freq(93), dur: 0.3, vol: 0.14 });
  },
  serve(v, out, t) {
    arp(v, out, t, [72, 76, 79], 0.07, { vol: 0.17 });
    v.tone(out, t + 0.21, { f: freq(84), dur: 0.2, vol: 0.17 });
  },
  coin(v, out, t) {
    v.tone(out, t, { f: freq(83), dur: 0.08, vol: 0.18 });
    v.tone(out, t + 0.08, { f: freq(88), dur: 0.3, vol: 0.18 });
  },
  angry(v, out, t) {
    for (const at of [0, 0.16]) {
      v.tone(out, t + at, { f: 220, to: 150, dur: 0.13, vol: 0.18, wave: 'square' });
      v.tone(out, t + at, { f: 233, to: 158, dur: 0.13, vol: 0.12, wave: 'sawtooth' });
    }
  },
  star(v, out, t) {
    arp(v, out, t, [72, 76, 79, 84, 79, 84], 0.09, { vol: 0.17 });
    v.tone(out, t + 0.54, { f: freq(88), dur: 0.4, vol: 0.17 });
    arp(v, out, t, [48, 55, 60], 0.18, { vol: 0.3, wave: 'triangle' });
  },
  truck(v, out, t) {
    // 부릉 + 빵빵
    for (let i = 0; i < 6; i++) {
      v.tone(out, t + i * 0.07, { f: 90, to: 60, dur: 0.06, vol: 0.3, wave: 'sawtooth' });
    }
    for (const at of [0.48, 0.66]) {
      v.tone(out, t + at, { f: freq(69), dur: 0.13, vol: 0.14, wave: 'square' });
      v.tone(out, t + at, { f: freq(73), dur: 0.13, vol: 0.14, wave: 'square' });
    }
  },
};

// 2초짜리 잡음을 만들어 반복 재생한다. fill(data, sampleRate)로 모양을 정한다.
function loopNoise(ctx, out, { fill, type, f, q = 0.7, vol }) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  fill(buffer.getChannelData(0), ctx.sampleRate);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = f;
  filter.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.08);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  src.start();
  return () => {
    const t = ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(0, t, 0.025);
    src.stop(t + 0.15);
  };
}

export const LOOPS = {
  // 지글지글: 잔잔한 잡음 위에 톡톡 튀는 소리
  sizzle(ctx, v, out) {
    return loopNoise(ctx, out, {
      type: 'highpass',
      f: 2500,
      vol: 0.2,
      fill(data, rate) {
        let pop = 0;
        for (let i = 0; i < data.length; i++) {
          if (Math.random() < 18 / rate) pop = 1;
          pop *= 0.995;
          data[i] = (Math.random() * 2 - 1) * (0.25 + 0.75 * pop);
        }
      },
    });
  },
  // 쪼르륵: 음높이가 조금씩 오르는 거품 소리의 연속
  pour(ctx, v, out) {
    return loopNoise(ctx, out, {
      type: 'lowpass',
      f: 3000,
      vol: 0.22,
      fill(data, rate) {
        const size = Math.floor(rate * 0.05);
        let phase = 0;
        let base = 500;
        for (let i = 0; i < data.length; i++) {
          const x = (i % size) / size;
          if (i % size === 0) base = 400 + Math.random() * 600;
          phase += (base * (1 + x * 0.6)) / rate;
          const bubble = Math.sin(2 * Math.PI * phase) * Math.sin(Math.PI * x);
          data[i] = bubble * 0.7 + (Math.random() * 2 - 1) * 0.2;
        }
      },
    });
  },
};
