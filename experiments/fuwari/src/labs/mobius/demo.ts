import './demo.css'

// 每格存的是截至 k 的带符号计数，不能用布尔值代替。
const limit = 6;

function coefficient(k: number) {
  if (k === 1) return { mu: 1, rule: '先把所有数对算上' };
  const primes: number[] = [];
  for (let p = 2, x = k; p <= x; p++) {
    if (x % p !== 0) continue;
    if (x % (p * p) === 0) return { mu: 0, rule: k + ' 含平方因子 ' + p + '²' };
    primes.push(p);
    x /= p;
  }
  const mu = primes.length % 2 ? -1 : 1;
  const rule = primes.length === 1 ? k + ' 是质数' : k + ' = ' + primes.join(' × ');
  return { mu, rule };
}

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

function both(a: number, b: number, k: number): boolean {
  return a % k === 0 && b % k === 0;
}

function calculate(n: number, m: number) {
  const pairs = Array.from({ length: n * m }, (_, i) => ({
    a: Math.floor(i / m) + 1, b: i % m + 1
  }));
  const goal = pairs.filter(({ a, b }) => gcd(a, b) === 1).length;
  const weights = pairs.map(() => 0);
  let sum = 0;
  const steps = Array.from({ length: Math.min(n, m) }, (_, i) => {
    const k = i + 1;
    const { mu, rule } = coefficient(k);
    const height = Math.floor(n / k);
    const width = Math.floor(m / k);
    const count = height * width;
    const delta = mu * count;
    const cells = pairs.map(({ a, b }, index) => {
      const hit = both(a, b, k);
      const value = (weights[index] ?? 0) + (hit ? mu : 0);
      weights[index] = value;
      return { hit, value };
    });
    sum += delta;
    return { k, mu, rule, height, width, count, delta, sum, cells };
  });
  return { pairs, steps, goal };
}

function signed(x: number): string {
  return x > 0 ? '+' + x : String(x).replace('-', '−');
}

function change(x: number): string {
  return x < 0 ? ' − ' + (-x) : ' + ' + x;
}

export function mount(host: HTMLElement): () => void {
  const doc = host.ownerDocument;
  const events = new AbortController();
  const { signal } = events;
  const root = doc.createElement('div');
  root.className = 'mo-layout';
  function add<K extends keyof HTMLElementTagNameMap>(
    parent: HTMLElement, tag: K, name: string, text = ''
  ): HTMLElementTagNameMap[K] {
    const el = doc.createElement(tag);
    el.className = 'mo-' + name;
    el.textContent = text;
    parent.append(el);
    return el;
  }

  const plot = add(root, 'div', 'plot');
  const dimensions = add(plot, 'div', 'dimensions');
  function dimension(title: string) {
    const label = add(dimensions, 'label', 'dimension', title);
    const field = add(label, 'select', 'size');
    for (let i = 1; i <= limit; i++) {
      add(field, 'option', 'option', String(i)).value = String(i);
    }
    field.value = String(limit);
    field.addEventListener('change', resize, { signal });
    return field;
  }
  const rows = dimension('行数 n');
  const columns = dimension('列数 m');
  const grid = add(plot, 'div', 'grid');
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', '有序数对（行，列）。用方向键换格，格内数字是该对的累计值。');
  const legend = add(plot, 'div', 'legend');
  const marker = add(legend, 'span', 'marker');
  add(legend, 'span', 'zero', '格内是累计值，· 表示 0');

  const panel = add(root, 'div', 'panel');
  const guide = add(panel, 'div', 'guide');
  const prompt = add(guide, 'span', 'prompt');
  const area = add(guide, 'span', 'area');
  const strip = add(panel, 'div', 'strip');
  strip.setAttribute('role', 'radiogroup');
  strip.setAttribute('aria-label', '用方向键选择 k，累加到这一步');
  const summary = add(panel, 'div', 'summary');
  summary.setAttribute('role', 'status');
  summary.setAttribute('aria-atomic', 'true');
  const explanation = add(summary, 'div', 'explanation');
  const muText = add(explanation, 'span', 'mu');
  const why = add(explanation, 'span', 'why');
  const formula = add(summary, 'div', 'formula');
  const tally = add(summary, 'div', 'tally');
  const running = add(tally, 'span', 'running');
  const goal = add(tally, 'span', 'goal');
  const trace = add(summary, 'div', 'trace');
  const pair = add(trace, 'div', 'pair');
  const point = add(pair, 'span', 'point');
  const divisors = add(pair, 'span', 'divisors');
  const detail = add(trace, 'div', 'detail');
  const local = add(detail, 'span', 'local');
  const hint = add(detail, 'span', 'hint');

  let n = limit, m = limit, k = 1;
  let a = n, b = m;
  let model = calculate(n, m);
  const buttons: HTMLButtonElement[] = [];
  const picks: HTMLButtonElement[] = [];

  function build() {
    grid.replaceChildren();
    buttons.length = 0;
    grid.style.setProperty('--mo-cols', String(m));
    function axis(text: string) {
      add(grid, 'span', 'axis', text).setAttribute('aria-hidden', 'true');
    }
    axis('');
    for (let col = 1; col <= m; col++) axis(String(col));
    model.pairs.forEach(({ a: x, b: y }, i) => {
      if (y === 1) axis(String(x));
      const btn = add(grid, 'button', 'cell');
      btn.type = 'button';
      btn.dataset.index = String(i);
      buttons.push(btn);
    });

    prompt.textContent = model.steps.length === 1 ? '只需算 k=1' : '点 k，累加到这一步';
    picks.length = 0;
    strip.replaceChildren();
    for (const step of model.steps) {
      const btn = add(strip, 'button', 'pick');
      btn.type = 'button';
      btn.setAttribute('role', 'radio');
      btn.dataset.k = String(step.k);
      add(btn, 'span', 'key', 'k=' + step.k);
      add(btn, 'span', 'delta', signed(step.delta));
      btn.setAttribute('aria-label', '算到 k 等于 ' + step.k + '，本步贡献 ' + signed(step.delta));
      picks.push(btn);
    }
    render();
  }

  function render() {
    const step = model.steps[k - 1]!;
    const { mu, rule, height, width, count, delta, sum } = step;
    const index = (a - 1) * m + b - 1;
    picks.forEach((btn, i) => {
      btn.tabIndex = i + 1 === k ? 0 : -1;
      btn.setAttribute('aria-checked', String(i + 1 === k));
    });
    buttons.forEach((btn, i) => {
      const { hit, value } = step.cells[i]!;
      const p = model.pairs[i]!;
      const active = i === index;
      btn.tabIndex = active ? 0 : -1;
      btn.dataset.hit = String(hit);
      btn.dataset.value = String(value);
      btn.textContent = value === 0 ? '·' : String(value).replace('-', '−');
      btn.setAttribute('aria-pressed', String(active));
      btn.setAttribute('aria-label', '(' + p.a + ', ' + p.b + ')，' +
        (hit ? '本步贡献 ' + signed(mu) : '本步不涉及该格') + '，该对累计 ' + value);
    });
    marker.textContent = '同为 ' + k + ' 的倍数';
    muText.textContent = 'μ(' + k + ') = ' + signed(mu);
    area.textContent = height + ' 行 × ' + width + ' 列 = ' + count + ' 对';
    if (model.steps.length === 1) why.textContent = '每对都含 1，全部互质';
    else if (k === 1) why.textContent = rule;
    else if (mu === 0) why.textContent = rule + '，不加减';
    else why.textContent = rule + (mu > 0 ? '，加回 ' : '，减去 ') + count + ' 对';
    const factor = (v: number) => '⌊' + v + '/' + k + '⌋';
    formula.textContent = signed(mu) + ' × ' + factor(n) + ' × ' + factor(m) + ' = ' + signed(delta);
    running.textContent = '累计 ' + (sum - delta) + change(delta) + ' = ' + sum;
    const unfinished = k < model.steps.length && sum === model.goal &&
      step.cells.some(cell => cell.value < 0);
    goal.textContent = unfinished ? '仍有负数，继续算' :
      (k === model.steps.length ? '互质共 ' : '互质目标 ') + model.goal + ' 对';

    const common = model.steps.filter(s => both(a, b, s.k));
    const past = common.filter(s => s.k <= k);
    const next = common[past.length];
    const weight = step.cells[index]!.value;
    point.textContent = '点格追踪 (' + a + ', ' + b + ')';
    divisors.textContent = '公约数 ';
    common.forEach((s, i) => {
      if (i) divisors.append('、');
      if (s.k === k) add(divisors, 'strong', 'current', String(s.k));
      else divisors.append(String(s.k));
    });
    local.textContent = past.length === 1 ? (next ? '先计 1 次' : '只计 1 次') :
      '1' + past.slice(1).map(s => change(s.mu)).join('') + ' = ' + weight;
    if (next) {
      const action = next.mu === 0 ? ' 加 0' : next.mu > 0 ? ' 加回 1' :
        weight === 0 ? ' 再减 1' : ' 减 1';
      hint.textContent = 'k=' + next.k + action;
    } else {
      hint.textContent = weight === 1 ? '互质，保留' : '抵消，不计';
    }
  }

  function resize() {
    n = Number(rows.value);
    m = Number(columns.value);
    a = Math.min(a, n);
    b = Math.min(b, m);
    k = Math.min(k, n, m);
    model = calculate(n, m);
    build();
  }

  function selectCell(index: number) {
    const p = model.pairs[index];
    if (!p) return;
    a = p.a;
    b = p.b;
    render();
  }
  grid.addEventListener('click', event => {
    const i = buttons.findIndex(el => el === event.target);
    if (i >= 0) selectCell(i);
  }, { signal });
  grid.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const i = buttons.findIndex(el => el === event.target);
    if (i < 0) return;
    const row = Math.floor(i / m) * m;
    let to = i;
    switch (event.key) {
      case 'ArrowLeft': to = Math.max(row, i - 1); break;
      case 'ArrowRight': to = Math.min(row + m - 1, i + 1); break;
      case 'ArrowUp': if (i >= m) to -= m; break;
      case 'ArrowDown': if (i + m < buttons.length) to += m; break;
      case 'Home': to = row; break;
      case 'End': to = row + m - 1; break;
      default: return;
    }
    event.preventDefault();
    selectCell(to);
    buttons[to]?.focus();
  }, { signal });
  strip.addEventListener('click', event => {
    const i = picks.findIndex(el => el.contains(event.target as Node));
    if (i < 0) return;
    k = i + 1;
    render();
  }, { signal });

  strip.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const i = picks.findIndex(el => el === event.target);
    if (i < 0) return;
    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowLeft': k = Math.max(1, i); break;
      case 'ArrowDown':
      case 'ArrowRight': k = Math.min(picks.length, i + 2); break;
      case 'Home': k = 1; break;
      case 'End': k = picks.length; break;
      default: return;
    }
    event.preventDefault();
    render();
    picks[k - 1]?.focus();
  }, { signal });

  build();
  host.append(root);
  return () => {
    events.abort();
    root.remove();
  };
}
