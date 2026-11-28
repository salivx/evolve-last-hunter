// =====================================================================
// AudioEngine.js — effets sonores synthétisés avec la Web Audio API
// (aucun fichier audio à charger) : impacts, dash, onde de choc, etc.
// =====================================================================
class AudioEngine {
  static ctx = null;
  static noiseBuf = null;
  static last = {};

  static init() {
    if (AudioEngine.ctx) { if (AudioEngine.ctx.resume) AudioEngine.ctx.resume(); return; }
    try {
      const AC = new (window.AudioContext || window.webkitAudioContext)();
      const buf = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      AudioEngine.ctx = AC; AudioEngine.noiseBuf = buf;
    } catch (e) { AudioEngine.ctx = null; }
  }

  static sfx(type, vol = 1) {
    const AC = AudioEngine.ctx;
    if (!AC) return;
    const t = AC.currentTime;
    if (AudioEngine.last[type] && t - AudioEngine.last[type] < 0.035) return; // anti-saturation
    AudioEngine.last[type] = t;
    const out = AC.createGain(); out.connect(AC.destination);
    const noise = (f0, f1, dur, q, v) => { const s = AC.createBufferSource(); s.buffer = AudioEngine.noiseBuf; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = AC.createGain(); g.gain.setValueAtTime(v * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur); };
    const tone = (w, f0, f1, dur, v, dl = 0) => { const o = AC.createOscillator(); o.type = w; o.frequency.setValueAtTime(f0, t + dl); o.frequency.exponentialRampToValueAtTime(f1, t + dl + dur); const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t + dl); g.gain.linearRampToValueAtTime(v * vol, t + dl + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dl + dur); o.connect(g); g.connect(out); o.start(t + dl); o.stop(t + dl + dur + 0.02); };
    switch (type) {
    
    case'slash':noise(3000,700,.13,1.2,.35);break;
    
    case'heavy':noise(1600,300,.3,1,.5);tone('sine',120,50,.3,.3);break;
    
    case'hit':tone('sine',170,55,.11,.45);noise(2500,1500,.05,2,.25);break;
    
    case'crit':tone('square',900,1400,.08,.12);tone('sine',200,50,.14,.5);break;
    
    case'dash':noise(600,2200,.16,.8,.35);break;
    
    case'nova':tone('sine',90,30,.5,.6);noise(800,100,.5,.7,.5);break;
    
    case'death':tone('triangle',420,90,.12,.12);break;
    
    case'hurt':tone('sawtooth',220,80,.22,.25);noise(900,300,.2,1,.3);break;
    
    case'level':[523,659,784,1046].forEach((f,i)=>tone('triangle',f,f,.18,.18,i*.07));break;
    
    case'perfect':tone('sine',1200,600,.4,.25);tone('sine',1800,900,.4,.12);break;
    
    case'evolve':[220,277,330,440].forEach((f,i)=>tone('sawtooth',f,f*1.01,.35,.06,i*.09));break;
    
    case'shoot2':noise(4000,1500,.08,2,.22);tone('triangle',900,500,.07,.08);break;
    
    case'shoot':tone('square',520,260,.12,.07);break;
    
    case'zap':noise(5000,2000,.12,3,.3);tone('square',1400,300,.1,.06);break;
    
    case'reflect':tone('sine',1500,2400,.12,.2);break;

    }
  }
}
