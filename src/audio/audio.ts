/**
 * Son entièrement procédural (aucun fichier à télécharger) :
 * un pad de jazz feutré, le vent de la tempête, et de petits bruitages.
 */
type Sfx = 'page' | 'tampon' | 'erreur' | 'succes' | 'touche' | 'clic' | 'verrou';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private music: GainNode | null = null;
  private sfx: GainNode | null = null;
  private musicVol = 0.6;
  private sfxVol = 0.8;
  private timer: ReturnType<typeof setInterval> | null = null;
  private chordIndex = 0;

  /** À appeler depuis un geste de l'utilisateur (règle des navigateurs). */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch {
      return;
    }
    const master = this.ctx.createGain();
    master.gain.value = 0.9;
    master.connect(this.ctx.destination);
    this.music = this.ctx.createGain();
    this.sfx = this.ctx.createGain();
    this.music.connect(master);
    this.sfx.connect(master);
    this.applyVolumes();
    this.startWind();
    this.startPads();
  }

  /** Appli passée derrière (bouton accueil, appel) : silence ; au retour, l'ambiance reprend. */
  veille(active: boolean) {
    if (!this.ctx) return;
    if (active) void this.ctx.suspend();
    else void this.ctx.resume();
  }

  setVolumes(music: number, sfx: number) {
    this.musicVol = music;
    this.sfxVol = sfx;
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.ctx || !this.music || !this.sfx) return;
    const t = this.ctx.currentTime;
    this.music.gain.setTargetAtTime(this.musicVol * 0.35, t, 0.3);
    this.sfx.gain.setTargetAtTime(this.sfxVol * 0.6, t, 0.05);
  }

  private startWind() {
    const ctx = this.ctx!;
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      d[i] = last * 3.5;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 400;
    filter.Q.value = 0.6;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 220;
    lfo.connect(lfoGain).connect(filter.frequency);
    const g = ctx.createGain();
    g.gain.value = 0.22;
    src.connect(filter).connect(g).connect(this.music!);
    src.start();
    lfo.start();
  }

  /** Progression ii–V–I–vi en ré bémol, voicings jazz feutrés. */
  private static CHORDS: number[][] = [
    [63, 66, 70, 73], // Ebm7
    [56, 65, 68, 72], // Ab7(13)
    [61, 65, 68, 72], // Dbmaj7
    [58, 61, 65, 68], // Bbm7
  ];

  private startPads() {
    const play = () => this.playChord(AudioEngine.CHORDS[this.chordIndex++ % AudioEngine.CHORDS.length]!);
    play();
    this.timer = setInterval(play, 6000);
  }

  private playChord(notes: number[]) {
    const ctx = this.ctx;
    if (!ctx || !this.music) return;
    const t = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    filter.connect(this.music);
    notes.forEach((n, i) => {
      const o = ctx.createOscillator();
      o.type = i === 0 ? 'triangle' : 'sine';
      o.frequency.value = 440 * Math.pow(2, (n - 69) / 12);
      o.detune.value = (Math.random() - 0.5) * 8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.09, t + 1.6 + i * 0.12);
      g.gain.linearRampToValueAtTime(0.0001, t + 6.4);
      o.connect(g).connect(filter);
      o.start(t + i * 0.12);
      o.stop(t + 6.6);
    });
  }

  play(kind: Sfx) {
    const ctx = this.ctx;
    if (!ctx || !this.sfx) return;
    const t = ctx.currentTime;
    const tone = (f: number, dur: number, type: OscillatorType, vol: number, at = 0, slide?: number) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f, t + at);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + at + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t + at);
      g.gain.exponentialRampToValueAtTime(0.0001, t + at + dur);
      o.connect(g).connect(this.sfx!);
      o.start(t + at);
      o.stop(t + at + dur + 0.02);
    };
    const noise = (dur: number, freq: number, vol: number, at = 0) => {
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const s = ctx.createBufferSource();
      s.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = vol;
      s.connect(f).connect(g).connect(this.sfx!);
      s.start(t + at);
    };
    switch (kind) {
      case 'page': noise(0.18, 2500, 0.5); break;
      case 'touche': noise(0.03, 3500, 0.25); break;
      case 'clic': tone(1200, 0.05, 'square', 0.05); break;
      case 'tampon': noise(0.12, 300, 1.2); tone(90, 0.25, 'sine', 0.5, 0, 50); break;
      case 'erreur': tone(180, 0.35, 'sawtooth', 0.12, 0, 110); break;
      case 'verrou': tone(660, 0.08, 'square', 0.06); tone(990, 0.12, 'square', 0.06, 0.07); break;
      case 'succes': [61, 65, 68, 73].forEach((n, i) => tone(440 * Math.pow(2, (n - 69) / 12), 0.9, 'triangle', 0.12, i * 0.09)); break;
    }
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    void this.ctx?.close();
    this.ctx = null;
  }
}

export const audio = new AudioEngine();
