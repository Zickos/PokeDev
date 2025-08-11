import { isAllowedInGen } from "./generation";
import { randomInt } from "node:crypto";

/** Entrée de spawn minimaliste */
export type SpawnEntry = { species_id: number; weight: number; min_lvl: number; max_lvl: number };

/**
 * Construit un pool par défaut à partir d’une liste d’IDs autorisés pour la génération.
 * - pioche N espèces au hasard (sans doublons)
 * - poids uniformes (modifiable)
 * - niveaux 3–8 par défaut (modifiable)
 */
export function buildDefaultPoolFromGen(genIds: number[], n = 20, minLvl = 3, maxLvl = 8): SpawnEntry[] {
  const ids = [...genIds];
  // mélange
  for (let i=ids.length-1; i>0; i--) { const j = Math.floor(Math.random()*(i+1)); [ids[i],ids[j]]=[ids[j],ids[i]]; }
  const chosen = ids.slice(0, Math.min(n, ids.length));
  return chosen.map(id => ({ species_id: id, weight: 10, min_lvl: minLvl, max_lvl: maxLvl }));
}

/** Tirage pondéré dans un pool */
export function weightedPick(pool: SpawnEntry): SpawnEntry;
export function weightedPick(pool: SpawnEntry[]): SpawnEntry;
export function weightedPick(pool: any): any {
  const arr = Array.isArray(pool) ? pool : [pool];
  const total = arr.reduce((a,b)=>a+b.weight,0);
  let r = Math.random()*total;
  for (const e of arr) { r -= e.weight; if (r <= 0) return e; }
  return arr[arr.length-1];
}

/** Tire une rencontre et un niveau dans les bornes de l’entrée choisie */
export function rollEncounter(pool: SpawnEntry[]): { species_id:number; level:number } {
  const e = weightedPick(pool);
  const level = randomInt(e.min_lvl, e.max_lvl + 1);
  return { species_id: e.species_id, level };
}

/** Filtre un pool (custom) pour ne garder que les espèces autorisées dans la génération */
export function filterPoolByGen(pool: SpawnEntry[], gen:number, allowedIds: Set<number>): SpawnEntry[] {
  return pool.filter(e => allowedIds.has(e.species_id));
}
