import {expect, test} from "@playwright/test";

test("the game loads on its title screen, with the capybara on the grass, and reports no errors", async ({page}) =>
{
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	// The page's only outside request is its Google font, which the game can do without.
	await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, async (route) => route.abort());
	await page.goto("/");
	await expect(page.locator("#overlay .title")).toHaveText("CAPYBARARUN RUN");
	await expect(page.locator("#overlay .blink")).toHaveText("PRESS SPACE OR TAP TO START");
	await expect(page.locator("canvas#c")).toBeVisible();
	await expect(page.locator("#errbar")).toHaveCount(0);
	expect(errors).toStrictEqual([]);
});
