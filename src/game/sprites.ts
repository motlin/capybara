import type {PowerUpType, SwordType} from "./state.ts";

// Pixel art as rows of letters, each letter a color from the sprite's palette and "." see-through.
type Palette = Record<string, string>;

const CAPY_BODY = [
	"...........dd...",
	"..dddddddddbbd..",
	".dbbbbbbbbbbbbd.",
	"dbbbbbbbbbbbkbbd",
	"dbbbbbbbbbbbbbbn",
	"dbbbbbbbbbbbbbbd",
	"dbbblllllllbbbd.",
	".dbbllllllbbbd..",
	"..dbbbbbbbbbd...",
];
// d outline, b fur, l belly, k eye, n nose, p the sleeping capybara's blush.
const CAPY_PALETTE: Palette =
{
	d: "#6b3f1f",
	b: "#a8693a",
	l: "#d9a46c",
	k: "#141414",
	n: "#2e1a0e",
	p: "#ff8fa3",
};
const CAPY_A = [...CAPY_BODY, "..db.db..db.db..", "..dd.dd..dd.dd.."];
const CAPY_B = [...CAPY_BODY, ".db.db....db.db.", ".dd.dd....dd.dd."];
// Asleep: the eye closes, the cheek blushes and the legs fold under.
const CAPY_SLEEP = [
	...CAPY_BODY.slice(0, 3),
	"dbbbbbbbbbbbdbbd",
	"dbbbbbbbbbbbpbbn",
	...CAPY_BODY.slice(5),
	".dddddddddddddd.",
];

const SWORD = [
	"..p..",
	"..g..",
	"..g..",
	"ppppp",
	".sws.",
	".sws.",
	".sws.",
	".sws.",
	".sws.",
	".sws.",
	".sws.",
	".sws.",
	"..s..",
];
// p pommel and crossguard, g grip, s blade, w the blade's shine.
const SWORD_PALETTES: Record<SwordType, Palette> =
{
	normal:
	{
		p: "#e8b923",
		g: "#6b3f1f",
		s: "#9aa6b6",
		w: "#f4f8ff",
	},
	fast:
	{
		p: "#e0413a",
		g: "#3a1a1a",
		s: "#c4c9d4",
		w: "#ffffff",
	},
	wobble:
	{
		p: "#3a8ee0",
		g: "#1f2f5a",
		s: "#8fa6c8",
		w: "#dff0ff",
	},
	big:
	{
		p: "#f7d548",
		g: "#7a2fa0",
		s: "#cfd6e2",
		w: "#ffffff",
	},
	storm:
	{
		p: "#d6336c",
		g: "#3a1030",
		s: "#b9a3cc",
		w: "#f3e6ff",
	},
};

const POWER_UPS: Record<PowerUpType, [string[], Palette]> =
{
	orange: [
		["...gl..", "..ooo..", ".ooOoo.", "ooOoooo", "ooooooo", ".ooooo.", "..ooo.."],
		{
			g: "#2f7a2a",
			l: "#5fbf3f",
			o: "#ff8a1f",
			O: "#ffc56b",
		},
	],
	melon: [
		["ggggggg", "lllllll", "rrkrrkr", ".rrrrr.", "..rkr..", "...r..."],
		{
			g: "#2f8a3a",
			l: "#bff0a0",
			r: "#ff4a5a",
			k: "#1b1b1b",
		},
	],
	clock: [
		["..yyy..", ".ywwwy.", "ywwkwwy", "ywwkkwy", "ywwwwwy", ".ywwwy.", "..yyy.."],
		{
			y: "#f7c02b",
			w: "#ffffff",
			k: "#222",
		},
	],
	star: [
		["...y...", "..yyy..", "yyyYyyy", ".yyyyy.", "..yyy..", ".yy.yy.", "y.....y"],
		{
			y: "#ffd93b",
			Y: "#fff6b0",
		},
	],
};

const HEART = [".rr.rr.", "rrRrrrr", "rrrrrrr", ".rrrrr.", "..rrr..", "...r..."];
const BUBBLE = [".ccc.", "cwwcc", "cwccc", "ccccc", ".ccc."];
const WING_PALETTE: Palette =
{
	w: "#ffffff",
	b: "#9fd8ff",
};
const BOMB = [".......", "...k...", ".kkkk..", "kkkkkk.", "kkkkkk.", "kkkkkk.", ".kkkk.."];
const BOMB_LIT = ["....yo.", "...k...", ".kkkk..", "kkwkkk.", "kkkkkk.", "kkkkkk.", ".kkkk.."];

function sprite(rows: string[], pal: Palette): HTMLCanvasElement
{
	const c = document.createElement("canvas");
	c.width = rows[0]?.length ?? 0;
	c.height = rows.length;
	const x = c.getContext("2d");
	if (!x) return c;
	for (const [j, row] of rows.entries())
		for (let i = 0; i < row.length; i++)
		{
			const ch = row.charAt(i);
			const color = pal[ch];
			if (ch !== "." && color)
			{
				x.fillStyle = color;
				x.fillRect(i, j, 1, 1);
			}
		}
	return c;
}

function flip(c: HTMLCanvasElement): HTMLCanvasElement
{
	const f = document.createElement("canvas");
	f.width = c.width;
	f.height = c.height;
	const x = f.getContext("2d");
	if (!x) return f;
	x.translate(c.width, 0);
	x.scale(-1, 1);
	x.drawImage(c, 0, 0);
	return f;
}

/** A sprite facing right, and the same sprite facing left. */
type Facing = [HTMLCanvasElement, HTMLCanvasElement];
const facing = (rows: string[], pal: Palette): Facing =>
{
	const right = sprite(rows, pal);
	return [right, flip(right)];
};

/** Draws every sprite onto its own small canvas, once, for the renderer to copy from. */
export function createSprites()
{
	return {
		capyA: facing(CAPY_A, CAPY_PALETTE),
		capyB: facing(CAPY_B, CAPY_PALETTE),
		capySleep: facing(CAPY_SLEEP, CAPY_PALETTE),
		swords:
		{
			normal: sprite(SWORD, SWORD_PALETTES.normal),
			fast: sprite(SWORD, SWORD_PALETTES.fast),
			wobble: sprite(SWORD, SWORD_PALETTES.wobble),
			big: sprite(SWORD, SWORD_PALETTES.big),
			storm: sprite(SWORD, SWORD_PALETTES.storm),
		} satisfies Record<SwordType, HTMLCanvasElement>,
		powerUps:
		{
			orange: sprite(...POWER_UPS.orange),
			melon: sprite(...POWER_UPS.melon),
			clock: sprite(...POWER_UPS.clock),
			star: sprite(...POWER_UPS.star),
		} satisfies Record<PowerUpType, HTMLCanvasElement>,
		heartFull: sprite(
			HEART,
			{
				r: "#ff3b5c",
				R: "#ffb3c0",
			},
		),
		heartEmpty: sprite(
			HEART,
			{
				r: "#3a2f52",
				R: "#4a3f66",
			},
		),
		bubFull: sprite(
			BUBBLE,
			{
				c: "#5fe6ff",
				w: "#e8fdff",
			},
		),
		bubEmpty: sprite(
			BUBBLE,
			{
				c: "#2f3a5a",
				w: "#3a4a6a",
			},
		),
		zzz: sprite(
			["zzzz", "..z.", ".z..", "zzzz"],
			{
				z: "#e8f0ff",
			},
		),
		wingUp: facing(["ww......", "wwww....", "bwwwww..", ".bwwwww.", "...bbwww"], WING_PALETTE),
		wingDown: facing(["........", "........", "wwwwww..", "bwwwwwww", ".bbbbww."], WING_PALETTE),
		wingIcon: sprite(["w....", "www..", "bwww.", ".bbww"], WING_PALETTE),
		bomb: sprite(
			BOMB_LIT,
			{
				k: "#2a2a3a",
				w: "#9a9ab8",
				y: "#ffe27a",
				o: "#ff6a2a",
			},
		),
		bombEmpty: sprite(
			BOMB,
			{
				k: "#3a2f52",
			},
		),
	};
}

export type Sprites = ReturnType<typeof createSprites>;
