export default {
  id: 'tissage',
  name: 'Tissage',
  equation: 'le fil de chaîne i passe dessus le fil de trame j si\n(p·i + j) mod m < t      (toile : m=2, t=1 ; sergé : m=4, t=2)',
  params: [
    { k: 'fils', l: 'Fils de chaîne', min: 4, max: 44, step: 1, v: 16 },
    { k: 'm', l: 'Module m', min: 2, max: 10, step: 1, v: 4 },
    { k: 't', l: 'Seuil t', min: 1, max: 9, step: 1, v: 2 },
    { k: 'pas', l: 'Pas p', min: 1, max: 5, step: 1, v: 1 },
    { k: 'largeur', l: 'Largeur des fils', min: 0.3, max: 1, step: 0.02, v: 0.82 },
    { k: 'rayC', l: 'Rayures de chaîne (couleurs)', min: 1, max: 5, step: 1, v: 3 },
    { k: 'rayT', l: 'Rayures de trame (couleurs)', min: 1, max: 5, step: 1, v: 2 },
    { k: 'bande', l: 'Largeur des rayures (fils)', min: 1, max: 8, step: 1, v: 2 },
    { k: 'marge', l: 'Marge', min: 0, max: 0.2, step: 0.01, v: 0.08 },
  ],
  draw(G, p) {
    const { ctx, w, h, rng } = G;
    G.bg();
    const off = rng.int(0, 9), m = w * p.marge, s = (w - 2 * m) / p.fils, rows = Math.max(1, Math.floor((h - 2 * m) / s));
    const y0 = (h - rows * s) / 2, t = s * p.largeur, g = (s - t) / 2;
    const cC = (i) => G.col(off + (Math.floor(i / p.bande) % p.rayC));
    const cT = (j) => G.col(off + p.rayC + (Math.floor(j / p.bande) % p.rayT));
    const seg = (x, y, ww, hh, col) => { const P = new Path2D(); P.rect(x, y, ww, hh); G.fill(P, col, [x, y, ww, hh]); };
    const edge = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
    ctx.strokeStyle = G.pal.ink; ctx.lineWidth = Math.max(0.6, s * 0.035);
    for (let j = 0; j < rows; j++) for (let i = 0; i < p.fils; i++) {
      const x = m + i * s, y = y0 + j * s, over = ((p.pas * i + j) % p.m) < p.t;
      const warp = () => seg(x + g, y, t, s, cC(i)), weft = () => seg(x, y + g, s, t, cT(j));
      if (over) { weft(); warp(); } else { warp(); weft(); }
      ctx.globalAlpha = 0.28;
      if (over) { edge(x + g, y, x + g, y + s); edge(x + g + t, y, x + g + t, y + s); }
      else { edge(x, y + g, x + s, y + g); edge(x, y + g + t, x + s, y + g + t); }
      ctx.globalAlpha = 1;
    }
  },
};
