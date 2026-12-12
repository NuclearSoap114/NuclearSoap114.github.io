<script lang="ts">
import Icon from "@iconify/svelte";
import { onMount } from "svelte";
import type { SearchResult } from "@/global";

type Matches = Awaited<ReturnType<Window["pagefind"]["search"]>>["results"];
type IndexState = "loading" | "ready" | "failed";
const pageSize = 8;
const closedClass = "float-panel-closed";

let panel: HTMLDivElement;
let desktopInput: HTMLInputElement;
let mobileInput: HTMLInputElement;
let mobileButton: HTMLButtonElement;
let expanded = false;
let keyword = "";
let composing = false;
let indexState: IndexState = "loading";
let matches: Matches = [];
let results: SearchResult[] = [];
let status = "";
let loading = false;
let requestId = 0;
let debounce: ReturnType<typeof setTimeout>;

// Only user actions open the panel. A late response must never reopen it.
function showDesktopPanel() {
	panel.classList.toggle(closedClass, !desktopInput.value.trim());
}

function togglePanel() {
	// Keep focus in the tap handler so mobile browsers open the keyboard.
	if (!panel.classList.toggle(closedClass)) mobileInput.focus({ preventScroll: true });
}

function closePanel() {
	panel.classList.add(closedClass);
}

function handleEscape(event: KeyboardEvent) {
	if (
		event.key !== "Escape" ||
		event.isComposing ||
		panel.classList.contains(closedClass)
	)
		return;
	event.preventDefault();
	if (panel.contains(document.activeElement)) {
		(mobileButton.offsetWidth ? mobileButton : desktopInput).focus();
	}
	closePanel();
}

async function loadResults(id: number, query?: string) {
	loading = true;
	status = "";
	try {
		if (query) {
			const response = await window.pagefind.search(query);
			if (id !== requestId) return;
			matches = response?.results ?? [];
		}
		if (!matches.length) {
			status = "没有找到相关内容，试试其他关键词。";
			return;
		}
		const batch = matches.slice(results.length, results.length + pageSize);
		const items = await Promise.all(batch.map((item) => item.data()));
		if (id === requestId) results = [...results, ...items];
	} catch (error) {
		if (id !== requestId) return;
		console.error("Pagefind search failed", error);
		status = "搜索失败，请稍后重试。";
	} finally {
		if (id === requestId) loading = false;
	}
}

function scheduleSearch(
	query: string,
	isComposing: boolean,
	state: IndexState,
) {
	clearTimeout(debounce);
	const id = ++requestId;
	matches = [];
	results = [];
	status = "";
	loading = false;
	if (panel) panel.scrollTop = 0;
	if (!query || isComposing) return;

	if (import.meta.env.DEV) {
		status = "开发模式下暂不支持全文搜索。";
	} else if (state === "failed") {
		status = "搜索索引加载失败，请刷新页面重试。";
	} else {
		loading = true;
		if (state === "ready") {
			debounce = setTimeout(() => loadResults(id, query), 200);
		}
	}
}

$: query = keyword.trim();
$: scheduleSearch(query, composing, indexState);

onMount(() => {
	// Layout also closes the panel on outside clicks and navigation.
	const observer = new MutationObserver(() => {
		expanded = !panel.classList.contains(closedClass);
	});
	observer.observe(panel, { attributes: true, attributeFilter: ["class"] });

	const ready = () => {
		indexState = "ready";
	};
	const failed = () => {
		indexState = "failed";
	};
	document.addEventListener("pagefindready", ready);
	document.addEventListener("pagefindloaderror", failed);
	if (typeof window.pagefind?.search === "function") ready();
	else if (document.documentElement.dataset.pagefindFailed === "true") failed();
	const timeout = setTimeout(() => {
		if (indexState === "loading") failed();
	}, 8000);

	return () => {
		requestId++;
		clearTimeout(debounce);
		clearTimeout(timeout);
		observer.disconnect();
		document.removeEventListener("pagefindready", ready);
		document.removeEventListener("pagefindloaderror", failed);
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
           on:compositionstart={() => composing = true} on:compositionend={() => composing = false}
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
               on:compositionstart={() => composing = true} on:compositionend={() => composing = false}
               class="pl-10 absolute inset-0 text-base bg-transparent outline-0
               w-full text-black/50 dark:text-white/50"
        >
    </div>

    <!-- search results -->
    <div role="status" class={status || (loading && !results.length) ? "text-sm text-75" : "sr-only"}>
        {#if status || (loading && !results.length)}
            <p class="px-3 py-2">{status || "正在搜索…"}</p>
        {:else if results.length}
            共 {matches.length} 条结果，已显示 {results.length} 条。
        {/if}
    </div>
    {#each results as item}
        <a href={item.url} on:click={closePanel}
           class="transition first-of-type:mt-2 lg:first-of-type:mt-0 group block
       rounded-xl text-lg px-3 py-2 hover:bg-[var(--btn-plain-bg-hover)] active:bg-[var(--btn-plain-bg-active)]">
            <div class="transition text-90 inline-flex font-bold group-hover:text-[var(--primary)]">
                {item.meta.title}<Icon icon="fa6-solid:chevron-right" class="transition text-[0.75rem] translate-x-1 my-auto text-[var(--primary)]"></Icon>
            </div>
            <div class="transition text-sm text-50">
                {@html item.excerpt}
            </div>
        </a>
    {/each}
    {#if results.length < matches.length && (results.length || !loading)}
        <button type="button" class="btn-plain w-full rounded-xl py-2 text-sm"
                disabled={loading} on:click={() => loadResults(requestId)}>
            {loading ? "正在加载…" : "加载更多"}
        </button>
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
  }
</style>
