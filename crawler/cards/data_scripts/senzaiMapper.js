import { parseSenzaiEffects } from './senzaiEffects.js';

// The wiki leaves `type` out of some 潛能. cardFinder picks its handler by `type`, so one that names
// a 特殊技能 gets the type its siblings carry. Any other stays untyped for senzaiEffects:check to list.
const NAMES_SPECIAL_SKILL = /特殊技能「[^」]+」/;

/** The text cardFinder shows: `title_only` 潛能 have an empty `info` and describe themselves in `name`. */
export const senzaiText = ({ info, name }) => info || name;

const inferType = (text) => (NAMES_SPECIAL_SKILL.test(text) ? '特殊技能強化' : undefined);

/**
 * Adds the fields cardFinder would otherwise read out of the text. The wiki's own fields keep their
 * values.
 * @param {Object[]} senzais - parsed 潛能 rows
 * @returns {Object[]} the rows in input order, each with `effects` and `leftover` (see ParsedSenzai
 *   in senzaiEffects.js), and with `type` filled in where it can be inferred
 */
export default function senzaiMapper (senzais) {
  return senzais.map((senzai) => {
    const text = senzaiText(senzai);
    return { ...senzai, type: senzai.type || inferType(text), ...parseSenzaiEffects(text) };
  });
}
