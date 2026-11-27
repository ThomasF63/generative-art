export default {
  id: 'ecailles',
  name: 'Écailles',
  equation: 'centres : x = (c + ½·(ligne mod 2))·2R,  y = ligne·R·ρ\nanneaux : rₖ = R·(1 − k/n), dessinés de haut en bas',
  params: [
    { k: 'cols', l: 'Colonnes', min: 2, max: 14, step: 1, v: 5 },
    { k: 'anneaux', l: 'Anneaux n', min: 1, max: 9, step: 1, v: 4 },
    { k: 'chev', l: 'Chevauchement ρ', min: 0.25, max: 1, step: 0.01, v: 0.5 },
    { k: 'variete', l: 'Écailles d\'une autre couleur', min: 0, max: 1, step: 0.05, v: 0.3 },
    { k: 'pleines', l: 'Écailles pleines', min: 0, max: 1, step: 0.05, v: 0.1 },
    { k: 'sens', l: 'Sens (0 vers le haut, 1 vers le bas)', min: 0, max: 1, step: 1, v: 0 },
    { k: 'marge', l: 'Marge', min: 0, max: 0.2, step: 0.01, v: 0.07 },
  ],
  draw(G, p) {
    const { ctx, w, h, rng } = G;
    G.bg();
    const off = rng.int(0, 9), m = w * p.marge, iw = w - 2 * m, ih = h - 2 * m, R = iw / p.cols / 2, dy = R * p.chev;
    const rows = Math.ceil(ih / dy) + 2;
    ctx.save();
    ctx.beginPath(); ctx.rect(m, m, iw, ih); ctx.clip();
    if (p.sens) { ctx.translate(0, h); ctx.scale(1, -1); }
    for (let r = 0; r < rows; r++) for (let c = -1; c <= p.cols; c++) {
      const x = m + (c + 0.5 + (r % 2) / 2) * 2 * R, y = m + r * dy;
      const alt = rng.chance(p.variete) ? rng.int(1, 3) : 0, full = rng.chance(p.pleines);
      for (let k = 0; k < (full ? 1 : p.anneaux); k++) {
        const rr = R * (1 - k / p.anneaux);
        const P = new Path2D(); P.arc(x, y, rr, 0, 2 * Math.PI);
        G.fill(P, k % 2 ? G.pal.bg : G.col(off + alt + (full ? 2 : Math.floor(k / 2))), [x - rr, y - rr, 2 * rr, 2 * rr]);
      }
    }
    ctx.restore();
  },
};
