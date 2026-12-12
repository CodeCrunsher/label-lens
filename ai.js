// Web lookup and label reading with free AI keys, kept only on this phone.
// - Groq "compound" (console.groq.com): searches the web itself. Used first for web lookups.
// - Google Gemini (aistudio.google.com): reads label photos; also tries Google Search if the account allows it.
import { store } from './store.js';

const MODEL_DEFAULT = 'gemini-3.5-flash-lite';
const GROQ_MODEL = 'groq/compound';
const ENDPOINT = (m) => `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`;

export const aiSettings = () => {
  const s = store.get('ll.ai', {});
  // Model names that Google has retired are replaced automatically
  if (!s.model || /gemini-2\.5|gemini-2\.0|gemini-1/.test(s.model)) s.model = MODEL_DEFAULT;
  return { key: '', groq: '', groqModel: GROQ_MODEL, ...s };
};
export const hasAI = () => !!(aiSettings().key || aiSettings().groq);
export const hasVision = () => !!aiSettings().key;

// Read keys from a .env-style text: GEMINI_KEYS=..., GROQ_API_KEY=... (only the first key of each is used)
export function keysFromText(text) {
  const get = (re) => { const m = text.match(re); return m ? m[1].split(',')[0].trim() : ''; };
  return { key: get(/^\s*GEMINI(?:_API)?_KEYS?\s*=\s*(.+)$/m), groq: get(/^\s*GROQ_API_KEYS?\s*=\s*(.+)$/m) };
}

const SHAPE = `{
  "found": true,
  "product_name": "",
  "brand": "",
  "quantity": "",
  "ingredients_text": "the full ingredient list exactly as printed on the pack, including INS numbers and percentages",
  "nutrition_per_100g": { "energy_kcal": null, "sugars_g": null, "added_sugars_g": null, "fat_g": null, "saturated_fat_g": null, "trans_fat_g": null, "sodium_mg": null, "protein_g": null, "fiber_g": null, "carbohydrates_g": null },
  "categories_tags": ["Open Food Facts English category tags, most general first, e.g. en:snacks, en:biscuits"],
  "veg": "veg | non-veg | unknown",
  "confidence": "high | medium | low"
}`;

class AIError extends Error {}

async function call(parts, { search = false } = {}) {
  const { key, model } = aiSettings();
  if (!key) throw new AIError('Add your free Gemini key in My filters first.');
  if (search && store.get('ll.noGeminiSearch', 0) > Date.now()) throw new AIError('Gemini web search is not available on this key.');
  const body = { contents: [{ parts }], generationConfig: { temperature: 0.1 } };
  if (search) body.tools = [{ google_search: {} }];
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 60000);
  let r;
  try {
    r = await fetch(ENDPOINT(model || MODEL_DEFAULT), {
      method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
    });
  } catch (e) { throw new AIError(e.name === 'AbortError' ? 'The lookup took too long. Try again.' : 'Could not reach Gemini. Check your internet.'); }
  finally { clearTimeout(t); }
  if (r.status === 429) {
    // Free accounts often get no Google Search quota at all: remember that for a day and stop asking.
    if (search) store.set('ll.noGeminiSearch', Date.now() + 864e5);
    throw new AIError(search ? 'Gemini web search is not included in this key\'s free plan.' : "Today's free Gemini limit is used up. It resets tomorrow.");
  }
  if (r.status === 400 || r.status === 403) {
    const j = await r.json().catch(() => ({}));
    throw new AIError(/api key/i.test(j?.error?.message || '') ? 'The Gemini key is not valid. Check it in My filters.' : (j?.error?.message || 'Gemini refused the request.'));
  }
  if (!r.ok) throw new AIError('Gemini error ' + r.status + '. Try again later.');
  const j = await r.json();
  const cand = j.candidates?.[0];
  const text = (cand?.content?.parts || []).map((p) => p.text || '').join('');
  const sources = (cand?.groundingMetadata?.groundingChunks || []).map((c) => c.web).filter(Boolean).map((w) => ({ title: w.title, uri: w.uri }));
  return { text, sources };
}

async function callGroq(prompt) {
  const { groq, groqModel } = aiSettings();
  if (!groq) throw new AIError('No Groq key.');
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 90000);
  let r;
  try {
    r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + groq },
      body: JSON.stringify({ model: groqModel || GROQ_MODEL, temperature: 0.1, messages: [{ role: 'user', content: prompt }] }),
    });
  } catch (e) { throw new AIError(e.name === 'AbortError' ? 'The lookup took too long. Try again.' : 'Could not reach Groq. Check your internet.'); }
  finally { clearTimeout(t); }
  if (r.status === 429) throw new AIError("Today's free Groq limit is used up. It resets soon.");
  if (r.status === 401) throw new AIError('The Groq key is not valid. Check it in My filters.');
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new AIError(j?.error?.message || 'Groq error ' + r.status); }
  const j = await r.json();
  const m = j.choices?.[0]?.message || {};
  const sources = (m.executed_tools || []).flatMap((x) => x.search_results?.results || [])
    .map((x) => ({ title: x.title || (x.url || '').replace(/^https?:\/\/(www\.)?/, '').split('/')[0], uri: x.url })).filter((x) => x.uri);
  return { text: m.content || '', sources };
}

function parseJSON(text) {
  const s = text.indexOf('{'), e = text.lastIndexOf('}');
  if (s < 0 || e < s) return null;
  try { return JSON.parse(text.slice(s, e + 1)); } catch { return null; }
}

const n = (v) => (v === null || v === undefined || v === '' || isNaN(+v) ? undefined : +v);

// Turn the model's JSON into the Open Food Facts shape the rest of the app uses.
function toProduct(code, d, extra = {}) {
  const nu = d.nutrition_per_100g || {};
  const sodium = n(nu.sodium_mg) !== undefined ? n(nu.sodium_mg) / 1000 : undefined;
  return {
    code, product_name: d.product_name || '', brands: d.brand || '', quantity: d.quantity || '',
    ingredients_text: d.ingredients_text || '', ingredients_text_en: d.ingredients_text || '',
    categories_tags: Array.isArray(d.categories_tags) ? d.categories_tags.filter((c) => /^en:[a-z0-9-]+$/.test(c)) : [],
    ingredients_analysis_tags: d.veg === 'non-veg' ? ['en:non-vegetarian'] : d.veg === 'veg' ? ['en:vegetarian'] : [],
    nutriments: {
      'energy-kcal_100g': n(nu.energy_kcal), sugars_100g: n(nu.sugars_g), fat_100g: n(nu.fat_g),
      'saturated-fat_100g': n(nu.saturated_fat_g), sodium_100g: sodium, salt_100g: sodium !== undefined ? sodium * 2.5 : undefined,
      proteins_100g: n(nu.protein_g), fiber_100g: n(nu.fiber_g), carbohydrates_100g: n(nu.carbohydrates_g),
    },
    _confidence: d.confidence || 'low',
    ...extra,
  };
}

// Search the web for a product by barcode, optionally with its name.
export async function webLookup(code, hint = '') {
  const prompt = `Find the packaged food or drink product sold in India with barcode (EAN/GTIN) ${code}${hint ? ` — it is probably "${hint}"` : ''}.
Search the brand's own website and Indian shops such as Amazon.in, BigBasket, Blinkit, Zepto, Swiggy Instamart, JioMart, Flipkart, Tata 1mg.
Copy the ingredient list and the nutrition table per 100 g exactly as the seller or brand shows them.
Rules:
- Only use information about this exact product and variant. If you cannot confirm it, set "found": false.
- Never invent or guess ingredients or numbers; use null for anything you did not find.
- If the label gives nutrition per serving only, convert it to per 100 g using the serving size.
Reply with only this JSON, no other text:
${SHAPE}`;
  const { groq, key } = aiSettings();
  let res, firstErr;
  if (groq) { try { res = await callGroq(prompt); } catch (e) { firstErr = e; } }
  if (!res && key) { try { res = await call([{ text: prompt }], { search: true }); } catch (e) { firstErr ||= e; } }
  if (!res) throw firstErr || new AIError('No web search key set.');
  const { text, sources } = res;
  const d = parseJSON(text);
  if (!d || d.found === false || !(d.ingredients_text || '').trim()) return null;
  return toProduct(code, d, { _web: sources.slice(0, 5) });
}

// Read a label photo (ingredients and nutrition panel) with Gemini's vision.
export async function readLabel(file) {
  const b64 = await shrink(file);
  const prompt = `This is a photo of an Indian food package label. Read it carefully.
Copy the ingredient list exactly as printed (fix only obvious reading errors) and the nutrition values per 100 g.
Use null for anything not visible. Reply with only this JSON, no other text:
${SHAPE}`;
  const { text } = await call([{ inline_data: { mime_type: 'image/jpeg', data: b64 } }, { text: prompt }]);
  const d = parseJSON(text);
  if (!d) throw new AIError('Could not read that photo. Try a closer, sharper one.');
  return d;
}

export { toProduct };

async function shrink(file, max = 1600) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}

// Returns a short report on which keys work.
export async function testKeys() {
  const { key, groq } = aiSettings();
  const out = [];
  if (key) { try { await call([{ text: 'Reply with the single word OK.' }]); out.push('Gemini works'); } catch (e) { out.push('Gemini: ' + e.message); } }
  if (groq) { try { await callGroq('Reply with the single word OK.'); out.push('Groq works'); } catch (e) { out.push('Groq: ' + e.message); } }
  return out.join(' · ') || 'No keys entered';
}
