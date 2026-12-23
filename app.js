(() => {
  const fmtN = (v) => (v == null ? "-" : v.toLocaleString("id-ID"));
  const fmtMag = (v) => (v == null ? "-" : v.toFixed(1).replace(".", ","));
  const fmtPct = (v, tot) =>
    tot ? ((v / tot) * 100).toFixed(1).replace(".", ",") + "%" : "0,0%";
  const shortMonth = (s) =>
    s
      .replace("Januari", "Jan")
      .replace("Februari", "Feb")
      .replace("Maret", "Mar")
      .replace("April", "Apr")
      .replace("Agustus", "Agu")
      .replace("September", "Sep")
      .replace("Oktober", "Okt")
      .replace("November", "Nov")
      .replace("Desember", "Des");

  const css = getComputedStyle(document.documentElement);
  const tok = (name) => css.getPropertyValue(name).trim();

  const colors = {
    ink: tok("--ink") || "#111827",
    inkSecondary: tok("--ink-secondary") || "#475467",
    inkMuted: tok("--ink-muted") || "#5b6779",
    surface: tok("--surface") || "#ffffff",
    border: tok("--border") || "#d8e0ea",
    gridLine: tok("--grid-line") || "#e7ecf2",
    accent: tok("--accent") || "#0f4c81",
    accentSoft: tok("--accent-soft") || "rgba(15, 76, 129, 0.1)",
    accentMuted: tok("--accent-muted") || "#8aa5c0",
    bandLow: tok("--band-low") || "#94adc7",
    bandMid: tok("--band-mid") || "#c26d0a",
    bandHigh: tok("--band-high") || "#b91c1c",
    depthShallow: tok("--depth-shallow") || "#b91c1c",
    depthMid: tok("--depth-mid") || "#c26d0a",
    depthDeep: tok("--depth-deep") || "#0e7490",
  };

  if (typeof Chart === "undefined" || typeof DATA === "undefined") {
    document.querySelectorAll(".chart-frame").forEach((el) => {
      el.innerHTML =
        '<div class="chart-error">Grafik tidak dapat dimuat. Pastikan koneksi ke Chart.js CDN dan file <code>data.js</code> tersedia, lalu muat ulang halaman.</div>';
    });
    return;
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  Chart.defaults.font.family = '"Public Sans", system-ui, -apple-system, "Segoe UI", sans-serif';
  Chart.defaults.font.size = 12;
  Chart.defaults.color = colors.inkMuted;
  Chart.defaults.borderColor = colors.gridLine;
  if (reducedMotion) {
    Chart.defaults.animation = false;
  } else if (Chart.defaults.animation && typeof Chart.defaults.animation === "object") {
    Chart.defaults.animation.duration = 220;
  }
  Object.assign(Chart.defaults.plugins.tooltip, {
    enabled: true,
    backgroundColor: "#111827",
    borderColor: "#334155",
    borderWidth: 1,
    titleColor: "#ffffff",
    titleFont: { size: 12, weight: "bold" },
    titleMarginBottom: 6,
    bodyColor: "#e5e7eb",
    bodyFont: { size: 12, weight: "normal" },
    bodySpacing: 4,
    footerColor: "#cbd5e1",
    footerFont: { size: 11.5, weight: "500" },
    footerMarginTop: 8,
    footerSpacing: 3,
    padding: 12,
    cornerRadius: 6,
    displayColors: true,
    boxPadding: 5,
  });

  const gridStyle = { grid: { color: colors.gridLine }, border: { color: colors.border } };

  const hoverGuidePlugin = {
    id: "hoverGuide",
    afterDatasetsDraw(chart) {
      const active = chart.tooltip?.getActiveElements();
      if (!active || !active.length) return;
      const x = active[0].element.x;
      const { top, bottom } = chart.chartArea;
      const { ctx } = chart;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([3, 3]);
      ctx.moveTo(x, top);
      ctx.lineTo(x, bottom);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(15, 76, 129, 0.35)";
      ctx.stroke();
      ctx.restore();
    },
  };

  const els = {
    kpiTotal: document.getElementById("kpiTotal"),
    kpiTotalNote: document.getElementById("kpiTotalNote"),
    kpiTerkuat: document.getElementById("kpiTerkuat"),
    kpiTerkuatNote: document.getElementById("kpiTerkuatNote"),
    kpiTsunami: document.getElementById("kpiTsunami"),
    kpiDirasakan: document.getElementById("kpiDirasakan"),
    kpiDirasakanNote: document.getElementById("kpiDirasakanNote"),
    statPuncak: document.getElementById("statPuncak"),
    legendKedalaman: document.getElementById("legendKedalaman"),
    legendTahunan: document.getElementById("legendTahunan"),
    majorStrip: document.getElementById("majorStrip"),
    liveStatus: document.getElementById("live-status"),
  };

  const depthColors = [colors.depthShallow, colors.depthMid, colors.depthDeep];
  let currentKey = "all";
  let currentView = DATA.views.all;

  const chartBulanan = new Chart(document.getElementById("chartBulanan"), {
    type: "line",
    plugins: [hoverGuidePlugin],
    data: {
      labels: currentView.bulanan.labels,
      datasets: [
        {
          label: "Jumlah gempa",
          data: currentView.bulanan.values,
          borderColor: colors.accent,
          backgroundColor: colors.accentSoft,
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 5,
          pointHoverBackgroundColor: colors.accent,
          pointHoverBorderColor: colors.surface,
          pointHoverBorderWidth: 2,
          tension: 0.22,
          fill: true,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          displayColors: false,
          callbacks: {
            title: (items) => {
              const idx = items[0]?.dataIndex ?? 0;
              return currentView.bulanan.fullLabels[idx] || items[0]?.label || "";
            },
            label: (ctx) => `Jumlah: ${fmtN(ctx.parsed.y)} gempa`,
            afterBody: (items) => {
              const idx = items[0]?.dataIndex;
              const d = currentView.bulanan.details[idx];
              if (!d) return [];
              const lines = [
                `Terkuat: M ${fmtMag(d.maxMag)} di ${d.maxLoc} (${d.maxDate})`,
                `Wilayah terbanyak: ${d.topLoc} (${fmtN(d.topLocCount)})`,
                `Rata-rata: M ${fmtMag(d.avgMag)}, kedalaman ${fmtN(d.avgDepth)} km`,
              ];
              if (currentKey === "all") {
                lines.push(`M ≥ 5,0: ${fmtN(d.m5)}, M ≥ 6,0: ${fmtN(d.m6)}, terasa: ${fmtN(d.felt)}`);
              } else {
                lines.push(`Terasa: ${fmtN(d.felt)}, potensi tsunami: ${fmtN(d.tsunami)}`);
              }
              return lines;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { color: colors.border },
          ticks: { maxRotation: 45, autoSkip: true, maxTicksLimit: 14, color: colors.inkMuted },
          title: { display: true, text: "Bulan", color: colors.inkSecondary, font: { weight: 600 } },
        },
        y: {
          beginAtZero: true,
          ...gridStyle,
          ticks: { color: colors.inkMuted },
          title: { display: true, text: "Jumlah gempa", color: colors.inkSecondary, font: { weight: 600 } },
        },
      },
    },
  });

  const chartWilayah = new Chart(document.getElementById("chartWilayah"), {
    type: "bar",
    data: {
      labels: currentView.wilayah.labels,
      datasets: [
        {
          label: "Jumlah gempa",
          data: currentView.wilayah.values,
          backgroundColor: currentView.wilayah.labels.map((_, i) =>
            i === 0 ? colors.accent : colors.accentMuted
          ),
          hoverBackgroundColor: colors.accent,
          borderWidth: 0,
          borderRadius: { topRight: 3, bottomRight: 3 },
          barPercentage: 0.72,
          categoryPercentage: 0.84,
        },
      ],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "y", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          displayColors: false,
          callbacks: {
            label: (ctx) => {
              const count = ctx.parsed.x;
              const pct = fmtPct(count, currentView.kpi.total);
              return `Jumlah: ${fmtN(count)} gempa (${pct} dari total)`;
            },
            afterBody: (items) => {
              const idx = items[0]?.dataIndex;
              const d = currentView.wilayah.details[idx];
              if (!d) return [];
              const lines = [
                `Terkuat: M ${fmtMag(d.maxMag)} (${d.maxDate}, ${fmtN(d.maxDepth)} km)`,
                `Rata-rata: M ${fmtMag(d.avgMag)}, kedalaman ${fmtN(d.avgDepth)} km`,
                `M ≥ 6,0: ${fmtN(d.m6)}, terasa: ${fmtN(d.felt)}`,
              ];
              if (d.tsunami > 0) {
                lines.push(`Potensi tsunami: ${fmtN(d.tsunami)} kejadian`);
              }
              return lines;
            },
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          ...gridStyle,
          ticks: { color: colors.inkMuted },
          title: { display: true, text: "Jumlah gempa", color: colors.inkSecondary, font: { weight: 600 } },
        },
        y: {
          grid: { display: false },
          border: { color: colors.border },
          ticks: { color: colors.ink, font: { weight: 500, size: 12 }, autoSkip: false },
        },
      },
    },
  });

  const chartKedalaman = new Chart(document.getElementById("chartKedalaman"), {
    type: "pie",
    data: {
      labels: currentView.kedalaman.labels,
      datasets: [
        {
          data: currentView.kedalaman.values,
          backgroundColor: depthColors,
          borderColor: colors.surface,
          borderWidth: 2,
          hoverOffset: 7,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => items[0]?.label || "",
            label: (ctx) => {
              const vals = ctx.dataset.data;
              const tot = vals.reduce((a, b) => a + b, 0);
              return ` Jumlah: ${fmtN(ctx.parsed)} gempa (${fmtPct(ctx.parsed, tot)})`;
            },
            afterBody: (items) => {
              const idx = items[0]?.dataIndex;
              const d = currentView.kedalaman.details[idx];
              if (!d) return [];
              return [
                `Terkuat: M ${fmtMag(d.maxMag)} di ${d.maxLoc} (${d.maxDate})`,
                `Rata-rata: M ${fmtMag(d.avgMag)}, kedalaman ${fmtN(d.avgDepth)} km`,
                `M ≥ 6,0: ${fmtN(d.m6)}, potensi tsunami: ${fmtN(d.tsunami)}`,
                `Terasa warga: ${fmtN(d.felt)} kejadian`,
              ];
            },
          },
        },
      },
    },
  });

  const chartTahunan = new Chart(document.getElementById("chartTahunan"), {
    type: "bar",
    data: {
      labels: currentView.tahunan.labels,
      datasets: [
        {
          label: "M 4,5–4,9",
          data: currentView.tahunan.rendah,
          backgroundColor: colors.bandLow,
          borderWidth: 0,
          barPercentage: 0.62,
        },
        {
          label: "M 5,0–5,9",
          data: currentView.tahunan.sedang,
          backgroundColor: colors.bandMid,
          borderWidth: 0,
          barPercentage: 0.62,
        },
        {
          label: "M 6,0+",
          data: currentView.tahunan.besar,
          backgroundColor: colors.bandHigh,
          borderWidth: 0,
          barPercentage: 0.62,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => `Tahun ${items[0]?.label || ""}`,
            label: (ctx) => {
              const idx = ctx.dataIndex;
              const totalYear = ctx.chart.data.datasets.reduce((sum, ds, di) => {
                if (ctx.chart.isDatasetVisible(di)) {
                  return sum + (ds.data[idx] || 0);
                }
                return sum;
              }, 0);
              return ` ${ctx.dataset.label}: ${fmtN(ctx.parsed.y)} (${fmtPct(ctx.parsed.y, totalYear)})`;
            },
            footer: (items) => {
              const idx = items[0]?.dataIndex;
              const sum = items.reduce((acc, it) => acc + it.parsed.y, 0);
              const d = currentView.tahunan.details[idx];
              const lines = [`Total: ${fmtN(sum)} gempa`];
              if (d) {
                lines.push(`Terkuat: M ${fmtMag(d.maxMag)} di ${d.maxLoc} (${d.maxDate})`);
                lines.push(`Rata-rata kedalaman: ${fmtN(d.avgDepth)} km, terasa: ${fmtN(d.felt)}`);
              }
              return lines;
            },
          },
        },
      },
      scales: {
        x: {
          stacked: true,
          grid: { display: false },
          border: { color: colors.border },
          ticks: { color: colors.ink, font: { weight: 600 } },
          title: { display: true, text: "Tahun", color: colors.inkSecondary, font: { weight: 600 } },
        },
        y: {
          stacked: true,
          beginAtZero: true,
          ...gridStyle,
          ticks: { color: colors.inkMuted },
          title: { display: true, text: "Jumlah gempa", color: colors.inkSecondary, font: { weight: 600 } },
        },
      },
    },
  });

  function setChartHighlight(chart, elements) {
    chart.setActiveElements(elements);
    if (elements.length > 0) {
      const first = elements[0];
      const meta = chart.getDatasetMeta(first.datasetIndex);
      const pt = meta?.data?.[first.index];
      const pos = pt ? { x: pt.x, y: pt.y } : { x: 0, y: 0 };
      chart.tooltip.setActiveElements(elements, pos);
    } else {
      chart.tooltip.setActiveElements([], { x: 0, y: 0 });
    }
    chart.update();
  }

  function renderDepthLegend(ked) {
    const tot = ked.values.reduce((a, b) => a + b, 0);
    els.legendKedalaman.innerHTML = ked.labels
      .map(
        (label, i) =>
          `<li data-index="${i}" tabindex="0">
            <span class="swatch" style="background:${depthColors[i]}"></span>
            <span>${label}</span>
            <span class="legend-count">${fmtN(ked.values[i])}</span>
            <span class="legend-pct">${fmtPct(ked.values[i], tot)}</span>
          </li>`
      )
      .join("");

    els.legendKedalaman.querySelectorAll("li").forEach((li) => {
      const idx = Number(li.dataset.index);
      const show = () => setChartHighlight(chartKedalaman, [{ datasetIndex: 0, index: idx }]);
      const clear = () => setChartHighlight(chartKedalaman, []);
      li.addEventListener("mouseenter", show);
      li.addEventListener("focus", show);
      li.addEventListener("mouseleave", clear);
      li.addEventListener("blur", clear);
    });
  }

  function renderAnnualLegends(thn, viewKey) {
    const sum = (arr) => arr.reduce((a, b) => a + b, 0);
    const series = [
      { key: "rendah", label: "M 4,5–4,9", color: colors.bandLow, total: sum(thn.rendah), show: viewKey === "all" },
      { key: "sedang", label: "M 5,0–5,9", color: colors.bandMid, total: sum(thn.sedang), show: viewKey !== "m6" },
      { key: "besar", label: "M 6,0+", color: colors.bandHigh, total: sum(thn.besar), show: true },
    ];

    els.legendTahunan.innerHTML = series
      .filter((s) => s.show)
      .map(
        (s) =>
          `<li><span class="swatch" style="background:${s.color}"></span>${s.label} <b>${fmtN(s.total)}</b></li>`
      )
      .join("");

    const majorItems = thn.labels
      .map((yr, i) => `<span class="major-item" data-index="${i}" tabindex="0">${yr}:<b>${fmtN(thn.besar[i])}</b></span>`)
      .join("");
    els.majorStrip.innerHTML =
      `<span class="major-strip-title"><span class="swatch" style="background:${colors.bandHigh}"></span>M ≥ 6,0 per tahun</span>` +
      `<div class="major-strip-items">${majorItems}</div>`;

    els.majorStrip.querySelectorAll(".major-item").forEach((el) => {
      const idx = Number(el.dataset.index);
      const show = () => {
        const visibleEls = chartTahunan.data.datasets
          .map((_, di) => (chartTahunan.isDatasetVisible(di) ? { datasetIndex: di, index: idx } : null))
          .filter(Boolean);
        setChartHighlight(chartTahunan, visibleEls);
      };
      const clear = () => setChartHighlight(chartTahunan, []);
      el.addEventListener("mouseenter", show);
      el.addEventListener("focus", show);
      el.addEventListener("mouseleave", clear);
      el.addEventListener("blur", clear);
    });
  }

  function applyView(viewKey, announce) {
    currentKey = viewKey;
    currentView = DATA.views[viewKey] || DATA.views.all;
    const { kpi, bulanan, wilayah, kedalaman, tahunan } = currentView;

    els.kpiTotal.textContent = fmtN(kpi.total);
    els.kpiTotalNote.textContent = `${currentView.label} (2020–2026)`;
    els.kpiTerkuat.textContent = `M ${fmtMag(kpi.terkuatMag)}`;
    els.kpiTerkuatNote.textContent = `${kpi.terkuatTempat}, ${shortMonth(kpi.terkuatTanggal)} (${fmtN(kpi.terkuatKedalaman)} km)`;
    els.kpiTsunami.textContent = fmtN(kpi.tsunami);
    els.kpiDirasakan.textContent = fmtN(kpi.dirasakan);
    els.kpiDirasakanNote.textContent = `Rata-rata kedalaman ${fmtN(kpi.rataKedalaman)} km`;
    els.statPuncak.textContent = `${shortMonth(bulanan.puncakBulan)} (${fmtN(bulanan.puncakJumlah)} gempa)`;

    chartBulanan.data.labels = bulanan.labels;
    chartBulanan.data.datasets[0].data = bulanan.values;
    chartBulanan.update();

    chartWilayah.data.labels = wilayah.labels;
    chartWilayah.data.datasets[0].data = wilayah.values;
    chartWilayah.data.datasets[0].backgroundColor = wilayah.labels.map((_, i) =>
      i === 0 ? colors.accent : colors.accentMuted
    );
    chartWilayah.update();

    chartKedalaman.data.labels = kedalaman.labels;
    chartKedalaman.data.datasets[0].data = kedalaman.values;
    chartKedalaman.update();
    renderDepthLegend(kedalaman);

    chartTahunan.data.labels = tahunan.labels;
    chartTahunan.data.datasets[0].data = tahunan.rendah;
    chartTahunan.data.datasets[0].hidden = viewKey !== "all";
    chartTahunan.data.datasets[1].data = tahunan.sedang;
    chartTahunan.data.datasets[1].hidden = viewKey === "m6";
    chartTahunan.data.datasets[2].data = tahunan.besar;
    chartTahunan.update();
    renderAnnualLegends(tahunan, viewKey);

    if (announce && els.liveStatus) {
      els.liveStatus.textContent = `Filter diubah ke ${currentView.label}: menampilkan ${fmtN(kpi.total)} kejadian gempa.`;
    }
  }

  const buttons = document.querySelectorAll(".seg-btn[data-view]");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.view;
      buttons.forEach((b) => {
        const active = b.dataset.view === target;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      applyView(target, true);
    });
  });

  applyView("all", false);
})();
