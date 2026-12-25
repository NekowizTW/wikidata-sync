// Usage: pnpm senzaiEffects:check <cards dir holding SenzaiSkill.json> [--all]
// Lists the 潛能 whose description reads like a stat effect but leaves text unclaimed, and those
// still without a type, so the rules in senzaiEffects.js and senzaiMapper.js can be extended when
// new 潛能 arrive. --all also prints every parse. Reads local files only; point it at a published
// snapshot (the gh-pages cards folder) or data/cards.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import senzaiMapper, { senzaiText } from './senzaiMapper.js';

const [dir, flag] = process.argv.slice(2);
if (!dir) {
  console.error('Usage: pnpm senzaiEffects:check <cards dir> [--all]');
  process.exit(1);
}

// Kept in step with STAT_LIKE in cardFinder's src/helper/CalculateHelper/senzaiStats.js, which
// warns on the team page about the same 潛能.
const STAT_LIKE = new RegExp([
  '(?:攻擊力|HP)(?:(?:和|與|及)HP)?(?:上升|下降|提升)', 'COST-', '給予敵方的傷害', '減輕\\d', '縮短.*回合',
  '\\d點?(?:攻擊力|HP)', '(?:攻擊力|HP)\\d+點',
].join('|'));

const describeEffect = ({ stat, value, to, when, against, unit, text }) => {
  const cond = when.length ? ` 若${JSON.stringify(when)}` : '';
  if (stat === 'note') return `註記「${text}」${cond}`;
  const { scope, ...filters } = to;
  const target = scope === 'self' ? '自己' : `隊伍${JSON.stringify(filters)}`;
  const extra = against ? `${unit} vs ${JSON.stringify(against)}` : '';
  return `${stat}${value >= 0 ? '+' : ''}${value}${extra} → ${target}${cond}`.replaceAll('"', '');
};

const senzais = senzaiMapper(JSON.parse(readFileSync(join(dir, 'SenzaiSkill.json'), 'utf8')));

if (flag === '--all') {
  senzais.filter(({ effects }) => effects.length).forEach((senzai) => {
    console.log(`${senzaiText(senzai)}\n    ${senzai.effects.map(describeEffect).join(' | ')}`);
  });
}

const unclaimed = senzais.filter(({ leftover }) => STAT_LIKE.test(leftover));
const parsed = senzais.filter(({ effects, leftover }) => effects.length && !STAT_LIKE.test(leftover));
const untyped = senzais.filter(({ type }) => !type);

console.log(`== 解析成功 ${parsed.length} / ${senzais.length}`);
console.log(`== 看似數值效果但未解析 ${unclaimed.length}`);
unclaimed.forEach((senzai) => {
  console.log(`${senzai.type}\t${senzai.name}\t${senzaiText(senzai)}\t[剩餘] ${senzai.leftover}`);
});
console.log(`== 沒有 type ${untyped.length}`);
untyped.forEach((senzai) => console.log(`${senzai.name}\t${senzaiText(senzai)}`));
