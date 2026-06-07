/**
 * 题库加载器 — 支持外部 JSON 模板 + 内置默认题
 */

// 内置默认题（小学一年级：数学/拼音/认字/古诗/英语）
const DEFAULT_QUESTIONS = [
  { type: 'math', question: '3 + 5 = ?', choices: ['6','7','8','9'], answer: 2 },
  { type: 'math', question: '7 + 2 = ?', choices: ['8','9','10','11'], answer: 1 },
  { type: 'math', question: '4 + 6 = ?', choices: ['8','9','10','11'], answer: 2 },
  { type: 'math', question: '8 + 5 = ?', choices: ['11','12','13','14'], answer: 2 },
  { type: 'math', question: '9 + 9 = ?', choices: ['16','17','18','19'], answer: 2 },
  { type: 'math', question: '10 - 3 = ?', choices: ['5','6','7','8'], answer: 2 },
  { type: 'math', question: '12 - 5 = ?', choices: ['5','6','7','8'], answer: 2 },
  { type: 'math', question: '15 - 8 = ?', choices: ['6','7','8','9'], answer: 1 },
  { type: 'math', question: '6 + 7 = ?', choices: ['11','12','13','14'], answer: 2 },
  { type: 'math', question: '20 - 9 = ?', choices: ['9','10','11','12'], answer: 2 },
  { type: 'math', question: '5 + 8 = ?', choices: ['12','13','14','15'], answer: 1 },
  { type: 'math', question: '3 + 9 = ?', choices: ['11','12','13','14'], answer: 1 },
  { type: 'math', question: '14 - 6 = ?', choices: ['6','7','8','9'], answer: 2 },
  { type: 'math', question: '11 - 4 = ?', choices: ['5','6','7','8'], answer: 2 },
  { type: 'math', question: '7 + 8 = ?', choices: ['13','14','15','16'], answer: 2 },
  { type: 'math', question: '9 + 3 = ?', choices: ['10','11','12','13'], answer: 2 },
  { type: 'math', question: '18 - 9 = ?', choices: ['7','8','9','10'], answer: 2 },
  { type: 'math', question: '6 + 9 = ?', choices: ['13','14','15','16'], answer: 2 },
  { type: 'math', question: '13 - 7 = ?', choices: ['4','5','6','7'], answer: 2 },
  { type: 'math', question: '4 + 9 = ?', choices: ['11','12','13','14'], answer: 2 },
  { type: 'math', question: '2 + 9 = ?', choices: ['10','11','12','13'], answer: 1 },
  { type: 'math', question: '16 - 8 = ?', choices: ['6','7','8','9'], answer: 2 },
  { type: 'math', question: '5 + 6 = ?', choices: ['10','11','12','13'], answer: 1 },
  { type: 'math', question: '8 + 8 = ?', choices: ['14','15','16','17'], answer: 2 },
  { type: 'math', question: '19 - 10 = ?', choices: ['7','8','9','10'], answer: 2 },
  { type: 'pinyin', question: '"妈" 的拼音是？', choices: ['mā','má','mǎ','mà'], answer: 0 },
  { type: 'pinyin', question: '"大" 的拼音是？', choices: ['dā','dá','dǎ','dà'], answer: 3 },
  { type: 'pinyin', question: '"花" 的拼音是？', choices: ['huā','huá','huǎ','huà'], answer: 0 },
  { type: 'pinyin', question: '"鸟" 的拼音是？', choices: ['niāo','niáo','niǎo','niào'], answer: 2 },
  { type: 'pinyin', question: '"山" 的拼音是？', choices: ['sān','sán','sǎn','shān'], answer: 3 },
  { type: 'pinyin', question: '"水" 的拼音是？', choices: ['suǐ','shuǐ','shǔi','shùi'], answer: 1 },
  { type: 'pinyin', question: '"天" 的拼音是？', choices: ['tiān','tián','tiǎn','tiàn'], answer: 0 },
  { type: 'pinyin', question: '"中" 的拼音是？', choices: ['zhōng','zhóng','zhǒng','zhòng'], answer: 0 },
  { type: 'pinyin', question: '"人" 的拼音是？', choices: ['rén','rěn','rèn','rēng'], answer: 0 },
  { type: 'pinyin', question: '"月" 的拼音是？', choices: ['yuē','yüè','yuè','yùe'], answer: 2 },
  { type: 'pinyin', question: '"风" 的拼音是？', choices: ['fēn','féng','fěng','fēng'], answer: 3 },
  { type: 'pinyin', question: '"云" 的拼音是？', choices: ['yún','yǔn','yùn','yūn'], answer: 0 },
  { type: 'pinyin', question: '"火" 的拼音是？', choices: ['hǔo','huǒ','hùo','huō'], answer: 1 },
  { type: 'pinyin', question: '"目" 的拼音是？', choices: ['mù','mú','mǔ','mū'], answer: 0 },
  { type: 'pinyin', question: '"口" 的拼音是？', choices: ['kōu','kóu','kǒu','kòu'], answer: 2 },
  { type: 'pinyin', question: '"手" 的拼音是？', choices: ['sǒu','shòu','shǒu','shōu'], answer: 2 },
  { type: 'character', question: '哪个字是 "太阳" 的意思？', choices: ['月','星','日','云'], answer: 2 },
  { type: 'character', question: '"上" 的反义词是？', choices: ['大','下','小','中'], answer: 1 },
  { type: 'character', question: '"左" 的反义词是？', choices: ['右','前','后','中'], answer: 0 },
  { type: 'character', question: '"多" 的反义词是？', choices: ['大','小','少','高'], answer: 2 },
  { type: 'character', question: '三个 "口" 是什么字？', choices: ['田','品','昌','晶'], answer: 1 },
  { type: 'character', question: '哪个字表示 "树木"？', choices: ['林','森','木','本'], answer: 2 },
  { type: 'character', question: '"明" 字由哪两个字组成？', choices: ['日+月','日+星','月+亮','日+天'], answer: 0 },
  { type: 'character', question: '"休" 字的意思是？', choices: ['休息','身体','修理','体育'], answer: 0 },
  { type: 'character', question: '哪个字是 "说话" 的意思？', choices: ['讲','听','看','写'], answer: 0 },
  { type: 'character', question: '"大" 加一点是什么字？', choices: ['太','天','夫','犬'], answer: 0 },
  { type: 'character', question: '"小" 加一横是什么字？', choices: ['少','不','下','木'], answer: 0 },
  { type: 'character', question: '哪个字是 "漂亮的花朵"？', choices: ['花','草','树','叶'], answer: 0 },
  { type: 'character', question: '哪个字表示 "站立"？', choices: ['坐','立','走','跑'], answer: 1 },
  { type: 'character', question: '"门" 里加 "口" 是什么字？', choices: ['间','问','闻','闪'], answer: 1 },
  { type: 'poem', question: '"床前明月光，" 下一句是？', choices: ['疑是地上霜','举头望明月','低头思故乡','处处闻啼鸟'], answer: 0 },
  { type: 'poem', question: '"举头望明月，" 下一句是？', choices: ['疑是地上霜','低头思故乡','处处闻啼鸟','春眠不觉晓'], answer: 1 },
  { type: 'poem', question: '"春眠不觉晓，" 下一句是？', choices: ['处处闻啼鸟','夜来风雨声','花落知多少','春风吹又生'], answer: 0 },
  { type: 'poem', question: '"锄禾日当午，" 下一句是？', choices: ['汗滴禾下土','谁知盘中餐','粒粒皆辛苦','春种一粒粟'], answer: 0 },
  { type: 'poem', question: '"白日依山尽，" 下一句是？', choices: ['黄河入海流','欲穷千里目','更上一层楼','春风不度玉门关'], answer: 0 },
  { type: 'poem', question: '"欲穷千里目，" 下一句是？', choices: ['黄河入海流','更上一层楼','春风不度玉门关','白云千载空悠悠'], answer: 1 },
  { type: 'poem', question: '"离离原上草，" 下一句是？', choices: ['一岁一枯荣','野火烧不尽','春风吹又生','远芳侵古道'], answer: 0 },
  { type: 'poem', question: '"好雨知时节，" 下一句是？', choices: ['当春乃发生','随风潜入夜','润物细无声','花重锦官城'], answer: 0 },
  { type: 'poem', question: '"两个黄鹂鸣翠柳，" 下一句是？', choices: ['一行白鹭上青天','窗含西岭千秋雪','门泊东吴万里船','处处闻啼鸟'], answer: 0 },
  { type: 'poem', question: '"小时不识月，" 下一句是？', choices: ['呼作白玉盘','又疑瑶台镜','飞在青云端','白毛浮绿水'], answer: 0 },
  { type: 'poem', question: '"鹅鹅鹅，" 下一句是？', choices: ['曲项向天歌','白毛浮绿水','红掌拨清波','春眠不觉晓'], answer: 0 },
  { type: 'poem', question: '"远看山有色，" 下一句是？', choices: ['近听水无声','春去花还在','人来鸟不惊','处处闻啼鸟'], answer: 0 },
  { type: 'english', question: '苹果 🍎', choices: ['apple','banana','orange','grape'], answer: 0 },
  { type: 'english', question: '香蕉 🍌', choices: ['apple','banana','orange','grape'], answer: 1 },
  { type: 'english', question: '猫 😺', choices: ['dog','cat','bird','fish'], answer: 1 },
  { type: 'english', question: '狗 🐕', choices: ['cat','bird','dog','frog'], answer: 2 },
  { type: 'english', question: '红色 🔴', choices: ['red','blue','green','yellow'], answer: 0 },
  { type: 'english', question: '蓝色 🔵', choices: ['red','blue','green','yellow'], answer: 1 },
  { type: 'english', question: '绿色 🟢', choices: ['red','blue','green','yellow'], answer: 2 },
  { type: 'english', question: '黄色 🟡', choices: ['red','blue','green','yellow'], answer: 3 },
  { type: 'english', question: '一 1️⃣', choices: ['one','two','three','four'], answer: 0 },
  { type: 'english', question: '二 2️⃣', choices: ['one','two','three','four'], answer: 1 },
  { type: 'english', question: '三 3️⃣', choices: ['one','two','three','four'], answer: 2 },
  { type: 'english', question: '鱼 🐟', choices: ['bird','cat','dog','fish'], answer: 3 },
  { type: 'english', question: '太阳 ☀️', choices: ['moon','star','sun','sky'], answer: 2 },
  { type: 'english', question: '快乐 😊', choices: ['sad','happy','angry','tired'], answer: 1 },
  { type: 'english', question: '大', choices: ['small','big','tall','short'], answer: 1 },
  { type: 'english', question: '小', choices: ['small','big','tall','short'], answer: 0 },
];

/** 加载题目 */
let loadedQuestions = null;
let currentCategory = '综合';

export async function loadQuestions(category) {
  loadedQuestions = null;
  currentCategory = category || '综合';

  // 文件名映射
  const fileMap = {
    '数学': 'questions-math.json',
    '拼音': 'questions-pinyin.json',
    '认字': 'questions-character.json',
    '古诗': 'questions-poems.json',
    '英语': 'questions-english.json',
  };

  const file = fileMap[category];
  if (file) {
    try {
      const resp = await fetch('/' + file);
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.questions && data.questions.length > 0) {
          loadedQuestions = data.questions.map((q, i) => ({
            type: q.category || category,
            question: q.question,
            choices: q.choices,
            answer: q.answer,
            id: q.id || i + 1,
          }));
          console.log(`[题库] 加载「${category}」 ${loadedQuestions.length} 题`);
          return;
        }
      }
    } catch {}
  }

  // 尝试加载自定义 my-questions.json
  try {
    const resp = await fetch('/my-questions.json');
    if (resp.ok) {
      const data = await resp.json();
      if (data && data.questions && data.questions.length > 0) {
        loadedQuestions = data.questions.map((q, i) => ({
          type: q.category || 'custom',
          question: q.question,
          choices: q.choices,
          answer: q.answer,
          id: q.id || i + 1,
        }));
        console.log(`[题库] 加载自定义题目 ${loadedQuestions.length} 题`);
        return;
      }
    }
  } catch {}

  // 回退到内置默认题
  loadedQuestions = null;
  currentCategory = '综合';
  console.log(`[题库] 使用内置默认题 ${DEFAULT_QUESTIONS.length} 题`);
}

export function getCurrentCategory() { return currentCategory; }

/** 获取乱序题目列表 */
export function getShuffledQuestions() {
  const source = loadedQuestions || DEFAULT_QUESTIONS;
  const qs = [...source];
  for (let i = qs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [qs[i], qs[j]] = [qs[j], qs[i]];
  }
  return qs;
}
