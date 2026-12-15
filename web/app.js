"use strict";
const $ = (id) => document.getElementById(id);
const demo = {
  people: 5,
  tolerance: 1,
  berries: [
    { x: -0.2037, y: 0.547, r: 0.091, t: 0 },
    { x: -0.4893, y: 0.2557, r: 0.091, t: 0 },
    { x: -0.6988, y: -0.4261, r: 0.091, t: 0 },
    { x: -0.1138, y: -0.7308, r: 0.091, t: 0 },
    { x: 0.8157, y: 0.1139, r: 0.091, t: 0 },
    { x: 0.6163, y: -0.0035, r: 0.091, t: 0 },
    { x: 0.5863, y: -0.4948, r: 0.091, t: 0 },
    { x: 0.3985, y: 0.6944, r: 0.091, t: 0 },
    { x: -0.812, y: 0.0692, r: 0.091, t: 0 },
    { x: 0.3578, y: 0.0734, r: 0.048, t: 1 },
    { x: 0.1125, y: 0.407, r: 0.048, t: 1 },
    { x: -0.4448, y: -0.2961, r: 0.048, t: 1 },
    { x: 0.2584, y: 0.1901, r: 0.048, t: 1 },
    { x: -0.1167, y: -0.35, r: 0.048, t: 1 },
    { x: -0.2328, y: 0.2864, r: 0.048, t: 1 },
    { x: -0.2979, y: -0.2844, r: 0.048, t: 1 },
    { x: 0.4287, y: -0.6958, r: 0.048, t: 1 },
    { x: 0.4197, y: 0.3171, r: 0.048, t: 1 },
    { x: -0.4176, y: -0.0915, r: 0.048, t: 1 },
  ],
};
const cake = $("cake");
let raw = structuredClone(demo),
  out,
  frame,
  photo = null,
  tool = "move",
  mode = "best",
  focus = -1,
  drag = null;
const stack = [];
const redBlue = (t) => (t === 0 ? "草莓" : "蓝莓");
const fit = () => out[mode];
function remember() {
  stack.push({ raw: structuredClone(raw), offset: photo ? [photo.x, photo.y, photo.z] : null });
  if (stack.length > 40) stack.shift();
}
function draw() {
  frame = Tart.draw(cake, out.model, fit(), focus, photo, tool === "align", drag?.items);
}
function solve() {
  drag = null;
  out = Treat.solve(raw);
  focus = -1;
  update();
}
function update() {
  const m = out.model,
    p = fit(),
    adjust = tool === "align";
  $("n").textContent = m.P;
  $("less").disabled = m.P === 2;
  $("more").disabled = m.P === 8;
  $("reds").textContent = m.totals[0];
  $("blues").textContent = m.totals[1];
  $("amount").textContent = m.n + " 块";
  $("moved").textContent = p.moved;
  $("hintAngle").innerHTML = `从 12 点顺转<b>${p.label}°</b>`;
  $("undo").disabled = !stack.length;
  $("png").disabled = $("report").disabled = adjust;
  $("photobar").hidden = $("zoomLabel").hidden = !photo;
  $("align").setAttribute("aria-pressed", adjust);
  $("align").textContent = adjust ? "确认位置" : "平移照片";
  $("radiusLabel").hidden = adjust;
  $("size").textContent = $("radius").value + "%";
  $("deg").textContent = m.tolerance + "°";
  $("tolerance").value = m.tolerance;
  if (photo) $("zoom").value = photo.z;
  $("clear").disabled = !m.fruits.length;
  for (const b of document.querySelectorAll("[data-tool]"))
    b.setAttribute("aria-pressed", tool === b.dataset.tool);
  for (const b of document.querySelectorAll("[data-mode]")) {
    b.setAttribute("aria-pressed", mode === b.dataset.mode);
    b.querySelector("b").textContent = out[b.dataset.mode].moved + " 颗";
  }
  $("compare").textContent = adjust
    ? "先将照片中的蛋糕对准圆形边界。"
    : `${p.edge} 颗靠近分界，${p.moved - p.edge} 颗用于平衡数量。` +
      (mode === "best" ? `比对面配对少挪 ${out.classic.moved - p.moved} 颗。` : "从 12 点方向开始等分。");
  if (!adjust && p.clearance !== null)
    $("compare").textContent +=
      p.clearance < 0.1
        ? "余量不足 0.1°，请提高角度余量再计算。"
        : "设置的余量之外，还可偏转 " + (Math.floor(p.clearance * 100) / 100).toFixed(2) + "°。";
  $("pairs").innerHTML = p.pairs
    .map((v, i) => {
      const n = v.add[0].length + v.add[1].length;
      return `<button class="pair" data-pair="${i}" aria-pressed="${i === focus}"><b style="background:${Tart.colors[i]}">${Tart.label(i)}</b><strong>${v.slices.map(Tart.two).join(" + ")}</strong><span><i class="red"></i>${v.target[0]}　<i class="blue"></i>${v.target[1]}</span><em>${n ? "＋" + n + " 颗" : "齐了"}</em></button>`;
    })
    .join("");
  const list = p.pairs
    .map((v, i) => {
      if (focus >= 0 && focus !== i) return "";
      const items = v.add.map((a, t) => (a.length ? a.length + " 颗" + redBlue(t) : "")).filter(Boolean);
      return items.length ? Tart.label(i) + " 盘补 " + items.join("、") : "";
    })
    .filter(Boolean);
  $("transfer").textContent = adjust
    ? "标记前先对齐照片。"
    : list.length
      ? "先取下黄圈内的水果。" + list.join("。") + "。"
      : m.fruits.length
        ? "这" + (focus < 0 ? "些盘" : "一盘") + "不需要补水果。"
        : "请先在画面上标记水果。";
  $("tip").textContent = adjust
    ? "把蛋糕中心拖到圆心，调节照片缩放。"
    : tool === "move"
      ? "点扇形看分盘，拖动水果可换位置。黄圈内字母是补入盘号。"
      : tool === "del"
        ? "点一下要移除的水果。"
        : "点击添加" +
          (tool === "red" ? "草莓" : "蓝莓") +
          "，拖动已有标记可调整位置。半径按蛋糕半径百分比计。";
  $("stats").textContent =
    `遍历 ${out.series.length} 个角度区间　·　每块 ${m.pitch.toFixed(2)}°　·　按整颗计数`;
  draw();
}
function setTool(t) {
  tool = t;
  drag = null;
  focus = -1;
  if (t === "red" || t === "blue") $("radius").value = t === "red" ? 9 : 5;
  update();
}
function people(delta) {
  remember();
  raw.people += delta;
  solve();
}
$("more").onclick = () => people(1);
$("less").onclick = () => people(-1);
$("tolerance").onchange = (e) => {
  remember();
  raw.tolerance = +e.target.value;
  solve();
};
$("tolerance").oninput = (e) => ($("deg").textContent = e.target.value + "°");
$("radius").oninput = (e) => ($("size").textContent = e.target.value + "%");
$("tools").onclick = (e) => {
  const b = e.target.closest("button");
  if (b) setTool(b.dataset.tool);
};
$("modes").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  mode = b.dataset.mode;
  focus = -1;
  update();
};
function highlight(i) {
  focus = focus === i ? -1 : i;
  update();
}
$("pairs").onclick = (e) => {
  const b = e.target.closest("button");
  if (b) highlight(+b.dataset.pair);
};
$("all").onclick = () => highlight(-1);
$("clear").onclick = () => {
  remember();
  raw.berries = [];
  solve();
};
$("restore").onclick = () => {
  photo?.img.close();
  photo = null;
  stack.length = 0;
  raw = structuredClone(demo);
  tool = "move";
  mode = "best";
  solve();
};
$("undo").onclick = () => {
  if (!stack.length) return;
  const q = stack.pop();
  raw = q.raw;
  if (q.offset && photo) [photo.x, photo.y, photo.z] = q.offset;
  tool = "move";
  solve();
};
function coords(e) {
  const rect = cake.getBoundingClientRect();
  return [(e.clientX - rect.left - frame.cx) / frame.r, (e.clientY - rect.top - frame.cy) / frame.r];
}
function limit(x, y, r) {
  const factor = Math.max(1, Math.hypot(x, y) / (1 - r));
  return { x: x / factor, y: y / factor };
}
function target(x, y) {
  const a = ((Math.atan2(x, -y) * 180) / Math.PI - fit().angle + 360) % 360;
  return fit().owner[Math.floor(a / out.model.pitch)];
}
cake.onpointerdown = (e) => {
  if (e.button || drag) return;
  const [x, y] = coords(e);
  if (tool === "align") {
    remember();
    drag = { id: e.pointerId, x, y, bx: photo.x, by: photo.y };
    raw.berries = [];
  } else {
    if (Math.hypot(x, y) > 1.13) return;
    const hit = out.model.fruits.findLastIndex(
      (b) => Math.hypot(x - b.x, y - b.y) <= Math.max(b.r, 8 / frame.r),
    );
    if (tool === "del") {
      if (hit >= 0) {
        remember();
        raw.berries.splice(hit, 1);
        solve();
      }
      return;
    }
    if (hit >= 0) {
      drag = { id: e.pointerId, x, y, hit, changed: false, seed: raw.berries[hit] };
    } else if (tool === "red" || tool === "blue") {
      const r = +$("radius").value / 100;
      if (raw.berries.length >= 56) {
        $("tip").textContent = "最多标记 56 颗水果。";
        return;
      }
      if (Math.hypot(x, y) > 1) return;
      remember();
      raw.berries.push({ ...limit(x, y, r), r, t: tool === "red" ? 0 : 1 });
      solve();
      return;
    } else {
      highlight(target(x, y));
      return;
    }
  }
  cake.setPointerCapture(e.pointerId);
};
cake.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const [x, y] = coords(e);
  if (tool === "align") {
    photo.x = drag.bx + x - drag.x;
    photo.y = drag.by + y - drag.y;
  } else {
    if (Math.hypot(x - drag.x, y - drag.y) * frame.r < 3 && !drag.changed) return;
    drag.changed = true;
    drag.items = out.model.fruits.slice();
    const f = drag.seed;
    drag.items[drag.hit] = { ...f, ...limit(f.x + x - drag.x, f.y + y - drag.y, f.r), id: drag.hit };
  }
  draw();
};
cake.onpointerup =
  cake.onpointercancel =
  cake.onlostpointercapture =
    (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (tool !== "align") {
        if (!drag.changed) {
          const dest = fit().moves.find((q) => q.id === drag.hit)?.to ?? target(drag.x, drag.y);
          drag = null;
          highlight(dest);
          return;
        }
        remember();
        const { x, y, r, t } = drag.items[drag.hit];
        raw.berries[drag.hit] = { x, y, r, t };
      }
      solve();
    };
$("photo").onclick = () => $("upload").click();
$("upload").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 25 * 1024 * 1024)
      throw Error();
    const img = await createImageBitmap(file);
    if (img.width * img.height > 45000000) {
      img.close();
      throw Error();
    }
    photo?.img.close();
    stack.length = 0;
    photo = { img, z: 1, x: 0, y: 0 };
    raw.berries = [];
    tool = "align";
    solve();
  } catch {
    $("tip").textContent = "请选择 25 MiB、4500 万像素以内的 PNG、JPEG 或 WebP 图片。";
  } finally {
    e.target.value = "";
  }
};
$("align").onclick = () => setTool(tool === "align" ? "red" : "align");
$("zoom").onchange = (e) => {
  remember();
  photo.z = +e.target.value;
  raw.berries = [];
  tool = "align";
  solve();
};
$("guide").onclick = () => $("how").showModal();
$("close").onclick = () => $("how").close();
function save(blob, file) {
  const el = document.createElement("a");
  el.href = URL.createObjectURL(blob);
  el.download = file;
  el.click();
  setTimeout(() => URL.revokeObjectURL(el.href), 5000);
}
$("png").onclick = () => Tart.card(out.model, fit(), photo).toBlob((b) => save(b, "TwinTreat.png"));
$("report").onclick = () =>
  save(
    new Blob(
      [JSON.stringify({ version: 1, mode, input: raw, selected: fit(), series: out.series }, null, 2)],
      { type: "application/json" },
    ),
    "TwinTreat.json",
  );
solve();
new ResizeObserver(draw).observe(cake);
