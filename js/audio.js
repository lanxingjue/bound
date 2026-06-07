/**
 * 音效系统 — Web Audio API 合成高质量音效
 */
export class AudioSystem {
  constructor() {
    this.ctx = null;
  }

  init() {
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch (e) { console.warn('Web Audio 不可用'); }
  }

  /** 答对音效 — 根据速度不同音调 */
  playCorrect(type) {
    if (!this.ctx) this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    if (type === 'perfect') {
      // 🎵 上行琶音 C5 → E5 → G5 → C6 (欢快明亮)
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        this._note(freq, now + i * 0.07, 0.15, 'sine', 0.2 - i * 0.03);
      });
    } else if (type === 'good') {
      // 🎵 双音 C5 → E5
      [523.25, 659.25].forEach((freq, i) => {
        this._note(freq, now + i * 0.08, 0.12, 'sine', 0.15);
      });
    } else {
      // 🎵 单音 C5
      this._note(523.25, now, 0.1, 'sine', 0.12);
    }
  }

  /** 答错音效 — 低沉下降 */
  playWrong() {
    if (!this.ctx) this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // 下降滑音 G4 → D4
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain); gain.connect(this.ctx.destination);

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(392, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.25);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);

    osc.start(now); osc.stop(now + 0.3);
  }

  /** 征服音效 — 短促有力的鼓点 */
  playConquer() {
    if (!this.ctx) this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // 低频冲击
    this._noise(now, 0.08, 0.2);
    this._note(80, now, 0.1, 'sine', 0.3);
  }

  /** 单音 */
  _note(freq, time, dur, type, vol) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain); gain.connect(this.ctx.destination);

    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.start(time); osc.stop(time + dur);
  }

  /** 噪声（用于打击感） */
  _noise(time, dur, vol) {
    const bufSize = this.ctx.sampleRate * dur;
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.3));

    const src = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    src.buffer = buf; src.connect(gain); gain.connect(this.ctx.destination);

    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    src.start(time);
  }

  /** 节奏鼓点（背景节拍） */
  startBPM(bpm) {
    if (!this.ctx) this.init();
    if (!this.ctx) return;
    this.bpm = bpm;
    this.beatInterval = 60 / bpm;
    this.nextBeat = this.ctx.currentTime + 0.1;
    this.beatCount = 0;
    this._scheduleBeats();
  }

  _scheduleBeats() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    while (this.nextBeat < now + 0.5) {
      // 每拍：轻柔的鼓点
      this._note(60 + (this.beatCount % 4 === 0 ? 0 : 5), this.nextBeat, 0.06, 'sine', 0.06);
      if (this.beatCount % 4 === 0) {
        this._noise(this.nextBeat, 0.04, 0.08); // 重拍噪声
      }
      this.nextBeat += this.beatInterval;
      this.beatCount++;
    }

    this._timer = setTimeout(() => this._scheduleBeats(), 100);
  }

  stopBPM() {
    if (this._timer) clearTimeout(this._timer);
  }
}
