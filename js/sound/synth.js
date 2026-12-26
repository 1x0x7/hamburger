// 8비트 느낌의 기본 음원: 펄스·삼각파 음표와 거친 잡음.

export const freq = (midi) => 440 * 2 ** ((midi - 69) / 12);

export function createVoices(ctx) {
  // 듀티 25% 펄스파 (게임기 특유의 얇은 음색)
  const real = new Float32Array(32);
  const imag = new Float32Array(32);
  for (let n = 1; n < 32; n++) {
    real[n] = Math.sin(2 * Math.PI * n * 0.25) / n;
    imag[n] = (1 - Math.cos(2 * Math.PI * n * 0.25)) / n;
  }
  const pulse = ctx.createPeriodicWave(real, imag);

  const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0, v = 0; i < data.length; i++) {
    if (i % 4 === 0) v = Math.random() * 2 - 1;
    data[i] = v;
  }

  function envelope(out, t, dur, vol) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.005);
    gain.gain.setValueAtTime(vol, t + dur * 0.5);
    gain.gain.linearRampToValueAtTime(0, t + dur);
    gain.connect(out);
    return gain;
  }

  return {
    noiseBuffer,
    // wave: 'pulse' | 'square' | 'triangle' | 'sawtooth'. to를 주면 그 음높이로 미끄러진다.
    tone(out, t, { f, to, dur = 0.1, vol = 0.2, wave = 'pulse' }) {
      const osc = ctx.createOscillator();
      if (wave === 'pulse') osc.setPeriodicWave(pulse);
      else osc.type = wave;
      osc.frequency.setValueAtTime(f, t);
      if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
      osc.connect(envelope(out, t, dur, vol));
      osc.start(t);
      osc.stop(t + dur);
    },
    noise(out, t, { dur = 0.1, vol = 0.2, type = 'lowpass', f = 2000, to }) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(f, t);
      if (to) filter.frequency.exponentialRampToValueAtTime(to, t + dur);
      src.connect(filter);
      filter.connect(envelope(out, t, dur, vol));
      src.start(t);
      src.stop(t + dur);
    },
  };
}
