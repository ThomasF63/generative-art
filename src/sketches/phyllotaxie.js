export default {
  id: 'phyllotaxie',
  name: 'Phyllotaxie',
  equation: 'θₙ = n·α,  rₙ = c·√n   (α = 137,508° : angle d\'or)\ntaille sₙ = s₀·(n/N)^g,  couleur = n mod q',
  params: [
    { k: 'angle', l: 'Angle α (°)', min: 130, max: 145, step: 0.01, v: 137.51 },
    { k: 'points', l: 'Points N', min: 30, max: 900, step: 10, v: 320 },
    { k: 'taille', l: 'Taille s₀', min: 0.2, max: 2.5, step: 0.05, v: 1.15 },
    { k: 'croissance', l: 'Croissance g', min: 0, max: 1.5, step: 0.05, v: 0.55 },
    { k: 'modulo', l: 'Modulo couleur q', min: 1, max: 21, step: 1, v: 5 },
    { k: 'forme', l: 'Forme (0 disque, 1 pétale, 2 demi-lune)', min: 0, max: 2, step: 1, v: 1 },
    { k: 'etendue', l: 'Étendue', min: 0.3, max: 1.3, step: 0.01, v: 0.88 },
  ],
  draw(G, p) {
    const { ctx, w, h, rng } = G;
    G.bg();
    const off = rng.int(0, 9), N = p.points, R = (Math.min(w, h) / 2) * p.etendue, c = R / Math.sqrt(N);
    const al = (p.angle * Math.PI) / 180;
    ctx.save();
    ctx.translate(w / 2, h / 2);
    for (let n = N; n >= 1; n--) {
      const th = n * al, r = c * Math.sqrt(n), s = c * p.taille * 1.6 * Math.pow(n / N, p.croissance) + 1;
      ctx.save();
      ctx.translate(Math.cos(th) * r, Math.sin(th) * r); ctx.rotate(th);
      const P = new Path2D();
      if (p.forme === 1) { P.moveTo(-s, 0); P.quadraticCurveTo(0, -s * 0.9, s * 1.2, 0); P.quadraticCurveTo(0, s * 0.9, -s, 0); }
      else if (p.forme === 2) { P.arc(0, 0, s, -Math.PI / 2, Math.PI / 2); P.closePath(); }
      else P.arc(0, 0, s * 0.8, 0, 2 * Math.PI);
      G.fill(P, G.col((n % p.modulo) + off), [-s, -s, 2.2 * s, 2 * s]);
      ctx.restore();
    }
    ctx.restore();
  },
};
