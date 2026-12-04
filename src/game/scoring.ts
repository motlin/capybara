import {BLOCK_STEPS} from "./constants.ts";
import type {Run} from "./state.ts";

/** How many hits each bubble blocks after landing n times: 5, 10, 20, 30, 40, 60, 80, then 20 more per landing. */
export const blocksForLevel = (n: number): number => BLOCK_STEPS[n] ?? 80 + 20 * (n - BLOCK_STEPS.length + 1);

export const blocksPerCheat = (run: Run): number => blocksForLevel(run.blockLevel);

export const score = (run: Run): number => run.dodged + run.blocked + run.bonus + run.stormDodged;

/** Swords grow a quarter bigger every 20 dodges, up to 3 times their size. */
export const sizeMul = (dodged: number): number => Math.min(3, 1 + Math.floor(dodged / 20) * 0.25);

export const speedMul = (dodged: number): number => Math.min(3.2, 1 + dodged * 0.015);

export const spawnInterval = (dodged: number): number => Math.max(0.3, 0.95 - dodged * 0.0085);

export const fmtTime = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
