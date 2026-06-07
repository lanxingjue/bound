/**
 * 强反馈特效系统 — 占领爆炸 / 击退冲击 / 屏幕震动 / 飘分
 */
export class Effects {
  constructor() {
    this.particles = [];
    this.floats = [];
    this.screenShake = 0;
    this.screenFlash = 0;
    this.conquerRings = []; // 扩张波纹
  }

  /** 占领爆炸：金色粒子 + 白闪 + 震动 */
  conquerBoom(x, y) {
    this.screenShake = 6;
    this.screenFlash = 0.6;
    // 金色粒子
    for (let i = 0; i < 30; i++) {
      const a = (Math.PI * 2 * i) / 30 + Math.random() * 0.2;
      const spd = 2 + Math.random() * 5;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 1,
        decay: 0.015 + Math.random() * 0.015,
        size: 3 + Math.random() * 4,
        color: ['#FFD740','#FFE082','#FFFFFF','#FFA000'][Math.floor(Math.random()*4)],
        gravity: 0.03,
      });
    }
    // 蓝色彩带
    for (let i = 0; i < 15; i++) {
      const a = (Math.PI * 2 * i) / 15;
      const spd = 1 + Math.random() * 3;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 2,
        life: 1,
        decay: 0.01 + Math.random() * 0.02,
        size: 2 + Math.random() * 3,
        color: ['#3949AB','#5C6BC0','#7986CB'][Math.floor(Math.random()*3)],
        gravity: 0.02,
      });
    }
    // 扩张波纹
    this.conquerRings.push({ x, y, radius: 5, maxRadius: 60, life: 1 });
  }

  /** 击退入侵：红色冲击波 */
  defendBoom(x, y) {
    this.screenShake = 4;
    this.screenFlash = 0.4;
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 4;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 1,
        decay: 0.02 + Math.random() * 0.02,
        size: 3 + Math.random() * 4,
        color: ['#e53935','#ef5350','#ff8a80','#FFFFFF'][Math.floor(Math.random()*4)],
        gravity: 0.02,
      });
    }
    this.conquerRings.push({ x, y, radius: 5, maxRadius: 45, life: 1, color: '#e53935' });
  }

  /** 飘分文字 */
  floatText(x, y, text, color = '#FFD740', size = 24) {
    this.floats.push({ x, y, text, color, size, life: 1, vy: -1.5 });
  }

  /** 更新 */
  update(dt) {
    // 粒子
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.97;
      p.vy *= 0.97;
      p.life -= p.decay;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    // 飘字
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.y += f.vy;
      f.vy *= 0.96;
      f.life -= 0.02;
      if (f.life <= 0) this.floats.splice(i, 1);
    }
    // 波纹
    for (let i = this.conquerRings.length - 1; i >= 0; i--) {
      const r = this.conquerRings[i];
      r.radius += dt * 80;
      r.life = Math.max(0, 1 - r.radius / r.maxRadius);
      if (r.life <= 0) this.conquerRings.splice(i, 1);
    }
    // 震动衰减
    if (this.screenShake > 0) this.screenShake *= 0.88;
    if (this.screenShake < 0.5) this.screenShake = 0;
    // 闪光衰减
    if (this.screenFlash > 0) this.screenFlash *= 0.9;
    if (this.screenFlash < 0.01) this.screenFlash = 0;
  }

  /** 绘制 */
  draw(ctx) {
    ctx.save();

    // 屏幕震动
    if (this.screenShake > 0.5) {
      const sx = (Math.random() - 0.5) * this.screenShake * 2;
      const sy = (Math.random() - 0.5) * this.screenShake * 2;
      ctx.translate(sx, sy);
    }

    // 全屏闪光
    if (this.screenFlash > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${this.screenFlash * 0.35})`;
      ctx.fillRect(-10, -10, 2000, 2000);
    }

    // 粒子
    this.particles.forEach(p => {
      if (p.life <= 0) return;
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;

    // 波纹
    this.conquerRings.forEach(r => {
      ctx.strokeStyle = r.color || '#FFD740';
      ctx.lineWidth = 2 * r.life;
      ctx.globalAlpha = r.life * 0.6;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // 飘字
    this.floats.forEach(f => {
      if (f.life <= 0) return;
      ctx.globalAlpha = f.life;
      ctx.fillStyle = f.color;
      ctx.font = `bold ${Math.floor(f.size * (0.5 + 0.5 * f.life))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 4;
      ctx.fillText(f.text, f.x, f.y);
    });
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  clear() {
    this.particles = [];
    this.floats = [];
    this.conquerRings = [];
    this.screenShake = 0;
    this.screenFlash = 0;
  }
}
