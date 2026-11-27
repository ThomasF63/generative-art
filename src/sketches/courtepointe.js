export default {
  id: 'courtepointe',
  name: 'Courtepointe',
  equation: 'bloc ∈ {carré, demi-carré ◣ ×4 rotations, sablier}\nsymétrie : (x, y) → (±x, ±y) autour du centre',
  params: [
    { k: 'blocs', l: 'Blocs par quadrant', min: 1, max: 9, step: 1, v: 3 },
    { k: 'sym', l: 'Symétrie (0 aucune, 1 miroir, 2 double)', min: 0, max: 2, step: 1, v: 2 },
    { k: 'tri', l: 'Part de demi-carrés', min: 0, max: 1, step: 0.05, v: 0.6 },
    { k: 'sablier', l: 'Part de sabliers', min: 0, max: 1, step: 0.05, v: 0.2 },
    { k: 'couleurs', l: 'Nombre de couleurs', min: 2, max: 5, step: 1, v: 4 },
    { k: 'fond', l: 'Part de fond', min: 0, max: 0.8, step: 0.05, v: 0.3 },
    { k: 'joint', l: 'Joint', min: 0, max: 0.12, step: 0.005, v: 0.02 },
    { k: 'marge', l: 'Marge', min: 0.02, max: 0.2, step: 0.01, v: 0.08 },
  ],
  draw(G, p) {
    const { ctx, w, h, rng } = G;
    G.bg();
    const off = rng.int(0, 9), m = w * p.marge, n = p.blocs, s = (w - 2 * m) / (2 * n);
    const rows = Math.max(1, Math.floor((h - 2 * m) / (2 * s)));
    const color = () => (rng.chance(p.fond) ? G.pal.bg : G.col(off + rng.int(0, p.couleurs - 1)));
    const cell = () => {
      const u = rng();
      return { t: u < p.sablier ? 2 : u < p.sablier + p.tri ? 1 : 0, rot: rng.int(0, 3), a: color(), b: color() };
    };
    const grid = (cols, rws) => Array.from({ length: cols * rws }, cell);
    const quad = grid(n, rows), others = [grid(n, rows), grid(n, rows), grid(n, rows)];
    const g = s * p.joint, q = s - 2 * g;
    const tri = (pts, col) => { const P = new Path2D(); P.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) P.lineTo(pts[i], pts[i + 1]); P.closePath(); G.fill(P, col, [0, 0, q, q]); };
    const drawCells = (cells) => {
      for (let r = 0; r < rows; r++) for (let c = 0; c < n; c++) {
        const d = cells[r * n + c];
        ctx.save();
        ctx.translate(c * s + s / 2, r * s + s / 2); ctx.rotate(d.rot * Math.PI / 2); ctx.translate(-q / 2, -q / 2);
        if (d.t === 0) tri([0, 0, q, 0, q, q, 0, q], d.a);
        else if (d.t === 1) { tri([0, 0, q, 0, 0, q], d.a); tri([q, 0, q, q, 0, q], d.b); }
        else { tri([0, 0, q, 0, q / 2, q / 2], d.a); tri([0, q, q, q, q / 2, q / 2], d.a); tri([0, 0, 0, q, q / 2, q / 2], d.b); tri([q, 0, q, q, q / 2, q / 2], d.b); }
        ctx.restore();
      }
    };
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([sx, sy], i) => {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      if (p.sym === 2) { ctx.scale(sx, sy); drawCells(quad); }
      else if (p.sym === 1) { ctx.scale(sx, 1); if (sy === -1) ctx.translate(0, -rows * s); drawCells(sy === 1 ? quad : others[0]); }
      else { ctx.translate(sx === -1 ? -n * s : 0, sy === -1 ? -rows * s : 0); drawCells(i === 0 ? quad : others[i - 1]); }
      ctx.restore();
    });
  },
};
