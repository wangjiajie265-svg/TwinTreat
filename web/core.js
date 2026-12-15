"use strict";
const Treat = (() => {
  const deg = 180 / Math.PI;
  const mod = (x, w) => ((x % w) + w) % w;
  // Coordinates are fractions of cake radius. Zero degrees points up.
  function fruit(x, y, r, t) {
    return { x, y, r, t, a: mod(Math.atan2(x, -y) * deg, 360), d: Math.hypot(x, y) };
  }
  function normalize(raw) {
    const { people: P, tolerance, berries } = raw;
    if (
      !Number.isInteger(P) ||
      P < 2 ||
      P > 8 ||
      !Number.isFinite(tolerance) ||
      tolerance < 0 ||
      tolerance > 5
    )
      throw Error("请选择 2–8 人，角度余量 0–5°。");
    if (!Array.isArray(berries) || berries.length > 56) throw Error("最多标记 56 颗水果。");
    const pitch = 180 / P,
      n = 2 * P,
      totals = [0, 0];
    const fruits = berries.map((b, id) => {
      const { x, y, r, t } = b;
      if (![x, y, r].every(Number.isFinite) || r <= 0 || r > 0.35 || (t !== 0 && t !== 1))
        throw Error("水果位置或尺寸无效。");
      const f = fruit(x, y, r, t);
      if (f.d + f.r > 1 + 1e-8) throw Error("请把水果圆放在蛋糕范围内。");
      const half = f.d <= r ? 180 : Math.asin(r / f.d) * deg + tolerance;
      totals[t]++;
      return { ...f, id, half };
    });
    const floor = totals.map((v) => Math.floor(v / P)),
      need = totals.map((v) => v % P);
    return { P, n, pitch, totals, need, floor, fruits, tolerance };
  }
  // A disk is either lifted or wholly inside a wedge. Only disk tangencies
  // change that classification up to cyclic relabeling of wedge numbers.
  function intervals(m) {
    const ends = [];
    for (const f of m.fruits) {
      if (f.half * 2 >= m.pitch) continue;
      ends.push(mod(f.a - f.half, m.pitch), mod(f.a + f.half, m.pitch));
    }
    if (!ends.length) return [{ angle: 0, margin: m.pitch / 2 }];
    ends.sort((a, b) => a - b);
    const windows = [];
    for (let i = 0; i < ends.length; i++) {
      const a = ends[i],
        b = i + 1 < ends.length ? ends[i + 1] : ends[0] + m.pitch;
      if (b - a > 1e-9) windows.push({ angle: mod((a + b) / 2, m.pitch), margin: (b - a) / 2 });
    }
    return windows;
  }
  function classify(m, angle) {
    const slots = Array.from({ length: m.n }, () => [[], []]),
      lift = [];
    for (const f of m.fruits) {
      const delta = mod(f.a - angle, 360),
        index = Math.min(m.n - 1, Math.floor(delta / m.pitch));
      const edge = Math.min(delta - index * m.pitch, (index + 1) * m.pitch - delta);
      if (edge <= f.half + 1e-10) lift.push(f.id);
      else slots[index][f.t].push(f.id);
    }
    return { slots, lift };
  }
  // Build one reusable directed acyclic graph of pair choices and target quotas.
  // State = unassigned wedges and unallocated high portions for the two fruits.
  function graph(m, opposite = false) {
    const { n, P, need } = m,
      states = [],
      ids = new Map(),
      all = (1 << n) - 1;
    const totalHigh = need[0] + need[1];
    function visit(mask, p, a, b) {
      if (mask === 0) return 0;
      const key = mask * 100 + 10 * a + b;
      if (ids.has(key)) return ids.get(key);
      const first = mask & -mask,
        i = 31 - Math.clz32(first),
        edges = [];
      for (let bits = mask ^ first; bits; bits &= bits - 1) {
        const second = bits & -bits,
          j = 31 - Math.clz32(second);
        if (opposite && j !== i + P) continue;
        for (let x = 0; x <= 1; x++)
          for (let y = 0; y <= 1; y++) {
            if (x > a || y > b || a - x >= p || b - y >= p) continue;
            if ((totalHigh <= P && x + y > 1) || (totalHigh >= P && x + y < 1)) continue;
            if ((totalHigh <= P && a + b - x - y > p - 1) || (totalHigh >= P && a + b - x - y < p - 1))
              continue;
            const to = visit(mask ^ first ^ second, p - 1, a - x, b - y);
            edges.push([4 * (n * i + j) + 2 * x + y, to]);
          }
      }
      if (!edges.length) throw Error("配对状态错误");
      states.push(edges);
      ids.set(key, states.length);
      return states.length;
    }
    const root = visit(all, P, ...need),
      offsets = [0, 0],
      transitions = [];
    for (const row of states) {
      for (const [v, to] of row) transitions.push(v, to);
      offsets.push(transitions.length);
    }
    const off = new Int32Array(offsets),
      edges = new Int32Array(transitions);
    const best = new Int16Array(root + 1),
      chosen = new Int32Array(root + 1),
      scores = new Int16Array(4 * n * n);
    function evaluate(slots) {
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
          const a = slots[i][0].length + slots[j][0].length;
          const b = slots[i][1].length + slots[j][1].length;
          for (let k = 0; k < 4; k++)
            scores[4 * (n * i + j) + k] =
              Math.min(a, m.floor[0] + (k >> 1)) + Math.min(b, m.floor[1] + (k & 1));
        }
      for (let id = 1; id <= root; id++) {
        let value = -1;
        for (let e = off[id]; e < off[id + 1]; e += 2) {
          const s = scores[edges[e]] + best[edges[e + 1]];
          if (s > value) {
            value = s;
            chosen[id] = e;
          }
        }
        best[id] = value;
      }
      const pairs = [];
      for (let id = root; id; ) {
        const e = chosen[id],
          v = edges[e],
          code = v >> 2,
          i = Math.floor(code / n),
          j = code % n;
        const target = [m.floor[0] + ((v >> 1) & 1), m.floor[1] + (v & 1)];
        pairs.push({ slices: [i, j], target });
        id = edges[e + 1];
      }
      return { pairs, moved: m.fruits.length - best[root] };
    }
    return { evaluate, states: root };
  }
  function assign(m, window, evaluate) {
    const { angle, margin } = window;
    const { slots, lift } = classify(m, angle);
    const { pairs, moved } = evaluate(slots);
    const owner = Array(m.n),
      pool = [[], []],
      moves = [];
    for (const id of lift) pool[m.fruits[id].t].push({ id, reason: "edge" });
    pairs.forEach((p, index) => {
      const [a, b] = p.slices;
      owner[a] = owner[b] = index;
      p.kept = [[], []];
      p.add = [[], []];
      for (const t of [0, 1]) {
        const all = slots[a][t].concat(slots[b][t]);
        p.kept[t] = all.slice(0, p.target[t]);
        for (const id of all.slice(p.target[t])) pool[t].push({ id, reason: "extra" });
      }
    });
    pairs.forEach((p, to) => {
      for (const t of [0, 1]) {
        while (p.add[t].length + p.kept[t].length < p.target[t]) {
          const q = pool[t].shift();
          p.add[t].push(q.id);
          moves.push({ ...q, to });
        }
      }
    });
    if (moves.length !== moved || pool[0].length || pool[1].length) throw Error("数量校验失败");
    let clearance = null;
    for (const { kept } of pairs)
      for (const id of kept.flat()) {
        const f = m.fruits[id];
        const delta = mod(f.a - angle, m.pitch);
        const free = Math.min(delta, m.pitch - delta) - f.half;
        clearance = clearance === null ? free : Math.min(clearance, free);
      }
    let digits = 2;
    while (
      clearance !== null &&
      digits < 12 &&
      Math.abs(angle - Number(angle.toFixed(digits))) >= clearance * 0.1
    )
      digits++;
    return {
      angle,
      label: angle.toFixed(digits),
      margin,
      clearance,
      pairs,
      moved,
      moves,
      owner,
      edge: lift.length,
    };
  }
  function solve(raw) {
    const model = normalize(raw),
      full = graph(model),
      opposite = graph(model, true);
    const windows = intervals(model);
    const zero = { angle: 0, margin: 0 };
    const classic = assign(model, zero, opposite.evaluate),
      fixed = assign(model, zero, full.evaluate);
    let best = null;
    const series = [];
    for (const w of windows) {
      const plan = assign(model, w, full.evaluate);
      series.push({ ...w, moved: plan.moved, edge: plan.edge });
      if (
        !best ||
        plan.moved < best.moved ||
        (plan.moved === best.moved &&
          (plan.margin > best.margin + 1e-9 ||
            (Math.abs(plan.margin - best.margin) <= 1e-9 && plan.angle < best.angle)))
      )
        best = plan;
    }
    return { model, classic, fixed, best, series, states: full.states };
  }
  return { fruit, normalize, intervals, classify, graph, assign, solve };
})();
if (typeof module !== "undefined") module.exports = Treat;
