/**
 * 中国地图 — 34个省级行政区各自独立
 * 数据来源: https://geojson.cn (CC BY 4.0)
 */

const COLORS = {
  player:  { stroke: '#5C6BC0' },
  neutral: { stroke: '#A1887F' },
};

/** 省份HP（按面积/重要性分级） */
const PROVINCE_HP = {
  // 巨型 10HP
  '新疆':10,'内蒙古':10,'西藏':10,'四川':10,
  // 大型 8HP
  '黑龙江':8,'甘肃':8,'青海':8,'云南':8,
  '湖南':8,'湖北':8,'广东':8,'山东':8,'河南':8,
  // 中型 5HP
  '河北':5,'山西':5,'辽宁':5,'吉林':5,
  '江苏':5,'浙江':5,'安徽':5,'福建':5,'江西':5,
  '广西':5,'贵州':5,'陕西':5,
  // 小型 3HP
  '北京':3,'天津':3,'重庆':3,'海南':3,'宁夏':3,'台湾':3,
  // 微型 2HP
  '上海':2,'香港':2,
};

/** 起始省份 */
const START_PROVINCE = '陕西';

/** 省份映射（用于在setupLevel中查找） */
const PROVINCE_LIST = Object.keys(PROVINCE_HP);

function lngLatToXY(lng, lat, mx, my, sx, sy) {
  return { x: mx + (lng - 73.5) * sx, y: my + (53.6 - lat) * sy };
}

function drawPolygon(ctx, pts) {
  ctx.beginPath();
  pts.forEach((p, i) => { i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); });
  ctx.closePath();
}

function pointInPolygon(px, py, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x, yi = polygon[i].y;
    const xj = polygon[j].x, yj = polygon[j].y;
    if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function geomToScreen(geometry, mx, my, sx, sy) {
  const polys = [];
  const proc = (coords) => coords[0].map(([lng, lat]) => lngLatToXY(lng, lat, mx, my, sx, sy));
  if (geometry.type === 'Polygon') polys.push(proc(geometry.coordinates));
  else if (geometry.type === 'MultiPolygon') geometry.coordinates.forEach(r => polys.push(proc(r)));
  return polys;
}

export class ChinaMap {
  constructor() {
    this.provinces = [];       // { name, polys, cx, cy, state, hp, maxHp, neighbors, ... }
    this.provinceMap = {};     // name → province object
    this.mapX = 0; this.mapY = 0; this.mapW = 0; this.mapH = 0;
    this.loaded = false;
  }

  async load(screenW, screenH) {
    let data;
    try {
      const resp = await fetch('/china.geojson');
      data = await resp.json();
    } catch {
      console.error('[地图] 加载失败');
      this.loaded = false; return false;
    }
    if (!data || !data.features) { this.loaded = false; return false; }

    // 投影
    // 地图：顶部在题目栏下方(y=96)，底部到选项上方(h-120)
    const lngSpan = 135 - 73.5, latSpan = 53.6 - 18;
    const availW = screenW * 0.90;
    const availH = screenH - 216; // 96(顶部) + 120(底部选项区)
    const scale = Math.min(availW / lngSpan, availH / latSpan);
    this.mapW = lngSpan * scale; this.mapH = latSpan * scale;
    this.mapX = (screenW - this.mapW) / 2;
    this.mapY = 96; // 题目栏正下方，不遮挡
    const sx = scale, sy = scale, mx = this.mapX, my = this.mapY;

    // 构建省份
    this.provinces = [];
    this.provinceMap = {};

    data.features.forEach(f => {
      const name = f.properties.name;
      if (!PROVINCE_HP[name]) return; // 跳过非省级（如十段线）
      if (name === '澳门') return; // 太小了忽略

      const polys = geomToScreen(f.geometry, mx, my, sx, sy);
      if (polys.length === 0) return;

      // 计算中心点
      let cx = 0, cy = 0, count = 0;
      polys.forEach(poly => { poly.forEach(pt => { cx += pt.x; cy += pt.y; count++; }); });
      cx /= count; cy /= count;

      const maxHp = PROVINCE_HP[name] || 3;
      const p = {
        name, polys, cx, cy,
        state: 'neutral',
        hp: maxHp, maxHp,
        neighbors: [],
        conquerAnim: 0, hitFlash: 0, underAttack: 0, glow: 0,
        pulse: Math.random() * 6.28,
        attackOrigin: null, spreadDistance: 0,
      };
      this.provinces.push(p);
      this.provinceMap[name] = p;
    });

    // 计算邻居（按质心距离取最近的5个）
    for (let i = 0; i < this.provinces.length; i++) {
      const a = this.provinces[i];
      const dists = this.provinces
        .map((b, j) => ({ idx: j, dist: Math.hypot(b.cx - a.cx, b.cy - a.cy) }))
        .filter(d => d.dist > 0)
        .sort((x, y) => x.dist - y.dist)
        .slice(0, 6); // 取6个最近
      a.neighbors = dists.map(d => this.provinces[d.idx]);
    }

    this.loaded = true;
    console.log(`[地图] ${this.provinces.length} 个省级行政区加载完成`);
    return true;
  }

  setupLevel(config) {
    this.provinces.forEach(p => {
      p.state = 'neutral'; p.conquerAnim = 0; p.hitFlash = 0; p.glow = 0; p.underAttack = 0;
      p.hp = p.maxHp;
    });
    const start = config.startProvince || START_PROVINCE;
    const sp = this.provinceMap[start];
    if (sp) { sp.state = 'player'; sp.conquerAnim = 1; }
  }

  getPlayerCount() { return this.provinces.filter(p => p.state === 'player').length; }
  getNeutralCount() { return this.provinces.filter(p => p.state === 'neutral').length; }

  /** 获取可扩张的相邻省份 */
  /** 获取点击坐标对应的省份 */
  getProvinceAt(px, py) {
    for (let i = this.provinces.length - 1; i >= 0; i--) {
      const p = this.provinces[i];
      for (const poly of p.polys) {
        if (pointInPolygon(px, py, poly)) return p;
      }
    }
    return null;
  }

  getExpandableProvinces() {
    return this.provinces.filter(p =>
      p.state === 'neutral' && p.neighbors.some(n => n.state === 'player')
    );
  }

  updateAll(dt) {
    this.provinces.forEach(p => {
      p.pulse += dt * 2;
      if (p.conquerAnim > 0 && p.conquerAnim < 1) p.conquerAnim = Math.min(1, p.conquerAnim + dt * 1.8);
      if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt * 4);
      if (p.underAttack > 0) p.underAttack = Math.max(0, p.underAttack - dt * 3);
    });
  }

  /** ===== 绘制 ===== */
  draw(ctx) {
    if (!this.loaded) return;

    // 先画所有省份底色
    this.provinces.forEach(p => this._drawProvince(ctx, p));

    // 再画所有边框（确保边界在最上层）
    this.provinces.forEach(p => {
      const pal = p.state === 'player' ? COLORS.player : COLORS.neutral;
      p.polys.forEach(poly => {
        drawPolygon(ctx, poly);
        ctx.strokeStyle = pal.stroke;
        ctx.lineWidth = p.state === 'player' ? 2 : 1.2;
        ctx.stroke();
      });
    });

    // 名称
    this.provinces.forEach(p => this._drawLabel(ctx, p));
  }

  _drawProvince(ctx, p) {
    const isSpreading = p.state === 'player' && p.conquerAnim > 0 && p.conquerAnim < 1 && p.attackOrigin;

    p.polys.forEach(poly => {
      if (isSpreading) {
        // 渗透模式
        drawPolygon(ctx, poly);
        ctx.fillStyle = '#D7CCC8';
        ctx.fill();

        ctx.save();
        drawPolygon(ctx, poly);
        ctx.clip();

        const maxR = p.spreadDistance ? p.spreadDistance * 1.6 : 120;
        const curR = maxR * p.conquerAnim;
        const grad = ctx.createRadialGradient(p.attackOrigin.x, p.attackOrigin.y, 0, p.attackOrigin.x, p.attackOrigin.y, curR);
        grad.addColorStop(0, '#3949AB'); grad.addColorStop(0.7, '#1a237e');
        grad.addColorStop(0.85, '#283593'); grad.addColorStop(0.92, 'rgba(26,35,126,0.6)');
        grad.addColorStop(1, 'rgba(26,35,126,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(p.attackOrigin.x - curR, p.attackOrigin.y - curR, curR * 2, curR * 2);
        ctx.restore();
      } else {
        // 普通填充
        drawPolygon(ctx, poly);
        if (p.state === 'player') {
          const grad = ctx.createRadialGradient(p.cx, p.cy, 0, p.cx, p.cy, 80);
          grad.addColorStop(0, '#3949AB'); grad.addColorStop(0.5, '#1a237e'); grad.addColorStop(1, '#0d1137');
          ctx.fillStyle = grad;
        } else {
          ctx.fillStyle = '#E8E0D0';
        }
        ctx.fill();
      }
    });

    // 闪白
    if (p.hitFlash > 0) {
      p.polys.forEach(poly => {
        drawPolygon(ctx, poly);
        ctx.fillStyle = `rgba(255,255,255,${p.hitFlash * 0.3})`;
        ctx.fill();
      });
    }

    // 被攻击高亮
    if (p.underAttack > 0) {
      p.polys.forEach(poly => {
        drawPolygon(ctx, poly);
        ctx.strokeStyle = `rgba(255,255,255,${p.underAttack * 0.5})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      });
    }

    // 可扩张光晕（仅非玩家且有玩家邻居）
    if (p.state === 'neutral' && p.neighbors.some(n => n.state === 'player')) {
      p.polys.forEach(poly => {
        ctx.save();
        ctx.shadowColor = '#42A5F5';
        ctx.shadowBlur = 8 + 4 * Math.sin(p.pulse);
        drawPolygon(ctx, poly);
        ctx.fillStyle = 'transparent';
        ctx.fill();
        ctx.restore();
      });
    }
  }

  _drawLabel(ctx, p) {
    const s = p.name.length <= 2 ? 14 : 11;
    ctx.fillStyle = p.state === 'player' ? 'rgba(255,255,255,0.9)' : 'rgba(62,39,35,0.6)';
    ctx.font = `bold ${s}px "PingFang SC",sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(p.name, p.cx, p.cy);

    // HP条（非玩家）
    if (p.state !== 'player') {
      const bw = Math.min(30, p.cx * 0.1), bh = 3;
      const bx = p.cx - bw / 2, by = p.cy + 14;
      const pct = p.hp / p.maxHp;
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = pct > 0.5 ? '#FFC107' : '#e53935';
      ctx.fillRect(bx, by, bw * pct, bh);
    }
  }

  drawBackground(ctx, w, h) {
    ctx.fillStyle = '#F5E6C8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(62,39,35,0.06)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      const baseY = h * 0.88 + i * 8;
      ctx.moveTo(0, baseY + 10);
      for (let x = 0; x <= w; x += 12) {
        ctx.lineTo(x, baseY + 10 * Math.sin(x * 0.012 + i * 1.5) + 6 * Math.sin(x * 0.03 + i * 2));
      }
      ctx.stroke();
    }
  }
}
