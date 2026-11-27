// Profil de sol : des horizons superposés, chacun rempli d'un champ d'agrégats
// dont la taille, la forme, la densité et les couleurs changent avec la profondeur.
import { makeRng } from '../core/rng.js';
import { field, outline } from './agregats.js';

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

// Réglages d'un horizon : dérivés des réglages globaux (profondeur + variation aléatoire),
// puis remplacés par p.detail[i] quand l'horizon a été figé pour être réglé à la main.
// L'ordre des tirages est conservé pour que figer un horizon ne déplace aucun agrégat.
function bandSettings(p, base, i, N) {
  const r = makeRng(base + 977 * (i + 1)), g = () => (r() + r() + r() + r() - 2) * 1.73, v = p.variation;
  const t = N > 1 ? i / (N - 1) : 0.5;
  const largest = clamp(p.largest * Math.pow(2, p.gradient * (2 * t - 1) * 1.3) * Math.exp(0.35 * v * g()), 4, 260);
  const etendue = clamp((p.largest / Math.min(p.rayonMin, p.largest)) * Math.exp(0.6 * v * g()), 1, 60);
  let s = {
    largest, rayonMin: largest / etendue,
    biais: clamp(0.5 * v * g(), -1, 1),
    remplissage: clamp(p.remplissage * (1 + 0.25 * v * g()), 0.05, 0.8),
    ecart: clamp(p.ecart * (1 + 0.5 * v * g()), 0, 1),
    imbrication: clamp(p.imbrication + 0.2 * v * g(), 0, Math.max(0.9, p.imbrication)),
    bosses: r() < 0.3 * v ? 0 : Math.max(0, Math.round(p.bosses * (1 + 0.6 * v * g()))),
    relief: clamp(p.relief + 0.3 * v * g(), 0, 1),
    irregularite: clamp(p.irregularite + 0.4 * v * g(), 0, 1),
    deformation: clamp(p.deformation * (1 + 0.6 * v * makeRng(base + 31 * (i + 1)).range(-1, 1)), 0, 1),
  };
  s.fond = r() < p.fond ? 1 : 0;
  s.teinte = 0;
  s.couleurs = p.couleurs;
  const o = Array.isArray(p.detail) && p.detail[i];
  if (o) s = { ...s, ...o };
  return { r, s };
}

export default {
  // Réglages globaux sans effet sur un horizon figé.
  frozenKeys: ['rayonMin', 'largest', 'gradient', 'remplissage', 'ecart', 'imbrication', 'bosses', 'relief', 'irregularite', 'deformation', 'variation', 'couleurs', 'fond'],
  detailParams: [
    { k: 'rayonMin', l: 'Rayon min', min: 1, max: 260, pair: 'Rayons (min – max)' },
    { k: 'largest', l: 'Rayon max', min: 1, max: 260, pair: 'Rayons (min – max)' },
    { k: 'biais', l: 'Biais (petits ← → gros)', min: -1, max: 1, step: 0.01 },
    { k: 'remplissage', l: 'Remplissage', min: 0.05, max: 0.8, step: 0.01 },
    { k: 'ecart', l: 'Écart entre bords', min: 0, max: 1, step: 0.01 },
    { k: 'imbrication', l: 'Imbrication', min: 0, max: 1, step: 0.01 },
    { k: 'bosses', l: 'Bosses', min: 0, max: 16, step: 1 },
    { k: 'relief', l: 'Relief des bosses', min: 0, max: 1, step: 0.01 },
    { k: 'irregularite', l: 'Irrégularité des bosses', min: 0, max: 1, step: 0.01 },
    { k: 'deformation', l: 'Déformation (rond ← → cabossé)', min: 0, max: 1, step: 0.01 },
    { k: 'couleurs', l: 'Couleurs d\'agrégats', min: 1, max: 3, step: 1 },
    { k: 'fond', l: 'Fond coloré (0 non, 1 oui)', min: 0, max: 1, step: 1 },
    { k: 'teinte', l: 'Décalage de couleur', min: 0, max: 4, step: 1 },
  ],
  // Réglages effectifs de chaque horizon, du haut vers le bas, pour une graine donnée.
  inspect(p, seed) {
    const rng = makeRng(seed);
    rng.int(0, 9);
    const base = rng.int(1, 1e6);
    return Array.from({ length: p.horizons }, (_, i) => bandSettings(p, base, i, p.horizons).s);
  },
  id: 'horizons',
  name: 'Horizons d\'agrégats',
  equation: 'limite i : vᵢ(u) = bᵢ + A·Σₖ (1/k)·sin(2π·k·f·u/L + φᵢₖ), repère tourné de θ\nagrégats de l\'horizon i : r_max·2^(g·(2t−1)), t = i/(N−1), puis variation aléatoire',
  params: [
    { k: 'horizons', l: 'Horizons N', min: 2, max: 9, step: 1, v: 5 },
    { k: 'orientation', l: 'Orientation θ (°)', min: -90, max: 90, step: 1, v: 0 },
    { k: 'ondulation', l: 'Ondulation A', min: 0, max: 0.12, step: 0.002, v: 0.025 },
    { k: 'freq', l: 'Fréquence f', min: 0.3, max: 6, step: 0.1, v: 1.2 },
    { k: 'harm', l: 'Harmoniques (limites accidentées)', min: 1, max: 6, step: 1, v: 3 },
    { k: 'epaisseur', l: 'Épaisseurs inégales', min: 0, max: 1, step: 0.05, v: 0.5 },
    { k: 'ciel', l: 'Surface libre (ciel)', min: 0, max: 0.5, step: 0.01, v: 0.12 },
    { k: 'rayonMin', l: 'Rayon min', min: 1, max: 200, step: 0.1, v: 55 / 9, pair: 'Rayons de base (min – max)' },
    { k: 'largest', l: 'Rayon max', min: 1, max: 200, step: 0.1, v: 55, pair: 'Rayons de base (min – max)' },
    { k: 'gradient', l: 'Taille avec la profondeur (fin ← → grossier)', min: -1, max: 1, step: 0.05, v: 0.6 },
    { k: 'remplissage', l: 'Remplissage', min: 0.05, max: 0.8, step: 0.01, v: 0.58 },
    { k: 'ecart', l: 'Écart entre bords', min: 0, max: 1, step: 0.01, v: 0.25 },
    { k: 'imbrication', l: 'Imbrication', min: 0, max: 1, step: 0.01, v: 0.7 },
    { k: 'bosses', l: 'Bosses', min: 0, max: 16, step: 1, v: 6 },
    { k: 'relief', l: 'Relief des bosses', min: 0, max: 1, step: 0.01, v: 0.6 },
    { k: 'irregularite', l: 'Irrégularité des bosses', min: 0, max: 1, step: 0.01, v: 0.5 },
    { k: 'deformation', l: 'Déformation (rond ← → cabossé)', min: 0, max: 1, step: 0.01, v: 0 },
    { k: 'entiers', l: 'Agrégats aux limites (0 coupés, 1 entiers)', min: 0, max: 1, step: 1, v: 1 },
    { k: 'variation', l: 'Variation entre horizons', min: 0, max: 1, step: 0.05, v: 0.6 },
    { k: 'couleurs', l: 'Couleurs d\'agrégats par horizon', min: 1, max: 3, step: 1, v: 2 },
    { k: 'fond', l: 'Horizons à fond coloré', min: 0, max: 1, step: 0.05, v: 0.7 },
    { k: 'marge', l: 'Marge', min: 0, max: 0.2, step: 0.01, v: 0.07 },
  ],
  // Anciennes pièces (plus gros rayon + étendue + plancher) converties en rayon min / rayon max.
  migrate(s) {
    if (!s || s.rayonMin != null || (s.etendue == null && s.rmin == null && s.largest == null)) return s;
    const { etendue, rmin, ...rest } = s, L = s.largest ?? 55;
    return { ...rest, largest: L, rayonMin: Math.min(L, Math.max(L / (etendue ?? 9), rmin ?? 0, 1)) };
  },
  draw(G, p) {
    const { ctx, w, h, rng } = G;
    G.bg();
    const off = rng.int(0, 9), base = rng.int(1, 1e6), m = w * p.marge;
    const th = (p.orientation * Math.PI) / 180, cs = Math.abs(Math.cos(th)), sn = Math.abs(Math.sin(th));
    // Repère tourné : u le long des horizons, v en profondeur ; L × D couvre toute la page.
    const L = w * cs + h * sn, D = w * sn + h * cs, A = D * p.ondulation, N = p.horizons;

    // Épaisseurs : parts égales, plus ou moins déformées, sous la surface libre.
    const lay = makeRng(base);
    const parts = Array.from({ length: N }, () => 1 + p.epaisseur * lay.range(-0.7, 1.4));
    const total = parts.reduce((a, b) => a + b, 0), top = -D / 2 + D * p.ciel;
    const bases = [top];
    parts.forEach((q) => bases.push(bases[bases.length - 1] + ((D / 2 - top) * q) / total));
    const phases = bases.map(() => Array.from({ length: 6 }, () => lay.range(0, TAU)));
    const line = (i, u) => {
      if (i === N) return D / 2 + 2 * A + 1;
      if (i === 0 && p.ciel === 0) return -D / 2 - 2 * A - 1;
      let s = 0;
      for (let k = 1; k <= p.harm; k++) s += (1 / k) * Math.sin(TAU * k * p.freq * (u / L) + phases[i][k - 1]);
      return bases[i] + A * s;
    };

    ctx.save();
    ctx.beginPath(); ctx.rect(m, m, w - 2 * m, h - 2 * m); ctx.clip();
    ctx.translate(w / 2, h / 2); ctx.rotate(th);
    for (let i = 0; i < N; i++) {
      const { r, s } = bandSettings(p, base, i, N);
      const q = { ...s, etendue: s.largest / Math.min(s.rayonMin, s.largest) };
      const band = new Path2D(), step = 6;
      for (let u = -L / 2; u <= L / 2 + step; u += step) band.lineTo(u, line(i, u));
      for (let u = L / 2 + step; u >= -L / 2; u -= step) band.lineTo(u, line(i + 1, u));
      band.closePath();
      const v0 = bases[i] - 2 * A, bh = bases[i + 1] - bases[i] + 4 * A;
      const colored = s.fond >= 0.5, hue = off + i + s.teinte, ground = colored ? G.col(hue) : G.pal.bg;
      ctx.save();
      ctx.clip(band);
      if (colored) G.fill(band, ground, [-L / 2, v0, L, bh]);
      ctx.translate(-L / 2, v0);
      let opts = {};
      if (p.entiers) {
        // Aucun agrégat ne franchit une limite d'horizon ni le cadre : le rayon est borné par
        // l'épaisseur, et chaque candidat est testé en plusieurs points de son contour.
        const thick = bases[i + 1] - bases[i], sc = Math.min(L, bh) / 900, e = 1.5 + 4 * p.ecart;
        q.largest = Math.max(3, Math.min(q.largest, (0.42 * thick) / sc));
        const co = Math.cos(th), si = Math.sin(th);
        opts = {
          area: L * thick,
          inside(x, y, rad) {
            const u = x - L / 2, vv = y + v0;
            const px = w / 2 + u * co - vv * si, py = h / 2 + u * si + vv * co;
            if (px < m + rad + e || px > w - m - rad - e || py < m + rad + e || py > h - m - rad - e) return false;
            for (let s = -3; s <= 3; s++) {
              const dx = (s / 3) * rad, hh = Math.sqrt(rad * rad - dx * dx);
              if ((i > 0 || p.ciel > 0) && vv - hh < line(i, u + dx) + e) return false;
              if (i < N - 1 && vv + hh > line(i + 1, u + dx) - e) return false;
            }
            return true;
          },
        };
      }
      for (const c of field(q, L, bh, r, opts)) {
        const color = G.col(hue + 1 + Math.floor(c.tint * s.couleurs));
        let P = outline(c, q);
        if (!P) { P = new Path2D(); P.arc(c.x, c.y, c.r, 0, TAU); }
        G.fill(P, color, c.r > 5 ? [c.x - c.r, c.y - c.r, 2 * c.r, 2 * c.r] : null);
      }
      ctx.restore();
    }
    ctx.restore();
  },
};
