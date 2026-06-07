/**
 * 答题引擎 — 每题一答，手动下一题
 */
import { getShuffledQuestions } from './questions.js';

const ZONE_COLORS = ['#42A5F5', '#ef5350', '#FFC107', '#66BB6A'];
const ZONE_KEYS = ['1', '2', '3', '4'];

export class QuizEngine {
  constructor() {
    this.questions = [];
    this.currentIndex = 0;
    this.currentQuestion = null;
    this.score = 0;
    this.correctCount = 0;
    this.wrongCount = 0;
    this.totalAnswered = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.isPlaying = false;

    this.timer = 0;
    this.answered = false;
    this.waitingForNext = false; // 是否等待点击"下一题"

    // 结果
    this.lastResult = null;
    this.lastResultTimer = 0;
    this.screenW = 0; this.screenH = 0;
    this.zoneX = [];
  }

  init(w, h) {
    this.screenW = w; this.screenH = h;
    this.questions = getShuffledQuestions();
    this.currentIndex = 0;
    this.score = 0; this.correctCount = 0; this.wrongCount = 0;
    this.totalAnswered = 0; this.combo = 0; this.maxCombo = 0;
    this.isPlaying = true;
    this.waitingForNext = false;

    const totalW = w * 0.85;
    const startX = (w - totalW) / 2;
    this.zoneX = [0,1,2,3].map(i => startX + totalW / 4 * (i + 0.5));

    this._nextQuestion();
  }

  _nextQuestion() {
    if (this.currentIndex >= this.questions.length) {
      this.questions = getShuffledQuestions();
      this.currentIndex = 0;
    }
    this.currentQuestion = this.questions[this.currentIndex++];
    this.timer = 30; // 30秒超时，基本不会触发
    this.answered = false;
    this.waitingForNext = false;
    this.lastResult = null;
  }

  /** 玩家选择答案 */
  answer(zone) {
    if (!this.isPlaying || !this.currentQuestion || this.answered) return;
    this.answered = true;

    const q = this.currentQuestion;
    const correct = zone === q.answer;
    const timeTaken = (30 - this.timer);

    if (correct) {
      this.correctCount++; this.combo++; this.totalAnswered++;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      let result, score;
      if (timeTaken < 5) { result = 'perfect'; score = 150 + this.combo * 15; }
      else if (timeTaken < 12) { result = 'good'; score = 80 + this.combo * 8; }
      else { result = 'ok'; score = 40 + this.combo * 4; }
      this.score += score;
      this.lastResult = { result, score, combo: this.combo, zone, correct: true };
    } else {
      this.wrongCount++; this.totalAnswered++; this.combo = 0;
      this.lastResult = { result: 'wrong', score: 0, combo: 0, zone, correct: false, correctZone: q.answer };
    }

    this.lastResultTimer = 60;
    this.waitingForNext = true;
    return this.lastResult;
  }

  /** 手动切换到下一题 */
  nextQuestion() {
    if (this.waitingForNext) {
      this._nextQuestion();
    }
  }

  /** 检查"下一题"按钮点击 */
  checkNextButton(tx, ty) {
    if (!this.waitingForNext) return false;
    const cx = this.screenW / 2, cy = this.screenH - 50;
    const w = 160, h = 44;
    return tx >= cx - w/2 && tx <= cx + w/2 && ty >= cy - h/2 && ty <= cy + h/2;
  }

  update(dt) {
    if (!this.isPlaying || !this.currentQuestion || this.answered) return;
    this.timer -= dt;
    if (this.timer <= 0) { this.timer = 0; this.answer(-1); }
    if (this.lastResultTimer > 0) this.lastResultTimer--;
  }

  getAccuracy() {
    return this.totalAnswered === 0 ? 0 : Math.floor(this.correctCount / Math.max(1, this.totalAnswered) * 100);
  }

  /** ===== 绘制 ===== */
  draw(ctx, targetProvince) {
    if (!this.isPlaying || !this.currentQuestion) return;
    const q = this.currentQuestion;

    // 顶部题目栏
    const qy = 46;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.roundRect(this.screenW * 0.03, qy - 6, this.screenW * 0.94, 44, 10);
    ctx.fill();

    const typeLabels = { math:'📐', pinyin:'🔤', character:'🀄', poem:'📜', english:'🌍' };
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(typeLabels[q.type] || '', this.screenW * 0.06, qy + 2);

    ctx.fillStyle = '#FFF';
    ctx.font = `bold ${Math.min(17, this.screenW * 0.04)}px "PingFang SC",sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(q.question, this.screenW / 2, qy + 18);

    // 目标省份 + HP
    if (targetProvince) {
      ctx.fillStyle = '#FFD740';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'right'; ctx.textBaseline = 'top';
      ctx.fillText(`🎯 ${targetProvince.name}  ${targetProvince.hp}/${targetProvince.maxHp}`, this.screenW * 0.95, qy + 2);
    }
    ctx.restore();

    // ===== 等待"下一题"状态 =====
    if (this.waitingForNext) {
      this._drawResult(ctx, q);
      this._drawNextButton(ctx);
      return;
    }

    // ===== 4个选项 =====
    const oy = this.screenH - 100;
    const oh = 56;

    for (let i = 0; i < 4; i++) {
      const ox = this.zoneX[i] - this.screenW * 0.85 / 8 + 4;
      const ow = this.screenW * 0.85 / 4 - 8;

      ctx.save();
      ctx.fillStyle = ZONE_COLORS[i] + '88';
      ctx.shadowBlur = 4; ctx.shadowColor = ZONE_COLORS[i];
      ctx.beginPath(); ctx.roundRect(ox, oy, ow, oh, 10); ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText(ZONE_KEYS[i], ox + 6, oy + oh - 4);

      ctx.fillStyle = '#FFF';
      ctx.font = `bold ${Math.min(16, this.screenW * 0.035)}px "PingFang SC",sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(q.choices[i], ox + ow / 2, oy + oh / 2);
      ctx.restore();
    }
  }

  _drawResult(ctx, q) {
    if (!this.lastResult) return;
    const r = this.lastResult;
    let style;
    if (r.result === 'perfect') style = { c: '#FFD740', t: '✨ PERFECT! +'+r.score, s: 28 };
    else if (r.result === 'good') style = { c: '#69F0AE', t: '👍 GREAT! +'+r.score, s: 24 };
    else if (r.result === 'ok') style = { c: '#42A5F5', t: '👌 GOOD +'+r.score, s: 20 };
    else if (r.result === 'timeout') style = { c: '#ef5350', t: '⏰ 超时！', s: 20 };
    else style = { c: '#ef5350', t: '❌ 答错了！', s: 22 };

    const resultY = this.screenH * 0.35;
    ctx.save();
    ctx.fillStyle = style.c;
    ctx.font = `bold ${style.s}px sans-serif`;
    ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 8;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(style.t, this.screenW / 2, resultY);
    ctx.shadowBlur = 0;

    if (r.combo >= 2 && r.correct) {
      ctx.fillStyle = '#FFD740';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(`🔥 ${r.combo} 连击!`, this.screenW / 2, resultY + 24);
    }
    if (!r.correct && r.correctZone >= 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = '13px sans-serif';
      ctx.fillText(`正确答案: ${q.choices[r.correctZone]}`, this.screenW / 2, resultY + 22);
    }
    ctx.restore();
  }

  _drawNextButton(ctx) {
    const cx = this.screenW / 2, cy = this.screenH - 50;
    ctx.save();
    ctx.shadowColor = '#1565C0'; ctx.shadowBlur = 15;
    ctx.fillStyle = '#1565C0';
    ctx.beginPath(); ctx.roundRect(cx - 80, cy - 22, 160, 44, 22); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('下一题 ▶', cx, cy + 1);
    ctx.restore();
  }
}
