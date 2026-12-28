export const fold = (text: string) =>
	text.normalize("NFKC").toLowerCase().trim();
export const compact = (text: string) =>
	fold(text).replace(/[\s、·,:?!_—-]+/g, "");
const abbreviation = /^[a-z]{2,3}$/;

// Keep word boundaries for abbreviations like DP and BIT, and literal C++ / A*.
export function matchTerm(word: string, normalize = compact) {
	if (abbreviation.test(word)) {
		const token = new RegExp(`(^|[^a-z])${word}($|[^a-z])`);
		return (text: string) => token.test(fold(text));
	}
	if (word.includes("*") || word.includes("+"))
		return (text: string) => fold(text).includes(word);
	return (text: string) => normalize(text).includes(word);
}

export function lessonTerms(query: string) {
	return fold(query)
		.split(/\s+/)
		.filter(Boolean)
		.map((word) => {
			const token = compact(word);
			if (!token || abbreviation.test(token)) return matchTerm(word, fold);
			return matchTerm(token);
		});
}

export function lessonSearch(query: string) {
	const tests = lessonTerms(query);
	return (text: string) => tests.every((test) => test(text));
}
