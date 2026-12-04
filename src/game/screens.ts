import type {Screen} from "./effects.ts";
import {blocksPerCheat, fmtTime, score} from "./scoring.ts";
import type {Game} from "./state.ts";

const TITLE = `
<div class="title">CAPYBARA<br>RUN RUN</div>
<div class="sub">Swords are falling from the sky!</div>
<div class="sub dim">Dodge them. Every dodge makes<br>them fall a little faster.</div>
<div class="sub gap">10 hearts &middot; 5 bubble shields<br>Each bubble blocks 5 hits</div>
<div class="sub gap wings">Every 30 dodges: grow WINGS!<br>Fly 20 sec, swords go right through you</div>
<div class="sub dim">When you land, bubbles block more:<br>10, 20, 30, 40, 60, 80...</div>
<div class="sub gap storms">Swords grow bigger as you go!<br>SWORD STORMS: 100, 200... up to 500!<br>Find the gap to survive.</div>
<div class="sub gap bombs">Every 20 dodges: get a BOMB (hold 3)<br>Press B to blow up every sword,<br>even a whole storm!</div>
<div class="sub dim gap">Catch: <span class="orange">orange</span> +5 &middot; <span class="melon">melon</span> +1 heart<br><span class="clock">clock</span> slow-mo &middot; <span class="star">star</span> +1 bubble</div>`;

type Overlay =
{
	className: string;
	html: string;
};

/** The overlay's class and contents for a screen; the overlay hides when there is no screen. */
export function screenHtml(g: Game, screen: Screen): Overlay
{
	const best = `BEST ${g.best.score} &middot; ${fmtTime(g.best.time)}`;
	if (screen === null)
		return {
			className: "hidden",
			html: "",
		};
	if (screen === "title")
		return {
			className: "",
			html: `${TITLE}
${g.best.score ? `<div class="sub gap">${best}</div>` : ""}
<div class="blink">PRESS SPACE OR TAP TO START</div>`,
		};
	if (screen === "paused")
		return {
			className: "",
			html: `<div class="big">PAUSED</div><div class="blink">Press P or tap to resume</div>`,
		};
	return {
		className: "over",
		html: `<div class="panel">
<div class="big">NAP TIME...</div>
<div class="sub dim">The capybara is too tired to run.</div>
${g.newBest ? '<div class="new">NEW HIGH SCORE!</div>' : ""}
<div class="sub gap-sm">SCORE ${score(g)}</div>
<div class="sub">TIME ${fmtTime(g.elapsed)} &middot; DODGED ${g.dodged}</div>
<div class="sub dim">Blocked ${g.blocked} &middot; Bonus ${g.bonus}</div>
<div class="sub dim">Flights ${g.flights} &middot; Bubbles blocked ${blocksPerCheat(g)} each</div>
<div class="sub dim">Storms survived ${g.stormsDone} &middot; Storm swords dodged ${g.stormDodged}</div>
<div class="sub dim">Bombs used ${g.bombsUsed}</div>
<div class="sub gap-sm record">${best}</div>
<div class="blink">SPACE OR TAP TO PLAY AGAIN</div>
</div>`,
	};
}

/** The numbers in the bar above the playfield, by the id of the element that shows each. */
export function topbar(g: Game): Record<"score" | "time" | "dodged" | "best", string>
{
	return {
		score: String(score(g)),
		time: fmtTime(g.elapsed),
		dodged: String(g.dodged),
		best: String(Math.max(g.best.score, g.mode === "play" ? score(g) : 0)),
	};
}

/** The bomb button shows during a run, greyed out with no bombs to throw. */
export const bombButton = (
	g: Game,
):
{
	className: string;
	text: string;
} => (
{
	className: g.mode === "play" ? (g.bombs > 0 ? "" : "empty") : "hidden",
	text: `BOMB ${g.bombs}`,
});
