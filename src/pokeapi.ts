import axios from "axios";

const BASE = "https://pokeapi.co/api/v2";
const mem = new Map<string, { t:number; v:any }>();

async function api<T>(path: string, ttlMs = 60 * 60 * 1000): Promise<T> {
  const k = `poke:${path}`;
  const now = Date.now();
  const c = mem.get(k);
  if (c && now - c.t < ttlMs) return c.v;
  const { data } = await axios.get(`${BASE}${path}`);
  mem.set(k, { t: now, v: data });
  return data;
}

export const PokeAPI = {
  generation: (n: number) => api<{ pokemon_species: { name:string; url:string }[] }>(`/generation/${n}`),
  pokemon: (idOrName: string|number) => api<any>(`/pokemon/${idOrName}`, 6 * 60 * 60 * 1000),
  species: (idOrName: string|number) => api<any>(`/pokemon-species/${idOrName}`, 6 * 60 * 60 * 1000),
};


export async function getPokemon(idOrName: string | number) {
  return PokeAPI.pokemon(idOrName);
}

export async function getPokemonSpecies(idOrName: string | number) {
  return PokeAPI.species(idOrName);
}
