import {expect, test} from "vite-plus/test";
import {loadBest, saveBest} from "../../../src/game/best.ts";
import {bladeRect, capyRect, hitRect} from "../../../src/game/collision.ts";
import {blocksForLevel, fmtTime, score, sizeMul, spawnInterval, speedMul} from "../../../src/game/scoring.ts";
import {bombButton, screenHtml, topbar} from "../../../src/game/screens.ts";
import {playing, sword} from "./fakes.ts";

test("swords get bigger, faster and more frequent with every dodge, up to a limit, and bubbles block more per landing", () =>
{
	expect(
		{
			blocks: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(blocksForLevel),
			size: [0, 19, 20, 40, 160, 400].map(sizeMul),
			speed: [0, 200].map(speedMul),
			interval: [0, 100].map(spawnInterval),
			time: [0, 59.9, 61, 3600].map(fmtTime),
			score: score(
				playing(
					{
						dodged: 1,
						blocked: 20,
						bonus: 300,
						stormDodged: 4000,
					},
				),
			),
		},
	).toStrictEqual(
		{
			blocks: [5, 10, 20, 30, 40, 60, 80, 100, 120, 140],
			size: [1, 1, 1.25, 1.5, 3, 3],
			speed: [1, 3.2],
			interval: [0.95, 0.3],
			time: ["0:00", "0:59", "1:01", "60:00"],
			score: 4321,
		},
	);
});

test("a sword's blade hits the capybara's back, the whole bubble, or the whole flying capybara, and touching is not hitting", () =>
{
	const capy =
	{
		x: 90,
		y: 211,
		face: 1,
		mode: "ground" as const,
	};
	expect(
		{
			ground: capyRect(capy, false),
			bubble: capyRect(capy, true),
			flying: capyRect(
				{
					...capy,
					mode: "fly",
				},
				true,
			),
			blade: bladeRect(
				sword(
					{
						x: 10,
						y: 20,
						sc: 2,
					},
				),
			),
			overlap: hitRect(
				{
					l: 0,
					r: 10,
					t: 0,
					b: 10,
				},
				{
					l: 9,
					r: 20,
					t: 9,
					b: 20,
				},
			),
			touch: hitRect(
				{
					l: 0,
					r: 10,
					t: 0,
					b: 10,
				},
				{
					l: 10,
					r: 20,
					t: 0,
					b: 10,
				},
			),
		},
	).toStrictEqual(
		{
			ground:
			{
				l: 84,
				r: 96,
				t: 214,
				b: 222,
			},
			bubble:
			{
				l: 78,
				r: 102,
				t: 203,
				b: 223,
			},
			flying:
			{
				l: 81,
				r: 99,
				t: 207,
				b: 222,
			},
			blade:
			{
				l: 12,
				r: 18,
				t: 28,
				b: 46,
			},
			overlap: true,
			touch: false,
		},
	);
});

test("the record loads from capyRunRunBest, falling back to zeros, and saves back to it", () =>
{
	const writes: [string, string][] = [];
	const store = (value: string | null): Pick<Storage, "getItem" | "setItem"> => (
	{
		getItem: (key) => (key === "capyRunRunBest" ? value : null),
		setItem: (key, saved) =>
		{
			writes.push([key, saved]);
		},
	});
	const blocked: Pick<Storage, "getItem" | "setItem"> =
	{
		getItem: () =>
		{
			throw new DOMException("denied", "SecurityError");
		},
		setItem: () =>
		{
			throw new DOMException("full", "QuotaExceededError");
		},
	};
	const loaded = [null, '{"score":12,"time":34.5}', '{"score":12}', '{"score":"12"}', "not json"].map((value) =>
		loadBest(store(value)),
	);
	saveBest(
		store(null),
		{
			score: 3,
			time: 4,
		},
	);
	saveBest(
		blocked,
		{
			score: 3,
			time: 4,
		},
	);
	expect(
		{
			loaded,
			blocked: loadBest(blocked),
			writes,
		},
	).toStrictEqual(
		{
			loaded: [
				{
					score: 0,
					time: 0,
				},
				{
					score: 12,
					time: 34.5,
				},
				{
					score: 12,
					time: 0,
				},
				{
					score: 0,
					time: 0,
				},
				{
					score: 0,
					time: 0,
				},
			],
			blocked:
			{
				score: 0,
				time: 0,
			},
			writes: [["capyRunRunBest", '{"score":3,"time":4}']],
		},
	);
});

test("the bar above the playfield shows the run, and the best counts the run in progress once it is ahead", () =>
{
	const g = playing(
		{
			dodged: 15,
			elapsed: 75,
			bombs: 0,
			best:
			{
				score: 10,
				time: 100,
			},
		},
	);
	const during =
	{
		topbar: topbar(g),
		bomb: bombButton(g),
		paused: screenHtml(g, "paused"),
		hidden: screenHtml(g, null),
	};
	g.mode = "over";
	g.bombs = 2;
	expect(
		{
			during,
			after:
			{
				topbar: topbar(g),
				bomb: bombButton(g),
			},
		},
	).toStrictEqual(
		{
			during:
			{
				topbar:
				{
					score: "15",
					time: "1:15",
					dodged: "15",
					best: "15",
				},
				bomb:
				{
					className: "empty",
					text: "BOMB 0",
				},
				paused:
				{
					className: "",
					html: '<div class="big">PAUSED</div><div class="blink">Press P or tap to resume</div>',
				},
				hidden:
				{
					className: "hidden",
					html: "",
				},
			},
			after:
			{
				topbar:
				{
					score: "15",
					time: "1:15",
					dodged: "15",
					best: "10",
				},
				bomb:
				{
					className: "hidden",
					text: "BOMB 2",
				},
			},
		},
	);
});
