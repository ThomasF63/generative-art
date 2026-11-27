export default {
  id: 'flux',
  name: 'Champ de flux',
  equation: 'θ(x,y) = 2π·τ·bruit(x/s, y/s) + ω·sin(4π·y/h)\n(x,y) ← (x,y) + ½e·(cos θ, sin θ), arrêt à la collision',
  params: [
    { k: 'echelle', l: 'Échelle du bruit s', min: 0.3, max: 4, step: 0.05, v: 1.4 },
    { k: 'torsion', l: 'Torsion τ', min: 0.1, max: 3, step: 0.05, v: 0.9 },
    { k: 'onde', l: 'Onde ω', min: 0, max: 2, step: 0.05, v: 0.3 },
    { k: 'espacement', l: 'Espacement e', min: 6, max: 44, step: 1, v: 18 },
    { k: 'lignes', l: 'Lignes', min: 50, max: 3000, step: 50, v: 1400 },
    { k: 'longueur', l: 'Longueur max (pas)', min: 5, max: 300, step: 5, v: 90 },
    { k: 'epaisseur', l: 'Épaisseur', min: 0.15, max: 1, step: 0.05, v: 0.7 },
  ],
  draw(G, p) {
    const { ctx, w, h, rng, noise } = G;
    G.bg();
    const m = w * 0.07, d = p.espacement, cols = Math.ceil(w / d), rows = Math.ceil(h / d);
    const occ = new Int32Array(cols * rows);
    const ang = (x, y) => noise(x / (300 * p.echelle), y / (300 * p.echelle)) * 2 * Math.PI * p.torsion + p.onde * Math.sin((y / h) * 4 * Math.PI);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 1; i <= p.lignes; i++) {
      let x = rng.range(m, w - m), y = rng.range(m, h - m);
      const pts = [];
      for (let st = 0; st < p.longueur; st++) {
        if (x < m || x > w - m || y < m || y > h - m) break;
        const ci = Math.floor(y / d) * cols + Math.floor(x / d);
        if (occ[ci] && occ[ci] !== i) break;
        occ[ci] = i;
        pts.push(x, y);
        const a = ang(x, y);
        x += Math.cos(a) * d * 0.5; y += Math.sin(a) * d * 0.5;
      }
      const wd = rng.pick([0.3, 0.55, 1]), col = G.col(rng.int(0, 4));
      if (pts.length < 6) continue;
      ctx.strokeStyle = col;
      ctx.lineWidth = d * p.epaisseur * wd;
      ctx.beginPath();
      for (let k = 0; k < pts.length; k += 2) ctx.lineTo(pts[k], pts[k + 1]);
      ctx.stroke();
    }
  },
};
