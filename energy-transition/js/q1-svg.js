// Q1: stacked area chart drawn with plain SVG DOM calls (no chart library).
function drawQ1(data) {
  const NS = "http://www.w3.org/2000/svg";
  const box = document.getElementById("q1-chart");
  const sel = document.getElementById("q1-place");
  const legend = document.getElementById("q1-legend");
  const names = data.mixSources;
  const colorVar = i => `--c${i + 1}`;
  let place = "World", mode = "abs";

  Object.keys(data.mix).forEach(p => sel.add(new Option(p, p)));
  legend.innerHTML = names.map((n, i) => `<span><i style="background:var(${colorVar(i)})"></i>${n}</span>`).join("");
  sel.onchange = () => { place = sel.value; render(); };
  document.querySelectorAll("#q1 .seg button").forEach(b => b.onclick = () => {
    mode = b.dataset.mode;
    document.querySelectorAll("#q1 .seg button").forEach(x => x.setAttribute("aria-pressed", x === b));
    render();
  });

  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  function niceMax(v) {
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
  }

  function render() {
    box.innerHTML = "";
    const rows = data.mix[place].map(r => {
      const vals = r.slice(1), tot = vals.reduce((a, b) => a + b, 0);
      return { year: r[0], vals: mode === "share" ? vals.map(v => v / tot * 100) : vals, raw: vals, tot };
    });
    const W = box.clientWidth || 900, H = Math.max(300, Math.min(440, W * 0.5));
    const m = { t: 10, r: 112, b: 30, l: 56 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const y0 = rows[0].year, y1 = rows[rows.length - 1].year;
    const maxY = mode === "share" ? 100 : niceMax(Math.max(...rows.map(r => r.vals.reduce((a, b) => a + b, 0))));
    const X = yr => m.l + (yr - y0) / (y1 - y0) * iw;
    const Y = v => m.t + ih - v / maxY * ih;

    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img",
      "aria-label": `Stacked area chart of primary energy by source, ${place}, ${y0} to ${y1}` }, box);

    // gridlines + y ticks
    for (let i = 0; i <= 5; i++) {
      const v = maxY / 5 * i, y = Y(v);
      el("line", { x1: m.l, x2: m.l + iw, y1: y, y2: y, stroke: css(i ? "--grid" : "--axis"), "stroke-width": 1 }, svg);
      const t = el("text", { x: m.l - 8, y: y + 4, "text-anchor": "end", fill: css("--ink-2"), "font-size": 12 }, svg);
      t.textContent = mode === "share" ? v + "%" : compact(v);
    }
    const yt = el("text", { x: 0, y: 0, transform: `translate(14 ${m.t + ih / 2}) rotate(-90)`, "text-anchor": "middle", fill: css("--ink-2"), "font-size": 12 }, svg);
    yt.textContent = mode === "share" ? "Share of primary energy" : "Primary energy (TWh)";
    for (let yr = Math.ceil(y0 / 10) * 10; yr <= y1; yr += 10) {
      const t = el("text", { x: X(yr), y: H - 8, "text-anchor": "middle", fill: css("--ink-2"), "font-size": 12 }, svg);
      t.textContent = yr;
    }

    // stacked areas, bottom (coal) to top (other renewables); 1px surface stroke gives the gap between bands
    const cum = rows.map(() => 0);
    const bands = names.map((n, i) => {
      const lower = cum.slice();
      rows.forEach((r, j) => cum[j] += r.vals[i]);
      const top = rows.map((r, j) => `${X(r.year)},${Y(cum[j])}`);
      const bottom = rows.map((r, j) => `${X(r.year)},${Y(lower[j])}`).reverse();
      el("polygon", { points: top.concat(bottom).join(" "), fill: css(colorVar(i)), stroke: css("--surface"), "stroke-width": 1 }, svg);
      return { n, i, mid: (Y(cum[rows.length - 1]) + Y(lower[rows.length - 1])) / 2, h: Y(lower[rows.length - 1]) - Y(cum[rows.length - 1]) };
    });

    // direct labels at the right edge for bands tall enough to hold one
    let lastY = -Infinity;
    bands.slice().reverse().forEach(b => {
      if (b.h < 14) return;
      const y = Math.max(b.mid + 4, lastY + 14);
      lastY = y;
      const t = el("text", { x: m.l + iw + 8, y, fill: css("--ink-2"), "font-size": 12 }, svg);
      t.textContent = b.n;
    });

    // crosshair + tooltip
    const cross = el("line", { y1: m.t, y2: m.t + ih, stroke: css("--ink"), "stroke-width": 1, opacity: 0 }, svg);
    const hit = el("rect", { x: m.l, y: m.t, width: iw, height: ih, fill: "transparent" }, svg);
    hit.addEventListener("mousemove", e => {
      const r = svg.getBoundingClientRect();
      const px = (e.clientX - r.left) * W / r.width;
      const yr = Math.round(y0 + (px - m.l) / iw * (y1 - y0));
      const row = rows.find(d => d.year === yr);
      if (!row) return;
      cross.setAttribute("x1", X(yr)); cross.setAttribute("x2", X(yr)); cross.setAttribute("opacity", 0.4);
      const lines = names.map((n, i) => ({ n, i, v: row.raw[i] })).reverse().map(d =>
        `<div class="row"><span><i style="background:var(${colorVar(d.i)})"></i>${d.n}</span><span>${
          mode === "share" ? fmt(d.v / row.tot * 100, 1) + "%" : fmt(d.v) + " TWh"}</span></div>`).join("");
      showTip(`<b>${place}, ${yr}</b>${lines}<div class="row"><span>Total</span><span>${fmt(row.tot)} TWh</span></div>`, e.pageX, e.pageY);
    });
    hit.addEventListener("mouseleave", () => { cross.setAttribute("opacity", 0); hideTip(); });

    buildTable(document.getElementById("q1-table"), ["Year", ...names, "Total"],
      rows.slice().reverse().map(r => [r.year, ...r.raw.map(v => fmt(v)), fmt(r.tot)]));
  }

  render();
  window.addEventListener("resize", render);
  redrawers.push(render);
}
