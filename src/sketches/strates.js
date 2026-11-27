export default {
  id: 'strates',
  name: 'Strates harmoniques',
  equation: 'yᵢ(x) = bᵢ + A·Σₖ₌₁ᴴ (1/k)·sin(k·f·x + φᵢₖ + i·δ)\nsoleil : anneaux de rayon rₖ = R·(1 − (1−c)·k/(n−1))',
  params: [
    { k: 'couches', l: 'Couches', min: 2, max: 14, step: 1, v: 7 },
    { k: 'amp', l: 'Amplitude A', min: 0, max: 0.15, step: 0.005, v: 0.05 },
    { k: 'freq', l: 'Fréquence f', min: 0.3, max: 6, step: 0.1, v: 1.4 },
    { k: 'harm', l: 'Harmoniques H', min: 1, max: 6, step: 1, v: 2 },
    { k: 'derive', l: 'Dérive de phase δ', min: 0, max: 3.14, step: 0.02, v: 0.7 },
    { k: 'horizon', l: 'Horizon', min: 0.15, max: 0.7, step: 0.01, v: 0.38 },
    { k: 'soleil', l: 'Soleil : taille', min: 0, max: 0.6, step: 0.01, v: 0.2 },
    { k: 'soleilX', l: 'Soleil : position horizontale', min: 0, max: 1, step: 0.01, v: 0.5 },
    { k: 'soleilY', l: 'Soleil : hauteur', min: 0, max: 1, step: 0.01, v: 0.7 },
    { k: 'anneaux', l: 'Soleil : anneaux', min: 1, max: 8, step: 1, v: 3 },
    { k: 'coeur', l: 'Soleil : taille du cœur', min: 0.05, max: 0.9, step: 0.01, v: 0.4 },
  ],
  draw(G, p) {
    const { w, h, rng } = G;
    G.bg();
    const off = rng.int(0, 9);
    rng(); rng(); // tirages conservés pour ne pas modifier les strates des graines existantes
    if (p.soleil > 0) {
      // hauteur 0 : centre du soleil sur l'horizon ; hauteur 1 : en haut de la page
      const r = w * p.soleil, cx = w * p.soleilX, cy = h * p.horizon * (1 - p.soleilY);
      for (let k = 0; k < p.anneaux; k++) {
        const rr = r * (1 - (1 - p.coeur) * (p.anneaux > 1 ? k / (p.anneaux - 1) : 0));
        const S = new Path2D(); S.arc(cx, cy, rr, 0, 2 * Math.PI);
        G.fill(S, G.col(off + 4 - k), [cx - rr, cy - rr, 2 * rr, 2 * rr]);
      }
    }
    const A = h * p.amp;
    for (let i = 0; i < p.couches; i++) {
      const base = h * (p.horizon + (1 - p.horizon) * (i / p.couches));
      const ph = Array.from({ length: p.harm }, () => rng.range(0, 2 * Math.PI));
      const P = new Path2D();
      P.moveTo(0, h);
      for (let x = 0; x <= w; x += 4) {
        let y = 0;
        for (let k = 1; k <= p.harm; k++) y += (1 / k) * Math.sin(k * p.freq * (x / w) * 2 * Math.PI + ph[k - 1] + i * p.derive);
        P.lineTo(x, base + A * y);
      }
      P.lineTo(w, h); P.closePath();
      G.fill(P, G.col(i + off), [0, base - 2 * A, w, h - base + 2 * A]);
    }
  },
};
