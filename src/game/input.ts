import type {Effects} from "./effects.ts";
import {activateCheat, flying, startGame, togglePause, throwBomb} from "./rules.ts";
import type {Game} from "./state.ts";

// What each control does, apart from the DOM events that carry it, so tests can play the game by key and tap.

/** A run that has just started ignores the shield for a moment, so the space that started it can't double as a tap. */
const START_GRACE = 400;
/** The game over screen ignores restarts for a moment, so a player still mashing keys sees the score. */
const OVER_GRACE = 900;
const DOUBLE_SPACE = 350;
const DOUBLE_TAP = 320;
const TAP_SLOP = 60;

/** Keys whose browser default (scrolling) the game suppresses. */
export const GAME_KEYS = [" ", "spacebar", "arrowleft", "arrowright", "arrowup", "arrowdown"];

const restartReady = (g: Game, fx: Effects): boolean => fx.now() - g.overAt > OVER_GRACE;

/** Space starts, restarts and resumes; during a run, two presses in a row put up the bubble shield. */
function pressSpace(g: Game, fx: Effects): void
{
	const now = fx.now();
	if (g.mode === "title") startGame(g, fx);
	else if (g.mode === "over")
	{
		if (restartReady(g, fx)) startGame(g, fx);
	}
	else if (g.mode === "paused") togglePause(g, fx);
	else if (now - g.startedAt < START_GRACE) return;
	else if (now - g.lastSpace < DOUBLE_SPACE)
	{
		activateCheat(g, fx);
		g.lastSpace = 0;
	}
	else g.lastSpace = now;
}

/** A key went down. The key is KeyboardEvent.key in lower case. */
export function keyDown(g: Game, fx: Effects, key: string, repeat: boolean): void
{
	if (key === " " || key === "spacebar")
	{
		if (!repeat) pressSpace(g, fx);
		return;
	}
	if (key === "enter")
	{
		if (g.mode === "title" || (g.mode === "over" && restartReady(g, fx))) startGame(g, fx);
		else if (g.mode === "paused") togglePause(g, fx);
		return;
	}
	if (key === "p" || key === "escape")
	{
		togglePause(g, fx);
		return;
	}
	if (key === "m")
	{
		fx.toggleMute();
		return;
	}
	if (key === "b")
	{
		if (!repeat) throwBomb(g, fx);
		return;
	}
	g.keys[key] = true;
	if (["arrowleft", "arrowright", "a", "d"].includes(key)) g.targetX = null;
	if (["arrowup", "arrowdown", "w", "s"].includes(key)) g.targetY = null;
}

export function keyUp(g: Game, key: string): void
{
	g.keys[key] = false;
}

/** The pointer moved to (x, y) on the playfield: the capybara heads there, up and down too while it flies. */
export function pointTo(g: Game, x: number, y: number): void
{
	if (g.mode !== "play") return;
	g.targetX = x;
	if (flying(g)) g.targetY = y;
}

/** A click starts, restarts and resumes. */
export function click(g: Game, fx: Effects): void
{
	if (g.mode === "title") startGame(g, fx);
	else if (g.mode === "over" && restartReady(g, fx)) startGame(g, fx);
	else if (g.mode === "paused") togglePause(g, fx);
}

export function doubleClick(g: Game, fx: Effects): void
{
	if (g.mode === "play" && fx.now() - g.startedAt > START_GRACE) activateCheat(g, fx);
}

/**
 * A finger touched the screen at (clientX, clientY), which is (x, y) on the playfield. It starts, restarts and resumes
 * like a click; during a run it steers, and a second tap near the first puts up the bubble shield.
 */
export function touch(g: Game, fx: Effects, clientX: number, clientY: number, x: number, y: number): void
{
	const now = fx.now();
	if (g.mode !== "play")
	{
		click(g, fx);
		return;
	}
	pointTo(g, x, y);
	const tap = g.lastTap;
	if (
		now - g.startedAt > START_GRACE &&
		now - tap.t < DOUBLE_TAP &&
		Math.abs(clientX - tap.x) < TAP_SLOP &&
		Math.abs(clientY - tap.y) < TAP_SLOP
	)
	{
		activateCheat(g, fx);
		tap.t = 0;
	}
	else
		g.lastTap =
		{
			t: now,
			x: clientX,
			y: clientY,
		};
}

/** The page lost focus or went out of sight: a run pauses, and held keys let go. */
export function leave(g: Game, fx: Effects): void
{
	if (g.mode === "play") togglePause(g, fx);
	for (const key of Object.keys(g.keys)) g.keys[key] = false;
}
