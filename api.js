import { analyse } from './analyze.js';
import { store } from './store.js';
import { webLookup, hasAI, libraryGet, librarySave } from './ai.js';

const OFF = 'https://world.openfoodfacts.org';
const FIELDS = [
  'code', 'product_name', 'product_name_en', 'brands', 'quantity', 'image_front_small_url', 'image_front_url',
  'ingredients_text', 'ingredients_text_en', 'additives_tags', 'allergens_tags', 'ingredients_analysis_tags',
  'nova_group', 'nutriscore_grade', 'nutriments', 'categories_tags', 'categories', 'countries_tags', 'labels_tags',
].join(',');

export { store };

async function getJSON(url, timeout = 12000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

// ---------- Data sources, tried in order ----------
// Each returns a product object (Open Food Facts shape) or null.

const sources = [
  {
    id: 'mine', label: 'Added by you',
    async lookup(code) { return store.get('ll.mine', {})[code] || null; },
  },
  {
    id: 'family', label: 'Family library',
    async lookup(code) { return libraryGet(code); },
  },
  {
    id: 'off', label: 'Open Food Facts',
    async lookup(code) {
      const tries = [code];
      if (code.length === 12) tries.push('0' + code); // UPC-A → EAN-13
      for (const c of tries) {
        const j = await getJSON(`${OFF}/api/v2/product/${c}?fields=${FIELDS}`);
        if (j.status === 1 && j.product) return j.product;
      }
      return null;
    },
  },
];

const hasIng = (p) => !!(p && (p.ingredients_text || p.ingredients_text_en || '').trim());

// Ask the family server to search the web. It saves results in the family library; we keep a copy on this phone.
export async function lookupWeb(code, hint = '') {
  const p = await webLookup(code, hint);
  if (!p) return null;
  p._source = 'Web search';
  p._added = Date.now();
  saveMine(p);
  return p;
}

export async function lookup(code, { web = true, onStatus = () => {} } = {}) {
  const found = [];
  for (const s of sources) {
    try {
      const p = await s.lookup(code);
      if (p) found.push({ ...p, _source: s.label, _sourceId: s.id });
    } catch (e) { console.warn(s.id, e); }
    // Stop early only if the product is complete
    const last = found[found.length - 1];
    if (last && (last.ingredients_text || last.ingredients_text_en)) break;
  }
  // Not found, or found without ingredients: search the web (free Gemini key needed)
  if (web && hasAI() && !found.some(hasIng)) {
    onStatus('Not in the open database. Searching the web…');
    const hint = found.map((f) => [f.brands, f.product_name].filter(Boolean).join(' ')).find(Boolean) || '';
    try { const w = await lookupWeb(code, hint); if (w) found.unshift({ ...w, _source: 'Web search', _sourceId: 'web' }); }
    catch (e) { found._webError = e.message; if (!found.length) { const err = new Error(e.message); err.web = true; throw err; } }
  }
  if (!found.length) return null;
  // Merge: earlier sources win, later ones fill gaps
  const merged = { code };
  for (const p of found.slice().reverse()) {
    for (const [k, v] of Object.entries(p)) if (v !== '' && v !== null && v !== undefined) merged[k] = v;
  }
  if (found._webError) merged._webError = found._webError;
  merged._source = found.map((f) => f._source).filter((v, i, a) => a.indexOf(v) === i).join(' + ');
  return merged;
}

export async function searchByName(q) {
  const url = `${OFF}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&json=1&page_size=24` +
    `&tagtype_0=countries&tag_contains_0=contains&tag_0=india&fields=${FIELDS}`;
  const j = await getJSON(url, 15000);
  return j.products || [];
}

// Better products in the same category, sold in India.
export async function alternatives(product, prefs) {
  const mine = analyse(product, prefs).score;
  const cats = (product.categories_tags || []).filter((c) => c.startsWith('en:'));
  const tried = new Set();
  const results = new Map();
  for (let i = cats.length - 1; i >= Math.max(0, cats.length - 3); i--) {
    const cat = cats[i];
    if (tried.has(cat) || /plant-based-foods|^en:foods?$|beverages-and-beverages/.test(cat)) continue;
    tried.add(cat);
    let j;
    try {
      j = await getJSON(`${OFF}/api/v2/search?categories_tags=${encodeURIComponent(cat)}&countries_tags=en:india` +
        `&page_size=60&sort_by=unique_scans_n&fields=${FIELDS}`, 15000);
    } catch { continue; }
    for (const p of j.products || []) {
      if (!p.code || p.code === product.code || results.has(p.code)) continue;
      if (!(p.ingredients_text || p.ingredients_text_en)) continue;
      const a = analyse(p, prefs);
      if (a.verdict === 'unknown' || a.counts.bad > 0 || a.score < Math.max(mine + 10, 55)) continue;
      results.set(p.code, { p, a });
    }
    if (results.size >= 4) break;
  }
  return [...results.values()].sort((x, y) => y.a.score - x.a.score).slice(0, 8);
}

// Products you add from a label photo are kept on this phone.
export function saveMine(product, { share = false } = {}) {
  if (!product._added) product._added = Date.now();
  if (share) librarySave(product);
  const all = store.get('ll.mine', {});
  all[product.code] = product;
  store.set('ll.mine', all);
}
