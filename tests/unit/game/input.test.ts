import {expect, test} from "vite-plus/test";
import {keyDown, keyUp, leave} from "../../../src/game/input.ts";
import {tick} from "../../../src/game/rules.ts";
import {newGame} from "../../../src/game/state.ts";
import {playing, recorder} from "./fakes.ts";

test("space starts a run, and two quick presses during it put up the bubble shield", () =>
{
	const {fx, log, at} = recorder();
	const g = newGame(
		{
			score: 0,
			time: 0,
		},
	);
	const press = (ms: number, repeat = false): void =>
	{
		at(ms);
		keyDown(g, fx, " ", repeat);
	};
	press(0);
	// Too soon after the start to count, then one press, then a second within 350ms, then a held key repeating.
	press(300);
	press(500);
	press(700);
	press(800, true);
	expect(
		{
			mode: g.mode,
			startedAt: g.startedAt,
			cheats: g.cheats,
			shieldHits: g.shieldHits,
			lastSpace: g.lastSpace,
			log,
		},
	).toStrictEqual(
		{
			mode: "play",
			startedAt: 0,
			cheats: 4,
			shieldHits: 5,
			lastSpace: 0,
			log: ["show null", "sound start", "toast BUBBLE SHIELD! #7ff3ff", "sound shield"],
		},
	);
});

test("held arrow keys run the capybara, and a pause freezes it, the clock and the run until P resumes", () =>
{
	const {fx, log} = recorder();
	const g = playing();
	const snapshot = (): unknown => (
	{
		mode: g.mode,
		x: g.capy.x,
		face: g.capy.face,
		elapsed: g.elapsed,
		time: g.time,
	});
	const snapshots: unknown[] = [];
	keyDown(g, fx, "arrowleft", false);
	tick(g, fx, 0.25);
	snapshots.push(snapshot());
	keyDown(g, fx, "p", false);
	tick(g, fx, 0.25);
	snapshots.push(snapshot());
	keyDown(g, fx, "p", false);
	keyUp(g, "arrowleft");
	keyDown(g, fx, "arrowright", false);
	tick(g, fx, 0.25);
	snapshots.push(snapshot());
	leave(g, fx);
	expect(
		{
			snapshots,
			mode: g.mode,
			keys: g.keys,
			log,
		},
	).toStrictEqual(
		{
			snapshots: [
				{
					mode: "play",
					x: 63.75,
					face: -1,
					elapsed: 0.25,
					time: 0.25,
				},
				{
					mode: "paused",
					x: 63.75,
					face: -1,
					elapsed: 0.25,
					time: 0.25,
				},
				{
					mode: "play",
					x: 90,
					face: 1,
					elapsed: 0.5,
					time: 0.5,
				},
			],
			mode: "paused",
			keys:
			{
				arrowleft: false,
				arrowright: false,
			},
			log: ["show paused", "show null", "show paused"],
		},
	);
});

test("the game over screen ignores a restart for 900ms, so a player still mashing keys sees the score", () =>
{
	const {fx, log, at} = recorder();
	const g = playing(
		{
			mode: "over",
			overAt: 1000,
			dodged: 12,
		},
	);
	at(1900);
	keyDown(g, fx, "enter", false);
	const waited =
	{
		mode: g.mode,
		dodged: g.dodged,
	};
	at(1901);
	keyDown(g, fx, " ", false);
	expect(
		{
			waited,
			mode: g.mode,
			dodged: g.dodged,
			startedAt: g.startedAt,
			log,
		},
	).toStrictEqual(
		{
			waited:
			{
				mode: "over",
				dodged: 12,
			},
			mode: "play",
			dodged: 0,
			startedAt: 1901,
			log: ["show null", "sound start"],
		},
	);
});
