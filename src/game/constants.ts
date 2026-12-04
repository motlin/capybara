// The playfield is a 180 by 240 pixel canvas, scaled up by whole or half steps to fit the window.
export const W = 180;
export const H = 240;
export const GROUND = 222;
export const CAPY_Y = GROUND - 11;

export const MAX_HEARTS = 10;
export const MAX_CHEATS = 5;

// Every FLY_EVERY dodges on the ground grows wings for FLY_TIME seconds.
export const FLY_EVERY = 30;
export const FLY_TIME = 20;
export const FLY_MIN_Y = 28;

// How many hits each bubble blocks after each landing.
export const BLOCK_STEPS = [5, 10, 20, 30, 40, 60, 80];

export const STORM_FIRST = 25;
export const STORM_EVERY = 35;
export const STORM_MAX = 500;

export const BOMB_EVERY = 20;
export const MAX_BOMBS = 3;

// The record survives between visits under this key, which the original artifact used too.
export const BEST_KEY = "capyRunRunBest";
