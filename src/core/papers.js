// Textures de papier : photos Unsplash converties en cartes de relief en niveaux de gris
// (gris moyen 128 = aucun effet). Voir papiers/CREDITS.md.
export const PAPERS = [
  { id: 'aquarelle', name: 'Aquarelle' },
  { id: 'grain-fin', name: 'Grain fin' },
  { id: 'recycle', name: 'Recyclé' },
  { id: 'kraft-clair', name: 'Kraft clair' },
  { id: 'kraft-brun', name: 'Kraft brun' },
  { id: 'platre', name: 'Grain fort' },
];
const cache = {};

// Renvoie l'image si elle est déjà chargée, sinon lance le chargement et renvoie null.
export function paperImage(id, onReady) {
  if (!PAPERS.some((p) => p.id === id)) return null;
  let e = cache[id];
  if (!e) {
    e = cache[id] = { img: new Image(), ready: false, failed: false, cbs: [] };
    e.img.onload = () => { e.ready = true; e.cbs.splice(0).forEach((f) => f()); };
    e.img.onerror = () => { e.failed = true; e.cbs.splice(0).forEach((f) => f()); };
    e.img.src = `papiers/${id}.jpg`;
  }
  if (e.ready) return e.img;
  if (!e.failed && onReady) e.cbs.push(onReady);
  return null;
}
export const paperReady = (id) => new Promise((res) => { if (paperImage(id, res) || !cache[id] || cache[id].failed) res(); });
