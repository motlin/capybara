import {BEST_KEY} from "./constants.ts";
import type {Best} from "./state.ts";

type Store = Pick<Storage, "getItem" | "setItem">;

/** The best score and longest run so far, or zeros when there are none or storage is unreadable. */
export function loadBest(store: Store): Best
{
	try
	{
		const saved: unknown = JSON.parse(store.getItem(BEST_KEY) ?? "null");
		if (typeof saved === "object" && saved !== null && "score" in saved && typeof saved.score === "number")
			return {
				score: saved.score,
				time: "time" in saved && typeof saved.time === "number" ? saved.time : 0,
			};
	}
	catch
	{
		// Storage is unavailable or holds something unreadable.
	}
	return {
		score: 0,
		time: 0,
	};
}

export function saveBest(store: Store, best: Best): void
{
	try
	{
		store.setItem(BEST_KEY, JSON.stringify(best));
	}
	catch
	{
		// Storage is unavailable, so the record lasts until the page closes.
	}
}
