// The scene's colors at three points in the day: noon, sunset and night. A phase of 0 is noon, 1 is sunset and 2 is
// night, and the colors in between are mixed. The day wears on as the dodges pile up.
export const PAL =
{
	skyTop: ["#4fb6ef", "#4a2f80", "#070b24"],
	skyBot: ["#c4ecff", "#ff9a52", "#232a62"],
	hillFar: ["#86c46e", "#9a5f7a", "#1c2848"],
	hillNear: ["#4f9a48", "#6a3f5a", "#131d36"],
	grass: ["#5fc23f", "#5f9a3a", "#1f4a2c"],
	grassHi: ["#8fe060", "#8fbf50", "#2f6a3c"],
	dirt: ["#8a5a32", "#6a4028", "#2f2016"],
	cloud: ["#ffffff", "#ffc1a8", "#3a4272"],
} satisfies Record<string, [string, string, string]>;

type Rgb = [number, number, number];

const hex = (h: string): Rgb => [
	Number.parseInt(h.slice(1, 3), 16),
	Number.parseInt(h.slice(3, 5), 16),
	Number.parseInt(h.slice(5, 7), 16),
];

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

function mixRGB(c1: string, c2: string, t: number): Rgb
{
	const a = hex(c1);
	const b = hex(c2);
	return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export const rgb = ([r, g, b]: Rgb): string => `rgb(${Math.trunc(r)},${Math.trunc(g)},${Math.trunc(b)})`;

export const mix = (c1: string, c2: string, t: number): string => rgb(mixRGB(c1, c2, t));

export const phaseRGB = ([noon, sunset, night]: [string, string, string], t: number): Rgb =>
	t <= 1 ? mixRGB(noon, sunset, t) : mixRGB(sunset, night, t - 1);

export const phaseColor = (colors: [string, string, string], t: number): string => rgb(phaseRGB(colors, t));
