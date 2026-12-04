import {initAudio, play, toggleMute} from "./audio.ts";
import {loadBest, saveBest} from "./best.ts";
import {H, W} from "./constants.ts";
import {byId} from "./dom.ts";
import type {Effects} from "./effects.ts";
import {click, doubleClick, GAME_KEYS, keyDown, keyUp, leave, pointTo, touch} from "./input.ts";
import {createRenderer} from "./render.ts";
import {tick, togglePause, throwBomb} from "./rules.ts";
import {bombButton, screenHtml, topbar} from "./screens.ts";
import {createSprites} from "./sprites.ts";
import {type Game, newGame} from "./state.ts";

/** Seconds; a frame that took longer, such as the first after the tab comes back, counts as this long. */
const MAX_FRAME = 0.05;

// Reaches localStorage only inside the calls, which loadBest and saveBest guard, since even reading the global can
// throw where storage is blocked.
const storage: Pick<Storage, "getItem" | "setItem"> =
{
	getItem: (key) => localStorage.getItem(key),
	setItem: (key, value) =>
	{
		localStorage.setItem(key, value);
	},
};

export type Runtime =
{
	game: Game;
	fx: Effects;
};

function createEffects(game: Game): Effects
{
	const overlay = byId("overlay");
	const toastEl = byId("toast");
	const mute = byId("mute");
	return {
		random: Math.random,
		now: () => performance.now(),
		sound: play,
		toast: (text, color) =>
		{
			toastEl.textContent = text;
			toastEl.style.color = color;
			// Restarts the animation for a toast that replaces one still showing.
			toastEl.classList.remove("show");
			void toastEl.offsetWidth;
			toastEl.classList.add("show");
		},
		show: (screen) =>
		{
			const {className, html} = screenHtml(game, screen);
			overlay.className = className;
			overlay.innerHTML = html;
		},
		toggleMute: () =>
		{
			mute.textContent = toggleMute() ? "SND OFF" : "SND ON";
		},
		saveBest: (best) =>
		{
			saveBest(storage, best);
		},
	};
}

/** Starts the game on its title screen and runs its animation loop. */
export function initGame(): Runtime
{
	const canvas = byId("c");
	const ctx = canvas instanceof HTMLCanvasElement ? canvas.getContext("2d") : null;
	if (!ctx) throw new Error("This browser can't draw on a canvas");
	const render = createRenderer(ctx, createSprites());
	const game = newGame(loadBest(storage));
	const fx = createEffects(game);
	const bomb = byId("bombBtn");
	fx.show("title");

	// Only touches the DOM when what it shows has changed.
	const shown: Record<string, string> = {};
	const showText = (id: string, text: string): void =>
	{
		if (shown[id] === text) return;
		shown[id] = text;
		byId(id).textContent = text;
	};

	let lastFrame = performance.now();
	const loop = (now: number): void =>
	{
		const dt = Math.min(MAX_FRAME, (now - lastFrame) / 1000);
		lastFrame = now;
		tick(game, fx, dt);
		render(game);
		for (const [id, text] of Object.entries(topbar(game))) showText(id, text);
		const button = bombButton(game);
		if (bomb.className !== button.className) bomb.className = button.className;
		showText("bombBtn", button.text);
		requestAnimationFrame(loop);
	};
	requestAnimationFrame(loop);
	return {
		game,
		fx,
	};
}

/** Wires the keyboard, mouse and touch to the game. */
export function initInput({game, fx}: Runtime): void
{
	const stage = byId("stage");
	const canvas = byId("c");
	// From the window to the playfield's own pixels. A finger aims a little above itself, so it doesn't hide the capybara.
	const toPlayfield = (clientX: number, clientY: number): [number, number] =>
	{
		const r = canvas.getBoundingClientRect();
		return [((clientX - r.left) / r.width) * W, ((clientY - r.top) / r.height) * H - 6];
	};

	addEventListener("keydown", (e) =>
	{
		const key = e.key.toLowerCase();
		if (GAME_KEYS.includes(key)) e.preventDefault();
		initAudio();
		keyDown(game, fx, key, e.repeat);
	});
	addEventListener("keyup", (e) =>
	{
		keyUp(game, e.key.toLowerCase());
	});

	stage.addEventListener("mousemove", (e) =>
	{
		pointTo(game, ...toPlayfield(e.clientX, e.clientY));
	});
	stage.addEventListener("mousedown", () =>
	{
		initAudio();
		click(game, fx);
	});
	stage.addEventListener("dblclick", (e) =>
	{
		e.preventDefault();
		doubleClick(game, fx);
	});
	stage.addEventListener(
		"touchstart",
		(e) =>
		{
			e.preventDefault();
			initAudio();
			const t = e.changedTouches[0];
			if (t) touch(game, fx, t.clientX, t.clientY, ...toPlayfield(t.clientX, t.clientY));
		},
		{
			passive: false,
		},
	);
	stage.addEventListener(
		"touchmove",
		(e) =>
		{
			e.preventDefault();
			const t = e.changedTouches[0];
			if (t) pointTo(game, ...toPlayfield(t.clientX, t.clientY));
		},
		{
			passive: false,
		},
	);

	// The bomb and mute buttons sit on the stage, so they keep their presses from reaching it.
	const bomb = byId("bombBtn");
	for (const type of ["mousedown", "touchstart"])
		bomb.addEventListener(
			type,
			(e) =>
			{
				e.stopPropagation();
				e.preventDefault();
				initAudio();
				throwBomb(game, fx);
			},
			{
				passive: false,
			},
		);
	for (const type of ["dblclick", "mousemove"])
		bomb.addEventListener(type, (e) =>
		{
			e.stopPropagation();
		});
	const mute = byId("mute");
	mute.addEventListener("click", (e) =>
	{
		e.stopPropagation();
		initAudio();
		fx.toggleMute();
		mute.blur();
	});

	addEventListener("blur", () =>
	{
		leave(game, fx);
	});
	document.addEventListener("visibilitychange", () =>
	{
		if (document.hidden && game.mode === "play") togglePause(game, fx);
	});
}
