// 从 aoe2techtree 仓库生成精简的文明数据 data/civdata.json
// 用法: node build/generate.js  (需先在上级目录 clone aoe2techtree 到 _aoe2techtree_src)
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '..', '..', '_aoe2techtree_src');
const OUT = path.resolve(__dirname, '..', 'data');

const data = JSON.parse(fs.readFileSync(path.join(SRC, 'data/data.json'), 'utf-8'));
const zh = JSON.parse(fs.readFileSync(path.join(SRC, 'data/locales/zh/strings.json'), 'utf-8'));
const en = JSON.parse(fs.readFileSync(path.join(SRC, 'data/locales/en/strings.json'), 'utf-8'));

const U = data.data.Unit, T = data.data.Tech;
// 单位/建筑中文名 = LanguageNameId + 9000
function unitZh(id) {
  const u = U[id];
  if (!u) return null;
  const s = zh[String(+u.LanguageNameId + 9000)] || en[String(+u.LanguageNameId + 9000)] || u.internal_name;
  return s ? s.replace(/<br>\s*/g, '').trim() : u.internal_name;
}

// 军事概览：每条线只列单位 ID（按升级顺序），中文名一律从官方数据(zh+9000)取，绝不手敲，避免标错。
// fallback 仅用于官方数据缺名的极少数（如投石车 42 号没独立中文，用收起态名“巨型投石机”）。
const LINE_DEFS = [
  { key: 'archer',    cat: 'ranged', ids: [4, 24, 492] },
  { key: 'skirm',     cat: 'ranged', ids: [7, 6] },
  { key: 'cavarcher', cat: 'ranged', ids: [39, 474] },
  { key: 'handcannon',cat: 'ranged', ids: [5] },
  { key: 'knight',    cat: 'cav',    ids: [38, 283, 569] },
  { key: 'scout',     cat: 'cav',    ids: [448, 546, 441] },
  { key: 'camel',     cat: 'cav',    ids: [329, 330, 207] },
  { key: 'battleele', cat: 'cav',    ids: [1132, 1134] },
  { key: 'warele',    cat: 'cav',    ids: [239, 558] }, // 波斯特色
  { key: 'steppe',    cat: 'cav',    ids: [1370, 1372] },
  { key: 'infantry',  cat: 'inf',    ids: [74, 75, 77, 473, 567] },
  { key: 'spear',     cat: 'inf',    ids: [93, 358, 359] },
  { key: 'eagle',     cat: 'inf',    ids: [751, 753, 752] },
  { key: 'monk',      cat: 'sup',    ids: [125] },
  { key: 'mangonel',  cat: 'siege',  ids: [280, 550, 588] },
  { key: 'scorpion',  cat: 'siege',  ids: [279, 542] },
  { key: 'ram',       cat: 'siege',  ids: [1258, 422, 548] },
  { key: 'bbc',       cat: 'siege',  ids: [36] },
  { key: 'treb',      cat: 'siege',  ids: [42], fallback: { 42: '巨型投石机' } },
  { key: 'navy',      cat: 'navy',   ids: [539, 21, 442] },
];
// 把 ID 列表展开成 [[id, 官方中文名], ...]
function stageName(id, fb) { return (fb && fb[id]) || unitZh(id) || ('#' + id); }
const LINES = LINE_DEFS.map(L => ({
  key: L.key, cat: L.cat,
  label: stageName(L.ids[0], L.fallback),            // 线名 = 该线基础单位的官方名
  stages: L.ids.map(id => [id, stageName(id, L.fallback)]),
}));

// 关键科技（决定打法强弱，低分段最该知道的）
const KEYTECHS = [
  { id: 435, label: '血统', note: '骑兵+20HP' },
  { id: 39,  label: '畜牧', note: '骑兵+10%速度' },
  { id: 93,  label: '弹道学', note: '远程命中移动目标' },
  { id: 437, label: '拇指环', note: '弓手命中+精度' },
  { id: 436, label: '帕提亚战术', note: '骑射护甲' },
  { id: 47,  label: '化学', note: '火药/远程+1攻' },
  { id: 377, label: '攻城工程师', note: '攻城射程+伤害' },
  { id: 716, label: '补给', note: '民兵系食物-15' },
  { id: 322, label: '枪眼', note: '塔/城堡反步兵' },
  { id: 249, label: '手推车', note: '采集核心科技' },
];

function maxStage(civUnits, stages) {
  let best = -1;
  stages.forEach((s, i) => { if (civUnits.includes(s[0])) best = i; });
  return best;
}

const civsOut = {};
for (const [key, c] of Object.entries(data.civs)) {
  const name = zh[c.name_string_id] || key;
  const bonusHtml = zh[c.help_string_id] || '';
  // 文明类型 = 加成文本第一行（如“海军文明”）
  const typeMatch = bonusHtml.match(/^([^<]+?文明)<br>/);
  const type = typeMatch ? typeMatch[1].trim() : '';
  // 团队加成 = “团队加成：”之后的文本（团队模式高亮用）
  const tbMatch = bonusHtml.match(/团队加成[：:]<\/b>\s*<br>\s*([\s\S]*)$/);
  const teamBonus = tbMatch ? tbMatch[1].replace(/<br>\s*/g, ' ').replace(/<[^>]+>/g, '').trim() : '';

  const lines = {};
  for (const L of LINES) {
    const idx = maxStage(c.Unit, L.stages);
    if (idx < 0) continue; // 该文明完全没有这条线
    lines[L.key] = {
      label: L.label, cat: L.cat,
      max: L.stages[idx][1],
      tier: idx, top: L.stages.length - 1,
      full: idx === L.stages.length - 1,
    };
  }
  const keytechs = {};
  for (const k of KEYTECHS) keytechs[k.id] = c.Tech.includes(k.id);

  civsOut[key] = { key, name, type, era: c.era || '', bonusHtml, teamBonus, lines, keytechs };
}

const out = {
  meta: { generated: 'aoe2techtree', civCount: Object.keys(civsOut).length },
  lineDefs: LINES.map(L => ({ key: L.key, label: L.label, cat: L.cat })),
  keytechDefs: KEYTECHS,
  ageNames: data.age_names,
  civs: civsOut,
};

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'civdata.json'), JSON.stringify(out, null, 0), 'utf-8');
// 同时输出 JS 全局版，方便直接双击 index.html (file://) 打开
fs.writeFileSync(path.join(OUT, 'civdata.js'), 'window.CIV_DATA = ' + JSON.stringify(out) + ';', 'utf-8');
console.log('wrote civdata.json + civdata.js:', Object.keys(civsOut).length, 'civs');

// 拷贝文明徽章
const imgSrc = path.join(SRC, 'img/Civs');
const imgOut = path.resolve(__dirname, '..', 'img', 'civs');
fs.mkdirSync(imgOut, { recursive: true });
let copied = 0;
if (fs.existsSync(imgSrc)) {
  for (const f of fs.readdirSync(imgSrc)) {
    fs.copyFileSync(path.join(imgSrc, f), path.join(imgOut, f));
    copied++;
  }
}
console.log('copied', copied, 'civ emblems');
