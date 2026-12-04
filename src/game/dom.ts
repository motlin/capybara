/** The element with this id, which the page's markup always has. */
export function byId(id: string): HTMLElement
{
	const el = document.getElementById(id);
	if (!el) throw new Error(`#${id} is missing from the page`);
	return el;
}
