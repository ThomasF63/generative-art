import arches from './arches.js';
import truchet from './truchet.js';
import strates from './strates.js';
import superformule from './superformule.js';
import phyllotaxie from './phyllotaxie.js';
import flux from './flux.js';
import harmonographe from './harmonographe.js';

// Pour ajouter une esquisse : créer un fichier exportant { id, name, equation, params, draw } et l'ajouter ici.
export const SKETCHES = [arches, truchet, strates, superformule, phyllotaxie, flux, harmonographe];
export const byId = Object.fromEntries(SKETCHES.map((s) => [s.id, s]));
