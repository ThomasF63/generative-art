export default {
  id: 'superformule',
  name: 'Superformule',
  equation: 'r(φ) = ( |cos(mφ/4)|^n₂ + |sin(mφ/4)|^n₃ )^(−1/n₁)\ncouche i : échelle (1 − i/L)^0.9, rotation i·τ',
  params: [
    { k: 'm', l: 'Symétrie m', min: 1, max: 16, step: 1, v: 6 },
    { k: 'n1', l: 'n₁ (rondeur)', min: 0.2, max: 10, step: 0.1, v: 1.6 },
    { k: 'n2', l: 'n₂', min: 0.2, max: 10, step: 0.1, v: 2.4 },
    { k: 'n3', l: 'n₃', min: 0.2, max: 10, step: 0.1, v: 2.4 },
    { k: 'couches', l: 'Couches L', min: 1, max: 16, step: 1, v: 7 },
    { k: 'torsion', l: 'Torsion τ (°)', min: 0, max: 45, step: 0.5, v: 6 },
    { k: 'taille', l: 'Taille', min: 0.3, max: 1.2, step: 0.01, v: 0.86 },
  ],
  draw(G, p) {
    const { ctx, w, h, rng } = G;
    G.bg(G.col(rng.int(0, 4) + 3) );
    const frame = new Path2D();
    const fm = w * 0.06;
    frame.rect(fm, fm, w - 2 * fm, h - 2 * fm);
    G.fill(frame, G.pal.bg, [fm, fm, w - 2 * fm, h - 2 * fm]);
    const N = 720, rs = [];
    let max = 0;
    for (let i = 0; i < N; i++) {
      const phi = (i / N) * 2 * Math.PI, a = (p.m * phi) / 4;
      const r = Math.pow(Math.pow(Math.abs(Math.cos(a)), p.n2) + Math.pow(Math.abs(Math.sin(a)), p.n3), -1 / p.n1);
      rs.push(Number.isFinite(r) ? r : 0);
      max = Math.max(max, rs[i]);
    }
    const R = (Math.min(w, h) / 2) * p.taille, off = rng.int(0, 9);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.beginPath(); ctx.rect(fm - w / 2, fm - h / 2, w - 2 * fm, h - 2 * fm); ctx.clip();
    ctx.rotate(-Math.PI / 2);
    for (let l = 0; l < p.couches; l++) {
      const sc = R * Math.pow(1 - l / p.couches, 0.9);
      const P = new Path2D();
      for (let i = 0; i < N; i++) {
        const phi = (i / N) * 2 * Math.PI, r = (rs[i] / max) * sc;
        P.lineTo(Math.cos(phi) * r, Math.sin(phi) * r);
      }
      P.closePath();
      G.fill(P, G.col(l + off), [-sc, -sc, 2 * sc, 2 * sc]);
      ctx.rotate((p.torsion * Math.PI) / 180);
    }
    ctx.restore();
  },
};
