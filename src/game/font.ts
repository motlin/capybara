// A 3 by 5 pixel font for the numbers drawn on the playfield itself.
const FONT: Record<string, string[]> =
{
	"0": ["xxx", "x.x", "x.x", "x.x", "xxx"],
	"1": [".x.", "xx.", ".x.", ".x.", "xxx"],
	"2": ["xxx", "..x", "xxx", "x..", "xxx"],
	"3": ["xxx", "..x", "xxx", "..x", "xxx"],
	"4": ["x.x", "x.x", "xxx", "..x", "..x"],
	"5": ["xxx", "x..", "xxx", "..x", "xxx"],
	"6": ["xxx", "x..", "xxx", "x.x", "xxx"],
	"7": ["xxx", "..x", ".x.", ".x.", ".x."],
	"8": ["xxx", "x.x", "xxx", "x.x", "xxx"],
	"9": ["xxx", "x.x", "xxx", "..x", "xxx"],
	x: ["...", "x.x", ".x.", "x.x", "..."],
};

export const textWidth = (str: string): number => str.length * 4 - 1;

/** Draws digits (and "x") at (x, y), with a drop shadow unless told otherwise. */
export function drawText(
	ctx: CanvasRenderingContext2D,
	str: string,
	x: number,
	y: number,
	color: string,
	shadow = true,
): void
{
	const draw = (ox: number, oy: number, c: string): void =>
	{
		ctx.fillStyle = c;
		for (let n = 0; n < str.length; n++)
			for (const [j, row] of (FONT[str.charAt(n)] ?? []).entries())
				for (let i = 0; i < row.length; i++)
					if (row.charAt(i) === "x") ctx.fillRect(ox + n * 4 + i, oy + j, 1, 1);
	};
	if (shadow) draw(x + 1, y + 1, "rgba(0,0,0,.6)");
	draw(x, y, color);
}
