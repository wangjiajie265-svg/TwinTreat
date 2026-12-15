"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const T = require("../web/core.js");
const example = require("../examples/five.json");
function verify(m, p) {
  const used = [],
    wedges = [],
    counts = [[], [], []];
  const moving = new Set(p.moves.map((v) => v.id));
  assert.equal(moving.size, p.moved);
  p.pairs.forEach(({ slices, target, kept, add }, i) => {
    assert.equal(slices.length, 2);
    wedges.push(...slices);
    counts[2].push(target[0] + target[1]);
    for (const t of [0, 1]) {
      assert.equal(target[t], kept[t].length + add[t].length);
      counts[t].push(target[t]);
      used.push(...kept[t], ...add[t]);
      for (const id of add[t]) {
        assert.equal(m.fruits[id].t, t);
        assert.ok(p.moves.some((q) => q.id === id && q.to === i));
      }
      for (const id of kept[t]) {
        const f = m.fruits[id];
        assert.equal(f.t, t);
        assert.ok(!moving.has(id));
        for (const delta of [-m.tolerance, 0, m.tolerance]) {
          const angle = Number(p.label) + delta;
          const index = Math.floor(((f.a - angle + 720) % 360) / m.pitch);
          assert.ok(slices.includes(index));
          for (let j = 0; j < m.n; j++) {
            const a = ((angle + j * m.pitch) * Math.PI) / 180;
            const x = Math.sin(a),
              y = -Math.cos(a);
            if (x * f.x + y * f.y < 0) continue;
            assert.ok(Math.abs(f.x * y - f.y * x) + 1e-9 >= f.r);
          }
        }
      }
    }
  });
  assert.deepEqual(
    used.sort((a, b) => a - b),
    m.fruits.map((f) => f.id),
  );
  assert.deepEqual(
    wedges.sort((a, b) => a - b),
    masks(m.n),
  );
  for (const a of counts) assert.ok(Math.max(...a) - Math.min(...a) <= 1);
}
function masks(n) {
  return Array.from({ length: n }, (_, i) => i);
}
test("five-person tart, no fruit and central fruit", () => {
  const r = T.solve(example);
  assert.deepEqual([r.classic.moved, r.fixed.moved, r.best.moved], [9, 6, 2]);
  for (const p of [r.classic, r.fixed, r.best]) verify(r.model, p);
  const center = { x: 0, y: 0, r: 0.1, t: 1 };
  assert.equal(T.solve({ ...example, berries: [] }).best.moved, 0);
  assert.equal(T.solve({ ...example, berries: [center] }).best.moved, 1);
  for (const patch of [
    { people: 9 },
    { tolerance: 10 },
    { berries: [{ ...center, r: 0 }] },
    { berries: [{ ...center, x: 1 }] },
  ])
    assert.throws(() => T.solve({ ...example, ...patch }));
});
let seed = 275;
function rand() {
  return (seed = (seed * 16807) % 2147483647) / 2147483647;
}
function data(n, count) {
  const berries = masks(count).map((i) => {
    const d = rand() * 0.78 + 0.02,
      a = rand() * Math.PI * 2;
    return { x: d * Math.cos(a), y: d * Math.sin(a), r: 0.02 + 0.09 * rand(), t: rand() < 0.5 ? 1 : 0 };
  });
  return { people: n, berries, tolerance: rand() * 4 };
}
// Full pairing and all high/low target vectors. No memoization or interval DP.
function brute(m) {
  const targets = [];
  const count = 1 << m.P;
  for (let a = 0; a < count; a++)
    for (let b = 0; b < count; b++) {
      const t = masks(m.P).map((i) => [m.floor[0] + ((a >> i) & 1), m.floor[1] + ((b >> i) & 1)]);
      if ([0, 1].some((k) => t.reduce((s, v) => s + v[k], 0) !== m.totals[k])) continue;
      const sums = t.map((v) => v[0] + v[1]);
      if (Math.max(...sums) - Math.min(...sums) <= 1) targets.push(t);
    }
  const pairs = [];
  function generate(left, steps) {
    if (!left.length) {
      pairs.push(steps);
      return;
    }
    for (let j = 1; j < left.length; j++)
      generate(
        left.filter((_, i) => i && i !== j),
        [...steps, [left[0], left[j]]],
      );
  }
  generate(masks(m.n), []);
  let best = m.fruits.length;
  for (const row of T.intervals(m)) {
    const slots = T.classify(m, row.angle).slots;
    for (const pairing of pairs) {
      const values = pairing.map(([i, j]) => [0, 1].map((t) => slots[i][t].length + slots[j][t].length));
      for (const t of targets) {
        let keep = 0;
        for (let k = 0; k < m.P; k++)
          for (let type = 0; type < 2; type++) keep += Math.min(values[k][type], t[k][type]);
        best = Math.min(best, m.fruits.length - keep);
      }
    }
  }
  return best;
}
test("full target and matching enumeration for 180 layouts", () => {
  for (let i = 0; i < 180; i++) {
    const r = T.solve(data(2 + (i % 3), 1 + Math.floor(rand() * 18)));
    assert.equal(r.best.moved, brute(r.model));
    verify(r.model, r.best);
  }
});
test("all plates balanced and no retained disk crossed under angular errors", () => {
  for (let i = 0; i < 245; i++) {
    const r = T.solve(data(2 + (i % 7), 1 + Math.floor(rand() * 54)));
    for (const p of [r.best, r.classic, r.fixed]) verify(r.model, p);
    assert.ok(r.best.moved <= r.fixed.moved && r.fixed.moved <= r.classic.moved);
  }
});
