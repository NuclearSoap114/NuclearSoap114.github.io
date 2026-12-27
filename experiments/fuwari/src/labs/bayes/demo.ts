import './demo.css'

type Line = { name: string; lots: number; rate: number };

function original(): Line[] {
  return [
    { name: "一号线", lots: 5, rate: 2 },
    { name: "二号线", lots: 3, rate: 3 },
    { name: "三号线", lots: 2, rate: 4 },
  ];
}

// 每批 100 件，整百分点的次品率恰好也是每批的期望次品数。
function sample(lines: Line[]) {
  const counts = lines.map(({ lots, rate }) => lots * rate);
  const total = counts.reduce((sum, n) => sum + n, 0);
  const all = lines.reduce((sum, line) => sum + line.lots * 100, 0);
  const shares = counts.map(n => total === 0 ? null : n / total);
  return { counts, total, all, shares };
}

function percent(ratio: number): string {
  return Math.round(ratio * 10000) / 100 + "%";
}

// 每四行共 100 个方点，橙点单独成层。数字与图形由同一组批数、次品率生成。
function points(line: Line): [string, string] {
  let regular = "", defects = "";
  for (let batch = 0; batch < line.lots; batch++) {
    for (let k = 0; k < 100; k++) {
      const x = k % 25 * 4, y = batch * 20 + Math.floor(k / 25) * 4;
      if (k < line.rate) defects += `M${x} ${y}h3.6v3.6h-3.6Z`;
      else regular += `M${x} ${y}h2.9v2.9h-2.9Z`;
    }
  }
  return [regular, defects];
}

export function mount(host: HTMLElement): () => void {
  const doc = host.ownerDocument;
  const baseline = original();
  const initial = sample(baseline);
  let lines = original();
  let selected = 0;
  const cleanup: (() => void)[] = [];

  function element<K extends keyof HTMLElementTagNameMap>(
    parent: HTMLElement, tag: K, kind: string, label = "",
  ) {
    const item = doc.createElement(tag);
    item.className = "bayes-" + kind;
    if (label) item.textContent = label;
    parent.append(item);
    return item;
  }

  function span(parent: HTMLElement, kind: string, label = "") {
    return element(parent, "span", kind, label);
  }

  function button(parent: HTMLElement, kind: string, label: string, action: () => void) {
    const item = element(parent, "button", kind, label);
    item.type = "button";
    const click = () => {
      if (item.getAttribute("aria-disabled") !== "true") {
        action();
        render();
      }
    };
    item.addEventListener("click", click);
    cleanup.push(() => item.removeEventListener("click", click));
    return item;
  }

  const root = element(host, "div", "body");
  const header = element(root, "div", "row");
  const batch = span(header, "batch");
  span(batch, "lead", `全部 ${initial.all} 件`);
  span(batch, "hint", "每组 100 件");
  const note = span(header, "note");
  span(note, "symbol", "次品数为期望值");
  span(note, "aside", "非实测数据");
  const reset = button(header, "reset", "还原", () => {
    lines = original();
    selected = 0;
  });
  reset.setAttribute("aria-label", "还原原题");

  const chart = element(root, "div", "chart");
  chart.setAttribute("role", "group");
  chart.setAttribute("aria-label", "选择生产线，每组 100 件");
  const svgNS = "http://www.w3.org/2000/svg";
  const sources = lines.map((line, i) => {
    const pick = button(chart, "source", "", () => { selected = i; });
    const title = span(pick, "title", line.name);
    const prior = span(title, "prior");
    const stack = span(pick, "stack");
    const plot = doc.createElementNS(svgNS, "svg");
    plot.setAttribute("aria-hidden", "true");
    plot.setAttribute("preserveAspectRatio", "none");
    const normal = doc.createElementNS(svgNS, "path");
    const bad = doc.createElementNS(svgNS, "path");
    plot.append(normal, bad);
    stack.append(plot);
    const multiply = span(pick, "multiply");
    const output = span(pick, "count");
    return { pick, prior, plot, normal, bad, multiply, output };
  });

  const controls = element(root, "div", "controls");
  const instruction = element(root, "div", "instruction");
  const subset = element(root, "div", "subset");
  const summary = element(subset, "div", "row");
  const only = span(summary, "lead");
  const addition = span(summary, "addition");
  const probability = span(summary, "probability");

  function band(label: string) {
    const row = element(subset, "div", "band");
    const key = span(row, "key", label);
    const track = span(row, "track");
    track.setAttribute("aria-hidden", "true");
    const parts = lines.map(() => span(track, "piece"));
    return { row, key, track, parts };
  }
  const now = band("现在");
  const empty = span(now.row, "empty", "没有次品，无法计算来源占比");
  const before = band("原题");
  before.parts.forEach((part, i) => {
    part.style.width = (initial.shares[i]! * 100) + "%";
  });
  before.row.setAttribute("role", "img");
  before.row.setAttribute("aria-label", "原题次品来自三条线的比例依次为 " +
    initial.shares.map(p => percent(p!)).join("、"));

  const legend = element(subset, "div", "legend");
  const answers = lines.map(line => {
    const box = span(legend, "answer");
    span(box, "name", line.name);
    return span(box, "result");
  });

  // 两组按钮始终对应当前选中的生产线。
  function adjust(change: (step: number) => void) {
    const group = element(controls, "div", "adjust");
    const label = span(group, "label");
    const stepper = span(group, "stepper");
    const minus = button(stepper, "step", "−", () => change(-1));
    const value = span(stepper, "value");
    const plus = button(stepper, "step", "＋", () => change(1));
    return { label, minus, value, plus };
  }

  // 调一条线时，只同它的下一条线交换整批产品，三条线均至少保留一批。
  const other = () => (selected + 1) % lines.length;
  const yieldControl = adjust(step => {
    lines[selected]!.lots += step;
    lines[other()]!.lots -= step;
  });
  const rateControl = adjust(step => { lines[selected]!.rate += step; });

  function limit(b: HTMLButtonElement, name: string, disabled: boolean) {
    b.setAttribute("aria-label", name);
    b.setAttribute("aria-disabled", String(disabled));
  }

  const readout = element(root, "div", "readout");
  readout.setAttribute("aria-live", "polite");
  readout.setAttribute("aria-atomic", "true");
  function question() {
    const pair = element(readout, "div", "pair");
    return { label: span(pair, "question"), answer: span(pair, "equation") };
  }
  const forward = question(), reverse = question();

  function render() {
    const { all, total, counts, shares } = sample(lines);
    const current = lines[selected]!;
    const partner = lines[other()]!;
    const n = counts[selected]!;
    const changed = lines.some((line, i) =>
      line.rate !== baseline[i]!.rate || line.lots !== baseline[i]!.lots);
    reset.setAttribute("aria-disabled", String(!changed && selected === 0));
    // 同一幅图里的每一百件等高，固定绘图区，连续按加减时按钮不移位。
    const pitch = 84 / Math.max(5, ...lines.map(line => line.lots));
    sources.forEach((s, i) => {
      const line = lines[i]!;
      const products = line.lots * 100;
      const count = counts[i]!;
      s.pick.setAttribute("aria-pressed", String(i === selected));
      s.pick.setAttribute("aria-label", `${line.name}，产量占比 ${line.lots * 10}%，` +
        `${products} 件乘次品率 ${line.rate}%，预计 ${count} 件次品`);
      s.prior.textContent = (line.lots * 10) + "%";
      s.plot.style.height = (line.lots - 0.2) * pitch + "px";
      const product = `${products} × ${line.rate}%`;
      if (s.multiply.textContent !== product) {
        s.multiply.textContent = product;
        s.plot.setAttribute("viewBox", `0 0 100 ${line.lots * 20 - 4}`);
        const [good, bad] = points(line);
        s.normal.setAttribute("d", good);
        s.bad.setAttribute("d", bad);
      }
      s.output.textContent = `${count} 件次品`;
      const p = shares[i];
      now.parts[i]!.style.width = ((p ?? 0) * 100) + "%";
      answers[i]!.textContent = p == null ? "未定义" : percent(p);
    });

    only.textContent = total ? `只看 ${total} 件次品` : "次品数为 0";
    addition.textContent = counts.join(" + ") + " = " + total;
    probability.textContent = `${total} / ${all} = ${percent(total / all)}`;
    before.row.hidden = !changed;
    now.key.hidden = !changed;
    now.track.hidden = total === 0;
    empty.hidden = total > 0;

    instruction.textContent = `点图选线。可与${partner.name}互调产量，每次 100 件。`;
    yieldControl.label.textContent = current.name + "产量占比";
    yieldControl.value.textContent = current.lots * 10 + "%";
    rateControl.label.textContent = current.name + "次品率";
    rateControl.value.textContent = current.rate + "%";

    limit(yieldControl.minus, `从${current.name}转 100 件给${partner.name}`, current.lots <= 1);
    limit(yieldControl.plus, `从${partner.name}转 100 件给${current.name}`, partner.lots <= 1);
    limit(rateControl.minus, `${current.name}次品率降低 1 个百分点，当前 ${current.rate}%`, current.rate <= 0);
    limit(rateControl.plus, `${current.name}次品率提高 1 个百分点，当前 ${current.rate}%`, current.rate >= 10);

    forward.label.textContent = `${current.name}里的次品`;
    forward.answer.textContent = `${n} / ${current.lots * 100} = ${current.rate}%`;
    reverse.label.textContent = `次品里的${current.name}`;
    const sign = total && (n * 10000) % total === 0 ? "=" : "≈";
    reverse.answer.textContent = total ? `${n} / ${total} ${sign} ${percent(n / total)}` : "概率未定义";
  }

  render();
  return () => {
    for (const remove of cleanup) remove();
    root.remove();
  };
}
