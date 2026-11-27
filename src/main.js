import { SKETCHES, byId } from './sketches/index.js';
import { PALETTES } from './core/palettes.js';
import { render, FORMATS, defaults, defaultState } from './core/render.js';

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
    if (saved && byId[saved.sketch]) Object.assign(s, saved, { tex: { ...s.tex, ...saved.tex } });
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
    section('Paramètres', sk().params.map((d) => slider('p-' + d.k, d.l, d, p[d.k], (v) => { (state.params[state.sketch] ||= {})[d.k] = v; sync(); }))),
    section('Palette', pals,
      slider('decalage', 'Décalage des couleurs', { min: 0, max: 4, step: 1 }, state.decalage, (v) => { state.decalage = v; sync(); })),
    section('Texture',
      slider('t-pigment', 'Pigment (mouchetis, pinceau sec)', { min: 0, max: 1, step: 0.05 }, state.tex.pigment, (v) => { state.tex.pigment = v; sync(); }),
      slider('t-grain', 'Grain', { min: 0, max: 1, step: 0.05 }, state.tex.grain, (v) => { state.tex.grain = v; sync(); }),
      slider('t-fibres', 'Fibres du papier', { min: 0, max: 1, step: 0.05 }, state.tex.fibres, (v) => { state.tex.fibres = v; sync(); })),
    section('Réglages',
      el('p', { class: 'hint', text: 'Ce bloc décrit la pièce entière. Collé dans le dépôt, il permet de la rendre à nouveau en haute définition.' }),
      json,
      el('div', { class: 'actions' },
        el('button', { type: 'button', id: 'btn-copier', text: 'Copier les réglages', onclick: copy }),
        isLocal ? el('button', { type: 'button', id: 'btn-png', text: 'Télécharger le PNG (2400 px)', onclick: download }) : null,
        toast)),
  );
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
function download() {
  const c = document.createElement('canvas');
  render(c, state, 2400);
  const a = el('a', { href: c.toDataURL('image/png'), download: `${state.sketch}-${state.seed}.png` });
  a.click();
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
    render(c, st, 480);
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
    if (tab === 'piece') { job++; render(piece, state, 1200); } else { buildVaryBar(); drawVariations(); }
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* sans stockage */ }
  });
}

// Accès par script (rendu hors écran, voir scripts/render.cjs).
window.atelier = { render, defaultState, sketches: SKETCHES.map((s) => s.id), palettes: Object.keys(PALETTES) };

buildPanel();
sync();
