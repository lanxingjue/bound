/**
 * 墨箭节奏系统 — 四方向攻击，音符从地图边缘射入
 */
const DIRS = [
  { id: 'W', key: 'D', color: '#42A5F5', label: '← 西进', angle: 0 },
  { id: 'N', key: 'F', color: '#ef5350', label: '↑ 北伐', angle: -Math.PI/2 },
  { id: 'S', key: 'J', color: '#FFC107', label: '↓ 南征', angle: Math.PI/2 },
  { id: 'E', key: 'K', color: '#66BB6A', label: '→ 东拓', angle: Math.PI },
];

export class RhythmEngine {
  constructor() {
    this.notes = [];
    this.noteId = 0;
    this.bpm = 100;
    this.beatInterval = 0;
    this.noteInterval = 0;
    this.noteTimer = 0;
    this.clock = 0;
    this.scrollDuration = 1.2;
    this.screenW = 0;
    this.screenH = 0;
    this.mapCX = 0; // 地图中心
    this.mapCY = 0;
    this.mapR = 0;  // 地图半径(近似)

    this.perfectWindow = 70;
    this.goodWindow = 140;
    this.combo = 0;
    this.maxCombo = 0;
    this.score = 0;
    this.perfectCount = 0;
    this.goodCount = 0;
    this.missCount = 0;
    this.totalNotes = 0;
    this.isPlaying = false;

    // 墨箭命中特效
    this.inkSplashes = [];
    this.hitParticles = [];
    this.lastResult = null;
    this.lastResultTimer = 0;

    // 引导
    this.tutorial = true;
    this.tutorialHint = '';
    this.totalSpawned = 0;
  }

  init(bpm, w, h, mapCX, mapCY, mapR, isTutorial = true) {
    this.screenW = w;
    this.screenH = h;
    this.mapCX = mapCX;
    this.mapCY = mapCY;
    this.mapR = mapR || Math.min(w, h) * 0.35;
    this.bpm = bpm;
    this.beatInterval = 60 / bpm;
    this.noteInterval = this.beatInterval;
    this.baseInterval = this.noteInterval;
    this.scrollDuration = isTutorial ? 1.5 : 1.2;

    this.notes = [];
    this.combo = 0;
    this.maxCombo = 0;
    this.score = 0;
    this.perfectCount = 0;
    this.goodCount = 0;
    this.missCount = 0;
    this.totalNotes = 0;
    this.noteTimer = 0;
    this.clock = 0;
    this.inkSplashes = [];
    this.hitParticles = [];
    this.lastResult = null;
    this.lastResultTimer = 0;
    this.totalSpawned = 0;
    this.tutorial = isTutorial;
    this.tutorialHint = '';

    this.isPlaying = true;
  }

  /** 计算方向对应的起始/结束坐标 */
  _getDirPos(dir, progress) {
    const d = DIRS.find(dd => dd.id === dir);
    if (!d) return { x: 0, y: 0 };

    // 起始位置：屏幕边缘外 + 偏移
    const edgeDist = Math.max(this.screenW, this.screenH) * 0.6;
    const margin = 30;

    let sx, sy, ex, ey;
    switch (dir) {
      case 'W': // 从左边射入
        sx = -margin; sy = this.mapCY;
        ex = this.mapCX - this.mapR; ey = this.mapCY;
        break;
      case 'E': // 从右边射入
        sx = this.screenW + margin; sy = this.mapCY;
        ex = this.mapCX + this.mapR; ey = this.mapCY;
        break;
      case 'N': // 从上面射入
        sx = this.mapCX; sy = -margin;
        ex = this.mapCX; ey = this.mapCY - this.mapR;
        break;
      case 'S': // 从下面射入
        sx = this.mapCX; sy = this.screenH + margin;
        ex = this.mapCX; ey = this.mapCY + this.mapR;
        break;
    }

    return {
      x: sx + (ex - sx) * progress,
      y: sy + (ey - sy) * progress,
    };
  }

  update(dt) {
    if (!this.isPlaying) return;
    this.clock += dt;
    this.noteTimer += dt;

    if (this.noteTimer >= this.noteInterval) {
      this.noteTimer -= this.noteInterval;
      this._spawnNote();
    }

    for (let i = this.notes.length - 1; i >= 0; i--) {
      const n = this.notes[i];
      n.progress = (this.clock - n.spawnTime) / this.scrollDuration;
      const pos = this._getDirPos(n.dir, Math.min(1, n.progress));
      n.x = pos.x; n.y = pos.y;

      if (!n.hit && n.progress > 1.3) {
        n.hit = true; n.result = 'miss';
        this.combo = 0; this.missCount++; this.totalNotes++;
        // Miss 墨迹溅射（暗色）
        this._addSplash(n.x, n.y, 'rgba(100,100,100,0.4)', 12);
      }
      if (n.progress > 1.5) this.notes.splice(i, 1);
    }

    // 粒子更新
    for (let i = this.hitParticles.length - 1; i >= 0; i--) {
      const p = this.hitParticles[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.03; p.life -= p.decay;
      if (p.life <= 0) this.hitParticles.splice(i, 1);
    }

    // 墨迹淡化
    for (let i = this.inkSplashes.length - 1; i >= 0; i--) {
      this.inkSplashes[i].life -= 0.015;
      if (this.inkSplashes[i].life <= 0) this.inkSplashes.splice(i, 1);
    }

    if (this.lastResultTimer > 0) this.lastResultTimer--;

    // 引导
    if (this.tutorial && this.totalSpawned <= 8) {
      const nextNote = this.notes.find(n => !n.hit);
      if (nextNote) {
        const d = DIRS.find(dd => dd.id === nextNote.dir);
        this.tutorialHint = `${d.label}  按 ${d.key}`;
      } else {
        this.tutorialHint = '准备...';
      }
    } else {
      this.tutorialHint = '';
      this.tutorial = false;
    }
  }

  _spawnNote() {
    // 避免连续同方向
    let dir;
    do {
      dir = DIRS[Math.floor(Math.random() * 4)].id;
    } while (this.notes.length > 0 && this.notes[this.notes.length-1].dir === dir && Math.random() < 0.6);

    this.totalSpawned++;
    const startPos = this._getDirPos(dir, 0);
    this.notes.push({
      id: this.noteId++, dir,
      spawnTime: this.clock,
      hitTime: this.clock + this.scrollDuration,
      x: startPos.x, y: startPos.y,
      progress: 0, hit: false,
    });
  }

  /** 玩家按键判定 */
  hit(dir) {
    const now = this.clock;
    let nearest = null, nearestDist = Infinity;
    for (const n of this.notes) {
      if (n.hit || n.dir !== dir) continue;
      const d = Math.abs(now - n.hitTime) * 1000;
      if (d < nearestDist) { nearestDist = d; nearest = n; }
    }

    if (!nearest || nearestDist > this.goodWindow) {
      return { result: 'miss', score: 0, empty: true, dir };
    }

    nearest.hit = true;
    let result, score;
    if (nearestDist <= this.perfectWindow) {
      result = 'perfect'; score = 100 + this.combo * 10;
      this.perfectCount++;
    } else {
      result = 'good'; score = 50 + this.combo * 5;
      this.goodCount++;
    }

    this.combo++; this.totalNotes++; this.score += score;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;

    // 墨箭命中特效
    const dColor = DIRS.find(dd => dd.id === dir);
    const hitPos = this._getDirPos(dir, 1);
    this._addSplash(hitPos.x, hitPos.y, dColor.color, result === 'perfect' ? 25 : 15);

    // 粒子
    for (let i = 0; i < (result === 'perfect' ? 12 : 6); i++) {
      const a = Math.random() * Math.PI * 2;
      this.hitParticles.push({
        x: hitPos.x, y: hitPos.y,
        vx: Math.cos(a)*(1+Math.random()*4), vy: Math.sin(a)*(1+Math.random()*4),
        life: 1, decay: 0.015+Math.random()*0.02, size: 3+Math.random()*5,
        color: dColor.color,
      });
    }

    this.lastResult = { result, combo: this.combo, score, dir };
    this.lastResultTimer = 25;
    return { result, combo: this.combo, score, dir };
  }

  _addSplash(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      this.inkSplashes.push({
        x, y, color,
        dx: (Math.random() - 0.5) * 40,
        dy: (Math.random() - 0.5) * 40,
        size: 3 + Math.random() * 12,
        life: 1,
      });
    }
  }

  speedUp() {
    this.noteInterval = Math.max(this.baseInterval * 0.5, this.noteInterval * 0.93);
  }

  /** ===== 绘制 ===== */
  draw(ctx) {
    if (!this.isPlaying) return;

    // 方向标签（固定在四角/四边）
    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    DIRS.forEach(d => {
      ctx.fillStyle = d.color;
      switch (d.id) {
        case 'W': ctx.fillText('◀ D 西进', 40, this.mapCY); break;
        case 'E': ctx.fillText('东拓 K ▶', this.screenW - 40, this.mapCY); break;
        case 'N': ctx.fillText('▲ F 北伐', this.mapCX, 30); break;
        case 'S': ctx.fillText('南征 J ▼', this.mapCX, this.screenH - 30); break;
      }
    });
    ctx.restore();

    // 墨迹溅射
    this.inkSplashes.forEach(s => {
      ctx.save();
      ctx.globalAlpha = s.life * 0.6;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x + s.dx * (1 - s.life), s.y + s.dy * (1 - s.life), s.size * s.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 飞行中的墨箭
    this.notes.forEach(n => {
      if (n.hit) return;
      const p = n.progress;
      if (p < 0 || p > 1.3) return;
      const alpha = Math.min(1, p * 3, (1.3 - p) * 4);
      const dirInfo = DIRS.find(d => d.id === n.dir);
      const angle = dirInfo.angle;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(n.x, n.y);
      ctx.rotate(angle);

      // 墨箭主体——水滴形
      ctx.fillStyle = dirInfo.color;
      ctx.shadowColor = dirInfo.color;
      ctx.shadowBlur = 15;

      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.quadraticCurveTo(6, -7, -10, -5);
      ctx.quadraticCurveTo(-4, 0, -10, 5);
      ctx.quadraticCurveTo(6, 7, 18, 0);
      ctx.closePath();
      ctx.fill();

      // 墨迹拖尾
      ctx.shadowBlur = 0;
      for (let t = 1; t <= 4; t++) {
        const tp = t * 0.15;
        if (p < tp) break;
        ctx.globalAlpha = alpha * 0.1 * (1 - t * 0.15);
        ctx.fillStyle = dirInfo.color;
        ctx.beginPath();
        ctx.arc(-8 - t * 10, (Math.random() - 0.5) * 4, 4 - t * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });

    // 粒子
    this.hitParticles.forEach(p => {
      if (p.life <= 0) return;
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 判定结果
    if (this.lastResult && this.lastResultTimer > 0) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const r = this.lastResult;
      const dirInfo = DIRS.find(d => d.id === r.dir);
      const style = r.result === 'perfect'
        ? { c: '#FFD740', t: 'PERFECT!', s: 26 }
        : r.result === 'good'
        ? { c: '#69F0AE', t: 'GOOD', s: 22 }
        : { c: '#ef5350', t: 'MISS', s: 18 };
      ctx.fillStyle = style.c;
      ctx.font = `bold ${style.s}px sans-serif`;
      ctx.shadowColor = style.c;
      ctx.shadowBlur = 15;
      const labelY = this.screenH * 0.12;
      ctx.fillText(style.t, this.screenW / 2, labelY);
      if (r.result !== 'miss' && dirInfo) {
        ctx.font = 'bold 14px sans-serif';
        ctx.fillStyle = dirInfo.color;
        ctx.shadowBlur = 8;
        ctx.fillText(dirInfo.label, this.screenW / 2, labelY + 26);
      }
      ctx.restore();
    }

    // 连击
    if (this.combo >= 2) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFD740';
      ctx.font = `bold ${Math.floor(20 + 2 * Math.sin(this.clock * 16))}px sans-serif`;
      ctx.shadowColor = '#FFD740';
      ctx.shadowBlur = 12;
      ctx.fillText(`🔥 ${this.combo} COMBO`, this.screenW / 2, this.screenH * 0.18);
      ctx.restore();
    }

    // 引导
    if (this.tutorial && this.tutorialHint) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(0, 0, this.screenW, this.screenH);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFF';
      ctx.font = `bold ${Math.floor(this.screenW * 0.05)}px sans-serif`;
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 10;

      const nextNote = this.notes.find(n => !n.hit);
      if (nextNote) {
        const d = DIRS.find(dd => dd.id === nextNote.dir);
        ctx.fillStyle = d.color;
        ctx.fillText(`${d.label}  [${d.key}]`, this.screenW / 2, this.screenH * 0.25);
      }
      ctx.shadowBlur = 0;
      ctx.font = '14px sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillText('等待墨箭飞入 → 按对应键命中！', this.screenW / 2, this.screenH * 0.32);
      ctx.restore();
    }
  }
}
