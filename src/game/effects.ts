import type {Best} from "./state.ts";

export type Sound =
	| "dodge"
	| "hit"
	| "clang"
	| "pop"
	| "shield"
	| "coin"
	| "heart"
	| "slow"
	| "star"
	| "over"
	| "start"
	| "nope"
	| "takeoff"
	| "land"
	| "upgrade"
	| "flyWarn"
	| "storm"
	| "boom"
	| "row";

export type Screen = "title" | "paused" | "over" | null;

/** What the rules need from the world outside the game state, so tests can hand them fakes. */
export type Effects =
{
	random: () => number;
	/** Milliseconds, like performance.now(). */
	now: () => number;
	sound: (name: Sound) => void;
	toast: (text: string, color: string) => void;
	/** Shows a screen over the playfield, or hides it for null. */
	show: (screen: Screen) => void;
	toggleMute: () => void;
	saveBest: (best: Best) => void;
};
