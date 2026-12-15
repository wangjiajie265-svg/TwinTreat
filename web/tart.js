"use strict";
const Tart = (() => {
  const tau = Math.PI * 2,
    rad = tau / 360;
  const colors = ["#ffc1bc", "#c6e4ff", "#f5d892", "#c6e3bc", "#dac9fa", "#ffaeba", "#a6ddd9", "#f5ceb0"];
  const label = (i) => String.fromCharCode(65 + i);
  const two = (i) => String(i + 1).padStart(2, "0");
  function paint(g, s, m, plan, focus, photo, align, drag, writing = false) {
    const circle = (x, y, r, c) => {
      g.beginPath();
      g.arc(x, y, r, 0, tau);
      if (c) {
        g.fillStyle = c;
        g.fill();
      }
    };
    function ring(x, y, r, w, c) {
      circle(x, y, r);
      g.lineWidth = w;
      g.strokeStyle = c;
      g.stroke();
    }
    function grad(x, y, r, colors) {
      const v = g.createRadialGradient(x - r * 0.3, y - r * 0.45, 0, x, y, r);
      colors.forEach((c, i) => v.addColorStop(i / (colors.length - 1), c));
      return v;
    }
    function polar(a, r) {
      return [Math.sin(a * rad) * r, -Math.cos(a * rad) * r];
    }
    function ink(text, x, y, size, c = "#422831", font = "Arial") {
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = c;
      g.font = "bold " + size + "px " + font;
      g.fillText(text, x, y + 1);
    }
    function berry(f) {
      g.save();
      const x = f.x * 500,
        y = f.y * 500,
        r = f.r * 500;
      g.translate(x, y);
      if (photo) {
        ring(0, 0, r, 4, "#3f131e");
        ring(0, 0, r, 2, f.t ? "#b7e5ff" : "#ffaba6");
        circle(0, 0, 7, f.t ? "#6777d5" : "#e34858");
        g.restore();
        return;
      }
      g.rotate(f.id * 2.657);
      g.scale(r / 50, r / 50);
      if (f.t === 1) {
        circle(3, 5, 51, "#51304065");
        circle(0, 0, 50, grad(0, 0, 50, ["#a1aec9", "#707ea1", "#454e7b", "#242340"]));
        g.strokeStyle = "#d9f1ff99";
        g.lineWidth = 3;
        g.beginPath();
        g.arc(-2, -4, 38, 3.3, 4.7);
        g.stroke();
        circle(6, 2, 17, "#595a83");
        g.fillStyle = "#262038";
        g.beginPath();
        for (let i = 0; i <= 10; i++)
          g.lineTo(
            6 + Math.cos((tau * i) / 10) * (i % 2 ? 8 : 18),
            2 + Math.sin((tau * i) / 10) * (i % 2 ? 8 : 18),
          );
        g.fill();
      } else {
        g.beginPath();
        g.moveTo(0, 48);
        g.bezierCurveTo(-20, 45, -63, -1, -36, -34);
        g.bezierCurveTo(-22, -49, 20, -47, 34, -32);
        g.bezierCurveTo(62, -1, 21, 44, 0, 48);
        g.fillStyle = grad(0, 0, 50, ["#ff8881", "#f7444c", "#cd122e", "#790922"]);
        g.shadowColor = "#52223580";
        g.shadowBlur = 7;
        g.shadowOffsetY = 4;
        g.fill();
        g.shadowColor = "transparent";
        for (let j = 0; j < 6; j++) {
          const count = [5, 6, 6, 5, 4, 2][j];
          for (let i = 0; i < count; i++) {
            const px = (i - (count - 1) / 2) * 12.5 + (j % 2 ? 2 : -2),
              py = j * 11.5 - 26;
            g.fillStyle = "#8b0c225e";
            g.beginPath();
            g.ellipse(px, py, 2.8, 4, -px * 0.009, 0, tau);
            g.fill();
            g.fillStyle = "#ffeeb3";
            g.beginPath();
            g.ellipse(px - 0.2, py + 1, 1.3, 2.35, -px * 0.009, 0, tau);
            g.fill();
          }
        }
        for (let j = -2; j <= 2; j++) {
          g.save();
          g.translate(0, -36);
          g.rotate(j * 1.1);
          g.fillStyle = j % 2 ? "#38704b" : "#65904c";
          g.beginPath();
          g.moveTo(0, 3);
          g.quadraticCurveTo(-9, -4, 0, -16);
          g.quadraticCurveTo(7, -5, 0, 3);
          g.fill();
          g.restore();
        }
      }
      g.restore();
    }
    g.save();
    g.translate(s.cx, s.cy);
    g.scale(s.r / 500, s.r / 500);
    g.shadowColor = "#69383138";
    g.shadowBlur = 22;
    g.shadowOffsetY = 10;
    circle(0, 0, 586, "#fffefd");
    g.shadowColor = "transparent";
    ring(0, 0, 577, 2, "#d8c1aa");
    ring(0, 0, 571, 1, "#eedbc8");
    if (photo) {
      const im = photo.img;
      g.save();
      if (!align) {
        circle(0, 0, 500);
        g.clip();
      }
      const factor = (1000 * photo.z) / Math.min(im.width, im.height);
      const w = im.width * factor,
        h = im.height * factor;
      g.drawImage(im, photo.x * 500 - w / 2, photo.y * 500 - h / 2, w, h);
      g.restore();
      if (align) {
        g.setLineDash([14, 8]);
        ring(0, 0, 500, 8, "#672f39");
        ring(0, 0, 500, 4, "#fff6da");
        g.setLineDash([]);
        circle(0, 0, 8, "#fff6da");
        g.restore();
        return;
      }
    } else {
      circle(0, 4, 503, grad(0, 4, 503, ["#fff7e5", "#dfa762", "#d19855", "#9f5029"]));
      circle(0, 0, 487, grad(0, 0, 487, ["#fff8e8", "#fff3d8", "#ffedc9", "#e8caa3"]));
      for (let k = 0; k < 46; k++) {
        const angle = (k * tau) / 46;
        g.save();
        g.rotate(angle);
        g.translate(0, -457);
        circle(3, 5, 35, "#b9773240");
        for (let j = 0; j < 7; j++) {
          g.rotate(tau / 7);
          g.beginPath();
          g.ellipse(4, -15, 14, 21, 0.55, 0, tau);
          g.fillStyle = grad(4, -15, 24, ["#fffef7", "#fff9e7", "#efdab8"]);
          g.fill();
        }
        circle(0, 0, 13, grad(0, 0, 13, ["#fff", "#fff7e3"]));
        g.restore();
      }
      let seed = 1589;
      function random() {
        return (seed = (seed * 16807) % 2147483647) / 2147483647;
      }
      for (let i = 0; i < 1100; i++) {
        const [x, y] = polar(360 * random(), 412 * Math.sqrt(random()));
        circle(x, y, 0.6 + 2.3 * random(), i % 7 ? "#cf793435" : "#a14d2454");
      }
    }
    if (!drag) {
      for (let k = 0; k < m.n; k++) {
        const deg = plan.angle + k * m.pitch,
          a = deg * rad - Math.PI / 2;
        if (focus >= 0) {
          g.beginPath();
          g.moveTo(0, 0);
          g.arc(0, 0, 500, a, a + m.pitch * rad);
          g.closePath();
          g.fillStyle = plan.owner[k] === focus ? colors[focus] + "55" : "#29172c4d";
          g.fill();
        }
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(...polar(deg, 502));
        g.strokeStyle = photo ? "#ffffffdd" : "#fffcf5";
        g.lineWidth = 8;
        g.stroke();
        g.strokeStyle = k === 0 ? "#a92946" : "#602735b0";
        g.lineWidth = k === 0 ? 5 : 3;
        if (k) g.setLineDash([10, 8]);
        g.stroke();
        g.setLineDash([]);
        const [x, y] = polar(deg + m.pitch / 2, 539);
        circle(x, y, 33, colors[plan.owner[k]]);
        if (focus === plan.owner[k]) ring(x, y, 33, 4, "#6d3353");
        ink(k + 1, x, y, 31);
      }
    }
    const marks = drag ? drag : m.fruits;
    for (const f of marks) berry(f);
    if (!drag) {
      for (const { id, to } of plan.moves) {
        const f = m.fruits[id],
          x = 500 * f.x,
          y = 500 * f.y;
        if (focus !== -1 && focus !== to) {
          ring(x, y, f.r * 500 + 7, 4, "#ffffffbb");
          continue;
        }
        ring(x, y, f.r * 500 + 6, 11, "#733622");
        ring(x, y, f.r * 500 + 6, 7, "#ffcf49");
        circle(x, y, 22, "#ffdd66");
        ink(label(to), x, y, 30);
      }
      circle(0, 0, 8, "#822638");
    }
    g.restore();
  }
  function frame(c) {
    const w = c.clientWidth,
      h = c.clientHeight;
    return { cx: w / 2, cy: h / 2, r: Math.min(w / 2.48, h / 2.46) };
  }
  function draw(c, ...args) {
    const size = frame(c),
      d = Math.max(2, Math.min(3, devicePixelRatio || 1));
    c.width = Math.round(c.clientWidth * d);
    c.height = Math.round(c.clientHeight * d);
    const g = c.getContext("2d");
    g.scale(d, d);
    paint(g, size, ...args);
    return size;
  }
  function card(m, plan, photo) {
    const canvas = document.createElement("canvas");
    canvas.width = 1960;
    canvas.height = 1440;
    const g = canvas.getContext("2d");
    g.fillStyle = "#fff8ee";
    g.fillRect(0, 0, 1960, 1440);
    g.fillStyle = "#9c2d41";
    g.font = "bold italic 64px Georgia";
    g.fillText("TwinTreat", 65, 98);
    g.font = "34px system-ui";
    g.fillText(m.P + " 人　/　" + m.n + " 等份　/　从 12 点方向顺时针 " + plan.label + "°", 480, 91);
    paint(g, { cx: 650, cy: 742, r: 505 }, m, plan, -1, photo, false, null, true);
    g.fillStyle = "#422831";
    g.font = "bold 40px system-ui";
    g.fillText("先取下黄圈内 " + plan.moved + " 颗，按字母分盘", 1260, 256);
    g.font = "31px system-ui";
    g.fillText("盘号　 扇形编号　　草莓　  蓝莓", 1260, 358);
    plan.pairs.forEach((p, i) => {
      const y = 430 + i * 105;
      g.fillStyle = colors[i];
      g.fillRect(1260, y - 37, 62, 54);
      g.fillStyle = "#422831";
      g.font = "bold 34px Arial";
      g.fillText(label(i), 1279, y + 2);
      g.font = "35px Consolas,monospace";
      g.fillText(p.slices.map(two).join(" + "), 1380, y);
      g.fillText(p.target[0], 1623, y);
      g.fillText(p.target[1], 1760, y);
    });
    g.font = "26px system-ui";
    g.fillStyle = "#846456";
    g.fillText("每人两块　·　表中为补齐后的总数　·　角度余量 " + m.tolerance + "°", 1240, 1360);
    return canvas;
  }
  return { draw, label, colors, card, two };
})();
