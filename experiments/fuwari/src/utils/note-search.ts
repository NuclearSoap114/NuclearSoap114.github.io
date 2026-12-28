import type { Entry } from "../data/shelves";
import { shelves, subjects, type Shelf } from "../data/subject-labels.ts";
import { compact, fold, lessonTerms, matchTerm } from "./lesson-terms.ts";

export type NoteTitle = Pick<
	Entry,
	"id" | "url" | "title" | "label" | "aliases" | "section" | "lane" | "order" | "area"
>;

export type Hit = {
	url: string;
	title: string;
	caption?: string;
	excerpt?: string;
};

// Pagefind returns readable Unicode paths, the public catalogue encodes slugs.
// Distinct notes can share a title, e.g. TCP notes and TCP exercises.
function pageKey(url: string) {
	const path = url.split(/[?#]/, 1)[0].replace(/\/(index\.html)?$/, "");
	try {
		return decodeURIComponent(path).normalize();
	} catch {
		return path;
	}
}

export function findTitles(notes: NoteTitle[], query: string): Hit[] {
	const needle = compact(query);
	if (!needle) return [];
	const matches = matchTerm(needle);
	const tests = lessonTerms(query);
	const subject = (Object.keys(shelves) as Shelf[]).find(key =>
		compact(shelves[key]) === needle || compact(subjects[key]) === needle
	);

	function rank(note: NoteTitle) {
		// Check the original tokens before scoring compact forms (ST vs s-t).
		const aliases = note.aliases.split(/\s+/);
		const fields = [note.title, note.label, note.lane, ...aliases];
		if (subject && subject === note.area) return 1;
		const exactId = compact(note.id) === needle;
		if (!exactId && !tests.every((test) => fields.some(test))) return 0;
		const title = compact(note.title);
		const label = compact(note.label);
		if (title === needle) return 9;
		if (label === needle || exactId) return 8;
		if (title.startsWith(needle) && matches(note.title)) return 7;
		if (matches(note.title) || matches(note.label)) return 6;

		if (aliases.some((alias) => compact(alias) === needle)) return 5;
		if (compact(note.lane) === needle) return 4;
		if (aliases.some(matches)) return 3;
		if (tests.length > 1) {
			if (compact(note.aliases).includes(needle)) return 3;
			if (fields.some((field) => tests.every((test) => test(field)))) return 2;
			return 1;
		}
		return 0;
	}

	const ranked = notes
		.map((note) => ({ note, score: rank(note) }))
		.filter(({ score }) => score > 0)
		.sort((a, b) => b.score - a.score || a.note.order - b.note.order);
	const unique = new Map<string, Hit>();
	for (const { note } of ranked) {
		const key = pageKey(note.url);
		if (unique.has(key)) continue;
		const caption = [...new Set([note.lane, note.section])].join(" · ");
		unique.set(key, { url: note.url, title: note.title, caption });
	}
	const results = [...unique.values()];
	if (subject) {
		const count = notes.filter(note => note.area === subject).length;
		if (count) results.unshift({
			url: "/?home&area=" + subject, title: shelves[subject], caption: "学科 · " + count + " 篇"
		});
	}
	return results;
}

type Engine = Window["pagefind"];
type Match = Awaited<ReturnType<Engine["search"]>>["results"][number] & {
	id?: string;
	words?: number[];
};

// Pagefind can shorten a failed query to a single token. For a large list
// matching exactly that token, use the next token's positions to skip downloads.
// Keep short fragments (e.g. 位运算 in 移位运算) and engines without positions
// on the original path. Short phrases can start in the middle of another token.
async function candidates(
	engine: Engine,
	query: string,
	current: () => boolean,
) {
	const results: Match[] = (await engine.search(query)).results;
	if (
		query.length < 4 ||
		results.length <= 16 ||
		!/^[a-z0-9\p{Script=Han}]+$/iu.test(query) ||
		results.some((m) => !m.id || !m.words?.length)
	)
		return results;

	for (let n = 1; n <= 2 && n < query.length && current(); n++) {
		const prefix: Match[] = (await engine.search(`"${query.slice(0, n)}"`))
			.results;
		if (prefix.length !== results.length) continue;
		const starts = new Map(prefix.map((m) => [m.id, m.words?.[0]]));
		if (!results.every((m) => m.words?.some((pos) => starts.get(m.id) === pos)))
			continue;
		if (!current()) return [];
		const suffix: Match[] = (await engine.search(query[n])).results;
		if (suffix.some((m) => !m.id || !m.words)) return results;
		const next = new Map(suffix.map((m) => [m.id, new Set(m.words)]));
		return results.filter((m) =>
			m.words?.some((pos) => next.get(m.id)?.has(pos + 1)),
		);
	}
	return results;
}

export async function* searchBody(
	engine: Engine,
	query: string,
	titles: Hit[] | null,
	pageSize: number,
	current: () => boolean,
) {
	const seen = new Set(titles?.map((item) => pageKey(item.url)));
	const normalized = fold(query);
	const bodyText = (text: string) => fold(text).replace(/\s+/g, "");
	const tests = normalized
		.replace(/^"(.+)"$/, "$1")
		.split(/\s+/)
		.filter(Boolean)
		.map((word) => matchTerm(word, bodyText));
	if (!tests.length) return;
	const matches = titles
		? await candidates(engine, normalized, current)
		: (await engine.search(normalized)).results;
	for (let start = 0; current() && start < matches.length; start += pageSize) {
		const batch = matches.slice(start, start + pageSize);
		const items = await Promise.allSettled(batch.map((item) => item.data()));
		const hits: Hit[] = [];
		let partial = false;
		for (const result of items) {
			if (result.status === "rejected") {
				partial = true;
				continue;
			}
			const { url, meta, content, excerpt } = result.value;
			const key = pageKey(url);
			if (seen.has(key)) continue;
			const text = `${meta.title} ${content ?? excerpt.replace(/<\/?mark>/g, "")}`;
			if (!tests.every((test) => test(text))) continue;
			seen.add(key);
			hits.push({ url, title: meta.title, excerpt });
		}
		yield { hits, partial };
	}
}
