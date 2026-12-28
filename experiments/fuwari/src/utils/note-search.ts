import type { Entry } from "../data/shelves";

export type NoteTitle = Pick<
	Entry,
	"id" | "url" | "title" | "label" | "aliases" | "section" | "lane" | "order"
>;

export type Hit = {
	url: string;
	title: string;
	caption?: string;
	excerpt?: string;
};

const alternateNames: Record<string, string> = {
	"read-loop": "读入输出 标准输入输出 I/O",
	dp: "dynamic programming",
	knapsack: "01背包 0-1背包",
	prefix: "prefix sum 一维前缀和",
	"bit-tree": "Fenwick tree",
	graph: "广搜 深搜 广度优先搜索 深度优先搜索",
	flow: "网络流",
	"tree-dp": "树上DP 树形动态规划",
	dijkstra: "迪杰斯特拉 迪克斯特拉",
};

const fold = (text: string) => text.normalize("NFKC").toLowerCase().trim();
const compact = (text: string) => fold(text).replace(/[\s、·,:?!_—-]+/g, "");

// "DP" must not turn up "UDP". Test the original spacing for abbreviations.
function matchTerm(word: string, normalize = compact) {
	if (/^[a-z]{2,3}$/.test(word)) {
		const token = new RegExp(`(^|[^a-z])${word}($|[^a-z])`);
		return (text: string) => token.test(fold(text));
	}
	if (word.includes("*") || word.includes("+"))
		return (text: string) => fold(text).includes(word);
	return (text: string) => normalize(text).includes(word);
}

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
	const words = query.split(/\s+/).map(compact).filter(Boolean);
	const matches = matchTerm(needle);
	const tests = words.map((word) => matchTerm(word));

	function rank(note: NoteTitle) {
		const title = compact(note.title);
		const label = compact(note.label);
		if (title === needle) return 9;
		if (label === needle || compact(note.id) === needle) return 8;
		if (title.startsWith(needle) && matches(note.title)) return 7;
		if (matches(note.title) || matches(note.label)) return 6;

		const names = `${note.aliases} ${alternateNames[note.id] ?? ""}`;
		const aliases = names.split(/\s+/).map(compact);
		if (aliases.includes(needle)) return 5;
		if (compact(note.lane) === needle) return 4;
		if (aliases.some(matches)) return 3;
		// Keep English abbreviations from crossing word boundaries.
		if (words.length > 1) {
			if (compact(names).includes(needle)) return 3;
			const fields = [note.title, note.label, note.lane, ...aliases];
			if (fields.some((field) => tests.every((test) => test(field)))) return 2;
			if (tests.every((test) => fields.some(test))) return 1;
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
	return [...unique.values()];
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
