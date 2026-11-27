# Atelier génératif

Art génératif paramétrable : des équations simples, une graine aléatoire, une palette et une couche de texture (pigment, grain, fibres de papier). Style visé : géométrique, abstrait, coloré, façon affiche sérigraphiée.

## Utilisation

```bash
npm install
npm run dev      # puis ouvrir http://localhost:5173
npm run build    # page autonome dans dist/atelier.html
npm run render   # planches PNG de chaque esquisse dans out/
npm run render -- '{"sketch":"strates","seed":42,"palette":"majorelle"}'   # une pièce en 2400 px
```

Le dernier argument accepte le bloc « Réglages » copié depuis l'interface.

## Papier

La texture vient de photos de papier (dossier `papiers/`, crédits dans `papiers/CREDITS.md`) appliquées en « lumière dure » sur l'image. Les anciennes textures synthétiques (mouchetis, grain, fibres) restent disponibles mais sont à zéro par défaut.

## Esquisses

| Fichier | Principe |
| --- | --- |
| `arches.js` | Grille de motifs : arches concentriques, soleils, demi-lunes, feuilles |
| `truchet.js` | Pavage de tuiles tournées par quarts de tour, avec subdivision récursive |
| `strates.js` | Bandes empilées, chacune une somme d'harmoniques sinusoïdales |
| `superformule.js` | Superformule de Gielis en couches concentriques |
| `phyllotaxie.js` | Spirale de Vogel (angle d'or) |
| `flux.js` | Lignes intégrées dans un champ d'angles issu d'un bruit de Perlin |
| `harmonographe.js` | Deux oscillations amorties par axe |
| `rosace.js` | Couronnes de pétales décalées d'une fraction de pas |
| `lunaisons.js` | Phases de lune en grille ou en cercle |
| `courtepointe.js` | Patchwork de carrés, demi-carrés et sabliers, avec symétries |
| `decoupages.js` | Formes organiques en coordonnées polaires sur panneaux colorés |
| `tissage.js` | Armures textiles (toile, sergé) définies par une règle modulo |
| `ecailles.js` | Cercles concentriques qui se chevauchent en rangées décalées |
| `agregats.js` | Champ de disques sans contact, à distribution de tailles réglable (repris de `ekodama-animated-backgrounds`) |
| `horizons.js` | Profil de sol : horizons ondulés et orientables, chacun rempli d'agrégats qui changent avec la profondeur |

## Ajouter une esquisse

Créer `src/sketches/nom.js` qui exporte `{ id, name, equation, params, draw(G, p) }`, puis l'ajouter à `src/sketches/index.js`. Les curseurs et la vue Variations sont générés à partir de `params`.

`G` fournit : `ctx`, `w`, `h` (unités logiques, largeur 1000), `rng` (aléatoire à graine), `noise(x, y)`, `pal`, `col(i)`, `bg()`, et `fill(path, couleur, [x, y, l, h])` qui remplit une forme et y ajoute la texture de pigment.
