const PI = Math.PI;
const pie = (cx, cy, r, a0, a1) => { const P = new Path2D(); P.moveTo(cx, cy); P.arc(cx, cy, r, a0, a1); P.closePath(); return P; };

const TILES = {
  arcs(G, s, A) {
    const P = new Path2D();
    P.arc(0, 0, (2 * s) / 3, 0, PI / 2); P.arc(0, 0, s / 3, PI / 2, 0, true); P.closePath();
    P.moveTo(s / 3, s); P.arc(s, s, (2 * s) / 3, PI, 1.5 * PI); P.arc(s, s, s / 3, 1.5 * PI, PI, true); P.closePath();
    G.fill(P, A, [0, 0, s, s]);
  },
  quart(G, s, A) { G.fill(pie(0, 0, s, 0, PI / 2), A, [0, 0, s, s]); },
  demi(G, s, A) { G.fill(pie(s / 2, 0, s / 2, 0, PI), A, [0, 0, s, s / 2]); },
  tri(G, s, A) { const P = new Path2D(); P.moveTo(0, 0); P.lineTo(s, 0); P.lineTo(0, s); P.closePath(); G.fill(P, A, [0, 0, s, s]); },
  rond(G, s, A) { const P = new Path2D(); P.arc(s / 2, s / 2, s * 0.36, 0, 2 * PI); G.fill(P, A, [0, 0, s, s]); },
  anneaux(G, s, A, B, n) {
    for (let k = 0; k < n; k++) { const r = s * (1 - k / n); G.fill(pie(0, 0, r, 0, PI / 2), k % 2 ? B : A, [0, 0, r, r]); }
  },
};

export default {
  id: 'truchet',
  name: 'Pavage de Truchet',
  equation: 'tuile ∈ {arcs, quart, demi, triangle, rond, anneaux} × rotation k·90°\nsubdivision récursive avec probabilité q',
  params: [
    { k: 'grille', l: 'Grille', min: 2, max: 12, step: 1, v: 5 },
    { k: 'subdiv', l: 'Subdivision q', min: 0, max: 0.8, step: 0.02, v: 0.22 },
    { k: 'prof', l: 'Profondeur max', min: 0, max: 3, step: 1, v: 2 },
    { k: 'variete', l: 'Variété de tuiles', min: 1, max: 6, step: 1, v: 4 },
    { k: 'bandes', l: 'Anneaux', min: 2, max: 7, step: 1, v: 4 },
    { k: 'fond', l: 'Tuiles à fond coloré', min: 0, max: 1, step: 0.05, v: 0.45 },
    { k: 'marge', l: 'Marge', min: 0, max: 0.2, step: 0.01, v: 0.08 },
  ],
  draw(G, p) {
    const { ctx, w, h, rng } = G;
    G.bg();
    const kinds = rng.shuffle(Object.keys(TILES)).slice(0, p.variete);
    const m = w * p.marge, s0 = (w - 2 * m) / p.grille, rows = Math.max(1, Math.floor((h - 2 * m) / s0));
    const y0 = (h - rows * s0) / 2;
    const tile = (x, y, s, depth) => {
      if (depth < p.prof && rng.chance(p.subdiv)) {
        for (let i = 0; i < 4; i++) tile(x + (i % 2) * s / 2, y + Math.floor(i / 2) * s / 2, s / 2, depth + 1);
        return;
      }
      const ia = rng.int(0, 4);
      const B = rng.chance(p.fond) ? G.col(ia + rng.int(1, 4)) : G.pal.bg;
      ctx.save();
      ctx.translate(x + s / 2, y + s / 2); ctx.rotate(rng.int(0, 3) * PI / 2); ctx.translate(-s / 2, -s / 2);
      const box = new Path2D(); box.rect(0, 0, s, s);
      ctx.clip(box);
      G.fill(box, B, [0, 0, s, s]);
      TILES[rng.pick(kinds)](G, s, G.col(ia), B, p.bandes);
      ctx.restore();
    };
    for (let r = 0; r < rows; r++) for (let c = 0; c < p.grille; c++) tile(m + c * s0, y0 + r * s0, s0, 0);
  },
};
