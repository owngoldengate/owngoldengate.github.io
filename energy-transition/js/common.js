// Shared helpers: read theme colors, format numbers, position the tooltip, build table views.
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const fmt = (v, d = 0) => v == null ? "–" : v.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
const compact = v => v >= 1000 ? (v / 1000).toLocaleString("en-US", { maximumFractionDigits: 0 }) + "K" : String(Math.round(v));

const tip = document.getElementById("tip");
function showTip(html, pageX, pageY) {
  tip.innerHTML = html;
  tip.classList.add("on");
  const w = tip.offsetWidth, h = tip.offsetHeight;
  let x = pageX + 16, y = pageY - h / 2;
  if (x + w > window.scrollX + document.documentElement.clientWidth - 8) x = pageX - w - 16;
  y = Math.max(window.scrollY + 8, y);
  tip.style.left = x + "px";
  tip.style.top = y + "px";
}
function hideTip() { tip.classList.remove("on"); }
tip.style.position = "absolute";

function buildTable(el, headers, rows) {
  el.innerHTML = "<table><thead><tr>" + headers.map(h => `<th>${h}</th>`).join("") + "</tr></thead><tbody>" +
    rows.map(r => "<tr>" + r.map(c => `<td>${c}</td>`).join("") + "</tr>").join("") + "</tbody></table>";
}

// Redraw charts when the OS theme flips, so canvas/SVG pick up the new token values.
const redrawers = [];
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => redrawers.forEach(f => f()));
