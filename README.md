# TwinTreat · 双份甜点

[下载离线网页](https://github.com/wangjiajie265-svg/TwinTreat/releases/download/v0.1.0/TwinTreat.html) · [分盘图](docs/card.png) · [移动版预览](docs/mobile.png)

一人拿两块等大的扇形蛋糕。草莓数、蓝莓数和水果总数都要求各盘之间相差最多一颗，能不能尽量少挪水果？

![五人蛋糕的分块、盘号和补水果清单](docs/preview.png)

## 用法

1. 选择 2–8 人。每盘拿两块。可以拖动示例上的水果，也可以换一张正上方所拍的圆形蛋糕照片，平移并缩放对齐外圈。
2. 选择红色或蓝色标记，调好半径后点击添加水果。每个圆代表一颗水果，圆要覆盖完整轮廓。可标记 56 颗。拖动已有标记修正位置。调整照片对齐方式会清空标记，可撤回。
3. 选择角度余量。从正上方顺时针读第一条分界的角度。点击盘号高亮对应的两块。先取下所有黄圈中的水果，再按扇形编号分盘，最后把取下的水果补到字母所指的盘中。
4. 保存一张分盘图，或导出几何数据和配对记录。图片包含当前蛋糕画面，JSON 只包含参数、标记和计算结果。计算在本机完成。

[示例](examples/five.json) 有 9 颗草莓、10 颗蓝莓、5 人，角度余量为 1°。从 12 点方向开始，按相对的两块配对要取下 9 颗。保持角度只改配对需取下 6 颗。一起调整后只需取下 2 颗，给 A 盘补 1 颗蓝莓，给 C 盘补 1 颗草莓。示例专门用于展示这三个方案，实际改善量取决于摆放位置。

## Why it works

A single fruit is modeled by a disk of radius r at distance d from the cake center. For P guests, the wedge pitch is 180° / P. When d exceeds r, each fruit blocks a half-angle of asin(r / d) plus the chosen error allowance. Fruits reaching the center always need lifting. A touch counts as blocked.

The arrangement changes only at the ends of those forbidden intervals modulo one pitch. Within each open interval, every fruit stays in the same wedge or stays blocked, up to a cyclic relabeling. Checking an endpoint cannot yield a lower cost because a touching disk must be moved. The program evaluates every distinct open interval wider than 10⁻⁹ degrees and uses its midpoint. Ties favor wider intervals and then smaller angles. Floating-point comparisons include a 10⁻¹⁰ degree guard.

For each orientation, assign each plate a low or high target per fruit type. With T berries of one kind, every target must be floor(T/P) or one higher, with T mod P high plates. If the two high quotas sum to at most P, allow at most one high type per plate. If they sum to at least P, require at least one. This guarantees balanced totals as well as balanced individual types.

The dynamic program pairs the first unused wedge with another free wedge. Its state also remembers both remaining high quotas. For a pair and a target, at most the smaller of the target and the intact fruit count of each type can stay on the cake. Maximizing their sum minimizes transfers. All remaining fruits can fill the deficits because the targets sum to the inventories. The exported plan specifies each transfer by its original mark index and destination. JSON wedge, plate and fruit indices start at zero.

The model assumes a circular cake, equal angular wedges, a fixed common center, and toppings that can be lifted individually. The count model ignores mass and ingredients. The displayed extra angular margin is calculated from retained marks. Camera tilt, imprecise annotations, center displacement and irregular shapes can change the outcome. Tests cover simulated layouts.

## Reproduce

```sh
python build.py
node --test tests/core.test.js
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

Tests compare the dynamic program against exhaustive pairings and target assignments on 180 seeded layouts. Another 245 layouts check all three strategies for inventory conservation, balanced plates and geometric clearance at the displayed angle and error limits. The browser test covers editing, photo import, undo and PNG/JSON exports.

Optional CUDA cross-check for eight guests, 16 strawberries and 24 blueberries with fixed per-plate targets of 2 and 3 each.

```sh
python -m pip install numpy nvidia-cuda-nvrtc-cu12
python tools/matchings.py
```

On an RTX 5090 Laptop GPU the verifier evaluated 2,027,025 perfect matchings for each of 78 orientation windows. All 158,107,950 evaluations together gave the same per-window minima as the browser solver. The GPU verifier uses the app's window midpoints, independently checks disk clearance and enumerates the matching choices. The released app runs without CUDA.

MIT
