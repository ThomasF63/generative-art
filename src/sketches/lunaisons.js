const PI = Math.PI;
export default {
  id: 'lunaisons',
  name: 'Lunaisons',
  equation: 'phase φᵢ = 2π·c·i/N + φ₀\nterminateur : demi-ellipse de demi-axe r·|cos φ|, fraction éclairée (1 − cos φ)/2',
  params: [
    { k: 'cols', l: 'Colonnes', min: 1, max: 9, step: 1, v: 4 },
    { k: 'rows', l: 'Rangées', min: 1, max: 10, step: 1, v: 5 },
    { k: 'cycles', l: 'Cycles c', min: 0.25, max: 6, step: 0.25, v: 1 },
    { k: 'phase0', l: 'Phase initiale φ₀', min: 0, max: 6.28, step: 0.04, v: 0 },
    { k: 'taille', l: 'Taille des lunes', min: 0.3, max: 1.15, step: 0.01, v: 0.78 },
    { k: 'halo', l: 'Halo', min: 0, max: 0.5, step: 0.01, v: 0.14 },
    { k: 'cercle', l: 'Disposition (0 grille, 1 cercle)', min: 0, max: 1, step: 1, v: 0 },
    { k: 'couleurs', l: 'Couleurs par rangée (0 non, 1 oui)', min: 0, max: 1, step: 1, v: 1 },
    { k: 'etoiles', l: 'Étoiles', min: 0, max: 120, step: 1, v: 30 },
  ],
  draw(G, p) {
    const { ctx, w, h, rng } = G;
    G.bg();
    const off = rng.int(0, 9), N = p.cols * p.rows, m = w * 0.09;
    for (let s = 0; s < p.etoiles; s++) {
      const x = rng.range(m / 2, w - m / 2), y = rng.range(m / 2, h - m / 2), r = rng.range(2, 6);
      const P = new Path2D();
      P.moveTo(x, y - r); P.quadraticCurveTo(x, y, x + r, y); P.quadraticCurveTo(x, y, x, y + r); P.quadraticCurveTo(x, y, x - r, y); P.quadraticCurveTo(x, y, x, y - r);
      G.fill(P, G.col(off + 2 + (s % 2)));
    }
    const cw = (w - 2 * m) / p.cols, ch = (h - 2 * m) / p.rows;
    const ringR = Math.min(w, h) / 2 - m * 1.6;
    const r = p.cercle ? Math.min(ringR * Math.sin(PI / Math.max(N, 2)), ringR * 0.5) * p.taille : (Math.min(cw, ch) / 2) * p.taille;
    for (let i = 0; i < N; i++) {
      const row = Math.floor(i / p.cols), c = i % p.cols;
      let x = m + cw * (c + 0.5), y = m + ch * (row + 0.5);
      if (p.cercle) { const a = (i / N) * 2 * PI - PI / 2; x = w / 2 + Math.cos(a) * ringR; y = h / 2 + Math.sin(a) * ringR; }
      let phi = ((p.cycles * i) / N) * 2 * PI + p.phase0;
      phi = ((phi % (2 * PI)) + 2 * PI) % (2 * PI);
      const k = p.couleurs ? row : 0;
      ctx.save();
      ctx.translate(x, y);
      if (p.halo > 0) { const rr = r * (1 + p.halo); const H = new Path2D(); H.arc(0, 0, rr, 0, 2 * PI); G.fill(H, G.col(off + k + 2), [-rr, -rr, 2 * rr, 2 * rr]); }
      const D = new Path2D(); D.arc(0, 0, r, 0, 2 * PI);
      G.fill(D, G.col(off + k), [-r, -r, 2 * r, 2 * r]);
      if (phi > PI) { ctx.scale(-1, 1); phi = 2 * PI - phi; }
      const cs = Math.cos(phi), L = new Path2D();
      L.arc(0, 0, r, -PI / 2, PI / 2);
      if (cs > 0) L.ellipse(0, 0, r * cs, r, 0, PI / 2, -PI / 2, true); else L.ellipse(0, 0, -r * cs, r, 0, PI / 2, 1.5 * PI, false);
      L.closePath();
      G.fill(L, G.col(off + k + 1), [-r, -r, 2 * r, 2 * r]);
      ctx.restore();
    }
  },
};
