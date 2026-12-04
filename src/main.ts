import {initErrorBar} from "./game/errors.ts";
import {initGame, initInput, type Runtime} from "./game/game.ts";
import {initLayout} from "./game/layout.ts";

// Boots the page in parts: the error bar, the game and its loop, the controls, and the layout. Each part starts on its
// own, so a failure in one leaves the others working and shows in the error bar.
initErrorBar();
let runtime: Runtime | undefined;
const parts = [
	(): void =>
	{
		runtime = initGame();
	},
	(): void =>
	{
		if (runtime) initInput(runtime);
	},
	initLayout,
];
for (const part of parts)
{
	try
	{
		part();
	}
	catch (error)
	{
		reportError(error);
	}
}
