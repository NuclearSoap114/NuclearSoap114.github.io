<script lang="ts">
import Icon from "@iconify/svelte";
import { onMount } from "svelte";
import {
	findTitles,
	type Hit,
	type NoteTitle,
	searchBody,
} from "../utils/note-search";

export let scriptUrl: string;

const base = import.meta.env.BASE_URL.replace(/\/$/, "");
const pageSize = 8;
const closedClass = "float-panel-closed";

let panel: HTMLDivElement;
let desktopInput: HTMLInputElement;
let mobileInput: HTMLInputElement;
let mobileButton: HTMLButtonElement;
let expanded = false;
let keyword = "";
let composing = false;
let titles: Promise<NoteTitle[] | null>;
let engine: Promise<Window["pagefind"] | null>;
let body: ReturnType<typeof searchBody> | undefined;
let hits: Hit[] = [];
let limit = pageSize;
let warning = "";
let loading = false;
let requestId = 0;
let debounce: ReturnType<typeof setTimeout>;

async function withTimeout<T>(work: Promise<T>, delay = 8000) {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<never>((_, reject) => {
		timer = setTimeout(() => reject(new Error("Search timed out")), delay);
	});
	try {
		return await Promise.race([work, timeout]);
	} finally {
		clearTimeout(timer);
	}
}

async function getTitles(): Promise<NoteTitle[]> {
	const inline = document.querySelector(
		"book-atlas script[data-book]",
	)?.textContent;
	if (inline) return JSON.parse(inline);
	const response = await fetch(`${base}/search-titles.json`);
	if (!response.ok) throw new Error("Title index unavailable");
	return response.json();
}

async function getEngine(): Promise<Window["pagefind"]> {
	if (typeof window.pagefind?.search === "function") return window.pagefind;
	const index = await import(/* @vite-ignore */ scriptUrl);
	await index.options({ excerptLength: 20 });
	window.pagefind = index;
	return index;
}

// Fetch once on first intent, never on an ordinary page read.
function prepareSearch() {
	titles ??= withTimeout(getTitles(), 3500).catch(() => null);
	if (!import.meta.env.DEV)
		engine ??= withTimeout(getEngine()).catch(() => null);
}

// Only user actions open the panel. A late response must never reopen it.
function showDesktopPanel() {
	if (composing || document.activeElement !== desktopInput) return;
	prepareSearch();
	panel.classList.toggle(closedClass, !desktopInput.value.trim());
}

function finishComposition(event: CompositionEvent) {
	composing = false;
	const input = event.currentTarget as HTMLInputElement;
	keyword = input.value;
	if (input === desktopInput) showDesktopPanel();
}

function togglePanel() {
	prepareSearch();
	// Keep focus in the tap handler so mobile browsers open the keyboard.
	if (!panel.classList.toggle(closedClass))
		mobileInput.focus({ preventScroll: true });
}

function closePanel() {
	panel.classList.add(closedClass);
}

function handleEscape(event: KeyboardEvent) {
	if (
		event.key !== "Escape" ||
		event.isComposing ||
		composing ||
		panel.classList.contains(closedClass)
	)
		return;
	event.preventDefault();
	if (panel.contains(document.activeElement)) {
		(mobileButton.offsetWidth ? mobileButton : desktopInput).focus();
	}
	closePanel();
}

// Keep a look-ahead item so the last page never offers an empty "more" click.
// The generator advances over raw fragments, independent of accepted hit count.
async function fillPage(id: number, query: string) {
	if (hits.length > limit || import.meta.env.DEV) {
		loading = false;
		return;
	}
	loading = true;
	try {
		const index = await engine;
		if (id !== requestId) return;
		if (!index) {
			warning = "全文索引加载失败，可以先在笔记目录中查找。";
			return;
		}
		body ??= searchBody(
			index,
			query,
			warning ? null : hits,
			pageSize,
			() => id === requestId,
		);
		while (hits.length <= limit) {
			const batch = await withTimeout(body.next());
			if (id !== requestId || batch.done) return;
			if (batch.value.partial) warning = "部分正文暂时无法加载。";
			hits = [...hits, ...batch.value.hits];
		}
	} catch {
		if (id === requestId) warning = "全文搜索暂时不可用，请稍后重试。";
	} finally {
		if (id === requestId) loading = false;
	}
}

function loadMore() {
	if (loading) return;
	limit += pageSize;
	void fillPage(requestId, query);
}

async function scheduleSearch(
	query: string,
	isComposing: boolean,
	open: boolean,
) {
	clearTimeout(debounce);
	const id = ++requestId;
	body = undefined;
	hits = [];
	limit = pageSize;
	warning = "";
	loading = false;
	if (panel) panel.scrollTop = 0;
	if (!open || !query || isComposing) return;

	prepareSearch();
	loading = true;
	const notes = await titles;
	if (id !== requestId) return;
	if (notes) hits = findTitles(notes, query);
	else warning = "标题索引暂时不可用。";
	if (import.meta.env.DEV) warning = "开发模式下暂不支持全文搜索。";
	if (hits.length > limit || import.meta.env.DEV) {
		loading = false;
		return;
	}
	debounce = setTimeout(() => fillPage(id, query), 200);
}

$: query = keyword.trim();
$: scheduleSearch(query, composing, expanded);
$: results = hits.slice(0, limit);
$: notice =
	warning ||
	(expanded && query && !composing && !results.length
		? loading
			? "正在搜索…"
			: "没有找到相关内容，试试其他关键词。"
		: "");

onMount(() => {
	const fromShelf = (event: Event) => {
		const value = (event as CustomEvent).detail;
		if (typeof value !== "string" || !value.trim()) return;
		event.preventDefault();
		keyword = value;
		composing = false;
		const input = desktopInput.getClientRects().length ? desktopInput : mobileInput;
		input.value = value;
		panel.classList.remove(closedClass);
		window.scrollTo({ top: 0, behavior: "instant" });
		input.focus({ preventScroll: true });
	};
	window.addEventListener("notebook:search", fromShelf);
	// Layout also closes the panel on outside clicks and navigation.
	const observer = new MutationObserver(() => {
		expanded = !panel.classList.contains(closedClass);
	});
	observer.observe(panel, { attributes: true, attributeFilter: ["class"] });

	return () => {
		requestId++;
		clearTimeout(debounce);
		observer.disconnect();
		window.removeEventListener("notebook:search", fromShelf);
	};
});
</script>

<svelte:window on:keydown={handleEscape} />

<!-- search bar for desktop view -->
<div id="search-bar" class="hidden lg:flex transition-all items-center h-11 mr-2 rounded-lg
      bg-black/[0.04] hover:bg-black/[0.06] focus-within:bg-black/[0.06]
      dark:bg-white/5 dark:hover:bg-white/10 dark:focus-within:bg-white/10
">
    <Icon icon="material-symbols:search" class="absolute text-[1.25rem] pointer-events-none ml-3 transition my-auto text-black/30 dark:text-white/30"></Icon>
    <input type="search" aria-label="搜索笔记全文" placeholder="全文搜索" aria-controls="search-panel"
           bind:this={desktopInput} bind:value={keyword} autocomplete="off"
           on:input={showDesktopPanel} on:focus={showDesktopPanel} on:click={showDesktopPanel}
           on:compositionstart={() => { composing = true; closePanel(); }} on:compositionend={finishComposition}
           class="transition-all pl-10 text-sm bg-transparent outline-0
         h-full w-40 active:w-60 focus:w-60 text-black/50 dark:text-white/50"
    >
</div>

<!-- toggle btn for phone/tablet view -->
<button type="button" bind:this={mobileButton} on:click={togglePanel} aria-label="全文搜索"
        aria-controls="search-panel" aria-expanded={expanded} id="search-switch"
        class="btn-plain scale-animation lg:!hidden rounded-lg w-11 h-11 active:scale-90">
    <Icon icon="material-symbols:search" class="text-[1.25rem]"></Icon>
</button>

<!-- search panel -->
<div id="search-panel" bind:this={panel} class="float-panel float-panel-closed search-panel absolute md:w-[30rem]
top-20 left-4 md:left-[unset] right-4 shadow-2xl rounded-2xl p-2">

    <!-- search bar inside panel for phone/tablet -->
    <div id="search-bar-inside" class="flex relative lg:hidden transition-colors items-center h-11 rounded-xl
      bg-black/[0.04] hover:bg-black/[0.06] focus-within:bg-black/[0.06]
      dark:bg-white/5 dark:hover:bg-white/10 dark:focus-within:bg-white/10
  ">
        <Icon icon="material-symbols:search" class="absolute text-[1.25rem] pointer-events-none ml-3 transition my-auto text-black/30 dark:text-white/30"></Icon>
        <input type="search" aria-label="搜索笔记全文" placeholder="全文搜索"
               bind:this={mobileInput} bind:value={keyword} autocomplete="off"
               on:compositionstart={() => composing = true} on:compositionend={finishComposition}
               class="pl-10 absolute inset-0 text-base bg-transparent outline-0
               w-full text-black/50 dark:text-white/50"
        >
    </div>

    <!-- search results -->
    <div role="status" class={notice ? "text-sm text-75" : "sr-only"}>
        {#if notice}
            <p class="px-3 py-2">{notice}</p>
        {:else if results.length}
            已显示 {results.length} 条结果。{loading ? "正在搜索正文…" : hits.length > limit ? "可加载更多。" : ""}
        {/if}
    </div>
    {#each results as item (item.url)}
        <a href={item.url} on:click={closePanel}
           class="transition first-of-type:mt-2 lg:first-of-type:mt-0 group block
       rounded-xl text-lg px-3 py-2 hover:bg-[var(--btn-plain-bg-hover)] active:bg-[var(--btn-plain-bg-active)]">
            <div class="transition text-90 inline-flex font-bold group-hover:text-[var(--primary)]">
                {item.title}<Icon icon="fa6-solid:chevron-right" class="transition text-[0.75rem] translate-x-1 my-auto text-[var(--primary)]"></Icon>
            </div>
            <div class="transition text-sm text-50">
                {#if item.caption}{item.caption}{:else if item.excerpt}{@html item.excerpt}{/if}
            </div>
        </a>
    {/each}
    {#if hits.length > limit || (loading && limit > pageSize)}
        <button type="button" class="btn-plain w-full rounded-xl py-2 text-sm"
                disabled={loading} on:click={loadMore}>
            {loading ? "正在加载…" : "加载更多"}
        </button>
    {/if}
    {#if warning}
        <a class="block px-3 py-2 underline" href={base + "/notes/?q=" + encodeURIComponent(query)} on:click={closePanel}>在目录中查找</a>
    {/if}
</div>

<style>
  #search-bar:focus-within, #search-bar-inside:focus-within {
    outline: 2px solid var(--btn-content);
    outline-offset: 2px;
  }
  .search-panel.float-panel-closed {
    visibility: hidden;
  }
  .search-panel {
    transition-property: opacity, transform;
    max-height: calc(100vh - 100px);
    max-height: calc(100dvh - 100px);
    overflow-y: auto;
    overflow-wrap: anywhere;
    overscroll-behavior: contain;
  }
</style>
