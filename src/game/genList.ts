import { PokeAPI } from "../pokeapi";
import { STARTERS_BY_GEN } from "./starters";

export async function getStartersByGeneration(gen: number) {
  const ids = STARTERS_BY_GEN[gen] || [];
  const starters = [];
  for (const id of ids) {
    const data = await PokeAPI.pokemon(id);
    starters.push({ id, name: data.name });
  }
  return starters;
}