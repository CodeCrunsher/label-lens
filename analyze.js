import { INGREDIENT_RULES, ADDITIVES, DIET_RULES, ALLERGENS } from './rules.js';

const RANK = { good: 0, ok: 0, none: 1, warn: 2, bad: 3 };
const worst = (a, b) => (RANK[a] >= RANK[b] ? a : b);

// Split an ingredient list at top-level commas/semicolons (not inside brackets).
export function splitIngredients(text) {
  if (!text) return [];
  const clean = text
    .replace(/^\s*ingredients?\s*[:\-]?\s*/i, '')
    .replace(/\s+/g, ' ')
    .replace(/\b(allergen|contains|may contain|manufactured in)\b.*$/i, '');
  const out = [];
  let depth = 0, cur = '';
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if ('([{'.includes(ch)) depth++;
    if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
    if ((ch === ',' || ch === ';') && depth === 0) { push(); continue; }
    // A full stop between items: "Thickeners (508). Acidity regulator (330)"
    if (ch === '.' && depth === 0 && /[a-z)%]$/i.test(cur) && / [A-Z]/.test(clean.slice(i + 1, i + 3))) { push(); continue; }
    cur += ch;
  }
  push();
  return out;
  function push() {
    const t = cur.trim().replace(/^[A-Z][A-Z ®&]{3,}:\s*/, '').replace(/^and\s+/i, '').replace(/^[\s.:,-]+|[\s.,-]+$/g, '');
    if (t && t.length > 1) out.push(t);
    cur = '';
  }
}

// Find INS / E numbers such as "(508 & 412)", "INS 211", "E150d", "451(i)".
export function findAdditiveCodes(text) {
  const codes = new Set();
  const re = /(?:^|[\s(,&\/:\-])(?:e|ins\s?)?(\d{3,4})([a-f])?(?:\s?\((?:i{1,3}|iv|v|vi)\))?(?=[\s),&\/.;:\]]|$)/gi;
  let m;
  while ((m = re.exec(text))) {
    const n = +m[1];
    if (n < 100 || n > 1599) continue;
    const after = text.slice(re.lastIndex, re.lastIndex + 3);
    if (/^\s?(%|g\b|mg|kcal|ml)/i.test(after)) continue;
    const key = m[1] + (m[2] ? m[2].toLowerCase() : '');
    codes.add(ADDITIVES[key] ? key : m[1]);
  }
  return [...codes];
}

function analyseItem(text) {
  const flags = [];
  for (const r of INGREDIENT_RULES) {
    if (r.match.test(text)) flags.push({ level: r.level, name: r.name, why: r.why });
  }
  for (const code of findAdditiveCodes(text)) {
    const a = ADDITIVES[code];
    if (!a) continue;
    const [name, level] = a;
    if (flags.some((f) => f.name.toLowerCase().includes(name.split(' ')[0].toLowerCase()))) continue;
    flags.push({ level: level === 'ok' ? 'ok' : level, name: `INS ${code}: ${name}`, why: additiveWhy(level) });
  }
  // A good flag never hides a bad one: e.g. "groundnut oil" fine, "hydrolysed groundnut protein" not.
  let level = 'none';
  for (const f of flags) level = worst(level, f.level);
  if (level === 'none' && flags.some((f) => f.level === 'good')) level = 'good';
  if (flags.some((f) => f.level === 'good') && RANK[level] < RANK.warn) level = 'good';
  return { text, level, flags };
}

function additiveWhy(level) {
  if (level === 'bad') return 'An additive with real health concerns. Best avoided, especially for children.';
  if (level === 'warn') return 'Generally permitted, but worth limiting. A sign of a more processed food.';
  return 'Considered safe at normal amounts.';
}

const num = (v) => (v === null || v === undefined || v === '' || isNaN(+v) ? null : +v);

// Clean up nutrition values. Crowdsourced data has typos (e.g. salt 334 g per 100 g).
export function nutrition(p) {
  const n = p.nutriments || {};
  const pick = (k) => num(n[k + '_100g'] ?? n[k]);
  let salt = pick('salt');
  const sodium = pick('sodium');
  if (salt === null && sodium !== null) salt = sodium * 2.5;
  const out = {
    kcal: pick('energy-kcal') ?? (pick('energy') !== null ? pick('energy') / 4.184 : null),
    sugar: pick('sugars'), fat: pick('fat'), satfat: pick('saturated-fat'),
    salt, protein: pick('proteins'), fibre: pick('fiber'), carbs: pick('carbohydrates'),
  };
  for (const k of ['sugar', 'fat', 'satfat', 'salt', 'protein', 'fibre', 'carbs']) {
    if (out[k] !== null && (out[k] < 0 || out[k] > 100)) out[k] = null;
  }
  if (out.kcal !== null && (out.kcal < 0 || out.kcal > 950)) out.kcal = null;
  return out;
}

export function isDrink(p) {
  const c = (p.categories_tags || []).join(' ');
  return /beverages|drinks|juices|sodas|waters|milks?\b/.test(c) && !/powder|dried|instant-beverage/.test(c);
}

// Traffic-light levels (per 100 g; drinks per 100 ml use half the limits).
export function levels(n, drink) {
  const d = drink ? 0.5 : 1;
  const lv = (v, lo, hi) => (v === null ? null : v > hi * d ? 'high' : v <= lo * d ? 'low' : 'medium');
  return {
    sugar: lv(n.sugar, 5, 22.5), fat: lv(n.fat, 3, 17.5),
    satfat: lv(n.satfat, 1.5, 5), salt: lv(n.salt, 0.3, 1.5),
  };
}

export function analyse(p, prefs = {}) {
  const ingredientsText = p.ingredients_text_en || p.ingredients_text || '';
  const items = splitIngredients(ingredientsText).map(analyseItem);

  // Additives OFF found that our text scan missed
  const seen = new Set(items.flatMap((i) => findAdditiveCodes(i.text)));
  const extra = (p.additives_tags || [])
    .map((t) => t.replace(/^en:e/i, '').toLowerCase())
    .filter((c) => !seen.has(c) && ADDITIVES[c] && ADDITIVES[c][1] !== 'ok');

  const n = nutrition(p);
  const drink = isDrink(p);
  const lv = levels(n, drink);
  const nova = num(p.nova_group);

  const bad = items.filter((i) => i.level === 'bad').length + extra.filter((c) => ADDITIVES[c][1] === 'bad').length;
  const warn = items.filter((i) => i.level === 'warn').length + extra.filter((c) => ADDITIVES[c][1] === 'warn').length;
  const good = items.filter((i) => i.level === 'good').length;

  const hasData = items.length > 0 || n.sugar !== null || n.salt !== null;
  let score = 100;
  const reasons = [];
  if (nova === 4) { score -= 15; reasons.push('Ultra-processed (NOVA 4)'); }
  else if (nova === 3) score -= 5;
  if (bad) { score -= Math.min(45, bad * 14); reasons.push(`${bad} ingredient${bad > 1 ? 's' : ''} to avoid`); }
  if (warn) score -= Math.min(24, warn * 4);
  const sugarHi = prefs.watchSugar ? 'medium' : 'high';
  if (lv.sugar === 'high') { score -= prefs.watchSugar ? 22 : 15; reasons.push('High sugar'); }
  else if (lv.sugar === 'medium') { score -= prefs.watchSugar ? 12 : 5; if (sugarHi === 'medium') reasons.push('Moderate sugar'); }
  if (lv.satfat === 'high') { score -= 12; reasons.push('High saturated fat'); } else if (lv.satfat === 'medium') score -= 4;
  if (lv.salt === 'high') { score -= 12; reasons.push('High salt'); } else if (lv.salt === 'medium') score -= 4;
  if (!drink && n.fibre !== null && n.fibre >= 6) score += 5;
  if (!drink && n.protein !== null && n.protein >= 10) score += 4;
  score += Math.min(6, good * 2);
  // One "avoid" ingredient caps the product at "okay"; two or more at "poor".
  if (bad >= 2) score = Math.min(score, 45);
  else if (bad === 1) score = Math.min(score, 70);
  // A high sugar, salt or saturated fat level also keeps a product out of "good".
  if (lv.sugar === 'high') score = Math.min(score, prefs.watchSugar ? 45 : 65);
  if (lv.salt === 'high' || lv.satfat === 'high') score = Math.min(score, 70);
  score = Math.max(0, Math.min(100, Math.round(score)));

  const verdict = !hasData ? 'unknown' : score >= 75 ? 'good' : score >= 50 ? 'okay' : score >= 30 ? 'poor' : 'avoid';

  // Personal warnings
  const warnings = [];
  const all = ingredientsText + ' ' + (p.allergens_tags || []).join(' ');
  for (const key of prefs.allergens || []) {
    const a = ALLERGENS[key];
    if (a && a.match.test(all)) warnings.push(`Contains ${a.label.toLowerCase()}`);
  }
  if (prefs.diet && DIET_RULES[prefs.diet] && ingredientsText) {
    const m = ingredientsText.match(DIET_RULES[prefs.diet]);
    if (m) warnings.push(`Not ${prefs.diet}: contains ${m[0].toLowerCase()}`);
  }
  const tags = p.ingredients_analysis_tags || [];
  if (prefs.diet === 'vegetarian' && tags.includes('en:non-vegetarian')) warnings.push('Marked non-vegetarian');

  return {
    items, extraAdditives: extra.map((c) => ({ code: c, name: ADDITIVES[c][0], level: ADDITIVES[c][1] })),
    n, lv, drink, nova, score, verdict, reasons, warnings, hasIngredients: items.length > 0,
    counts: { bad, warn, good },
  };
}

// Pull the ingredient section out of OCR text from a label photo.
export function extractIngredientsFromOcr(text) {
  const t = text.replace(/\r/g, '').replace(/[|]/g, 'I');
  const start = t.search(/ingredients?\s*[:\-.]?/i);
  let s = start >= 0 ? t.slice(start) : t;
  const end = s.slice(12).search(/\n\s*\n|nutrition(al)? (information|facts|value)|allergen|best before|mfd|manufactured|net (wt|weight|qty)|storage|marketed by|fssai/i);
  if (end > 0) s = s.slice(0, end + 12);
  return s.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
}
