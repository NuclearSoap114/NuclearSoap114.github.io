<script lang="ts">
import Icon from "@iconify/svelte";
import { onMount, tick } from "svelte";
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
// Keep the toolbar and result icons visible without contacting an icon CDN.
const magnifier = {
	width: 24,
	height: 24,
	body: '<g fill="none" stroke="currentColor" stroke-width="2"><circle cx="9.5" cy="9.5" r="5.5"/><path d="m14 14 6.3 6.3"/></g>',
};
const chevron = {
	width: 15,
	height: 24,
	body: '<path d="m4.5 3 9 9-9 9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
};

let panel: HTMLDivElement;
let desktopInput: HTMLInputElement;
let mobileInput: HTMLInputElement;
let mobileButton: HTMLButtonElement;
let shortcut = "Ctrl K";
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

function isSearchControl(target: EventTarget | null) {
	return target instanceof Node && (
		target === desktopInput || mobileButton.contains(target) || panel.contains(target)
	);
}

function dialogOpen() {
	if (desktopInput.closest("[inert]") || document.documentElement.classList.contains("blog-welcome-open")
        || document.querySelector("swarm-rebuild")) return true;
	for (const dialog of document.querySelectorAll('dialog[open], :is([role="dialog"], [role="alertdialog"]):not([aria-hidden="true"])')) {
		if (dialog.getClientRects().length && getComputedStyle(dialog).visibility !== "hidden") return true;
	}
	return false;
}

function focusSearch(value: string) {
	keyword = value;
	const input = desktopInput.getClientRects().length ? desktopInput : mobileInput;
	input.value = value;
	panel.classList.toggle(closedClass, input === desktopInput && !value.trim());
	window.scrollTo({ top: 0, behavior: "instant" });
	input.focus({ preventScroll: true });
	return input;
}

// Swup keeps the navbar mounted. Check the current page for every shortcut.
function handleKeys(event: KeyboardEvent) {
	if (event.defaultPrevented) return;
	const command = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
	if (!command && !["Escape", "ArrowDown", "ArrowUp", "Enter", "Tab"].includes(event.key)) return;
	const home = document.querySelector(".atlas-home");
	const inside = isSearchControl(event.target);
	const ime = composing || event.isComposing || event.keyCode === 229;
	if (event.key === "Escape") {
		if (dialogOpen()) return;
		// The atlas also listens for Escape to back out of the current subject.
		if (home && (expanded || (inside && (ime || keyword)))) event.stopPropagation();
		if (ime || !expanded) return;
		event.preventDefault();
		if (panel.contains(document.activeElement)) {
			(mobileButton.offsetWidth ? mobileButton : desktopInput).focus();
		}
		closePanel();
		return;
	}
	if (!home || ime || event.altKey || event.shiftKey) return;
	if (event.metaKey || event.ctrlKey) {
		if (!command || dialogOpen()) return;
		if (!inside && event.target instanceof HTMLElement &&
			(event.target.isContentEditable || event.target.closest("input, textarea, select"))) return;
		event.preventDefault();
		if (!event.repeat) focusSearch(keyword).select();
		return;
	}
	if (!inside || !expanded || dialogOpen()) return;
	const links = Array.from(panel.querySelectorAll<HTMLAnchorElement>("a[data-result]"));
	if (!links.length) return;
	const input = desktopInput.getClientRects().length ? desktopInput : mobileInput;
	const current = links.findIndex(link => link === event.target);
	const more = panel.querySelector<HTMLButtonElement>('button[data-load-more]:not(:disabled)');
	if (event.key === "Tab") {
		// WebKit may skip links and buttons when full keyboard access is off.
		if (more && current === links.length - 1) {
			event.preventDefault();
			more.focus();
		}
		return;
	}
	if (event.target === more && event.key === "ArrowUp") {
		event.preventDefault();
		links[links.length-1].focus();
		return;
	}
	if (current < 0 && event.target !== input) return;
	if (event.key === "Enter") {
		if (event.target !== input) return; // Keep native link activation.
		event.preventDefault();
		links[0].click();
		return;
	}
	event.preventDefault();
	const next = event.key === "ArrowDown" ? current + 1 : current < 0 ? links.length - 1 : current - 1;
	(links[next] ?? (next === links.length ? more : null) ?? input).focus();
}

function onFocusChange(event: FocusEvent) {
	if (expanded && !isSearchControl(event.target) && document.querySelector(".atlas-home")) closePanel();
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

async function loadMore(event: MouseEvent) {
	if (loading) return;
	const button = event.currentTarget;
	const id = requestId;
	const firstNew = limit;
	limit += pageSize;
	void fillPage(id, query);
	if (event.detail !== 0) return;
	// At least one more hit was buffered before this button appeared.
	// Disabling the button while Pagefind reads ahead releases its focus.
	await tick();
	if (id !== requestId || !expanded) return;
	if (document.activeElement === button || document.activeElement === document.body)
		panel.querySelectorAll<HTMLAnchorElement>("a[data-result]")[firstNew]?.focus();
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
	if (/Mac|iPhone|iPad/.test(navigator.platform)) shortcut = "⌘ K";
	const fromShelf = (event: Event) => {
		const value = (event as CustomEvent).detail;
		if (typeof value !== "string" || !value.trim() || dialogOpen()) return;
		event.preventDefault();
		composing = false;
		focusSearch(value);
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

<svelte:window on:keydown|capture={handleKeys} on:focusin={onFocusChange} />

<!-- search bar for desktop view -->
<div id="search-bar" class="hidden lg:flex transition-all items-center h-11 mr-2 rounded-lg
      bg-black/[0.04] hover:bg-black/[0.06] focus-within:bg-black/[0.06]
      dark:bg-white/5 dark:hover:bg-white/10 dark:focus-within:bg-white/10
">
    <Icon icon={magnifier} class="absolute text-[1.25rem] pointer-events-none ml-3 transition my-auto text-black/30 dark:text-white/30"></Icon>
    <input type="search" aria-label="搜索笔记全文" placeholder="全文搜索" aria-controls="search-panel"
           bind:this={desktopInput} bind:value={keyword} autocomplete="off"
           on:input={showDesktopPanel} on:focus={showDesktopPanel} on:click={showDesktopPanel}
           on:compositionstart={() => { composing = true; closePanel(); }} on:compositionend={finishComposition}
           class="transition-all pl-10 text-sm bg-transparent outline-0
         h-full w-40 active:w-60 focus:w-60 text-black/50 dark:text-white/50"
    >
    <kbd aria-hidden="true">{shortcut}</kbd>
</div>

<!-- toggle btn for phone/tablet view -->
<button type="button" bind:this={mobileButton} on:click={togglePanel} aria-label="全文搜索"
        aria-controls="search-panel" aria-expanded={expanded} id="search-switch"
        class="btn-plain scale-animation lg:!hidden rounded-lg w-11 h-11 active:scale-90">
    <Icon icon={magnifier} class="text-[1.25rem]"></Icon>
</button>

<!-- search panel -->
<div id="search-panel" bind:this={panel} class="float-panel float-panel-closed search-panel absolute md:w-[30rem]
top-20 left-4 md:left-[unset] right-4 shadow-2xl rounded-2xl p-2">

    <!-- search bar inside panel for phone/tablet -->
    <div id="search-bar-inside" class="flex relative lg:hidden transition-colors items-center h-11 rounded-xl
      bg-black/[0.04] hover:bg-black/[0.06] focus-within:bg-black/[0.06]
      dark:bg-white/5 dark:hover:bg-white/10 dark:focus-within:bg-white/10
  ">
        <Icon icon={magnifier} class="absolute text-[1.25rem] pointer-events-none ml-3 transition my-auto text-black/30 dark:text-white/30"></Icon>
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
        <a href={item.url} data-no-swup={item.url.startsWith("/?home") || undefined} on:click={closePanel} data-result
           class="transition first-of-type:mt-2 lg:first-of-type:mt-0 group block
       rounded-xl text-lg px-3 py-2 hover:bg-[var(--btn-plain-bg-hover)] active:bg-[var(--btn-plain-bg-active)]">
            <div class="transition text-90 inline-flex font-bold group-hover:text-[var(--primary)]">
                {item.title}<Icon icon={chevron} class="transition text-[0.75rem] translate-x-1 my-auto text-[var(--primary)]"></Icon>
            </div>
            <div class="transition text-sm text-50">
                {#if item.caption}{item.caption}{:else if item.excerpt}{@html item.excerpt}{/if}
            </div>
        </a>
    {/each}
    {#if hits.length > limit || (loading && limit > pageSize)}
        <!-- A fast final batch can remove this button before Layout checks for an outside click. -->
        <button type="button" data-load-more class="btn-plain w-full rounded-xl py-2 text-sm"
                disabled={loading} on:click|stopPropagation={loadMore}>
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

  #search-bar kbd { display: none; }
  :global(body:has(.atlas-home) #navbar) {
    #search-bar {
      position: relative;
      flex: none;
      width: 188px;
      height: 36px;
      margin: 0;
      border: 1px solid var(--folio-line);
      border-radius: 8px;
      background: var(--folio-card);
      box-shadow: 0 1px 2px #00000008;
      transition-property: border-color, box-shadow;
    }
    #search-bar:hover { border-color: color-mix(in srgb, var(--folio-muted) 45%, var(--folio-line)); }
    #search-bar input {
      width: 100%;
      max-width: none;
      min-width: 0;
      padding: 0 10px 0 34px;
      color: var(--folio-ink);
      font-size: 14px;
    }
    #search-bar :global(svg), #search-bar-inside :global(svg) {
      margin-left: 10px;
      font-size: 18px;
      color: var(--folio-muted);
    }
    #search-bar input:placeholder-shown:not(:focus) + kbd {
      display: inline-flex;
      position: absolute;
      right: 7px;
      pointer-events: none;
      padding: 0 5px;
      border: 1px solid var(--folio-line);
      border-radius: 4px;
      background: color-mix(in srgb, var(--folio-ink) 3%, var(--folio-card));
      color: var(--folio-muted);
      font: 500 11px/18px var(--type, sans-serif);
    }
    #search-switch { flex: none; width: 40px; height: 40px; border-radius: 8px; }
    #search-switch[aria-expanded="true"] { color: var(--folio-blue); }
    #search-panel {
      inset: calc(var(--nav-height, 64px) + 6px) 0 auto auto;
      width: min(432px, calc(100vw - 2 * var(--page-pad, 16px)));
      max-height: min(528px, calc(100dvh - 88px));
      padding: 6px;
      border: 1px solid var(--folio-line);
      border-radius: 12px;
      background: var(--folio-card);
      box-shadow: 0 4px 8px #00000006, 0 14px 36px #00000012;
      scroll-padding-block: 6px;
    }
    #search-bar-inside {
      position: sticky;
      top: 0;
      z-index: 1;
      height: 42px;
      border: 1px solid var(--folio-line);
      border-radius: 7px;
      background: var(--folio-card);
    }
    #search-bar-inside input { padding: 0 10px 0 34px; }
    #search-bar-inside input::placeholder { color: var(--folio-muted); }
    #search-bar input, #search-bar-inside input { outline: none; }
    #search-bar:focus-within, #search-bar-inside:focus-within {
      border-color: var(--folio-blue);
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--folio-blue) 16%, transparent);
      outline: 2px solid transparent;
    }
    #search-panel a[data-result] { border-radius: 7px; padding: 9px 10px; }
    #search-panel a[data-result] > div:first-child {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      color: var(--folio-ink);
      font-size: 15px;
      line-height: 1.45;
      font-weight: 550;
    }
    #search-panel a[data-result] :global(svg) {
      flex: none;
      font-size: 11px;
      color: var(--folio-muted);
      transform: none;
    }
    #search-panel a[data-result] > div:last-child, #search-panel [role="status"] {
      color: var(--folio-muted);
      font-size: 13px;
      line-height: 1.55;
    }
    #search-panel a:is(:hover, :focus-visible) {
      background: color-mix(in srgb, var(--folio-blue) 7%, var(--folio-card));
    }
    #search-panel a[data-result]:is(:hover, :focus-visible) > div:first-child,
    #search-panel :global(mark) { color: var(--folio-blue); }
    #search-panel :is(a, button):focus-visible, #search-switch:focus-visible {
      outline: 2px solid var(--folio-blue);
      outline-offset: 1px;
    }
    @media (max-width: 1023px) {
      #search-panel { scroll-padding-top: 56px; }
    }
    @media (prefers-reduced-motion: reduce) {
      #search-bar, #search-panel, #search-panel a { transition: none; }
    }
  }
  :global(html.dark body:has(.atlas-home) #navbar) :is(#search-bar, #search-bar-inside) input {
    color-scheme: dark;
  }
</style>
