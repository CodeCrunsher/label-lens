// Talks to the family's Label Lens server, which holds the AI keys.
// The app itself never sees a key: each person only has a family code.
import { store } from './store.js';

export const SERVER = 'https://taiapegeluztltytmfmn.supabase.co/functions/v1/label-lens';

export const familyCode = () => store.get('ll.family', '');
export const setFamilyCode = (c) => store.set('ll.family', String(c || '').trim().toLowerCase());
export const hasAI = () => !!familyCode();
export const hasVision = hasAI;

class AIError extends Error {}

async function ask(body, timeout = 100000) {
  const code = familyCode();
  if (!code) throw new AIError('Enter your family code in My filters first.');
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeout);
  let r;
  try {
    r = await fetch(SERVER, {
      method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', 'x-family-code': code },
      body: JSON.stringify(body),
    });
  } catch (e) { throw new AIError(e.name === 'AbortError' ? 'That took too long. Try again.' : 'Could not reach the Label Lens server. Check your internet.'); }
  finally { clearTimeout(t); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new AIError(j.error || 'Server error ' + r.status);
  return j;
}

// Check a code: returns { name, used, limit }
export const ping = () => ask({ action: 'ping' }, 20000);

// Shared family library
export async function libraryGet(code) {
  if (!hasAI()) return null;
  try { return (await ask({ action: 'get', code }, 15000)).product; } catch { return null; }
}
export async function librarySave(product) {
  if (!hasAI()) return;
  const p = { ...product };
  for (const k of Object.keys(p)) if (k.startsWith('_') && !['_web', '_confidence', '_added'].includes(k)) delete p[k];
  try { await ask({ action: 'save', code: p.code, product: p }, 15000); } catch (e) { console.warn('library save failed', e); }
}

// Search the web for a product; the server saves what it finds in the family library.
export async function webLookup(code, hint = '') {
  return (await ask({ action: 'web', code, hint })).product || null;
}

// Read a label photo; returns the raw extracted fields.
export async function readLabel(file) {
  return (await ask({ action: 'label', image: await shrink(file) })).data;
}

const n = (v) => (v === null || v === undefined || v === '' || isNaN(+v) ? undefined : +v);

// Turn extracted label fields into the Open Food Facts shape the app uses.
export function toProduct(code, d, extra = {}) {
  const nu = d.nutrition_per_100g || {};
  const sodium = n(nu.sodium_mg) !== undefined ? n(nu.sodium_mg) / 1000 : undefined;
  return {
    code, product_name: d.product_name || '', brands: d.brand || '', quantity: d.quantity || '',
    ingredients_text: d.ingredients_text || '', ingredients_text_en: d.ingredients_text || '',
    categories_tags: Array.isArray(d.categories_tags) ? d.categories_tags.filter((c) => /^en:[a-z0-9-]+$/.test(c)) : [],
    nutriments: {
      'energy-kcal_100g': n(nu.energy_kcal), sugars_100g: n(nu.sugars_g), fat_100g: n(nu.fat_g),
      'saturated-fat_100g': n(nu.saturated_fat_g), sodium_100g: sodium, salt_100g: sodium !== undefined ? sodium * 2.5 : undefined,
      proteins_100g: n(nu.protein_g), fiber_100g: n(nu.fiber_g), carbohydrates_100g: n(nu.carbohydrates_g),
    },
    ...extra,
  };
}

async function shrink(file, max = 1600) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}
