import {CAPY_Y, MAX_CHEATS, MAX_HEARTS, STORM_FIRST, W} from "./constants.ts";

export type Mode = "title" | "play" | "paused" | "over";
export type CapyMode = "ground" | "fly" | "land";
export type SwordType = "normal" | "fast" | "wobble" | "big" | "storm";
export type PowerUpType = "orange" | "melon" | "clock" | "star";

export type Capy =
{
	x: number;
	y: number;
	face: number;
	mode: CapyMode;
};

export type Sword =
{
	x: number;
	baseX: number;
	y: number;
	vy: number;
	vx: number;
	type: SwordType;
	sc: number;
	ph: number;
	stuck: number;
	bounced: boolean;
	rot: number;
	decor: boolean;
	storm: boolean;
	dead: boolean;
};

export type PowerUp =
{
	x: number;
	y: number;
	type: PowerUpType;
	t: number;
	dead: boolean;
};

export type Particle =
{
	x: number;
	y: number;
	vx: number;
	vy: number;
	life: number;
	max: number;
	c: string;
	g: number;
};

export type Zzz =
{
	x: number;
	y: number;
	t: number;
};

export type Storm =
{
	total: number;
	left: number;
	rows: number[][];
	idx: number;
	rowT: number;
	interval: number;
	speed: number;
};

export type Best =
{
	score: number;
	time: number;
};

/** One run's state, which every new run starts over. */
export type Run =
{
	capy: Capy;
	swords: Sword[];
	pups: PowerUp[];
	parts: Particle[];
	zzz: Zzz[];
	hearts: number;
	cheats: number;
	shieldHits: number;
	invuln: number;
	slowT: number;
	shake: number;
	dodged: number;
	blocked: number;
	bonus: number;
	elapsed: number;
	spawnT: number;
	puT: number;
	phase: number;
	targetX: number | null;
	targetY: number | null;
	flyT: number;
	flyProg: number;
	blockLevel: number;
	flights: number;
	warnBeep: number;
	storm: Storm | null;
	nextStormAt: number;
	stormLevel: number;
	stormsDone: number;
	stormDodged: number;
	bombs: number;
	bombProg: number;
	bombsUsed: number;
	boomT: number;
};

/** Everything the game tracks: the run, plus what carries over from one run to the next. */
export type Game = Run &
{
	mode: Mode;
	best: Best;
	newBest: boolean;
	time: number;
	walkT: number;
	moving: boolean;
	decorT: number;
	zT: number;
	overAt: number;
	startedAt: number;
	lastSpace: number;
	lastTap:
	{
		t: number;
		x: number;
		y: number;
	};
	keys: Record<string, boolean>;
};

export const newRun = (): Run => (
{
	capy:
	{
		x: W / 2,
		y: CAPY_Y,
		face: 1,
		mode: "ground",
	},
	swords: [],
	pups: [],
	parts: [],
	zzz: [],
	hearts: MAX_HEARTS,
	cheats: MAX_CHEATS,
	shieldHits: 0,
	invuln: 0,
	slowT: 0,
	shake: 0,
	dodged: 0,
	blocked: 0,
	bonus: 0,
	elapsed: 0,
	spawnT: 1.0,
	puT: 7,
	phase: 0,
	targetX: null,
	targetY: null,
	flyT: 0,
	flyProg: 0,
	blockLevel: 0,
	flights: 0,
	warnBeep: 0,
	storm: null,
	nextStormAt: STORM_FIRST,
	stormLevel: 0,
	stormsDone: 0,
	stormDodged: 0,
	bombs: 0,
	bombProg: 0,
	bombsUsed: 0,
	boomT: 0,
});

export const newGame = (best: Best): Game => (
{
	...newRun(),
	mode: "title",
	best,
	newBest: false,
	time: 0,
	walkT: 0,
	moving: false,
	decorT: 0,
	zT: 0,
	overAt: 0,
	startedAt: 0,
	lastSpace: 0,
	lastTap:
	{
		t: 0,
		x: 0,
		y: 0,
	},
	keys: {},
});
