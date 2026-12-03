// Q3: animated bubble scatter built with D3.js v7.
function drawQ3(data) {
  const box = d3.select("#q3-chart");
  const slider = document.getElementById("q3-year"), yearOut = document.getElementById("q3-year-out");
  const playBtn = document.getElementById("q3-play"), focusSel = document.getElementById("q3-focus");
  const countries = Object.keys(data.scatter).sort();
  const LABELED_WIDE = ["China", "United States", "India", "Germany", "Norway", "Brazil", "Saudi Arabia", "Iceland", "United Kingdom"];
  const LABELED_NARROW = ["China", "United States", "India", "Norway", "Brazil"];
  let LABELED = LABELED_WIDE;
  let year = 2024, focus = "", timer = null;

  focusSel.add(new Option("Major economies", ""));
  countries.forEach(c => focusSel.add(new Option(c, c)));

  const byYear = y => countries.map(c => {
    const r = data.scatter[c].find(d => d[0] === y);
    return r && { c, ren: r[1], pc: r[2], gen: r[3] };
  }).filter(Boolean);

  const allPc = Object.values(data.scatter).flat().map(d => d[2]);
  const maxGen = d3.max(Object.values(data.scatter).flat(), d => d[3]);

  function render() {
    box.selectAll("*").remove();
    const W = box.node().clientWidth || 900, H = Math.max(340, Math.min(500, W * 0.55));
    LABELED = W < 600 ? LABELED_NARROW : LABELED_WIDE;
    const m = { t: 16, r: 24, b: 44, l: 64 };
    const x = d3.scaleLinear().domain([-3, 103]).range([m.l, W - m.r]);
    const y = d3.scaleLog().domain([Math.max(20, d3.min(allPc)), d3.max(allPc) * 1.1]).range([H - m.b, m.t]).nice();
    const r = d3.scaleSqrt().domain([0, maxGen]).range([2.5, W < 600 ? 26 : 40]);

    const svg = box.append("svg").attr("viewBox", `0 0 ${W} ${H}`).attr("role", "img")
      .attr("aria-label", "Bubble chart of renewable share of electricity versus electricity use per person");

    svg.append("g").attr("transform", `translate(0,${H - m.b})`)
      .call(d3.axisBottom(x).tickValues([0, 20, 40, 60, 80, 100]).tickFormat(d => d + "%").tickSize(-(H - m.t - m.b)))
      .call(g => g.selectAll(".tick line").attr("stroke", css("--grid")))
      .call(g => g.select(".domain").attr("stroke", css("--axis")));
    svg.append("g").attr("transform", `translate(${m.l},0)`)
      .call(d3.axisLeft(y).tickValues(y.ticks().filter(v => Math.log10(v) % 1 === 0)).tickFormat(d3.format("~s")).tickSize(-(W - m.l - m.r)))
      .call(g => g.selectAll(".tick line").attr("stroke", css("--grid")))
      .call(g => g.select(".domain").remove());
    svg.selectAll(".tick text").attr("fill", css("--ink-2")).attr("font-size", 12);
    svg.append("text").attr("x", (m.l + W - m.r) / 2).attr("y", H - 8).attr("text-anchor", "middle")
      .attr("fill", css("--ink-2")).attr("font-size", 12).text("Renewable share of electricity →");
    svg.append("text").attr("transform", `translate(14 ${(m.t + H - m.b) / 2}) rotate(-90)`).attr("text-anchor", "middle")
      .attr("fill", css("--ink-2")).attr("font-size", 12).text("Electricity per person (kWh, log scale) →");
    const bigYear = svg.append("text").attr("x", W - m.r - 8).attr("y", H - m.b - 12).attr("text-anchor", "end")
      .attr("fill", css("--grid")).attr("font-size", W < 600 ? 40 : 64).attr("font-weight", 700);

    const dotsG = svg.append("g"), labelsG = svg.append("g");
    const isHi = c => focus ? c === focus : LABELED.includes(c);

    function update(animate) {
      const pts = byYear(year).sort((a, b) => b.gen - a.gen); // big bubbles behind small ones
      bigYear.text(year);
      const t = svg.transition().duration(animate ? 450 : 0).ease(d3.easeCubicOut);

      dotsG.selectAll("circle").data(pts, d => d.c).join(
        enter => enter.append("circle").attr("cx", d => x(d.ren)).attr("cy", d => y(d.pc)).attr("r", 0),
        upd => upd, exit => exit.transition(t).attr("r", 0).remove())
        .attr("stroke", css("--surface")).attr("stroke-width", 2)
        .attr("fill", d => isHi(d.c) ? css("--highlight") : css("--c1"))
        .attr("fill-opacity", d => isHi(d.c) ? 0.9 : 0.35)
        .on("mousemove", (e, d) => showTip(`<b>${d.c}, ${year}</b>
          <div class="row"><span>Renewable electricity</span><span>${fmt(d.ren, 1)}%</span></div>
          <div class="row"><span>Per person</span><span>${fmt(d.pc)} kWh</span></div>
          <div class="row"><span>Generation</span><span>${fmt(d.gen)} TWh</span></div>`, e.pageX, e.pageY))
        .on("mouseleave", hideTip)
        .transition(t).attr("cx", d => x(d.ren)).attr("cy", d => y(d.pc)).attr("r", d => r(d.gen));
      dotsG.selectAll("circle").filter(d => isHi(d.c)).raise();

      labelsG.selectAll("text").data(pts.filter(d => isHi(d.c)), d => d.c).join("text")
        .attr("fill", css("--ink")).attr("font-size", 12).attr("font-weight", 600)
        .attr("paint-order", "stroke").attr("stroke", css("--surface")).attr("stroke-width", 3)
        .attr("text-anchor", d => x(d.ren) > W - 120 ? "end" : "start")
        .text(d => d.c)
        .transition(t)
        .attr("x", d => x(d.ren) + (x(d.ren) > W - 120 ? -1 : 1) * (r(d.gen) + 4))
        .attr("y", d => y(d.pc) + 4);
    }
    render.update = update;
    update(false);
  }

  function setYear(v, animate = true) {
    year = +v; slider.value = year; yearOut.textContent = year;
    render.update(animate);
    buildQ3Table();
  }
  function buildQ3Table() {
    buildTable(document.getElementById("q3-table"), ["Country", "Renewable electricity (%)", "kWh per person", "Generation (TWh)"],
      byYear(year).sort((a, b) => b.gen - a.gen).map(d => [d.c, fmt(d.ren, 1), fmt(d.pc), fmt(d.gen, 1)]));
  }

  slider.oninput = () => setYear(slider.value);
  focusSel.onchange = () => { focus = focusSel.value; render.update(false); };
  playBtn.onclick = () => {
    if (timer) { clearInterval(timer); timer = null; playBtn.textContent = "▶ Play"; return; }
    if (year >= 2024) setYear(2000, false);
    playBtn.textContent = "❚❚ Pause";
    timer = setInterval(() => {
      if (year >= 2024) { clearInterval(timer); timer = null; playBtn.textContent = "▶ Play"; return; }
      setYear(year + 1);
    }, 600);
  };

  render(); buildQ3Table();
  window.addEventListener("resize", () => { render(); });
  redrawers.push(render);
}
