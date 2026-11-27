export default {
  id: 'decoupages',
  name: 'Papiers découpés',
  equation: 'galet : r(θ) = R·(1 + a·Σₖ (1/k)·sin(kθ + φₖ))\nalgue : r(θ) = R·(ρ + (1−ρ)·|sin(nθ/2)|^q)',
  params: [
    { k: 'cols', l: 'Colonnes', min: 1, max: 5, step: 1, v: 2 },
    { k: 'rows', l: 'Rangées', min: 1, max: 6, step: 1, v: 3 },
    { k: 'algues', l: 'Part d\'algues', min: 0, max: 1, step: 0.05, v: 0.5 },
    { k: 'lobes', l: 'Lobes n', min: 3, max: 14, step: 1, v: 7 },
    { k: 'creux', l: 'Creux ρ', min: 0.1, max: 0.9, step: 0.01, v: 0.32 },
    { k: 'pointe', l: 'Finesse des lobes q', min: 0.3, max: 3, step: 0.05, v: 0.9 },
    { k: 'irreg', l: 'Irrégularité a', min: 0, max: 0.5, step: 0.01, v: 0.18 },
    { k: 'taille', l: 'Taille', min: 0.3, max: 1.3, step: 0.01, v: 0.82 },
    { k: 'panneaux', l: 'Panneaux colorés', min: 0, max: 1, step: 0.05, v: 0.7 },
  ],
  draw(G, p) {
    const { ctx, w, h, rng } = G;
    G.bg();
    const off = rng.int(0, 9), m = w * 0.07, gap = w * 0.02;
    const cw = (w - 2 * m + gap) / p.cols, ch = (h - 2 * m + gap) / p.rows;
    for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) {
      const x = m + c * cw, y = m + r * ch, pw = cw - gap, ph = ch - gap, ia = rng.int(0, 4);
      const panel = new Path2D(); panel.rect(x, y, pw, ph);
      const colored = rng.chance(p.panneaux);
      if (colored) G.fill(panel, G.col(off + ia), [x, y, pw, ph]);
      const R = (Math.min(pw, ph) / 2) * p.taille, algue = rng.chance(p.algues);
      const ph0 = Array.from({ length: 4 }, () => rng.range(0, 2 * Math.PI)), rot = rng.range(0, 2 * Math.PI);
      const sx = algue ? rng.range(0.6, 1) : rng.range(0.75, 1.15), N = 360;
      const P = new Path2D();
      for (let i = 0; i < N; i++) {
        const t = (i / N) * 2 * Math.PI;
        let wob = 0;
        for (let k = 1; k <= 4; k++) wob += (1 / k) * Math.sin(k * t + ph0[k - 1]);
        let rr = R * (1 + p.irreg * wob * (algue ? 0.5 : 1));
        if (algue) rr *= p.creux + (1 - p.creux) * Math.pow(Math.abs(Math.sin((p.lobes * t) / 2)), p.pointe);
        rr = Math.min(rr, R * 1.6);
        P.lineTo(Math.cos(t) * rr * sx, Math.sin(t) * rr);
      }
      P.closePath();
      ctx.save();
      ctx.clip(panel);
      ctx.translate(x + pw / 2, y + ph / 2); ctx.rotate(rot);
      G.fill(P, G.col(off + ia + rng.int(1, 4)), [-R * 1.6, -R * 1.6, R * 3.2, R * 3.2]);
      ctx.restore();
    }
  },
};
