// Q2: heatmap drawn pixel-by-pixel on an HTML <canvas> (no chart library).
function drawQ2(data) {
  const canvas = document.getElementById("q2-canvas");
  const ctx = canvas.getContext("2d");
  const sortSel = document.getElementById("q2-sort");
  const [yStart, yEnd] = data.heatYears;
  const years = Array.from({ length: yEnd - yStart + 1 }, (_, i) => yStart + i);
  const rowsAll = Object.entries(data.heat).map(([name, vals]) => ({ name, vals, change: vals[vals.length - 1] - vals[0] }));
  let rows = [], layout = null;

  // sequential blue ramp, interpolated between the theme's 8 steps
  function rampColor(t) {
    const stops = ["--q0", "--q1", "--q2", "--q3", "--q4", "--q5", "--q6", "--q7"].map(v => hexToRgb(css(v)));
    const p = Math.min(1, Math.max(0, t)) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(p)), f = p - i;
    const c = stops[i].map((a, k) => Math.round(a + (stops[i + 1][k] - a) * f));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  }
  function hexToRgb(h) { h = h.replace("#", ""); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); }

  function drawRamp() {
    const r = document.getElementById("q2-ramp"), c = r.getContext("2d");
    for (let x = 0; x < r.width; x++) { c.fillStyle = rampColor(x / (r.width - 1)); c.fillRect(x, 0, 1, r.height); }
  }

  function sortRows() {
    const s = sortSel.value;
    rows = rowsAll.slice().sort((a, b) =>
      s === "name" ? a.name.localeCompare(b.name) : s === "latest" ? b.vals.at(-1) - a.vals.at(-1) : b.change - a.change);
  }

  function render() {
    const W = canvas.parentElement.clientWidth || 900;
    const labelW = W < 600 ? 96 : 140, rightW = 64, top = 22, cellH = 18, gap = 2;
    const H = top + rows.length * cellH + 4;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const cellW = (W - labelW - rightW) / years.length;
    layout = { labelW, top, cellH, cellW, W, H };

    ctx.font = `12px ${css("--font")}`;
    ctx.textBaseline = "middle";
    // year header every 4 years
    ctx.fillStyle = css("--ink-2"); ctx.textAlign = "center";
    years.forEach((y, j) => { if ((y - yStart) % 4 === 0) ctx.fillText(y, labelW + j * cellW + cellW / 2, top / 2); });
    ctx.textAlign = "left"; ctx.fillText("Change", W - rightW + 10, top / 2);

    rows.forEach((r, i) => {
      const y = top + i * cellH;
      ctx.fillStyle = css("--ink"); ctx.textAlign = "right";
      ctx.fillText(r.name.length > 18 && W < 600 ? r.name.slice(0, 15) + "…" : r.name, labelW - 8, y + cellH / 2);
      r.vals.forEach((v, j) => {
        ctx.fillStyle = v == null ? css("--grid") : rampColor(v / 100);
        ctx.beginPath();
        ctx.roundRect(labelW + j * cellW + gap / 2, y + gap / 2, cellW - gap, cellH - gap, 2);
        ctx.fill();
      });
      ctx.fillStyle = css("--ink-2"); ctx.textAlign = "left";
      ctx.fillText((r.change >= 0 ? "+" : "−") + Math.abs(r.change).toFixed(0) + " pts", W - rightW + 10, y + cellH / 2);
    });
  }

  canvas.addEventListener("mousemove", e => {
    if (!layout) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    const j = Math.floor((x - layout.labelW) / layout.cellW), i = Math.floor((y - layout.top) / layout.cellH);
    if (i < 0 || i >= rows.length || j < 0 || j >= years.length) { hideTip(); return; }
    const r = rows[i], v = r.vals[j];
    showTip(`<b>${r.name}, ${years[j]}</b><div class="row"><span>Renewable electricity</span><span>${fmt(v, 1)}%</span></div>
      <div class="row"><span>Change 2000–2024</span><span>${r.change >= 0 ? "+" : ""}${fmt(r.change, 1)} pts</span></div>`, e.pageX, e.pageY);
  });
  canvas.addEventListener("mouseleave", hideTip);
  sortSel.onchange = () => { sortRows(); render(); };

  sortRows(); drawRamp(); render();
  window.addEventListener("resize", render);
  redrawers.push(() => { drawRamp(); render(); });

  buildTable(document.getElementById("q2-table"), ["Country", ...years, "Change"],
    rowsAll.slice().sort((a, b) => a.name.localeCompare(b.name)).map(r => [r.name, ...r.vals.map(v => fmt(v, 1)), fmt(r.change, 1)]));
}
