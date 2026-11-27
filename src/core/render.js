import { makeRng, makeNoise } from './rng.js';
import { PALETTES } from './palettes.js';
import { speckle, finish } from './texture.js';
import { paperImage } from './papers.js';
import { byId } from '../sketches/index.js';

export const FORMATS = { '4:5': [4, 5], '1:1': [1, 1], '3:4': [3, 4], '2:3': [2, 3], '16:9': [16, 9] };

export const defaults = (sk) => Object.fromEntries(sk.params.map((d) => [d.k, d.v]));

const TEX = { papier: 'aquarelle', relief: 0.45, grain: 0, pigment: 0, fibres: 0 };

// Met à niveau des réglages enregistrés avec une version antérieure des esquisses.
export function upgrade(state) {
  if (state.v >= 3) return state;
  const params = { ...(state.params || {}) };
  if (!(state.v >= 2)) for (const id of Object.keys(params)) if (byId[id] && byId[id].migrate) params[id] = byId[id].migrate(params[id]);
  // v3 : le papier photographié remplace mouchetis, grain et fibres synthétiques.
  return { ...state, params, tex: { ...TEX }, v: 3 };
}

export function defaultState() {
  return { v: 3, sketch: 'arches', seed: 2026, palette: 'terre', decalage: 0, format: '4:5', tex: { ...TEX }, params: {} };
}

// Dessine l'état dans le canvas. Unités logiques : largeur 1000.
export function render(canvas, state, px, onPaper) {
  const sk = byId[state.sketch] || byId.arches;
  const [rw, rh] = FORMATS[state.format] || FORMATS['4:5'];
  const W = 1000, H = Math.round((1000 * rh) / rw);
  canvas.width = px; canvas.height = Math.round((px * rh) / rw);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.setTransform(px / W, 0, 0, px / W, 0, 0);
  const base = PALETTES[state.palette] || PALETTES.terre;
  const n = base.colors.length, k = ((state.decalage % n) + n) % n;
  const pal = { ...base, colors: base.colors.slice(k).concat(base.colors.slice(0, k)) };
  const G = {
    ctx, w: W, h: H, pal, tex: state.tex,
    rng: makeRng(state.seed), trng: makeRng(state.seed ^ 0x9e3779b9), noise: makeNoise(makeRng(state.seed + 17)),
    col: (i) => pal.colors[((i % n) + n) % n],
    bg(color = pal.bg) { const P = new Path2D(); P.rect(0, 0, W, H); ctx.fillStyle = color; ctx.fill(P); },
    fill(path, color, bbox) { ctx.fillStyle = color; ctx.fill(path); if (bbox) speckle(G, path, color, bbox); },
  };
  ctx.save();
  sk.draw(G, { ...defaults(sk), ...(state.params[sk.id] || {}) });
  ctx.restore();
  finish(canvas, state.tex, G.trng, pal, paperImage(state.tex.papier, onPaper));
}
