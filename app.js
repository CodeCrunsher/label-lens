import { analyse, extractIngredientsFromOcr } from './analyze.js';
import { lookup, lookupWeb, searchByName, alternatives, saveMine, store } from './api.js';
import { hasAI, hasVision, aiSettings, readLabel, testKeys, toProduct, keysFromText } from './ai.js';
import { swapsFor } from './swaps.js';
import { ALLERGENS } from './rules.js';

const $ = (s, r = document) => r.querySelector(s);
const view = $('#view');
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const prefs = () => store.get('ll.prefs', { allergens: [], diet: '', watchSugar: false });
const VERDICT = { good: 'Good choice', okay: 'Okay sometimes', poor: 'Poor choice', avoid: 'Best avoided', unknown: 'Not enough data' };
const nameOf = (p) => p.product_name_en || p.product_name || 'Unnamed product';
const img = (p, cls = '') => {
  const u = p.image_front_small_url || p.image_front_url || p._photo;
  return u ? `<img class="${cls}" src="${esc(u)}" alt="" loading="lazy">` : `<div class="thumb ${cls}"></div>`;
};

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600);
}

// ---------------- Router ----------------
function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
window.addEventListener('hashchange', route);
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go]');
  if (b) { e.preventDefault(); go('#/' + b.dataset.go); }
});

function route() {
  const [, page, arg] = (location.hash || '#/home').split('/');
  const a = arg ? decodeURIComponent(arg) : '';
  window.scrollTo(0, 0);
  if (page === 'p') return showProduct(a);
  if (page === 'add') return showAdd(a);
  if (page === 'search') return showSearch(a);
  if (page === 'history') return showHistory();
  if (page === 'settings') return showSettings();
  showHome();
}

// ---------------- Home ----------------
const scanIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10 8v8M13 8v8M17 8v8"/></svg>`;

function showHome() {
  const hist = store.get('ll.history', []).slice(0, 6);
  view.innerHTML = `
    <section class="hero">
      <h1>Know what's really inside.</h1>
      <p>Scan any packaged food to see the ingredients to avoid, and better options you can buy in India.</p>
      <button class="scanbtn" id="scanBtn">${scanIcon} Scan a barcode</button>
      <form class="find" id="find">
        <input id="q" inputmode="search" placeholder="Barcode number or product name" aria-label="Barcode number or product name" autocomplete="off">
        <button>Find</button>
      </form>
    </section>
    <section class="sec">
      <h2>Recent scans</h2>
      ${hist.length ? `<ul class="list">${hist.map(histRow).join('')}</ul>` : `<p class="muted">Nothing yet. Scan your first product.</p>`}
    </section>`;
  $('#scanBtn').onclick = openScanner;
  $('#find').onsubmit = (e) => {
    e.preventDefault();
    const q = $('#q').value.trim();
    if (!q) return;
    go(/^\d{8,14}$/.test(q) ? '#/p/' + q : '#/search/' + encodeURIComponent(q));
  };
}

function histRow(h) {
  return `<li><a class="row" href="#/p/${esc(h.code)}" style="text-decoration:none;color:inherit">
    ${h.img ? `<img src="${esc(h.img)}" alt="" loading="lazy">` : '<div class="thumb"></div>'}
    <span class="t"><b>${esc(h.name)}</b><span>${esc(h.brand || '')}${h.fav ? ' · ★ saved' : ''}</span></span>
    <span class="pill v-${esc(h.verdict)}">${h.verdict === 'unknown' ? '?' : esc(h.score)}</span></a></li>`;
}

// ---------------- Product ----------------
async function showProduct(code) {
  view.innerHTML = `<div class="loading"><div class="spin"></div><span id="lstat">Looking up ${esc(code)}…</span></div>`;
  let p, webErr = '';
  try { p = await lookup(code, { onStatus: (m) => { const el = $('#lstat'); if (el) el.textContent = m; } }); }
  catch (e) {
    if (!e.web) { view.innerHTML = `<div class="empty"><h2>Couldn't reach the database</h2><p class="muted">Check your internet connection and try again.</p><button class="btn" onclick="location.reload()">Try again</button></div>`; return; }
    webErr = e.message;
  }
  if (location.hash !== '#/p/' + code) return; // user moved on
  if (!p) return notFound(code, webErr);
  const pr = prefs();
  const a = analyse(p, pr);
  remember(p, a);
  const fav = (store.get('ll.history', []).find((h) => h.code === p.code) || {}).fav;

  const nutRow = (label, key, v) => {
    if (v === null) return '';
    const max = { sugar: 45, fat: 35, satfat: 10, salt: 3 }[key];
    const l = a.lv[key] || 'low';
    return `<div class="r l-${l}"><span>${label}</span><span class="bar"><i style="width:${Math.min(100, (v / max) * 100)}%"></i></span><span class="val">${fmt(v)} g</span></div>`;
  };
  const nut = [nutRow('Sugar', 'sugar', a.n.sugar), nutRow('Salt', 'salt', a.n.salt), nutRow('Saturated fat', 'satfat', a.n.satfat), nutRow('Total fat', 'fat', a.n.fat)].join('');
  const facts = [
    a.n.kcal !== null && `${Math.round(a.n.kcal)} kcal`, a.n.protein !== null && `Protein ${fmt(a.n.protein)} g`,
    a.n.fibre !== null && `Fibre ${fmt(a.n.fibre)} g`, a.n.carbs !== null && `Carbs ${fmt(a.n.carbs)} g`,
    a.nova && `NOVA ${a.nova}`, p.quantity && `Pack ${esc(p.quantity)}`,
  ].filter(Boolean);

  const ing = a.items.map((it) => {
    const shown = it.flags.filter((f) => f.level !== 'ok');
    const top = shown.find((f) => f.level === it.level) || shown[0];
    const tagTxt = it.level === 'bad' ? 'Avoid' : it.level === 'warn' ? 'Caution' : it.level === 'good' ? 'Good' : '';
    return `<li><details class="${it.level}"${it.level === 'bad' ? '' : ''}>
      <summary><span class="dot d-${it.level}"></span><span>${esc(it.text)}</span>${tagTxt ? `<span class="tag">${tagTxt}</span>` : ''}</summary>
      <div class="why">${shown.length ? shown.map((f) => `<b>${esc(f.name)}</b><p>${esc(f.why)}</p>`).join('') : '<p class="muted">Nothing of concern found for this ingredient.</p>'}</div>
    </details></li>`;
  }).join('');
  const extras = a.extraAdditives.length ? `<p class="small muted" style="margin-top:10px">Also listed by the database: ${a.extraAdditives.map((x) => `<span class="dot d-${esc(x.level)}"></span>${esc(x.name)}`).join(', ')}</p>` : '';

  const sw = swapsFor(p);
  const web = p._web || (p._source || '').includes('Web search');
  view.innerHTML = `
    <section class="phead">${img(p)}<div><h1>${esc(nameOf(p))}</h1><div class="brandname">${esc(p.brands || '')}</div></div></section>
    <div class="verdict v-${a.verdict}">
      <div class="big">${a.verdict === 'unknown' ? '?' : a.score}</div>
      <div><div class="lab">${VERDICT[a.verdict]}</div>${a.reasons.length ? `<ul>${a.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}</div>
    </div>
    ${web ? `<div class="webnote"><b>Found on the web${p._confidence ? ` (${esc(p._confidence)} confidence)` : ''}.</b> Check it against the pack; tap Fix details if anything is off.${(p._web || []).length ? `<div class="srcs">${p._web.map((w) => `<a href="${esc(w.uri)}" target="_blank" rel="noopener">${esc(w.title || 'source')}</a>`).join('')}</div>` : ''}</div>` : ''}
    ${a.warnings.length ? `<div class="warnbox">${a.warnings.map((w) => `<div>⚠ ${esc(w)}</div>`).join('')}</div>` : ''}
    <div class="actions">
      <button class="btn ghost" id="fav">${fav ? '★ Saved' : '☆ Save'}</button>
      <button class="btn ghost" id="again">Scan another</button>
      <a class="btn ghost" href="#/add/${esc(p.code)}">${a.hasIngredients ? 'Fix details' : 'Add ingredients'}</a>
    </div>

    <section class="sec"><h2>Ingredients</h2>
      ${a.hasIngredients ? `<div class="legend"><span><span class="dot d-bad"></span>Avoid ${a.counts.bad}</span><span><span class="dot d-warn"></span>Caution ${a.counts.warn}</span><span><span class="dot d-good"></span>Good ${a.counts.good}</span><span>Tap any item for details</span></div><ul class="ing">${ing}</ul>${extras}`
        : `<div class="empty" style="margin-top:0"><p>The database has no ingredient list for this product.${p._webError ? ` Web search: ${esc(p._webError)}` : ''}</p>
            <div class="actions" style="justify-content:center">${hasAI() ? `<button class="btn" id="webBtn">Search the web</button>` : ''}<a class="btn sun" href="#/add/${esc(p.code)}">Add from label photo</a></div></div>`}
    </section>

    ${nut || facts.length ? `<section class="sec"><h2>Nutrition per 100 ${a.drink ? 'ml' : 'g'}</h2><div class="nut">${nut}</div>${facts.length ? `<div class="facts">${facts.map((f) => `<span>${f}</span>`).join('')}</div>` : ''}</section>` : ''}

    <section class="sec"><h2>Better choices</h2>
      ${sw ? `<div class="swapcard"><h3>Simple swaps for ${esc(sw.label.toLowerCase())}</h3><ul>${sw.swaps.map((s) => `<li><b>${esc(s.title)}</b><span>${esc(s.note)}</span></li>`).join('')}</ul></div>` : ''}
      <div id="alts"><div class="loading" style="padding:24px 0"><div class="spin"></div>Finding better products sold in India…</div></div>
    </section>

    <p class="source">Data: ${esc(p._source)}. Scores are this app's own estimate, not medical advice.</p>`;

  $('#again').onclick = openScanner;
  const wb = $('#webBtn');
  if (wb) wb.onclick = () => runWeb(p.code, [p.brands, nameOf(p)].filter(Boolean).join(' '), wb);
  $('#fav').onclick = () => {
    const h = store.get('ll.history', []);
    const e = h.find((x) => x.code === p.code);
    if (e) { e.fav = !e.fav; store.set('ll.history', h); $('#fav').textContent = e.fav ? '★ Saved' : '☆ Save'; }
  };

  try {
    const list = await alternatives(p, pr);
    const box = $('#alts');
    if (!box) return;
    box.innerHTML = list.length
      ? `<p class="small muted" style="margin:14px 0 0">Same category, sold in India, scoring higher:</p><div class="alts">${list.map(({ p: q, a: qa }) =>
          `<a class="alt" href="#/p/${esc(q.code)}" style="text-decoration:none;color:inherit">${img(q)}<b>${esc(nameOf(q))}</b><span>${esc(q.brands || '')}</span><span class="pill v-${qa.verdict}">${qa.score}</span></a>`).join('')}</div>`
      : `<p class="small muted" style="margin-top:12px">${a.verdict === 'good' ? 'This is already one of the better options in its category.' : 'No higher-scoring products in this category have full data yet.'}</p>`;
  } catch { const box = $('#alts'); if (box) box.innerHTML = '<p class="small muted">Could not load alternatives right now.</p>'; }
}

function notFound(code, err) {
  view.innerHTML = `<div class="empty">
    <h2>Not found yet</h2>
    <p class="muted">Barcode ${esc(code)} isn't in the open database${hasAI() ? ' and a web search by barcode found nothing' : ''}.${err ? ` (${esc(err)})` : ''}</p>
    ${hasAI() ? `<form class="find" id="nameSearch" style="margin:16px 0 4px"><input id="hint" placeholder="Type the product name, e.g. Slurrp Farm millet noodles" aria-label="Product name" style="border:1px solid var(--line)"><button>Search web</button></form>
      <p class="small muted">Searching with the name usually works when the barcode alone doesn't.</p>`
    : `<p class="small muted">Tip: turn on free web search in <a href="#/settings">My filters</a> to look up missing products automatically.</p>`}
    <div class="actions" style="justify-content:center"><a class="btn sun" href="#/add/${esc(code)}">Add from label photo</a><button class="btn ghost" data-go="home">Back</button></div>
  </div>`;
  const f = $('#nameSearch');
  if (f) f.onsubmit = (e) => { e.preventDefault(); const h = $('#hint').value.trim(); if (h) runWeb(code, h, f.querySelector('button')); };
}

async function runWeb(code, hint, btn) {
  const old = btn.textContent;
  btn.disabled = true; btn.textContent = 'Searching…';
  try {
    const p = await lookupWeb(code, hint);
    if (p) { toast('Found it'); showProduct(code); return; }
    toast('Nothing reliable found. Try a label photo.');
  } catch (e) { toast(e.message); }
  btn.disabled = false; btn.textContent = old;
}

function fmt(v) { return v >= 10 ? Math.round(v) : Math.round(v * 10) / 10; }

function remember(p, a) {
  const h = store.get('ll.history', []);
  const old = h.find((x) => x.code === p.code);
  const entry = { code: p.code, name: nameOf(p), brand: p.brands || '', img: p.image_front_small_url || '', score: a.score, verdict: a.verdict, fav: old?.fav || false, t: Date.now() };
  store.set('ll.history', [entry, ...h.filter((x) => x.code !== p.code)].slice(0, 200));
}

// ---------------- Search ----------------
async function showSearch(q) {
  view.innerHTML = `<div class="loading"><div class="spin"></div>Searching Indian products for “${esc(q)}”…</div>`;
  let list = [];
  try { list = await searchByName(q); } catch { view.innerHTML = `<div class="empty"><h2>Search failed</h2><p class="muted">The database is busy or you're offline. Try again in a minute.</p></div>`; return; }
  const pr = prefs();
  view.innerHTML = `<section class="sec"><h2>Results for “${esc(q)}”</h2>
    ${list.length ? `<ul class="list">${list.map((p) => { const a = analyse(p, pr); return `<li><a class="row" href="#/p/${esc(p.code)}" style="text-decoration:none;color:inherit">${img(p)}<span class="t"><b>${esc(nameOf(p))}</b><span>${esc(p.brands || '')}</span></span><span class="pill v-${a.verdict}">${a.verdict === 'unknown' ? '?' : a.score}</span></a></li>`; }).join('')}</ul>`
      : `<p class="muted">Nothing found. Try the brand name, or scan the barcode.</p>`}</section>`;
}

// ---------------- History ----------------
function showHistory() {
  const h = store.get('ll.history', []);
  const favs = h.filter((x) => x.fav);
  view.innerHTML = `
    ${favs.length ? `<section class="sec"><h2>Saved</h2><ul class="list">${favs.map(histRow).join('')}</ul></section>` : ''}
    <section class="sec"><h2>All scans</h2>${h.length ? `<ul class="list">${h.map(histRow).join('')}</ul>` : '<p class="muted">No scans yet.</p>'}</section>`;
}

// ---------------- Settings ----------------
function showSettings() {
  const p = prefs();
  view.innerHTML = `<section class="sec"><h2>My filters</h2><p class="muted">The app warns you when a product clashes with these.</p>
    <form class="form" id="pf">
      <div><b>Allergies</b><div class="checks" style="margin-top:8px">${Object.entries(ALLERGENS).map(([k, v]) =>
        `<label><input type="checkbox" name="al" value="${k}" ${p.allergens.includes(k) ? 'checked' : ''}>${v.label}</label>`).join('')}</div></div>
      <label>Diet<select name="diet">
        ${[['', 'No restriction'], ['vegetarian', 'Vegetarian'], ['vegan', 'Vegan'], ['jain', 'Jain']].map(([v, l]) => `<option value="${v}" ${p.diet === v ? 'selected' : ''}>${l}</option>`).join('')}
      </select></label>
      <div class="checks"><label><input type="checkbox" name="sugar" ${p.watchSugar ? 'checked' : ''}>I'm watching my sugar (diabetes, weight)</label></div>
      <div class="actions"><button class="btn">Save</button><button type="button" class="btn ghost" id="clr">Clear scan history</button></div>
    </form></section>

    <section class="sec"><h2>Web search and label reading</h2>
      <p class="muted">When a product isn't in the open database, the app searches brand sites and Indian shops for its label. It uses free AI keys that stay on this phone only.</p>
      <ul class="small steps"><li><b>Groq key</b> (console.groq.com/keys): does the web search.</li><li><b>Gemini key</b> (aistudio.google.com/apikey): reads label photos accurately.</li></ul>
      <form class="form" id="aif">
        <label class="btn ghost" style="cursor:pointer">Load keys from a file<input type="file" accept=".env,.txt,text/plain" id="keyFile" hidden></label>
        <label>Groq API key<input name="groq" type="password" autocomplete="off" spellcheck="false" value="${esc(aiSettings().groq)}" placeholder="gsk_…"></label>
        <label>Gemini API key<input name="key" type="password" autocomplete="off" spellcheck="false" value="${esc(aiSettings().key)}" placeholder="Paste key"></label>
        <details><summary class="muted small" style="cursor:pointer;min-height:44px;display:flex;align-items:center">Advanced</summary>
          <div class="grid2"><label>Gemini model<input name="model" value="${esc(aiSettings().model)}"></label>
          <label>Groq model<input name="groqModel" value="${esc(aiSettings().groqModel)}"></label></div>
          <p class="small muted">Change only if a provider retires a model.</p></details>
        <div class="actions"><button class="btn">Save keys</button><button type="button" class="btn ghost" id="tk">Test keys</button></div>
        <p class="small muted" id="tkOut"></p>
      </form></section>

    <section class="sec"><h2>Your library</h2>
      <p class="muted"><b>${Object.keys(store.get('ll.mine', {})).length}</b> products added from the web or label photos, saved on this phone. Back them up now and then so a phone change doesn't lose them.</p>
      <div class="actions"><button class="btn ghost" id="exp">Download backup</button><label class="btn ghost">Restore backup<input type="file" accept="application/json,.json" id="imp" hidden></label></div>
    </section>`;
  const saveAI = () => {
    const f = $('#aif');
    store.set('ll.ai', { key: f.key.value.trim(), groq: f.groq.value.trim(), model: f.model.value.trim(), groqModel: f.groqModel.value.trim() });
  };
  $('#aif').onsubmit = (e) => { e.preventDefault(); saveAI(); toast('Keys saved on this phone'); };
  $('#keyFile').onchange = async (e) => {
    const k = keysFromText(await e.target.files[0].text());
    e.target.value = '';
    const f = $('#aif');
    if (k.groq) f.groq.value = k.groq;
    if (k.key) f.key.value = k.key;
    if (!k.groq && !k.key) return toast('No GROQ_API_KEY or GEMINI_KEYS line in that file');
    saveAI(); toast('Keys loaded');
  };
  $('#tk').onclick = async () => {
    saveAI(); $('#tkOut').textContent = 'Testing…';
    $('#tkOut').textContent = await testKeys();
  };
  $('#exp').onclick = () => {
    const blob = new Blob([JSON.stringify({ app: 'label-lens', v: 1, mine: store.get('ll.mine', {}), history: store.get('ll.history', []), prefs: store.get('ll.prefs', {}) })], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `label-lens-backup-${new Date().toLocaleDateString('en-CA')}.json`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $('#imp').onchange = async (e) => {
    try {
      const d = JSON.parse(await e.target.files[0].text());
      if (d.app !== 'label-lens') throw 0;
      store.set('ll.mine', { ...store.get('ll.mine', {}), ...d.mine });
      const h = store.get('ll.history', []);
      store.set('ll.history', [...h, ...(d.history || []).filter((x) => !h.some((y) => y.code === x.code))]);
      toast('Backup restored'); showSettings();
    } catch { toast('That file is not a Label Lens backup'); }
  };
  $('#pf').onsubmit = (e) => {
    e.preventDefault();
    const f = e.target;
    store.set('ll.prefs', { allergens: [...f.querySelectorAll('[name=al]:checked')].map((x) => x.value), diet: f.diet.value, watchSugar: f.sugar.checked });
    toast('Saved');
  };
  $('#clr').onclick = () => {
    const btn = $('#clr');
    if (btn.dataset.sure) { store.set('ll.history', []); toast('History cleared'); btn.textContent = 'Clear scan history'; delete btn.dataset.sure; }
    else { btn.dataset.sure = 1; btn.textContent = 'Tap again to confirm'; }
  };
}

// ---------------- Add from label photo ----------------
async function showAdd(code) {
  const existing = code ? (await lookup(code, { web: false }).catch(() => null)) || {} : {};
  const n = existing.nutriments || {};
  view.innerHTML = `<section class="sec"><h2>Add from the label</h2>
    <p class="muted">Take a clear, close photo of the <b>ingredients</b> panel. The app reads the text; check it and fix any mistakes before saving.</p>
    <form class="form" id="af">
      <div class="grid2">
        <label>Barcode<input name="code" inputmode="numeric" value="${esc(code)}" required pattern="\\d{8,14}"></label>
        <label>Brand<input name="brand" value="${esc(existing.brands || '')}"></label>
      </div>
      <label>Product name<input name="name" value="${esc(existing.product_name || '')}" required></label>
      <label class="btn sun" style="cursor:pointer">📷 Photo of ingredients<input type="file" accept="image/*" capture="environment" id="ocrFile" hidden></label>
      <div id="ocrState" hidden><div class="progress"><i id="ocrBar"></i></div><p class="small muted" id="ocrMsg">Loading text reader…</p></div>
      <label>Ingredients<textarea name="ing" placeholder="Ingredients: Ragi flour (40%), whole wheat flour…">${esc(existing.ingredients_text || '')}</textarea></label>
      <details><summary class="muted" style="cursor:pointer;min-height:44px;display:flex;align-items:center">Nutrition per 100 g (optional, improves the score)</summary>
        <div class="grid2" style="margin-top:10px">
          ${[['kcal', 'Energy (kcal)', 'energy-kcal_100g'], ['sugar', 'Total sugar (g)', 'sugars_100g'], ['satfat', 'Saturated fat (g)', 'saturated-fat_100g'], ['fat', 'Total fat (g)', 'fat_100g'], ['sodium', 'Sodium (mg)', 'sodium_100g'], ['protein', 'Protein (g)', 'proteins_100g'], ['fibre', 'Fibre (g)', 'fiber_100g']]
            .map(([k, l, key]) => `<label>${l}<input name="${k}" inputmode="decimal" value="${n[key] != null ? esc(k === 'sodium' ? Math.round(n[key] * 1000) : n[key]) : ''}"></label>`).join('')}
        </div></details>
      <div class="actions"><button class="btn">Save and check</button><button type="button" class="btn ghost" data-go="home">Cancel</button></div>
    </form></section>`;

  $('#ocrFile').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    $('#ocrState').hidden = false;
    if (hasVision()) {
      $('#ocrBar').style.width = '40%'; $('#ocrMsg').textContent = 'Reading the label with Gemini…';
      try {
        const d = await readLabel(file);
        const q = toProduct('', d);
        const f = $('#af');
        if (q.product_name && !f.name.value) f.name.value = q.product_name;
        if (q.brands && !f.brand.value) f.brand.value = q.brands;
        if (q.ingredients_text) f.ing.value = q.ingredients_text;
        const nm = q.nutriments;
        const set = (k, v) => { if (v !== undefined) f[k].value = v; };
        set('kcal', nm['energy-kcal_100g']); set('sugar', nm.sugars_100g); set('satfat', nm['saturated-fat_100g']); set('fat', nm.fat_100g);
        set('sodium', nm.sodium_100g !== undefined ? Math.round(nm.sodium_100g * 1000) : undefined); set('protein', nm.proteins_100g); set('fibre', nm.fiber_100g);
        if (q.categories_tags.length) f.dataset.cats = JSON.stringify(q.categories_tags);
        $('#ocrBar').style.width = '100%';
        $('#ocrMsg').textContent = q.ingredients_text ? 'Done. Check the text and numbers, then save. You can add a photo of the nutrition table too.' : 'No ingredient list found in that photo. Try a closer one.';
        return;
      } catch (err) { $('#ocrMsg').textContent = err.message + ' Using the basic reader instead…'; }
    }
    try {
      const text = await ocr(file, (pct, msg) => { $('#ocrBar').style.width = pct + '%'; $('#ocrMsg').textContent = msg; });
      const ing = extractIngredientsFromOcr(text);
      $('[name=ing]').value = ing;
      $('#ocrMsg').textContent = ing ? 'Done. Check the text below and fix any misread words.' : 'Could not find text. Try a closer, sharper photo in good light.';
    } catch (err) {
      console.error(err);
      $('#ocrMsg').textContent = 'The text reader could not load. You can type the ingredients instead.';
    }
  };

  $('#af').onsubmit = (e) => {
    e.preventDefault();
    const f = e.target;
    const v = (k) => (f[k].value.trim() === '' ? undefined : +f[k].value.replace(',', '.'));
    const sodium = v('sodium');
    const product = {
      ...existing, code: f.code.value.trim(), product_name: f.name.value.trim(), brands: f.brand.value.trim(),
      ingredients_text: f.ing.value.trim(), ingredients_text_en: f.ing.value.trim(),
      nutriments: {
        ...n,
        'energy-kcal_100g': v('kcal'), sugars_100g: v('sugar'), 'saturated-fat_100g': v('satfat'), fat_100g: v('fat'),
        sodium_100g: sodium !== undefined ? sodium / 1000 : undefined, salt_100g: sodium !== undefined ? (sodium / 1000) * 2.5 : undefined,
        proteins_100g: v('protein'), fiber_100g: v('fibre'),
      },
    };
    delete product._source; delete product._sourceId; delete product._web; delete product._confidence; delete product._webError;
    if (f.dataset.cats && !(product.categories_tags || []).length) product.categories_tags = JSON.parse(f.dataset.cats);
    saveMine(product);
    toast('Saved on this phone');
    go('#/p/' + product.code);
  };
}

let tesseractLoading;
async function ocr(file, onProgress) {
  if (!window.Tesseract) {
    tesseractLoading ||= new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
      s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
    onProgress(5, 'Loading text reader (first time only)…');
    await tesseractLoading;
  }
  const { data } = await window.Tesseract.recognize(file, 'eng', {
    logger: (m) => {
      if (m.status === 'recognizing text') onProgress(20 + m.progress * 80, `Reading label… ${Math.round(m.progress * 100)}%`);
      else onProgress(15, 'Preparing…');
    },
  });
  return data.text || '';
}

// ---------------- Scanner ----------------
let stream, scanning = false, zxing;
const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];

async function openScanner() {
  const box = $('#scanner'), video = $('#cam');
  box.hidden = false;
  $('#scanHint').textContent = 'Point the camera at the barcode';
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
  } catch {
    $('#scanHint').textContent = 'Camera not available. Allow camera access, or use “Scan from photo”.';
    return;
  }
  video.srcObject = stream;
  await video.play().catch(() => {});
  scanning = true;

  if ('BarcodeDetector' in window) {
    const det = new window.BarcodeDetector({ formats: FORMATS });
    const tick = async () => {
      if (!scanning) return;
      try { const r = await det.detect(video); if (r[0]) return found(r[0].rawValue); } catch {}
      requestAnimationFrame(tick);
    };
    tick();
  } else if (window.ZXing) {
    const hints = new Map([[window.ZXing.DecodeHintType.POSSIBLE_FORMATS, [window.ZXing.BarcodeFormat.EAN_13, window.ZXing.BarcodeFormat.EAN_8, window.ZXing.BarcodeFormat.UPC_A, window.ZXing.BarcodeFormat.UPC_E]]]);
    zxing = new window.ZXing.BrowserMultiFormatReader(hints, 300);
    zxing.decodeFromVideoElementContinuously(video, (res) => { if (res && scanning) found(res.getText()); });
  } else {
    $('#scanHint').textContent = 'Live scanning is not supported here. Use “Scan from photo”.';
  }
}

function closeScanner() {
  scanning = false;
  try { zxing?.reset(); } catch {}
  zxing = null;
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  $('#scanner').hidden = true;
}

function found(code) {
  if (!scanning) return;
  navigator.vibrate?.(60);
  closeScanner();
  go('#/p/' + code);
}

$('#scanClose').onclick = closeScanner;
$('#scanFile').onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  $('#scanHint').textContent = 'Reading photo…';
  const bmp = await createImageBitmap(file);
  let code = null;
  if ('BarcodeDetector' in window) {
    try { code = (await new window.BarcodeDetector({ formats: FORMATS }).detect(bmp))[0]?.rawValue; } catch {}
  }
  if (!code && window.ZXing) {
    const url = URL.createObjectURL(file);
    try { code = (await new window.ZXing.BrowserMultiFormatReader().decodeFromImageUrl(url)).getText(); } catch {}
    URL.revokeObjectURL(url);
  }
  if (code) { scanning = true; found(code); }
  else $('#scanHint').textContent = 'No barcode found in that photo. Try a closer one.';
};

// ---------------- Start ----------------
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
route();
