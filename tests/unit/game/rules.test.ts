import {expect, test} from "vite-plus/test";
import {CAPY_Y} from "../../../src/game/constants.ts";
import {catchPU, throwBomb, update, updateSwords} from "../../../src/game/rules.ts";
import {playing, recorder, sword} from "./fakes.ts";

// The capybara starts at x 90 on the ground, where a sword's blade hits it between x 84 and 96 and y 214 and 222.

test("a sword that reaches the capybara costs a heart, and the next one passes while it blinks", () =>
{
	const {fx, log} = recorder();
	const second = sword(
		{
			x: 86,
			baseX: 86,
			y: 205,
		},
	);
	const g = playing(
		{
			swords: [
				sword(
					{
						x: 88,
						baseX: 88,
						y: 205,
					},
				),
				second,
			],
		},
	);
	updateSwords(g, fx, 0.25, 1, true);
	expect(
		{
			hearts: g.hearts,
			invuln: g.invuln,
			shake: g.shake,
			swords: g.swords,
			log,
		},
	).toStrictEqual(
		{
			hearts: 9,
			invuln: 1.2,
			shake: 0.3,
			swords: [second],
			log: ["sound hit"],
		},
	);
});

test("the bubble bounces swords away from the capybara until it pops", () =>
{
	const {fx, log} = recorder();
	const g = playing(
		{
			shieldHits: 2,
			swords: [
				sword(
					{
						x: 80,
						baseX: 80,
						y: 205,
					},
				),
				sword(
					{
						x: 95,
						baseX: 95,
						y: 205,
					},
				),
			],
		},
	);
	updateSwords(g, fx, 0.25, 1, true);
	expect(
		{
			hearts: g.hearts,
			shieldHits: g.shieldHits,
			blocked: g.blocked,
			swords: g.swords,
			log,
		},
	).toStrictEqual(
		{
			hearts: 10,
			shieldHits: 0,
			blocked: 2,
			swords: [
				sword(
					{
						x: 80,
						baseX: 80,
						y: 205,
						bounced: true,
						vy: -150,
						vx: -70,
					},
				),
				sword(
					{
						x: 95,
						baseX: 95,
						y: 205,
						bounced: true,
						vy: -150,
						vx: 70,
					},
				),
			],
			log: ["sound clang", "sound clang", "sound pop", "toast BUBBLE POPPED #7ff3ff"],
		},
	);
});

test("a sword that reaches the ground is a dodge, and dodges on the ground earn bombs and wings", () =>
{
	const {fx, log} = recorder();
	const g = playing(
		{
			bombProg: 19,
			flyProg: 29,
			swords: [
				sword(
					{
						x: 10,
						baseX: 10,
						y: 212,
					},
				),
			],
		},
	);
	updateSwords(g, fx, 0.25, 1, true);
	expect(
		{
			dodged: g.dodged,
			bombs: g.bombs,
			bombProg: g.bombProg,
			flyProg: g.flyProg,
			flights: g.flights,
			flyT: g.flyT,
			capy: g.capy,
			targetY: g.targetY,
			swords: g.swords,
			log,
		},
	).toStrictEqual(
		{
			dodged: 1,
			bombs: 1,
			bombProg: 0,
			flyProg: 0,
			flights: 1,
			flyT: 20,
			capy:
			{
				x: 90,
				y: CAPY_Y,
				face: 1,
				mode: "fly",
			},
			targetY: CAPY_Y - 70,
			swords: [
				sword(
					{
						x: 10,
						baseX: 10,
						y: 212,
						stuck: 0.7,
					},
				),
			],
			log: [
				"sound dodge",
				"toast BOMB READY! PRESS B #ffb347",
				"sound star",
				"toast WINGS! FLY THROUGH SWORDS! #ffe27a",
				"sound takeoff",
			],
		},
	);
});

test("losing the last heart ends the run, keeps the swords stuck in the ground and saves the record", () =>
{
	const {fx, log, at} = recorder();
	at(5000);
	const stuck = sword(
		{
			x: 30,
			baseX: 30,
			y: 212,
			stuck: 0.5,
		},
	);
	const g = playing(
		{
			hearts: 1,
			elapsed: 42,
			dodged: 7,
			bonus: 5,
			shieldHits: 0,
			best:
			{
				score: 10,
				time: 50,
			},
			swords: [
				stuck,
				sword(
					{
						x: 88,
						baseX: 88,
						y: 205,
					},
				),
			],
		},
	);
	updateSwords(g, fx, 0.25, 1, true);
	expect(
		{
			mode: g.mode,
			overAt: g.overAt,
			hearts: g.hearts,
			best: g.best,
			newBest: g.newBest,
			swords: g.swords,
			log,
		},
	).toStrictEqual(
		{
			mode: "over",
			overAt: 5000,
			hearts: 0,
			best:
			{
				score: 12,
				time: 50,
			},
			newBest: true,
			swords: [
				{
					...stuck,
					stuck: 0.25,
				},
			],
			log: ["sound hit", 'save {"score":12,"time":50}', "sound over", "show over"],
		},
	);
});

test("a storm starts at 25 dodges with a gap at the capybara, and a bomb clears every sword still to fall", () =>
{
	const {fx, log} = recorder();
	const g = playing(
		{
			dodged: 25,
			bombs: 1,
		},
	);
	update(g, fx, 0.25);
	const row = [2, 11, 20, 29, 38, 47, 56, 65, 110, 119, 128, 137, 146, 155, 164, 173];
	expect(g.storm).toStrictEqual(
		{
			total: 100,
			left: 100,
			rows: [row, row, row, row, row, row, [2, 11, 20, 29]],
			idx: 0,
			rowT: 2.4,
			interval: 36 / 65,
			speed: 65,
		},
	);
	throwBomb(g, fx);
	expect(
		{
			storm: g.storm,
			bombs: g.bombs,
			bombsUsed: g.bombsUsed,
			bonus: g.bonus,
			stormsDone: g.stormsDone,
			nextStormAt: g.nextStormAt,
			log,
		},
	).toStrictEqual(
		{
			storm: null,
			bombs: 0,
			bombsUsed: 1,
			bonus: 110,
			stormsDone: 1,
			nextStormAt: 60,
			log: [
				"toast SWORD STORM! 100 SWORDS! #ff6a8a",
				"sound storm",
				"sound boom",
				"toast BOOM! STORM GONE! +110 #7dff7a",
				"sound upgrade",
			],
		},
	);
});

test("fruit heals, slows time and refills bubbles, or scores once hearts and bubbles are full", () =>
{
	const {fx, log} = recorder();
	const g = playing(
		{
			hearts: 9,
			cheats: 4,
		},
	);
	for (const type of ["orange", "melon", "clock", "star", "melon", "star"] as const)
		catchPU(
			g,
			fx,
			{
				x: 50,
				y: 50,
				type,
				t: 0,
				dead: false,
			},
		);
	expect(
		{
			bonus: g.bonus,
			hearts: g.hearts,
			cheats: g.cheats,
			slowT: g.slowT,
			log,
		},
	).toStrictEqual(
		{
			bonus: 11,
			hearts: 10,
			cheats: 5,
			slowT: 5,
			log: [
				"toast +5 ORANGE! #ff9a3a",
				"sound coin",
				"toast +1 HEART #ff5a6a",
				"sound heart",
				"toast SLOW-MO! #ffd35a",
				"sound slow",
				"toast +1 BUBBLE #fff27a",
				"sound star",
				"toast HEARTS FULL! +3 #ff5a6a",
				"sound coin",
				"toast BUBBLES FULL! +3 #fff27a",
				"sound coin",
			],
		},
	);
});
