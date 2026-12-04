import {BOMB_EVERY, CAPY_Y, FLY_EVERY, FLY_TIME, GROUND, H, MAX_BOMBS, MAX_CHEATS, MAX_HEARTS, W} from "./constants.ts";
import {drawText, textWidth} from "./font.ts";
import {lerp, mix, PAL, phaseColor, phaseRGB, rgb} from "./palette.ts";
import {flying} from "./rules.ts";
import {blocksPerCheat} from "./scoring.ts";
import type {Sprites} from "./sprites.ts";
import type {Game, Sword} from "./state.ts";

type Scenery =
{
	hillFar: number[];
	hillNear: number[];
	stars:
	{
		x: number;
		y: number;
		p: number;
	}[];
	clouds:
	{
		x: number;
		y: number;
		w: number;
	}[];
	tufts: number[];
};

/** The hills are fixed waves; the stars and grass tufts land in new places on every visit. */
function createScenery(): Scenery
{
	const hillFar: number[] = [];
	const hillNear: number[] = [];
	for (let i = 0; i < W; i++)
	{
		hillFar.push(Math.round(178 + 10 * Math.sin(i * 0.045) + 6 * Math.sin(i * 0.13 + 1)));
		hillNear.push(Math.round(200 + 6 * Math.sin(i * 0.085 + 2) + 4 * Math.sin(i * 0.21)));
	}
	return {
		hillFar,
		hillNear,
		stars: Array.from(
			{
				length: 34,
			},
			() => (
			{
				x: Math.trunc(Math.random() * W),
				y: Math.trunc(Math.random() * 150),
				p: Math.random() * 6,
			}),
		),
		clouds: [
			{
				x: 20,
				y: 30,
				w: 26,
			},
			{
				x: 110,
				y: 52,
				w: 20,
			},
			{
				x: 70,
				y: 18,
				w: 16,
			},
		],
		tufts: Array.from(
			{
				length: 26,
			},
			() => Math.trunc(Math.random() * W),
		),
	};
}

/** Draws the game onto its canvas, one frame at a time. */
export function createRenderer(ctx: CanvasRenderingContext2D, spr: Sprites): (g: Game) => void
{
	ctx.imageSmoothingEnabled = false;
	const scenery = createScenery();

	function pixelCircle(cx: number, cy: number, r: number): void
	{
		for (let dy = -r; dy <= r; dy++)
		{
			const w = Math.floor(Math.sqrt(r * r - dy * dy));
			ctx.fillRect(Math.round(cx - w), Math.round(cy + dy), 2 * w + 1, 1);
		}
	}

	function drawBackground(t: number, time: number): void
	{
		const top = phaseRGB(PAL.skyTop, t);
		const bot = phaseRGB(PAL.skyBot, t);
		const bands = 14;
		const bh = GROUND / bands;
		for (let b = 0; b < bands; b++)
		{
			const k = b / (bands - 1);
			ctx.fillStyle = rgb([lerp(top[0], bot[0], k), lerp(top[1], bot[1], k), lerp(top[2], bot[2], k)]);
			ctx.fillRect(0, Math.floor(b * bh), W, Math.ceil(bh) + 1);
		}
		// Stars come out after sunset.
		const sa = Math.max(0, Math.min(1, (t - 1.15) / 0.6));
		if (sa > 0)
			for (const s of scenery.stars)
			{
				const tw = 0.5 + 0.5 * Math.sin(time * 2 + s.p);
				ctx.fillStyle = `rgba(255,255,230,${sa * (0.4 + 0.6 * tw)})`;
				ctx.fillRect(s.x, s.y, 1, 1);
			}
		// The sun sets...
		if (t < 1.6)
		{
			const sy = 34 + t * 105;
			ctx.fillStyle = mix("#fff27a", "#ff7a3a", Math.min(1, t));
			pixelCircle(138, sy, 9);
			ctx.fillStyle = mix("#fffbd0", "#ffb070", Math.min(1, t));
			pixelCircle(136, sy - 2, 4);
		}
		// ...and the moon rises.
		if (t > 1.2)
		{
			const k = Math.min(1, (t - 1.2) / 0.8);
			const my = 150 - k * 115;
			ctx.fillStyle = "#f4f1d8";
			pixelCircle(42, my, 8);
			ctx.fillStyle = "#d8d3b0";
			ctx.fillRect(38, my - 2, 2, 2);
			ctx.fillRect(44, my + 2, 3, 2);
			ctx.fillRect(41, my + 4, 1, 1);
		}
		const ca = Math.max(0, 1 - Math.max(0, t - 1.3) * 1.2);
		if (ca > 0)
		{
			ctx.globalAlpha = ca;
			ctx.fillStyle = phaseColor(PAL.cloud, t);
			for (const c of scenery.clouds)
			{
				const x = ((c.x + time * 4) % (W + 40)) - 30;
				ctx.fillRect(Math.trunc(x), c.y, c.w, 4);
				ctx.fillRect(Math.trunc(x + 4), c.y - 3, c.w - 10, 3);
				ctx.fillRect(Math.trunc(x + 8), c.y - 5, 7, 2);
			}
			ctx.globalAlpha = 1;
		}
		ctx.fillStyle = phaseColor(PAL.hillFar, t);
		for (const [i, y] of scenery.hillFar.entries()) ctx.fillRect(i, y, 1, GROUND - y);
		ctx.fillStyle = phaseColor(PAL.hillNear, t);
		for (const [i, y] of scenery.hillNear.entries()) ctx.fillRect(i, y, 1, GROUND - y);
		ctx.fillStyle = phaseColor(PAL.grass, t);
		ctx.fillRect(0, GROUND, W, 4);
		ctx.fillStyle = phaseColor(PAL.grassHi, t);
		ctx.fillRect(0, GROUND, W, 1);
		for (const gx of scenery.tufts)
		{
			ctx.fillRect(gx, GROUND - 1, 1, 1);
			ctx.fillRect(gx + 2, GROUND - 2, 1, 2);
		}
		ctx.fillStyle = phaseColor(PAL.dirt, t);
		ctx.fillRect(0, GROUND + 4, W, H - GROUND - 4);
		ctx.fillStyle = "rgba(0,0,0,.18)";
		for (let i = 0; i < W; i += 7) ctx.fillRect((i * 13) % W, GROUND + 8 + (i % 3) * 4, 2, 1);
	}

	function drawSword(s: Sword): void
	{
		const img = spr.swords[s.type];
		const w = 5 * s.sc;
		const h = 13 * s.sc;
		// A sword stuck in the ground fades out over its last moments.
		if (s.stuck > 0 && s.stuck < 0.3) ctx.globalAlpha = s.stuck / 0.3;
		if (s.bounced)
		{
			ctx.save();
			ctx.translate(s.x + w / 2, s.y + h / 2);
			ctx.rotate(s.rot);
			ctx.drawImage(img, -w / 2, -h / 2, w, h);
			ctx.restore();
		}
		else
		{
			if (s.type === "fast" && !s.stuck)
			{
				ctx.fillStyle = "rgba(255,255,255,.25)";
				ctx.fillRect(Math.round(s.x) + 2, Math.round(s.y) - 6, 1, 6);
			}
			ctx.drawImage(img, Math.round(s.x), Math.round(s.y), w, h);
		}
		ctx.globalAlpha = 1;
	}

	function drawCapy(g: Game): void
	{
		const {capy} = g;
		const left = capy.face < 0 ? 1 : 0;
		const x = Math.round(capy.x - 8);
		if (g.mode === "over")
		{
			ctx.drawImage(spr.capySleep[left], x, CAPY_Y + 2);
			for (const z of g.zzz)
			{
				ctx.globalAlpha = Math.max(0, 1 - z.t / 2.4);
				const sc = z.t > 0.8 ? 2 : 1;
				ctx.drawImage(spr.zzz, Math.round(z.x), Math.round(z.y), 4 * sc, 4 * sc);
			}
			ctx.globalAlpha = 1;
			return;
		}
		// The capybara blinks while it can't be hurt again.
		if (g.invuln > 0 && Math.floor(g.invuln * 12) % 2 === 0) return;
		if (flying(g))
		{
			const y = Math.round(capy.y + Math.sin(g.time * 5) * 1.5);
			const sw = Math.max(4, 12 - Math.round((CAPY_Y - capy.y) / 20));
			ctx.fillStyle = "rgba(0,0,0,.18)";
			ctx.fillRect(Math.round(capy.x - sw / 2), GROUND - 1, sw, 1);
			// In the last 3 seconds of flight, the golden glow blinks as a warning.
			const ending = capy.mode === "land" || g.flyT < 3;
			if (!ending || Math.floor(g.time * 8) % 2 === 0)
			{
				ctx.fillStyle = "rgba(255,226,122,.85)";
				const r = 11;
				for (let a = 0; a < Math.PI * 2; a += 0.35)
				{
					const aa = a + g.time * 2;
					ctx.fillRect(Math.round(capy.x + Math.cos(aa) * r), Math.round(y + 5 + Math.sin(aa) * r), 1, 1);
				}
			}
			const flap = Math.floor(g.time * 12) % 2;
			ctx.drawImage(spr.capyA[left], x, y);
			ctx.drawImage((flap ? spr.wingUp : spr.wingDown)[left], left ? x + 6 : x + 2, y - 3);
			return;
		}
		const frame = g.moving || g.mode === "title" ? Math.floor(g.walkT * 10) % 2 : 0;
		const img = (frame ? spr.capyB : spr.capyA)[left];
		const bob = g.moving && frame ? -1 : 0;
		ctx.fillStyle = "rgba(0,0,0,.2)";
		ctx.fillRect(x + 2, GROUND - 1, 12, 1);
		ctx.drawImage(img, x, CAPY_Y + bob);
	}

	function drawShield(g: Game): void
	{
		if (g.shieldHits <= 0 || g.mode !== "play" || flying(g)) return;
		const cx = g.capy.x;
		const cy = CAPY_Y + 3;
		const r = 12 + Math.round(Math.sin(g.time * 6) * 0.6);
		ctx.fillStyle = "rgba(95,230,255,.16)";
		pixelCircle(cx, cy, r);
		ctx.fillStyle = `rgba(160,245,255,${0.75 + 0.25 * Math.sin(g.time * 8)})`;
		for (let a = 0; a < Math.PI * 2; a += 0.06)
			ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1);
		ctx.fillStyle = "#ffffff";
		ctx.fillRect(Math.round(cx - 6), Math.round(cy - 8), 2, 1);
		ctx.fillRect(Math.round(cx - 8), Math.round(cy - 6), 1, 2);
		// How many more hits the bubble blocks.
		const label = String(g.shieldHits);
		drawText(ctx, label, Math.round(cx - textWidth(label) / 2), Math.round(cy - r - 7), "#7ff3ff");
	}

	function drawHUD(g: Game): void
	{
		if (g.mode === "title") return;
		for (let i = 0; i < MAX_HEARTS; i++) ctx.drawImage(i < g.hearts ? spr.heartFull : spr.heartEmpty, 3 + i * 8, 3);
		for (let i = 0; i < MAX_CHEATS; i++)
			ctx.drawImage(i < g.cheats ? spr.bubFull : spr.bubEmpty, W - 3 - (MAX_CHEATS - i) * 7, 4);
		// Blocks per bubble, under the bubble icons.
		const bl = `x${blocksPerCheat(g)}`;
		drawText(ctx, bl, W - 4 - textWidth(bl), 12, "#7ff3ff");
		// The wings meter: progress to the next flight, or flight time left.
		ctx.drawImage(spr.wingIcon, 3, 12);
		ctx.fillStyle = "#3a2f52";
		ctx.fillRect(10, 13, 40, 3);
		if (flying(g))
		{
			ctx.fillStyle = g.flyT < 3 && Math.floor(g.time * 8) % 2 ? "#ffffff" : "#ffe27a";
			ctx.fillRect(10, 13, Math.max(0, Math.round((40 * g.flyT) / FLY_TIME)), 3);
		}
		else
		{
			ctx.fillStyle = "#ffe27a";
			ctx.fillRect(10, 13, Math.round((40 * g.flyProg) / FLY_EVERY), 3);
			drawText(ctx, String(FLY_EVERY - g.flyProg), 53, 12, "#ffe27a");
		}
		if (g.storm)
		{
			const n = String(g.storm.left);
			const w = 7 + textWidth(n);
			const x0 = Math.round(W / 2 - w / 2);
			ctx.drawImage(spr.swords.storm, x0, 2);
			drawText(ctx, n, x0 + 8, 6, Math.floor(g.time * 4) % 2 ? "#ff6a8a" : "#ffd0dc");
		}
		// Bombs: icons, plus progress to the next one.
		for (let i = 0; i < MAX_BOMBS; i++) ctx.drawImage(i < g.bombs ? spr.bomb : spr.bombEmpty, 3 + i * 8, 19);
		if (g.bombs < MAX_BOMBS)
		{
			ctx.fillStyle = "#3a2f52";
			ctx.fillRect(28, 22, 22, 3);
			ctx.fillStyle = "#ffb347";
			ctx.fillRect(28, 22, Math.round((22 * g.bombProg) / BOMB_EVERY), 3);
			drawText(ctx, String(BOMB_EVERY - g.bombProg), 53, 21, "#ffb347");
		}
		if (g.slowT > 0)
		{
			ctx.drawImage(spr.powerUps.clock, 3, 28);
			ctx.fillStyle = "#3a2f52";
			ctx.fillRect(12, 30, 38, 3);
			ctx.fillStyle = "#ffd35a";
			ctx.fillRect(12, 30, Math.round((38 * g.slowT) / 5), 3);
		}
	}

	return (g: Game): void =>
	{
		ctx.save();
		if (g.shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * 4), Math.round((Math.random() - 0.5) * 4));
		drawBackground(g.phase, g.time);
		for (const s of g.swords) if (s.stuck > 0) drawSword(s);
		for (const p of g.pups)
			ctx.drawImage(spr.powerUps[p.type], Math.round(p.x), Math.round(p.y + Math.sin(p.t * 6)));
		drawCapy(g);
		drawShield(g);
		for (const s of g.swords) if (!(s.stuck > 0)) drawSword(s);
		for (const p of g.parts)
		{
			ctx.globalAlpha = Math.max(0, p.life / p.max);
			ctx.fillStyle = p.c;
			ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
		}
		ctx.globalAlpha = 1;
		if (g.slowT > 0 && g.mode === "play")
		{
			ctx.fillStyle = "rgba(120,160,255,.13)";
			ctx.fillRect(0, 0, W, H);
		}
		if (g.storm && g.mode === "play")
		{
			// The screen pulses red while a storm gathers, then glows faintly while it falls.
			const a = g.storm.idx === 0 ? 0.12 + 0.12 * Math.sin(g.time * 14) : 0.06;
			ctx.fillStyle = `rgba(255,40,90,${Math.max(0, a)})`;
			ctx.fillRect(0, 0, W, H);
		}
		if (g.boomT > 0)
		{
			const k = 1 - g.boomT / 0.6;
			ctx.fillStyle = `rgba(255,190,80,${0.55 * (1 - k)})`;
			const r = Math.round(10 + k * 220);
			for (let a = 0; a < Math.PI * 2; a += 0.02)
				ctx.fillRect(Math.round(g.capy.x + Math.cos(a) * r), Math.round(g.capy.y + 5 + Math.sin(a) * r), 2, 2);
			ctx.fillStyle = `rgba(255,255,255,${Math.max(0, 0.7 - k * 1.4)})`;
			ctx.fillRect(0, 0, W, H);
		}
		ctx.restore();
		drawHUD(g);
	};
}
