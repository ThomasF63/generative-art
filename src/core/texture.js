import { mix } from './palettes.js';

// Texture locale : mouchetis et traînées de pinceau sec à l'intérieur d'une forme.
export function speckle(G, path, color, [x, y, bw, bh]) {
  const a = G.tex.pigment;
  if (a <= 0 || !color.startsWith('#')) return;
  const { ctx, trng: t } = G;
  const light = mix(color, '#ffffff', 0.55), dark = mix(color, '#000000', 0.45);
  const n = Math.min(5000, bw * bh * 0.012 * a);
  ctx.save();
  ctx.clip(path);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = t() < 0.5 ? light : dark;
    ctx.globalAlpha = 0.06 + 0.24 * t();
    const r = 0.6 + t() * 2;
    ctx.fillRect(x + t() * bw, y + t() * bh, r, r);
  }
  ctx.strokeStyle = light;
  ctx.lineCap = 'round';
  const streaks = Math.round(7 * a);
  for (let j = 0; j < streaks; j++) {
    ctx.globalAlpha = 0.05 + 0.06 * t();
    ctx.lineWidth = 2 + t() * 9;
    const yy = y + t() * bh;
    ctx.beginPath();
    ctx.moveTo(x + t() * bw * 0.4, yy);
    ctx.lineTo(x + bw * (0.6 + t() * 0.4), yy + (t() - 0.5) * 10);
    ctx.stroke();
  }
  ctx.restore();
}

// Texture globale : marbrure basse fréquence, fibres de papier, grain.
export function finish(canvas, tex, t, pal, paper) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const flipX = t() < 0.5, flipY = t() < 0.5;

  // Papier photographié : le relief (gris 128 = neutre) assombrit ou éclaircit l'image en « lumière dure »,
  // donc la couleur des aplats est conservée et le grain du papier se lit autant sur les fonds que sur les formes.
  if (paper && tex.relief > 0) {
    const sc = Math.max(W / paper.naturalWidth, H / paper.naturalHeight), dw = paper.naturalWidth * sc, dh = paper.naturalHeight * sc;
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
    ctx.globalCompositeOperation = 'hard-light';
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    // Deux passes au-delà de 1 pour un relief plus marqué.
    for (let a = tex.relief * 1.6; a > 0; a -= 1) { ctx.globalAlpha = Math.min(1, a); ctx.drawImage(paper, -dw / 2, -dh / 2, dw, dh); }
    ctx.restore();
  }

  if (tex.pigment > 0) {
    const m = document.createElement('canvas');
    m.width = 48; m.height = Math.max(8, Math.round(48 * H / W));
    const mc = m.getContext('2d');
    const id = mc.createImageData(m.width, m.height);
    for (let i = 0; i < id.data.length; i += 4) {
      const v = 90 + t() * 110;
      id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255;
    }
    mc.putImageData(id, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = 0.45 * tex.pigment;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(m, 0, 0, W, H);
    ctx.restore();
  }

  if (tex.fibres > 0) {
    const s = W / 1000;
    const n = Math.round(420 * tex.fibres);
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = t() * W, y = t() * H, len = (8 + t() * 34) * s, a = t() * Math.PI;
      ctx.strokeStyle = t() < 0.5 ? pal.ink : '#ffffff';
      ctx.globalAlpha = 0.04 + 0.09 * t();
      ctx.lineWidth = (0.4 + t() * 0.7) * s;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + (t() - 0.5) * 8 * s, y + Math.sin(a) * len * 0.5 + (t() - 0.5) * 8 * s, x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (tex.grain > 0) {
    const id = ctx.getImageData(0, 0, W, H);
    const d = id.data;
    const amp = 70 * tex.grain;
    let s = (Math.floor(t() * 4294967296) >>> 0) || 1;
    // Le grain garde la même taille apparente quelle que soit la définition : au-delà de
    // 1200 px de large, un grain couvre un bloc de plusieurs pixels.
    const b = Math.max(1, Math.round(W / 1200)), bw = Math.ceil(W / b), row = new Float32Array(bw);
    for (let y = 0; y < H; y++) {
      if (y % b === 0) for (let x = 0; x < bw; x++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; row[x] = ((s >>> 8) / 16777216 - 0.5) * amp; }
      let i = y * W * 4;
      for (let x = 0; x < W; x++, i += 4) { const n = row[(x / b) | 0]; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    }
    ctx.putImageData(id, 0, 0);
  }
}
