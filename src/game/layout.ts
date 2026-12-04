import {H, W} from "./constants.ts";
import {byId} from "./dom.ts";

/**
 * Scales the playfield to fit the window, by half steps from 2x up so the pixels stay crisp, and sizes the bars above
 * and below it to match. The page's type scales with it through the --s property.
 */
function resize(): void
{
	const availW = innerWidth - 24;
	const availH = innerHeight - 24 - 36 - 40;
	let s = Math.min(availW / W, availH / H);
	s = s >= 2 ? Math.floor(s * 2) / 2 : Math.max(1, s);
	const canvas = byId("c");
	canvas.style.width = `${W * s}px`;
	canvas.style.height = `${H * s}px`;
	document.documentElement.style.setProperty("--s", s.toFixed(2));
	for (const id of ["topbar", "help"]) byId(id).style.width = `${W * s + 8}px`;
}

export function initLayout(): void
{
	addEventListener("resize", resize);
	resize();
}
