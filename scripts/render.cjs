// Rendu hors écran en PNG avec Chromium (Playwright).
//   npm run render                          -> une planche de 6 graines par esquisse dans out/
//   npm run render -- '<JSON de réglages>'  -> une pièce en 2400 px de large
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const root = path.join(__dirname, '..');
  const out = path.join(root, 'out');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on('pageerror', (e) => { console.error('Erreur de page :', e.message); process.exitCode = 1; });
  await page.setContent('<!doctype html><meta charset="utf-8">' + fs.readFileSync(path.join(root, 'dist/atelier.html'), 'utf8'));
  await page.waitForFunction(() => window.atelier);
  const save = async (file, expr, arg) => {
    const url = await page.evaluate(expr, arg);
    fs.writeFileSync(path.join(out, file), Buffer.from(url.split(',')[1], 'base64'));
    console.log('out/' + file);
  };
  const arg = process.argv[2];
  if (arg) {
    const st = JSON.parse(arg);
    await save(`${st.sketch}-${st.seed}.png`, (s) => {
      const c = document.createElement('canvas');
      window.atelier.render(c, { ...window.atelier.defaultState(), ...s }, 2400);
      return c.toDataURL('image/png');
    }, st);
  } else {
    const ids = await page.evaluate(() => window.atelier.sketches);
    for (const id of ids) {
      await save(`planche-${id}.png`, (sketch) => {
        const A = window.atelier, pals = A.palettes, cols = 3, rows = 2, tw = 480, th = 600, g = 24;
        const sheet = document.createElement('canvas');
        sheet.width = cols * tw + (cols + 1) * g; sheet.height = rows * th + (rows + 1) * g;
        const x = sheet.getContext('2d');
        x.fillStyle = '#E3E6E1'; x.fillRect(0, 0, sheet.width, sheet.height);
        for (let i = 0; i < cols * rows; i++) {
          const c = document.createElement('canvas');
          A.render(c, { ...A.defaultState(), sketch, seed: 11 + i * 37, palette: pals[i % pals.length] }, tw);
          x.drawImage(c, g + (i % cols) * (tw + g), g + Math.floor(i / cols) * (th + g));
        }
        return sheet.toDataURL('image/png');
      }, id);
    }
  }
  await browser.close();
})();
