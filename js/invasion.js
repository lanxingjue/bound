/**
 * 入侵系统 — 边界攻防模拟
 */
export class InvasionManager {
  constructor() {
    this.waves = [];
    this.waveCount = 0;
    this.spawnTimer = 0;
    this.spawnInterval = 20;
    this.invasionSpeed = 0.3;
    this.isActive = false;
  }

  start(config) {
    this.waves = []; this.waveCount = 0; this.spawnTimer = 0;
    this.spawnInterval = config.spawnInterval || 20;
    this.invasionSpeed = config.invasionSpeed || 0.3;
    this.isActive = true;
  }

  stop() { this.isActive = false; this.waves = []; }

  update(dt, map) {
    if (!this.isActive) return;
    this.spawnTimer += dt;
    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTimer = 0;
      this._spawnWave(map);
    }
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.progress += this.invasionSpeed * dt;
      // 入侵箭头沿攻击方向移动
      if (w.target) {
        w.fx += (w.target.cx - w.fx) * 0.02;
        w.fy += (w.target.cy - w.fy) * 0.02;
      }
      if (w.progress >= 1 && w.target) {
        if (w.target.state === 'player') w.target.lose();
        this.waves.splice(i, 1);
      }
    }
  }

  _spawnWave(map) {
    const targets = (map.regionList || []).filter(t =>
      t.state === 'player' && t.neighbors.some(n => n.state !== 'player')
    );
    if (targets.length === 0) return;
    const target = targets[Math.floor(Math.random() * targets.length)];
    this.waveCount++;
    this.waves.push({
      id: this.waveCount, target, progress: 0, active: true,
      fx: target.cx, fy: target.cy - 40,
    });
  }

  defendAt(territory, strength) {
    for (const w of this.waves) {
      if (w.target === territory) {
        w.progress -= strength * 0.4;
        if (w.progress <= 0) { w.active = false; return true; }
        return true;
      }
    }
    return false;
  }

  draw(ctx) {
    if (!this.isActive) return;
    this.waves.forEach(w => {
      if (!w.active || !w.target) return;
      const t = w.target;
      const pct = Math.min(1, w.progress);

      // 红色入侵箭头（从边界逼近）
      const dist = 30 * (1 - pct);
      const ax = t.cx;
      const ay = t.cy - t.cy * 0.15 - dist - t.cx * 0.02;

      ctx.save();
      ctx.globalAlpha = 0.4 + 0.6 * pct;
      ctx.fillStyle = '#e53935';
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // 多个箭头表示入侵声势
      ctx.fillText('⚔', ax - 10, ay);
      ctx.fillText('⚔', ax + 10, ay + 5);
      ctx.fillText('⚔', ax, ay - 8);

      // 进度条
      const barW = 30, barH = 3;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(ax - barW / 2, ay + 12, barW, barH);
      ctx.fillStyle = '#e53935';
      ctx.fillRect(ax - barW / 2, ay + 12, barW * pct, barH);
      ctx.restore();
    });
  }
}
