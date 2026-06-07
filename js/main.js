/**
 * 《一统》— 选省 → 答题攻防 → 每题一暂停
 */
import './wx-shim.js';
import { ChinaMap } from './chinamap.js';
import { QuizEngine } from './quiz.js';
import { loadQuestions, getCurrentCategory } from './questions.js';
import { AudioSystem } from './audio.js';

import { BGM } from './bgm.js';
import { UIManager } from './ui.js';

const { screenWidth, screenHeight } = wx.getSystemInfoSync();

class Game {
  constructor() {
    this.canvas = wx.createCanvas();
    this.ctx = this.canvas.getContext('2d');
    this.w = screenWidth; this.h = screenHeight;

    this.state = 'menu';
    this.map = new ChinaMap();
    this.quiz = new QuizEngine();
    this.audio = new AudioSystem();
    this.bgm = new BGM();
    this.ui = new UIManager(this.ctx, this.w, this.h);

    this.totalWrong = 0;
    this.maxWrong = 15;
    this.selectedProvince = null;
    this.selectedCategory = null;
    this.targetProvince = null;
    this.ceremonyState = null;      // 'conquered' | 'newTarget' | null
    this.ceremonyProvince = null;

    this.lastTime = Date.now(); this.dt = 0;
    this.initEvents(); this._initKeyboard(); this.gameLoop();
  }

  _initKeyboard() {
    const keyMap = { '1':0,'2':1,'3':2,'4':3, 'Numpad1':0,'Numpad2':1,'Numpad3':2,'Numpad4':3 };
    document.addEventListener('keydown', (e) => {
      // N → 下一首背景音乐
      if (e.key === 'n' || e.key === 'N') {
        if (this.state === 'menu' || this.state === 'selecting' || this.state === 'playing' || this.state === 'ceremony') {
          e.preventDefault(); this.bgm.next(); return;
        }
      }
      // Space / Enter → 仪式弹窗推进
      if ((e.key === ' ' || e.key === 'Space' || e.key === 'Enter')) {
        if (this.state === 'ceremony') { e.preventDefault(); this._advanceCeremony(); return; }
        if (this.state === 'playing' && this.quiz.waitingForNext) { e.preventDefault(); this._onNextQuestion(); return; }
      }
      if (this.state !== 'playing') return;
      const zone = keyMap[e.key];
      if (zone !== undefined) { e.preventDefault(); this._answer(zone); }
    });
  }

  initEvents() {
    wx.onTouchStart((e) => {
      const t = e.touches[0]; if (!t) return;

      if (this.state === 'menu') {
        // 科目选择
        const cats = ['数学','拼音','认字','古诗','英语'];
        const btnY = this.h * 0.30;
        const btnW = Math.min(58, this.w * 0.11), btnH = 32, gap = 6;
        const totalW = cats.length * btnW + (cats.length - 1) * gap;
        const startX = (this.w - totalW) / 2 + btnW / 2;
        for (let i = 0; i < cats.length; i++) {
          const bx = startX + i * (btnW + gap);
          if (this.ui.checkButton(t.x, t.y, bx, btnY, btnW, btnH)) {
            this.selectedCategory = cats[i];
            break;
          }
        }
        // 开始按钮
        if (this.ui.checkButton(t.x, t.y, this.w / 2, this.h * 0.78, this.w * 0.6, 54))
          this._startGame();
        return;
      }
      if (this.state === 'victory') {
        if (this.ui.checkButton(t.x, t.y, this.w / 2, this.h * 0.58, this.w * 0.5, 48)) this._startGame();
        else if (this.ui.checkButton(t.x, t.y, this.w / 2, this.h * 0.70, this.w * 0.5, 48)) this.state = 'menu';
        return;
      }
      if (this.state === 'defeat') {
        if (this.ui.checkButton(t.x, t.y, this.w / 2, this.h * 0.58, this.w * 0.5, 48)) this._startGame();
        else if (this.ui.checkButton(t.x, t.y, this.w / 2, this.h * 0.70, this.w * 0.5, 48)) this.state = 'menu';
        return;
      }
      if (this.state === 'paused') {
        if (this.ui.checkButton(t.x, t.y, this.w / 2, this.h * 0.52, this.w * 0.5, 48)) this.state = 'playing';
        else if (this.ui.checkButton(t.x, t.y, this.w / 2, this.h * 0.62, this.w * 0.5, 48)) this._startGame();
        else if (this.ui.checkButton(t.x, t.y, this.w / 2, this.h * 0.72, this.w * 0.5, 48)) this.state = 'menu';
        return;
      }

      // ====== 省份选择 ======
      if (this.state === 'selecting') {
        // 音乐按钮
        const musicBtn = { cx: this.w / 2 + 28, cy: 22, w: 44, h: 44 };
        if (this.ui.checkButton(t.x, t.y, musicBtn.cx, musicBtn.cy, musicBtn.w, musicBtn.h)) {
          if (this.bgm.isPlaying) this.bgm.stop(); else this.bgm.start(); return;
        }
        // 先检测"开始征战"按钮，避免按钮下方省份被误选
        const onButton = this.selectedProvince && this.ui.checkButton(t.x, t.y, this.w / 2, this.h * 0.78, this.w * 0.5, 48);
        if (onButton) { this._beginConquest(); return; }
        // 再检测省份点击
        const clicked = this.map.getProvinceAt(t.x, t.y);
        if (clicked) {
          this.map.provinces.forEach(p => { if (p.state === 'player') p.state = 'neutral'; });
          this.selectedProvince = clicked.name;
          clicked.state = 'player';
        }
        return;
      }

      // ====== 仪式弹窗 ======
      if (this.state === 'ceremony') {
        // 点击任意处继续
        this._advanceCeremony();
        return;
      }

      // ====== 游戏中 ======
      if (this.state === 'playing') {
        // 下一题按钮
        if (this.quiz.checkNextButton(t.x, t.y)) {
          this._onNextQuestion();
          return;
        }
        // 音乐
        const musicBtn = { cx: this.w / 2 + 28, cy: 22, w: 44, h: 44 };
        if (this.ui.checkButton(t.x, t.y, musicBtn.cx, musicBtn.cy, musicBtn.w, musicBtn.h)) {
          if (this.bgm.isPlaying) this.bgm.stop(); else this.bgm.start(); return;
        }
        // 暂停
        const pauseBtn = { cx: this.w / 2 - 28, cy: 22, w: 44, h: 44 };
        if (this.ui.checkButton(t.x, t.y, pauseBtn.cx, pauseBtn.cy, pauseBtn.w, pauseBtn.h)) {
          this.state = 'paused'; return;
        }
        // 答题
        if (!this.quiz.waitingForNext) {
          const qw = this.w * 0.85 / 4;
          const sx = (this.w - this.w * 0.85) / 2;
          const oy = this.h - 100, oh = 56;
          if (t.y >= oy && t.y <= oy + oh) {
            const zone = Math.floor((t.x - sx) / qw);
            if (zone >= 0 && zone < 4) this._answer(zone);
          }
        }
      }
    });
  }

  async _startGame() {
    if (!this.map.loaded) return;

    // 加载所选科目的题单
    if (this.selectedCategory) {
      await loadQuestions(this.selectedCategory);
    }

    // 注册所有背景音乐
    if (!this.bgm._registered) {
      this.bgm._registered = true;
      this.bgm.addMP3('Star Sky', '/audio/starsky.mp3');
      this.bgm.addMP3('Victory', '/audio/victory.mp3');
      this.bgm.addMP3('He\'s a Pirate', '/audio/' + encodeURIComponent("He's a Pirate - Klaus Badeltmp3.mp3"));
      // 随机打乱播放顺序
      this.bgm.shufflePlaylist();
    }
    if (!this.bgm.isPlaying) this.bgm.start();

    this.map.setupLevel({ startProvince: null });
    this.state = 'selecting';
    this.selectedProvince = null;
  }

  /** 确认选择 → 开始征战 */
  _beginConquest() {
    if (!this.selectedProvince) return;
    this.state = 'playing';
    this.totalWrong = 0;

    this.map.setupLevel({ startProvince: this.selectedProvince });
    this._selectTarget();

    // 首次显示新目标预告
    this.ceremonyState = 'newTarget';
    this.ceremonyProvince = this.targetProvince;
    this.state = 'ceremony';

    this.quiz.init(this.w, this.h);
    // this.audio.startBPM(90); // 背景节拍已移除
    this.lastTime = Date.now();
  }

  /** 选择下一个可攻击的目标 */
  _selectTarget() {
    const targets = this.map.provinces.filter(p =>
      p.state === 'neutral' && p.neighbors.some(n => n.state === 'player')
    );
    if (targets.length === 0) { this.targetProvince = null; return; }
    // 取最近的
    const pc = this._getPlayerCenter();
    targets.sort((a, b) => {
      const da = Math.hypot(a.cx - pc.x, a.cy - pc.y);
      const db = Math.hypot(b.cx - pc.x, b.cy - pc.y);
      return da - db;
    });
    this.targetProvince = targets[0];
  }

  _answer(zone) {
    if (!this.quiz.isPlaying || this.quiz.waitingForNext) return;
    const result = this.quiz.answer(zone);
    if (!result) return;

    if (result.correct && this.targetProvince) {
      this.audio.playCorrect(result.result);
      // 扣1HP
      this.targetProvince.hp = Math.max(0, this.targetProvince.hp - 1);
      this.targetProvince.underAttack = 1;

      if (this.targetProvince.hp <= 0) {
        // 征服！
        this._conquerProvince(this.targetProvince);
      }
    } else if (!result.correct) {
      this.totalWrong++;
      this.audio.playWrong();
      if (this.totalWrong >= this.maxWrong) this.state = 'defeat';
    }
  }

  _conquerProvince(p) {
    p.state = 'player';
    p.conquerAnim = 0.01;
    p.hitFlash = 1;
    const pc = this._getPlayerCenter();
    p.attackOrigin = { x: pc.x, y: pc.y };
    p.spreadDistance = Math.hypot(p.cx - pc.x, p.cy - pc.y);
    p.hp = p.maxHp;
    this.audio.playConquer();

    // 进入征服庆祝
    this.ceremonyState = 'conquered';
    this.ceremonyProvince = p;
    this.state = 'ceremony';
    return;
  }

  /** 点击"下一题" → 如果目标已征服则走仪式，否则继续出题 */
  _onNextQuestion() {
    if (!this.quiz.waitingForNext) return;

    if (!this.targetProvince || this.targetProvince.state === 'player') {
      // 目标已被征服 → 走庆祝仪式
      this.state = 'ceremony';
      return;
    }
    this.quiz.nextQuestion();
  }

  /** 推进仪式流程 */
  /** 绘制仪式弹窗 */
  _drawCeremony(ctx) {
    const cx = this.w / 2, cy = this.h / 2;
    const p = this.ceremonyProvince;
    if (!p) return;

    // 遮罩
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, this.w, this.h);

    if (this.ceremonyState === 'conquered') {
      // ===== 征服庆祝 =====
      ctx.save();
      ctx.shadowColor = '#FFD740'; ctx.shadowBlur = 40;
      ctx.fillStyle = '#FFD740';
      ctx.font = `bold ${Math.min(36, this.w * 0.08)}px serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🏆 征 服！', cx, cy - 60);
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#FFF';
      ctx.font = `bold ${Math.min(24, this.w * 0.055)}px "PingFang SC",sans-serif`;
      ctx.fillText(p.name, cx, cy);

      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = `${Math.min(16, this.w * 0.036)}px sans-serif`;
      ctx.fillText('已 归 入 版 图', cx, cy + 36);

      const pct = this.getUnificationPercent();
      ctx.fillStyle = '#FFD740';
      ctx.font = `${Math.min(14, this.w * 0.032)}px sans-serif`;
      ctx.fillText(`统一进度: ${pct}%`, cx, cy + 80);

      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = `${Math.min(13, this.w * 0.03)}px sans-serif`;
      ctx.fillText('点击继续 ➤', cx, cy + 120);
      ctx.restore();

    } else if (this.ceremonyState === 'newTarget') {
      // ===== 新目标预告 =====
      ctx.save();
      ctx.shadowColor = '#e53935'; ctx.shadowBlur = 30;
      ctx.fillStyle = '#e53935';
      ctx.font = `bold ${Math.min(30, this.w * 0.07)}px serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('⚔ 下 一 城', cx, cy - 60);
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#FFF';
      ctx.font = `bold ${Math.min(22, this.w * 0.05)}px "PingFang SC",sans-serif`;
      ctx.fillText(p.name, cx, cy);

      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = `${Math.min(16, this.w * 0.036)}px sans-serif`;
      ctx.fillText(`HP: ${p.hp}/${p.maxHp}`, cx, cy + 36);

      // 需要的答题数
      ctx.fillStyle = '#FFC107';
      ctx.font = `${Math.min(14, this.w * 0.032)}px sans-serif`;
      ctx.fillText(`需要答对 ${p.hp} 题`, cx, cy + 70);

      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = `${Math.min(13, this.w * 0.03)}px sans-serif`;
      ctx.fillText('点击开始进攻 ➤', cx, cy + 110);
      ctx.restore();
    }
  }

  _advanceCeremony() {
    if (this.ceremonyState === 'conquered') {
      // 征服弹窗 → 切到新目标预告
      this._selectTarget();
      if (!this.targetProvince) {
        // 无目标 = 胜利
        if (this.map.getPlayerCount() >= this.map.provinces.length) {
          this.state = 'victory';
          this.ceremonyState = null;
          return;
        }
      }
      this.ceremonyState = 'newTarget';
      this.ceremonyProvince = this.targetProvince;
    } else if (this.ceremonyState === 'newTarget') {
      // 新目标预告 → 开始答题
      this.ceremonyState = null;
      this.ceremonyProvince = null;
      this.state = 'playing';
      this.quiz.nextQuestion();
    }
  }

  _getPlayerCenter() {
    const ps = this.map.provinces.filter(p => p.state === 'player');
    if (ps.length === 0) return { x: this.w / 2, y: this.h / 2 };
    let cx = 0, cy = 0;
    ps.forEach(p => { cx += p.cx; cy += p.cy; });
    return { x: cx / ps.length, y: cy / ps.length };
  }

  getUnificationPercent() {
    return Math.floor(this.map.getPlayerCount() / this.map.provinces.length * 100);
  }

  update() {
    const now = Date.now(); this.dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    if (this.state !== 'playing') return;
    this.quiz.update(this.dt);
    this.map.updateAll(this.dt);
  }

  draw() {
    const ctx = this.ctx;
    if (this.state === 'menu' || !this.map.loaded) {
      this.ui.drawMenu(this.map.loaded, this.selectedCategory); return;
    }
    this.map.drawBackground(ctx, this.w, this.h);
    this.map.draw(ctx);

    // 省份选择
    if (this.state === 'selecting') {
      this.ui.drawSelectOverlay(ctx, this.w, this.h, this.selectedProvince);
      if (this.selectedProvince) {
        this.ui._btn(ctx, this.w / 2, this.h * 0.78, this.w * 0.5, 48, '🎯 开始征战', '#1565C0');
      }
      this.ui.drawMusicBtn(ctx, this.w, this.h, this.bgm.isPlaying);
      return;
    }

    // 仪式弹窗（征服/新目标）
    if (this.state === 'ceremony') {
      this._drawCeremony(ctx);
      this.ui.drawMusicBtn(ctx, this.w, this.h, this.bgm.isPlaying);
      this.ui.drawPauseBtn(ctx, this.w, this.h);
      return;
    }

    // 答题层
    this.quiz.draw(ctx, this.targetProvince);

    // HUD
    const pct = this.getUnificationPercent();
    this.ui.drawUnificationHUD(this.quiz, pct, this.totalWrong, this.maxWrong);

    // 目标省份指示
    if (this.targetProvince && !this.quiz.waitingForNext) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.roundRect(8, this.h - 112, 160, 28, 8);
      ctx.fill();
      ctx.fillStyle = '#FFD740';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(`🎯 ${this.targetProvince.name}  ${this.targetProvince.hp}/${this.targetProvince.maxHp}`, 14, this.h - 98);
      ctx.restore();
    }

    // 音乐/暂停
    // 当前曲目名
    if (this.bgm.isPlaying && this.bgm.songs[this.bgm.currentSong]) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText('🎵 ' + this.bgm.songs[this.bgm.currentSong].name + '  (N)', this.w / 2, this.h - 12);
      ctx.restore();
    }

    this.ui.drawMusicBtn(ctx, this.w, this.h, this.bgm.isPlaying);
    this.ui.drawPauseBtn(ctx, this.w, this.h);

    this.ui.drawProgressBar(pct / 100);
    if (this.state === 'paused') this.ui.drawPauseOverlay(ctx, this.w, this.h);
    if (this.state === 'victory') this.ui.drawVictoryAll(this.quiz);
    else if (this.state === 'defeat') this.ui.drawDefeatAll(this.quiz, pct);
  }

  gameLoop() {
    try { this.update(); this.draw(); }
    catch (e) { console.error('[一统]', e); }
    requestAnimationFrame(() => this.gameLoop());
  }
}

const game = new Game();
// 初始加载默认题库
loadQuestions();
game.map.load(game.w, game.h).then(() => console.log('[一统] 地图加载完成'));
