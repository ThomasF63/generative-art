export default {
  id: 'harmonographe',
  name: 'Harmonographe',
  equation: 'x(t) = e^(−d·t)·[ sin(a·t + φ) + ½·sin((b+ε)·t) ]\ny(t) = e^(−d·t)·[ sin(b·t) + ½·sin((a+ε)·t + φ) ]',
  params: [
    { k: 'a', l: 'Fréquence a', min: 1, max: 8, step: 1, v: 3 },
    { k: 'b', l: 'Fréquence b', min: 1, max: 8, step: 1, v: 2 },
    { k: 'eps', l: 'Désaccord ε', min: 0, max: 0.06, step: 0.001, v: 0.012 },
    { k: 'phase', l: 'Phase φ', min: 0, max: 3.14, step: 0.02, v: 1.2 },
    { k: 'd', l: 'Amortissement d', min: 0, max: 0.02, step: 0.0005, v: 0.004 },
    { k: 'tours', l: 'Tours', min: 5, max: 150, step: 1, v: 60 },
    { k: 'trait', l: 'Épaisseur du trait', min: 0.5, max: 8, step: 0.1, v: 2.2 },
  ],
  draw(G, p) {
    const { ctx, w, h, rng } = G;
    G.bg();
    const off = rng.int(0, 9), R = Math.min(w, h) * 0.42;
    const D = new Path2D();
    D.moveTo(w / 2 - R, h * 0.94); D.lineTo(w / 2 - R, h / 2); D.arc(w / 2, h / 2, R, Math.PI, 0); D.lineTo(w / 2 + R, h * 0.94); D.closePath();
    G.fill(D, G.col(off), [w / 2 - R, h / 2 - R, 2 * R, R + h * 0.44]);
    const T = p.tours * 2 * Math.PI, N = Math.round(p.tours * 140), bands = 4;
    const pt = (t) => {
      const e = Math.exp(-p.d * t);
      return [
        w / 2 + (R * 0.9 * e * (Math.sin(p.a * t + p.phase) + 0.5 * Math.sin((p.b + p.eps) * t))) / 1.5,
        h / 2 + (R * 0.9 * e * (Math.sin(p.b * t) + 0.5 * Math.sin((p.a + p.eps) * t + p.phase))) / 1.5,
      ];
    };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let b = 0; b < bands; b++) {
      ctx.strokeStyle = G.col(off + 1 + b);
      ctx.lineWidth = p.trait * (1 - b * 0.15);
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      const i0 = Math.floor((b / bands) * N), i1 = Math.floor(((b + 1) / bands) * N);
      for (let i = i0; i <= i1; i++) { const [x, y] = pt((i / N) * T); ctx.lineTo(x, y); }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },
};
