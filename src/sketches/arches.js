const PI = Math.PI;

const MOTIFS = {
  arche(G, s, c, n) {
    for (let k = 0; k < n; k++) {
      const r = (s / 2) * (1 - k / (n + 0.35));
      const P = new Path2D();
      P.moveTo(-r, s / 2); P.lineTo(-r, 0); P.arc(0, 0, r, PI, 0); P.lineTo(r, s / 2); P.closePath();
      G.fill(P, k === n - 1 ? G.pal.bg : c(k), [-r, -r, 2 * r, r + s / 2]);
    }
  },
  soleil(G, s, c, n) {
    const rays = 8 + 2 * n, r1 = s * 0.27, r2 = s * 0.5, d = (PI / rays) * 0.42;
    const P = new Path2D();
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * 2 * PI;
      P.moveTo(Math.cos(a - d) * r1, Math.sin(a - d) * r1);
      P.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      P.lineTo(Math.cos(a + d) * r1, Math.sin(a + d) * r1);
      P.closePath();
    }
    G.fill(P, c(1), [-s / 2, -s / 2, s, s]);
    const D = new Path2D(); D.arc(0, 0, s * 0.2, 0, 2 * PI);
    G.fill(D, c(0), [-s * 0.2, -s * 0.2, s * 0.4, s * 0.4]);
  },
  lunes(G, s, c) {
    const R = s / 2;
    let P = new Path2D(); P.arc(0, 0, R, PI, 0); P.closePath();
    G.fill(P, c(0), [-R, -R, 2 * R, R]);
    P = new Path2D(); P.arc(0, 0, R * 0.6, PI, 0); P.closePath();
    G.fill(P, c(2), [-R, -R, 2 * R, R]);
    P = new Path2D(); P.arc(0, 0, R * 0.6, 0, PI); P.closePath();
    G.fill(P, c(1), [-R, 0, 2 * R, R]);
  },
  cible(G, s, c, n) {
    for (let k = 0; k < n; k++) {
      const r = (s / 2) * (1 - k / n);
      const P = new Path2D(); P.arc(0, 0, r, 0, 2 * PI);
      G.fill(P, c(k), [-r, -r, 2 * r, 2 * r]);
    }
  },
  quart(G, s, c, n) {
    for (let k = 0; k < n; k++) {
      const r = s * (1 - k / n);
      const P = new Path2D(); P.moveTo(-s / 2, s / 2); P.arc(-s / 2, s / 2, r, -PI / 2, 0); P.closePath();
      G.fill(P, c(k), [-s / 2, s / 2 - r, r, r]);
    }
  },
  feuille(G, s, c, n) {
    for (let k = 0; k < Math.min(n, 3); k++) {
      const f = 1 - k * 0.3, hh = (s / 2) * f;
      const P = new Path2D();
      P.moveTo(0, -hh); P.quadraticCurveTo(s * 0.55 * f, 0, 0, hh); P.quadraticCurveTo(-s * 0.55 * f, 0, 0, -hh);
      G.fill(P, c(k), [-s * 0.3 * f, -hh, s * 0.6 * f, 2 * hh]);
    }
  },
  points(G, s, c) {
    const r = s / 9;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const x = (i - 1) * s / 3, y = (j - 1) * s / 3;
      const P = new Path2D(); P.arc(x, y, r, 0, 2 * PI);
      G.fill(P, c(i + j), [x - r, y - r, 2 * r, 2 * r]);
    }
  },
};

export default {
  id: 'arches',
  name: 'Arches et soleils',
  equation: 'demi-anneaux : rₖ = R·(1 − k/(n+⅓)),  k = 0…n−1\nrayons : θᵢ = 2π·i/(8+2n)',
  params: [
    { k: 'cols', l: 'Colonnes', min: 1, max: 6, step: 1, v: 3 },
    { k: 'rows', l: 'Rangées', min: 1, max: 8, step: 1, v: 4 },
    { k: 'bandes', l: 'Bandes (n)', min: 2, max: 8, step: 1, v: 4 },
    { k: 'variete', l: 'Variété de motifs', min: 1, max: 7, step: 1, v: 5 },
    { k: 'rot', l: 'Probabilité de rotation', min: 0, max: 1, step: 0.05, v: 0.25 },
    { k: 'gap', l: 'Espacement', min: 0, max: 0.4, step: 0.01, v: 0.12 },
    { k: 'marge', l: 'Marge', min: 0.02, max: 0.2, step: 0.01, v: 0.09 },
  ],
  draw(G, p) {
    const { ctx, w, h, rng } = G;
    G.bg();
    const kinds = rng.shuffle(Object.keys(MOTIFS)).slice(0, p.variete);
    const m = w * p.marge, cw = (w - 2 * m) / p.cols, ch = (h - 2 * m) / p.rows;
    const s = Math.min(cw, ch) * (1 - p.gap);
    for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) {
      const off = rng.int(0, 9);
      ctx.save();
      ctx.translate(m + cw * (c + 0.5), m + ch * (r + 0.5));
      if (rng.chance(p.rot)) ctx.rotate(rng.int(1, 3) * PI / 2);
      MOTIFS[rng.pick(kinds)](G, s, (k) => G.col(k + off), p.bandes);
      ctx.restore();
    }
  },
};
