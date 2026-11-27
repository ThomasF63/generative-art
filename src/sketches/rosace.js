export default {
  id: 'rosace',
  name: 'Rosace',
  equation: 'couche i : n pétales aux angles θⱼ = 2π·j/n + i·τ\nrayons de Rᵢ₊₁ à Rᵢ, avec Rᵢ = R·(1 − i/L)^γ',
  params: [
    { k: 'petales', l: 'Pétales n', min: 3, max: 28, step: 1, v: 12 },
    { k: 'couches', l: 'Couches L', min: 1, max: 9, step: 1, v: 5 },
    { k: 'largeur', l: 'Largeur des pétales', min: 0.2, max: 2.5, step: 0.05, v: 1.1 },
    { k: 'torsion', l: 'Décalage τ (fraction de pas)', min: 0, max: 1, step: 0.05, v: 0.5 },
    { k: 'gamma', l: 'Resserrement γ', min: 0.4, max: 2, step: 0.05, v: 0.85 },
    { k: 'coeur', l: 'Cœur', min: 0, max: 0.4, step: 0.01, v: 0.1 },
    { k: 'perles', l: 'Perles extérieures', min: 0, max: 1, step: 1, v: 1 },
    { k: 'taille', l: 'Taille', min: 0.3, max: 1.1, step: 0.01, v: 0.82 },
  ],
  draw(G, p) {
    const { ctx, w, h, rng } = G;
    G.bg();
    const off = rng.int(0, 9), R = (Math.min(w, h) / 2) * p.taille, n = p.petales, step = (2 * Math.PI) / n;
    const rad = (i) => R * (p.perles ? 0.9 : 1) * Math.pow(1 - i / p.couches, p.gamma);
    ctx.save();
    ctx.translate(w / 2, h / 2); ctx.rotate(-Math.PI / 2);
    if (p.perles) for (let j = 0; j < n; j++) {
      const a = (j + 0.5) * step, r = R * 0.045;
      const P = new Path2D(); P.arc(Math.cos(a) * R * 0.97, Math.sin(a) * R * 0.97, r, 0, 2 * Math.PI);
      G.fill(P, G.col(off + 2), [Math.cos(a) * R * 0.97 - r, Math.sin(a) * R * 0.97 - r, 2 * r, 2 * r]);
    }
    for (let i = 0; i < p.couches; i++) {
      const r1 = rad(i), r0 = Math.max(rad(i + 1) * 0.55, R * p.coeur * 0.6), mid = (r0 + r1) / 2, wd = Math.tan(step / 2) * mid * p.largeur * 1.6;
      for (let j = 0; j < n; j++) {
        ctx.save();
        ctx.rotate(j * step + i * p.torsion * step);
        const P = new Path2D();
        P.moveTo(r0, 0); P.quadraticCurveTo(mid, wd, r1, 0); P.quadraticCurveTo(mid, -wd, r0, 0);
        G.fill(P, G.col(off + i), [r0, -wd / 2, r1 - r0, wd]);
        ctx.restore();
      }
    }
    for (let k = 0; k < 2 && p.coeur > 0; k++) {
      const r = R * p.coeur * (1 - k * 0.5);
      const P = new Path2D(); P.arc(0, 0, r, 0, 2 * Math.PI);
      G.fill(P, G.col(off + p.couches + k), [-r, -r, 2 * r, 2 * r]);
    }
    ctx.restore();
  },
};
