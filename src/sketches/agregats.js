// Champ de disques sans contact, repris du fond « soil aggregates » du dépôt
// ekodama-animated-backgrounds (circle_field_designer.jsx) : mêmes réglages de
// distribution des tailles, d'empilement et de forme, sans l'animation.
import { makeRng } from '../core/rng.js';

const TAU = Math.PI * 2, MAX = 6000;
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

// opts.inside(x, y, r) : refuse un candidat (pour contenir les disques dans une forme) ; opts.area : surface à remplir.
export function field(p, width, height, rng, opts = {}) {
  const scale = Math.min(width, height) / 900;
  const rMax = Math.max(1.5, p.largest * scale), rMin = Math.min(rMax, Math.max(0.9, rMax / Math.max(1, p.etendue), (p.rmin || 0) * scale));
  const span = Math.log(rMax / rMin), gamma = Math.pow(2, -2.2 * p.biais);
  const gapBase = Math.max(0.8, scale * (0.8 + 7 * p.ecart)), gapRel = 0.4 * p.ecart;
  const gapFor = (a, b) => gapBase + gapRel * Math.min(a, b);

  // Tirage des rayons jusqu'à atteindre la surface visée, puis pose du plus gros au plus petit.
  const radii = [];
  for (let sum = 0; sum < (opts.area || width * height) * p.remplissage * 1.12 && radii.length < MAX;) {
    const r = rMin * Math.exp(span * Math.pow(rng(), gamma));
    radii.push(r); sum += Math.PI * r * r;
  }
  radii.sort((a, b) => b - a);

  const cell = clamp(rMin * 3, 6, 48), cols = Math.ceil(width / cell) + 2, rows = Math.ceil(height / cell) + 2;
  const grid = Array.from({ length: cols * rows }, () => []);
  const stamp = new Uint32Array(MAX + 1), circles = [];
  let stampId = 0;
  const gi = (v, max) => clamp(Math.floor(v / cell) + 1, 0, max - 1);

  // Plus petite marge libre autour d'un candidat, ou −1 s'il touche un disque posé.
  const clearance = (x, y, r, cap) => {
    stampId++;
    const reach = r + gapBase + gapRel * r + cap;
    let best = cap;
    for (let gy = gi(y - reach, rows); gy <= gi(y + reach, rows); gy++) for (let gx = gi(x - reach, cols); gx <= gi(x + reach, cols); gx++) {
      for (const idx of grid[gy * cols + gx]) {
        if (stamp[idx] === stampId) continue;
        stamp[idx] = stampId;
        const o = circles[idx], d = Math.hypot(o.x - x, o.y - y) - o.r - r - gapFor(o.r, r);
        if (d < 0) return -1;
        if (d < best) best = d;
      }
    }
    return best;
  };
  const nearest = (x, y, maxReach) => {
    const gx0 = gi(x, cols), gy0 = gi(y, rows), maxRing = Math.ceil(maxReach / cell);
    stampId++;
    let best = null, bestD = Infinity;
    for (let ring = 0; ring <= maxRing; ring++) {
      for (let gy = gy0 - ring; gy <= gy0 + ring; gy++) {
        if (gy < 0 || gy >= rows) continue;
        const edge = gy === gy0 - ring || gy === gy0 + ring;
        for (let gx = gx0 - ring; gx <= gx0 + ring; gx += edge ? 1 : 2 * ring || 1) {
          if (gx < 0 || gx >= cols) continue;
          for (const idx of grid[gy * cols + gx]) {
            if (stamp[idx] === stampId) continue;
            stamp[idx] = stampId;
            const o = circles[idx], d = Math.hypot(o.x - x, o.y - y) - o.r;
            if (d < bestD) { bestD = d; best = o; }
          }
        }
      }
      if (best && bestD <= ring * cell) break;
    }
    return best;
  };

  const n = p.imbrication, tangentShare = Math.pow(clamp((n - 0.35) / 0.65, 0, 1), 0.8);
  for (const r of radii) {
    const pad = r * 0.6, cap = Math.max(r * 1.5, cell * 2);
    let best = null, bestScore = -Infinity, valid = 0;
    for (let a = 0; a < 48 && valid < 10; a++) {
      const px = -pad + rng() * (width + 2 * pad), py = -pad + rng() * (height + 2 * pad);
      let x = px, y = py;
      // Candidat tangent au disque le plus proche d'un point au hasard : les petits se logent dans les creux.
      const anchor = circles.length && rng() < tangentShare ? nearest(px, py, cap * 3) : null;
      if (anchor) {
        const ang = Math.atan2(py - anchor.y, px - anchor.x) + (rng() - 0.5) * 0.8;
        const d = anchor.r + r + gapFor(anchor.r, r) + 0.25 + rng() * 0.15 * r * (1 - n);
        x = anchor.x + Math.cos(ang) * d; y = anchor.y + Math.sin(ang) * d;
        if (x < -pad || x > width + pad || y < -pad || y > height + pad) continue;
      }
      if (opts.inside && !opts.inside(x, y, r)) continue;
      const c = clearance(x, y, r, cap);
      if (c < 0) continue;
      valid++;
      const score = (1 - 2 * n) * (c / cap) + rng() * 0.25;
      if (score > bestScore) { bestScore = score; best = { x, y }; }
    }
    if (!best) continue;
    const idx = circles.length;
    circles.push({ x: best.x, y: best.y, r, tint: rng(), seed: (rng() * 2 ** 31) | 0 });
    for (let gy = gi(best.y - r, rows); gy <= gi(best.y + r, rows); gy++) for (let gx = gi(best.x - r, cols); gx <= gi(best.x + r, cols); gx++) grid[gy * cols + gx].push(idx);
  }
  return circles;
}

// « Nuage minimal » : un cœur et une couronne de bosses, tracés à l'intérieur du rayon d'empilement.
export function outline(c, p) {
  const def = p.deformation || 0;
  if ((p.bosses < 0.5 && def <= 0) || c.r < 3) return null;
  const rng = makeRng(c.seed), irr = p.irregularite;
  const gauss = () => (rng() + rng() + rng() + rng() - 2) * 1.73;
  let n = p.bosses < 0.5 ? 0 : Math.round(p.bosses * Math.exp(0.4 * irr * gauss()));
  n = Math.min(n, Math.floor((TAU * c.r) / 4));
  if (n < 3) n = 0;
  if (!n && def <= 0) return null;
  const step = TAU / n, sh = Math.sin(step / 2), baseB = (1.05 * sh) / (1 + 1.05 * sh);
  const cusp = (1 - baseB) * (Math.cos(step / 2) + sh * Math.sqrt(1.05 * 1.05 - 1));
  const core = n ? 1 - p.relief * (1 - cusp) * 1.1 : 1, rot = rng() * TAU, lobes = [];
  for (let i = 0; i < n; i++) {
    const ang = rot + i * step + (rng() - 0.5) * irr * 0.9 * step;
    const b = clamp(baseB * Math.exp(0.35 * irr * gauss()), baseB * 0.45, 0.6);
    const reach = 1 - irr * 0.22 * rng() * p.relief;
    lobes.push({ cos: Math.cos(ang), sin: Math.sin(ang), d: reach - b, b2: b * b });
  }
  // Déformation : le contour entier est creusé par quelques ondes lentes (2, 3 et 5 par tour),
  // toujours vers l'intérieur, donc l'agrégat reste dans son rayon d'empilement.
  const a2 = rng() * TAU, a3 = rng() * TAU, a5 = rng() * TAU, w2 = 0.4 + 0.6 * rng(), w3 = 0.2 + 0.5 * rng();
  const squash = (th) => 1 - def * 0.5 * (0.5 + 0.5 * (w2 * Math.sin(2 * th + a2) + w3 * Math.sin(3 * th + a3) + 0.15 * Math.sin(5 * th + a5)) / (w2 + w3 + 0.15));
  const k = clamp(Math.max(n * 12, Math.round(c.r * 3)), 32, 240), P = new Path2D();
  for (let j = 0; j < k; j++) {
    const th = (j / k) * TAU, ux = Math.cos(th), uy = Math.sin(th);
    let rho = core;
    for (const L of lobes) {
      const h = L.b2 - (L.d * (ux * L.sin - uy * L.cos)) ** 2;
      if (h > 0) rho = Math.max(rho, L.d * (ux * L.cos + uy * L.sin) + Math.sqrt(h));
    }
    rho = Math.min(rho, 1) * squash(th) * c.r;
    P.lineTo(c.x + ux * rho, c.y + uy * rho);
  }
  P.closePath();
  return P;
}

export default {
  id: 'agregats',
  name: 'Agrégats',
  equation: 'rayon : r = r_min·(r_max/r_min)^(u^γ),  γ = 2^(−2,2·biais),  u uniforme sur [0,1]\npose du plus gros au plus petit, bords séparés d\'au moins e₀ + e·min(r₁, r₂)',
  params: [
    { k: 'rayonMin', l: 'Rayon min', min: 1, max: 260, step: 0.1, v: 5.9375, pair: 'Rayons (min – max)' },
    { k: 'largest', l: 'Rayon max', min: 1, max: 260, step: 0.1, v: 95, pair: 'Rayons (min – max)' },
    { k: 'biais', l: 'Biais (petits ← → gros)', min: -1, max: 1, step: 0.01, v: 0 },
    { k: 'remplissage', l: 'Remplissage', min: 0.05, max: 0.8, step: 0.01, v: 0.6 },
    { k: 'ecart', l: 'Écart entre bords', min: 0, max: 1, step: 0.01, v: 0.25 },
    { k: 'imbrication', l: 'Imbrication (étalé ← → emboîté)', min: 0, max: 1, step: 0.01, v: 0.7 },
    { k: 'bosses', l: 'Bosses (0 = disques lisses)', min: 0, max: 16, step: 1, v: 0 },
    { k: 'relief', l: 'Relief des bosses', min: 0, max: 1, step: 0.01, v: 0.6 },
    { k: 'irregularite', l: 'Irrégularité des bosses', min: 0, max: 1, step: 0.01, v: 0.5 },
    { k: 'deformation', l: 'Déformation (rond ← → cabossé)', min: 0, max: 1, step: 0.01, v: 0 },
    { k: 'couleurs', l: 'Nombre de couleurs', min: 1, max: 5, step: 1, v: 4 },
    { k: 'tri', l: 'Couleur selon la taille', min: 0, max: 1, step: 0.05, v: 0 },
    { k: 'inverser', l: 'Inverser (disques = pores)', min: 0, max: 1, step: 1, v: 0 },
    { k: 'marge', l: 'Marge', min: 0, max: 0.2, step: 0.01, v: 0.07 },
  ],
  // Anciennes pièces (plus gros rayon + étendue + plancher) converties en rayon min / rayon max.
  migrate(s) {
    if (!s || s.rayonMin != null || (s.etendue == null && s.rmin == null && s.largest == null)) return s;
    const { etendue, rmin, ...rest } = s, L = s.largest ?? 95;
    return { ...rest, largest: L, rayonMin: Math.min(L, Math.max(L / (etendue ?? 16), rmin ?? 0, 1)) };
  },
  draw(G, p) {
    const { ctx, w, h, rng } = G;
    G.bg();
    const off = rng.int(0, 9), m = w * p.marge, iw = w - 2 * m, ih = h - 2 * m;
    const circles = field({ ...p, etendue: p.largest / Math.min(p.rayonMin, p.largest) }, iw, ih, rng);
    const panel = new Path2D(); panel.rect(m, m, iw, ih);
    ctx.save();
    ctx.clip(panel);
    if (p.inverser) G.fill(panel, G.col(off), [m, m, iw, ih]);
    ctx.translate(m, m);
    const lr = Math.log(circles.length ? circles[0].r / circles[circles.length - 1].r : 1) || 1;
    for (const c of circles) {
      // « Couleur selon la taille » mélange un rang de taille (0 = plus gros) au tirage aléatoire.
      const rank = Math.log(circles[0].r / c.r) / lr, t = p.tri * rank + (1 - p.tri) * c.tint;
      const color = p.inverser ? G.pal.bg : G.col(off + Math.min(p.couleurs - 1, Math.floor(t * p.couleurs)));
      let P = outline(c, p);
      if (!P) { P = new Path2D(); P.arc(c.x, c.y, c.r, 0, TAU); }
      G.fill(P, color, c.r > 5 ? [c.x - c.r, c.y - c.r, 2 * c.r, 2 * c.r] : null);
    }
    ctx.restore();
  },
};
