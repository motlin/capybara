import type {Capy, PowerUp, Sword} from "./state.ts";

export type Rect =
{
	l: number;
	r: number;
	t: number;
	b: number;
};

/** Whether two rectangles overlap. Rectangles that only touch along an edge do not. */
export const hitRect = (a: Rect, b: Rect): boolean => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;

/** What a sword can hit: a flying capybara's whole body, the bubble when it is up, or else just the back. */
export function capyRect(capy: Capy, shielded: boolean): Rect
{
	if (capy.mode !== "ground")
		return {
			l: capy.x - 9,
			r: capy.x + 9,
			t: capy.y - 4,
			b: capy.y + 11,
		};
	if (shielded)
		return {
			l: capy.x - 12,
			r: capy.x + 12,
			t: capy.y - 8,
			b: capy.y + 12,
		};
	return {
		l: capy.x - 6,
		r: capy.x + 6,
		t: capy.y + 3,
		b: capy.y + 11,
	};
}

/** The blade of a sword, below its hilt; the hilt and crossguard never hurt. */
export const bladeRect = (s: Sword): Rect => (
{
	l: s.x + s.sc,
	r: s.x + 4 * s.sc,
	t: s.y + 4 * s.sc,
	b: s.y + 13 * s.sc,
});

/** Where the capybara catches fruit: a little wider than its body, whether or not it is flying. */
export const catchRect = (capy: Capy): Rect => (
{
	l: capy.x - 8,
	r: capy.x + 8,
	t: capy.y - 2,
	b: capy.y + 11,
});

export const pickupRect = (p: PowerUp): Rect => (
{
	l: p.x,
	r: p.x + 7,
	t: p.y,
	b: p.y + 7,
});
