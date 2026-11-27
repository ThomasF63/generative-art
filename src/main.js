import { SKETCHES, byId } from './sketches/index.js';
import { PALETTES } from './core/palettes.js';
import { render, FORMATS, defaults, defaultState, upgrade } from './core/render.js';
import { PAPERS, paperReady } from './core/papers.js';

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'text') n.textContent = v;
    else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null) n.append(kid);
  return n;
};
const KEY = 'atelier-generatif-v1';
const isLocal = ['localhost', '127.0.0.1', ''].includes(location.hostname);

function load() {
  const s = defaultState();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && byId[saved.sketch]) { const up = upgrade({ ...saved, v: saved.v || 1 }); return { ...s, ...up, tex: { ...s.tex, ...(up.tex || {}) } }; }
  } catch (e) { /* stockage indisponible : état par défaut */ }
  return s;
}
let state = load();
let tab = 'piece';
let vary = 'seed', count = 9, job = 0, raf = 0;

const sk = () => byId[state.sketch];
const P = () => ({ ...defaults(sk()), ...(state.params[state.sketch] || {}) });
const fmt = (v, step) => (step >= 1 ? String(v) : Number(v).toFixed(step < 0.01 ? 4 : step < 0.1 ? 2 : 1));

// ---------- structure ----------
const piece = el('canvas', { id: 'piece', 'aria-label': 'Pièce générée' });
const grid = el('div', { class: 'grid', id: 'variations' });
const eq = el('pre', { class: 'eq' });
const panel = el('aside', { class: 'panel' });
const json = el('textarea', { id: 'reglages-json', readonly: true, rows: 5, 'aria-label': 'Réglages au format JSON' });
const toast = el('span', { class: 'toast', role: 'status' });
const libList = el('div', { class: 'lib', id: 'bibliotheque' });
let dl = null, store = null, pieces = [], libState = 'loading', exportPx = 2400, pendingDelete = null;
const varyBar = el('div', { class: 'varybar' });
const tabs = ['piece', 'variations'].map((t) => el('button', {
  class: 'tab', id: 'tab-' + t, type: 'button', text: t === 'piece' ? 'Pièce' : 'Variations',
  onclick: () => { tab = t; sync(); },
}));
const viewPiece = el('div', { class: 'view' }, piece);
const viewVar = el('div', { class: 'view' }, varyBar, grid);

document.getElementById('app').append(
  el('header', { class: 'top' },
    el('div', {}, el('h1', { text: 'Atelier génératif' }), el('p', { class: 'sub', text: 'Des équations, une graine, une palette. Chaque curseur change la pièce.' })),
    el('nav', { class: 'tabs', 'aria-label': 'Vue' }, tabs)),
  el('main', { class: 'stage' }, viewPiece, viewVar, eq),
  panel,
);

// ---------- contrôles ----------
function slider(id, label, d, value, oninput) {
  const out = el('output', { for: id, text: fmt(value, d.step) });
  const input = el('input', { type: 'range', id, min: d.min, max: d.max, step: d.step, value });
  input.addEventListener('input', () => { const v = Number(input.value); out.textContent = fmt(v, d.step); oninput(v); });
  return el('div', { class: 'field' }, el('div', { class: 'row' }, el('label', { for: id, text: label }), out), input);
}
// Curseur double (échelle logarithmique) pour deux réglages liés : min ≤ max.
function dual(a, b, p, onchange, prefix = 'p-') {
  const N = 1000, span = Math.log(a.max / a.min);
  const toT = (v) => Math.round((N * Math.log(Math.min(Math.max(v, a.min), a.max) / a.min)) / span);
  const toV = (t) => Number((a.min * Math.exp((span * t) / N)).toFixed(1));
  const show = (v) => (v >= 20 ? String(Math.round(v)) : v.toFixed(1));
  const out = el('output', {}), fill = el('span', { class: 'fill' });
  const mk = (d) => el('input', { type: 'range', id: prefix + d.k, min: 0, max: N, step: 1, value: toT(p[d.k]), 'aria-label': d.l });
  const lo = mk(a), hi = mk(b);
  const paint = (vLo, vHi) => {
    out.textContent = `${show(vLo)} – ${show(vHi)}`;
    fill.style.left = (lo.value / N) * 100 + '%'; fill.style.right = (1 - hi.value / N) * 100 + '%';
  };
  const on = (moved) => () => {
    if (Number(lo.value) > Number(hi.value)) { if (moved === lo) lo.value = hi.value; else hi.value = lo.value; }
    const vLo = toV(Number(lo.value)), vHi = Math.max(vLo, toV(Number(hi.value)));
    paint(vLo, vHi); onchange(vLo, vHi);
  };
  lo.addEventListener('input', on(lo)); hi.addEventListener('input', on(hi));
  paint(Math.min(p[a.k], p[b.k]), p[b.k]);
  return el('div', { class: 'field' }, el('div', { class: 'row' }, el('span', { class: 'lbl', text: a.pair }), out), el('div', { class: 'dual' }, fill, lo, hi));
}
const section = (title, ...kids) => el('section', {}, el('h2', { text: title }), kids);

function buildPanel() {
  const p = P();
  const sketchSel = el('select', { id: 'esquisse', onchange: (e) => { state.sketch = e.target.value; vary = 'seed'; buildPanel(); sync(); } },
    SKETCHES.map((s) => el('option', { value: s.id, selected: s.id === state.sketch, text: s.name })));
  const seed = el('input', { type: 'number', id: 'graine', value: state.seed, min: 0, step: 1, onchange: (e) => { state.seed = Math.max(0, Math.floor(Number(e.target.value) || 0)); sync(); } });
  const formatSel = el('select', { id: 'format', onchange: (e) => { state.format = e.target.value; sync(); } },
    Object.keys(FORMATS).map((f) => el('option', { value: f, selected: f === state.format, text: f })));
  const pals = el('div', { class: 'pals' }, Object.entries(PALETTES).map(([id, pal]) => el('button', {
    type: 'button', class: 'pal', id: 'pal-' + id, 'aria-pressed': String(id === state.palette), title: pal.name,
    onclick: () => { state.palette = id; buildPanel(); sync(); },
  }, el('span', { class: 'chips' }, [pal.bg, ...pal.colors].map((c) => el('i', { style: 'background:' + c }))), el('span', { text: pal.name }))));

  panel.replaceChildren(
    section('Esquisse',
      el('div', { class: 'field' }, el('label', { for: 'esquisse', text: 'Modèle' }), sketchSel),
      el('div', { class: 'two' },
        el('div', { class: 'field' }, el('label', { for: 'graine', text: 'Graine' }), seed),
        el('div', { class: 'field' }, el('label', { for: 'format', text: 'Format' }), formatSel)),
      el('div', { class: 'actions' },
        el('button', { type: 'button', id: 'btn-graine', class: 'primary', text: 'Nouvelle graine', onclick: () => { state.seed = Math.floor(Math.random() * 100000); buildPanel(); sync(); } }),
        el('button', { type: 'button', id: 'btn-hasard', text: 'Paramètres au hasard', onclick: randomize }),
        el('button', { type: 'button', id: 'btn-reset', text: 'Réinitialiser', onclick: () => { delete state.params[state.sketch]; buildPanel(); sync(); } }))),
    section('Paramètres', controls(sk().params, p, 'p-', (patch) => { Object.assign((state.params[state.sketch] ||= {}), patch); sync(); },
      Array.isArray(p.detail) ? sk().frozenKeys || [] : [])),
    horizonSection(p),
    section('Palette', pals,
      slider('decalage', 'Décalage des couleurs', { min: 0, max: 4, step: 1 }, state.decalage, (v) => { state.decalage = v; sync(); })),
    section('Papier',
      el('div', { class: 'pals' },
        [{ id: 'aucun', name: 'Aucun' }, ...PAPERS].map((pp) => el('button', {
          type: 'button', class: 'pal', id: 'papier-' + pp.id, 'aria-pressed': String(pp.id === state.tex.papier),
          onclick: () => { state.tex.papier = pp.id; buildPanel(); sync(); },
        }, pp.id === 'aucun' ? el('span', { class: 'chips' }) : el('img', { class: 'chips', src: `papiers/${pp.id}-vignette.jpg`, alt: '' }), el('span', { text: pp.name })))),
      slider('t-relief', 'Relief du papier', { min: 0, max: 1.25, step: 0.05 }, state.tex.relief, (v) => { state.tex.relief = v; sync(); }),
      el('details', {}, el('summary', { text: 'Textures synthétiques (ancienne version)' }),
        slider('t-pigment', 'Pigment (mouchetis, pinceau sec)', { min: 0, max: 1, step: 0.05 }, state.tex.pigment, (v) => { state.tex.pigment = v; sync(); }),
        slider('t-grain', 'Grain', { min: 0, max: 1, step: 0.05 }, state.tex.grain, (v) => { state.tex.grain = v; sync(); }),
        slider('t-fibres', 'Fibres', { min: 0, max: 1, step: 0.05 }, state.tex.fibres, (v) => { state.tex.fibres = v; sync(); }))),
    section('Exporter',
      dl || isLocal ? [
        el('div', { class: 'field' }, el('label', { for: 'taille', text: 'Largeur de l\'image' }),
          el('select', { id: 'taille', onchange: (e) => { exportPx = Number(e.target.value); } },
            [[1200, '1200 px (écran)'], [2400, '2400 px (20 cm à 300 dpi)'], [3600, '3600 px (30 cm à 300 dpi)'], [4800, '4800 px (40 cm à 300 dpi)']]
              .map(([v, t]) => el('option', { value: v, selected: v === exportPx, text: t })))),
        el('div', { class: 'actions' },
          el('button', { type: 'button', id: 'btn-png', class: 'primary', text: 'Télécharger l\'image (PNG)', onclick: downloadPng }),
          el('button', { type: 'button', id: 'btn-json', text: 'Télécharger les réglages (.json)', onclick: () => saveFile(`${state.sketch}-${state.seed}.json`, JSON.stringify(snapshot(), null, 2)) })),
      ] : el('p', { class: 'hint', text: 'Le téléchargement n\'est pas disponible dans cette vue. Ouvrez la page dans claude.ai ou en local.' }),
      el('div', { class: 'field' }, el('label', { for: 'import-json', text: 'Recharger un fichier de réglages (.json)' }),
        el('input', { type: 'file', id: 'import-json', accept: '.json,application/json', onchange: importFile })),
      el('div', { class: 'actions' }, el('button', { type: 'button', id: 'btn-copier', text: 'Copier les réglages', onclick: copy }), toast),
      el('details', {}, el('summary', { text: 'Voir les réglages (JSON)' }), json)),
    section('Bibliothèque',
      el('p', { class: 'hint', text: 'Les pièces enregistrées ici restent attachées à cette page et se rechargent d\'un clic.' }),
      el('div', { class: 'field' }, el('label', { for: 'nom-piece', text: 'Nom de la pièce' }),
        el('input', { type: 'text', id: 'nom-piece', maxlength: 60, placeholder: `${sk().name} ${state.seed}` })),
      el('div', { class: 'actions' }, el('button', { type: 'button', id: 'btn-enregistrer', class: 'primary', text: 'Enregistrer la pièce', onclick: savePiece })),
      libList),
  );
  renderLib();
}

// Construit les curseurs d'une liste de réglages ; `off` liste ceux à désactiver.
function controls(defs, values, prefix, apply, off = []) {
  return defs.map((d, i, all) => {
    let node;
    if (d.pair && all[i + 1] && all[i + 1].pair === d.pair) node = dual(d, all[i + 1], values, (vLo, vHi) => apply({ [d.k]: vLo, [all[i + 1].k]: vHi }), prefix);
    else if (d.pair) return null;
    else node = slider(prefix + d.k, d.l, d, values[d.k], (v) => apply({ [d.k]: v }));
    if (off.includes(d.k)) { node.classList.add('off'); node.querySelectorAll('input').forEach((x) => { x.disabled = true; }); }
    return node;
  });
}

// Réglage horizon par horizon (esquisses qui exposent inspect / detailParams).
let selH = new Set([0]);
function horizonSection(p) {
  const s = sk();
  if (!s.inspect) return null;
  const all = s.inspect(p, state.seed);
  if (!Array.isArray(p.detail)) {
    return section('Réglage par horizon',
      el('p', { class: 'hint', text: 'Fige les réglages actuels de chaque horizon, sans rien changer à l\'image, pour les ajuster ensuite un par un ou à plusieurs.' }),
      el('div', { class: 'actions' }, el('button', { type: 'button', id: 'btn-figer', text: 'Figer et régler par horizon', onclick: () => { (state.params[state.sketch] ||= {}).detail = all; buildPanel(); sync(); } })));
  }
  selH = new Set([...selH].filter((i) => i < all.length));
  if (!selH.size) selH.add(0);
  const first = Math.min(...selH);
  const apply = (patch) => {
    // Tous les horizons restent figés à leur valeur du moment ; seuls les horizons choisis reçoivent le changement.
    const now = sk().inspect(P(), state.seed);
    state.params[state.sketch].detail = now.map((x, i) => (selH.has(i) ? { ...x, ...patch } : x));
    sync();
  };
  return section('Réglage par horizon',
    el('p', { class: 'hint', text: 'Choisissez un ou plusieurs horizons (1 = en haut). Les curseurs montrent le premier choisi et s\'appliquent à tous les horizons choisis. Les réglages d\'agrégats grisés plus haut n\'agissent plus.' }),
    el('div', { class: 'chipsrow', role: 'group', 'aria-label': 'Horizons à régler' },
      all.map((_, i) => el('button', { type: 'button', class: 'chip', id: 'h-sel-' + i, 'aria-pressed': String(selH.has(i)), text: String(i + 1),
        onclick: () => { if (selH.has(i) && selH.size > 1) selH.delete(i); else selH.add(i); buildPanel(); } })),
      el('button', { type: 'button', class: 'chip', id: 'h-sel-tous', text: 'Tous', onclick: () => { selH = new Set(all.map((_, i) => i)); buildPanel(); } }),
      el('button', { type: 'button', class: 'chip', id: 'h-sel-un', text: 'Un seul', onclick: () => { selH = new Set([first]); buildPanel(); } })),
    controls(s.detailParams, all[first], 'h-', apply),
    el('div', { class: 'actions' }, el('button', { type: 'button', id: 'btn-liberer', text: 'Revenir aux réglages globaux', onclick: () => { delete state.params[state.sketch].detail; buildPanel(); sync(); } })));
}

function randomize() {
  const o = {};
  for (const d of sk().params) {
    if (d.k === 'marge') continue;
    const steps = Math.round((d.max - d.min) / d.step);
    o[d.k] = Number((d.min + Math.round(Math.random() * steps) * d.step).toFixed(4));
  }
  state.params[state.sketch] = o;
  buildPanel(); sync();
}

function say(msg) { toast.textContent = msg; setTimeout(() => { if (toast.textContent === msg) toast.textContent = ''; }, 2500); }
function copy() {
  const done = () => say('Réglages copiés');
  const fallback = () => { json.focus(); json.select(); say('Sélectionné : copiez avec Ctrl/Cmd + C'); };
  try { navigator.clipboard.writeText(json.value).then(done, fallback); } catch (e) { fallback(); }
}
const snapshot = () => ({ ...state, params: { [state.sketch]: P() } });

async function saveFile(filename, data) {
  if (dl) {
    try { await dl.save({ filename, data }); say('Fichier enregistré'); }
    catch (e) { say(e && e.code === 'declined' ? 'Enregistrement annulé' : e && e.code === 'rate_limited' ? 'Une demande est déjà ouverte, réessayez dans un instant' : 'Enregistrement impossible dans cette vue'); }
  } else {
    const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
    el('a', { href: url, download: filename }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
}
function downloadPng() {
  say('Rendu en cours…');
  paperReady(state.tex.papier).then(() => {
    const c = document.createElement('canvas');
    render(c, state, exportPx);
    c.toBlob((blob) => (blob ? saveFile(`${state.sketch}-${state.seed}-${exportPx}px.png`, blob) : say('Image trop grande pour ce navigateur, choisissez une largeur plus petite')), 'image/png');
  });
}

// Applique des réglages venus d'un fichier ou de la bibliothèque (données non fiables : on vérifie l'esquisse).
function applySettings(raw) {
  let o;
  try { o = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { o = null; }
  if (!o || !byId[o.sketch]) { say('Ce fichier ne contient pas de réglages reconnus'); return; }
  const d = defaultState();
  const up = upgrade({ ...o, v: o.v || 1 });
  state = { ...d, ...up, tex: { ...d.tex, ...(up.tex || {}) }, params: { ...state.params, ...(up.params || {}) } };
  tab = 'piece'; vary = 'seed';
  buildPanel(); sync();
  say('Réglages chargés');
}
function importFile(e) {
  const f = e.target.files && e.target.files[0];
  if (f) f.text().then(applySettings, () => say('Lecture du fichier impossible'));
}

// ---------- bibliothèque ----------
const LIB = KEY + '-bibliotheque';
function renderLib() {
  if (libState === 'loading') { libList.replaceChildren(el('p', { class: 'hint', text: 'Chargement de la bibliothèque…' })); return; }
  if (!pieces.length) { libList.replaceChildren(el('p', { class: 'hint', text: 'Aucune pièce enregistrée. Réglez une pièce, donnez-lui un nom, puis « Enregistrer la pièce ».' })); return; }
  libList.replaceChildren(...pieces.map((pc) => el('div', { class: 'piece' },
    el('div', { class: 'piece-name' }, el('strong', { text: pc.nom || 'Sans nom' }), el('span', { text: (byId[pc.sketch] || {}).name || '' })),
    el('button', { type: 'button', text: 'Charger', onclick: () => applySettings(pc.etat) }),
    el('button', { type: 'button', text: pendingDelete === pc.id ? 'Confirmer' : 'Supprimer', onclick: () => removePiece(pc.id) }))));
}
async function savePiece() {
  const input = document.getElementById('nom-piece');
  const doc = { nom: (input.value.trim() || input.placeholder).slice(0, 60), sketch: state.sketch, etat: JSON.stringify(snapshot()), cree: new Date().toISOString() };
  try {
    if (store) await store.add(doc);
    else { pieces = [{ id: 'l' + Date.now(), ...doc }, ...pieces]; renderLib(); persistLocal(); }
    input.value = '';
    say('Pièce enregistrée');
  } catch (e) { say('Enregistrement refusé : vous n\'avez pas le droit d\'écrire sur cette page'); }
}
async function removePiece(id) {
  if (pendingDelete !== id) { pendingDelete = id; renderLib(); return; }
  pendingDelete = null;
  try {
    if (store) await store.doc(id).delete();
    else { pieces = pieces.filter((x) => x.id !== id); renderLib(); persistLocal(); }
  } catch (e) { say('Suppression refusée'); renderLib(); }
}
function persistLocal() { try { localStorage.setItem(LIB, JSON.stringify(pieces)); } catch (e) { say('Stockage indisponible : la pièce sera perdue à la fermeture de la page'); } }
function localLib() {
  try { pieces = JSON.parse(localStorage.getItem(LIB) || '[]'); } catch (e) { pieces = []; }
  libState = 'ready'; renderLib();
}
async function connect() {
  const use = window.claude && window.claude.use;
  if (!use) { localLib(); return; }
  use('downloads').then((d) => { if (d) { dl = d; buildPanel(); } }, () => {});
  const timer = setTimeout(() => { if (libState === 'loading') localLib(); }, 10000);
  try {
    const db = await use('db');
    if (!db) { clearTimeout(timer); localLib(); return; }
    store = db.collection('pieces');
    store.orderBy('cree', 'desc').onSnapshot((snap) => {
      clearTimeout(timer);
      pieces = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      libState = 'ready'; renderLib();
    }, () => { clearTimeout(timer); if (libState === 'loading') { store = null; localLib(); } });
  } catch (e) { clearTimeout(timer); store = null; localLib(); }
}

// ---------- variations ----------
function variants() {
  const out = [];
  if (vary === 'seed') {
    for (let i = 0; i < count; i++) { const s = (state.seed * 7919 + i * 104729) % 100000; out.push({ label: 'graine ' + s, patch: (st) => { st.seed = s; } }); }
  } else if (vary === 'palette') {
    Object.entries(PALETTES).forEach(([id, pal]) => out.push({ label: pal.name, patch: (st) => { st.palette = id; } }));
  } else {
    const d = sk().params.find((x) => x.k === vary);
    for (let i = 0; i < count; i++) {
      const raw = d.min + ((d.max - d.min) * i) / (count - 1);
      const v = Number((d.min + Math.round((raw - d.min) / d.step) * d.step).toFixed(4));
      if (out.some((o) => o.v === v)) continue;
      out.push({ v, label: `${d.l} = ${fmt(v, d.step)}`, patch: (st) => { (st.params[st.sketch] ||= {})[d.k] = v; } });
    }
  }
  return out;
}

function buildVaryBar() {
  const sel = el('select', { id: 'varier', onchange: (e) => { vary = e.target.value; sync(); } },
    el('option', { value: 'seed', selected: vary === 'seed', text: 'La graine (compositions)' }),
    el('option', { value: 'palette', selected: vary === 'palette', text: 'La palette' }),
    sk().params.map((d) => el('option', { value: d.k, selected: vary === d.k, text: d.l })));
  const n = el('select', { id: 'nombre', onchange: (e) => { count = Number(e.target.value); sync(); } },
    [6, 9, 12].map((c) => el('option', { value: c, selected: c === count, text: c + ' versions' })));
  varyBar.replaceChildren(
    el('div', { class: 'field' }, el('label', { for: 'varier', text: 'Faire varier' }), sel),
    el('div', { class: 'field' }, el('label', { for: 'nombre', text: 'Nombre' }), n),
    el('p', { class: 'hint', text: 'Tout le reste est identique. Cliquez une version pour la reprendre comme pièce.' }));
}

function drawVariations() {
  const mine = ++job;
  const list = variants();
  grid.replaceChildren();
  const next = (i) => {
    if (mine !== job || i >= list.length) return;
    const st = JSON.parse(JSON.stringify(state));
    list[i].patch(st);
    const c = document.createElement('canvas');
    render(c, st, 480, () => { if (mine === job) render(c, st, 480); });
    grid.append(el('button', { type: 'button', class: 'thumb', onclick: () => { state = st; tab = 'piece'; buildPanel(); sync(); } }, c, el('span', { text: list[i].label })));
    setTimeout(() => next(i + 1), 0);
  };
  next(0);
}

// ---------- synchronisation ----------
function sync() {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.id === 'tab-' + tab)));
    viewPiece.hidden = tab !== 'piece';
    viewVar.hidden = tab !== 'variations';
    eq.textContent = sk().equation;
    json.value = JSON.stringify({ ...state, params: { [state.sketch]: P() } });
    if (tab === 'piece') { job++; render(piece, state, 1200, sync); } else { buildVaryBar(); drawVariations(); }
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* sans stockage */ }
  });
}

// Accès par script (rendu hors écran, voir scripts/render.cjs).
window.atelier = { render, defaultState, upgrade, paperReady, sketches: SKETCHES.map((s) => s.id), palettes: Object.keys(PALETTES) };

buildPanel();
sync();
connect();
