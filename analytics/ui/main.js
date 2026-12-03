import "@tabler/core/dist/css/tabler.min.css";
import { Chart, Legend, LineController, LineElement, LinearScale, PointElement, Tooltip } from "chart.js";
import "./style.css";

Chart.register(Legend, LineController, LineElement, LinearScale, PointElement, Tooltip);
const byId = (id) => document.getElementById(id);
const metrics = { homepage: "Homepage hits", lastfm: "Last.fm redirects" };
const colors = { homepage: "#81a4ff", lastfm: "#fb9d70" };
const format = (value) => value == null ? "—" : Number(value).toLocaleString();
const timeFilter = byId("time-filter");
const requestFilter = byId("request-filter");
const detail = byId("request-detail");
let page = 1;
let trafficChart;
let requestSequence = 0;
let dashboardSequence = 0;

async function api(path, options) {
  const response = await fetch(path, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Dashboard request failed.");
  return result;
}

function showError(error) {
  byId("error").textContent = error?.message || "";
  byId("error").hidden = !error;
}

function dates() {
  const { range, start, end } = timeFilter.elements;
  if (range.value === "all") return {};
  if (range.value === "custom") {
    if (!start.value || !end.value) throw new Error("Choose both dates.");
    if (start.value >= end.value) throw new Error("Choose an end time after the start time.");
    return { start: new Date(start.value).toISOString(), end: new Date(end.value).toISOString() };
  }
  return { start: new Date(Date.now() - Number(range.value) * 86_400_000).toISOString() };
}

function renderChart(series, bucketHours) {
  const canvas = byId("traffic-chart");
  canvas.parentElement.hidden = !series.length;
  byId("chart-empty").hidden = !!series.length;
  trafficChart?.destroy();
  if (!series.length) return;
  const axisDate = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    ...(bucketHours === 1 ? { hour: "numeric", timeZoneName: "short" } : {}),
  });
  trafficChart = new Chart(canvas, {
    type: "line",
    data: {
      datasets: Object.entries(metrics).map(([metric, label]) => ({
        label,
        data: series.filter((point) => point.metric === metric)
          .map(({ time, hits }) => ({ x: Date.parse(time), y: hits })),
        borderColor: colors[metric],
        backgroundColor: colors[metric],
        borderWidth: 2,
        pointRadius: series.length <= 4 ? 4 : 0,
        pointHitRadius: 10,
        spanGaps: false,
        segment: {
          borderColor: ({ p0, p1 }) =>
            p1.parsed.x - p0.parsed.x > bucketHours * 3_600_000 ? "transparent" : colors[metric],
        },
      })),
    },
    options: {
      animation: false,
      color: "#bec6d3",
      maintainAspectRatio: false,
      interaction: { intersect: false, mode: "nearest" },
      plugins: {
        legend: { align: "end", labels: { usePointStyle: true, boxWidth: 8, padding: 18 } },
        tooltip: { callbacks: { title: ([point]) => axisDate.format(point.parsed.x) } },
      },
      scales: {
        x: { type: "linear", grid: { display: false }, ticks: { maxTicksLimit: 6, callback: (value) => axisDate.format(value) } },
        y: { beginAtZero: true, grid: { color: "#282e38" }, ticks: { precision: 0 } },
      },
    },
  });
}

function renderCoverage(coverage) {
  if (!coverage.length) {
    byId("coverage").textContent = "Waiting for the first Cloudflare sync.";
    return;
  }
  const latest = coverage.map(({ end }) => end).sort().at(-1);
  byId("coverage").textContent = `Archive updated through ${new Date(latest).toLocaleString()}`;
  const list = byId("coverage-intervals");
  list.replaceChildren(...coverage.map(({ stream, start, end }) => {
    const item = document.createElement("li");
    const label = stream.endsWith("Groups") ? "Counter totals" : "Sampled requests";
    item.textContent = `${label}: ${new Date(start).toLocaleString()} – ${new Date(end).toLocaleString()}`;
    return item;
  }));
  byId("coverage-details").hidden = false;
}

function counterPreview(form, value) {
  form.querySelector(".counter-preview").textContent =
    `Archived ${format(value.actual)} · Public ${value.enabled ? format(value.displayed) : "hidden"}`;
}

function renderCounters(counters) {
  const container = byId("counter-forms");
  for (const [metric, value] of Object.entries(counters)) {
    byId(`total-${metric}`).textContent = format(value.actual);
    const existing = container.querySelector(`[data-metric="${metric}"]`);
    if (existing) {
      counterPreview(existing, value);
      continue;
    }
    const fragment = byId("counter-template").content.cloneNode(true);
    const form = fragment.querySelector("form");
    form.dataset.metric = metric;
    form.querySelector("h3").textContent = metrics[metric];
    for (const field of ["minimum", "maximum", "offset"]) {
      form.elements[field].value = value[field] ?? "";
    }
    form.elements.enabled.checked = value.enabled;
    counterPreview(form, value);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const status = form.querySelector(".save-status");
      const { minimum, maximum, offset, enabled } = form.elements;
      const button = form.querySelector("button");
      button.disabled = true;
      status.textContent = "Saving…";
      try {
        const updated = await api("/api/display", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            metric,
            minimum: minimum.valueAsNumber,
            maximum: maximum.value ? maximum.valueAsNumber : null,
            offset: offset.valueAsNumber,
            enabled: enabled.checked,
          }),
        });
        counterPreview(form, updated);
        status.textContent = "Saved";
      } catch (error) {
        status.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    });
    container.append(fragment);
  }
}

function showDetails(row) {
  const list = byId("detail-fields");
  list.replaceChildren();
  for (const [key, value] of Object.entries(row)) {
    if (value === "" || value == null) continue;
    const name = document.createElement("dt");
    const contents = document.createElement("dd");
    name.textContent = key;
    contents.textContent = typeof value === "object" ? JSON.stringify(value) : value;
    list.append(name, contents);
  }
  detail.showModal();
}

function renderRows(rows) {
  const body = byId("request-rows");
  body.replaceChildren();
  if (!rows.length) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = 8;
    cell.className = "text-secondary text-center py-4";
    cell.textContent = "No archived requests match these filters.";
    return;
  }
  for (const row of rows) {
    const tr = body.insertRow();
    for (const [index, value] of [
      row.datetime?.replace("T", " ").replace(/Z$/, ""),
      row.clientRequestHTTPMethodName, row.clientRequestHTTPHost, row.clientRequestPath,
      row.edgeResponseStatus, row.clientIP, row.clientCountryName,
    ].entries()) {
      const cell = tr.insertCell();
      cell.textContent = value ?? "—";
      if (index === 3) {
        cell.className = "request-path";
        cell.title = value || "";
      }
    }
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-sm";
    button.textContent = "Details";
    button.addEventListener("click", () => showDetails(row));
    tr.insertCell().append(button);
  }
}

async function loadDashboard() {
  const sequence = ++dashboardSequence;
  const { counters, coverage, series, bucketHours } = await api(`/api/dashboard?${new URLSearchParams(dates())}`);
  if (sequence !== dashboardSequence) return;
  renderCoverage(coverage);
  renderCounters(counters);
  renderChart(series, bucketHours);
}

async function loadRequests() {
  const sequence = ++requestSequence;
  const params = new URLSearchParams({ ...dates(), page });
  for (const [field, value] of new FormData(requestFilter)) {
    if (value.trim()) params.set(field, field === "country" ? value.trim().toUpperCase() : value.trim());
  }
  const { rows, pageSize, total } = await api(`/api/requests?${params}`);
  if (sequence !== requestSequence) return;
  renderRows(rows);
  const first = (page - 1) * pageSize;
  byId("results").textContent = total
    ? `${format(first + 1)}–${format(first + rows.length)} of ${format(total)} sampled requests`
    : "0 sampled requests";
  byId("previous").disabled = page === 1;
  byId("next").disabled = first + rows.length >= total;
}

function refresh(...loaders) {
  showError();
  Promise.all(loaders.map((load) => load())).catch(showError);
}

timeFilter.elements.range.addEventListener("change", (event) => {
  for (const field of document.querySelectorAll(".custom-date")) {
    field.hidden = event.target.value !== "custom";
  }
  if (event.target.value !== "custom") {
    page = 1;
    refresh(loadDashboard, loadRequests);
  }
});
timeFilter.addEventListener("submit", (event) => {
  event.preventDefault();
  page = 1;
  refresh(loadDashboard, loadRequests);
});
requestFilter.addEventListener("submit", (event) => {
  event.preventDefault();
  page = 1;
  refresh(loadRequests);
});
requestFilter.addEventListener("reset", () => setTimeout(() => {
  page = 1;
  refresh(loadRequests);
}));
byId("previous").addEventListener("click", () => { page -= 1; refresh(loadRequests); });
byId("next").addEventListener("click", () => { page += 1; refresh(loadRequests); });
refresh(loadDashboard, loadRequests);
