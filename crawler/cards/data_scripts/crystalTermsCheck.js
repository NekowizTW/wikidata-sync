// Usage: pnpm crystalTerms:check <cards dir holding exCard.json and cardData.json>
// Prints how many crystals each search term finds, then the crystals no effect category covers,
// so the effect rules in crystalTerms.js can be extended when new crystals arrive. Reads local
// files only; point it at a published snapshot (the gh-pages cards folder) or data/cards.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import crystalTerms from './crystalTerms.js';

const [dir] = process.argv.slice(2);
if (!dir) {
  console.error('Usage: pnpm crystalTerms:check <cards dir>');
  process.exit(1);
}
const load = (file) => JSON.parse(readFileSync(join(dir, file), 'utf8'));

const senzais = load('cardData.json').Senzai;
const { exCards, catalog } = crystalTerms(load('exCard.json'), senzais);

const byGroup = Object.groupBy(catalog, (term) => term.group);
Object.entries(byGroup).forEach(([group, groupTerms]) => {
  console.log(`== ${group} (${groupTerms.length})`);
  groupTerms.forEach(({ label, count }) => {
    console.log(`${label} ${count}`);
  });
});

const effectKeys = new Set(byGroup['效果'].map(({ key }) => key));
const uncovered = exCards
  .filter(({ searchTerms }) => !searchTerms.some((key) => effectKeys.has(key)))
  .toSorted((lhs, rhs) => Number.parseInt(lhs.id, 10) - Number.parseInt(rhs.id, 10));
console.log(`== 沒有效果分類的結晶 ${uncovered.length} / ${exCards.length}`);
uncovered.forEach(({ id, name, senzai_1: senzai1 }) => {
  const description = senzais.find((senzai) => senzai.name === senzai1)?.info || senzai1;
  console.log(`${id}\t${name}\t${description}`);
});
