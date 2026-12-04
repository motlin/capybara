import {expect, type Page, test} from "@playwright/test";

/** The leftmost column of the capybara's fur on the playfield, read off the canvas, or null when it isn't drawn. */
const capyX = async (page: Page): Promise<number | null> =>
	page.evaluate(() =>
	{
		const canvas = document.querySelector("canvas#c");
		if (!(canvas instanceof HTMLCanvasElement)) return null;
		const {data, width} = canvas.getContext("2d")?.getImageData(0, 200, canvas.width, 25) ??
		{
			data: [],
			width: 0,
		};
		let left: number | null = null;
		for (let i = 0; i < data.length; i += 4)
		{
			// The fur color #a8693a, which nothing else on the playfield uses.
			if (data[i] === 0xa8 && data[i + 1] === 0x69 && data[i + 2] === 0x3a)
			{
				const x = (i / 4) % width;
				left = left === null ? x : Math.min(left, x);
			}
		}
		return left;
	});

/** Lets the game run a few animation frames. */
const frames = async (page: Page, n: number): Promise<void> =>
	page.evaluate(async (count) =>
	{
		for (let i = 0; i < count; i++)
			await new Promise((resolve) =>
			{
				requestAnimationFrame(resolve);
			});
	}, n);

test("space starts a run, the arrow keys move the capybara, and P pauses and resumes it", async ({page}) =>
{
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, async (route) => route.abort());
	await page.goto("/");
	const overlay = page.locator("#overlay");
	await expect(overlay.locator(".blink")).toHaveText("PRESS SPACE OR TAP TO START");

	await page.keyboard.press("Space");
	await expect(overlay).toHaveClass("hidden");
	const started =
	{
		bomb: [await page.locator("#bombBtn").getAttribute("class"), await page.locator("#bombBtn").textContent()],
		x: await capyX(page),
	};

	await page.keyboard.down("ArrowRight");
	await expect.poll(async () => capyX(page)).toBeGreaterThan(110);
	await page.keyboard.up("ArrowRight");

	await page.keyboard.press("p");
	await expect(overlay).not.toHaveClass("hidden");
	const paused = await capyX(page);
	await page.keyboard.down("ArrowLeft");
	await frames(page, 15);
	const pausedText = await overlay.innerText();
	const stillPaused = await capyX(page);
	await page.keyboard.up("ArrowLeft");

	await page.keyboard.press("p");
	await expect(overlay).toHaveClass("hidden");
	expect(
		{
			started,
			pausedText,
			held: stillPaused === paused,
			errors,
		},
	).toStrictEqual(
		{
			started:
			{
				bomb: ["empty", "BOMB 0"],
				x: 83,
			},
			pausedText: "PAUSED\nPress P or tap to resume",
			held: true,
			errors: [],
		},
	);
});
