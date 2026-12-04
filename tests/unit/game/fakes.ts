import type {Effects} from "../../../src/game/effects.ts";
import {type Game, newGame, type Sword} from "../../../src/game/state.ts";

/** Effects that write everything the game does to a log, with a fixed random number and a clock the test sets. */
export function recorder(random = 0.5):
{
	fx: Effects;
	log: string[];
	at: (ms: number) => void;
}
{
	const log: string[] = [];
	let now = 0;
	return {
		log,
		at: (ms) =>
		{
			now = ms;
		},
		fx:
		{
			random: () => random,
			now: () => now,
			sound: (name) => log.push(`sound ${name}`),
			toast: (text, color) => log.push(`toast ${text} ${color}`),
			show: (screen) => log.push(`show ${screen}`),
			toggleMute: () => log.push("mute"),
			saveBest: (best) => log.push(`save ${JSON.stringify(best)}`),
		},
	};
}

/** A game in the middle of a run, with the capybara standing in the middle of the ground. */
export function playing(changes: Partial<Game> = {}): Game
{
	return {
		...newGame(
			{
				score: 0,
				time: 0,
			},
		),
		mode: "play",
		...changes,
	};
}

/** A plain sword standing still in the air, so only what the test changes moves it. */
export const sword = (changes: Partial<Sword>): Sword => (
{
	x: 0,
	baseX: 0,
	y: 0,
	vy: 0,
	vx: 0,
	type: "normal",
	sc: 1,
	ph: 0,
	stuck: 0,
	bounced: false,
	rot: 0,
	decor: false,
	storm: false,
	dead: false,
	...changes,
});
