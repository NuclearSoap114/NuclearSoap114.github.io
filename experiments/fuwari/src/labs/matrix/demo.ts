import './demo.css'

// 行、列都按原文的状态位排序。每个排列给出 0、1、2 的新名字。
type Bit = 0 | 1;
type Pair<T> = [T, T];
type Matrix = Pair<Pair<number>>;
const shapes = ["012", "010"] as const;
const limit = 6;
const bits = [0, 1] as const;

function both<T>(make: (bit: Bit) => T): Pair<T> {
  return [make(0), make(1)];
}

const palettes = [1, 2].flatMap(step =>
  [0, 1, 2].map(start => [0, 1, 2].map(i => (start + step * i) % 3).join(""))
);

function rename(column: string, names: string): string {
  return Array.from(column, digit => names.charAt(Number(digit))).join("");
}

function inspect(names: string) {
  const left = both(i => rename(shapes[i], names));
  const choices = both(j => palettes.map(p => rename(rename(shapes[j], p), names)));
  const trials = both(i => both(j => choices[j].map(right => {
    const same = [1, 2, 3].filter(r => left[i][r - 1] === right[r - 1]);
    return { right, same };
  })));
  const trans = both(i => both(j => trials[i][j].filter(c => !c.same.length).length));
  return { left, trials, trans };
}

function advance(t: Matrix, columns: number) {
  let ways = both(i => both(j => Number(i === j)));
  let previous = ways;
  for (let step = 1; step < columns; step++) {
    previous = ways;
    ways = both(i => both(j => previous[i][0] * t[0][j] + previous[i][1] * t[1][j]));
  }
  const sum = ways.flat().reduce((a, b) => a + b, 0);
  return { previous, ways, sum, total: palettes.length * sum };
}

export function mount(host: HTMLElement): () => void {
  const root = host.ownerDocument.createElement("div");
  root.className = "mx";
  root.lang = "zh-CN";
  root.innerHTML = `
    <div class="mx-controls" role="group" aria-label="左列形状与配色">
      <span>左列</span>
      <div class="mx-types"></div>
      <button type="button" class="mx-swap">换色 <span></span></button>
    </div>
    <div class="mx-note">
      <span>点矩阵看一步接法。</span>
      <span class="mx-merge"></span>
    </div>
    <div class="mx-check">
      <div class="mx-board">
        <div class="mx-pair" role="img"><span>左列</span><span></span><span>右列</span></div>
        <div class="mx-table" role="group" aria-label="一步转移矩阵 T，行是左列形状，列是右列形状">
          <span>左→右</span><span>012</span><span>010</span>
        </div>
      </div>
      <div class="mx-verdict"><b></b><span></span></div>
    </div>
    <div class="mx-choices"></div>
    <div class="mx-calc">
      <div class="mx-step" role="group" aria-label="网格列数">
        <button type="button" aria-label="减少一列">−</button>
        <span><b></b><span></span></span>
        <button type="button" aria-label="增加一列">+</button>
      </div>
      <div class="mx-power" role="img">
        <span>T<sup></sup> =</span>
        <span class="mx-product"><span class="mx-prev"></span> × <span class="mx-t"></span> =</span>
        <span class="mx-ways"></span>
      </div>
      <div class="mx-detail"></div>
      <div class="mx-answer">
        <span>首列每型有 3 × 2 种，合计只乘一次 6。</span>
        <div>6 × <span></span> = <b></b> 种</div>
      </div>
    </div>
    <div class="mx-live" role="status" aria-atomic="true"></div>`;
  const find = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  const events = new AbortController();
  const options = { signal: events.signal };
  const add = (parent: HTMLElement, text = "") => {
    const el = host.ownerDocument.createElement("span");
    el.textContent = text;
    parent.append(el);
    return el;
  };
  const button = (parent: HTMLElement, text: string, run: () => void) => {
    const el = host.ownerDocument.createElement("button");
    el.type = "button";
    el.textContent = text;
    el.addEventListener("click", run, options);
    parent.append(el);
    return el;
  };
  const pressed = (el: HTMLElement, on: boolean) => el.setAttribute("aria-pressed", String(on));
  const label = (el: HTMLElement, text: string) => el.setAttribute("aria-label", text);
  const paint = (el: HTMLElement, digit: string) => {
    el.textContent = digit;
    el.dataset.digit = digit;
  };

  let from: Bit = 1, to: Bit = 1;
  let palette = 0, pick = 1, columns = 2;
  let model = inspect(palettes[palette]!);

  const types = both(i => {
    const el = button(find(".mx-types"), shapes[i] + " 型", () => {
      if (i === from) return;
      from = i;
      render();
    });
    label(el, shapes[i] + (i ? " 型，首尾相同" : " 型，三色各异"));
    return el;
  });
  find(".mx-swap").addEventListener("click", () => {
    palette = (palette + 1) % palettes.length;
    model = inspect(palettes[palette]!);
    render();
  }, options);

  const pair = find(".mx-pair");
  const rows = [0, 1, 2].map(() => [add(pair), add(pair), add(pair)] as const);
  const table = find(".mx-table");
  const cells = both(i => {
    add(table, shapes[i]);
    return both(j => button(table, "", () => {
      const group = model.trials[i][j];
      // 再点同一格，依次查看这个数里包含的每个合法列。
      const valid = group.flatMap((c, k) => c.same.length ? [] : [k]);
      const after = i === from && j === to ? pick : -1;
      pick = valid.find(k => k > after) ?? valid[0]!;
      from = i;
      to = j;
      render();
    }));
  });

  const groups = both(j => {
    const group = add(find(".mx-choices"));
    group.setAttribute("role", "group");
    label(group, "右列 " + shapes[j] + " 型，点选配色逐行比较");
    const head = add(group, "右列 " + shapes[j] + " 型");
    head.className = "mx-head";
    add(head, j ? "首尾相同" : "三色各异");
    const count = add(head);
    const items = palettes.map((_, index) => {
      const el = button(group, "", () => {
        if (to === j && pick === index) return;
        to = j;
        pick = index;
        render();
      });
      const digits = [0, 1, 2].map(() => add(el));
      return { el, digits, sign: add(el) };
    });
    return { count, items };
  });

  const minus = find(".mx-step button:first-child");
  const plus = find(".mx-step button:last-child");
  function step(delta: number) {
    if (columns + delta < 1 || columns + delta > limit) return;
    columns += delta;
    find(".mx-live").textContent = calculate();
  }
  minus.addEventListener("click", () => step(-1), options);
  plus.addEventListener("click", () => step(1), options);
  const power = find(".mx-power");
  function mini(selector: string) {
    const box = find(selector);
    box.classList.add("mx-mini");
    return both(() => both(() => add(box)));
  }
  const prev = mini(".mx-prev"), factor = mini(".mx-t"), result = mini(".mx-ways");

  function calculate() {
    const t = model.trans;
    const { previous, ways, sum, total } = advance(t, columns);
    minus.setAttribute("aria-disabled", String(columns === 1));
    plus.setAttribute("aria-disabled", String(columns === limit));
    find(".mx-step b").textContent = columns + " 列";
    find(".mx-step span span").textContent = (columns - 1) + " 步";
    find(".mx-power sup").textContent = String(columns - 1);
    find(".mx-product").hidden = columns <= 2;
    bits.forEach(i => bits.forEach(j => {
      prev[i][j].textContent = String(previous[i][j]);
      factor[i][j].textContent = String(t[i][j]);
      result[i][j].textContent = String(ways[i][j]);
      prev[i][j].classList.toggle("mx-mark", i === from);
      factor[i][j].classList.toggle("mx-mark", j === to);
      result[i][j].classList.toggle("mx-mark", i === from && j === to);
    }));
    const direction = shapes[from] + " → " + shapes[to];
    const a = previous[from], n = ways[from][to];
    const detail = columns === 1 ? "只有一列时走 0 步，T⁰ 是单位矩阵。"
      : columns === 2 ? `${shapes[from]} 型能接 ${n} 种 ${shapes[to]} 型，T 里填 ${n}。`
      : `${direction}　${a[0]} × ${t[0][to]} + ${a[1]} × ${t[1][to]} = ${n}`;
    const entries = ways.flat().join(" + ");
    label(power, `转移 ${columns - 1} 步，按行读为 ${ways[0].join("、")} 和 ${ways[1].join("、")}`);
    find(".mx-detail").textContent = detail;
    find(".mx-answer div span").textContent = columns < 5 ? `(${entries})` : String(sum);
    find(".mx-answer b").textContent = String(total);
    return `${columns} 列，转移 ${columns - 1} 步。${detail} 共 ${total} 种。`;
  }

  function render() {
    const { left, trials, trans } = model;
    const current = left[from];
    const { right, same } = trials[from][to][pick]!;
    const legal = same.length === 0;
    const merge = palette === 0 ? "换色不改勾叉。"
      : `${shapes[from]} 和 ${current} 可合并。`;
    const changed = find(".mx-merge").textContent !== merge;
    if (changed) find(".mx-merge").textContent = merge;
    find(".mx-swap span").textContent = `${palette + 1}/${palettes.length}`;
    rows.forEach(([a, op, b], r) => {
      paint(a, current.charAt(r));
      paint(b, right.charAt(r));
      op.textContent = same.includes(r + 1) ? "=" : "≠";
      op.classList.toggle("mx-equal", same.includes(r + 1));
    });
    label(pair, `左列 ${current}，右列 ${right}`);
    bits.forEach(i => {
      pressed(types[i], from === i);
      bits.forEach(j => {
        const el = cells[i][j];
        el.textContent = String(trans[i][j]);
        pressed(el, from === i && to === j);
        el.classList.toggle("mx-row", from === i);
        label(el, `${shapes[i]} 型到 ${shapes[j]} 型有 ${trans[i][j]} 种，逐个查看合法右列`);
      });
      const group = groups[i];
      group.count.textContent = "可接 " + trans[from][i] + " 种";
      group.items.forEach(({ el, digits, sign }, k) => {
        const trial = trials[from][i][k]!;
        const ok = !trial.same.length;
        digits.forEach((digit, r) => { digit.textContent = trial.right.charAt(r); });
        sign.textContent = ok ? "✓" : "×";
        el.classList.toggle("mx-ok", ok);
        pressed(el, to === i && pick === k);
        label(el, trial.right + (ok ? "，可接" : "，第 " + trial.same.join("、") + " 行同色"));
      });
    });
    const reason = legal ? "每行都不同，可以接。"
      : same.length === 3 ? "三行都同色，排除。"
      : "第 " + same.join("、") + " 行同色，排除。";
    find(".mx-verdict").classList.toggle("mx-reject", !legal);
    find(".mx-verdict b").textContent = (legal ? "✓ " : "× ") + current + " → " + right;
    find(".mx-verdict span").textContent = reason;
    calculate();
    find(".mx-live").textContent = `左列 ${current}，右列 ${right}。${reason} 012 型可接 ${trans[from][0]} 种，010 型可接 ${trans[from][1]} 种。${changed ? merge : ""}`;
  }

  render();
  host.append(root);
  return () => {
    events.abort();
    root.remove();
  };
}
