// Assemble une page autonome (dist/atelier.html) : CSS et JS en ligne, sans dépendance à l'exécution.
const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');

const root = path.join(__dirname, '..');
const js = esbuild.buildSync({ entryPoints: [path.join(root, 'src/main.js')], bundle: true, format: 'iife', minify: false, write: false })
  .outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const css = fs.readFileSync(path.join(root, 'src/style.css'), 'utf8');
const html = `<title>Atelier génératif</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500&family=JetBrains+Mono&family=Space+Grotesk:wght@500;600&display=swap">
<style>
${css}</style>
<div id="app"></div>
<script>
${js}</script>
`;
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/atelier.html'), html);
fs.cpSync(path.join(root, 'papiers'), path.join(root, 'dist/papiers'), { recursive: true });
console.log('dist/atelier.html', (html.length / 1024).toFixed(1) + ' Ko');
