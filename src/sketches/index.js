import arches from './arches.js';
import truchet from './truchet.js';
import strates from './strates.js';
import superformule from './superformule.js';
import phyllotaxie from './phyllotaxie.js';
import flux from './flux.js';
import harmonographe from './harmonographe.js';
import rosace from './rosace.js';
import lunaisons from './lunaisons.js';
import courtepointe from './courtepointe.js';
import decoupages from './decoupages.js';
import tissage from './tissage.js';
import ecailles from './ecailles.js';
import agregats from './agregats.js';
import horizons from './horizons.js';

// Pour ajouter une esquisse : créer un fichier exportant { id, name, equation, params, draw } et l'ajouter ici.
export const SKETCHES = [arches, truchet, strates, superformule, phyllotaxie, flux, harmonographe, rosace, lunaisons, courtepointe, decoupages, tissage, ecailles, agregats, horizons];
export const byId = Object.fromEntries(SKETCHES.map((s) => [s.id, s]));
