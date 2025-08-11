import { PokeAPI } from "../pokeapi";

// Mappe le nom du channel "zone-xxx" à un numéro de génération
export function channelToGen(channelName: string): number | null {
  const n = channelName.toLowerCase();
  if (n.startsWith("zone-kanto")) return 1;
  if (n.startsWith("zone-johto")) return 2;
  if (n.startsWith("zone-hoenn")) return 3;
  if (n.startsWith("zone-sinnoh")) return 4;
  if (n.startsWith("zone-unys") || n.startsWith("zone-unova")) return 5;
  if (n.startsWith("zone-kalos")) return 6;
  if (n.startsWith("zone-alola")) return 7;
  if (n.startsWith("zone-galar")) return 8;
  // Hisui n'a pas de génération propre; on l’assimile à 8 (forms 8G)
  if (n.startsWith("zone-hisui")) return 8;
  if (n.startsWith("zone-paldea")) return 9;
  return null;
}

// cache: gen -> Set(ids)
const genSpecies = new Map<number, Set<number>>();

// À appeler au démarrage (pour les gen utilisées)
export async function preloadGen(gen: number) {
  if (genSpecies.has(gen)) return;
  const data = await PokeAPI.generation(gen);
  const set = new Set<number>();
  for (const sp of data.pokemon_species) {
    const id = Number(sp.url.split("/").slice(-2)[0]); // .../pokemon-species/25/
    set.add(id);
  }
  genSpecies.set(gen, set);
}

export function isAllowedInGen(gen: number, speciesId: number) {
  return genSpecies.get(gen)?.has(speciesId) ?? false;
}
