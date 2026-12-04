import {bladeRect, capyRect, catchRect, hitRect, pickupRect} from "./collision.ts";
import
{
	BOMB_EVERY,
	CAPY_Y,
	FLY_EVERY,
	FLY_MIN_Y,
	FLY_TIME,
	GROUND,
	H,
	MAX_BOMBS,
	MAX_CHEATS,
	MAX_HEARTS,
	STORM_EVERY,
	STORM_MAX,
	W,
} from "./constants.ts";
import type {Effects} from "./effects.ts";
import {blocksPerCheat, score, sizeMul, spawnInterval, speedMul} from "./scoring.ts";
import {type Game, newRun, type PowerUp, type PowerUpType, type Sword, type SwordType} from "./state.ts";

export const flying = (g: Game): boolean => g.capy.mode !== "ground";

/** Throws n particles out from a point, in the given colors in turn. */
function burst(g: Game, fx: Effects, x: number, y: number, n: number, colors: string[], spd = 50, grav = 120): void
{
	for (let i = 0; i < n; i++)
	{
		const a = fx.random() * Math.PI * 2;
		const v = spd * (0.4 + fx.random() * 0.8);
		g.parts.push(
			{
				x,
				y,
				vx: Math.cos(a) * v,
				vy: Math.sin(a) * v - spd * 0.3,
				life: 0.5 + fx.random() * 0.4,
				max: 0.9,
				c: colors[i % colors.length] ?? "#ffffff",
				g: grav,
			},
		);
	}
}

function takeOff(g: Game, fx: Effects): void
{
	g.capy.mode = "fly";
	g.flyT = FLY_TIME;
	g.flights++;
	g.warnBeep = 3;
	g.targetY = CAPY_Y - 70;
	burst(g, fx, g.capy.x, g.capy.y + 6, 24, ["#ffffff", "#ffe27a", "#9fd8ff"], 80, 0);
	fx.toast("WINGS! FLY THROUGH SWORDS!", "#ffe27a");
	fx.sound("takeoff");
}

function landed(g: Game, fx: Effects): void
{
	g.capy.mode = "ground";
	g.capy.y = CAPY_Y;
	g.targetY = null;
	g.blockLevel++;
	const b = blocksPerCheat(g);
	if (g.shieldHits > 0) g.shieldHits = b;
	burst(g, fx, g.capy.x, GROUND - 1, 14, ["#c9a070", "#ffffff"], 40);
	burst(g, fx, g.capy.x, g.capy.y + 4, 20, ["#5fe6ff", "#e8fdff", "#ffe27a"], 70, 0);
	fx.toast(`BUBBLES NOW BLOCK ${b}!`, "#7ff3ff");
	fx.sound("land");
	fx.sound("upgrade");
}

const DECOR_TYPES: SwordType[] = ["normal", "normal", "fast", "wobble", "big"];

/** Drops a sword from the top. Decor swords fall behind the title screen and never hit anything. */
function spawnSword(g: Game, fx: Effects, decor: boolean): void
{
	let type: SwordType = "normal";
	if (decor) type = DECOR_TYPES[Math.trunc(fx.random() * 5)] ?? "normal";
	else
	{
		const r = fx.random();
		if (g.dodged >= 30 && r < 0.15) type = "wobble";
		else if (g.dodged >= 20 && r < 0.32) type = "fast";
		else if (g.dodged >= 10 && r < 0.48) type = "big";
	}
	const big = type === "big";
	const sc = decor ? (big ? 2 : 1) : big ? Math.min(4, sizeMul(g.dodged) * 1.8) : sizeMul(g.dodged);
	const w = 5 * sc;
	// A third of the swords aim near the capybara.
	let x = !decor && fx.random() < 0.35 ? g.capy.x - w / 2 + (fx.random() * 40 - 20) : 4 + fx.random() * (W - 8 - w);
	const margin = type === "wobble" ? 12 : 2;
	x = Math.max(margin, Math.min(W - w - margin, x));
	const vy = (decor ? 45 : 55 * speedMul(g.dodged)) * (type === "fast" ? 1.45 : 1) * (big ? 0.85 : 1);
	g.swords.push(
		{
			x,
			baseX: x,
			y: -13 * sc,
			vy,
			vx: 0,
			type,
			sc,
			ph: fx.random() * 6,
			stuck: 0,
			bounced: false,
			rot: 0,
			decor,
			storm: false,
			dead: false,
		},
	);
}

/** Lays out a storm: rows of swords 9 pixels apart, each with a gap that wanders from the capybara's spot. */
function startStorm(g: Game, fx: Effects): void
{
	g.stormLevel++;
	const total = Math.min(STORM_MAX, 100 * g.stormLevel);
	const gapW = Math.max(26, 38 - g.stormLevel * 2);
	const speed = 60 + Math.min(5, g.stormLevel) * 5;
	const rows: number[][] = [];
	let left = total;
	let gx = g.capy.x;
	while (left > 0)
	{
		gx = Math.max(gapW / 2 + 4, Math.min(W - gapW / 2 - 4, gx));
		const xs: number[] = [];
		for (let x = 2; x <= W - 7; x += 9) if (Math.abs(x + 2.5 - gx) >= gapW / 2) xs.push(x);
		if (xs.length > left) xs.length = left;
		rows.push(xs);
		left -= xs.length;
		gx += (fx.random() * 2 - 1) * 24;
	}
	g.storm =
	{
		total,
		left: total,
		rows,
		idx: 0,
		rowT: 2.4,
		interval: 36 / speed,
		speed,
	};
	fx.toast(`SWORD STORM! ${total} SWORDS!`, "#ff6a8a");
	fx.sound("storm");
}

function spawnStormRow(g: Game): void
{
	if (!g.storm) return;
	for (const x of g.storm.rows[g.storm.idx] ?? [])
		g.swords.push(
			{
				x,
				baseX: x,
				y: -13,
				vy: g.storm.speed,
				vx: 0,
				type: "storm",
				sc: 1,
				ph: 0,
				stuck: 0,
				bounced: false,
				rot: 0,
				decor: false,
				storm: true,
				dead: false,
			},
		);
	g.storm.idx++;
}

function resolveStorm(g: Game, s: Sword): void
{
	if (s.storm && g.storm) g.storm.left = Math.max(0, g.storm.left - 1);
}

function endStorm(g: Game, fx: Effects, msg: string, extra = 0): void
{
	const reward = 10 * g.stormLevel;
	g.bonus += reward;
	g.stormsDone++;
	g.nextStormAt = g.dodged + STORM_EVERY;
	fx.toast(`${msg} +${reward + extra}`, "#7dff7a");
	fx.sound("upgrade");
	g.storm = null;
}

function updateStorm(g: Game, fx: Effects, dt: number, slow: number): void
{
	const storm = g.storm;
	if (!storm)
	{
		if (g.dodged >= g.nextStormAt && g.capy.mode === "ground") startStorm(g, fx);
		return;
	}
	if (storm.idx < storm.rows.length)
	{
		storm.rowT -= dt * slow;
		while (storm.rowT <= 0 && storm.idx < storm.rows.length)
		{
			spawnStormRow(g);
			storm.rowT += storm.interval;
		}
	}
	else if (!g.swords.some((s) => s.storm && !s.stuck && !s.bounced)) endStorm(g, fx, "STORM SURVIVED!");
}

/** Blows up every falling sword, and the rest of a storm that has not fallen yet, for a point each. */
export function throwBomb(g: Game, fx: Effects): void
{
	if (g.mode !== "play") return;
	if (g.bombs <= 0)
	{
		fx.toast(`NO BOMBS: DODGE ${BOMB_EVERY - g.bombProg} MORE`, "#ff8a8a");
		fx.sound("nope");
		return;
	}
	g.bombs--;
	g.bombsUsed++;
	let n = 0;
	for (const s of g.swords)
	{
		if (s.stuck > 0 || s.bounced || s.decor || s.dead) continue;
		s.dead = true;
		n++;
		burst(g, fx, s.x + 2.5 * s.sc, s.y + 8 * s.sc, 3, ["#ffe27a", "#ff8a3a", "#ffffff"], 60);
	}
	const storm = g.storm;
	if (storm) for (const row of storm.rows.slice(storm.idx)) n += row.length;
	g.bonus += n;
	g.boomT = 0.6;
	g.shake = 0.45;
	burst(g, fx, g.capy.x, g.capy.y, 30, ["#ffe27a", "#ff8a3a", "#ff3b5c", "#ffffff"], 120, 0);
	fx.sound("boom");
	if (storm) endStorm(g, fx, "BOOM! STORM GONE!", n);
	else fx.toast(`BOOM! ${n} SWORDS GONE! +${n}`, "#ffb347");
}

function spawnPU(g: Game, fx: Effects): void
{
	const r = fx.random();
	const type: PowerUpType = r < 0.42 ? "orange" : r < 0.62 ? "melon" : r < 0.82 ? "clock" : "star";
	g.pups.push(
		{
			x: 6 + fx.random() * (W - 19),
			y: -8,
			type,
			t: 0,
			dead: false,
		},
	);
}

export function startGame(g: Game, fx: Effects): void
{
	Object.assign(g, newRun());
	g.mode = "play";
	g.startedAt = fx.now();
	g.lastSpace = 0;
	g.newBest = false;
	fx.show(null);
	fx.sound("start");
}

function gameOver(g: Game, fx: Effects): void
{
	g.mode = "over";
	g.overAt = fx.now();
	for (const s of g.swords)
		if (!s.stuck && !s.bounced) burst(g, fx, s.x + 2.5 * s.sc, s.y + 8 * s.sc, 4, ["#cfd6e2", "#fff"]);
	g.swords = g.swords.filter((s) => s.stuck);
	g.pups = [];
	g.shieldHits = 0;
	g.slowT = 0;
	g.storm = null;
	const sc = score(g);
	if (sc > g.best.score)
	{
		g.best.score = sc;
		g.newBest = true;
	}
	if (g.elapsed > g.best.time) g.best.time = g.elapsed;
	fx.saveBest(g.best);
	fx.sound("over");
	fx.show("over");
}

/** Puts up a bubble shield, which blocks as many hits as the capybara's landings have earned. */
export function activateCheat(g: Game, fx: Effects): void
{
	if (g.mode !== "play") return;
	if (flying(g))
	{
		fx.toast("NO NEED, YOU CAN FLY!", "#ffe27a");
		return;
	}
	if (g.shieldHits > 0)
	{
		fx.toast("BUBBLE IS ON!", "#7ff3ff");
		return;
	}
	if (g.cheats <= 0)
	{
		fx.toast("NO CHEATS LEFT", "#ff8a8a");
		fx.sound("nope");
		return;
	}
	g.cheats--;
	g.shieldHits = blocksPerCheat(g);
	burst(g, fx, g.capy.x, g.capy.y + 4, 18, ["#5fe6ff", "#e8fdff", "#a8f4ff"], 60, 0);
	fx.toast("BUBBLE SHIELD!", "#7ff3ff");
	fx.sound("shield");
}

export function togglePause(g: Game, fx: Effects): void
{
	if (g.mode === "play")
	{
		g.mode = "paused";
		fx.show("paused");
	}
	else if (g.mode === "paused")
	{
		g.mode = "play";
		fx.show(null);
	}
}

/** A sword reaching the ground counts as a dodge, which earns bombs and wings while the capybara is on the ground. */
function swordLanded(g: Game, fx: Effects, s: Sword, collide: boolean): void
{
	s.y = GROUND + 3 - 13 * s.sc;
	s.stuck = 0.7;
	burst(g, fx, s.x + 2.5 * s.sc, GROUND, s.storm ? 2 : Math.round(4 * s.sc), ["#c9a070", "#8a5a32"], 30);
	if (!collide || s.decor) return;
	if (s.storm)
	{
		g.stormDodged++;
		resolveStorm(g, s);
		fx.sound("row");
		return;
	}
	g.dodged++;
	fx.sound("dodge");
	if (g.capy.mode !== "ground") return;
	if (g.bombs < MAX_BOMBS)
	{
		g.bombProg++;
		if (g.bombProg >= BOMB_EVERY)
		{
			g.bombProg = 0;
			g.bombs++;
			fx.toast("BOMB READY! PRESS B", "#ffb347");
			fx.sound("star");
		}
	}
	g.flyProg++;
	if (g.flyProg >= FLY_EVERY)
	{
		g.flyProg = 0;
		takeOff(g, fx);
	}
}

/** A sword reaching the capybara bounces off the bubble or costs a heart. Returns false when that ends the run. */
function swordHit(g: Game, fx: Effects, s: Sword): boolean
{
	if (g.shieldHits > 0)
	{
		g.shieldHits--;
		g.blocked++;
		resolveStorm(g, s);
		s.bounced = true;
		s.vy = -150;
		s.vx = (s.x + 2.5 * s.sc < g.capy.x ? -1 : 1) * (50 + fx.random() * 40);
		burst(g, fx, s.x + 2.5 * s.sc, s.y + 13 * s.sc, 10, ["#5fe6ff", "#ffffff", "#ffe27a"], 70);
		fx.sound("clang");
		if (g.shieldHits === 0)
		{
			burst(g, fx, g.capy.x, CAPY_Y + 4, 22, ["#5fe6ff", "#e8fdff"], 80, 0);
			fx.sound("pop");
			fx.toast("BUBBLE POPPED", "#7ff3ff");
		}
	}
	else if (g.invuln <= 0)
	{
		g.hearts--;
		g.invuln = 1.2;
		g.shake = 0.3;
		s.dead = true;
		resolveStorm(g, s);
		burst(g, fx, g.capy.x, CAPY_Y + 5, 14, ["#ff3b5c", "#ffb3c0", "#cfd6e2"], 70);
		fx.sound("hit");
		if (g.hearts <= 0)
		{
			gameOver(g, fx);
			return false;
		}
	}
	return true;
}

export function updateSwords(g: Game, fx: Effects, dt: number, slow: number, collide: boolean): void
{
	for (const s of g.swords)
	{
		if (s.stuck > 0)
		{
			s.stuck -= dt;
			continue;
		}
		if (s.bounced)
		{
			s.vy += 320 * dt;
			s.x += s.vx * dt;
			s.y += s.vy * dt;
			s.rot += s.vx > 0 ? 12 * dt : -12 * dt;
			continue;
		}
		s.y += s.vy * dt * slow;
		if (s.type === "wobble")
		{
			s.ph += dt * 3.2 * slow;
			s.x = s.baseX + Math.sin(s.ph) * 11;
		}
		if (s.y + 13 * s.sc >= GROUND + 3)
		{
			swordLanded(g, fx, s, collide);
			continue;
		}
		// While flying, swords pass right through the capybara.
		if (collide && !flying(g) && hitRect(bladeRect(s), capyRect(g.capy, g.shieldHits > 0)) && !swordHit(g, fx, s))
			return;
	}
	g.swords = g.swords.filter(
		(s) => !s.dead && !(s.stuck < 0) && !(s.bounced && (s.y > H + 20 || s.x < -30 || s.x > W + 30)),
	);
}

export function catchPU(g: Game, fx: Effects, p: PowerUp): void
{
	const cx = p.x + 3.5;
	const cy = p.y + 3.5;
	switch (p.type)
	{
		case "orange":
			g.bonus += 5;
			fx.toast("+5 ORANGE!", "#ff9a3a");
			fx.sound("coin");
			burst(g, fx, cx, cy, 10, ["#ff8a1f", "#ffc56b"]);
			break;
		case "melon":
			if (g.hearts < MAX_HEARTS)
			{
				g.hearts++;
				fx.toast("+1 HEART", "#ff5a6a");
				fx.sound("heart");
			}
			else
			{
				g.bonus += 3;
				fx.toast("HEARTS FULL! +3", "#ff5a6a");
				fx.sound("coin");
			}
			burst(g, fx, cx, cy, 10, ["#ff4a5a", "#bff0a0"]);
			break;
		case "clock":
			g.slowT = 5;
			fx.toast("SLOW-MO!", "#ffd35a");
			fx.sound("slow");
			burst(g, fx, cx, cy, 10, ["#f7c02b", "#ffffff"]);
			break;
		case "star":
			if (g.cheats < MAX_CHEATS)
			{
				g.cheats++;
				fx.toast("+1 BUBBLE", "#fff27a");
				fx.sound("star");
			}
			else
			{
				g.bonus += 3;
				fx.toast("BUBBLES FULL! +3", "#fff27a");
				fx.sound("coin");
			}
			burst(g, fx, cx, cy, 14, ["#ffd93b", "#fff6b0"]);
			break;
	}
}

/** Moves the capybara toward the keys it holds or, failing that, toward where the pointer last was. */
function steer(g: Game, fx: Effects, dt: number): void
{
	const {capy, keys} = g;
	let dir = 0;
	if (keys["arrowleft"] || keys["a"]) dir--;
	if (keys["arrowright"] || keys["d"]) dir++;
	g.moving = false;
	const hs = flying(g) ? 130 : 105;
	if (dir)
	{
		capy.x += dir * hs * dt;
		capy.face = dir;
		g.moving = true;
	}
	else if (g.targetX !== null)
	{
		const dx = g.targetX - capy.x;
		const step = hs * 1.45 * dt;
		if (Math.abs(dx) > 0.6)
		{
			capy.face = Math.sign(dx);
			g.moving = true;
		}
		capy.x = Math.abs(dx) <= step ? g.targetX : capy.x + Math.sign(dx) * step;
	}
	capy.x = Math.max(8, Math.min(W - 8, capy.x));

	if (capy.mode === "fly")
	{
		g.flyT -= dt;
		let vdir = 0;
		if (keys["arrowup"] || keys["w"]) vdir--;
		if (keys["arrowdown"] || keys["s"]) vdir++;
		if (vdir) capy.y += vdir * 110 * dt;
		else if (g.targetY !== null)
		{
			const dy = g.targetY - capy.y;
			const step = 160 * dt;
			capy.y = Math.abs(dy) <= step ? g.targetY : capy.y + Math.sign(dy) * step;
		}
		capy.y = Math.max(FLY_MIN_Y, Math.min(CAPY_Y - 4, capy.y));
		if (fx.random() < dt * 25)
			g.parts.push(
				{
					x: capy.x - capy.face * 6 + (fx.random() * 4 - 2),
					y: capy.y + 6 + fx.random() * 4,
					vx: -capy.face * 10,
					vy: 8,
					life: 0.5,
					max: 0.5,
					c: fx.random() < 0.5 ? "#ffe27a" : "#ffffff",
					g: 0,
				},
			);
		if (g.flyT <= g.warnBeep && g.warnBeep > 0)
		{
			fx.sound("flyWarn");
			g.warnBeep--;
		}
		if (g.flyT <= 0)
		{
			capy.mode = "land";
			fx.toast("LANDING...", "#ffffff");
		}
	}
	else if (capy.mode === "land")
	{
		capy.y += 80 * dt;
		if (capy.y >= CAPY_Y) landed(g, fx);
	}
	if (g.moving || flying(g)) g.walkT += dt;
}

function updatePlay(g: Game, fx: Effects, dt: number): boolean
{
	g.elapsed += dt;
	const slow = g.slowT > 0 ? 0.45 : 1;
	if (g.slowT > 0) g.slowT -= dt;
	if (g.invuln > 0) g.invuln -= dt;
	steer(g, fx, dt);
	updateStorm(g, fx, dt, slow);
	if (!g.storm)
	{
		g.spawnT -= dt * slow;
		if (g.spawnT <= 0)
		{
			spawnSword(g, fx, false);
			g.spawnT = spawnInterval(g.dodged);
		}
		g.puT -= dt;
		if (g.puT <= 0)
		{
			spawnPU(g, fx);
			g.puT = 6 + fx.random() * 5;
		}
	}
	updateSwords(g, fx, dt, slow, true);
	if (g.mode !== "play") return false;
	const shield = capyRect(g.capy, g.shieldHits > 0);
	for (const p of g.pups)
	{
		p.t += dt;
		p.y += 42 * dt;
		const box = pickupRect(p);
		if (hitRect(box, catchRect(g.capy)) || (g.shieldHits > 0 && hitRect(box, shield)))
		{
			catchPU(g, fx, p);
			p.dead = true;
		}
		else if (p.y > GROUND - 5)
		{
			p.dead = true;
			burst(g, fx, p.x + 3.5, GROUND - 2, 5, ["#ffffff", "#cccccc"], 25);
		}
	}
	g.pups = g.pups.filter((p) => !p.dead);
	return true;
}

/** Advances the game by dt seconds. */
export function update(g: Game, fx: Effects, dt: number): void
{
	const tgtPhase = g.mode === "title" ? 0 : Math.min(2, g.dodged / 60);
	g.phase += (tgtPhase - g.phase) * Math.min(1, dt * 1.5);

	if (g.mode === "play")
	{
		if (!updatePlay(g, fx, dt)) return;
	}
	else if (g.mode === "title")
	{
		g.decorT -= dt;
		if (g.decorT <= 0)
		{
			spawnSword(g, fx, true);
			g.decorT = 0.9 + fx.random() * 0.8;
		}
		updateSwords(g, fx, dt, 1, false);
		g.walkT += dt * 0.6;
	}
	else if (g.mode === "over")
	{
		updateSwords(g, fx, dt, 1, false);
		g.zT -= dt;
		if (g.zT <= 0)
		{
			g.zzz.push(
				{
					x: g.capy.x + g.capy.face * 6,
					y: CAPY_Y - 2,
					t: 0,
				},
			);
			g.zT = 0.8;
		}
		for (const z of g.zzz)
		{
			z.t += dt;
			z.y -= 10 * dt;
			z.x += Math.sin(z.t * 3) * 0.25 + g.capy.face * 4 * dt;
		}
		g.zzz = g.zzz.filter((z) => z.t < 2.4);
	}

	if (g.shake > 0) g.shake -= dt;
	if (g.boomT > 0) g.boomT -= dt;
	for (const p of g.parts)
	{
		p.life -= dt;
		p.vy += p.g * dt;
		p.x += p.vx * dt;
		p.y += p.vy * dt;
	}
	g.parts = g.parts.filter((p) => p.life > 0);
}

/** One animation frame: the game stands still while paused, and its clock with it. */
export function tick(g: Game, fx: Effects, dt: number): void
{
	if (g.mode === "paused") return;
	g.time += dt;
	update(g, fx, dt);
}
