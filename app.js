// Render dashboard. Semua angka berasal dari data.js (agregasi katalog USGS ComCat).

const fmtN = (v) => (v == null ? "-" : v.toLocaleString("id-ID"));

Chart.defaults.font.family = '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif';
Chart.defaults.font.size = 12;
Chart.defaults.color = "#8b95a7";
Chart.defaults.borderColor = "#232b3a";
Chart.defaults.plugins.legend.labels.usePointStyle = true;
Chart.defaults.plugins.legend.labels.boxWidth = 8;
Chart.defaults.plugins.tooltip.padding = 10;
Chart.defaults.plugins.tooltip.backgroundColor = "#0d1117";
Chart.defaults.plugins.tooltip.borderColor = "#232b3a";
Chart.defaults.plugins.tooltip.borderWidth = 1;

const gridY = { grid: { color: "#1c2331" } };

/* ---------- 1. Bar: wilayah paling sering gempa ---------- */
const wil = DATA.wilayah;
new Chart(document.getElementById("chartWilayah"), {
  type: "bar",
  data: {
    labels: wil.labels,
    datasets: [
      {
        label: "Jumlah gempa M \u2265 4,5",
        data: wil.values,
        backgroundColor: wil.labels.map((l, i) =>
          l === "Tobelo" ? "#f97316" : "rgba(249, 115, 22, 0.45)"
        ),
        borderColor: "#f97316",
        borderWidth: { top: 2, right: 0, bottom: 0, left: 0 },
        borderRadius: 6,
        barPercentage: 0.72,
        categoryPercentage: 0.8
      }
    ]
  },
  options: {
    indexAxis: "y",
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (c) => ` ${fmtN(c.parsed.x)} gempa` } }
    },
    scales: {
      x: { min: 0, ...gridY, title: { display: true, text: "Jumlah gempa 2020-2026" } },
      y: { grid: { display: false }, ticks: { color: "#cbd5e1", font: { weight: 600, size: 11 }, autoSkip: false } }
    }
  }
});

/* ---------- 2. Line: jumlah gempa per bulan ---------- */
const bul = DATA.bulanan;
new Chart(document.getElementById("chartBulanan"), {
  type: "line",
  data: {
    labels: bul.labels,
    datasets: [
      {
        label: "Gempa per bulan",
        data: bul.values,
        borderColor: "#f97316",
        backgroundColor: "rgba(249, 115, 22, 0.16)",
        pointBackgroundColor: "#f97316",
        pointRadius: 2,
        pointHoverRadius: 5,
        borderWidth: 2,
        tension: 0.3,
        fill: true
      }
    ]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (c) => ` ${fmtN(c.parsed.y)} gempa` } }
    },
    scales: {
      x: { grid: { display: false }, ticks: { maxRotation: 60, autoSkip: true, maxTicksLimit: 14 }, title: { display: true, text: "Bulan" } },
      y: { beginAtZero: true, ...gridY, title: { display: true, text: "Jumlah gempa" } }
    }
  }
});

/* ---------- 3. Pie: kategori kedalaman ---------- */
const ked = DATA.kedalaman;
const warnaKed = ["#ef4444", "#f59e0b", "#22d3ee"];
new Chart(document.getElementById("chartKedalaman"), {
  type: "doughnut",
  data: {
    labels: ked.labels,
    datasets: [{ data: ked.values, backgroundColor: warnaKed, borderColor: "#161b26", borderWidth: 3, hoverOffset: 8 }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "58%",
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (c) => {
            const tot = ked.values.reduce((a, b) => a + b, 0);
            const pct = ((c.parsed / tot) * 100).toFixed(1).replace(".", ",");
            return ` ${c.label}: ${fmtN(c.parsed)} gempa (${pct}%)`;
          }
        }
      }
    }
  }
});
document.getElementById("legendKedalaman").innerHTML = ked.labels
  .map(
    (l, i) =>
      `<li><span class="swatch" style="background:${warnaKed[i]}"></span>${l}<b>${fmtN(ked.values[i])}</b></li>`
  )
  .join("");

/* ---------- 4. Stacked bar: per tahun menurut kelas magnitudo ---------- */
const thn = DATA.tahunan;
new Chart(document.getElementById("chartTahunan"), {
  type: "bar",
  data: {
    labels: thn.labels,
    datasets: [
      { label: "M 4,5-4,9", data: thn.rendah, backgroundColor: "rgba(249, 115, 22, 0.35)", borderRadius: 4 },
      { label: "M 5,0-5,9", data: thn.sedang, backgroundColor: "#f97316", borderRadius: 4 },
      { label: "M 6,0+", data: thn.besar, backgroundColor: "#ef4444", borderRadius: 4 }
    ]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "top", align: "end" },
      tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${fmtN(c.parsed.y)} gempa` } }
    },
    scales: {
      x: { stacked: true, grid: { display: false }, title: { display: true, text: "Tahun" } },
      y: { stacked: true, beginAtZero: true, ...gridY, title: { display: true, text: "Jumlah gempa" } }
    }
  }
});
