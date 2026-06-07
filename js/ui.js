/**
 * UI — 答题统一天下版
 */
export class UIManager {
  constructor(ctx, w, h) {
    this.ctx = ctx; this.w = w; this.h = h;
    this.tick = 0;
  }
  update() { this.tick++; }

  /** 统一进度 HUD — 暗底白字 */
  drawUnificationHUD(quiz, pct, wrong, maxWrong) {
    const ctx = this.ctx;

    // 左上角半透明底色块
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.roundRect(4, 4, 180, 48, 8);
    ctx.fill();

    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFD740';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`一统 ${pct}%`, 12, 8);

    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#E0E0E0';
    ctx.fillText(`✅${quiz.correctCount}  ❌${quiz.wrongCount}  🔥${quiz.combo}`, 12, 30);

    // 右上角国运
    const remain = maxWrong - wrong;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.roundRect(this.w - 120, 4, 116, 38, 8);
    ctx.fill();

    ctx.textAlign = 'right';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = remain <= 3 ? '#e53935' : remain <= 7 ? '#FFC107' : '#B0BEC5';
    ctx.fillText(`❤️ ${remain}`, this.w - 10, 12);

    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#B0BEC5';
    ctx.fillText(`得分 ${quiz.score}`, this.w - 10, 30);
  }

  /** 进度条 */
  drawProgressBar(pct) {
    const ctx = this.ctx;
    const barW = this.w * 0.55, barH = 4;
    const barX = (this.w - barW) / 2, barY = this.h - 8;
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath(); ctx.roundRect(barX, barY, barW, barH, 3); ctx.fill();
    if (pct > 0) {
      const grad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
      grad.addColorStop(0, '#42A5F5'); grad.addColorStop(0.5, '#1a237e'); grad.addColorStop(1, '#FFD740');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.roundRect(barX, barY, barW * pct, barH, 3); ctx.fill();
    }
  }

  /** 主菜单 — 含科目选择 */
  drawMenu(loaded, selectedCategory) {
    const ctx = this.ctx, cx = this.w / 2;

    // 背景 - 深色渐变
    const bgGrad = ctx.createLinearGradient(0, 0, 0, this.h);
    bgGrad.addColorStop(0, '#0d1b2a');
    bgGrad.addColorStop(1, '#1b2838');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.w, this.h);

    // 装饰粒子（亮一些）
    ctx.fillStyle = 'rgba(100,180,255,0.08)';
    for (let i = 0; i < 20; i++) {
      const s = i * 89 + 13;
      ctx.beginPath();
      ctx.arc((s * 7 + 23) % this.w, (s * 13 + 47) % this.h, 1 + (s % 3), 0, Math.PI * 2);
      ctx.fill();
    }

    // 标题 - 大字白色 + 强发光
    ctx.save();
    ctx.shadowColor = '#1565C0';
    ctx.shadowBlur = 50;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold ${Math.min(48, this.w * 0.11)}px "PingFang SC","Microsoft YaHei",sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('一统 · 答题天下', cx, this.h * 0.13);
    ctx.restore();

    // 副标题 - 亮蓝色
    ctx.fillStyle = '#64B5F6';
    ctx.font = `${Math.min(14, this.w * 0.032)}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('答对=征服一省  ·  答错=失去一省  ·  统一33省', cx, this.h * 0.20);

    // === 加载中 ===
    if (!loaded) {
      const t = Date.now() / 500;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t;
        ctx.fillStyle = `rgba(100,181,246,${0.2 + 0.8 * (1 - i / 8)})`;
        ctx.beginPath();
        ctx.arc(cx + 30 * Math.cos(a), this.h * 0.55 + 30 * Math.sin(a), 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#B0BEC5';
      ctx.font = '18px sans-serif';
      ctx.fillText('加载中国地图数据...', cx, this.h * 0.55 + 45);
      ctx.font = '13px sans-serif';
      ctx.fillStyle = '#78909C';
      ctx.fillText('首次加载需要几秒，请稍候', cx, this.h * 0.55 + 70);
      return;
    }

    // ===== 已加载 =====

    // 科目选择按钮
    const cats = ['数学','拼音','认字','古诗','英语'];
    const catY = this.h * 0.30;
    const btnW = Math.min(58, this.w * 0.11), btnH = 32, gap = 6;
    const totalW = cats.length * btnW + (cats.length - 1) * gap;
    const startX = (this.w - totalW) / 2 + btnW / 2;

    for (let i = 0; i < cats.length; i++) {
      const bx = startX + i * (btnW + gap);
      const sel = cats[i] === selectedCategory;
      ctx.fillStyle = sel ? '#42A5F5' : 'rgba(255,255,255,0.08)';
      ctx.shadowBlur = sel ? 10 : 0;
      ctx.shadowColor = '#42A5F5';
      ctx.beginPath();
      ctx.roundRect(bx - btnW / 2, catY - btnH / 2, btnW, btnH, 8);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = sel ? '#FFF' : 'rgba(255,255,255,0.4)';
      ctx.font = `${Math.min(12, this.w * 0.027)}px "PingFang SC",sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(cats[i], bx, catY);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.font = `${Math.min(10, this.w * 0.023)}px sans-serif`;
    ctx.fillText('选择题目类型（不选=综合）', this.w / 2, catY + btnH / 2 + 12);

    // 最佳成绩 - 金色醒目
    const best = this._loadBest();
    if (best && best.score > 0) {
      ctx.fillStyle = '#FFD740';
      ctx.font = `bold ${Math.min(15, this.w * 0.035)}px sans-serif`;
      ctx.fillText(`🏅 最佳: ${best.score}分  ·  最高 ${best.pct}%  ·  正确率 ${best.acc}%`, cx, this.h * 0.275);
    }

    // 操作说明卡片
    const cardCY = this.h * 0.44;
    const cardW = Math.min(340, this.w * 0.78);
    const cardH = 135;

    // 卡片背景 - 半透明白（比之前更不透明）
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.roundRect(cx - cardW / 2, cardCY - cardH / 2, cardW, cardH, 16);
    ctx.fill();

    // 卡片边框
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(cx - cardW / 2, cardCY - cardH / 2, cardW, cardH, 16);
    ctx.stroke();

    // 第1行：科目类别 - 亮色
    ctx.fillStyle = '#E0E0E0';
    ctx.font = `${Math.min(13, this.w * 0.029)}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('📐 数学  🔤 拼音  🀄 认字  📜 古诗  🌍 英语', cx, cardCY - cardH / 2 + 18);

    // 分隔线
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(cx - cardW / 2 + 20, cardCY - cardH / 2 + 35, cardW - 40, 1);

    // 键盘行 - 大号、加粗、亮蓝
    ctx.fillStyle = '#64B5F6';
    ctx.font = `bold ${Math.min(20, this.w * 0.045)}px monospace`;
    ctx.fillText('1         2         3         4', cx, cardCY - cardH / 2 + 58);

    // 键盘下行标注
    ctx.fillStyle = '#90A4AE';
    ctx.font = `${Math.min(11, this.w * 0.025)}px sans-serif`;
    ctx.fillText('选项1     选项2     选项3     选项4', cx, cardCY - cardH / 2 + 78);

    // 规则行
    ctx.fillStyle = '#E0E0E0';
    ctx.font = `${Math.min(12, this.w * 0.027)}px sans-serif`;
    ctx.fillText('💎 答对=征服一省        ❌ 答错/超时=失一省', cx, cardCY - cardH / 2 + 100);

    // 底部规则行
    ctx.fillStyle = '#B0BEC5';
    ctx.font = `${Math.min(11, this.w * 0.025)}px sans-serif`;
    ctx.fillText('⚡ 答越快分越高          15次失误=亡国', cx, cardCY - cardH / 2 + 118);

    // 开始按钮 - 亮蓝色 + 大
    ctx.save();
    ctx.shadowColor = '#1976D2';
    ctx.shadowBlur = 30;
    this._btn(ctx, cx, this.h * 0.78, this.w * 0.6, 54, '🎯 开始答题', '#1565C0');
    ctx.restore();

    // 底部小字
    ctx.fillStyle = '#546E7A';
    ctx.font = `${Math.min(11, this.w * 0.024)}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('33个省/自治区/直辖市  ·  小学一年级题库  ·  随机出题', cx, this.h - 8);
  }

  /** 读取本地存储的最佳成绩 */
  _loadBest() {
    try {
      const d = JSON.parse(localStorage.getItem('yitong_best'));
      return d || null;
    } catch { return null; }
  }

  /** 胜利 */
  drawVictoryAll(quiz) {
    const ctx = this.ctx, cx = this.w / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, this.w, this.h);
    ctx.shadowColor = '#FFD740'; ctx.shadowBlur = 40;
    ctx.fillStyle = '#FFD740';
    ctx.font = `bold ${Math.min(36, this.w * 0.08)}px serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🏆 天 下 一 统', cx, this.h * 0.22);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#FFF'; ctx.font = `${Math.min(16, this.w * 0.038)}px sans-serif`;
    ctx.fillText('四海归一 · 太厉害了！', cx, this.h * 0.31);

    const acc = quiz.getAccuracy();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = `${Math.min(13, this.w * 0.03)}px sans-serif`;
    ctx.fillText(`得分: ${quiz.score}  |  正确率: ${acc}%  |  连击: ${quiz.maxCombo}`, cx, this.h * 0.40);

    this._btn(ctx, cx, this.h * 0.58, this.w * 0.5, 48, '🔄 再 来 一 次', '#1a237e');
    this._btn(ctx, cx, this.h * 0.70, this.w * 0.5, 48, '返回菜单', '#546E7A');
  }

  /** 失败 */
  drawDefeatAll(quiz, pct) {
    const ctx = this.ctx, cx = this.w / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, this.w, this.h);
    ctx.shadowColor = '#e53935'; ctx.shadowBlur = 30;
    ctx.fillStyle = '#e53935';
    ctx.font = `bold ${Math.min(28, this.w * 0.07)}px serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('💪 继 续 加 油', cx, this.h * 0.26);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#FFF'; ctx.font = `${Math.min(15, this.w * 0.036)}px sans-serif`;
    ctx.fillText(`失误太多了 · 已统一 ${pct}%`, cx, this.h * 0.36);

    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = `${Math.min(12, this.w * 0.028)}px sans-serif`;
    ctx.fillText(`得分: ${quiz.score}  |  答对: ${quiz.correctCount}  |  答错: ${quiz.wrongCount}`, cx, this.h * 0.44);

    this._btn(ctx, cx, this.h * 0.58, this.w * 0.5, 48, '🔄 再 试 一 次', '#1a237e');
    this._btn(ctx, cx, this.h * 0.70, this.w * 0.5, 48, '返回菜单', '#546E7A');
  }

  /** 音乐开关按钮 — 顶部居中 */
  drawMusicBtn(ctx, w, h, isPlaying) {
    const cx = w / 2 + 28, cy = 22;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = isPlaying ? '#FFF' : 'rgba(255,255,255,0.4)';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(isPlaying ? '🎵' : '🔇', cx, cy);
    ctx.restore();
  }

  /** 省份选择界面 */
  drawSelectOverlay(ctx, w, h, selected) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.roundRect(w * 0.15, 8, w * 0.7, 36, 10);
    ctx.fill();

    ctx.fillStyle = '#FFF';
    ctx.font = `bold ${Math.min(16, w * 0.036)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('👆 点击选择你的起始省份', w / 2, 26);

    // 底部提示
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.roundRect(w * 0.1, h - 48, w * 0.8, 36, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('从该省开始，答题扩张统一全国', w / 2, h - 30);
    ctx.restore();
  }

  /** 暂停按钮 — 顶部居中 */
  drawPauseBtn(ctx, w, h) {
    const cx = w / 2 - 28, cy = 22;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#FFF';
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('⏸', cx, cy + 1);
    ctx.restore();
  }

  /** 暂停覆盖层 */
  drawPauseOverlay(ctx, w, h) {
    const cx = w / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#FFF';
    ctx.font = `bold ${Math.min(28, w * 0.065)}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('⏸ 已暂停', cx, h * 0.28);

    this._btn(ctx, cx, h * 0.52, w * 0.5, 48, '▶ 继续游戏', '#1a237e');
    this._btn(ctx, cx, h * 0.62, w * 0.5, 48, '🔄 重新开始', '#b71c1c');
    this._btn(ctx, cx, h * 0.72, w * 0.5, 48, '🏠 返回菜单', '#546E7A');
  }

  _btn(ctx, x, y, w, h, text, color) {
    ctx.shadowBlur = 8; ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FFF';
    ctx.font = `bold ${Math.min(14, this.w * 0.034)}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 1);
  }

  checkButton(px, py, cx, cy, w, h) {
    return px >= cx - w / 2 && px <= cx + w / 2 && py >= cy - h / 2 && py <= cy + h / 2;
  }
}
