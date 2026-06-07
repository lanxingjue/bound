/**
 * 关卡配置 — 节奏攻防
 */
export const LEVELS = [null,
  {
    id: 1, name: '初入关中', era: '秦末',
    playerTerritories: ['guanzhong'],
    enemyTerritories: [],
    winCondition: { type: 'unify', count: 4 },
    startPower: 100,
  },
  {
    id: 2, name: '问鼎中原', era: '汉初',
    playerTerritories: ['guanzhong', 'hedong'],
    enemyTerritories: [],
    winCondition: { type: 'unify', count: 8 },
    startPower: 120,
  },
  {
    id: 3, name: '北境烽烟', era: '汉初',
    playerTerritories: ['guanzhong', 'hedong', 'henan'],
    enemyTerritories: ['youyan', 'liaodong'],
    winCondition: { type: 'unify', count: 12 },
    startPower: 100,
  },
];
export function getLevel(id) { return LEVELS[id] || null; }
