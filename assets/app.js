/* Mu'jam al-Lughah al-'Arabiyyah al-Mu'asirah (معجم اللغة العربية المعاصرة)
 * Karya Dr. Ahmad Mukhtar 'Umar (ت ١٤٢٤هـ)
 * Data luar talian: data/meta.js, data/indeks.js, data/bab_01.js .. data/bab_28.js
 * Imbasan PDF asal: معجم اللغة العربية المعاصرة (1).pdf
 */
(() => {
'use strict';

// ---------- helpers ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const HAR = /[ً-ٰٟـ]/g;
const stripH = s => (s || '').replace(HAR, '');
const normC = s => s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
const norm = s => normC(stripH(s || '').trim());
const AR_DIG = '٠١٢٣٤٥٦٧٨٩';
const arNum = n => String(n).replace(/\d/g, d => AR_DIG[d]);
const enNum = s => String(s || '').replace(/[٠-٩]/g, d => AR_DIG.indexOf(d));
const fmt = n => Number(n || 0).toLocaleString('en-US');
const LETTERS = 'أبتثجحخدذرزسشصضطظعغفقكلمنهوي';
const enc = encodeURIComponent;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const store = {
  get(k, d) { try { const v = localStorage.getItem('mjm.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mjm.' + k, JSON.stringify(v)); } catch { /* storage unavailable */ } }
};
const icon = (id, cls = '') => `<svg aria-hidden="true" class="${cls}"><use href="#${id}"/></svg>`;

// ---------- settings ----------
const S = Object.assign({ size: 24, harakat: true, rootMark: true, theme: 'auto', motion: true, palette: 'nila' }, store.get('settings', {}));
function applySettings() {
  const root = document.documentElement;
  root.style.setProperty('--ar-size', S.size + 'px');
  root.dataset.theme = S.theme;
  root.dataset.palette = S.palette || 'nila';
  document.body.classList.toggle('no-motion', !S.motion || matchMedia('(prefers-reduced-motion: reduce)').matches);
  document.body.classList.toggle('no-rootmark', !S.rootMark);
  const dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.appearance = dark ? 'dark' : 'light';
  const thUse = $('#btnTheme use');
  if (thUse) thUse.setAttribute('href', dark ? '#i-sun' : '#i-moon');
  store.set('settings', S);
}
const motionAllowed = () => S.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches;
const H = s => S.harakat ? (s || '') : stripH(s);

// ---------- data & indexing ----------
const META = window.MJ_META;
const PDF_FILE = encodeURI(META.pdf || 'معجم اللغة العربية المعاصرة (1).pdf');
const pdfHref = hlm => `${PDF_FILE}#page=${hlm || 1}`;

const DOMAIN_MAP = new Map((META.bidang || []).map(d => [d.kod, d]));
const POS_INFO = {
  'فعل': { label: 'فعل', ms: 'Kata Kerja (Fi\'il)' },
  'مفرد': { label: 'مفرد', ms: 'Kata Nama Tunggal (Mufrad)' },
  'جمع': { label: 'جمع', ms: 'Kata Nama Jamak (Jama\' / Ism Jama\')' },
  'مثنى': { label: 'مثنى', ms: 'Kata Nama Dua (Muthanna)' },
  'كلمة وظيفية': { label: 'كلمة وظيفية', ms: 'Kata Tugas / Partikel' },
};

const MJ = { bab: {}, waiters: {} };
window.MJ_LOAD = (kind, b, arr) => {
  MJ[kind][b] = arr;
  (MJ.waiters[kind + b] || []).forEach(w => w.res(arr));
  delete MJ.waiters[kind + b];
};
function load(kind, b) {
  if (MJ[kind][b]) return Promise.resolve(MJ[kind][b]);
  return new Promise((res, rej) => {
    const key = kind + b;
    if (!MJ.waiters[key]) {
      MJ.waiters[key] = [];
      const s = document.createElement('script');
      s.src = `data/${kind}_${String(b).padStart(2, '0')}.js`;
      s.onerror = () => { (MJ.waiters[key] || []).forEach(w => w.rej(new Error('Gagal memuat ' + s.src))); delete MJ.waiters[key]; };
      document.head.appendChild(s);
    }
    MJ.waiters[key].push({ res, rej });
  });
}

// Build in-memory index from window.MJ_IDX
// Row format: [id, kata, kata_berbaris, akar, akar_jarak, jenis, hlm, jilid, bidang?]
const E = [], byId = new Map(), roots = new Map(), rootsSpaced = new Map(), rootsN = new Map(), byBab = {}, byDomain = new Map();
(() => {
  const cnt = {};
  (window.MJ_IDX || []).forEach((r, i) => {
    const b = +r[0].split('.')[0];
    const p = (cnt[b] = (cnt[b] || 0) + 1) - 1;
    const doms = r[8] ? r[8].split(',') : [];
    const e = {
      i,
      id: r[0],
      k: r[1],
      kb: r[2] || r[1],
      a: r[3],
      aj: r[4] || (r[3] ? [...r[3]].join(' ') : ''),
      jenis: r[5] || 'مفرد',
      hlm: r[6] || 1,
      jilid: r[7] || 1,
      doms,
      b,
      p,
      nk: norm(r[1])
    };
    E.push(e);
    byId.set(e.id, e);
    (byBab[b] = byBab[b] || []).push(e);
    if (e.a) {
      if (!roots.has(e.a)) {
        roots.set(e.a, []);
        rootsSpaced.set(e.a, e.aj);
      }
      roots.get(e.a).push(e);
      const na = norm(e.a);
      if (!rootsN.has(na)) rootsN.set(na, e.a);
    }
    for (const d of doms) {
      if (!byDomain.has(d)) byDomain.set(d, []);
      byDomain.get(d).push(e);
    }
  });
  window.MJ_IDX = null;
})();

const textOf = e => MJ.bab[e.b] ? MJ.bab[e.b][e.p] : null;
let loadedCount = 0;
async function prefetchAll(onProgress) {
  for (let b = 1; b <= 28; b++) {
    if (!MJ.bab[b]) { try { await load('bab', b); } catch { /* reported on use */ } await sleep(20); }
    loadedCount = Object.keys(MJ.bab).length;
    onProgress && onProgress(loadedCount);
  }
}
let prefetchP = null;
const ensureAll = cb => (prefetchP = prefetchP || prefetchAll(cb), cb && prefetchP.then(() => cb(28)), prefetchP);

// ---------- Root letter highlighter in headword ----------
const HAMZA = 'ءأإآاؤئى';
const WEAK = 'اويى';
const isMark = code => (code >= 0x064b && code <= 0x065f) || code === 0x0670 || code === 0x0640;
function eqRoot(ch, rl) {
  if (ch === rl) return true;
  if (HAMZA.includes(rl) && HAMZA.includes(ch)) return true;
  if ((rl === 'و' || rl === 'ي') && WEAK.includes(ch)) return true;
  return false;
}
function markWordRoot(w, letters) {
  if (!letters || !letters.length) return esc(w);
  const hits = [];
  let k = 0;
  for (let i = 0; i < w.length && k < letters.length; i++) {
    if (isMark(w.charCodeAt(i))) continue;
    if (eqRoot(w[i], letters[k])) {
      hits.push(i);
      k++;
      if (k < letters.length && letters[k] === letters[k - 1] && /^[ً-ْ]*ّ/.test(w.slice(i + 1, i + 4))) k++;
    }
  }
  const last = letters[letters.length - 1];
  const need = letters.length - ((last === 'و' || last === 'ي') ? 1 : 0);
  if (k < need) return esc(w);
  let html = '', pos = 0;
  for (const i of hits) {
    let e = i + 1;
    while (e < w.length && isMark(w.charCodeAt(e))) e++;
    html += esc(w.slice(pos, i)) + '<span class="rl-mark">' + esc(w.slice(i, e)) + '</span>';
    pos = e;
  }
  return html + esc(w.slice(pos));
}
function headwordHTML(hw, rootCompact, allowMark = false) {
  const disp = H(hw);
  if (!allowMark || !S.rootMark || !rootCompact || rootCompact.length < 2) return esc(disp);
  const letters = [...stripH(rootCompact)];
  return disp.split(/(\s+|\/)/).map(part => (/^\s+$|^\/$/.test(part) || stripH(part).length < 2 ? esc(part) : markWordRoot(part, letters))).join('');
}

// ---------- Entry Parsing for Mu'jam al-Lughah al-Mu'asirah ----------
const MORPH_ABBR = {
  'ج': 'Jamak (الجمع)',
  'جج': 'Jamak kepada Jamak (جمع الجمع)',
  'مؤ': 'Muannas (المؤنث)',
  'مث': 'Muthanna / Kata Dua (المثنى)',
  'مذ': 'Muzakkar (المذكر)',
  'مف': 'Mufrad / Tunggal (المفرد)'
};

function parseEntry(e, rawText) {
  const s = (rawText || '').trim();
  const lines = s.split('\n').map(l => l.trim()).filter(Boolean);
  let head = e.kb;
  let forms = '';
  let bodyLines = [];

  if (lines.length) {
    const first = lines[0];
    // Pattern 1: "headword [jenis]: rest" or "headword [jenis]"
    const mBr = first.match(/^([^\[\]:•°]{1,95}?)\s*\[([^\[\]]+)\]\s*:?\s*(.*)$/);
    if (mBr) {
      head = mBr[1].trim() || head;
      let rest = mBr[3].trim();
      // Check if rest starts with morphological forms like "ج ...:" or "مف ...:" or "مؤ ...:"
      const mMorph = rest.match(/^((?:ج|جج|مف|مؤ|مث|مذ)\s+[^:•°١-٩]{1,75}?)\s*:\s*(.*)$/);
      if (mMorph) {
        forms = mMorph[1].trim();
        rest = mMorph[2].trim();
      }
      if (rest) bodyLines.push(rest);
    } else if (e.jenis === 'فعل') {
      // Verb first line is typically full conjugation: "رأَبَ يَرأَب، رَأْبًا، فهو رائب، والمفعول مَرْءوب"
      // Or has a colon after conjugation
      const colonIdx = first.indexOf(':');
      if (colonIdx > 0 && colonIdx < 120 && !first.slice(0, colonIdx).includes('"')) {
        forms = first.slice(0, colonIdx).trim();
        const rest = first.slice(colonIdx + 1).trim();
        if (rest) bodyLines.push(rest);
      } else {
        forms = first;
      }
    } else {
      bodyLines.push(first);
    }
    for (let i = 1; i < lines.length; i++) bodyLines.push(lines[i]);
  }

  // Group bodyLines into structured items:
  // - sense: starts with "١ - " or "٢ - "
  // - sub: starts with "• "
  // - ctx: starts with "° "
  // - plain: general definition paragraph
  const items = [];
  for (const ln of bodyLines) {
    const mSense = ln.match(/^([١-٩][٠-٩]?)\s*-\s*(.+)$/);
    if (mSense) {
      items.push({ type: 'sense', num: mSense[1], text: mSense[2].trim() });
    } else if (ln.startsWith('•')) {
      items.push({ type: 'sub', text: ln.slice(1).trim() });
    } else if (ln.startsWith('°')) {
      items.push({ type: 'ctx', text: ln.slice(1).trim() });
    } else {
      // Check if line contains multiple senses or inline "•"
      items.push({ type: 'plain', text: ln });
    }
  }

  return { head, root: e.a, rootSpaced: e.aj, jenis: e.jenis, forms, items };
}

function wrapWords(str, click) {
  const h = esc(str);
  return click ? h.replace(/[ء-ي][ء-ٰٟ]*/g, w => `<span class="wd">${w}</span>`) : h;
}

function renderInlineFragment(str, click) {
  // Handle:
  // 1. Printed page markers: ⦗٥٠⦘
  // 2. Domain abbreviations: (طب), (كم), etc.
  // 3. Quoted examples: "..."
  // 4. Inline contextual expressions: ° ...
  let out = '', last = 0;
  const re = /⦗([٠-٩0-9]+)⦘|"([^"]{1,450})"|\(([^()]{1,25})\)/g;
  let m;
  while ((m = re.exec(str))) {
    out += wrapWords(str.slice(last, m.index), click);
    if (m[1] != null) {
      const pgNum = enNum(m[1]);
      out += `<a class="pg-mark" href="${pdfHref(pgNum)}" target="_blank" rel="noopener" title="Buka halaman cetak ${pgNum}">hlm. ${m[1]}</a>`;
    } else if (m[2] != null) {
      out += `<span class="ex">«${wrapWords(m[2], click)}»</span>`;
    } else if (m[3] != null) {
      const inner = stripH(m[3]).trim();
      const dom = DOMAIN_MAP.get(inner);
      if (dom) {
        out += `<a class="dom-badge" href="#/bidang/${enc(dom.kod)}" title="${esc(dom.ar)} — ${esc(dom.ms)}">(${esc(m[3])}) <small>${esc(dom.ms)}</small></a>`;
      } else {
        out += `<span style="color:var(--muted)">(${wrapWords(m[3], click)})</span>`;
      }
    }
    last = m.index + m[0].length;
  }
  out += wrapWords(str.slice(last), click);
  // Highlight morphological abbreviations (ج، مف، مؤ، مث، مذ)
  out = out.replace(/(^|[\s:،])(جج|ج|مف|مؤ|مث|مذ)(?=\s)/g, (full, pre, abbr) =>
    `${pre}<abbr title="${esc(MORPH_ABBR[abbr] || abbr)}" style="color:var(--blue);font-weight:700;cursor:help">${abbr}</abbr>`
  );
  return out;
}

function renderRich(raw, click = true) {
  // Bersihkan tanda petik berlebihan yang membalut ayat al-Quran: " ﴿...﴾ " -> ﴿...﴾
  const s = H(raw).replace(/"\s*(﴿[^﴾]+﴾)\s*"/g, '$1');
  let out = '', i = 0;
  const qRe = /﴿([^﴾]+)﴾/g;
  let m;
  while ((m = qRe.exec(s))) {
    out += renderWithCtx(s.slice(i, m.index), click);
    out += `<span class="qr"><span class="badge">القرآن الكريم</span>﴿${wrapWords(m[1].trim(), click)}﴾</span>`;
    i = m.index + m[0].length;
  }
  out += renderWithCtx(s.slice(i), click);
  return out;
}

function renderWithCtx(segment, click) {
  if (!segment.includes('°')) return renderInlineFragment(segment, click);
  const parts = segment.split('°');
  let html = renderInlineFragment(parts[0], click);
  for (let k = 1; k < parts.length; k++) {
    const p = parts[k].trim();
    if (!p) continue;
    html += `<span class="ctx-exp"><span class="ctx-mark">Ungkapan</span>° ${renderInlineFragment(p, click)}</span>`;
  }
  return html;
}

function renderSubEntry(text, click = true) {
  const s = H(text);
  const colonIdx = s.indexOf(':');
  if (colonIdx > 0 && colonIdx < 90) {
    const subHw = s.slice(0, colonIdx).trim();
    const rest = s.slice(colonIdx + 1).trim();
    return `<div class="sub-ent ar"><span class="sub-bullet">•</span><span class="sub-hw">${wrapWords(subHw, click)}</span>: ${renderRich(rest, click)}</div>`;
  }
  return `<div class="sub-ent ar"><span class="sub-bullet">•</span>${renderRich(text, click)}</div>`;
}

function firstMeaning(e) {
  const t = textOf(e);
  if (!t) return '';
  const p = parseEntry(e, t);
  for (const it of p.items) {
    let txt = it.text.replace(/⦗[٠-٩0-9]+⦘/g, '').trim();
    if (it.type === 'sub' && txt.includes(':')) txt = txt.split(':').slice(1).join(':').trim();
    if (txt) return txt;
  }
  return p.forms || t;
}

// ---------- Search & Morphological Root Guessing ----------
const PREFIXES = ['وال', 'فال', 'بال', 'كال', 'لل', 'ال', 'و', 'ف', 'ب', 'ل', 'ك', 'س', 'أ', 'ت', 'ي', 'ن', 'م', 'است', 'مست', 'مت', 'من', 'مف', 'ان', 'إ'];
const SUFFIXES = ['هما', 'هم', 'هن', 'ها', 'كم', 'نا', 'ه', 'ك', 'ي', 'ات', 'ون', 'ين', 'ان', 'ية', 'يه', 'ة', 'ه', 'ا', 'ت'];

function searchWords(q, typeFilter = '', limit = 400) {
  const n = norm(q);
  if (!n) return [];
  const withH = q !== stripH(q);
  const res = [];
  for (const e of E) {
    if (typeFilter && e.jenis !== typeFilter) continue;
    if (!e.nk) continue;
    let sc = -1;
    const words = e.nk.split(/[\s/،,]+/).filter(Boolean);
    if (e.nk === n || words[0] === n) sc = withH && e.kb === q.trim() ? -1 : 0;
    else if (words.includes(n)) sc = 0.5;
    else if (e.nk.startsWith(n) || words.some(w => w.startsWith(n))) sc = 1 + (e.nk.length - n.length) / 50;
    else if (n.length >= 2 && e.nk.includes(n)) sc = 3 + e.nk.length / 50;
    else continue;
    res.push([sc, e]);
  }
  res.sort((a, b) => a[0] - b[0] || a[1].i - b[1].i);
  return res.slice(0, limit).map(r => r[1]);
}

function lemmaGuess(q) {
  const n = norm(q);
  const seen = new Set();
  const out = [];
  const add = w => { if (w.length >= 2 && !seen.has(w)) { seen.add(w); out.push(w); } };
  add(n);
  for (const p of PREFIXES) if (n.startsWith(p)) add(n.slice(p.length));
  for (const w of [...out]) for (const s of SUFFIXES) if (w.endsWith(s)) add(w.slice(0, -s.length));
  const hits = [];
  const ids = new Set();
  for (const w of out) {
    for (const e of E) {
      if ((e.nk === w || e.nk.split(/[\s/]+/).includes(w)) && !ids.has(e.id)) {
        ids.add(e.id);
        hits.push(e);
      }
    }
  }
  return hits;
}

/** Teka akar bagi kata terbitan (contoh: «مستشفى» -> شفي، «استغفار» -> غفر) */
let allRootsList = null;
function guessRoots(q) {
  const w = norm(q).replace(/\s+/g, '');
  if (w.length < 3) return [];
  if (!allRootsList) {
    allRootsList = [...roots.keys()].map(r => ({ r, L: [...norm(r)], count: roots.get(r).length }));
  }
  const out = [];
  for (const { r, L, count } of allRootsList) {
    if (L.length < 3 || L.length > 5) continue;
    let k = 0, first = -1, last = -1, weakSubs = 0;
    for (let i = 0; i < w.length && k < L.length; i++) {
      if (eqRoot(w[i], L[k])) {
        if (w[i] !== L[k] && !(HAMZA.includes(w[i]) && HAMZA.includes(L[k]))) weakSubs++;
        else if (L[k] === 'ا' && w[i] === 'ا' && i > 0) weakSubs++;
        if (first < 0) first = i;
        last = i;
        k++;
      }
    }
    const weakEnd = L[L.length - 1] === 'و' || L[L.length - 1] === 'ي';
    if (k < L.length - (weakEnd ? 1 : 0)) continue;
    const span = last - first;
    const extra = w.length - k;
    let score = span * 2 + first + extra + (k < L.length ? 4 : 0) + weakSubs * 3;
    if (first === 0 && w.length >= 4 && 'متاينس'.includes(w[0])) score += 2;
    if (roots.get(r).some(e => e.nk.split(/[\s/]+/).includes(w))) score -= 25;
    out.push({ r, score, count });
  }
  out.sort((a, b) => a.score - b.score || b.count - a.count);
  return out.slice(0, 6).map(x => x.r);
}

async function searchText(q, typeFilter = '', limit = 300) {
  const n = norm(q);
  if (n.length < 2) return { list: [], total: 0 };
  await ensureAll();
  const list = [];
  let total = 0;
  for (let b = 1; b <= 28; b++) {
    const arr = MJ.bab[b];
    if (!arr) continue;
    MJ.plain = MJ.plain || {};
    MJ.normp = MJ.normp || {};
    const plain = MJ.plain[b] = MJ.plain[b] || arr.map(stripH);
    const np = MJ.normp[b] = MJ.normp[b] || plain.map(normC);
    for (let p = 0; p < np.length; p++) {
      const e = byBab[b][p];
      if (typeFilter && e.jenis !== typeFilter) continue;
      const at = np[p].indexOf(n);
      if (at < 0) continue;
      total++;
      if (list.length < limit) {
        const t = plain[p], a = Math.max(0, at - 55), z = Math.min(t.length, at + n.length + 75);
        list.push({
          e,
          snip: (a ? '… ' : '') + esc(t.slice(a, at)) + '<mark>' + esc(t.slice(at, at + n.length)) + '</mark>' + esc(t.slice(at + n.length, z)) + (z < t.length ? ' …' : '')
        });
      }
    }
  }
  return { list, total };
}

// ---------- Favourites, History & Personal Notes ----------
let FAV = store.get('fav', []), HIST = store.get('hist', []), NOTES = store.get('notes', {});
const isFav = id => FAV.includes(id);
function toggleFav(id) { FAV = isFav(id) ? FAV.filter(x => x !== id) : [id, ...FAV]; store.set('fav', FAV); return isFav(id); }
function pushHist(id) { HIST = [id, ...HIST.filter(x => x !== id)].slice(0, 60); store.set('hist', HIST); }
function getNote(id) { return NOTES[id] || ''; }
function setNote(id, txt) {
  const v = (txt || '').trim();
  if (v) NOTES[id] = v; else delete NOTES[id];
  store.set('notes', NOTES);
}

// ---------- Reading Progress Bar ----------
const readProgress = $('#readProgress');
function syncProgress() {
  if (!readProgress) return;
  const doc = document.documentElement;
  const max = doc.scrollHeight - doc.clientHeight;
  readProgress.style.width = max > 80 ? Math.min(100, (window.scrollY / max) * 100).toFixed(1) + '%' : '0%';
}
window.addEventListener('scroll', syncProgress, { passive: true });
window.addEventListener('hashchange', () => setTimeout(syncProgress, 50));

// ---------- Arabic Pronunciation (Web Speech API) ----------
function speakArabic(text, btn) {
  if (!('speechSynthesis' in window)) { toast('Pelayar ini tidak menyokong audio sebutan.'); return; }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text.split('/')[0].trim());
  utter.lang = 'ar-SA';
  utter.rate = 0.88;
  const voices = window.speechSynthesis.getVoices();
  const arVoice = voices.find(v => /^ar/i.test(v.lang));
  if (arVoice) utter.voice = arVoice;
  if (btn) {
    btn.classList.add('speaking');
    utter.onend = utter.onerror = () => btn.classList.remove('speaking');
  }
  window.speechSynthesis.speak(utter);
}

// ---------- Count-up Animation ----------
function countUp(el, to, ms = 1100) {
  if (!el) return;
  if (!motionAllowed()) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const step = t => {
    const k = Math.min(1, (t - t0) / ms);
    el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 4))));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---------- Gold Star Confetti ----------
function confetti(n = 55) {
  if (!motionAllowed()) return;
  const cv = $('#confetti');
  if (!cv) return;
  cv.hidden = false;
  const cx = cv.getContext('2d');
  const W = cv.width = innerWidth * devicePixelRatio, Ht = cv.height = innerHeight * devicePixelRatio;
  const cols = ['#C4A05A', '#F1DDA4', '#8E6A2E', '#172B4D', '#7B2334'];
  const P = Array.from({ length: n }, () => ({
    x: W / 2 + (Math.random() - .5) * W * .35,
    y: Ht * .32,
    vx: (Math.random() - .5) * 24,
    vy: -Math.random() * 24 - 7,
    r: (5 + Math.random() * 7) * devicePixelRatio,
    a: Math.random() * 6,
    va: (Math.random() - .5) * .28,
    c: cols[Math.floor(Math.random() * cols.length)],
    star: Math.random() < .5
  }));
  const t0 = performance.now();
  const step = t => {
    cx.clearRect(0, 0, W, Ht);
    for (const p of P) {
      p.vy += .65; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.fillStyle = p.c;
      if (p.star) { for (let k = 0; k < 2; k++) { cx.rotate(Math.PI / 4); cx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r); } }
      else cx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
      cx.restore();
    }
    if (t - t0 < 2800) requestAnimationFrame(step);
    else { cx.clearRect(0, 0, W, Ht); cv.hidden = true; }
  };
  requestAnimationFrame(step);
}

// ---------- Side Thumb Index ----------
const sideThumbs = $('#sideThumbs');
if (sideThumbs) {
  sideThumbs.innerHTML = META.bab.map((b, i) =>
    `<a href="#/huruf/${b.bab}" data-b="${b.bab}" title="Bab ${b.bab}: حرف ${b.nama} (${fmt(b.n)} entri)" aria-label="Huruf ${b.nama}" lang="ar">${LETTERS[i]}</a>`
  ).join('');
}
function setSideLetter(babNum) {
  if (!sideThumbs) return;
  $$('a', sideThumbs).forEach(a => a.classList.toggle('on', +a.dataset.b === babNum));
}

// ---------- UI Helpers ----------
const view = $('#view');
$('.skip-link')?.addEventListener('click', ev => { ev.preventDefault(); view.focus(); view.scrollIntoView({ block: 'start' }); });
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), 2200);
}
function setView(html, nav, activeBab = 0) {
  view.innerHTML = html;
  view.classList.remove('enter');
  void view.offsetWidth;
  view.classList.add('enter');
  view.dataset.page = nav;
  $$('[data-nav]').forEach(a => {
    const on = a.dataset.nav === nav;
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  setSideLetter(activeBab);
  window.scrollTo(0, 0);
}

const tile = e => `<a class="tile" href="#/entri/${e.id}">
  <span class="id">hlm ${e.hlm}</span>
  <span class="w ar">${headwordHTML(e.kb, e.a)}</span>
  <span class="a ar">${e.aj ? esc(e.aj) : ''}</span>
</a>`;

function resCard(e, snip) {
  const sn = snip != null ? snip : esc(H(firstMeaning(e)).slice(0, 220));
  const domBadges = (e.doms || []).slice(0, 2).map(c => {
    const d = DOMAIN_MAP.get(c);
    return d ? `<span class="tag" title="${esc(d.ms)}">(${esc(d.kod)})</span>` : '';
  }).join('');
  return `<a class="res" href="#/entri/${e.id}">
    <span class="w ar">${headwordHTML(e.kb, e.a)}</span>
    <span class="meta">
      ${e.aj ? `<span class="tag ar">${esc(e.aj)}</span>` : ''}
      <span class="tag">${esc(e.jenis)}</span>
      ${domBadges}
      <span>Jld ${e.jilid} · hlm ${e.hlm}</span>
    </span>
    ${sn ? `<span class="snip ar">${sn}</span>` : ''}
  </a>`;
}

function hashSeed(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function randomEntry() { return E[Math.floor(Math.random() * E.length)]; }

// ---------- PDF Scan Preview Modal ----------
const pdfModal = $('#pdfModal'), pdfBody = $('#pdfBody'), pdfModalTitle = $('#pdfModalTitle'), pdfExtLink = $('#pdfExtLink');
let curPdfPage = 50, pdfTrigger = null;
function openPdfModal(hlm, label = '') {
  curPdfPage = Math.max(1, Math.min(3367, +hlm || 1));
  pdfTrigger = document.activeElement;
  updatePdfModal(label);
  pdfModal.hidden = false;
  $('.pdf-card')?.focus();
}
function updatePdfModal(label = '') {
  const jilid = curPdfPage <= 833 ? 1 : curPdfPage <= 1658 ? 2 : curPdfPage <= 2523 ? 3 : 4;
  pdfModalTitle.textContent = `Jilid ${jilid} · Halaman Cetak ${curPdfPage}` + (label ? ` — ${label}` : '');
  const url = pdfHref(curPdfPage);
  pdfExtLink.href = url;
  pdfBody.innerHTML = `<iframe src="${url}" title="Imbasan PDF halaman ${curPdfPage}"></iframe>`;
}
function closePdfModal() {
  if (pdfModal.hidden) return;
  pdfModal.hidden = true;
  pdfBody.innerHTML = '';
  pdfTrigger?.focus();
}
$('#pdfCloseBtn')?.addEventListener('click', closePdfModal);
$('#pdfPrevBtn')?.addEventListener('click', () => { if (curPdfPage > 1) { curPdfPage--; updatePdfModal(); } });
$('#pdfNextBtn')?.addEventListener('click', () => { if (curPdfPage < 3367) { curPdfPage++; updatePdfModal(); } });
pdfModal?.addEventListener('click', ev => { if (ev.target === pdfModal) closePdfModal(); });

// ---------- Home View ----------
function homeHTML(q, mode, tf) {
  const maxN = Math.max(...META.bab.map(b => b.n));
  const thumbs = META.bab.map((b, i) =>
    `<a href="#/huruf/${b.bab}" title="حرف ${esc(b.nama)} · ${fmt(b.n)} entri" style="--p:${(b.n / maxN).toFixed(3)};--i:${i}"><b>${LETTERS[i]}</b><small>${fmt(b.n)}</small><i aria-hidden="true"></i></a>`
  ).join('');
  const topDoms = [...(META.bidang || [])].sort((a, b) => b.n - a.n).slice(0, 8);
  return `
  <section class="masthead" aria-labelledby="home-title">
    <div class="mast-top"><span><i class="status-dot"></i> Kamus Arab Kontemporari &amp; Turath · Dr. Ahmad Mukhtar 'Umar</span><span>EDISI DIGITAL INTERAKTIF · LUAR TALIAN</span></div>
    <div class="hero-layout">
      <div class="hero-copy">
        <div class="eyebrow">MU'JAM AL-LUGHAH AL-'ARABIYYAH AL-MU'ASIRAH</div>
        <h1 id="home-title">Khazanah bahasa,<br><em>ketepatan makna.</em></h1>
        <p class="hero-description">32,300 kata masukan berbaris penuh, 5,778 akar kata, 10,064 istilah dalam 34 bidang ilmu, serta pautan terus ke halaman imbasan PDF cetakan asal.</p>
        <p class="byline">Karya Dr. Ahmad Mukhtar 'Umar (ت ١٤٢٤هـ) · 'Alam al-Kutub, Kaherah</p>
      </div>
      <div class="hero-art">
        <div class="seal-orbit orbit-one" aria-hidden="true"></div><div class="seal-orbit orbit-two" aria-hidden="true"></div>
        <span class="seal-label">AKAR · SARAF · ISTILAH · IMBASAN</span>
        <div class="title" lang="ar">معجم <span class="r">المعاصرة</span></div>
        <span class="seal-caption">معجم اللغة العربية المعاصرة</span>
        <a class="orbit-letter ol-one" href="#/huruf/18" lang="ar" aria-label="Teroka huruf ain">ع</a>
        <a class="orbit-letter ol-two" href="#/huruf/23" lang="ar" aria-label="Teroka huruf lam">ل</a>
        <a class="orbit-letter ol-three" href="#/huruf/24" lang="ar" aria-label="Teroka huruf mim">م</a>
        <span class="art-star" aria-hidden="true">✧</span>
      </div>
    </div>
    <div class="search-panel">
      <div class="search">
        <div class="search-heading"><label for="q">Cari kata masukan, akar kata, atau istilah bidang ilmu</label><span>Tekan <kbd>/</kbd> atau <kbd>⌘K</kbd> untuk mencari</span></div>
        <div class="search-box">
          ${icon('i-search')}
          <input id="q" dir="rtl" lang="ar" placeholder="ابحث عن كلمة أو جذر أو مصطلح…" value="${esc(q)}" autocomplete="off" spellcheck="false" aria-describedby="search-help">
          <button class="icon-btn" data-kbd title="Papan kekunci Arab" aria-label="Papan kekunci Arab">${icon('i-kbd')}</button>
          <button class="search-submit" id="searchSubmit">Cari ${icon('i-right')}</button>
        </div>
        <div class="search-bottom">
          <div class="modes" role="group" aria-label="Jenis carian">
            <button class="chip ${mode === 'pintar' ? 'on' : ''}" aria-pressed="${mode === 'pintar'}" data-mode="pintar">Kata &amp; Akar</button>
            <button class="chip ${mode === 'teks' ? 'on' : ''}" aria-pressed="${mode === 'teks'}" data-mode="teks">Teks Penuh</button>
          </div>
          <div class="search-examples" id="search-help">
            <span>Cuba:</span>
            ${['علم', 'مستشفى', 'حاسوب', 'استغفار', 'مأزق'].map(w => `<button data-query="${w}" lang="ar">${w}</button>`).join('')}
          </div>
        </div>
        <div class="type-filters" role="group" aria-label="Tapis jenis kata">
          <span class="tf-lbl">Tapis:</span>
          <button class="chip ${!tf ? 'on' : ''}" data-tf="">Semua (32,300)</button>
          <button class="chip ${tf === 'فعل' ? 'on' : ''}" data-tf="فعل">Kata Kerja · أفعال (10,475)</button>
          <button class="chip ${tf === 'مفرد' ? 'on' : ''}" data-tf="مفرد">Mufrad (20,070)</button>
          <button class="chip ${tf === 'جمع' ? 'on' : ''}" data-tf="جمع">Jamak (1,362)</button>
          <button class="chip ${tf === 'كلمة وظيفية' ? 'on' : ''}" data-tf="كلمة وظيفية">Kata Tugas (369)</button>
        </div>
      </div>
    </div>
    <div class="hero-footer">
      <div><b data-count="${META.jumlah}">${fmt(META.jumlah)}</b><span>entri kamus</span></div><i></i>
      <div><b data-count="${roots.size}">${fmt(roots.size)}</b><span>akar kata</span></div><i></i>
      <div><b data-count="34">34</b><span>bidang ilmu</span></div><i></i>
      <div><b data-count="2523">2,523</b><span>halaman PDF</span></div>
      <span class="hero-offline">${icon('i-scroll')} Pautan terus ke imbasan PDF asal</span>
    </div>
  </section>
  <div id="results" aria-live="polite" aria-busy="false"></div>
  <div id="homeCards">
    <section class="section alphabet-section">
      <div class="section-head">
        <div><div class="eyebrow">28 BAB HURUF HIJAIYAH</div><h2>Susunan Akar &amp; Kata Masukan</h2></div>
        <a class="link" href="#/huruf">Teroka semua bab ${icon('i-right')}</a>
      </div>
      <nav class="thumbs" aria-label="Indeks huruf">${thumbs}</nav>
    </section>

    <section class="section discovery-grid">
      <article class="daily-card">
        <div class="card-kicker">${icon('i-spark')} <h2>Kata hari ini</h2><button type="button" class="wotd-refresh" id="wotdNext" title="Papar kata pilihan lain">${icon('i-refresh')} Kata lain</button></div>
        <div id="wotdBody"><div class="skeleton"></div><div class="skeleton"></div></div>
      </article>
      <div class="explore-stack">
        <article class="roots-panel">
          <div class="card-kicker">${icon('i-tree')} <h2>Buruj Akar Kata</h2></div>
          <p>Setiap akar membuka rangkaian kata kerja, masdar, sifat dan istilah moden dalam peta interaktif.</p>
          <div class="mini-roots" id="miniRoots"></div>
          <a class="link" href="#/akar">Teroka 5,778 akar kata ${icon('i-right')}</a>
        </article>
        <a class="quiz-teaser" href="#/uji">
          <span class="quiz-symbol">${icon('i-spark')}</span>
          <div>
            <div class="eyebrow">UJI PENGUASAAN KOSA KATA ARAB</div>
            <h3>Cabaran 10 Soalan Mu'asirah</h3>
            <p>Tiga mod kuiz: Takrif → Kata, Kata → Takrif, dan Istilah Bidang Ilmu.</p>
          </div>
          <span class="teaser-arrow">${icon('i-right')}</span>
        </a>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div><div class="eyebrow">10,064 ISTILAH DALAM 34 DISIPLIN</div><h2>Teroka Mengikut Bidang Ilmu</h2></div>
        <a class="link" href="#/bidang">Lihat semua 34 bidang ${icon('i-right')}</a>
      </div>
      <div class="domain-grid">
        ${topDoms.map(d => `<a class="domain-card" href="#/bidang/${enc(d.kod)}">
          <div>
            <div class="domain-card-top"><span class="d-ar" lang="ar">${esc(d.ar)}</span><span class="d-kod" lang="ar">(${esc(d.kod)})</span></div>
            <div class="d-ms">${esc(d.ms)}</div>
          </div>
          <div class="d-cnt"><span><b>${fmt(d.n)}</b> entri beristilah</span><span>Teroka →</span></div>
        </a>`).join('')}
      </div>
    </section>

    <div class="discovery-bar">
      <div>${icon('i-dice')}<span>Teroka secara rawak daripada 32,300 entri kamus.</span></div>
      <a class="btn" href="#/entri/${randomEntry().id}" data-rand>Temukan kata rawak ${icon('i-right')}</a>
    </div>

    ${HIST.length ? `<section class="section"><div class="section-head"><div><div class="eyebrow">SAMBUNG PENEROKAAN</div><h2>Jejak bacaan anda</h2></div><a class="link" href="#/simpanan?t=hist">Lihat sejarah ${icon('i-right')}</a></div><div class="tiles">${HIST.slice(0, 8).map(id => byId.get(id)).filter(Boolean).map(tile).join('')}</div></section>` : ''}
  </div>`;
}

function topRoots(n, seed) {
  const r = rng(seed);
  const big = [...roots.entries()].filter(([, l]) => l.length >= 12);
  const out = [];
  while (out.length < n && big.length) out.push(big.splice(Math.floor(r() * big.length), 1)[0]);
  return out;
}

let searchSeq = 0;
async function runSearch(q, mode, tf = '') {
  const box = $('#results');
  if (!box) return;
  const cards = $('#homeCards');
  const my = ++searchSeq;
  if (!norm(q) && !tf) {
    box.innerHTML = '';
    if (cards) cards.style.display = '';
    return;
  }
  if (cards) cards.style.display = 'none';

  // If only type filter is selected without query
  if (!norm(q) && tf) {
    const list = E.filter(e => e.jenis === tf);
    const SHOW = 60;
    const drawTf = k => {
      box.innerHTML = `<div class="res-meta"><span><b>${fmt(list.length)}</b> kata masukan jenis «${esc(POS_INFO[tf]?.ms || tf)}»</span></div>
        <div class="results">${list.slice(0, k).map(e => resCard(e)).join('')}</div>
        ${list.length > k ? `<div class="pager"><button class="btn" id="more">Papar lagi (${fmt(list.length - k)})</button></div>` : ''}`;
      const m = $('#more');
      if (m) m.onclick = () => drawTf(k + SHOW);
    };
    drawTf(SHOW);
    return;
  }

  if (mode === 'teks') {
    if (norm(q).length < 2) { box.innerHTML = `<div class="empty">Taip sekurang-kurangnya 2 huruf untuk carian teks penuh.</div>`; return; }
    box.innerHTML = `<div class="res-meta"><span>Memuat seluruh teks kamus… <b id="ldp">${loadedCount}</b>/28 bab</span></div><div class="skeleton"></div>`;
    await ensureAll(n => { const el = $('#ldp'); if (el) el.textContent = n; });
    if (my !== searchSeq) return;
    const { list, total } = await searchText(q, tf);
    if (my !== searchSeq) return;
    box.innerHTML = total ? `<div class="res-meta"><span><b>${fmt(total)}</b> entri mengandungi «${esc(stripH(q))}»${tf ? ` (${esc(tf)})` : ''}</span>${total > list.length ? `<span>Papar ${list.length} pertama</span>` : ''}</div><div class="results">${list.map(r => resCard(r.e, r.snip)).join('')}</div>`
      : `<div class="empty"><div class="big">؟</div><p>Tiada teks yang mengandungi «${esc(q)}».</p></div>`;
    return;
  }

  const n = norm(q).replace(/\s+/g, '');
  const rootKey = rootsN.get(n) || (roots.has(q.trim().replace(/\s+/g, '')) ? q.trim().replace(/\s+/g, '') : null);
  let list = searchWords(q, tf);
  let guess = false;
  if (!list.length) {
    list = lemmaGuess(q).filter(e => !tf || e.jenis === tf);
    guess = list.length > 0;
  }
  const guessedRoots = !rootKey ? guessRoots(q) : [];

  // Load chapter text for top displayed results so snippets appear immediately
  const neededBabs = [...new Set(list.slice(0, 24).map(e => e.b))].filter(b => !MJ.bab[b]);
  if (neededBabs.length) {
    await Promise.all(neededBabs.map(b => load('bab', b).catch(() => null)));
    if (my !== searchSeq) return;
  }

  const rc = rootKey ? `<a class="rootcard" href="#/akar/${enc(rootKey)}">
    <span class="rl ar">${esc(rootsSpaced.get(rootKey) || [...rootKey].join(' '))}</span>
    <span><b>Keluarga Akar «${esc(rootsSpaced.get(rootKey) || rootKey)}»</b><p>${roots.get(rootKey).length} kata masukan daripada akar ini</p></span>
    <span class="go">Buka peta akar →</span>
  </a>` : '';

  const grHTML = guessedRoots.length ? `<div class="subfilter" style="margin:18px 0 8px;align-items:center;direction:ltr">
    <span style="font:500 12.5px var(--ui);color:var(--muted);margin-right:6px"><bdi>Kemungkinan akar bagi</bdi> <span lang="ar" dir="rtl">«${esc(q.trim())}»</span>:</span>
    ${guessedRoots.map(r => `<a class="chip" href="#/akar/${enc(r)}" dir="rtl"><b lang="ar">${esc(rootsSpaced.get(r) || r)}</b> <span class="n" dir="ltr">(${roots.get(r).length})</span></a>`).join('')}
  </div>` : '';

  const SHOW = 60;
  const draw = k => {
    box.innerHTML = (rc || grHTML || list.length) ? `${rc}${grHTML}<div class="res-meta"><span>${guess ? 'Tiada padanan tepat. Cadangan kata dasar:' : `<b>${fmt(list.length)}</b>${list.length >= 400 ? '+' : ''} kata masukan`}</span><button class="link" style="background:none;border:0" data-mode="teks">Cari «${esc(q.trim())}» dalam teks penuh →</button></div><div class="results">${list.slice(0, k).map(e => resCard(e)).join('')}</div>${list.length > k ? `<div class="pager"><button class="btn" id="more">Papar lagi (${list.length - k})</button></div>` : ''}`
      : `<div class="empty"><div class="big">؟</div><p>Tiada kata masukan «${esc(q)}».</p><p><button class="btn primary" data-mode="teks">Cari dalam teks penuh</button></p></div>`;
    const m = $('#more');
    if (m) m.onclick = () => draw(k + SHOW);
  };
  draw(SHOW);
}

async function renderHome(params) {
  const q = params.get('q') || '', mode = params.get('m') || 'pintar', tf = params.get('tf') || '';
  setView(homeHTML(q, mode, tf), 'home');
  const input = $('#q');
  let t;
  const syncUrlAndSearch = () => {
    const m = $('.chip.on[data-mode]')?.dataset.mode || 'pintar';
    const curTf = $('.chip.on[data-tf]')?.dataset.tf || '';
    const sp = new URLSearchParams();
    if (input.value.trim()) sp.set('q', input.value.trim());
    if (m !== 'pintar') sp.set('m', m);
    if (curTf) sp.set('tf', curTf);
    const qs = sp.toString();
    history.replaceState(null, '', '#/' + (qs ? `?${qs}` : ''));
    runSearch(input.value, m, curTf);
  };
  input.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => { if (input.isConnected) syncUrlAndSearch(); }, 150);
  });
  view.addEventListener('click', homeClicks);
  if (q || tf) runSearch(q, mode, tf);
  $('#miniRoots').innerHTML = topRoots(6, Date.now() / 6e4 | 0).map(([r, l]) => `<a href="#/akar/${enc(r)}" title="${l.length} kata">${esc(rootsSpaced.get(r) || r)}</a>`).join('');
  $('#searchSubmit').onclick = () => {
    if (!input.value.trim()) { input.focus(); return; }
    syncUrlAndSearch();
    $('#results').scrollIntoView({ behavior: document.body.classList.contains('no-motion') ? 'auto' : 'smooth', block: 'start' });
  };
  input.addEventListener('keydown', ev => { if (ev.key === 'Enter') $('#searchSubmit').click(); });
  $$('.hero-footer [data-count]').forEach(el => countUp(el, +el.dataset.count, 1050));
  $('#wotdNext')?.addEventListener('click', () => wordOfDay(true));
  wordOfDay(false);
}

function homeClicks(ev) {
  const suggestion = ev.target.closest('[data-query]');
  if (suggestion) {
    $('#q').value = suggestion.dataset.query;
    $('#q').dispatchEvent(new Event('input'));
    $('#q').focus({ preventScroll: true });
    return;
  }
  const b = ev.target.closest('[data-mode]');
  if (b && view.contains(b)) {
    $$('.chip[data-mode]').forEach(c => { c.classList.toggle('on', c.dataset.mode === b.dataset.mode); c.setAttribute('aria-pressed', c.dataset.mode === b.dataset.mode); });
    const q = $('#q')?.value || '';
    const m = b.dataset.mode;
    const tf = $('.chip.on[data-tf]')?.dataset.tf || '';
    runSearch(q, m, tf);
    return;
  }
  const tfBtn = ev.target.closest('[data-tf]');
  if (tfBtn && view.contains(tfBtn)) {
    $$('.chip[data-tf]').forEach(c => c.classList.toggle('on', c.dataset.tf === tfBtn.dataset.tf));
    const q = $('#q')?.value || '';
    const m = $('.chip.on[data-mode]')?.dataset.mode || 'pintar';
    runSearch(q, m, tfBtn.dataset.tf);
    return;
  }
  const rnd = ev.target.closest('[data-rand]');
  if (rnd) { rnd.href = '#/entri/' + randomEntry().id; }
}

let wotdStep = 0;
async function wordOfDay(next = false) {
  const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' });
  if (next) wotdStep++;
  const r = rng(hashSeed(day + (wotdStep ? ':' + wotdStep : '')));
  const b = 1 + Math.floor(r() * 28);
  let arr;
  try { arr = await load('bab', b); } catch { return; }
  const cands = byBab[b].filter(e => e.k && e.a && arr[e.p] && arr[e.p].length > 120 && arr[e.p].length < 850 && /١\s*-/.test(arr[e.p]));
  if (!cands.length) return;
  const e = cands[Math.floor(r() * cands.length)];
  const p = parseEntry(e, arr[e.p]);
  const box = $('#wotdBody');
  if (!box) return;
  const d = new Date().toLocaleDateString('ms-MY', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kuala_Lumpur' });
  const senses = p.items.filter(x => x.type === 'sense' || x.type === 'plain').slice(0, 2);
  box.innerHTML = `<div class="wotd-fade">
  <div class="wotd-head">
    <a class="wotd-hw" href="#/entri/${e.id}">${esc(H(p.head))}</a>
    ${e.aj ? `<a class="wotd-root" href="#/akar/${enc(e.a)}">[${esc(e.aj)}]</a>` : ''}
    <span class="pos-badge">${esc(e.jenis)}</span>
    <span class="wotd-date">${d}</span>
  </div>
  <ol class="wotd-senses">${senses.map((s, i) => `<li>${senses.length > 1 ? `<b>${arNum(i + 1)}.</b> ` : ''}${renderRich(s.text, false)}</li>`).join('')}</ol>
  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
    <a class="link" href="#/entri/${e.id}">Baca entri penuh ${icon('i-right')}</a>
    <span style="font-size:12px;color:var(--muted)">Jilid ${e.jilid} · Halaman ${e.hlm}</span>
  </div></div>`;
}

// ---------- Letters Views ----------
function renderLetters() {
  const max = Math.max(...META.bab.map(b => b.n));
  setView(`<div class="eyebrow">28 BAB HURUF HIJAIYAH</div>
  <h1 class="h-disp">Semak Mengikut Huruf</h1>
  <p class="sub">Mu'jam al-Lughah al-'Arabiyyah al-Mu'asirah disusun mengikut urutan akar kata (الألفبائي الجذري). Pilih satu huruf untuk meneroka semua kata masukan dan akarnya.</p>
  <div class="divider"></div>
  <div class="letters">${META.bab.map((b, i) => `<a class="letter-card" href="#/huruf/${b.bab}" data-l="${LETTERS[i]}" style="animation-delay:${i * 20}ms">
    <div class="l">${LETTERS[i]}</div>
    <div class="nm">حرف ${esc(b.nama)}</div>
    <div class="ct">${fmt(b.n)} entri</div>
    <div class="bar"><i style="width:${(100 * b.n / max).toFixed(1)}%"></i></div>
  </a>`).join('')}</div>`, 'huruf');
}

function renderLetter(b, params) {
  const info = META.bab[b - 1];
  if (!info) return notFound();
  const words = byBab[b] || [];
  const second = new Map();
  words.forEach(e => {
    const rNorm = norm(e.a || e.k);
    const c = rNorm[1] || '·';
    second.set(c, (second.get(c) || 0) + 1);
  });
  const h2 = params.get('h2') || '';
  const tf = params.get('tf') || '';
  let shown = h2 ? words.filter(e => (norm(e.a || e.k)[1] || '·') === h2) : words;
  if (tf) shown = shown.filter(e => e.jenis === tf);
  const L = LETTERS[b - 1];
  const minHlm = words[0]?.hlm || 1, maxHlm = words[words.length - 1]?.hlm || 1;

  setView(`<div class="crumbs"><a href="#/huruf">Huruf</a> › <span>حرف ${esc(info.nama)}</span></div>
  <div class="page-head">
    <div class="giant ar" data-l="${L}">${L}</div>
    <div>
      <div class="eyebrow">Bab ${b} daripada 28 · Halaman Cetak ${minHlm}–${maxHlm}</div>
      <h1 class="h-disp ar" style="text-align:left">حرف ${esc(info.nama)}</h1>
      <p class="sub">${fmt(words.length)} kata masukan · <a class="link" href="${pdfHref(minHlm)}" target="_blank" rel="noopener">Buka PDF hlm. ${minHlm} ↗</a></p>
    </div>
  </div>
  <div class="eyebrow" style="margin-top:10px">Tapis ikut huruf kedua akar</div>
  <div class="subfilter">
    <a class="chip ${h2 ? '' : 'on'}" href="#/huruf/${b}${tf ? `?tf=${enc(tf)}` : ''}">الكل <span class="n">${fmt(words.length)}</span></a>
    ${[...second.entries()].sort((a, c) => LETTERS.indexOf(a[0]) - LETTERS.indexOf(c[0])).map(([c, n]) =>
      `<a class="chip ${h2 === c ? 'on' : ''}" href="#/huruf/${b}?h2=${enc(c)}${tf ? `&tf=${enc(tf)}` : ''}">${L}${c} <span class="n">${n}</span></a>`
    ).join('')}
  </div>
  <div class="subfilter" style="margin-top:-10px">
    ${[['', 'Semua Jenis'], ['فعل', 'الأفعال (Kata Kerja)'], ['مفرد', 'المفرد'], ['جمع', 'الجمع'], ['كلمة وظيفية', 'الكلمات الوظيفية']].map(([k, lbl]) =>
      `<a class="chip ${tf === k ? 'on' : ''}" href="#/huruf/${b}?${h2 ? `h2=${enc(h2)}&` : ''}${k ? `tf=${enc(k)}` : ''}" style="font-size:13px">${lbl}</a>`
    ).join('')}
  </div>
  <div class="tiles" id="tiles"></div><div class="sentinel" id="sent"></div>`, 'huruf', b);
  infinite($('#tiles'), $('#sent'), shown, tile, 150);
}

function infinite(box, sent, list, fn, step) {
  let k = 0;
  const more = () => {
    box.insertAdjacentHTML('beforeend', list.slice(k, k + step).map(fn).join(''));
    k += step;
    if (k >= list.length) io.disconnect();
  };
  const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) more(); }, { rootMargin: '800px' });
  more();
  io.observe(sent);
  const off = () => { io.disconnect(); window.removeEventListener('hashchange', off); };
  window.addEventListener('hashchange', off);
}

// ---------- Entry Detail View ----------
let navDir = '';
async function renderEntry(id, soft = false) {
  const e = byId.get(id);
  if (!e) return notFound();
  if (!soft) pushHist(id);
  const L = LETTERS[e.b - 1];
  const dir = navDir;
  navDir = '';
  if (!soft) {
    setView(`<div class="crumbs"><a href="#/huruf">Huruf</a> › <a href="#/huruf/${e.b}">حرف ${esc(META.bab[e.b - 1].nama)}</a> › <span>${e.id}</span></div>
      <div class="entry-hero"><div class="hw-row"><div class="chips"></div><h1 class="hw ar">${headwordHTML(e.kb, e.a)}</h1></div></div>
      <div class="skeleton"></div><div class="skeleton"></div>`, 'none', e.b);
  }
  let t;
  try { t = (await load('bab', e.b))[e.p]; }
  catch (err) { view.insertAdjacentHTML('beforeend', `<div class="empty">${esc(err.message)}</div>`); return; }
  if (location.hash !== '#/entri/' + id) return;

  const p = parseEntry(e, t);
  const sib = e.a ? (roots.get(e.a) || []) : [];
  const prev = E[e.i - 1], next = E[e.i + 1];
  const fav = isFav(e.id);
  const posInfo = POS_INFO[e.jenis] || { label: e.jenis, ms: e.jenis };

  const itemsHTML = p.items.map(it => {
    if (it.type === 'sense') {
      return `<div class="sense"><span class="num">${esc(it.num)}</span><div class="body ar">${renderRich(it.text)}</div></div>`;
    } else if (it.type === 'sub') {
      return renderSubEntry(it.text);
    } else if (it.type === 'ctx') {
      return `<div class="ctx-exp ar"><span class="ctx-mark">Ungkapan Konteks</span>° ${renderRich(it.text)}</div>`;
    } else {
      return `<div class="sense" style="grid-template-columns:1fr"><div class="body ar">${renderRich(it.text)}</div></div>`;
    }
  }).join('');

  const body = `
    ${p.forms ? `<div class="forms ar"><span class="lbl">${e.jenis === 'فعل' ? 'Tasrif & Saraf (المعلومات الصرفية)' : 'Maklumat Saraf'}</span>${renderRich(p.forms)}</div>` : ''}
    <div class="senses">${itemsHTML}</div>`;

  const domChips = (e.doms || []).map(c => {
    const d = DOMAIN_MAP.get(c);
    return d ? `<a class="dom-badge" href="#/bidang/${enc(d.kod)}" title="Teroka bidang ${esc(d.ms)}">(${esc(d.kod)}) ${esc(d.ar)} · <small>${esc(d.ms)}</small></a>` : '';
  }).join('');

  const rootTilesHTML = e.a
    ? `<a class="root-tiles rootlink" href="#/akar/${enc(e.a)}" title="Arahkan tetikus untuk menyorot kata seakar dalam takrif · klik untuk buruj akar">
        <span class="rt-lbl">Akar</span>
        ${e.aj.split(/\s+/).map(ch => `<span class="rt-ch" lang="ar">${esc(ch)}</span>`).join('')}
      </a>`
    : '';
  const curNote = getNote(e.id);

  view.innerHTML = `
  <div class="crumbs">
    <a href="#/huruf">Huruf</a> ›
    <a href="#/huruf/${e.b}">حرف ${esc(META.bab[e.b - 1].nama)}</a>
    ${e.a ? `› <a href="#/akar/${enc(e.a)}">Akar <span lang="ar">${esc(e.aj)}</span></a>` : ''}
    › <span>${e.id} (Jld. ${e.jilid}, hlm. ${e.hlm})</span>
  </div>
  <div class="entry-wrap" id="entryWrap">
    <article>
      <div class="entry-hero">
        <div class="hw-row">
          <div class="chips">
            ${rootTilesHTML}
            <span class="pos-badge" title="${esc(posInfo.ms)}">${esc(e.jenis)} · <small style="font-family:var(--ui);font-size:11px">${esc(posInfo.ms)}</small></span>
            <span class="tag">Jld. ${e.jilid} · hlm. ${e.hlm}</span>
          </div>
          <h1 class="hw ar">${esc(H(p.head))}</h1>
        </div>
        ${domChips ? `<div class="gram" style="margin-top:8px">${domChips}</div>` : ''}
      </div>
      <div class="toolbar">
        <button class="btn" id="bSpeak" title="Dengar sebutan bahasa Arab">${icon('i-vol')} Dengar</button>
        <button class="btn ${fav ? 'on' : ''}" id="bFav">${icon(fav ? 'i-star-f' : 'i-star')} ${fav ? 'Disimpan' : 'Simpan'}</button>
        <button class="btn" id="bCopy">${icon('i-copy')} Salin &amp; Sitasi</button>
        <button class="btn ${S.harakat ? 'on' : ''}" id="bHar">ـَـ Baris</button>
        <button class="btn" id="bSplitPdf" title="Bandingkan teks dengan imbasan PDF sebelah-menyebelah">${icon('i-split')} Semak PDF</button>
        <button class="btn" id="bPdfModal">${icon('i-book')} Modal PDF</button>
        <button class="btn" id="bMinus" aria-label="Kecilkan teks">A−</button>
        <button class="btn" id="bPlus" aria-label="Besarkan teks">A+</button>
      </div>
      ${body}
      <div class="note-box">
        <div class="note-box-head">
          <span>${icon('i-note')} Nota Peribadi Anda</span>
          <span id="noteStatus">${curNote ? 'Disimpan setempat' : 'Auto-simpan'}</span>
        </div>
        <textarea id="entryNote" placeholder="Catat maksud Melayu, contoh ayat, atau nota kajian anda bagi kata ini…">${esc(curNote)}</textarea>
      </div>
      <p class="note">${icon('i-spark')}<span>Klik mana-mana perkataan Arab dalam takrif untuk melihat slip maknanya secara segera. Arahkan tetikus pada jubin akar <b>[${esc(e.aj)}]</b> untuk menyorot kata seakar dalam teks.</span></p>
    </article>
    <aside class="side" id="entrySide">
      ${sib && sib.length > 1 ? `<div class="card">
        <h4>Keluarga Akar «${esc(e.aj)}» · ${sib.length} kata</h4>
        <div class="sib">${sib.slice(0, 42).map(s => `<a class="${s.id === e.id ? 'on' : ''}" href="#/entri/${s.id}">${esc(H(s.kb))}</a>`).join('')}${sib.length > 42 ? `<a href="#/akar/${enc(e.a)}">+${sib.length - 42}</a>` : ''}</div>
        <div style="margin-top:12px"><a class="link" href="#/akar/${enc(e.a)}">Buka buruj peta akar →</a></div>
      </div>` : ''}
      <div class="card">
        <h4>Imbasan Cetakan Asal</h4>
        <p style="margin:0 0 10px;font-size:13px;color:var(--ink-2)">Jilid ${e.jilid}, Halaman ${e.hlm} dalam edisi cetak 'Alam al-Kutub (2008).</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn primary" id="bSidePdf" style="font-size:12px;padding:7px 12px">${icon('i-book')} Pratonton Hlm. ${e.hlm}</button>
          <a class="btn" href="${pdfHref(e.hlm)}" target="_blank" rel="noopener" style="font-size:12px;padding:7px 12px">Tab Baharu ↗</a>
        </div>
      </div>
      <div class="card">
        <h4>Navigasi Entri</h4>
        <div class="nb">
          ${next ? `<a href="#/entri/${next.id}" data-dir="next" title="Kekunci ←"><small>← Seterusnya</small><b>${esc(H(next.kb) || '…')}</b></a>` : '<span></span>'}
          ${prev ? `<a href="#/entri/${prev.id}" data-dir="prev" title="Kekunci →"><small>Sebelumnya →</small><b>${esc(H(prev.kb) || '…')}</b></a>` : '<span></span>'}
        </div>
      </div>
      <div class="card">
        <h4>Sitasi Akademik</h4>
        <div class="ar" style="font-size:17px;line-height:1.85;text-align:right">أحمد مختار عمر، <b>معجم اللغة العربية المعاصرة</b> (القاهرة: عالم الكتب، ١٤٢٩هـ/٢٠٠٨م)، مادة «${esc(stripH(e.aj || e.kb))}»، ج ${arNum(e.jilid)}، ص ${arNum(e.hlm)}.</div>
      </div>
    </aside>
  </div>
  <div class="minihead" id="minihead" aria-hidden="true"><div class="mh-in"><span class="mh-hw ar">${esc(H(p.head))}</span>${e.aj ? `<span class="mh-root ar">[${esc(e.aj)}]</span>` : ''}<span class="mh-id">Jld. ${e.jilid} · hlm. ${e.hlm}</span></div></div>`;

  // Audio pronunciation
  $('#bSpeak').onclick = ev => speakArabic(p.head, ev.currentTarget);

  // Personal Note auto-save
  let noteT;
  $('#entryNote').addEventListener('input', ev => {
    clearTimeout(noteT);
    const st = $('#noteStatus');
    if (st) st.textContent = 'Menyimpan…';
    noteT = setTimeout(() => {
      setNote(e.id, ev.target.value);
      if (st) st.textContent = ev.target.value.trim() ? 'Disimpan setempat ✓' : 'Kosong';
    }, 350);
  });

  // Split-Screen PDF Verification Mode
  let splitOpen = false, splitPage = e.hlm;
  const toggleSplit = () => {
    const wrap = $('#entryWrap'), side = $('#entrySide'), btn = $('#bSplitPdf');
    if (!wrap || !side) return;
    splitOpen = !splitOpen;
    wrap.classList.toggle('split-pdf', splitOpen);
    btn.classList.toggle('on', splitOpen);
    const existing = $('#splitPdfPane');
    if (splitOpen) {
      side.hidden = true;
      const pane = document.createElement('div');
      pane.id = 'splitPdfPane';
      pane.className = 'split-pdf-pane';
      const drawPane = () => {
        pane.innerHTML = `<div class="split-pdf-head">
          <span>Imbasan PDF · Halaman ${splitPage}</span>
          <div class="sp-btns">
            <button type="button" id="spPrev">← Sebelum</button>
            <button type="button" id="spNext">Seterusnya →</button>
            <a href="${pdfHref(splitPage)}" target="_blank" rel="noopener">Tab ↗</a>
            <button type="button" id="spClose">Tutup ✕</button>
          </div>
        </div>
        <iframe src="${pdfHref(splitPage)}" title="Imbasan PDF halaman ${splitPage}"></iframe>`;
        pane.querySelector('#spPrev').onclick = () => { if (splitPage > 1) { splitPage--; drawPane(); } };
        pane.querySelector('#spNext').onclick = () => { if (splitPage < 3367) { splitPage++; drawPane(); } };
        pane.querySelector('#spClose').onclick = toggleSplit;
      };
      drawPane();
      wrap.appendChild(pane);
    } else {
      existing?.remove();
      side.hidden = false;
    }
  };
  $('#bSplitPdf').onclick = toggleSplit;

  const scrollY = window.scrollY;
  if (soft) {
    window.scrollTo(0, scrollY);
    $$('.senses, .forms, .entry-hero .hw, .gram').forEach(el => el.classList.add('soft-in'));
  } else {
    view.classList.remove('enter');
    void view.offsetWidth;
    view.classList.add('enter');
    if (dir) $('.entry-wrap > article')?.classList.add(dir === 'next' ? 'slide-next' : 'slide-prev');
    $('.entry-hero .hw')?.classList.add('write');
  }

  const mh = $('#minihead'), hero = $('.entry-hero');
  if (mh && hero && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(([x]) => mh.classList.toggle('show', !x.isIntersecting && x.boundingClientRect.top < 0), { rootMargin: '-60px 0px 0px 0px' });
    io.observe(hero);
    const off = () => { io.disconnect(); window.removeEventListener('hashchange', off); };
    window.addEventListener('hashchange', off);
    mh.onclick = () => window.scrollTo({ top: 0, behavior: motionAllowed() ? 'smooth' : 'auto' });
  }

  const rl = $('.rootlink');
  if (rl && e.a) {
    const on = () => { let k = 0; $$('.body .wd, .forms .wd, .sub-ent .wd, .ctx-exp .wd').forEach(w => { if (fromRoot(w.textContent, e.a)) { w.style.setProperty('--i', k++); w.classList.add('hl'); } }); };
    const offH = () => $$('.wd.hl').forEach(w => w.classList.remove('hl'));
    rl.addEventListener('mouseenter', on); rl.addEventListener('mouseleave', offH);
    rl.addEventListener('focus', on); rl.addEventListener('blur', offH);
  }
  $$('.nb a[data-dir]').forEach(a => a.addEventListener('click', () => { navDir = a.dataset.dir; }));
  $('#bFav').onclick = ev => {
    const on = toggleFav(e.id);
    ev.currentTarget.classList.toggle('on', on);
    ev.currentTarget.innerHTML = `${icon(on ? 'i-star-f' : 'i-star')} ${on ? 'Disimpan' : 'Simpan'}`;
    toast(on ? 'Disimpan ke Kegemaran' : 'Dibuang daripada Kegemaran');
  };
  $('#bCopy').onclick = async () => {
    const txt = `${e.kb} [${e.aj}]\n${t}\n— أحمد مختار عمر، معجم اللغة العربية المعاصرة (القاهرة: عالم الكتب، ٢٠٠٨م)، مادة «${stripH(e.aj || e.kb)}»، ج ${e.jilid}، ص ${e.hlm}.`;
    try { await navigator.clipboard.writeText(txt); toast('Teks & sitasi disalin'); }
    catch { toast('Tidak dapat menyalin'); }
  };
  $('#bHar').onclick = () => {
    S.harakat = !S.harakat;
    applySettings();
    syncSettingsUI();
    $$('.senses, .forms, .entry-hero .hw, .gram').forEach(el => el.classList.add('soft-out'));
    setTimeout(() => renderEntry(id, true), motionAllowed() ? 160 : 0);
  };
  $('#bPdfModal').onclick = () => openPdfModal(e.hlm, e.kb);
  $('#bSidePdf').onclick = () => openPdfModal(e.hlm, e.kb);
  $('#bPlus').onclick = () => { S.size = Math.min(34, S.size + 2); applySettings(); syncSettingsUI(); };
  $('#bMinus').onclick = () => { S.size = Math.max(18, S.size - 2); applySettings(); syncSettingsUI(); };
}

function fromRoot(word, root) {
  const w = [...norm(word)], R = [...norm(root)];
  const weak = c => 'اويء'.includes(c);
  let i = 0, hits = 0, strong = 0;
  for (const c of R) {
    if (weak(c)) {
      const j = w.slice(i).findIndex(x => 'اويء'.includes(x));
      if (j >= 0 && j <= 2) { i += j + 1; hits++; }
      continue;
    }
    strong++;
    const j = w.indexOf(c, i);
    if (j < 0 || (hits && j - i > 3)) return false;
    i = j + 1;
    hits++;
  }
  return strong >= 2 || (strong >= 1 && hits >= 2);
}

// ---------- Click-word Slip (Peek) ----------
const peek = document.createElement('div');
peek.className = 'peek';
peek.hidden = true;
peek.setAttribute('role', 'dialog');
document.body.appendChild(peek);
let peekWord = null;
function closePeek() {
  if (peek.hidden) return;
  peek.classList.remove('show');
  peekWord && peekWord.classList.remove('picked');
  peekWord = null;
  setTimeout(() => { if (!peek.classList.contains('show')) peek.hidden = true; }, 160);
}
async function openPeek(w) {
  const word = stripH(w.textContent);
  let hits = lemmaGuess(word).slice(0, 3);
  if (!hits.length) {
    const gr = guessRoots(word);
    if (gr.length) hits = (roots.get(gr[0]) || []).slice(0, 3);
  }
  peekWord && peekWord.classList.remove('picked');
  peekWord = w;
  w.classList.add('picked');
  const draw = () => {
    peek.innerHTML = `<div class="pk-head"><span class="ar">${esc(word)}</span><button class="pk-x" aria-label="Tutup">×</button></div>` +
      (hits.length ? hits.map(e => {
        const m = firstMeaning(e);
        return `<a class="pk-item" href="#/entri/${e.id}">
          <span class="pk-hw ar">${headwordHTML(e.kb, e.a)}</span>
          ${e.aj ? `<span class="pk-root ar">[${esc(e.aj)}]</span>` : ''}
          <span class="pk-def ar">${m ? esc(H(m)).slice(0, 160) : '…'}</span>
        </a>`;
      }).join('') : `<p class="pk-none">Tiada kata masukan langsung.</p>`) +
      `<a class="pk-more" href="#/?q=${enc(word)}&m=teks">Cari «${esc(word)}» dalam teks penuh →</a>`;
    peek.querySelector('.pk-x').onclick = closePeek;
  };
  draw();
  peek.hidden = false;
  const r = w.getBoundingClientRect(), pw = Math.min(370, innerWidth - 24);
  peek.style.width = pw + 'px';
  let left = Math.min(Math.max(12, r.left + r.width / 2 - pw / 2), innerWidth - pw - 12);
  const below = r.bottom + 10, ph = peek.offsetHeight;
  const top = below + ph < innerHeight - 10 ? below : Math.max(10, r.top - ph - 10);
  peek.style.left = left + 'px';
  peek.style.top = top + 'px';
  peek.style.transformOrigin = `${r.left + r.width / 2 - left}px ${top > r.top ? 0 : ph}px`;
  peek.classList.remove('show');
  void peek.offsetWidth;
  peek.classList.add('show');
  const need = [...new Set(hits.map(e => e.b))].filter(b => !MJ.bab[b]);
  if (need.length) {
    await Promise.all(need.map(b => load('bab', b).catch(() => null)));
    if (peekWord === w) draw();
  }
}
document.addEventListener('click', ev => {
  const w = ev.target.closest('.body .wd, .forms .wd, .sub-ent .wd, .ctx-exp .wd');
  if (w && !ev.target.closest('a')) { ev.preventDefault(); peekWord === w ? closePeek() : openPeek(w); return; }
  if (!ev.target.closest('.peek')) closePeek();
});
window.addEventListener('scroll', () => closePeek(), { passive: true });
window.addEventListener('hashchange', closePeek);

// ---------- Roots Views ----------
function renderRoots(params) {
  const sel = params.get('h') || 'ا';
  const groups = new Map();
  for (const [r, l] of roots) {
    const c = norm(r)[0] || 'ا';
    if (!groups.has(c)) groups.set(c, []);
    groups.get(c).push([r, l.length]);
  }
  const list = (groups.get(sel) || []).sort((a, b) => norm(a[0]).localeCompare(norm(b[0]), 'ar'));
  const fs = n => (15 + Math.min(14, Math.log2(n + 1) * 3.2)).toFixed(1) + 'px';
  const champion = [...roots.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 14);
  const filterLetters = [...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'].filter(c => groups.has(c));

  setView(`<div class="eyebrow">${fmt(roots.size)} AKAR KATA</div>
  <h1 class="h-disp">Peta &amp; Buruj Akar Kata</h1>
  <p class="sub">Mu'jam al-Lughah al-'Arabiyyah al-Mu'asirah menghimpunkan 5,778 akar kata. Pilih mana-mana akar untuk meneroka buruj kata terbitannya.</p>
  <div class="search" style="max-width:560px">
    <label class="search-box">${icon('i-search')}<input id="rq" aria-label="Cari akar kata" dir="rtl" lang="ar" placeholder="Taip akar… cth. كتب، علم، حسب" autocomplete="off"><button class="icon-btn" data-kbd title="Papan kekunci Arab" aria-label="Papan kekunci Arab">${icon('i-kbd')}</button></label>
  </div>
  <div class="section"><div class="eyebrow">Akar paling subur</div><div class="roots-cloud" style="margin-top:12px">${champion.map(([r, l]) => `<a href="#/akar/${enc(r)}" style="--fs:26px">${esc(rootsSpaced.get(r) || r)}<sup>${l.length}</sup></a>`).join('')}</div></div>
  <div class="divider"></div>
  <div class="subfilter">${filterLetters.map(c => `<a class="chip ${c === sel ? 'on' : ''}" href="#/akar?h=${enc(c)}">${c} <span class="n">${groups.get(c).length}</span></a>`).join('')}</div>
  <div class="roots-cloud" id="cloud">${list.map(([r, n]) => `<a href="#/akar/${enc(r)}" style="--fs:${fs(n)}">${esc(rootsSpaced.get(r) || r)}<sup>${n}</sup></a>`).join('')}</div>`, 'akar');

  const rq = $('#rq');
  rq.addEventListener('input', () => {
    const n = norm(rq.value).replace(/\s+/g, '');
    const all = n ? [...roots.entries()].filter(([r]) => norm(r).startsWith(n) || norm(r).includes(n)).slice(0, 300) : null;
    $('#cloud').innerHTML = (all || list.map(([r]) => [r, roots.get(r)])).map(([r, l]) => `<a href="#/akar/${enc(r)}" style="--fs:${fs(l.length)}">${esc(rootsSpaced.get(r) || r)}<sup>${l.length}</sup></a>`).join('') || '<div class="empty">Tiada akar sepadan.</div>';
  });
  rq.addEventListener('keydown', ev => { if (ev.key === 'Enter') { const a = $('#cloud a'); if (a) location.hash = a.getAttribute('href'); } });
}

async function renderRoot(rInput) {
  const rClean = rInput.replace(/\s+/g, '');
  let list = roots.get(rClean);
  let r = rClean;
  if (!list) {
    const k = rootsN.get(norm(rClean));
    if (k) { location.replace('#/akar/' + enc(k)); return; }
    return notFound();
  }
  const rSpaced = rootsSpaced.get(r) || [...r].join(' ');
  const firstEnt = list[0];
  const minHlm = firstEnt?.hlm || 1;
  const maxHlm = list[list.length - 1]?.hlm || minHlm;

  const MAXN = 48;
  const nodes = list.slice(0, MAXN);
  const rings = [{ r: 205, cap: 10 }, { r: 310, cap: 16 }, { r: 405, cap: 22 }];
  let html = '', lines = '', k = 0;
  const geo = [];
  for (const ring of rings) {
    const part = nodes.slice(k, k + ring.cap);
    if (!part.length) break;
    const off = (rings.indexOf(ring) % 2) * Math.PI / part.length;
    part.forEach((e, j) => {
      const a = -2 * Math.PI * j / part.length + off;
      const x = 500 + ring.r * Math.sin(a), y = 500 - ring.r * Math.cos(a);
      const label = H(e.kb.split('/')[0].trim());
      const w = 30 + [...stripH(label)].length * 13;
      const d = (0.2 + (k + j) * 0.03).toFixed(2);
      const posCls = e.jenis === 'فعل' ? 'pos-verb' : e.jenis === 'كلمة وظيفية' ? 'pos-func' : 'pos-noun';
      geo.push({ a, R: ring.r, w });
      lines += `<line class="lnk" data-k="${k + j}" x1="500" y1="500" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" style="animation-delay:${d}s"/>`;
      html += `<a href="#/entri/${e.id}" class="node ${posCls}" data-k="${k + j}" style="animation-delay:${(+d + .25).toFixed(2)}s" tabindex="0"><title>${esc(stripH(e.kb))} (${e.jenis}) — hlm. ${e.hlm}</title><rect x="${(x - w / 2).toFixed(1)}" y="${(y - 21).toFixed(1)}" width="${w.toFixed(1)}" height="42" rx="21"/><text x="${x.toFixed(1)}" y="${(y + 7).toFixed(1)}" text-anchor="middle" direction="rtl">${esc(label)}</text></a>`;
    });
    k += part.length;
  }
  const orbits = rings.map(o => `<circle class="orbit" cx="500" cy="500" r="${o.r}"/>`).join('');

  setView(`<div class="crumbs"><a href="#/akar">Akar</a> › <a href="#/huruf/${firstEnt.b}">حرف ${esc(META.bab[firstEnt.b - 1].nama)}</a> › <span class="ar">${esc(rSpaced)}</span></div>
  <div class="const-wrap">
    <div class="const-legend">
      <span>Buruj Akar</span>
      <b class="ar" style="font-size:36px">${esc(rSpaced)}</b>
      <span>${list.length} kata masukan · Jld. ${firstEnt.jilid}, hlm. ${minHlm}${maxHlm !== minHlm ? '–' + maxHlm : ''}</span>
      <span class="const-hint">Seret untuk memutar · arahkan tetikus pada kata untuk melihat maknanya</span>
      <div class="const-legend-keys">
        <span><i class="k-v"></i> Kata Kerja</span>
        <span><i class="k-n"></i> Kata Nama</span>
        <span><i class="k-f"></i> Kata Tugas</span>
      </div>
      <div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn" id="bRootPdf" style="min-height:34px;padding:5px 10px;font-size:11.5px">${icon('i-book')} PDF hlm. ${minHlm}</button>
        <button class="btn" id="bAutoOrbit" style="min-height:34px;padding:5px 10px;font-size:11.5px">${icon('i-play')} Putar</button>
      </div>
    </div>
    <div class="const-def" id="cdef" aria-live="polite"></div>
    <svg viewBox="0 0 1000 1000" role="img" aria-label="Peta akar ${esc(rSpaced)}">
      ${orbits}${lines}
      <g class="core"><circle class="halo" cx="500" cy="500" r="82"/><circle cx="500" cy="500" r="84"/><text x="500" y="516" text-anchor="middle">${esc(rSpaced)}</text></g>
      ${html}
    </svg>
  </div>
  <div class="section">
    <div class="section-head">
      <div><div class="eyebrow">SENARAI LENGKAP KELUARGA AKAR</div><h2>Semua kata daripada akar <span class="ar">${esc(rSpaced)}</span> (${list.length})</h2></div>
      <a class="link" href="${pdfHref(minHlm)}" target="_blank" rel="noopener">Buka PDF hlm. ${minHlm} ↗</a>
    </div>
    <div class="results" id="rlist">${list.map(e => resCard(e)).join('')}</div>
  </div>`, 'akar', firstEnt.b);

  $('#bRootPdf')?.addEventListener('click', () => openPdfModal(minHlm, rSpaced));

  const svg = $('.const-wrap svg');
  const nodeEls = $$('.node', svg), lineEls = $$('.lnk', svg);
  let rot = 0, vel = 0, drag = null, moved = 0, raf = 0;
  const place = () => {
    nodeEls.forEach((n, i) => {
      const g = geo[i], a = g.a + rot, x = 500 + g.R * Math.sin(a), y = 500 - g.R * Math.cos(a);
      const rc = n.querySelector('rect'), tx = n.querySelector('text');
      rc.setAttribute('x', (x - g.w / 2).toFixed(1)); rc.setAttribute('y', (y - 21).toFixed(1));
      tx.setAttribute('x', x.toFixed(1)); tx.setAttribute('y', (y + 7).toFixed(1));
      lineEls[i].setAttribute('x2', x.toFixed(1)); lineEls[i].setAttribute('y2', y.toFixed(1));
    });
  };
  const angleAt = ev => { const b = svg.getBoundingClientRect(); return Math.atan2(ev.clientX - (b.left + b.width / 2), -(ev.clientY - (b.top + b.height / 2))); };
  let autoOrbit = false;
  const spinTick = () => { if (!autoOrbit) return; rot += 0.0028; place(); raf = requestAnimationFrame(spinTick); };
  const stopAuto = () => { autoOrbit = false; const b = $('#bAutoOrbit'); if (b) { b.classList.remove('on'); b.innerHTML = `${icon('i-play')} Putar`; } };
  $('#bAutoOrbit')?.addEventListener('click', ev => {
    if (!motionAllowed()) { toast('Animasi dimatikan dalam Tetapan.'); return; }
    if (autoOrbit) { stopAuto(); cancelAnimationFrame(raf); }
    else {
      autoOrbit = true;
      lineEls.forEach(l => { l.style.animation = 'none'; l.style.strokeDashoffset = 0; });
      nodeEls.forEach(n => { n.style.animation = 'none'; n.style.opacity = 1; });
      ev.currentTarget.classList.add('on');
      ev.currentTarget.innerHTML = `${icon('i-x')} Henti`;
      raf = requestAnimationFrame(spinTick);
    }
  });
  const glide = () => { vel *= 0.94; rot += vel; place(); if (Math.abs(vel) > 0.0004) raf = requestAnimationFrame(glide); };
  svg.addEventListener('pointerdown', ev => {
    stopAuto();
    cancelAnimationFrame(raf); drag = { a: angleAt(ev), t: performance.now() }; moved = 0; vel = 0;
    svg.setPointerCapture(ev.pointerId); svg.classList.add('dragging');
    lineEls.forEach(l => { l.style.animation = 'none'; l.style.strokeDashoffset = 0; });
    nodeEls.forEach(n => { n.style.animation = 'none'; n.style.opacity = 1; });
  });
  svg.addEventListener('pointermove', ev => {
    if (!drag) return;
    const a = angleAt(ev); let d = a - drag.a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
    rot += d; moved += Math.abs(d); vel = d; drag.a = a; place();
  });
  const end = () => { if (!drag) return; drag = null; svg.classList.remove('dragging'); if (motionAllowed() && Math.abs(vel) > 0.002) raf = requestAnimationFrame(glide); };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  svg.addEventListener('click', ev => { if (moved > 0.05) { ev.preventDefault(); ev.stopPropagation(); } }, true);

  const cdef = $('#cdef');
  const focus = n => {
    const i = +n.dataset.k; svg.classList.add('focus');
    nodeEls.forEach((x, j) => x.classList.toggle('on', j === i)); lineEls.forEach((x, j) => x.classList.toggle('on', j === i));
    const e = nodes[i], m = firstMeaning(e);
    cdef.innerHTML = `<span class="cd-hw ar">${headwordHTML(e.kb, e.a)}</span><span class="cd-def ar">${m ? esc(H(m)).slice(0, 180) : ''}</span>`;
    cdef.classList.add('show');
  };
  const blur = () => { svg.classList.remove('focus'); nodeEls.forEach(x => x.classList.remove('on')); lineEls.forEach(x => x.classList.remove('on')); cdef.classList.remove('show'); };
  nodeEls.forEach(n => { n.addEventListener('mouseenter', () => !drag && focus(n)); n.addEventListener('focus', () => focus(n)); n.addEventListener('mouseleave', blur); n.addEventListener('blur', blur); });
  window.addEventListener('hashchange', () => cancelAnimationFrame(raf), { once: true });

  const babs = [...new Set(list.map(e => e.b))].filter(b => !MJ.bab[b]);
  if (babs.length) {
    await Promise.all(babs.map(b => load('bab', b).catch(() => null)));
    const box = $('#rlist');
    if (box && location.hash.startsWith('#/akar/')) box.innerHTML = list.map(e => resCard(e)).join('');
  }
}

// ---------- 34 Bidang Ilmu Views ----------
function renderDomains() {
  const sorted = [...(META.bidang || [])].sort((a, b) => b.n - a.n);
  const maxN = Math.max(...sorted.map(d => d.n), 1);
  const totalTagged = sorted.reduce((acc, d) => acc + d.n, 0);

  setView(`<div class="eyebrow">34 DISIPLIN ILMU &amp; ISTILAH MODEN</div>
  <h1 class="h-disp">Ensiklopedia Istilah Bidang Ilmu</h1>
  <p class="sub">Mu'jam al-Lughah al-'Arabiyyah al-Mu'asirah memuatkan 10,064 istilah khusus merentas 34 bidang sains, perubatan, undang-undang, fiqh, falsafah, komputer dan sastera (${fmt(totalTagged)} entri bertanda).</p>
  <div class="divider"></div>
  <div class="domain-grid">
    ${sorted.map(d => `<a class="domain-card" href="#/bidang/${enc(d.kod)}">
      <div>
        <div class="domain-card-top"><span class="d-ar" lang="ar">${esc(d.ar)}</span><span class="d-kod" lang="ar">(${esc(d.kod)})</span></div>
        <div class="d-ms">${esc(d.ms)}</div>
      </div>
      <div>
        <div class="d-cnt"><span><b>${fmt(d.n)}</b> kata masukan</span><span>Teroka →</span></div>
        <div class="bar"><i style="width:${(100 * d.n / maxN).toFixed(1)}%"></i></div>
      </div>
    </a>`).join('')}
  </div>`, 'bidang');
}

async function renderDomain(kod) {
  const dom = DOMAIN_MAP.get(kod);
  if (!dom) return notFound();
  const list = byDomain.get(kod) || [];
  setView(`<div class="crumbs"><a href="#/bidang">Bidang Ilmu</a> › <span>(${esc(dom.kod)}) ${esc(dom.ms)}</span></div>
  <div class="page-head">
    <div class="giant ar" style="font-size:74px">(${esc(dom.kod)})</div>
    <div>
      <div class="eyebrow">ISTILAH BIDANG ILMU · ${fmt(list.length)} ENTRI</div>
      <h1 class="h-disp"><span lang="ar" class="ar">${esc(dom.ar)}</span> — ${esc(dom.ms)}</h1>
      <p class="sub">Senarai semua kata masukan yang mengandungi istilah khusus <b>(${esc(dom.kod)})</b> dalam kamus.</p>
    </div>
  </div>
  <div class="search" style="max-width:520px;margin:0 0 24px">
    <label class="search-box">${icon('i-search')}<input id="dq" aria-label="Tapis istilah dalam bidang ini" dir="rtl" lang="ar" placeholder="Tapis kata dalam bidang ${esc(dom.ar)}…" autocomplete="off"></label>
  </div>
  <div class="results" id="domResults"></div>
  <div class="pager" id="domPager"></div>`, 'bidang');

  // Load first batch chapters so definitions show up
  const SHOW = 60;
  let filtered = list;
  const draw = async (k) => {
    const slice = filtered.slice(0, k);
    const need = [...new Set(slice.map(e => e.b))].filter(b => !MJ.bab[b]);
    if (need.length) await Promise.all(need.map(b => load('bab', b).catch(() => null)));
    const box = $('#domResults'), pg = $('#domPager');
    if (!box) return;
    box.innerHTML = slice.map(e => resCard(e)).join('') || `<div class="empty">Tiada istilah sepadan.</div>`;
    if (pg) {
      pg.innerHTML = filtered.length > k ? `<button class="btn" id="domMore">Papar lagi (${fmt(filtered.length - k)})</button>` : '';
      const btn = $('#domMore');
      if (btn) btn.onclick = () => draw(k + SHOW);
    }
  };
  draw(SHOW);

  $('#dq')?.addEventListener('input', ev => {
    const q = norm(ev.target.value);
    filtered = q ? list.filter(e => e.nk.includes(q) || norm(e.a).includes(q)) : list;
    draw(SHOW);
  });
}

// ---------- Quiz Views ----------
const QZ = { n: 10 };
function renderQuizStart() {
  QZ.qs = null;
  const best = store.get('quizBest', null);
  setView(`<div class="quiz">
    <div class="eyebrow">UJI DIRI · 32,300 ENTRI &amp; 34 BIDANG ILMU</div>
    <h1 class="h-disp">Cabaran Kosa Kata Arab Kontemporari</h1>
    <p class="sub">10 soalan pilihan jawapan daripada Mu'jam al-Lughah al-'Arabiyyah al-Mu'asirah. Jawapan betul berturut-turut memberi mata bonus.</p>
    <div class="divider"></div>
    <div class="grid-3">
      <button class="card feature" data-start="def" style="text-align:left"><div class="eyebrow">Mod 1</div><h3>Takrif → Kata</h3><p>Baca takrif Arabnya, kemudian pilih kata masukan yang paling tepat.</p></button>
      <button class="card feature" data-start="word" style="text-align:left"><div class="eyebrow">Mod 2</div><h3>Kata → Takrif</h3><p>Lihat kata masukan berbaris, kemudian pilih takrifnya yang betul.</p></button>
      <button class="card feature" data-start="domain" style="text-align:left"><div class="eyebrow">Mod 3 · Eksklusif</div><h3>Istilah Bidang Ilmu</h3><p>Kenal pasti disiplin ilmu bagi 10 istilah moden (Perubatan, Fiqh, Kimia, Komputer…).</p></button>
    </div>
    ${best ? `<p class="hint" style="margin-top:18px">Rekod terbaik anda: <b>${best.score}</b> mata (${best.ok}/10 betul).</p>` : ''}
    <p class="hint">Pintasan papan kekunci: <kbd>1</kbd>–<kbd>4</kbd> untuk memilih jawapan, <kbd>Enter</kbd> untuk soalan seterusnya.</p>
  </div>`, 'uji');
  $$('[data-start]').forEach(b => b.onclick = () => startQuiz(b.dataset.start));
}

async function startQuiz(mode) {
  view.innerHTML = `<div class="quiz"><div class="eyebrow">Menyediakan soalan…</div><div class="skeleton"></div><div class="skeleton"></div></div>`;
  const r = Math.random;
  if (mode === 'domain') {
    const allDoms = [...(META.bidang || [])].filter(d => (byDomain.get(d.kod)?.length || 0) >= 15);
    const picked = [];
    const used = new Set();
    let guard = 0;
    while (picked.length < QZ.n && guard++ < 400) {
      const dom = allDoms[Math.floor(r() * allDoms.length)];
      const list = byDomain.get(dom.kod) || [];
      const e = list[Math.floor(r() * list.length)];
      if (!e || used.has(e.id) || e.doms.length !== 1) continue;
      used.add(e.id);
      picked.push({ e, dom });
    }
    const needBabs = [...new Set(picked.map(x => x.e.b))].filter(b => !MJ.bab[b]);
    if (needBabs.length) await Promise.all(needBabs.map(b => load('bab', b).catch(() => null)));
    const qs = picked.map(({ e, dom }) => {
      const m = firstMeaning(e).replace(/\([^()]+\)/g, '').trim();
      const others = allDoms.filter(d => d.kod !== dom.kod).sort(() => r() - .5).slice(0, 3);
      const opts = [dom, ...others].sort(() => r() - .5);
      return { a: { e, dom, m }, opts };
    });
    Object.assign(QZ, { mode, qs, i: 0, score: 0, ok: 0, streak: 0, best: 0, log: [] });
    return drawQ();
  }
  const babs = new Set();
  while (babs.size < 6) babs.add(1 + Math.floor(r() * 28));
  await Promise.all([...babs].map(b => load('bab', b).catch(() => null)));
  const pool = [];
  for (const b of babs) {
    for (const e of byBab[b]) {
      if (!e.k || e.nk.length < 3 || e.kb.includes('/') || !MJ.bab[b]) continue;
      const m = firstMeaning(e).replace(/\([^()]+\)/g, '').replace(/"[^"]*"/g, '').trim();
      const ms = stripH(m);
      if (ms.length < 18 || ms.length > 150 || normC(ms).includes(e.nk)) continue;
      pool.push({ e, m });
    }
  }
  const pick = arr => arr.splice(Math.floor(r() * arr.length), 1)[0];
  const qs = [], pcopy = [...pool];
  while (qs.length < QZ.n && pcopy.length > 4) {
    const a = pick(pcopy);
    const others = pool.filter(x => x.e.nk !== a.e.nk && stripH(x.m) !== stripH(a.m));
    const same = others.filter(x => x.e.jenis === a.e.jenis);
    const src = same.length >= 10 ? same : others;
    const ds = new Set([a.e.id]);
    const opts = [a];
    let guard = 0;
    while (opts.length < 4 && guard++ < 200) {
      const d = src[Math.floor(r() * src.length)];
      if (!ds.has(d.e.id)) { ds.add(d.e.id); opts.push(d); }
    }
    opts.sort(() => r() - .5);
    qs.push({ a, opts });
  }
  Object.assign(QZ, { mode, qs, i: 0, score: 0, ok: 0, streak: 0, best: 0, log: [] });
  drawQ();
}

function drawQ() {
  const q = QZ.qs[QZ.i];
  const pct = 100 * QZ.i / QZ.qs.length;
  let prompt = '', opt;
  if (QZ.mode === 'domain') {
    prompt = `<div class="eyebrow">Istilah ini tergolong dalam bidang ilmu manakah?</div>
      <div class="q ar" style="font-size:calc(var(--ar-size) * 2);font-weight:700;line-height:1.5;color:var(--head);margin-bottom:8px">${esc(H(q.a.e.kb))}</div>
      <div class="q ar" style="font-size:calc(var(--ar-size) - 1px);color:var(--ink-2);margin-top:0">${esc(H(q.a.m).slice(0, 190))}</div>`;
    opt = (o, j) => `<button class="opt" data-j="${j}" style="font-size:20px;line-height:1.5"><span><b>${esc(o.ar)}</b> <small style="font-family:var(--ui);font-size:12px;color:var(--muted);display:block;direction:ltr">${esc(o.ms)}</small></span><kbd>${j + 1}</kbd></button>`;
  } else if (QZ.mode === 'def') {
    prompt = `<div class="eyebrow">Kata manakah yang bermaksud… (${esc(q.a.e.jenis)})</div><div class="q ar">${esc(H(q.a.m))}</div>`;
    opt = (o, j) => `<button class="opt" data-j="${j}"><span>${esc(H(o.e.kb))}</span><kbd>${j + 1}</kbd></button>`;
  } else {
    prompt = `<div class="eyebrow">Apakah makna bagi kata ini? [${esc(q.a.e.aj)}]</div><div class="q ar" style="font-size:calc(var(--ar-size) * 2.3);font-weight:700;line-height:1.6;color:var(--head)">${esc(H(q.a.e.kb))}</div>`;
    opt = (o, j) => `<button class="opt" data-j="${j}" style="font-size:calc(var(--ar-size) - 2px);font-weight:400;line-height:1.8"><span>${esc(H(o.m))}</span><kbd>${j + 1}</kbd></button>`;
  }
  setView(`<div class="quiz">
    <div class="quiz-top"><span class="tag">Soalan ${QZ.i + 1}/${QZ.qs.length}</span><div class="progress"><i style="width:${pct}%"></i></div><div class="score">rentak ${QZ.streak}<span><b data-sc="${QZ.score}">${QZ.score}</b> mata</span></div></div>
    <div class="qcard">${prompt}<div class="opts">${q.opts.map(opt).join('')}</div>
    <div class="qfoot"><span class="hint" id="qmsg" style="margin:0"></span><button class="btn primary" id="qnext" hidden>Seterusnya →</button></div></div></div>`, 'uji');
  $$('.opt').forEach(b => b.onclick = () => answer(+b.dataset.j));
  $('#qnext').onclick = nextQ;
}

function answer(j) {
  const q = QZ.qs[QZ.i];
  if (q.done) return;
  q.done = true;
  const right = QZ.mode === 'domain' ? q.opts.findIndex(o => o.kod === q.a.dom.kod) : q.opts.indexOf(q.a);
  const ok = j === right;
  $$('.opt').forEach((b, k) => { b.disabled = true; if (k === right) b.classList.add('ok'); else if (k === j) b.classList.add('bad'); });
  if (ok) { QZ.streak++; QZ.ok++; QZ.score += 10 + Math.min(QZ.streak - 1, 5) * 2; QZ.best = Math.max(QZ.best, QZ.streak); }
  else QZ.streak = 0;
  QZ.log.push({ e: q.a.e, ok });
  const before = +($('.score [data-sc]')?.dataset.sc || 0);
  $('.score').innerHTML = `rentak ${QZ.streak}<span><b data-sc="${QZ.score}">${before}</b> mata</span>`;
  if (QZ.score !== before) {
    const el = $('.score [data-sc]'), t0 = performance.now(), dur = motionAllowed() ? 500 : 0;
    const tick = t => { const k = dur ? Math.min(1, (t - t0) / dur) : 1; el.textContent = Math.round(before + (QZ.score - before) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    el.parentElement.classList.add('bump');
  }
  const ansLabel = QZ.mode === 'domain' ? `<b>(${esc(q.a.dom.kod)}) ${esc(q.a.dom.ar)} — ${esc(q.a.dom.ms)}</b>` : `<a class="link ar" href="#/entri/${q.a.e.id}">${esc(H(q.a.e.kb))}</a> (hlm. ${q.a.e.hlm})`;
  $('#qmsg').innerHTML = ok ? (QZ.streak >= 3 ? `Betul — ${QZ.streak} berturut-turut!` : 'Betul.') : `Jawapan: ${ansLabel}`;
  $('#qnext').hidden = false;
  $('#qnext').focus();
}

function nextQ() {
  QZ.i++;
  if (QZ.i < QZ.qs.length) return drawQ();
  const pct = Math.round(100 * QZ.ok / QZ.qs.length);
  const prev = store.get('quizBest', null);
  const rec = !prev || QZ.score > prev.score;
  if (rec) store.set('quizBest', { score: QZ.score, ok: QZ.ok });
  setView(`<div class="quiz"><div class="result">
    <div class="big-score">${QZ.ok}<span style="color:var(--muted);font-size:.4em"> / ${QZ.qs.length}</span></div>
    <h2>${pct >= 90 ? 'Mumtaz! Penguasaan Cemerlang.' : pct >= 70 ? 'Jayyid Jiddan! Baik.' : pct >= 50 ? 'Sederhana.' : 'Teruskan usaha.'}</h2>
    <p class="sub" style="margin:0 auto">${QZ.score} mata · rentak terbaik ${QZ.best}${rec ? ' · Rekod baharu!' : ''}</p>
    <div style="display:flex;gap:10px;justify-content:center;margin-top:20px"><button class="btn primary" data-again>Main lagi</button><a class="btn" href="#/uji">Tukar mod</a></div>
    <div class="review">${QZ.log.map(l => `<a href="#/entri/${l.e.id}"><span>${l.ok ? '✓' : '✗'} hlm. ${l.e.hlm} · [${esc(l.e.aj)}]</span><span class="ar">${esc(H(l.e.kb))}</span></a>`).join('')}</div>
  </div></div>`, 'uji');
  if (pct >= 70) confetti(60);
  $('[data-again]').onclick = () => startQuiz(QZ.mode);
}

// ---------- Saved View ----------
function renderSaved(params) {
  const tab = params.get('t') || 'fav';
  const noteIds = Object.keys(NOTES);
  const ids = tab === 'fav' ? FAV : tab === 'note' ? noteIds : HIST;
  const list = ids.map(id => byId.get(id)).filter(Boolean);
  setView(`<div class="eyebrow">KOLEKSI PERIBADI</div>
  <h1 class="h-disp">Simpanan, Nota &amp; Sejarah</h1>
  <p class="sub">Kata kegemaran, nota kajian peribadi dan jejak bacaan anda disimpan secara setempat dalam pelayar ini.</p>
  <div class="modes" style="margin:18px 0">
    <a class="chip ${tab === 'fav' ? 'on' : ''}" href="#/simpanan">${icon('i-star')} Kegemaran <span class="n">${FAV.length}</span></a>
    <a class="chip ${tab === 'note' ? 'on' : ''}" href="#/simpanan?t=note">${icon('i-note')} Nota Peribadi <span class="n">${noteIds.length}</span></a>
    <a class="chip ${tab === 'hist' ? 'on' : ''}" href="#/simpanan?t=hist">Sejarah Bacaan <span class="n">${HIST.length}</span></a>
    ${list.length && tab !== 'note' ? `<button class="chip" id="clr">Kosongkan</button>` : ''}
  </div>
  ${tab === 'note'
    ? (list.length ? `<div class="results">${list.map(e => `<a class="res" href="#/entri/${e.id}"><span class="w ar">${esc(H(e.kb))}</span><span class="meta"><span class="tag ar">${esc(e.aj)}</span><span>hlm. ${e.hlm}</span></span><span class="snip" style="font-family:var(--ui);font-size:13.5px;direction:ltr;text-align:left;color:var(--ink)">${esc(NOTES[e.id])}</span></a>`).join('')}</div>` : `<div class="empty"><div class="big">✎</div><p>Belum ada nota peribadi. Buka mana-mana entri untuk mencatat nota kajian anda.</p></div>`)
    : (list.length ? `<div class="tiles">${list.map(tile).join('')}</div>` : `<div class="empty"><div class="big">☆</div><p>${tab === 'fav' ? 'Belum ada kata kegemaran. Tekan “Simpan” pada mana-mana entri.' : 'Belum ada sejarah bacaan.'}</p></div>`)}`, 'simpanan');
  const c = $('#clr');
  if (c) c.onclick = () => {
    if (!confirm('Kosongkan senarai ini?')) return;
    if (tab === 'fav') { FAV = []; store.set('fav', FAV); }
    else { HIST = []; store.set('hist', HIST); }
    renderSaved(params);
  };
}

// ---------- About & Introduction View ----------
function renderAbout() {
  const stats = [
    ['5,778', 'Akar Kata (الجذور)', '٥,٧٧٨ جذرًا'],
    ['32,300', 'Jumlah Kata Masukan', '٣٢,٣٠٠ مدخل'],
    ['10,475', 'Kata Kerja (الأفعال)', '١٠,٤٧٥ مدخلاً'],
    ['20,070', 'Kata Nama Mufrad', '٢٠,٠٧٠ مدخلاً'],
    ['1,362', 'Kata Nama Jamak', '١,٣٦٢ مدخلاً'],
    ['369', 'Kata Tugas (وظيفية)', '٣٦٨ مدخلاً'],
    ['63,019', 'Jumlah Makna (المعاني)', '٦٣,٠١٩ معنًى'],
    ['17,883', 'Ungkapan Konteks (°)', '١٧,٨٨٣ تعبيرًا سياقيًّا'],
    ['10,064', 'Istilah Bidang Ilmu', '١٠,٠٦٤ مصطلحًا'],
    ['6,560', 'Ayat al-Quran (﴿﴾)', '٦,٥٦٠ آيةً'],
    ['696', 'Hadis Nabawi', '٦٩٦ حديثًا'],
    ['722', 'Peribahasa Arab', '٧٢٢ مَثَلاً'],
  ];
  const symbols = [
    ['[مفرد]', 'Kata nama tunggal (Mufrad)'],
    ['[جمع]', 'Kata nama jamak / ism jama\''],
    ['[مثنى]', 'Kata nama dua (Muthanna)'],
    ['[كلمة وظيفية]', 'Kata tugas / partikel tatabahasa'],
    ['• (نقطة)', 'Sub-entri / frasa masukan dalam contoh'],
    ['° (دائرة)', 'Ungkapan konteks / kolokasi (التعبيرات السياقية)'],
    ['﴿ … ﴾', 'Petikan ayat al-Quran al-Karim & qiraat'],
    ['« … »', 'Contoh ayat tambahan (الأمثلة الإضافية)'],
    ['ج / جج', 'Jamak / Jamak kepada jamak'],
    ['مف / مؤ / مذ', 'Mufrad / Muannas / Muzakkar'],
  ];

  setView(`<div class="prose">
    <div class="eyebrow">TENTANG KAMUS &amp; METODOLOGI</div>
    <h1 class="h-disp">Mu'jam al-Lughah al-'Arabiyyah al-Mu'asirah <span class="ar" style="font-family:var(--title);color:var(--head)">معجم اللغة العربية المعاصرة</span></h1>
    <p class="sub">Kamus bahasa Arab kontemporari yang monumental karya Profesor Dr. Ahmad Mukhtar 'Abd al-Hamid 'Umar (1933–2003M / 1424H) bersama pasukan penyelidik, diterbitkan oleh 'Alam al-Kutub, Kaherah (Cetakan Pertama, 1429H / 2008M).</p>
  </div>

  <div class="section">
    <div class="section-head"><div><div class="eyebrow">STATISTIK RASMI KAMUS (الإحصائيات)</div><h2>Kandungan Korpus</h2></div></div>
    <div class="stats-grid">${stats.map(([n, ms, ar]) => `<div class="stat-box"><b>${n}</b><span>${ms}</span><small lang="ar">${ar}</small></div>`).join('')}</div>
  </div>

  <div class="section">
    <div class="section-head"><div><div class="eyebrow">PANDUAN SIMBOL &amp; SINGKATAN</div><h2>Rumuz &amp; Istilah Saraf</h2></div></div>
    <div class="legend">${symbols.map(([a, b]) => `<div><span class="ar">${esc(a)}</span><span>${esc(b)}</span></div>`).join('')}</div>
  </div>

  <div class="section">
    <div class="section-head"><div><div class="eyebrow">34 SINGKATAN BIDANG ILMU</div><h2>Kod Disiplin Istilah</h2></div><a class="link" href="#/bidang">Teroka halaman Bidang Ilmu →</a></div>
    <div class="legend">${(META.bidang || []).map(d => `<div><a class="ar" href="#/bidang/${enc(d.kod)}">(${esc(d.kod)}) ${esc(d.ar)}</a><span>${esc(d.ms)} (${fmt(d.n)})</span></div>`).join('')}</div>
  </div>

  <div class="section">
    <div class="section-head"><div><div class="eyebrow">PINTASAN PAPAN KEKUNCI</div><h2>Navigasi Pantas</h2></div></div>
    <div class="legend">
      <div><span><kbd>/</kbd></span><span>Fokus kotak carian</span></div>
      <div><span><kbd>⌘</kbd>/<kbd>Ctrl</kbd> + <kbd>K</kbd></span><span>Buka palet carian pantas</span></div>
      <div><span><kbd>←</kbd> <kbd>→</kbd></span><span>Entri seterusnya / sebelumnya</span></div>
      <div><span><kbd>R</kbd></span><span>Lompat ke kata rawak</span></div>
      <div><span><kbd>1</kbd>–<kbd>4</kbd>, <kbd>Enter</kbd></span><span>Jawab kuiz Uji Diri</span></div>
    </div>
  </div>

  <div class="section">
    <div class="section-head"><div><div class="eyebrow">MUQADDIMAH PENGARANG (المقدمة)</div><h2>Pengenalan &amp; Manhaj Kamus</h2></div><a class="link" href="${pdfHref(7)}" target="_blank" rel="noopener">Buka PDF Muqaddimah ↗</a></div>
    <div class="card intro-ar ar" style="padding:24px;border:1px solid var(--rule);background:var(--surface);border-radius:14px;max-height:600px;overflow:auto">
      ${(META.pengenalan || []).map(sec => `<div style="padding-bottom:18px;margin-bottom:18px;border-bottom:1px solid var(--rule)"><div style="font:500 12px var(--ui);color:var(--muted);direction:ltr;text-align:left">Halaman Cetak ${sec.hlm}</div>${esc(sec.teks).replace(/\n/g, '<br>')}</div>`).join('')}
    </div>
  </div>`, 'tentang');
}

function notFound() {
  setView(`<div class="empty"><div class="big">؟</div><p>Halaman tidak ditemui.</p><a class="btn primary" href="#/">Kembali ke laman utama</a></div>`, '');
}

// ---------- Command Palette (⌘K) ----------
const pal = $('#palette'), palIn = $('#palInput'), palList = $('#palList');
let palSel = 0, palItems = [], overlayTrigger = null;
function openPalette() {
  closeDrawer();
  closePdfModal();
  overlayTrigger = document.activeElement;
  pal.hidden = false;
  palIn.value = '';
  palIn.focus();
  drawPal();
}
function closePalette() {
  if (pal.hidden) return;
  pal.hidden = true;
  overlayTrigger?.focus();
}
function drawPal() {
  const q = palIn.value;
  palItems = q ? searchWords(q, '', 30) : HIST.slice(0, 8).map(id => byId.get(id)).filter(Boolean);
  if (q && !palItems.length) palItems = lemmaGuess(q).slice(0, 30);
  palSel = 0;
  palList.innerHTML = (q ? '' : `<div class="hint" style="padding:6px 14px">${palItems.length ? 'Baru dilihat' : 'Taip untuk mencari 32,300 entri & 5,778 akar'}</div>`) +
    palItems.map((e, k) => `<a class="pal-item ${k ? '' : 'sel'}" href="#/entri/${e.id}" data-k="${k}"><small>hlm. ${e.hlm} · ${esc(e.jenis)}${e.aj ? ' · [' + esc(e.aj) + ']' : ''}</small><span class="ar">${headwordHTML(e.kb, e.a)}</span></a>`).join('') ||
    `<div class="empty" style="padding:24px">Tiada padanan.</div>`;
}
palIn.addEventListener('input', drawPal);
palIn.addEventListener('keydown', ev => {
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
    ev.preventDefault();
    palSel = Math.max(0, Math.min(palItems.length - 1, palSel + (ev.key === 'ArrowDown' ? 1 : -1)));
    $$('.pal-item').forEach((a, k) => a.classList.toggle('sel', k === palSel));
    $$('.pal-item')[palSel]?.scrollIntoView({ block: 'nearest' });
  } else if (ev.key === 'Enter' && palItems[palSel]) {
    location.hash = '#/entri/' + palItems[palSel].id;
    closePalette();
  }
});
pal.addEventListener('click', ev => { if (ev.target === pal || ev.target.closest('.pal-item')) closePalette(); });

// ---------- Settings Drawer ----------
const drawer = $('#drawer');
const PALETTES = { nila: 'Nila Malam', delima: 'Merah Delima', arang: 'Arang & Emas' };
function syncSettingsUI() {
  $('#setSize').value = S.size;
  $('#setHarakat').checked = S.harakat;
  if ($('#setRootMark')) $('#setRootMark').checked = S.rootMark;
  $('#setMotion').checked = S.motion;
  $$('#setTheme button').forEach(b => b.classList.toggle('on', b.dataset.v === S.theme));
  $$('#setPalette button').forEach(b => {
    const on = b.dataset.v === S.palette;
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', on);
  });
  $('#palName').textContent = PALETTES[S.palette] || PALETTES.nila;
}
$$('#setPalette button').forEach(b => b.onclick = () => { S.palette = b.dataset.v; applySettings(); syncSettingsUI(); });
function closeDrawer() { if (drawer.hidden) return; drawer.hidden = true; $('#btnSettings').focus(); }
$('#btnSettings').onclick = () => { closePalette(); closePdfModal(); syncSettingsUI(); drawer.hidden = false; $('.drawer-card').focus(); };
drawer.addEventListener('click', ev => { if (ev.target === drawer || ev.target.closest('[data-close]')) closeDrawer(); });
$('#setSize').oninput = ev => { S.size = +ev.target.value; applySettings(); };
$('#setHarakat').onchange = ev => { S.harakat = ev.target.checked; applySettings(); route(); };
$('#setRootMark')?.addEventListener('change', ev => { S.rootMark = ev.target.checked; applySettings(); });
$('#setMotion').onchange = ev => { S.motion = ev.target.checked; applySettings(); };
$$('#setTheme button').forEach(b => b.onclick = () => { S.theme = b.dataset.v; applySettings(); syncSettingsUI(); });
$('#btnTheme').onclick = () => {
  const dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  S.theme = dark ? 'light' : 'dark';
  applySettings();
};
$('#btnPalette').onclick = openPalette;
$('#btnRandom').onclick = () => { location.hash = '#/entri/' + randomEntry().id; };

// ---------- On-screen Arabic Keyboard ----------
const KB = [
  ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'د'],
  ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط'],
  ['ذ', 'ئ', 'ء', 'ؤ', 'ر', 'ى', 'ة', 'و', 'ز', 'ظ'],
  ['أ', 'إ', 'آ', ' ', '⌫', '✕']
];
const kbd = $('#kbd');
kbd.innerHTML = KB.map(r => `<div class="row">${r.map(k => `<button type="button" data-k="${k}" class="${k === ' ' || k === '⌫' || k === '✕' ? 'wide' : ''}">${k === ' ' ? 'Ruang' : k === '⌫' ? '⌫ Padam' : k === '✕' ? 'Tutup' : k}</button>`).join('')}</div>`).join('');
let kbTarget = null;
document.addEventListener('focusin', ev => { if (ev.target.matches('input[lang="ar"]')) kbTarget = ev.target; });
document.addEventListener('click', ev => {
  const t = ev.target.closest('[data-kbd]');
  if (t) { ev.preventDefault(); kbTarget = t.closest('.search-box')?.querySelector('input') || kbTarget; kbd.hidden = !kbd.hidden; }
});
kbd.addEventListener('mousedown', ev => ev.preventDefault());
kbd.addEventListener('click', ev => {
  const b = ev.target.closest('[data-k]');
  if (!b) return;
  const k = b.dataset.k;
  if (k === '✕') { kbd.hidden = true; return; }
  const inp = kbTarget || $('#q') || $('#rq') || $('#dq');
  if (!inp) return;
  const s = inp.selectionStart ?? inp.value.length, e2 = inp.selectionEnd ?? inp.value.length;
  if (k === '⌫') {
    const a = s === e2 ? Math.max(0, s - 1) : s;
    inp.value = inp.value.slice(0, a) + inp.value.slice(e2);
    inp.setSelectionRange(a, a);
  } else {
    inp.value = inp.value.slice(0, s) + k + inp.value.slice(e2);
    inp.setSelectionRange(s + 1, s + 1);
  }
  inp.dispatchEvent(new Event('input', { bubbles: true }));
  inp.focus();
});

// ---------- Router ----------
function route() {
  searchSeq++;
  closePeek();
  view.removeEventListener('click', homeClicks);
  closePalette();
  const h = location.hash.slice(1) || '/';
  const [path, qs] = h.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  const params = new URLSearchParams(qs || '');
  switch (parts[0]) {
    case undefined: return renderHome(params);
    case 'huruf': return parts[1] ? renderLetter(+parts[1], params) : renderLetters();
    case 'entri': return renderEntry(parts[1]);
    case 'akar': return parts[1] ? renderRoot(parts[1]) : renderRoots(params);
    case 'bidang': return parts[1] ? renderDomain(parts[1]) : renderDomains();
    case 'uji': return renderQuizStart();
    case 'simpanan': return renderSaved(params);
    case 'tentang': return renderAbout();
    default: return notFound();
  }
}
window.addEventListener('hashchange', route);

document.addEventListener('keydown', ev => {
  const overlay = !pal.hidden ? $('.palette-card') : !drawer.hidden ? $('.drawer-card') : !pdfModal.hidden ? $('.pdf-card') : null;
  if (overlay && ev.key === 'Tab') {
    const items = [...overlay.querySelectorAll('a[href], button, input, [tabindex="0"]')].filter(el => !el.disabled && el.getClientRects().length);
    const first = items[0], last = items[items.length - 1];
    if (ev.shiftKey && (document.activeElement === first || document.activeElement === overlay)) { ev.preventDefault(); last?.focus(); }
    else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first?.focus(); }
    return;
  }
  const typing = ev.target.matches('input, textarea');
  if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); pal.hidden ? openPalette() : closePalette(); return; }
  if (ev.key === 'Escape') { closePeek(); closePalette(); closeDrawer(); closePdfModal(); kbd.hidden = true; return; }
  if (overlay || typing || (ev.target.closest('button, a, select') && ['Enter', ' '].includes(ev.key)) || ev.metaKey || ev.ctrlKey || ev.altKey) return;
  if (ev.key === '/') { ev.preventDefault(); const q = $('#q') || $('#rq') || $('#dq'); q ? q.focus() : openPalette(); return; }
  if (ev.key.toLowerCase() === 'r') { location.hash = '#/entri/' + randomEntry().id; return; }
  const m = location.hash.match(/^#\/entri\/(.+)$/);
  if (m && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight')) {
    const e = byId.get(decodeURIComponent(m[1]));
    if (!e) return;
    const t = E[e.i + (ev.key === 'ArrowLeft' ? 1 : -1)];
    if (t) { navDir = ev.key === 'ArrowLeft' ? 'next' : 'prev'; location.hash = '#/entri/' + t.id; }
  }
  if (location.hash.startsWith('#/uji') && QZ.qs && QZ.qs[QZ.i]) {
    if (/^[1-4]$/.test(ev.key)) answer(+ev.key - 1);
    else if (ev.key === 'Enter' && QZ.qs[QZ.i].done) { ev.preventDefault(); nextQ(); }
  }
});

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applySettings);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', applySettings);

applySettings();
route();
(window.requestIdleCallback || (f => setTimeout(f, 1200)))(() => ensureAll());
})();
