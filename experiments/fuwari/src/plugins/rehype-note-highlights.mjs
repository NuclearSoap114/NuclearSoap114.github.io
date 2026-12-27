const notePath = /(?:^|\/)src\/content\/notes\/semester\/xi-theory\/notes\/(?:导论至第五章|第六至第十章|第十一至第十七章|习概复习总纲|材料分析与论述题模板|简答题题库)\.md$/u;
const containers = new Set(["section", "blockquote", "ol", "ul", "table", "thead", "tbody", "tr"]);
const prose = new Set(["p", "li", "th", "td", "strong", "em"]);

function splitHighlights(node, source, tag) {
	if (!node.value.includes("==")) return node;
	// A whole table cell like 甲==乙==丙 can be a chained comparison.
	if ((tag === "td" || tag === "th") && /^[\p{L}\p{N}_]+(?:==[\p{L}\p{N}_]+){2,}$/u.test(node.value.trim())) {
		return node;
	}

	// Markdown has already decoded escapes and entities. Leave ambiguous text alone.
	const pos = node.position;
	if (pos && /\\=|&(?:equals|#0*61|#x0*3d);/i.test(source.slice(pos.start.offset, pos.end.offset))) {
		return node;
	}

	const parts = [];
	let start = 0;
	// These notes mark single Chinese terms. Exclude operators, whitespace and longer runs.
	for (const match of node.value.matchAll(/(?<![\\=\w])==([^\s=]+)==(?![=\w])/gu)) {
		if (!/\p{Script=Han}/u.test(match[1])) continue;
		if (match.index > start) parts.push({ type: "text", value: node.value.slice(start, match.index) });
		parts.push({
			type: "element",
			tagName: "mark",
			properties: {},
			children: [{ type: "text", value: match[1] }],
		});
		start = match.index + match[0].length;
	}
	if (!start) return node;
	if (start < node.value.length) parts.push({ type: "text", value: node.value.slice(start) });
	return parts;
}

export function rehypeNoteHighlights() {
	return (tree, file) => {
		if (!notePath.test(file.path?.replaceAll("\\", "/"))) return;
		const source = String(file.value ?? "");

		function visit(parent) {
			const inProse = prose.has(parent.tagName);
			if (!inProse && parent.type !== "root" && !containers.has(parent.tagName)) return;
			if (inProse && parent.children.some((child) => child.type === "raw")) return;
			parent.children = parent.children.flatMap((child) => {
				if (inProse && child.type === "text") return splitHighlights(child, source, parent.tagName);
				visit(child);
				return child;
			});
		}
		visit(tree);
	};
}
