// src/game/capture.ts
import { PokeAPI } from "../pokeapi";

/** Multiplicateurs de balles (simplifiés) */
export const BALLS: Record<string, { label: string; multiplier?: number; auto?: boolean }> = {
  "poke-ball":   { label: "Poké Ball",   multiplier: 1.0 },
  "great-ball":  { label: "Super Ball",  multiplier: 1.5 },
  "ultra-ball":  { label: "Hyper Ball",  multiplier: 2.0 },
  "master-ball": { label: "Master Ball", auto: true },
};

/** Récupère capture_rate (0..255) */
export async function getCaptureRate(speciesId: number): Promise<number> {
  const sp = await PokeAPI.species(speciesId);
  const v = Number(sp.capture_rate ?? 45);
  return Math.max(0, Math.min(255, v));
}

/**
 * Calcule une proba (0..1) avec une courbe dure pour les légendaires :
 *   effective = capture_rate * ballMult * levelFactor * statusFactor * hpFactor
 *   p = clamp( (effective/255)^2.0 , 0.001, 0.95 )
 * - levelFactor: 1 -> ~0.5 quand level→100 (durcit un peu les hauts niveaux)
 * - statusFactor/hpFactor: gardés à 1 pour l’instant (on les branchera plus tard)
 */
export function computeCatchChance(args: {
  captureRate: number;
  ballKey: string;   // "poke-ball" | "great-ball" | "ultra-ball" | "master-ball"
  level: number;
  statusFactor?: number; // ex: Sommeil 1.5 (plus tard)
  hpFactor?: number;     // ex: (3*maxHP - 2*currentHP)/3*maxHP (plus tard)
}): number {
  const ball = BALLS[args.ballKey];
  if (!ball) return 0;
  if (ball.auto) return 1;

  const base = Math.max(0, Math.min(255, args.captureRate));
  const ballMult = ball.multiplier ?? 1;

  // Plus le niveau est haut, plus c'est dur (plancher 0.5)
  const level = Math.max(1, args.level | 0);
  const levelFactor = Math.max(0.5, 1 - (level - 1) / 120);

  const statusFactor = args.statusFactor ?? 1; // Sleep/Paralysis plus tard
  const hpFactor = args.hpFactor ?? 1;         // À brancher quand on aura des PV

  const effective = base * ballMult * levelFactor * statusFactor * hpFactor;
  const ratio = Math.max(0, Math.min(1, effective / 255));

  // Courbe (exposant 2.0) : rend les très petits ratios encore plus petits
  const p = Math.pow(ratio, 2.0);

  // bornes
  return Math.max(0.001, Math.min(0.95, p));
}
