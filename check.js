// 数据校验：node check.js  （或 npm run check）
// 校验 works.js 与 index.html 的一致性，发现问题以退出码 1 结束
const fs = require('fs');
const path = require('path');

const dir = __dirname;
const errors = [];

let WORKS = [];
try {
  global.window = {};
  eval(fs.readFileSync(path.join(dir, 'works.js'), 'utf8'));
  WORKS = window.WORKS || [];
} catch (e) {
  console.error('✗ works.js 解析失败：' + e.message);
  process.exit(1);
}

const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');

const tagBlock = html.slice(html.indexOf('const TAG_COLORS'), html.indexOf('const TAG_CATEGORIES'));
if (tagBlock.indexOf('const TAG_COLORS') === -1) errors.push('index.html 中找不到 TAG_COLORS');
const colors = [...tagBlock.matchAll(/'([^']+)':/g)].map(m => m[1]);

const periodBlock = html.slice(html.indexOf('const PERIODS'), html.indexOf('const dates'));
if (periodBlock.indexOf('const PERIODS') === -1) errors.push('index.html 中找不到 PERIODS');
const periods = [...periodBlock.matchAll(/date:\s*"([\d/]+)"/g)].map(m => m[1]);

if (!WORKS.length) errors.push('works.js 未导出任何作品');

const seen = new Map();
const ids = new Map();
WORKS.forEach((w, i) => {
  const at = `#${i}${w && w.title ? '《' + w.title + '》' : ''}`;
  if (!w.title || !w.author || !w.date || !w.text) errors.push(at + ' 字段缺失');
  if (!Number.isInteger(w.id) || w.id < 1) errors.push(at + ' id 缺失或非法');
  if (ids.has(w.id)) errors.push(at + ' id 与 ' + ids.get(w.id) + ' 重复：' + w.id);
  ids.set(w.id, at);
  if (w.date && !/^\d{4}\/\d{2}\/\d{2}$/.test(w.date)) errors.push(at + ' 日期格式应为 YYYY/MM/DD');
  if (!Array.isArray(w.tags) || w.tags.length !== 2) errors.push(at + ' 标签必须恰好 2 个');
  (w.tags || []).forEach(t => { if (!colors.includes(t)) errors.push(at + ' 标签未在 TAG_COLORS 定义：' + t); });
  if (w.date && !periods.includes(w.date)) errors.push(at + ' 日期未出现在 PERIODS：' + w.date);
  if (w.text && /[<>]/.test(w.title + w.author)) errors.push(at + ' 标题/作者含尖括号');
  const key = (w.title || '') + '|' + (w.author || '');
  if (seen.has(key)) errors.push(at + ' 与 #' + seen.get(key) + ' 重复');
  seen.set(key, i);
});

const byDate = {};
WORKS.forEach(w => { byDate[w.date] = (byDate[w.date] || 0) + 1; });
periods.forEach(d => { if (!byDate[d]) errors.push('档期 ' + d + ' 没有任何作品'); });

if (errors.length) {
  console.error('✗ 校验未通过（' + errors.length + ' 项）');
  errors.forEach(e => console.error('  - ' + e));
  process.exit(1);
}

console.log(`✓ 校验通过：${WORKS.length} 篇 / ${new Set(WORKS.map(w => w.author)).size} 位作者 / ${periods.length} 个档期`);
