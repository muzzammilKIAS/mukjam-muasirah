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
    e.nw = e.nk.split(/[\s/،,]+/).filter(Boolean);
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
      out += `<a class="pg-mark" href="${pdfHref(pgNum)}" target="_blank" rel="noopener" title="Buka halaman cetak ${pgNum}" lang="ms">hlm. ${pgNum}</a>`;
    } else if (m[2] != null) {
      out += `<span class="ex">«${wrapWords(m[2], click)}»</span>`;
    } else if (m[3] != null) {
      const inner = stripH(m[3]).trim();
      const dom = DOMAIN_MAP.get(inner);
      if (dom) {
        out += `<a class="dom-inline" href="#/bidang/${enc(dom.kod)}" title="${esc(dom.ar)} · ${esc(dom.ms)}">(${esc(m[3])})</a>`;
      } else {
        out += `<span class="paren">(${wrapWords(m[3], click)})</span>`;
      }
    }
    last = m.index + m[0].length;
  }
  out += wrapWords(str.slice(last), click);
  // Highlight morphological abbreviations (ج، مف، مؤ، مث، مذ)
  out = out.replace(/(^|[\s:،])(جج|ج|مف|مؤ|مث|مذ)(?=\s)/g, (full, pre, abbr) =>
    `${pre}<abbr class="morph" title="${esc(MORPH_ABBR[abbr] || abbr)}">${abbr}</abbr>`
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
    out += `<span class="qr">﴿${wrapWords(m[1].trim(), click)}﴾</span>`;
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
    html += `<span class="ctx-exp"><span class="ctx-deg" aria-label="Ungkapan" title="Ungkapan konteks">°</span> ${renderInlineFragment(p, click)}</span>`;
  }
  return html;
}

function renderSubEntry(text, click = true) {
  const s = H(text);
  const colonIdx = s.indexOf(':');
  if (colonIdx > 0 && colonIdx < 90) {
    const subHw = s.slice(0, colonIdx).trim();
    const rest = s.slice(colonIdx + 1).trim();
    return `<div class="sub-ent" lang="ar"><span class="sub-bullet" aria-hidden="true">•</span><div><span class="sub-hw">${wrapWords(subHw, click)}</span>: ${renderRich(rest, click)}</div></div>`;
  }
  return `<div class="sub-ent" lang="ar"><span class="sub-bullet" aria-hidden="true">•</span><div>${renderRich(text, click)}</div></div>`;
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
    const words = e.nw;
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
      if ((e.nk === w || e.nw.includes(w)) && !ids.has(e.id)) {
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
    if (roots.get(r).some(e => e.nw.includes(w))) score -= 25;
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

// ---------- Gold Star Confetti ----------
function confetti(n = 55) {
  if (!motionAllowed()) return;
  const cv = $('#confetti');
  if (!cv) return;
  cv.hidden = false;
  const cx = cv.getContext('2d');
  const W = cv.width = innerWidth * devicePixelRatio, Ht = cv.height = innerHeight * devicePixelRatio;
  const cs = getComputedStyle(document.documentElement);
  const cols = ['--accent', '--rubric', '--gold', '--ink-2'].map(v => cs.getPropertyValue(v).trim()).filter(Boolean);
  if (!cols.length) cols.push('#1F3A68');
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
  <span class="w" lang="ar">${headwordHTML(e.kb, e.a)}</span>
  <span class="t-foot"><span class="a" lang="ar">${e.aj ? esc(e.aj) : ''}</span><span class="id">hlm. ${e.hlm}</span></span>
</a>`;

function resCard(e, snip) {
  const sn = snip != null ? snip : esc(H(firstMeaning(e)).slice(0, 220));
  const domBadges = (e.doms || []).slice(0, 2).map(c => {
    const d = DOMAIN_MAP.get(c);
    return d ? `<span class="tag" lang="ar" title="${esc(d.ms)}">${esc(d.kod)}</span>` : '';
  }).join('');
  return `<a class="res" href="#/entri/${e.id}">
    <span class="w" lang="ar">${headwordHTML(e.kb, e.a)}</span>
    <span class="meta">
      ${e.aj ? `<span class="root" lang="ar">${esc(e.aj)}</span>` : ''}
      <span class="tag" lang="ar">${esc(e.jenis)}</span>
      ${domBadges}
      <span class="pg">jld. ${e.jilid}, hlm. ${e.hlm}</span>
    </span>
    ${sn ? `<span class="snip" lang="ar">${sn}</span>` : ''}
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
const TF_OPTS = [['', 'Semua', 32300], ['فعل', 'Kata kerja', 10475], ['مفرد', 'Mufrad', 20070], ['جمع', 'Jamak', 1362], ['كلمة وظيفية', 'Kata tugas', 369]];
function homeHTML(q, mode, tf) {
  const maxN = Math.max(...META.bab.map(b => b.n));
  const thumbs = META.bab.map((b, i) =>
    `<a href="#/huruf/${b.bab}" title="حرف ${esc(b.nama)} · ${fmt(b.n)} entri" style="--p:${(b.n / maxN).toFixed(3)}"><b lang="ar">${LETTERS[i]}</b><small>${fmt(b.n)}</small><i aria-hidden="true"></i></a>`
  ).join('');
  const topDoms = [...(META.bidang || [])].sort((a, b) => b.n - a.n).slice(0, 10);
  return `
  <section class="title-page" aria-labelledby="home-title">
    <p class="tp-kicker">Kamus bahasa Arab kontemporari</p>
    <h1 id="home-title" class="tp-title" lang="ar">معجم اللغة العربية المعاصرة</h1>
    <p class="tp-lat">Mu'jam al-Lughah al-'Arabiyyah al-Mu'asirah <span>·</span> Dr. Ahmad Mukhtar 'Umar <span>·</span> 'Alam al-Kutub, Kaherah</p>
    <div class="search" role="search">
      <label class="sr-only" for="q">Cari kata masukan, akar atau teks takrif</label>
      <div class="search-box search-box-lg">
        ${icon('i-search')}
        <input id="q" type="search" dir="rtl" lang="ar" placeholder="ابحث عن كلمة أو جذر…" value="${esc(q)}" autocomplete="off" spellcheck="false" enterkeyhint="search" aria-describedby="search-help">
        <button class="icon-btn" type="button" data-kbd title="Papan kekunci Arab" aria-label="Papan kekunci Arab">${icon('i-kbd')}</button>
        <button class="search-submit" type="button" id="searchSubmit">Cari</button>
      </div>
      <div class="search-opts">
        <div class="seg" role="group" aria-label="Jenis carian">
          <button type="button" class="${mode === 'pintar' ? 'on' : ''}" aria-pressed="${mode === 'pintar'}" data-mode="pintar">Kata &amp; akar</button>
          <button type="button" class="${mode === 'teks' ? 'on' : ''}" aria-pressed="${mode === 'teks'}" data-mode="teks">Teks penuh</button>
        </div>
        <div class="type-filters" role="group" aria-label="Tapis jenis kata">
          ${TF_OPTS.map(([k, lbl, n]) => `<button type="button" class="chip ${tf === k ? 'on' : ''}" aria-pressed="${tf === k}" data-tf="${k}" title="${fmt(n)} entri">${lbl}</button>`).join('')}
        </div>
      </div>
      <p class="search-examples" id="search-help"><span>Contoh</span>
        ${['علم', 'مستشفى', 'حاسوب', 'استغفار', 'مأزق'].map(w => `<button type="button" data-query="${w}" lang="ar">${w}</button>`).join('')}
        <span class="search-keys">Tekan <kbd>/</kbd> untuk mencari dari mana-mana halaman</span>
      </p>
    </div>
    <dl class="tp-facts">
      <div><dt>Kata masukan</dt><dd>${fmt(META.jumlah)}</dd></div>
      <div><dt>Akar</dt><dd>${fmt(roots.size)}</dd></div>
      <div><dt>Bidang ilmu</dt><dd>34</dd></div>
      <div><dt>Halaman cetak</dt><dd>2,523</dd></div>
    </dl>
  </section>
  <div id="results" aria-live="polite"></div>
  <div id="homeCards">
    <section class="section">
      <header class="section-head">
        <h2>Indeks huruf</h2>
        <a class="link" href="#/huruf">Semua bab ${icon('i-right')}</a>
      </header>
      <nav class="thumbs" aria-label="Indeks huruf">${thumbs}</nav>
    </section>

    <div class="section home-pair">
      <section class="daily" aria-labelledby="wotd-title">
        <header class="section-head">
          <h2 id="wotd-title">Kata hari ini</h2>
          <button type="button" class="link" id="wotdNext">${icon('i-refresh')} Kata lain</button>
        </header>
        <div id="wotdBody"><div class="skeleton"></div><div class="skeleton short"></div></div>
      </section>
      <div class="home-aside">
        <section aria-labelledby="roots-title">
          <header class="section-head">
            <h2 id="roots-title">Akar terpilih</h2>
            <a class="link" href="#/akar">${fmt(roots.size)} akar ${icon('i-right')}</a>
          </header>
          <p class="muted">Setiap akar membuka peta kata terbitannya: kata kerja, masdar, sifat dan istilah.</p>
          <div class="mini-roots" id="miniRoots"></div>
        </section>
        <a class="row-link" href="#/uji">
          <span><b>Uji diri</b><small>10 soalan · takrif, kata dan bidang ilmu</small></span>
          ${icon('i-right')}
        </a>
        <a class="row-link" href="#/entri/${randomEntry().id}" data-rand>
          <span><b>Kata rawak</b><small>Buka mana-mana entri daripada ${fmt(META.jumlah)}</small></span>
          ${icon('i-right')}
        </a>
      </div>
    </div>

    <section class="section">
      <header class="section-head">
        <h2>Bidang ilmu</h2>
        <a class="link" href="#/bidang">Semua 34 bidang ${icon('i-right')}</a>
      </header>
      <div class="dom-list">
        ${topDoms.map(d => domRow(d)).join('')}
      </div>
    </section>

    ${HIST.length ? `<section class="section">
      <header class="section-head"><h2>Baru dibaca</h2><a class="link" href="#/simpanan?t=hist">Sejarah ${icon('i-right')}</a></header>
      <div class="tiles">${HIST.slice(0, 8).map(id => byId.get(id)).filter(Boolean).map(tile).join('')}</div>
    </section>` : ''}
  </div>`;
}

const domRow = (d, maxN) => `<a class="dom-row" href="#/bidang/${enc(d.kod)}">
  <span class="dr-kod" lang="ar">(${esc(d.kod)})</span>
  <span class="dr-ar" lang="ar">${esc(d.ar)}</span>
  <span class="dr-ms">${esc(d.ms)}</span>
  <span class="dr-n">${fmt(d.n)}</span>
  ${maxN ? `<i class="dr-bar" style="--p:${(d.n / maxN).toFixed(3)}" aria-hidden="true"></i>` : ''}
</a>`;

function topRoots(n, seed) {
  const r = rng(seed);
  const big = [...roots.entries()].filter(([, l]) => l.length >= 12);
  const out = [];
  while (out.length < n && big.length) out.push(big.splice(Math.floor(r() * big.length), 1)[0]);
  return out;
}

let searchSeq = 0;
const curMode = () => $('[data-mode].on')?.dataset.mode || 'pintar';
const curTf = () => $('[data-tf].on')?.dataset.tf || '';
function pagerHTML(left) { return left > 0 ? `<div class="pager"><button type="button" class="btn" id="more">Papar ${fmt(Math.min(60, left))} lagi <small>(${fmt(left)} berbaki)</small></button></div>` : ''; }
async function runSearch(q, mode, tf = '') {
  const box = $('#results');
  if (!box) return;
  const cards = $('#homeCards');
  const my = ++searchSeq;
  if (!norm(q) && !tf) {
    box.innerHTML = '';
    if (cards) cards.hidden = false;
    return;
  }
  if (cards) cards.hidden = true;

  // Hanya tapis jenis kata, tanpa kata carian
  if (!norm(q) && tf) {
    const list = E.filter(e => e.jenis === tf);
    const SHOW = 60;
    const drawTf = k => {
      box.innerHTML = `<div class="res-meta"><span><b>${fmt(list.length)}</b> kata masukan · ${esc(POS_INFO[tf]?.ms || tf)}</span></div>
        <div class="results">${list.slice(0, k).map(e => resCard(e)).join('')}</div>${pagerHTML(list.length - k)}`;
      const m = $('#more');
      if (m) m.onclick = () => drawTf(k + SHOW);
    };
    drawTf(SHOW);
    return;
  }

  if (mode === 'teks') {
    if (norm(q).length < 2) { box.innerHTML = `<div class="empty"><p>Taip sekurang-kurangnya 2 huruf untuk mencari dalam teks takrif.</p></div>`; return; }
    if (loadedCount < 28) box.innerHTML = `<div class="res-meta"><span>Memuat teks kamus <b id="ldp">${loadedCount}</b> / 28 bab</span></div><div class="loadbar"><i id="ldbar" style="width:${(loadedCount / 28 * 100).toFixed(0)}%"></i></div>`;
    await ensureAll(n => { const el = $('#ldp'), bar = $('#ldbar'); if (el) el.textContent = n; if (bar) bar.style.width = (n / 28 * 100).toFixed(0) + '%'; });
    if (my !== searchSeq) return;
    const { list, total } = await searchText(q, tf);
    if (my !== searchSeq) return;
    box.innerHTML = total ? `<div class="res-meta"><span><b>${fmt(total)}</b> entri mengandungi <span lang="ar">«${esc(stripH(q))}»</span>${tf ? ` · ${esc(POS_INFO[tf]?.ms || tf)}` : ''}</span>${total > list.length ? `<span>${fmt(list.length)} yang pertama dipaparkan</span>` : ''}</div><div class="results">${list.map(r => resCard(r.e, r.snip)).join('')}</div>`
      : `<div class="empty"><p>Tiada takrif yang mengandungi <span lang="ar">«${esc(q)}»</span>.</p></div>`;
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

  // Muat teks bab bagi hasil teratas supaya petikan takrif terus kelihatan
  const neededBabs = [...new Set(list.slice(0, 24).map(e => e.b))].filter(b => !MJ.bab[b]);
  if (neededBabs.length) {
    await Promise.all(neededBabs.map(b => load('bab', b).catch(() => null)));
    if (my !== searchSeq) return;
  }

  const rc = rootKey ? `<a class="rootcard" href="#/akar/${enc(rootKey)}">
    <span class="rl" lang="ar">${esc(rootsSpaced.get(rootKey) || [...rootKey].join(' '))}</span>
    <span class="rc-txt"><b>Keluarga akar</b><small>${fmt(roots.get(rootKey).length)} kata masukan daripada akar ini</small></span>
    <span class="go">Buka peta akar ${icon('i-right')}</span>
  </a>` : '';

  const grHTML = guessedRoots.length ? `<div class="guess">
    <span class="guess-lbl">Kemungkinan akar bagi <span lang="ar">«${esc(q.trim())}»</span></span>
    ${guessedRoots.map(r => `<a class="chip" href="#/akar/${enc(r)}"><b lang="ar">${esc(rootsSpaced.get(r) || r)}</b><span class="n">${roots.get(r).length}</span></a>`).join('')}
  </div>` : '';

  const SHOW = 60;
  const draw = k => {
    box.innerHTML = (rc || grHTML || list.length) ? `${rc}${grHTML}<div class="res-meta"><span>${guess ? 'Tiada padanan tepat. Kata dasar yang hampir:' : list.length ? `<b>${fmt(list.length)}${list.length >= 400 ? '+' : ''}</b> kata masukan` : 'Tiada kata masukan sepadan'}</span><button type="button" class="link" data-mode="teks">Cari dalam teks takrif ${icon('i-right')}</button></div><div class="results">${list.slice(0, k).map(e => resCard(e)).join('')}</div>${pagerHTML(list.length - k)}`
      : `<div class="empty"><p>Tiada kata masukan <span lang="ar">«${esc(q)}»</span>.</p><p><button type="button" class="btn primary" data-mode="teks">Cari dalam teks takrif</button></p></div>`;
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
    const m = curMode(), f = curTf();
    const sp = new URLSearchParams();
    if (input.value.trim()) sp.set('q', input.value.trim());
    if (m !== 'pintar') sp.set('m', m);
    if (f) sp.set('tf', f);
    const qs = sp.toString();
    try { history.replaceState(null, '', '#/' + (qs ? `?${qs}` : '')); } catch (_) { /* sesetengah pelayar menolak ini pada file:// */ }
    runSearch(input.value, m, f);
  };
  renderHome.sync = syncUrlAndSearch;
  input.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => { if (input.isConnected) syncUrlAndSearch(); }, curMode() === 'teks' ? 220 : 90);
  });
  view.addEventListener('click', homeClicks);
  if (q || tf) runSearch(q, mode, tf);
  $('#miniRoots').innerHTML = topRoots(8, Date.now() / 6e4 | 0).map(([r, l]) => `<a href="#/akar/${enc(r)}" title="${l.length} kata"><span lang="ar">${esc(rootsSpaced.get(r) || r)}</span><small>${l.length}</small></a>`).join('');
  $('#searchSubmit').onclick = () => {
    if (!input.value.trim()) { input.focus(); return; }
    syncUrlAndSearch();
    $('#results').scrollIntoView({ behavior: motionAllowed() ? 'smooth' : 'auto', block: 'start' });
  };
  input.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); $('#searchSubmit').click(); } });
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
    $$('.seg [data-mode]').forEach(c => { const on = c.dataset.mode === b.dataset.mode; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
    renderHome.sync ? renderHome.sync() : runSearch($('#q')?.value || '', b.dataset.mode, curTf());
    return;
  }
  const tfBtn = ev.target.closest('[data-tf]');
  if (tfBtn && view.contains(tfBtn)) {
    $$('[data-tf]').forEach(c => { const on = c === tfBtn; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
    renderHome.sync ? renderHome.sync() : runSearch($('#q')?.value || '', curMode(), tfBtn.dataset.tf);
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
  box.innerHTML = `<article class="specimen">
    <div class="sp-top">
      <span class="sp-date">${wotdStep ? 'Pilihan lain' : d}</span>
      <span class="sp-meta">${esc(e.jenis)} · jld. ${e.jilid}, hlm. ${e.hlm}</span>
    </div>
    <a class="sp-hw" lang="ar" href="#/entri/${e.id}">${esc(H(p.head))}</a>
    ${e.aj ? `<a class="sp-root" lang="ar" href="#/akar/${enc(e.a)}">${esc(e.aj)}</a>` : ''}
    <ol class="sp-senses" lang="ar">${senses.map((s, i) => `<li>${senses.length > 1 ? `<b>${arNum(i + 1)}</b>` : ''}<span>${renderRich(s.text, false)}</span></li>`).join('')}</ol>
    <a class="link" href="#/entri/${e.id}">Baca entri penuh ${icon('i-right')}</a>
  </article>`;
}

// ---------- Letters Views ----------
function pageHead(kicker, title, sub = '', extra = '') {
  return `<header class="page-intro">${kicker ? `<p class="kicker">${kicker}</p>` : ''}<h1 class="h-disp">${title}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}${extra}</header>`;
}

function renderLetters() {
  const max = Math.max(...META.bab.map(b => b.n));
  setView(`${pageHead('28 bab', 'Huruf', 'Kamus ini disusun mengikut akar kata (الترتيب الجذري). Pilih huruf pertama akar untuk melihat semua kata masukannya.')}
  <div class="letters">${META.bab.map((b, i) => `<a class="letter-card" href="#/huruf/${b.bab}">
    <span class="l" lang="ar">${LETTERS[i]}</span>
    <span class="nm" lang="ar">حرف ${esc(b.nama)}</span>
    <span class="ct">${fmt(b.n)} entri</span>
    <span class="bar" aria-hidden="true"><i style="width:${(100 * b.n / max).toFixed(1)}%"></i></span>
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
  const prevB = b > 1 ? b - 1 : 0, nextB = b < 28 ? b + 1 : 0;

  setView(`<nav class="crumbs" aria-label="Jejak"><a href="#/huruf">Huruf</a><span aria-hidden="true">/</span><span lang="ar">حرف ${esc(info.nama)}</span></nav>
  <header class="letter-head">
    <div class="giant" lang="ar" aria-hidden="true">${L}</div>
    <div>
      <p class="kicker">Bab ${b} daripada 28 · halaman cetak ${minHlm}–${maxHlm}</p>
      <h1 class="h-disp" lang="ar">حرف ${esc(info.nama)}</h1>
      <p class="sub">${fmt(words.length)} kata masukan · <a class="link" href="${pdfHref(minHlm)}" target="_blank" rel="noopener">Buka PDF hlm. ${minHlm} ${icon('i-ext')}</a></p>
    </div>
    <div class="lh-nav">
      ${nextB ? `<a class="icon-btn" href="#/huruf/${nextB}" title="Huruf seterusnya" aria-label="Huruf seterusnya: ${esc(META.bab[nextB - 1].nama)}">${icon('i-left')}<span lang="ar">${LETTERS[nextB - 1]}</span></a>` : ''}
      ${prevB ? `<a class="icon-btn" href="#/huruf/${prevB}" title="Huruf sebelumnya" aria-label="Huruf sebelumnya: ${esc(META.bab[prevB - 1].nama)}"><span lang="ar">${LETTERS[prevB - 1]}</span>${icon('i-right')}</a>` : ''}
    </div>
  </header>
  <div class="filter-bar">
    <div class="fb-row"><span class="fb-lbl">Huruf kedua akar</span>
      <div class="subfilter" lang="ar">
        <a class="chip ${h2 ? '' : 'on'}" href="#/huruf/${b}${tf ? `?tf=${enc(tf)}` : ''}">الكل <span class="n">${fmt(words.length)}</span></a>
        ${[...second.entries()].sort((a, c) => LETTERS.indexOf(a[0]) - LETTERS.indexOf(c[0])).map(([c, n]) =>
          `<a class="chip ${h2 === c ? 'on' : ''}" href="#/huruf/${b}?h2=${enc(c)}${tf ? `&tf=${enc(tf)}` : ''}">${L}${c} <span class="n">${n}</span></a>`
        ).join('')}
      </div>
    </div>
    <div class="fb-row"><span class="fb-lbl">Jenis kata</span>
      <div class="subfilter">
        ${TF_OPTS.map(([k, lbl]) => `<a class="chip ${tf === k ? 'on' : ''}" href="#/huruf/${b}?${h2 ? `h2=${enc(h2)}&` : ''}${k ? `tf=${enc(k)}` : ''}">${lbl}</a>`).join('')}
      </div>
    </div>
  </div>
  <p class="res-meta"><span><b>${fmt(shown.length)}</b> kata masukan</span></p>
  ${shown.length ? '<div class="tiles" id="tiles"></div><div class="sentinel" id="sent"></div>' : '<div class="empty"><p>Tiada kata masukan untuk tapisan ini.</p></div>'}`, 'huruf', b);
  if (shown.length) infinite($('#tiles'), $('#sent'), shown, tile, 150);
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
  const crumbs = `<nav class="crumbs" aria-label="Jejak"><a href="#/huruf">Huruf</a><span aria-hidden="true">/</span><a href="#/huruf/${e.b}" lang="ar">حرف ${esc(META.bab[e.b - 1].nama)}</a>${e.a ? `<span aria-hidden="true">/</span><a href="#/akar/${enc(e.a)}">Akar <span lang="ar">${esc(e.aj)}</span></a>` : ''}</nav>`;
  if (!soft) {
    setView(`${crumbs}<div class="entry-wrap"><article><header class="entry-hero"><h1 class="hw" lang="ar">${headwordHTML(e.kb, e.a)}</h1></header>
      <div class="skeleton"></div><div class="skeleton"></div><div class="skeleton short"></div></article></div>`, 'none', e.b);
  }
  let t;
  try { t = (await load('bab', e.b))[e.p]; }
  catch (err) { view.insertAdjacentHTML('beforeend', `<div class="empty"><p>${esc(err.message)}</p></div>`); return; }
  if (location.hash !== '#/entri/' + id) return;

  const p = parseEntry(e, t);
  const sib = e.a ? (roots.get(e.a) || []) : [];
  const prev = E[e.i - 1], next = E[e.i + 1];
  const fav = isFav(e.id);
  const posInfo = POS_INFO[e.jenis] || { label: e.jenis, ms: e.jenis };

  const itemsHTML = p.items.map(it => {
    if (it.type === 'sense') {
      return `<div class="sense"><span class="num" lang="ar">${esc(it.num)}</span><div class="body" lang="ar">${renderRich(it.text)}</div></div>`;
    } else if (it.type === 'sub') {
      return renderSubEntry(it.text);
    } else if (it.type === 'ctx') {
      return `<div class="ctx-exp block" lang="ar"><span class="ctx-mark" lang="ms">Ungkapan</span>° ${renderRich(it.text)}</div>`;
    }
    return `<div class="sense plain"><div class="body" lang="ar">${renderRich(it.text)}</div></div>`;
  }).join('');

  const body = `
    ${p.forms ? `<div class="forms" lang="ar"><span class="lbl" lang="ms">${e.jenis === 'فعل' ? 'Tasrif' : 'Saraf'}</span><div class="forms-txt">${renderRich(p.forms)}</div></div>` : ''}
    <div class="senses">${itemsHTML}</div>`;

  const domChips = (e.doms || []).map(c => {
    const d = DOMAIN_MAP.get(c);
    return d ? `<a class="dom-badge" href="#/bidang/${enc(d.kod)}" title="Bidang ${esc(d.ms)}"><span lang="ar">${esc(d.ar)}</span><small>${esc(d.ms)}</small></a>` : '';
  }).join('');

  const rootTilesHTML = e.a
    ? `<a class="root-tiles rootlink" href="#/akar/${enc(e.a)}" title="Tuding untuk menyorot kata seakar dalam takrif · tekan untuk peta akar">
        ${e.aj.split(/\s+/).map(ch => `<span class="rt-ch" lang="ar">${esc(ch)}</span>`).join('')}
      </a>`
    : '';
  const curNote = getNote(e.id);

  view.innerHTML = `${crumbs}
  <div class="entry-wrap" id="entryWrap">
    <article class="entry">
      <header class="entry-hero">
        <h1 class="hw" lang="ar">${headwordHTML(p.head, e.a, true)}</h1>
        <div class="hw-meta">
          ${rootTilesHTML}
          <span class="pos-badge" title="${esc(posInfo.ms)}"><span lang="ar">${esc(e.jenis)}</span><small>${esc(posInfo.ms)}</small></span>
          <span class="pg">jld. ${e.jilid}, hlm. ${e.hlm}</span>
        </div>
        ${domChips ? `<div class="gram">${domChips}</div>` : ''}
      </header>
      <div class="toolbar" role="toolbar" aria-label="Alat entri">
        <button type="button" class="tb" id="bSpeak" title="Dengar sebutan">${icon('i-vol')}<span>Dengar</span></button>
        <button type="button" class="tb ${fav ? 'on' : ''}" id="bFav" aria-pressed="${fav}">${icon(fav ? 'i-star-f' : 'i-star')}<span>${fav ? 'Disimpan' : 'Simpan'}</span></button>
        <button type="button" class="tb" id="bCopy" title="Salin teks berserta sitasi">${icon('i-copy')}<span>Salin</span></button>
        <button type="button" class="tb ${S.harakat ? 'on' : ''}" id="bHar" aria-pressed="${S.harakat}" title="Papar atau sembunyi baris"><span class="tb-glyph" lang="ar">بَ</span><span>Baris</span></button>
        <span class="tb-sep" aria-hidden="true"></span>
        <button type="button" class="tb" id="bSplitPdf" aria-pressed="false" title="Bandingkan teks dengan imbasan cetakan sebelah-menyebelah">${icon('i-split')}<span>Banding imbasan</span></button>
        <button type="button" class="tb" id="bPdfModal" title="Lihat imbasan halaman ${e.hlm}">${icon('i-book')}<span>Imbasan</span></button>
        <span class="tb-sep" aria-hidden="true"></span>
        <button type="button" class="tb tb-sq" id="bMinus" aria-label="Kecilkan teks Arab" title="Kecilkan teks Arab">A<small>−</small></button>
        <button type="button" class="tb tb-sq" id="bPlus" aria-label="Besarkan teks Arab" title="Besarkan teks Arab">A<small>+</small></button>
      </div>
      ${body}
      <p class="hint">Tekan mana-mana perkataan Arab dalam takrif untuk melihat maknanya. Tuding pada huruf akar untuk menyorot kata seakar.</p>
      <div class="note-box">
        <label class="note-box-head" for="entryNote"><span>${icon('i-note')} Nota peribadi</span><span id="noteStatus">${curNote ? 'Disimpan dalam pelayar ini' : 'Disimpan secara automatik'}</span></label>
        <textarea id="entryNote" rows="3" placeholder="Maksud dalam bahasa Melayu, contoh ayat atau nota kajian…">${esc(curNote)}</textarea>
      </div>
    </article>
    <aside class="side" id="entrySide" aria-label="Maklumat tambahan">
      ${sib && sib.length > 1 ? `<section class="card">
        <h2 class="card-h">Keluarga akar <span lang="ar">${esc(e.aj)}</span><span class="n">${sib.length}</span></h2>
        <div class="sib" lang="ar">${sib.slice(0, 42).map(s => `<a class="${s.id === e.id ? 'on' : ''}" ${s.id === e.id ? 'aria-current="true"' : ''} href="#/entri/${s.id}">${esc(H(s.kb))}</a>`).join('')}${sib.length > 42 ? `<a class="more" href="#/akar/${enc(e.a)}">+${sib.length - 42}</a>` : ''}</div>
        <a class="link" href="#/akar/${enc(e.a)}">Peta akar ${icon('i-right')}</a>
      </section>` : ''}
      <section class="card">
        <h2 class="card-h">Cetakan asal</h2>
        <p class="muted">Jilid ${e.jilid}, halaman ${e.hlm}, 'Alam al-Kutub (2008).</p>
        <div class="btn-row">
          <button type="button" class="btn primary" id="bSidePdf">${icon('i-book')} Lihat hlm. ${e.hlm}</button>
          <a class="btn" href="${pdfHref(e.hlm)}" target="_blank" rel="noopener">Tab baharu ${icon('i-ext')}</a>
        </div>
      </section>
      <section class="card">
        <h2 class="card-h">Sitasi</h2>
        <p class="cite" lang="ar">أحمد مختار عمر، <b>معجم اللغة العربية المعاصرة</b> (القاهرة: عالم الكتب، ١٤٢٩هـ/٢٠٠٨م)، مادة «${esc(stripH(e.aj || e.kb))}»، ج ${arNum(e.jilid)}، ص ${arNum(e.hlm)}.</p>
      </section>
    </aside>
  </div>
  <nav class="nb" aria-label="Entri bersebelahan">
    ${next ? `<a href="#/entri/${next.id}" data-dir="next" class="nb-next" title="Kekunci ←"><small>${icon('i-left')} Seterusnya</small><b lang="ar">${esc(H(next.kb) || '…')}</b></a>` : '<span></span>'}
    ${prev ? `<a href="#/entri/${prev.id}" data-dir="prev" class="nb-prev" title="Kekunci →"><small>Sebelumnya ${icon('i-right')}</small><b lang="ar">${esc(H(prev.kb) || '…')}</b></a>` : '<span></span>'}
  </nav>
  <div class="minihead" id="minihead" aria-hidden="true"><div class="mh-in"><span class="mh-hw" lang="ar">${esc(H(p.head))}</span>${e.aj ? `<span class="mh-root" lang="ar">${esc(e.aj)}</span>` : ''}<span class="mh-id">jld. ${e.jilid}, hlm. ${e.hlm}</span></div></div>`;

  // Audio pronunciation
  $('#bSpeak').onclick = ev => speakArabic(p.head, ev.currentTarget);

  // Personal Note auto-save
  let noteT;
  $('#entryNote').addEventListener('input', ev => {
    clearTimeout(noteT);
    const st = $('#noteStatus');
    if (st) st.textContent = 'Menyimpan';
    noteT = setTimeout(() => {
      setNote(e.id, ev.target.value);
      if (st) st.textContent = ev.target.value.trim() ? 'Disimpan dalam pelayar ini' : 'Kosong';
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
    btn.setAttribute('aria-pressed', splitOpen);
    const existing = $('#splitPdfPane');
    if (splitOpen) {
      side.hidden = true;
      const pane = document.createElement('div');
      pane.id = 'splitPdfPane';
      pane.className = 'split-pdf-pane';
      const drawPane = () => {
        pane.innerHTML = `<div class="split-pdf-head">
          <span>Imbasan · hlm. ${splitPage}</span>
          <div class="sp-btns">
            <button type="button" class="icon-btn" id="spPrev" aria-label="Halaman sebelumnya" title="Halaman sebelumnya">${icon('i-left')}</button>
            <button type="button" class="icon-btn" id="spNext" aria-label="Halaman seterusnya" title="Halaman seterusnya">${icon('i-right')}</button>
            <a class="icon-btn" href="${pdfHref(splitPage)}" target="_blank" rel="noopener" aria-label="Buka dalam tab baharu" title="Buka dalam tab baharu">${icon('i-ext')}</a>
            <button type="button" class="icon-btn" id="spClose" aria-label="Tutup imbasan" title="Tutup">${icon('i-x')}</button>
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
    ev.currentTarget.setAttribute('aria-pressed', on);
    ev.currentTarget.innerHTML = `${icon(on ? 'i-star-f' : 'i-star')}<span>${on ? 'Disimpan' : 'Simpan'}</span>`;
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
peek.setAttribute('aria-label', 'Makna ringkas');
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
    peek.innerHTML = `<div class="pk-head"><span lang="ar">${esc(word)}</span><button type="button" class="pk-x icon-btn" aria-label="Tutup">${icon('i-x')}</button></div>` +
      (hits.length ? hits.map(e => {
        const m = firstMeaning(e);
        return `<a class="pk-item" href="#/entri/${e.id}">
          <span class="pk-top"><span class="pk-hw" lang="ar">${headwordHTML(e.kb, e.a)}</span>${e.aj ? `<span class="pk-root" lang="ar">${esc(e.aj)}</span>` : ''}</span>
          <span class="pk-def" lang="ar">${m ? esc(H(m)).slice(0, 160) : '…'}</span>
        </a>`;
      }).join('') : `<p class="pk-none">Tiada kata masukan yang sepadan terus.</p>`) +
      `<a class="pk-more" href="#/?q=${enc(word)}&m=teks">Cari dalam teks takrif ${icon('i-right')}</a>`;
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

  const rootLink = ([r, n]) => `<a href="#/akar/${enc(r)}" style="--fs:${fs(n)}"><span lang="ar">${esc(rootsSpaced.get(r) || r)}</span><sup>${n}</sup></a>`;
  setView(`${pageHead(`${fmt(roots.size)} akar`, 'Akar kata', 'Setiap akar menghimpunkan kata kerja, masdar, sifat dan istilah yang terbit daripadanya. Pilih satu akar untuk melihat petanya.')}
  <div class="search narrow">
    <div class="search-box">${icon('i-search')}<input id="rq" type="search" aria-label="Cari akar kata" dir="rtl" lang="ar" placeholder="كتب، علم، حسب…" autocomplete="off" spellcheck="false"><button type="button" class="icon-btn" data-kbd title="Papan kekunci Arab" aria-label="Papan kekunci Arab">${icon('i-kbd')}</button></div>
  </div>
  <section class="section tight">
    <header class="section-head"><h2>Akar paling banyak kata terbitan</h2></header>
    <div class="roots-cloud champions">${champion.map(([r, l]) => rootLink([r, l.length])).join('')}</div>
  </section>
  <section class="section tight">
    <header class="section-head"><h2>Mengikut huruf pertama</h2><span class="muted" id="rootCount">${fmt(list.length)} akar</span></header>
    <div class="subfilter" lang="ar">${filterLetters.map(c => `<a class="chip ${c === sel ? 'on' : ''}" href="#/akar?h=${enc(c)}">${c} <span class="n">${groups.get(c).length}</span></a>`).join('')}</div>
    <div class="roots-cloud" id="cloud">${list.map(rootLink).join('')}</div>
  </section>`, 'akar');

  const rq = $('#rq');
  rq.addEventListener('input', () => {
    const n = norm(rq.value).replace(/\s+/g, '');
    const all = n ? [...roots.entries()].filter(([r]) => norm(r).startsWith(n) || norm(r).includes(n)).slice(0, 300) : null;
    const shown = all || list.map(([r]) => [r, roots.get(r)]);
    $('#cloud').innerHTML = shown.map(([r, l]) => rootLink([r, l.length])).join('') || '<div class="empty"><p>Tiada akar sepadan.</p></div>';
    const rc = $('#rootCount');
    if (rc) rc.textContent = n ? `${fmt(shown.length)} padanan` : `${fmt(list.length)} akar`;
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

  setView(`<nav class="crumbs" aria-label="Jejak"><a href="#/akar">Akar</a><span aria-hidden="true">/</span><a href="#/huruf/${firstEnt.b}" lang="ar">حرف ${esc(META.bab[firstEnt.b - 1].nama)}</a><span aria-hidden="true">/</span><span lang="ar">${esc(rSpaced)}</span></nav>
  <div class="const-wrap">
    <div class="const-legend">
      <p class="kicker">Peta akar</p>
      <h1 class="const-root" lang="ar">${esc(rSpaced)}</h1>
      <p class="const-n">${list.length} kata masukan · jld. ${firstEnt.jilid}, hlm. ${minHlm}${maxHlm !== minHlm ? '–' + maxHlm : ''}</p>
      <ul class="const-legend-keys">
        <li><i class="k-v"></i> Kata kerja</li>
        <li><i class="k-n"></i> Kata nama</li>
        <li><i class="k-f"></i> Kata tugas</li>
      </ul>
      <p class="const-hint">Seret untuk memutar. Tuding pada kata untuk melihat maknanya.${list.length > MAXN ? ` Peta memaparkan ${MAXN} kata pertama.` : ''}</p>
      <div class="btn-row">
        <button type="button" class="btn" id="bRootPdf">${icon('i-book')} Imbasan hlm. ${minHlm}</button>
        <button type="button" class="btn" id="bAutoOrbit" aria-pressed="false">${icon('i-play')} Putar</button>
      </div>
    </div>
    <div class="const-def" id="cdef" aria-live="polite"></div>
    <svg class="const-svg" viewBox="0 0 1000 1000" role="img" aria-label="Peta akar ${esc(rSpaced)}">
      ${orbits}${lines}
      <g class="core"><circle class="halo" cx="500" cy="500" r="96"/><circle cx="500" cy="500" r="84"/><text x="500" y="516" text-anchor="middle">${esc(rSpaced)}</text></g>
      ${html}
    </svg>
  </div>
  <section class="section">
    <header class="section-head">
      <h2>Semua kata daripada akar <span lang="ar">${esc(rSpaced)}</span> <span class="n">${list.length}</span></h2>
      <a class="link" href="${pdfHref(minHlm)}" target="_blank" rel="noopener">PDF hlm. ${minHlm} ${icon('i-ext')}</a>
    </header>
    <div class="results" id="rlist">${list.map(e => resCard(e)).join('')}</div>
  </section>`, 'akar', firstEnt.b);

  $('#bRootPdf')?.addEventListener('click', () => openPdfModal(minHlm, rSpaced));

  const svg = $('.const-wrap .const-svg');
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
  const stopAuto = () => { autoOrbit = false; const b = $('#bAutoOrbit'); if (b) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); b.innerHTML = `${icon('i-play')} Putar`; } };
  $('#bAutoOrbit')?.addEventListener('click', ev => {
    if (!motionAllowed()) { toast('Animasi dimatikan dalam Tetapan.'); return; }
    if (autoOrbit) { stopAuto(); cancelAnimationFrame(raf); }
    else {
      autoOrbit = true;
      lineEls.forEach(l => { l.style.animation = 'none'; l.style.strokeDashoffset = 0; });
      nodeEls.forEach(n => { n.style.animation = 'none'; n.style.opacity = 1; });
      ev.currentTarget.classList.add('on');
      ev.currentTarget.setAttribute('aria-pressed', 'true');
      ev.currentTarget.innerHTML = `${icon('i-pause')} Henti`;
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
    cdef.innerHTML = `<span class="cd-hw" lang="ar">${headwordHTML(e.kb, e.a)}</span><span class="cd-pos">${esc(POS_INFO[e.jenis]?.ms || e.jenis)} · hlm. ${e.hlm}</span><span class="cd-def" lang="ar">${m ? esc(H(m)).slice(0, 180) : ''}</span>`;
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
  setView(`${pageHead('34 bidang', 'Bidang ilmu', `Istilah khusus dalam kamus ditanda dengan kod bidang, seperti <span lang="ar">(طب)</span> untuk perubatan. ${fmt(totalTagged)} kata masukan bertanda merentas 34 bidang.`)}
  <div class="dom-list full">
    ${sorted.map(d => domRow(d, maxN)).join('')}
  </div>`, 'bidang');
}

async function renderDomain(kod) {
  const dom = DOMAIN_MAP.get(kod);
  if (!dom) return notFound();
  const list = byDomain.get(kod) || [];
  setView(`<nav class="crumbs" aria-label="Jejak"><a href="#/bidang">Bidang ilmu</a><span aria-hidden="true">/</span><span>${esc(dom.ms)}</span></nav>
  <header class="letter-head">
    <div class="giant giant-kod" lang="ar" aria-hidden="true">${esc(dom.kod)}</div>
    <div>
      <p class="kicker">Bidang ilmu · ${fmt(list.length)} kata masukan</p>
      <h1 class="h-disp"><span lang="ar">${esc(dom.ar)}</span> <span class="h-sep">·</span> ${esc(dom.ms)}</h1>
      <p class="sub">Kata masukan yang ditanda <span lang="ar">(${esc(dom.kod)})</span> dalam kamus.</p>
    </div>
  </header>
  <div class="search narrow">
    <div class="search-box">${icon('i-search')}<input id="dq" type="search" aria-label="Tapis kata dalam bidang ini" dir="rtl" lang="ar" placeholder="تصفية…" autocomplete="off" spellcheck="false"></div>
  </div>
  <p class="res-meta" id="domMeta"><span><b>${fmt(list.length)}</b> kata masukan</span></p>
  <div class="results" id="domResults"></div>
  <div id="domPager"></div>`, 'bidang');

  // Load first batch chapters so definitions show up
  const SHOW = 60;
  let filtered = list;
  const draw = async (k) => {
    const slice = filtered.slice(0, k);
    const need = [...new Set(slice.map(e => e.b))].filter(b => !MJ.bab[b]);
    if (need.length) await Promise.all(need.map(b => load('bab', b).catch(() => null)));
    const box = $('#domResults'), pg = $('#domPager');
    if (!box) return;
    box.innerHTML = slice.map(e => resCard(e)).join('') || `<div class="empty"><p>Tiada istilah sepadan.</p></div>`;
    const meta = $('#domMeta');
    if (meta) meta.innerHTML = `<span><b>${fmt(filtered.length)}</b> kata masukan</span>`;
    if (pg) {
      pg.innerHTML = pagerHTML(filtered.length - k).replace('id="more"', 'id="domMore"');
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
    ${pageHead('Uji diri', 'Kuiz kosa kata', '10 soalan pilihan jawapan daripada kamus. Jawapan betul berturut-turut memberi mata tambahan.')}
    <div class="modes-list">
      <button type="button" class="mode-card" data-start="def"><span class="mc-n">1</span><span class="mc-txt"><b>Takrif ke kata</b><small>Baca takrif Arab, kemudian pilih kata masukan yang tepat.</small></span>${icon('i-right')}</button>
      <button type="button" class="mode-card" data-start="word"><span class="mc-n">2</span><span class="mc-txt"><b>Kata ke takrif</b><small>Lihat kata masukan berbaris, kemudian pilih takrifnya.</small></span>${icon('i-right')}</button>
      <button type="button" class="mode-card" data-start="domain"><span class="mc-n">3</span><span class="mc-txt"><b>Bidang ilmu</b><small>Kenal pasti bidang bagi istilah seperti perubatan, fiqh, kimia atau komputer.</small></span>${icon('i-right')}</button>
    </div>
    ${best ? `<p class="hint">Rekod terbaik anda: <b>${best.score}</b> mata, ${best.ok}/10 betul.</p>` : ''}
    <p class="hint">Papan kekunci: <kbd>1</kbd>–<kbd>4</kbd> untuk menjawab, <kbd>Enter</kbd> untuk soalan seterusnya.</p>
  </div>`, 'uji');
  $$('[data-start]').forEach(b => b.onclick = () => startQuiz(b.dataset.start));
}

async function startQuiz(mode) {
  view.innerHTML = `<div class="quiz"><p class="kicker">Menyediakan soalan</p><div class="skeleton"></div><div class="skeleton"></div></div>`;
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
    prompt = `<p class="q-lbl">Istilah ini daripada bidang ilmu yang mana?</p>
      <div class="q q-word" lang="ar">${esc(H(q.a.e.kb))}</div>
      <div class="q q-def" lang="ar">${esc(H(q.a.m).slice(0, 190))}</div>`;
    opt = (o, j) => `<button type="button" class="opt" data-j="${j}"><kbd>${j + 1}</kbd><span class="opt-txt"><span lang="ar">${esc(o.ar)}</span><small>${esc(o.ms)}</small></span></button>`;
  } else if (QZ.mode === 'def') {
    prompt = `<p class="q-lbl">Kata yang manakah bermaksud… <span lang="ar">(${esc(q.a.e.jenis)})</span></p><div class="q" lang="ar">${esc(H(q.a.m))}</div>`;
    opt = (o, j) => `<button type="button" class="opt" data-j="${j}"><kbd>${j + 1}</kbd><span class="opt-txt" lang="ar">${esc(H(o.e.kb))}</span></button>`;
  } else {
    prompt = `<p class="q-lbl">Apakah makna kata ini? <span lang="ar">${esc(q.a.e.aj)}</span></p><div class="q q-word" lang="ar">${esc(H(q.a.e.kb))}</div>`;
    opt = (o, j) => `<button type="button" class="opt opt-long" data-j="${j}"><kbd>${j + 1}</kbd><span class="opt-txt" lang="ar">${esc(H(o.m))}</span></button>`;
  }
  setView(`<div class="quiz">
    <div class="quiz-top"><span class="qt-n">Soalan ${QZ.i + 1} / ${QZ.qs.length}</span><div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${QZ.qs.length}" aria-valuenow="${QZ.i}" aria-label="Kemajuan kuiz"><i style="width:${pct}%"></i></div><div class="score"><span class="streak">Rentak ${QZ.streak}</span><span><b data-sc="${QZ.score}">${QZ.score}</b> mata</span></div></div>
    <div class="qcard">${prompt}<div class="opts">${q.opts.map(opt).join('')}</div>
    <div class="qfoot"><p class="q-msg" id="qmsg" role="status"></p><button type="button" class="btn primary" id="qnext" hidden>Seterusnya ${icon('i-right')}</button></div></div></div>`, 'uji');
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
  $('.score').innerHTML = `<span class="streak">Rentak ${QZ.streak}</span><span><b data-sc="${QZ.score}">${before}</b> mata</span>`;
  if (QZ.score !== before) {
    const el = $('.score [data-sc]'), t0 = performance.now(), dur = motionAllowed() ? 500 : 0;
    const tick = t => { const k = dur ? Math.min(1, (t - t0) / dur) : 1; el.textContent = Math.round(before + (QZ.score - before) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    el.parentElement.classList.add('bump');
  }
  const ansLabel = QZ.mode === 'domain' ? `<b><span lang="ar">${esc(q.a.dom.ar)}</span> · ${esc(q.a.dom.ms)}</b>` : `<a class="link" lang="ar" href="#/entri/${q.a.e.id}">${esc(H(q.a.e.kb))}</a> <small>hlm. ${q.a.e.hlm}</small>`;
  $('#qmsg').className = 'q-msg ' + (ok ? 'is-ok' : 'is-bad');
  $('#qmsg').innerHTML = ok ? (QZ.streak >= 3 ? `Betul, ${QZ.streak} berturut-turut.` : 'Betul.') : `Jawapan yang betul: ${ansLabel}`;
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
    <p class="kicker">Keputusan</p>
    <div class="big-score">${QZ.ok}<small>/ ${QZ.qs.length}</small></div>
    <h2>${pct >= 90 ? 'Mumtaz.' : pct >= 70 ? 'Jayyid jiddan.' : pct >= 50 ? 'Maqbul.' : 'Cuba sekali lagi.'}</h2>
    <p class="sub">${QZ.score} mata · rentak terbaik ${QZ.best}${rec ? ' · rekod baharu' : ''}</p>
    <div class="btn-row center"><button type="button" class="btn primary" data-again>Main lagi</button><a class="btn" href="#/uji">Tukar mod</a></div>
    <div class="review">${QZ.log.map(l => `<a href="#/entri/${l.e.id}" class="${l.ok ? 'is-ok' : 'is-bad'}"><span class="rv-mark">${icon(l.ok ? 'i-check' : 'i-x')}<span class="sr-only">${l.ok ? 'Betul' : 'Salah'}</span></span><span class="rv-hw" lang="ar">${esc(H(l.e.kb))}</span><span class="rv-meta"><span lang="ar">${esc(l.e.aj)}</span> · hlm. ${l.e.hlm}</span></a>`).join('')}</div>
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
  setView(`${pageHead('Koleksi peribadi', 'Simpanan', 'Kata kegemaran, nota dan sejarah bacaan disimpan dalam pelayar ini sahaja.')}
  <div class="tabs" role="tablist" aria-label="Jenis simpanan">
    <a role="tab" aria-selected="${tab === 'fav'}" class="${tab === 'fav' ? 'on' : ''}" href="#/simpanan">${icon('i-star')} Kegemaran <span class="n">${FAV.length}</span></a>
    <a role="tab" aria-selected="${tab === 'note'}" class="${tab === 'note' ? 'on' : ''}" href="#/simpanan?t=note">${icon('i-note')} Nota <span class="n">${noteIds.length}</span></a>
    <a role="tab" aria-selected="${tab === 'hist'}" class="${tab === 'hist' ? 'on' : ''}" href="#/simpanan?t=hist">${icon('i-clock')} Sejarah <span class="n">${HIST.length}</span></a>
    ${list.length && tab !== 'note' ? `<button type="button" class="link tabs-clear" id="clr">Kosongkan senarai</button>` : ''}
  </div>
  ${tab === 'note'
    ? (list.length ? `<div class="results">${list.map(e => `<a class="res" href="#/entri/${e.id}"><span class="w" lang="ar">${esc(H(e.kb))}</span><span class="meta"><span class="root" lang="ar">${esc(e.aj)}</span><span class="pg">hlm. ${e.hlm}</span></span><span class="snip note-snip">${esc(NOTES[e.id])}</span></a>`).join('')}</div>` : `<div class="empty"><p>Belum ada nota. Buka mana-mana entri dan tulis di ruang Nota peribadi.</p></div>`)
    : (list.length ? `<div class="tiles">${list.map(tile).join('')}</div>` : `<div class="empty"><p>${tab === 'fav' ? 'Belum ada kata kegemaran. Tekan Simpan pada mana-mana entri.' : 'Belum ada sejarah bacaan.'}</p></div>`)}`, 'simpanan');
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
    ['369', 'Kata Tugas (وظيفية)', '٣٦٩ مدخلاً'],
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

  setView(`<div class="about-intro">
    ${pageHead('Tentang kamus', `Mu'jam al-Lughah al-'Arabiyyah al-Mu'asirah`, `Kamus bahasa Arab kontemporari karya Prof. Dr. Ahmad Mukhtar 'Abd al-Hamid 'Umar (1933–2003M / 1424H) bersama pasukan penyelidik. Diterbitkan oleh 'Alam al-Kutub, Kaherah, cetakan pertama 1429H / 2008M.`, `<p class="about-ar" lang="ar">معجم اللغة العربية المعاصرة</p>`)}
  </div>

  <section class="section">
    <header class="section-head"><h2>Kandungan</h2><span class="muted">Statistik rasmi kamus</span></header>
    <dl class="stats-grid">${stats.map(([n, ms, ar]) => `<div class="stat-box"><dd>${n}</dd><dt>${ms}</dt><small lang="ar">${ar}</small></div>`).join('')}</dl>
  </section>

  <section class="section">
    <header class="section-head"><h2>Simbol dan singkatan</h2></header>
    <div class="legend">${symbols.map(([a, b]) => `<div><span lang="ar">${esc(a)}</span><span>${esc(b)}</span></div>`).join('')}</div>
  </section>

  <section class="section">
    <header class="section-head"><h2>Kod bidang ilmu</h2><a class="link" href="#/bidang">Halaman bidang ilmu ${icon('i-right')}</a></header>
    <div class="legend">${(META.bidang || []).map(d => `<div><a lang="ar" href="#/bidang/${enc(d.kod)}">(${esc(d.kod)}) ${esc(d.ar)}</a><span>${esc(d.ms)} <small>${fmt(d.n)}</small></span></div>`).join('')}</div>
  </section>

  <section class="section">
    <header class="section-head"><h2>Papan kekunci</h2></header>
    <div class="legend keys">
      <div><span><kbd>/</kbd></span><span>Pergi ke kotak carian</span></div>
      <div><span><kbd>⌘</kbd> <kbd>K</kbd> · <kbd>Ctrl</kbd> <kbd>K</kbd></span><span>Carian pantas</span></div>
      <div><span><kbd>←</kbd> <kbd>→</kbd></span><span>Entri seterusnya / sebelumnya</span></div>
      <div><span><kbd>R</kbd></span><span>Kata rawak</span></div>
      <div><span><kbd>1</kbd>–<kbd>4</kbd> · <kbd>Enter</kbd></span><span>Menjawab kuiz</span></div>
      <div><span><kbd>Esc</kbd></span><span>Tutup tetingkap kecil</span></div>
    </div>
  </section>

  <section class="section">
    <header class="section-head"><h2>Muqaddimah pengarang</h2><a class="link" href="${pdfHref(7)}" target="_blank" rel="noopener">PDF Muqaddimah ${icon('i-ext')}</a></header>
    <div class="intro-ar" lang="ar" tabindex="0" aria-label="Teks Muqaddimah">
      ${(META.pengenalan || []).map(sec => `<div class="intro-sec"><p class="intro-pg" lang="ms">Halaman cetak ${sec.hlm}</p>${esc(sec.teks).replace(/\n/g, '<br>')}</div>`).join('')}
    </div>
  </section>`, 'tentang');
}

function notFound() {
  setView(`<div class="empty lost"><p class="lost-ar" lang="ar">لم يُعثر على الصفحة</p><p>Halaman ini tidak ditemui.</p><a class="btn primary" href="#/">Ke laman utama</a></div>`, '');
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
  palList.innerHTML = (q ? '' : `<p class="pal-lbl">${palItems.length ? 'Baru dilihat' : 'Taip kata Arab atau akar'}</p>`) +
    palItems.map((e, k) => `<a class="pal-item ${k ? '' : 'sel'}" href="#/entri/${e.id}" data-k="${k}" role="option" aria-selected="${!k}" id="pal-${k}"><span class="pal-hw" lang="ar">${headwordHTML(e.kb, e.a)}</span><small><span lang="ar">${esc(e.jenis)}${e.aj ? ' · ' + esc(e.aj) : ''}</span> · hlm. ${e.hlm}</small></a>`).join('') ||
    `<p class="pal-empty">Tiada padanan.</p>`;
  palIn.setAttribute('aria-activedescendant', palItems.length ? 'pal-0' : '');
}
palIn.addEventListener('input', drawPal);
palIn.addEventListener('keydown', ev => {
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
    ev.preventDefault();
    palSel = Math.max(0, Math.min(palItems.length - 1, palSel + (ev.key === 'ArrowDown' ? 1 : -1)));
    $$('.pal-item').forEach((a, k) => { a.classList.toggle('sel', k === palSel); a.setAttribute('aria-selected', k === palSel); });
    palIn.setAttribute('aria-activedescendant', 'pal-' + palSel);
    $$('.pal-item')[palSel]?.scrollIntoView({ block: 'nearest' });
  } else if (ev.key === 'Enter' && palItems[palSel]) {
    location.hash = '#/entri/' + palItems[palSel].id;
    closePalette();
  }
});
pal.addEventListener('click', ev => { if (ev.target === pal || ev.target.closest('.pal-item')) closePalette(); });

// ---------- Settings Drawer ----------
const drawer = $('#drawer');
const PALETTES = { nila: 'Nila Malam', delima: 'Merah Delima', arang: 'Arang' };
function syncSettingsUI() {
  $('#setSize').value = S.size;
  const so = $('#sizeOut');
  if (so) so.textContent = S.size;
  $('#setHarakat').checked = S.harakat;
  if ($('#setRootMark')) $('#setRootMark').checked = S.rootMark;
  $('#setMotion').checked = S.motion;
  $$('#setTheme button').forEach(b => { b.classList.toggle('on', b.dataset.v === S.theme); b.setAttribute('aria-pressed', b.dataset.v === S.theme); });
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
$('#setSize').oninput = ev => { S.size = +ev.target.value; applySettings(); const so = $('#sizeOut'); if (so) so.textContent = S.size; };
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
