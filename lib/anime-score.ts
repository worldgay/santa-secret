// Original soundtrack for the anime reveal, synthesized with Web Audio (no audio files).
// Times in seconds match the CSS timeline of AnimePair in components/reveal-stories.tsx.
export const CLASHES = [2.14, 2.725, 3.24, 3.665];

/** Plays one pair's score from now; returns a function that fades it out. */
export function playAnimeScore(ctx: AudioContext): () => void {
  const t0 = ctx.currentTime + 0.02;
  const master = ctx.createGain();
  master.gain.value = 0.55;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);

  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let k = 0; k < data.length; k++) data[k] = Math.random() * 2 - 1;

  const env = (t: number, dur: number, vol: number, attack = 0.005) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(master);
    return g;
  };
  // drum hit: a sine that drops in pitch
  const kick = (s: number, vol = 1, f0 = 150, f1 = 40, dur = 0.5) => {
    const t = t0 + s, o = ctx.createOscillator();
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
    o.connect(env(t, dur, vol));
    o.start(t);
    o.stop(t + dur);
  };
  // filtered noise: whooshes, snares, crashes, risers
  const noise = (s: number, dur: number, vol: number, f0: number, f1: number, type: BiquadFilterType = "bandpass", attack = 0.005) => {
    const t = t0 + s, src = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    src.buffer = noiseBuf;
    src.loop = true;
    f.type = type;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    src.connect(f).connect(env(t, dur, vol, attack));
    src.start(t);
    src.stop(t + dur);
  };
  // pitched voice through a low-pass filter: bass, pads, stabs, chimes
  const tone = (s: number, dur: number, freq: number, vol: number, type: OscillatorType = "sawtooth", attack = 0.01, cutoff = 2400) => {
    const t = t0 + s, o = ctx.createOscillator(), f = ctx.createBiquadFilter();
    o.type = type;
    o.frequency.value = freq;
    f.type = "lowpass";
    f.frequency.value = cutoff;
    o.connect(f).connect(env(t, dur, vol, attack));
    o.start(t);
    o.stop(t + dur);
  };
  const chord = (s: number, dur: number, freqs: number[], vol: number, attack = 0.01, cutoff = 2400) =>
    freqs.forEach((fr) => { tone(s, dur, fr, vol, "sawtooth", attack, cutoff); tone(s, dur, fr * 1.006, vol * 0.7, "sawtooth", attack, cutoff); });

  // cut-in and the close-up
  noise(0, 0.4, 0.5, 600, 5000);
  kick(0.35, 0.9);
  tone(0.35, 0.9, 55, 0.35, "sawtooth", 0.01, 500);
  kick(0.48, 0.7, 220, 60, 0.3);
  // bolts racing in, then the first impact
  noise(0.85, 0.4, 0.4, 800, 9000, "highpass", 0.35);
  kick(1.25, 1.3, 200, 28, 1.2);
  noise(1.25, 1.3, 0.7, 7000, 200, "lowpass");

  // the fight: drums at 150 bpm, a driving bass line, a hit on every clash
  const beat = 0.2;
  const bass = [55, 55, 65.4, 55, 49, 49, 58.3, 61.7];
  for (let k = 0; k * beat < 2.3; k++) {
    const s = 1.6 + k * beat;
    if (k % 2 === 0) kick(s, 0.8, 120, 45, 0.25);
    else noise(s, 0.12, 0.35, 1800, 6000, "highpass");
    tone(s, beat * 0.9, bass[Math.floor(k / 2) % bass.length], 0.22, "sawtooth", 0.005, 700);
  }
  CLASHES.forEach((s, k) => {
    kick(s, 1.1, 260, 35, 0.6);
    noise(s, 0.5 + k * 0.1, 0.6, 9000, 800, "lowpass");
  });

  // the territory: whoosh in, dark choir-like pad, drone, chimes on the title
  noise(3.8, 0.6, 0.5, 9000, 300, "lowpass", 0.05);
  kick(3.95, 1, 90, 30, 1.4);
  chord(4.0, 2.3, [110, 130.8, 164.8, 220], 0.07, 0.6, 900);
  tone(4.0, 2.3, 55, 0.3, "sine", 0.4);
  kick(4.5, 1.1, 180, 30, 1);
  [880, 1318.5, 1046.5, 1760].forEach((fr, k) => tone(4.5 + k * 0.38, 1.2, fr, 0.09, "sine", 0.005));
  noise(5.75, 0.45, 0.45, 400, 10000, "bandpass", 0.4);
  [220, 247, 262, 294, 330, 349, 392, 440].forEach((fr, k) => tone(5.75 + k * 0.055, 0.08, fr, 0.08, "square", 0.005, 3000));
  // the territory shatters; the split, the VS, the Santa
  kick(6.2, 1.3, 220, 25, 1.4);
  noise(6.2, 1.6, 0.8, 8000, 150, "lowpass");
  kick(6.48, 0.8, 160, 40, 0.3);
  kick(6.56, 0.8, 160, 40, 0.3);
  kick(6.7, 1.1, 240, 30, 0.8);
  noise(6.95, 0.3, 0.5, 3000, 12000, "highpass");
  kick(6.95, 1.2, 200, 30, 1.2);
  chord(6.95, 1.8, [110, 138.6, 164.8, 220, 277.2], 0.08, 0.01, 3000);
  [1046.5, 1318.5, 1568, 2093].forEach((fr, k) => tone(7.6 + k * 0.09, 0.9, fr, 0.08, "sine", 0.005));

  return () => {
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    setTimeout(() => master.disconnect(), 400);
  };
}
