// Synth engine for demo beats and the beat maker
const Snd = (() => {
  let ctx, master, analyser, noise;
  function init() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.8;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
    analyser = ctx.createAnalyser(); analyser.fftSize = 256;
    master.connect(comp); comp.connect(analyser); analyser.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function env(out, t, peak, dur, attack = 0.004) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur);
    g.connect(out); return g;
  }
  function osc(type, f, t, dur, dest) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    o.connect(dest); o.start(t); o.stop(t + dur + 0.1); return o;
  }
  function hiss(t, dur, peak, type, f, out) {
    const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f;
    s.connect(fl); fl.connect(env(out, t, peak, dur)); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.1);
  }
  const V = {
    kick(t, out, v = 1) { const o = osc("sine", 150, t, .35, env(out, t, 1 * v, .35)); o.frequency.exponentialRampToValueAtTime(45, t + .12); },
    snare(t, out, v = 1) { hiss(t, .18, .55 * v, "highpass", 1400, out); osc("triangle", 190, t, .1, env(out, t, .35 * v, .1)); },
    clap(t, out, v = 1) { [0, .012, .025].forEach(d => hiss(t + d, .05, .4 * v, "bandpass", 1600, out)); hiss(t + .03, .16, .3 * v, "bandpass", 1500, out); },
    hat(t, out, v = 1) { hiss(t, .035, .22 * v, "highpass", 7500, out); },
    shaker(t, out, v = 1) { hiss(t, .07, .13 * v, "bandpass", 5500, out); },
    rim(t, out, v = 1) { osc("square", 820, t, .04, env(out, t, .18 * v, .04)); },
    bass808(t, out, m, dur, slide) {
      const sh = ctx.createWaveShaper(), c = new Float32Array(256);
      for (let i = 0; i < 256; i++) c[i] = Math.tanh((i / 128 - 1) * 2.2);
      sh.curve = c; const g = env(out, t, .55, dur, .008); sh.connect(g);
      const o = osc("sine", hz(m), t, dur, sh);
      if (slide != null) { o.frequency.setValueAtTime(hz(m), t + dur * .4); o.frequency.exponentialRampToValueAtTime(hz(slide), t + dur * .75); }
    },
    log(t, out, m, dur = .28) {
      const g = env(out, t, .75, dur, .006);
      const o = osc("sine", hz(m) * 2.2, t, dur, g); o.frequency.exponentialRampToValueAtTime(hz(m), t + .05);
      osc("triangle", hz(m) * 2, t, .08, env(out, t, .2, .08));
    },
    keys(t, out, notes, dur, v = 1) {
      const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 2200; f.connect(out);
      notes.forEach(m => { const g = env(f, t, .07 * v, dur, .02); osc("triangle", hz(m), t, dur, g); osc("sine", hz(m) * 2.003, t, dur, g); });
    },
    bell(t, out, m, dur = .5) { const g = env(out, t, .13, dur); osc("sine", hz(m), t, dur, g); osc("sine", hz(m) * 3.01, t, dur * .4, env(out, t, .03, dur * .4)); },
    stab(t, out, m, dur = .22) {
      const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(200, t + dur); f.connect(out);
      const g = env(f, t, .2, dur); osc("sawtooth", hz(m), t, dur, g); osc("sawtooth", hz(m) * 1.012, t, dur, g); osc("square", hz(m) / 2, t, dur, g);
    }
  };
  const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const ROOT = { "C min": 36, "D min": 38, "E min": 40, "F min": 41, "G min": 31, "A min": 33 };
  function compose(beat) {
    const r = rng(beat.seed + 11), pick = a => a[Math.floor(r() * a.length)];
    const scale = [0, 2, 3, 5, 7, 8, 10];
    return {
      root: ROOT[beat.key] || 36,
      prog: pick([[0, 5, 2, 6], [0, 3, 5, 4], [0, 5, 3, 4], [0, 6, 5, 4]]),
      mel: Array.from({ length: 8 }, () => ({ at: Math.floor(r() * 16), deg: Math.floor(r() * 7) })),
      alt: Math.floor(r() * 3), scale
    };
  }
  // one 16th-note step of a demo beat
  function step(beat, song, i, t, sd, out) {
    const s = i % 16, bar = Math.floor(i / 16), g = beat.genre, sc = song.scale;
    const deg = song.prog[bar % 4], note = d => song.root + sc[d % 7] + 12 * Math.floor(d / 7);
    const chord = [note(deg) + 24, note(deg + 2) + 24, note(deg + 4) + 24, note(deg + 6) + 24];
    const intro = bar < 4, brk = bar % 16 >= 12 && bar % 16 < 14 && bar > 8, drums = !intro && !brk;
    const has = a => a.includes(s);
    const melody = (inst, oct) => song.mel.forEach(n => { if (n.at === s && (bar % 2 === 0 || n.at < 8)) inst(t, out, note(n.deg + deg) + oct); });
    if (g === "hiphop") {
      if (s === 0 || (s === 10 && bar % 2)) V.keys(t, out, chord, sd * 7);
      melody(V.bell, 36);
      if (intro) { if (s % 4 === 2) V.hat(t, out, .6); return; }
      if (drums) {
        if (has([0, 7, 10]) || (s === 3 && song.alt === 1)) V.kick(t, out);
        if (has([4, 12])) V.snare(t, out);
        if (s % 2 === 0) V.hat(t + (s % 4 === 2 ? sd * .2 : 0), out, s % 4 ? .7 : 1);
      }
      if (has([0, 10])) V.bass808(t, out, note(deg), sd * 4);
    } else if (g === "drill") {
      if (s === 0) V.keys(t, out, chord.slice(0, 3), sd * 12, .8);
      melody(V.bell, 36);
      if (intro) return;
      if (drums) {
        if (has([0, 3, 10]) || (s === 13 && bar % 2)) V.kick(t, out, .8);
        if (s === 6 || (s === 14 && bar % 2)) V.snare(t, out);
        if (s === 12 && bar % 2 === 0) V.snare(t, out);
        if (has([0, 3, 6, 8, 11, 14])) V.hat(t, out);
        if (s === 15 && bar % 4 === 3) [0, .33, .66].forEach(k => V.hat(t + sd * k, out, .8));
      }
      if (s === 0) V.bass808(t, out, note(deg), sd * 6, note(deg) + (bar % 2 ? 12 : -2));
      if (s === 10) V.bass808(t, out, note(deg), sd * 5, note(deg + 2));
    } else if (g === "trap") {
      if (s === 0) V.keys(t, out, chord.slice(0, 3), sd * 15, .7);
      melody(V.bell, 48);
      if (intro) return;
      if (drums) {
        if (has([0, 7, 10]) || (s === 3 && song.alt === 2)) V.kick(t, out);
        if (s === 8) { V.clap(t, out); V.snare(t, out, .4); }
        if (s % 2 === 0) V.hat(t, out);
        if ((s === 6 && bar % 2) || (s === 14 && bar % 4 > 1)) [.25, .5, .75, 1.25, 1.5, 1.75].forEach(k => V.hat(t + sd * k, out, .7));
      }
      if (has([0, 7, 10])) V.bass808(t, out, note(deg), sd * (s === 0 ? 6 : 3));
    } else if (g === "amapiano") {
      V.shaker(t, out, s % 4 === 2 ? 1.3 : .7);
      if (has([0, 7]) || (s === 10 && bar % 2)) V.keys(t, out, chord, sd * 5, .9);
      if (bar % 2) melody(V.bell, 36);
      if (s % 4 === 0 && bar >= 2) V.kick(t, out, .55);
      if (intro) return;
      if (s % 8 === 4) V.rim(t, out);
      if (s === 12) V.clap(t, out, .6);
      if (drums) {
        const p = [[3, 6, 11, 14], [2, 3, 7, 10, 14], [3, 6, 9, 14, 15]][bar % 4 === 3 ? (song.alt + 1) % 3 : song.alt];
        if (p.includes(s)) V.log(t, out, note(deg + (s > 9 ? 4 : 0)) + 7);
      }
    } else {
      if (has([0, 8]) && bar % 2 === 0) V.keys(t, out, [chord[0] - 12, chord[2] - 12], sd * 7, .8);
      if (has([2, 7, 12]) && bar % 4 > 1) V.stab(t, out, note(deg) + 24);
      if (intro) { if (has([0, 6, 10])) V.kick(t, out, .6); return; }
      if (drums) {
        if (has(song.alt ? [0, 3, 6, 10, 12] : [0, 3, 8, 11, 14])) V.kick(t, out);
        if (has([4, 12])) V.clap(t, out, .7);
        if (s % 2) V.shaker(t, out);
        if (has([7, 15])) V.rim(t, out);
      }
      if (has([0, 6, 11])) V.stab(t, out, note(deg) + 12, sd * 2);
    }
  }
  return { init, V, compose, step, get ctx() { return ctx; }, get master() { return master; }, get analyser() { return analyser; } };
})();
