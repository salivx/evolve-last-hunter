// =====================================================================
// Music.js — musique procédurale (séquenceur Web Audio) : grosse caisse,
// basse filtrée, nappes, arpèges. Elle s'intensifie avec le nombre
// d'ennemis et accélère pendant les combats de boss.
// =====================================================================
class Music {
  static on = true;
  static timer = null;
  static next = 0;
  static step = 0;
  static gain = null;

  static mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  static start() {
    const AC = AudioEngine.ctx;
    if (!AC || Music.timer) return;
    Music.gain = AC.createGain(); Music.gain.gain.value = 0.3; Music.gain.connect(AC.destination);
    Music.next = AC.currentTime + 0.1;
    Music.timer = setInterval(() => {
      const bpm = game && game.bossState ? 148 : 118 + Math.min(22, (game && game.waves ? game.waves.n : 0) * 2), spb = 60 / bpm / 4;
      if (Music.next < AC.currentTime) Music.next = AC.currentTime + 0.05;
      while (Music.next < AC.currentTime + 0.15) { Music.playStep(Music.step, Music.next, spb); Music.next += spb; Music.step = (Music.step + 1) % 64; }
    }, 25);
  }

  static playStep(s, t, spb) {
    if (!Music.on || !game || game.state === 'title' || game.state === 'over' || game.state === 'paused') return;
    const AC = AudioEngine.ctx, out = Music.gain;
    const I2 = game.bossState ? 2 : clampv(game.enemies.length / 45, 0, 1.2), root = [45, 45, 41, 43][Math.floor(s / 16) % 4];
    const osc = (type, f, dur, v, dest, f1) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(dest || out); o.start(t); o.stop(t + dur + 0.02); };
    const nz = (hp, dur, v) => { const n = AC.createBufferSource(); n.buffer = AudioEngine.noiseBuf; const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; const g = AC.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); n.connect(f); f.connect(g); g.connect(out); n.start(t); n.stop(t + dur + 0.01); };
    const lp = f => { const b = AC.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.connect(out); return b; };
    if (s % 4 === 0) osc('sine', 150, 0.22, 0.8, out, 40);                       // grosse caisse
    if (s % 8 === 4 && I2 > 0.2) nz(1500, 0.15, 0.3);                           // caisse claire
    if (s % 2 === 1 && I2 > 0.5) nz(7000, 0.04, 0.1);                           // charleston
    if (s % 2 === 0) osc('sawtooth', Music.mtof(root + (s % 8 === 6 ? 12 : 0)), spb * 1.8, 0.2, lp(300 + I2 * 450)); // basse
    if (I2 > 0.75) { const sc = [0, 3, 7, 10, 12, 15, 19, 15]; osc('square', Music.mtof(root + 24 + sc[s % 8]), spb * 0.9, 0.04); } // arpège
    if (s % 16 === 0) [0, 3, 7].forEach(iv => osc('sawtooth', Music.mtof(root + 12 + iv), spb * 16, 0.05, lp(800)));       // nappe
  }
}
