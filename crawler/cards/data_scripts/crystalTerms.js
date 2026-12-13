// Crystal (結晶) search terms for cardFinder: effect categories, elements, races, conditions and the
// skill names a crystal's 潛能 text mentions. crystalTerms() tags each exCard with the keys of the
// terms it carries (exCard.json `searchTerms`) and lists every term (crystalTerms.json). cardFinder
// only reads both files; edit the rules here. After editing, run
// `pnpm crystalTerms:check <cards dir>` to list the crystals no effect category covers.

// Every replacement keeps the length, so an index into normalized text is the same index into the
// original text. cardFinder highlights with the patterns below on that assumption, and builds
// skill-name labels with it here.
// Kept in step with normalizeText in cardFinder's src/helper/crystalTerms.js, which normalizes the
// typed query and the highlighted text the same way.
const WORD_SYNONYMS = [['傳奇模式', '傳奇型態']];

const normalizeText = (text = '') => WORD_SYNONYMS.reduce(
  (acc, [from, to]) => acc.replaceAll(from, to),
  text
    // Full-width ASCII to half-width, except "，": the effect rules below treat it as a clause end.
    .replace(/[\uFF01-\uFF0B\uFF0D-\uFF5E]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/[\u30FB\u00B7]/g, '\u2027')
    .replace(/\u3000/g, ' ')
    .toLowerCase(),
);

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---------- Effect categories (hand-maintained) ----------
// Rules run on normalized (lower-case, half-width) text. scope 'stat' looks only at clauses about
// the team's stats, 'SS' / 'AS' only at clauses about a quoted skill; no scope looks at the whole
// text. No lookbehind: cardFinder runs these patterns in browsers without it (Safari < 16.4).
const UP = '(?:上升|提升|增加|再上升|再提升)';
const SKILL_UP = new RegExp(
  `(?:效果值|傷害|倍率|上限值?|初始值|初期|特效|連擊數|攻擊次數)[^，。]*?${UP}`
  + `|${UP}[^，。]*?(?:效果值|上限|傷害|倍率)`,
);

const EFFECT_RULES = [
  {
    label: '攻擊力上升',
    scope: 'stat',
    re: new RegExp(
      `(?:攻擊力|atk)(?:[和與及、‧]hp)?(?:\\d+點)?${UP}|${UP}[^，。]*?攻擊力|攻擊力(?:及|和|與)hp${UP}`,
    ),
  },
  {
    label: 'HP上升',
    scope: 'stat',
    re: new RegExp(`hp(?:\\d+點)?${UP}|${UP}[^，。]*?(?:\\d+點)?hp(?!\\))|攻擊力(?:及|和|與|、)hp${UP}`),
  },
  { label: '攻擊力下降', scope: 'stat', re: /攻擊力(?:\d+點)?(?:下降|減少)|減少\d+點?攻擊力/ },
  { label: 'HP下降/消耗HP', scope: 'stat', re: /hp(?:\d+點)?(?:下降|減少)|減少\d+點?hp|hp消耗|消耗\d+%?hp/ },
  { label: 'HP‧攻擊力對調', re: /值對調|攻擊時不參照攻擊力/ },
  {
    label: '提升傷害(倍率)',
    scope: 'stat',
    re: /給予敵方的傷害變為|造成敵人(?!0\.)[\d.]+倍傷害|提升傷害|傷害提升|提升[^，。]{0,8}傷害的效果|(?:^|[^被])傷害倍率[\d.]+倍/,
  },
  { label: '減輕傷害', re: /減輕/ },
  { label: '傷害失效/阻隔', re: /傷害失效|傷害無效|阻隔傷害/ },
  { label: '迴避', re: /迴避|閃避/ },
  { label: '九死一生', re: /九死一生|致命傷害/ },
  { label: '爆擊', re: /[爆暴]擊/ },
  { label: '化為虛無(即死)', re: /化為虛無|即死/ },
  { label: 'AS攻擊次數/全體化', re: /as攻擊次數|as範圍轉為全體|as攻擊倍率提升/ },
  { label: '承受傷害增加/無法回復', re: /承受傷害(?:變為|增加)|受到的傷害增加|被傷害倍率|無法受到回復|回復失效/ },
  {
    label: 'SS效果值上升', scope: 'SS', re: SKILL_UP,
  },
  {
    label: 'AS效果值上升', scope: 'AS', re: SKILL_UP,
  },
  { label: 'SS持續回合增加', re: /持續回合數?(?:增加|提升|延長|\+)/ },
  { label: 'SS發動回合縮短', re: /縮短.*?(?:發動|蓄力)[^，。]*回合|發動回合數?減少/ },
  { label: 'SS初始累積', re: /以(?:累積|蓄積)\d+%的狀態開始/ },
  { label: '不受詛咒', re: /不會因詛咒|不受詛咒|將不受詛咒/ },
  { label: 'SS使用次數+', re: /特殊技能使用次數/ },
  { label: '技能充填', re: /(?:^|[^除]|[^消]除)技能充填(?:的效果|全滿)/ },
  { label: 'COST減少', re: /cost\s*-|cost減少|減少cost|降低cost/ },
  { label: '問題類型出現率', re: /容易出現/ },
  { label: '難易度下降', re: /難易度[^，。]{0,2}下降|減少難易度/ },
  { label: '難易度上升', re: /難易度[^，。]{0,2}(?:上升|提升)/ },
  { label: 'EXCELLENT時間延長', re: /excellent/ },
  { label: '心眼(看穿/得知)', re: /答題成績|看穿|得知敵方|識破|心眼/ },
  { label: '答題重置', re: /解題狀態回復|重置/ },
  { label: '戰鬥結束後回復', re: /戰鬥結束後/ },
  { label: '回復HP(戰鬥中)', re: /回復(?:hp|\d+%?hp|[^，。]{0,8}hp)|hp回復/, unless: /戰鬥結束後|此結晶因/ },
  { label: '敵技能無效化', re: /敵方技能的[^，。]*?(?:失效|無效)|使強制前進失效|ad計量表[^，。]*?效果失效/ },
  { label: '結晶被無效化時發動', re: /此結晶因.*?無效化|而使技能效果失效時/ },
  { label: '解除異常', re: /解除(?!效果)[^，。」]*?(?:恐怖|反轉|異常|中毒)/ },
  { label: '賦予敵方弱化/延遲', re: /(?:賦予|給予|使)敵方(?!技能)[^，。]*?(?:弱化|中毒|毒|延遲|狀態)|攻擊延遲/ },
  { label: '連鎖數/保護連鎖', re: /連鎖數|提升連鎖|保護連鎖|防禦連鎖(?!」)/, unless: /特殊技能「[^」]*連鎖/ },
  {
    label: 'EXP上升', re: /exp|經驗值/, unless: /契約|經驗值為0/,
  },
  { label: '契約經驗值上升', re: /契約/ },
  { label: '金幣上升', re: /金幣/ },
  { label: '掉寶/寶箱', re: /掉寶|寶箱|掉落/ },
  { label: '資產魔法(條件型)', re: /資產[魔貓律]法|【條件】/ },
  { label: '更換精靈', re: /更換為候補|更換精靈/ },
];

// A clause belongs to a skill while it keeps modifying the last quoted SS/AS
// (「特殊技能「X」的效果值上升…，持續回合數增加…」), so stat rules skip it.
const SKILL_QUOTE = /(特殊技能|答題技能|as|ss)「/;
const SKILL_CLAUSE_CONTINUES = /^(裝備此結晶|則|再|且|上限|初期|初始|持續|自傷|強化|主、複)|效果值/;
const NOT_A_STAT_CLAUSE = /詛咒|基礎能力數值效果/;

const splitClauses = (desc) => {
  let skill = null;
  return desc.replace(/點、/g, '點,').split(/[，,。;/]|並(?!且)/).filter(Boolean).map((text) => {
    const quoted = text.match(SKILL_QUOTE)?.[1];
    if (quoted) {
      skill = quoted === '答題技能' || quoted === 'as' ? 'AS' : 'SS';
    } else if (!(skill && SKILL_CLAUSE_CONTINUES.test(text))) {
      skill = null;
    }
    return { text, skill };
  });
};

const matchesRule = ({ scope, re, unless }, desc, clauses) => {
  if (unless?.test(desc)) return false;
  if (!scope) return re.test(desc);
  if (scope === 'stat') {
    return clauses.some(({ text, skill }) => (
      !skill && re.test(text) && !NOT_A_STAT_CLAUSE.test(text)
    ));
  }
  return clauses.some(({ text, skill }) => skill === scope && re.test(text));
};

// ---------- Elements ----------
// "火屬性隊友": the crystal buffs fire teammates. "主屬性火(加成條件)": the bonus needs the wearer's
// main attribute to be fire. Element mentions about question types or damage taken are neither.
const ELEMENTS = ['火', '水', '雷', '光', '闇'];
const QUOTE_RUN = /(特殊技能|答題技能|as|ss|純屬性)?((?:「[^」]*」[、‧]?)+)/g;
const ELEMENT_LIST = /((?:[火水雷光闇][、‧．,]?)+)屬性/g;

const maskQuotes = (desc) => desc.replace(QUOTE_RUN, (run, prefix) => (
  prefix === undefined && run.startsWith('「主屬性') ? run : '＿'.repeat(run.length)
));

/** @returns {Array<[string, 'team'|'condition']>} */
const elementRoles = (desc) => {
  const roles = [];
  [...desc.matchAll(/純屬性「([火水雷光闇])」/g)].forEach(([, element]) => roles.push([element, 'team']));
  [...desc.matchAll(/「(主屬性[^」]*)」/g)].forEach(([, combo]) => {
    (combo.match(/[火水雷光闇]/g) ?? []).forEach((element) => roles.push([element, 'team']));
  });
  const masked = maskQuotes(desc).replace(/「主屬性[^」]*」/g, (x) => '＿'.repeat(x.length));
  [...masked.matchAll(ELEMENT_LIST)].forEach((m) => {
    const before = masked.slice(Math.max(0, m.index - 8), m.index);
    const after = masked.slice(m.index + m[0].length);
    if (/^問題類型|^(?:的)?傷害|^(?:弱化|反轉)/.test(after)) return;
    const role = /若為$|主屬性為$/.test(before) ? 'condition' : 'team';
    m[1].match(/[火水雷光闇]/g).forEach((element) => roles.push([element, role]));
  });
  return roles;
};

// ---------- Fixed terms ----------
// `pattern` is the source of a global regex over normalized text: what cardFinder highlights when
// the term is searched.
const RACES = ['戰士', '術士', '魔族', '神族', '亞人', '物質', '龍族', '妖精', '魔法生物', '天使', '鬥士', 'AbCd'];

const effectTerms = EFFECT_RULES.map((rule) => ({
  label: rule.label,
  group: '效果',
  pattern: rule.re.source,
  test: (desc, ctx) => matchesRule(rule, desc, ctx.clauses),
}));

const elementTerms = ['team', 'condition'].flatMap((role) => ELEMENTS.map((element) => ({
  label: role === 'team' ? `${element}屬性隊友` : `主屬性${element}(加成條件)`,
  group: '屬性',
  pattern: `${element}(?=[火水雷光闇、‧．,]*屬性)|:${element}`,
  test: (desc, ctx) => ctx.elementRoles.some(([e, r]) => e === element && r === role),
})));

const raceTerms = RACES.map((race) => ({
  label: race,
  group: '種族',
  pattern: normalizeText(race),
  test: (desc) => desc.includes(normalizeText(race)),
}));

const conditionTerms = [{
  label: '傳奇型態',
  group: '條件',
  pattern: '傳奇型態',
  test: (desc) => desc.includes('傳奇型態'),
}];

const FIXED_TERMS = [...effectTerms, ...elementTerms, ...raceTerms, ...conditionTerms]
  .map((term) => ({ ...term, key: normalizeText(term.label) }));

// ---------- Skill names ----------
// The dynamic list: a 「」 is a skill name only when 特殊技能 / 答題技能 / AS / SS names it as one
// (「特殊技能「X」、「Y」的效果值上升」). Quotes in any other context (elements, attribute combos,
// question genres, card groups, enemy skills, conditions) are never listed.
const SKILL_PREFIXES = new Set(['特殊技能', '答題技能', 'as', 'ss']);
const isSkillQuote = (prefix) => SKILL_PREFIXES.has(prefix);

const quotedRuns = (desc) => [...desc.matchAll(QUOTE_RUN)].flatMap((run) => {
  const runStart = run.index + (run[1]?.length ?? 0);
  return [...run[2].matchAll(/「([^」]*)」/g)].map((quote) => ({
    key: quote[0],
    index: runStart + quote.index,
    isSkill: isSkillQuote(run[1]),
  }));
});

const buildSkillTerms = (rows) => {
  const labels = new Map();
  rows.forEach((row) => {
    quotedRuns(row.desc).forEach(({ key, index, isSkill }) => {
      if (isSkill && !labels.has(key)) {
        labels.set(key, row.description.slice(index, index + key.length));
      }
    });
  });
  return [...labels].map(([key, label]) => ({
    key,
    label,
    group: '技能',
    pattern: escapeRegExp(key),
  }));
};

// ---------- Tagging ----------
/**
 * @typedef {Object} Term - one entry of crystalTerms.json
 * @property {string} key - normalized label; a query word equal to it selects this term
 * @property {string} label - what the dropdown shows and inserts into the search box
 * @property {'效果'|'屬性'|'種族'|'條件'|'技能'} group
 * @property {number} count - crystals carrying this term
 * @property {string} pattern - global regex source over normalized text, for highlighting
 */

/**
 * Tags each exCard with the keys of the terms its 潛能 text (senzai_1 joined with Senzai) carries.
 * @returns {{ exCards: Object[], catalog: Term[] }} exCards in input order, each with `searchTerms`
 */
export default function crystalTerms (exCards, senzais) {
  // The first 潛能 with a given name wins, as cardFinder's own lookups do.
  const senzaiByName = new Map();
  senzais.forEach((senzai) => {
    if (!senzaiByName.has(senzai.name)) senzaiByName.set(senzai.name, senzai);
  });

  // Rows go in id order, the order cardFinder lists crystals in: a skill name takes its label from
  // the first crystal quoting it, and skill terms with equal counts keep that order in the catalog.
  const rows = exCards
    .map((exCard) => {
      const description = senzaiByName.get(exCard.senzai_1)?.info || exCard.senzai_1;
      const desc = normalizeText(description);
      const ctx = { clauses: splitClauses(desc), elementRoles: elementRoles(desc) };
      return {
        exCard,
        description,
        desc,
        termKeys: new Set(
          FIXED_TERMS.filter((term) => term.test(desc, ctx)).map((term) => term.key),
        ),
      };
    })
    .toSorted((lhs, rhs) => (
      Number.parseInt(lhs.exCard.id, 10) - Number.parseInt(rhs.exCard.id, 10)
    ));

  const skillTerms = buildSkillTerms(rows);
  const skillKeys = new Set(skillTerms.map((term) => term.key));
  rows.forEach((row) => {
    quotedRuns(row.desc).forEach(({ key, isSkill }) => {
      if (isSkill && skillKeys.has(key)) row.termKeys.add(key);
    });
  });

  const countOf = (term) => rows.filter((row) => row.termKeys.has(term.key)).length;
  const catalog = [
    ...FIXED_TERMS.map(({ test, ...term }) => ({ ...term, count: countOf(term) })),
    ...skillTerms
      .map((term) => ({ ...term, count: countOf(term) }))
      .sort((a, b) => b.count - a.count),
  ];

  const termKeysOf = new Map(rows.map((row) => [row.exCard, [...row.termKeys]]));
  return {
    exCards: exCards.map((exCard) => ({ ...exCard, searchTerms: termKeysOf.get(exCard) })),
    catalog,
  };
}
