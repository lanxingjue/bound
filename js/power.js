/**
 * 力量系统 — 上限/消耗/恢复
 */
export class PowerSystem {
  constructor() {
    this.maxPower = 100;
    this.currentPower = 100;
    this.baseRecovery = 5;     // 基础恢复/秒
    this.recoveryRate = 5;     // 当前恢复/秒（含加成）
    this.expandCost = 0;       // 扩张消耗/秒（离散模型，release 时一性扣）
    this.defenseCost = 0;      // 防御消耗/秒（离散模型，release 时扣）
    this.restBonus = 2.0;      // 蓄力时恢复倍率
    this.isResting = false;    // 是否在蓄力
    this.mode = 'idle';        // idle | expand | defend | rest

    // 领土加成
    this.totalCapBonus = 0;    // 累计上限加成(百分比)
    this.totalRecBonus = 0;    // 累计恢复加成(百分比)
  }

  /** 重置 */
  reset() {
    this.maxPower = 100;
    this.currentPower = 100;
    this.totalCapBonus = 0;
    this.totalRecBonus = 0;
    this._recalc();
  }

  /** 添加领土加成 */
  addTerritoryBonus(capBonus, recBonus) {
    this.totalCapBonus += capBonus;
    this.totalRecBonus += recBonus;
    this._recalc();
  }

  _recalc() {
    this.maxPower = Math.floor(100 * (1 + this.totalCapBonus / 100));
    this.recoveryRate = this.baseRecovery * (1 + this.totalRecBonus / 100);
    this.currentPower = Math.min(this.currentPower, this.maxPower);
  }

  /** 设置手势模式 */
  setMode(mode) {
    this.mode = mode;
    this.isResting = (mode === 'rest');
  }

  /** 每帧更新 (dt = 秒) */
  update(dt) {
    if (this.mode === 'expand') {
      this.currentPower -= this.expandCost * dt;
    } else if (this.mode === 'defend') {
      this.currentPower -= this.defenseCost * dt;
    } else if (this.mode === 'rest') {
      this.currentPower += this.recoveryRate * this.restBonus * dt;
    } else {
      // idle
      this.currentPower += this.recoveryRate * dt;
    }

    this.currentPower = Math.max(0, Math.min(this.maxPower, this.currentPower));
  }

  /** 是否有足够力量 */
  hasPower() {
    return this.currentPower > 0;
  }

  /** 力量百分比 */
  getPercent() {
    return this.currentPower / this.maxPower;
  }

  /** 是否可以扩张（一次消耗5点力量） */
  canExpand() {
    return this.currentPower >= 5;
  }

  /** 消耗力量扩张 */
  consumeExpand() {
    this.currentPower = Math.max(0, this.currentPower - 5);
  }
}
