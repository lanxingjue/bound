/**
 * 背景音乐系统 — Web Audio API 合成中国风史诗 BGM
 * 同时支持加载外部 MP3 文件
 */
export class BGM {
  constructor() {
    this.ctx = null;
    this.mode = 'synth';     // 'synth' | 'mp3'
    this.isPlaying = false;
    this.volume = 0.15;
    this.bpm = 75;           // 慢板史诗感

    // 五声音阶 (C4 中国风)
    this.penta = [262, 294, 330, 392, 440, 524, 588, 660, 784, 880]; // C D E G A

    this.currentSong = 0;
    this.songs = [
      { name: '🏯 华夏史诗 (合成)', type: 'synth' },
    ];

    // MP3 占位（用户放入文件后启用）
    this.mp3Files = [];
    this.mp3Source = null;
    this.mp3Gain = null;
    this.masterGain = null; // 主音量控制

    this._timer = null;
    this._phase = 0;
    this._beat = 0;
  }

  /** 添加 MP3 文件（由用户放入项目后调用） */
  addMP3(name, url) {
    this.songs.push({ name, type: 'mp3', url });
    this.mode = 'mp3';
  }

  /** 随机打乱播放列表 */
  shufflePlaylist() {
    // 只打乱MP3曲目（保留第一个合成曲目在索引0）
    const mp3s = this.songs.filter(s => s.type === 'mp3');
    for (let i = mp3s.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [mp3s[i], mp3s[j]] = [mp3s[j], mp3s[i]];
    }
    // 写回
    let idx = 0;
    this.songs.forEach((s, i) => { if (s.type === 'mp3') { this.songs[i] = mp3s[idx++]; } });
    this.currentSong = 1; // 跳到第一首MP3
    this.mode = 'mp3';
  }

  /** 下一首 */
  next() {
    this.stop();
    // 找到下一首MP3
    let searchIdx = this.currentSong + 1;
    while (searchIdx < this.songs.length && this.songs[searchIdx].type !== 'mp3') searchIdx++;
    if (searchIdx >= this.songs.length) {
      // 回到第一首MP3
      searchIdx = 1; // 跳过索引0（合成曲目）
      while (searchIdx < this.songs.length && this.songs[searchIdx].type !== 'mp3') searchIdx++;
    }
    if (searchIdx < this.songs.length) {
      this.currentSong = searchIdx;
      this.start();
    }
  }

  init() {
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    } catch {}
  }

  /** 切换歌曲 */
  switchSong(index) {
    this.stop();
    this.currentSong = Math.max(0, Math.min(this.songs.length - 1, index));
    this.start();
  }

  /** 下一首 */
  next() {
    this.switchSong((this.currentSong + 1) % this.songs.length);
  }

  /** 开始播放 */
  start() {
    if (!this.ctx) this.init();
    if (!this.ctx) return;

    // 浏览器需要用户交互后 resume AudioContext
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.stop();
    const song = this.songs[this.currentSong];
    if (!song) return;

    if (song.type === 'synth') {
      this.mode = 'synth';
      this._startSynth();
    } else {
      this.mode = 'mp3';
      this._startMP3(song.url);
    }
    this.isPlaying = true;
    this._unmute();
    console.log('[BGM] 开始播放:', song.name);
  }

  stop() {
    this.isPlaying = false;
    if (this._timer) { clearTimeout(this._timer); this._timer = null; }
    this._stopMP3();
    // 立即静音已调度的音符
    if (this.masterGain) {
      this.masterGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.05);
    }
  }

  /** 恢复音量 */
  _unmute() {
    if (this.masterGain) {
      this.masterGain.gain.linearRampToValueAtTime(this.volume, this.ctx.currentTime + 0.05);
    }
  }

  /** ===== 合成 BGM ===== */
  _startSynth() {
    this._phase = 0;
    this._beat = 0;
    this._scheduleSynth();
  }

  /** 五声音阶旋律表（4个乐句循环） */
  _getMelody(bar, phrase) {
    const melodies = [
      // 乐句A: 上行 + 回落 (庄重)
      { notes: [0,2,4,5,4,2,0,2], dur: [1,1,1,1,1,1,1,2] },
      // 乐句B: 高音区 + 下行 (激昂)
      { notes: [5,6,5,4,2,4,5,4], dur: [1,1,1,1,1,1,1,2] },
      // 乐句C: 跳跃 + 回转 (灵动)
      { notes: [1,4,2,5,3,6,4,2], dur: [1,1,1,1,1,1,1,2] },
      // 乐句D: 深沉 + 上升 (史诗)
      { notes: [0,1,2,3,4,5,6,8], dur: [1,1,1,1,1,1,1,2] },
    ];
    return melodies[phrase % melodies.length];
  }

  _scheduleSynth() {
    if (!this.isPlaying) return;
    const now = this.ctx.currentTime;
    const beatDur = 60 / this.bpm;
    const phrase = Math.floor(this._beat / 16); // 每16拍换乐句

    while (this._phase < 2.5) {
      const t = now + this._phase;
      const beat = this._beat;
      const bar = beat % 16;
      const inPhrase = beat % 16;

      // === 底鼓（每拍，重拍加重） ===
      const kickVol = (bar === 0 || bar === 8) ? 0.12 : 0.06;
      this._noise(t, 0.03, kickVol);
      if (bar === 0 || bar === 8) {
        this._note(60, t, 0.12, 'sine', 0.15); // 低频冲击
      }

      // === 军鼓（第5、13拍） ===
      if (bar === 4 || bar === 12) {
        this._noise(t + 0.02, 0.05, 0.08);
      }

      // === 镲片（每4拍） ===
      if (bar % 4 === 0) {
        this._noise(t + 0.01, 0.03, 0.03);
      }

      // === 低音 drone（每2拍换一个） ===
      if (bar % 2 === 0) {
        const bassNotes = [131, 165, 196, 131, 147, 185, 220, 131];
        const bn = bassNotes[Math.floor(beat / 2) % bassNotes.length];
        this._note(bn, t, beatDur * 1.8, 'sawtooth', 0.06);
        this._note(bn * 2, t, beatDur * 1.8, 'triangle', 0.025);
      }

      // === 弦乐铺底（每8拍换和弦） ===
      if (bar === 0) {
        const chords = [
          [262, 330, 392], [294, 370, 440],
          [330, 392, 494], [262, 330, 392],
          [294, 349, 440], [349, 440, 523],
          [392, 494, 588], [262, 330, 392],
        ];
        const c = chords[Math.floor(beat / 8) % chords.length];
        c.forEach(f => {
          this._noteWithEnvelope(f, t, beatDur * 8, 'sine', 0.02, 0.5, 0.5);
        });
      }

      // === 主旋律（五声音阶） ===
      if (bar % 2 === 0) {
        const mel = this._getMelody(bar, phrase);
        const noteIdx = mel.notes[inPhrase % mel.notes.length];
        const noteDur = (mel.dur[inPhrase % mel.dur.length] || 1) * beatDur;
        const freq = this.penta[noteIdx] || 440;

        // 主音 - 三角波模拟弦乐
        this._noteWithEnvelope(freq, t, noteDur * 0.9, 'triangle', 0.06, 0.2, 0.4);
        // 高八度泛音
        this._note(freq * 2, t + 0.03, noteDur * 0.5, 'sine', 0.015);
        // 低八度衬音（增强厚度）
        if (noteIdx >= 2) {
          this._noteWithEnvelope(freq * 0.5, t + 0.01, noteDur * 0.7, 'sine', 0.025, 0.1, 0.3);
        }
      }

      // === 装饰音（每4拍一个短促高音） ===
      if (bar % 4 === 2) {
        const ornament = this.penta[Math.min(7, Math.floor(Math.random() * 8))] * 2;
        this._note(ornament, t + beatDur * 0.5, 0.08, 'sine', 0.02);
      }

      this._phase += beatDur;
      this._beat++;
    }

    this._phase -= 2.5;
    this._timer = setTimeout(() => this._scheduleSynth(), 100);
  }

  /** ===== MP3 播放 ===== */
  _startMP3(url) {
    if (!this.ctx) return;
    fetch(url)
      .then(r => r.arrayBuffer())
      .then(buf => this.ctx.decodeAudioData(buf))
      .then(data => {
        this._mp3Buffer = data;
        this._playMP3Loop();
      })
      .catch(() => {});
  }

  _playMP3Loop() {
    if (!this.ctx || !this._mp3Buffer) return;
    this._stopMP3();
    this.mp3Gain = this.ctx.createGain();
    this.mp3Gain.gain.value = this.volume;
    this.mp3Gain.connect(this.masterGain || this.ctx.destination);

    this.mp3Source = this.ctx.createBufferSource();
    this.mp3Source.buffer = this._mp3Buffer;

    // 不loop，播完自动下一首
    this.mp3Source.loop = false;
    this.mp3Source.onended = () => {
      if (this.isPlaying) this.next();
    };

    this.mp3Source.connect(this.mp3Gain);
    this.mp3Source.start();
    console.log('[BGM] 播放:', this.songs[this.currentSong]?.name);
  }

  _stopMP3() {
    if (this.mp3Source) { try { this.mp3Source.stop(); } catch {} this.mp3Source = null; }
  }

  /** ===== 工具方法 ===== */
  _note(freq, time, dur, type, vol) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain); gain.connect(this.masterGain || this.ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.start(time); osc.stop(time + dur);
  }

  _noteWithEnvelope(freq, time, dur, type, vol, attack, release) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain); gain.connect(this.masterGain || this.ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(vol, time + attack);
    gain.gain.setValueAtTime(vol, time + dur - release);
    gain.gain.linearRampToValueAtTime(0.001, time + dur);
    osc.start(time); osc.stop(time + dur);
  }

  _noise(time, dur, vol) {
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    if (bufSize <= 0) return;
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.3));
    const src = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    src.buffer = buf; src.connect(gain); gain.connect(this.masterGain || this.ctx.destination);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    src.start(time);
  }
}
