import type { APIRoute } from "astro";
import { bookKey } from "../data/shelves";
import { atlas } from "../utils/atlas";
import type { NoteTitle } from "../utils/note-search";
import { getNotes } from "../utils/notes";

// Use exactly the public catalogue behind the homepage. No bodies or graph.
export const GET: APIRoute = async () => {
	const { ordered } = atlas(await getNotes());
	const titles = ordered.map((note): NoteTitle => {
		const { id, url, title, label, aliases, section, lane, order, area } =
			bookKey(note);
		return { id, url, title, label, aliases, section, lane, order, area };
	});
	return Response.json(titles);
};
