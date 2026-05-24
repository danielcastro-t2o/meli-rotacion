const DATA_KEY = "meli-rh-manual-dashboard-v3";
const SETTINGS_KEY = "meli-rh-summary-settings";
const TEXT_KEY = "meli-rh-dashboard-texts-v1";
const yellow = "#ffe600";
const gray = "#bdbdbd";
const darkGray = "#4a4a4a";
const lightGray = "#eeeeee";
const donutPalette = [yellow, gray, darkGray, lightGray, "#a0a0a0", "#6a6a6a", "#c4c4c4", "#3a3a3a"];
const iconOptions = [
  "groups", "person_add", "logout", "playlist_remove", "sync_problem", "event_busy", "schedule",
  "dashboard", "monitoring", "donut_large", "supervisor_account", "warehouse", "dark_mode", "speed",
  "timeline", "flag", "summarize", "warning", "siren", "person_off", "timer", "bolt", "title",
  "diversity_3", "analytics", "query_stats", "trending_up", "calendar_month", "badge", "work",
  "fact_check", "database", "edit_note", "add_chart", "priority_high", "crisis_alert"
];

let dashboardData = loadDashboardData();
let textOverrides = loadTextOverrides();
let settings = loadSettings();
let charts = {};
let activeModuleKey = "kpis";

const moduleConfigs = [
  {
    key: "texts",
    title: "Textos y títulos",
    icon: "title",
    hint: "Edita los textos visibles sin tocar la vista exportable.",
    type: "texts",
    fields: [
      { key: "eyebrow", label: "Eyebrow", type: "text", placeholder: "People Logistics | Summary Dashboard" },
      { key: "mainTitle", label: "Título principal", type: "text", placeholder: "Operación RH Logística" },
      { key: "trendTitle", label: "Comportamiento", type: "text", placeholder: "Comportamiento operativo" },
      { key: "rotationTitle", label: "Rotación", type: "text", placeholder: "Rotación" },
      { key: "demographicsTitle", label: "Demográficos", type: "text", placeholder: "Demográficos" },
      { key: "absenceTitle", label: "Ausentismo", type: "text", placeholder: "Ausentismo" },
      { key: "tenureTitle", label: "Permanencia", type: "text", placeholder: "Permanencia" },
      { key: "motivesTitle", label: "Motivos", type: "text", placeholder: "Motivos de baja" },
      { key: "summaryTitle", label: "Resumen", type: "text", placeholder: "Resumen ejecutivo" }
    ]
  },
  {
    key: "kpis",
    title: "KPIs superiores",
    icon: "dashboard",
    hint: "Edita número, etiqueta, nota e icono de cada tarjeta.",
    fields: [
      { key: "icon", label: "Icono", type: "icon", placeholder: "groups" },
      { key: "value", label: "Número", type: "text", placeholder: "12" },
      { key: "label", label: "Etiqueta", type: "text", placeholder: "HC actual" },
      { key: "note", label: "Insight", type: "text", placeholder: "En control" }
    ]
  },
  {
    key: "trend",
    title: "Comportamiento operativo",
    icon: "monitoring",
    hint: "Cada registro crea un punto de la línea.",
    fields: [
      { key: "label", label: "Semana / fecha", type: "text", placeholder: "S21" },
      { key: "ingresos", label: "Ingresos", type: "number", placeholder: "3" },
      { key: "bajas", label: "Bajas", type: "number", placeholder: "1" },
      { key: "purgas", label: "Purgas", type: "number", placeholder: "0" }
    ]
  },
  simpleModule("rotationArea", "Rotación por área", "donut_large", "Área", "Bajas"),
  simpleModule("rotationLeader", "Rotación por Team Leader", "supervisor_account", "Team Leader", "Bajas"),
  simpleModule("rotationShift", "Rotación por turno", "schedule", "Turno", "Bajas"),
  {
    key: "demographics",
    title: "Demográficos",
    icon: "diversity_3",
    hint: "El grupo define en qué dona aparece: Sexo, Edad o Ubicación.",
    fields: [
      { key: "group", label: "Grupo", type: "select", options: ["Sexo", "Edad", "Ubicación"] },
      { key: "label", label: "Etiqueta", type: "text", placeholder: "Femenino" },
      { key: "value", label: "Personas", type: "number", placeholder: "6" }
    ]
  },
  simpleModule("absenceCards", "Semáforos de ausentismo", "warning", "Riesgo", "Personas"),
  simpleModule("absenceArea", "Ausentismo por área", "warehouse", "Área", "Faltas"),
  simpleModule("absenceShift", "Ausentismo por horario", "dark_mode", "Horario", "Faltas"),
  {
    key: "tenure",
    title: "Permanencia ejecutiva",
    icon: "speed",
    hint: "Controla manualmente los indicadores principales del bloque.",
    type: "object",
    fields: [
      { key: "criticalRange", label: "Rango crítico", type: "text", placeholder: "0-7d" },
      { key: "criticalCount", label: "Bajas/purgas", type: "number", placeholder: "3" },
      { key: "earlyPct", label: "% salida temprana", type: "number", placeholder: "71" },
      { key: "avgExitTenure", label: "Promedio baja", type: "text", placeholder: "11d" }
    ]
  },
  {
    key: "waves",
    title: "Fechas de ingreso vs olas de bajas",
    icon: "timeline",
    hint: "Captura la fecha de contratación, ingresos y bajas de esa ola.",
    fields: [
      { key: "date", label: "Fecha ingreso", type: "date" },
      { key: "hires", label: "Ingresos", type: "number", placeholder: "130" },
      { key: "exits", label: "Bajas", type: "number", placeholder: "2" }
    ]
  },
  simpleModule("motives", "Motivos de baja", "flag", "Motivo", "Bajas"),
  {
    key: "summary",
    title: "Resumen ejecutivo",
    icon: "summarize",
    hint: "Edita cada tarjeta amarilla del resumen final.",
    fields: [
      { key: "icon", label: "Icono", type: "icon", placeholder: "warning" },
      { key: "label", label: "Título", type: "text", placeholder: "Área crítica" },
      { key: "value", label: "Dato", type: "text", placeholder: "Outbound" },
      { key: "note", label: "Nota", type: "text", placeholder: "5 bajas" }
    ]
  }
];

Chart.defaults.font.family = "Inter, sans-serif";
Chart.defaults.color = darkGray;
Chart.defaults.plugins.legend.labels.boxWidth = 10;
Chart.defaults.plugins.legend.labels.usePointStyle = true;
Chart.defaults.responsive = true;
Chart.defaults.maintainAspectRatio = false;
Chart.defaults.animation = false;
Chart.defaults.animations = false;
Chart.defaults.transitions.active.animation.duration = 0;

document.addEventListener("DOMContentLoaded", () => {
  wireActions();
  initEditableText();
  renderHeaderDate();
  render();
});

function simpleModule(key, title, icon, labelName, valueName) {
  return {
    key,
    title,
    icon,
    hint: "Agrega, edita o elimina renglones manualmente.",
    fields: [
      { key: "label", label: labelName, type: "text", placeholder: labelName },
      { key: "value", label: valueName, type: "number", placeholder: "0" }
    ]
  };
}

function demoDashboardData() {
  return {
    kpis: [
      { id: uid("kpi"), icon: "groups", value: "5", label: "HC actual", note: "5 activos en filtro" },
      { id: uid("kpi"), icon: "person_add", value: "12", label: "Total ingresos", note: "Base capturada" },
      { id: uid("kpi"), icon: "logout", value: "5", label: "Total bajas", note: "42% rotación" },
      { id: uid("kpi"), icon: "playlist_remove", value: "2", label: "Total purgas", note: "Control operativo" },
      { id: uid("kpi"), icon: "sync_problem", value: "42%", label: "% rotación", note: "Sobre umbral" },
      { id: uid("kpi"), icon: "event_busy", value: "43%", label: "% ausentismo", note: "26 faltas acumuladas" },
      { id: uid("kpi"), icon: "schedule", value: "19d", label: "Permanencia prom.", note: "Abandono prom. 11 días" }
    ],
    trend: [
      { id: uid("trend"), label: "S18", ingresos: 3, bajas: 2, purgas: 0 },
      { id: uid("trend"), label: "S19", ingresos: 3, bajas: 1, purgas: 1 },
      { id: uid("trend"), label: "S20", ingresos: 3, bajas: 1, purgas: 0 },
      { id: uid("trend"), label: "S21", ingresos: 3, bajas: 1, purgas: 1 }
    ],
    rotationArea: [
      { id: uid("ra"), label: "Outbound", value: 5 },
      { id: uid("ra"), label: "Picking", value: 2 },
      { id: uid("ra"), label: "Packing", value: 2 }
    ],
    rotationLeader: [
      { id: uid("rl"), label: "Carlos León", value: 2 },
      { id: uid("rl"), label: "Diego Paz", value: 2 },
      { id: uid("rl"), label: "Marta Gil", value: 1 }
    ],
    rotationShift: [
      { id: uid("rs"), label: "PM", value: 3 },
      { id: uid("rs"), label: "Nocturno", value: 1 },
      { id: uid("rs"), label: "AM", value: 1 }
    ],
    demographics: [
      { id: uid("d"), group: "Sexo", label: "Femenino", value: 6 },
      { id: uid("d"), group: "Sexo", label: "Masculino", value: 6 },
      { id: uid("d"), group: "Edad", label: "26-35", value: 6 },
      { id: uid("d"), group: "Edad", label: "18-25", value: 4 },
      { id: uid("d"), group: "Ubicación", label: "MEX1", value: 5 },
      { id: uid("d"), group: "Ubicación", label: "GDL2", value: 4 }
    ],
    absenceCards: [
      { id: uid("ac"), label: "+2 faltas", value: 7 },
      { id: uid("ac"), label: "+3 faltas", value: 5 },
      { id: uid("ac"), label: "+4 faltas", value: 3 }
    ],
    absenceArea: [
      { id: uid("aa"), label: "Outbound", value: 10 },
      { id: uid("aa"), label: "Picking", value: 5 },
      { id: uid("aa"), label: "Packing", value: 5 }
    ],
    absenceShift: [
      { id: uid("as"), label: "PM", value: 15 },
      { id: uid("as"), label: "AM", value: 6 },
      { id: uid("as"), label: "Nocturno", value: 5 }
    ],
    tenure: { criticalRange: "0-7d", criticalCount: 3, earlyPct: 71, avgExitTenure: "11d" },
    waves: [
      { id: uid("w"), date: "2026-05-13", hires: 130, exits: 2 },
      { id: uid("w"), date: "2026-05-16", hires: 82, exits: 4 },
      { id: uid("w"), date: "2026-05-20", hires: 96, exits: 1 }
    ],
    motives: [
      { id: uid("m"), label: "Abandono", value: 2 },
      { id: uid("m"), label: "No adaptó turno", value: 1 },
      { id: uid("m"), label: "Documentación", value: 1 },
      { id: uid("m"), label: "Oferta externa", value: 1 }
    ],
    summary: [
      { id: uid("s"), icon: "warning", label: "Área crítica", value: "Outbound", note: "5 bajas en filtro" },
      { id: uid("s"), icon: "siren", label: "Riesgo asistencia", value: "5", note: "colaboradores con 3+ faltas" },
      { id: uid("s"), icon: "flag", label: "Motivo dominante", value: "Abandono", note: "principal causa de baja" },
      { id: uid("s"), icon: "person_off", label: "No show día 1", value: "3", note: "sin asistencia inicial" },
      { id: uid("s"), icon: "timer", label: "Antigüedad baja", value: "11d", note: "promedio baja/purga" },
      { id: uid("s"), icon: "bolt", label: "Acción sugerida", value: "Contención", note: "prioridad operativa" }
    ]
  };
}

function loadDashboardData() {
  const stored = localStorage.getItem(DATA_KEY);
  if (!stored) return demoDashboardData();
  return normalizeData(JSON.parse(stored));
}

function normalizeData(data) {
  const demo = demoDashboardData();
  return { ...demo, ...data, tenure: { ...demo.tenure, ...(data.tenure || {}) } };
}

function loadSettings() {
  const stored = localStorage.getItem(SETTINGS_KEY);
  return stored ? JSON.parse(stored) : { dashboardDate: new Date().toISOString().slice(0, 10) };
}

function loadTextOverrides() {
  const stored = localStorage.getItem(TEXT_KEY);
  return stored ? JSON.parse(stored) : {};
}

function persistData() {
  localStorage.setItem(DATA_KEY, JSON.stringify(dashboardData));
}

function persistSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function persistTextOverrides() {
  localStorage.setItem(TEXT_KEY, JSON.stringify(textOverrides));
}

function wireActions() {
  document.querySelector("#dashboardDate").addEventListener("change", (event) => {
    settings.dashboardDate = event.target.value;
    persistSettings();
    renderHeaderDate();
  });
  document.querySelector("#adminBtn").addEventListener("click", openAdmin);
  document.querySelector("#closeAdminBtn").addEventListener("click", closeAdmin);
  document.querySelector("#adminOverlay").addEventListener("click", (event) => {
    if (event.target.id === "adminOverlay") closeAdmin();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeAdmin();
  });
  document.querySelector("#clearBtn").addEventListener("click", () => {
    if (!confirm("¿Restaurar datos demo y limpiar cambios manuales?")) return;
    dashboardData = demoDashboardData();
    textOverrides = {};
    localStorage.removeItem(DATA_KEY);
    localStorage.removeItem(TEXT_KEY);
    initEditableText();
    render();
  });
  document.querySelector("#exportPngBtn").addEventListener("click", exportPng);
  document.querySelector("#moduleEditor").addEventListener("input", handleEditorInput);
  document.querySelector("#moduleEditor").addEventListener("change", handleEditorInput);
  document.querySelector("#moduleEditor").addEventListener("click", handleEditorClick);
  document.querySelector("#moduleEditor").addEventListener("submit", handleEditorSubmit);
}

function initEditableText() {
  document.querySelectorAll("[data-edit-key]").forEach((element) => {
    const key = element.dataset.editKey;
    element.contentEditable = "true";
    if (textOverrides[key]) element.textContent = textOverrides[key];
    element.addEventListener("blur", () => {
      textOverrides[key] = element.textContent.trim();
      persistTextOverrides();
    });
  });
}

function openAdmin() {
  document.querySelector("#dashboardDate").value = settings.dashboardDate;
  renderModuleEditor();
  document.querySelector("#adminOverlay").classList.add("open");
  document.querySelector("#adminOverlay").setAttribute("aria-hidden", "false");
}

function closeAdmin() {
  document.querySelector("#adminOverlay").classList.remove("open");
  document.querySelector("#adminOverlay").setAttribute("aria-hidden", "true");
}

function renderHeaderDate() {
  const now = new Date(`${settings.dashboardDate}T12:00:00`);
  const dateText = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(now);
  document.querySelector("#currentDate").textContent = dateText;
  document.querySelector("#currentWeek").textContent = `Semana ${getWeekNumber(now)} | Corte ejecutivo`;
}

function getWeekNumber(date) {
  const utcDate = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNumber = utcDate.getUTCDay() || 7;
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - dayNumber);
  const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
  return Math.ceil(((utcDate - yearStart) / 86400000 + 1) / 7);
}

function render() {
  renderKpis();
  renderTrend();
  renderRotation();
  renderDemographics();
  renderAbsence();
  renderTenure();
  renderMotives();
  renderExecutiveSummary();
  renderModuleEditor();
}

function renderKpis() {
  document.querySelector("#kpiGrid").innerHTML = dashboardData.kpis.map((kpi) => `
    <article class="kpi-card">
      <div class="icon"><span class="material-symbols-rounded">${escapeHtml(kpi.icon)}</span></div>
      <div>
        <strong>${escapeHtml(kpi.value)}</strong>
        <span class="label">${escapeHtml(kpi.label)}</span>
        <small>${escapeHtml(kpi.note)}</small>
      </div>
    </article>
  `).join("");
}

function renderTrend() {
  const rows = dashboardData.trend;
  updateChart("trendChart", {
    type: "line",
    data: {
      labels: rows.map((row) => row.label),
      datasets: [
        { label: "Ingresos", data: rows.map((row) => numeric(row.ingresos)), borderColor: darkGray, backgroundColor: darkGray, tension: 0.35, pointRadius: 3 },
        { label: "Bajas", data: rows.map((row) => numeric(row.bajas)), borderColor: yellow, backgroundColor: yellow, tension: 0.35, pointRadius: 4 },
        { label: "Purgas", data: rows.map((row) => numeric(row.purgas)), borderColor: gray, backgroundColor: gray, tension: 0.35, pointRadius: 3 }
      ]
    },
    options: {
      plugins: { legend: { position: "bottom" } },
      scales: { y: { beginAtZero: true, grid: { color: lightGray } }, x: { grid: { display: false } } }
    }
  });
}

function renderRotation() {
  updateChart("rotationAreaChart", donut(dashboardData.rotationArea.map((row) => row.label), dashboardData.rotationArea.map((row) => numeric(row.value))));
  renderBars("#rotationAreaBars", dashboardData.rotationArea);
  updateChart("rotationLeaderChart", donut(dashboardData.rotationLeader.map((row) => row.label), dashboardData.rotationLeader.map((row) => numeric(row.value))));
  renderBars("#rotationLeaderBars", dashboardData.rotationLeader);
  updateChart("rotationShiftChart", donut(dashboardData.rotationShift.map((row) => row.label), dashboardData.rotationShift.map((row) => numeric(row.value))));
  renderBars("#rotationShiftBars", dashboardData.rotationShift);
}

function renderDemographics() {
  renderDemoGroup("sex", "Sexo");
  renderDemoGroup("age", "Edad");
  renderDemoGroup("site", "Ubicación");
}

function renderDemoGroup(prefix, groupLabel) {
  const groupRows = dashboardData.demographics.filter((row) => row.group === groupLabel);
  const labels = groupRows.map((row) => row.label);
  const values = groupRows.map((row) => numeric(row.value));
  updateChart(`${prefix}Chart`, donut(labels, values));
  const legendEl = document.querySelector(`#${prefix}Legend`);
  if (!legendEl) return;
  legendEl.innerHTML = groupRows.length
    ? groupRows.map((row, i) => `
        <div class="demo-legend-row">
          <span class="demo-legend-dot" style="background:${donutPalette[i % donutPalette.length]}"></span>
          <span class="demo-legend-label">${escapeHtml(row.label)}</span>
          <strong>${numeric(row.value)}</strong>
        </div>
      `).join("")
    : `<div class="demo-legend-row"><span class="demo-legend-label">Sin datos</span><strong>0</strong></div>`;
}

function renderAbsence() {
  const critical = Math.max(...dashboardData.absenceCards.map((row) => numeric(row.value)), 0);
  document.querySelector("#absenceBadge").textContent = `${critical} críticos`;
  const semaforo = ["semaforo-green", "semaforo-yellow", "semaforo-red"];
  document.querySelector("#absenceList").innerHTML = dashboardData.absenceCards.map((row, i) => `
    <div class="risk-row ${semaforo[i] || ""}">
      <span class="dot ${semaforo[i] || ""}"></span>
      <div><strong>${numeric(row.value)}</strong><br>${escapeHtml(row.label)}</div>
    </div>
  `).join("");
  renderBars("#absenceBars", dashboardData.absenceArea);
}

function renderTenure() {
  const tenure = dashboardData.tenure;
  document.querySelector("#criticalBadge").textContent = `Fuga crítica ${tenure.criticalRange}`;
  document.querySelector("#tenureDashboard").innerHTML = `
    <div class="tenure-hero">
      <span class="material-symbols-rounded">speed</span>
      <strong>${escapeHtml(tenure.criticalRange)}</strong>
      <span>Punto de abandono</span>
      <small>${numeric(tenure.criticalCount)} bajas/purgas concentradas</small>
    </div>
    <div class="tenure-insights">
      <div class="tenure-chip"><span>Salida temprana</span><strong>${numeric(tenure.earlyPct)}%</strong></div>
      <div class="tenure-chip"><span>Prom. baja</span><strong>${escapeHtml(tenure.avgExitTenure)}</strong></div>
    </div>
    <div class="wave-snapshot">
      <h3><span class="material-symbols-rounded">timeline</span> Fechas de ingreso vs olas de bajas</h3>
      <div class="wave-dashboard-list">${renderWaveDashboardRows()}</div>
    </div>
  `;
}

function renderWaveDashboardRows() {
  return sortedWaves().slice(0, 3).map((wave) => {
    const exitRate = pct(numeric(wave.exits), Math.max(numeric(wave.hires), 1));
    return `
      <div class="wave-dashboard-row">
        <div>
          <strong>${formatLongDate(wave.date)}</strong>
          <span>${numeric(wave.hires)} ingresos vs ${numeric(wave.exits)} bajas</span>
        </div>
        <div class="wave-score">${exitRate}% baja</div>
      </div>
    `;
  }).join("") || `<div class="wave-dashboard-row"><strong>Sin olas capturadas</strong><div class="wave-score">0%</div></div>`;
}

function renderMotives() {
  renderBars("#motiveBars", dashboardData.motives);
}

function renderExecutiveSummary() {
  document.querySelector("#recordCount").textContent = `${dashboardData.summary.length} insights`;
  document.querySelector("#executiveSummary").innerHTML = dashboardData.summary.map((tile) => `
    <div class="summary-tile marked" title="${escapeHtml(tile.note)}">
      <span class="material-symbols-rounded">${escapeHtml(tile.icon)}</span>
      <span>${escapeHtml(tile.label)}</span>
      <strong>${escapeHtml(tile.value)}</strong>
      <small>${escapeHtml(tile.note)}</small>
    </div>
  `).join("");
}

function renderModuleEditor() {
  const editor = document.querySelector("#moduleEditor");
  if (!editor) return;
  const activeConfig = moduleConfigs.find((config) => config.key === activeModuleKey) || moduleConfigs[0];
  activeModuleKey = activeConfig.key;
  editor.innerHTML = `
    <datalist id="iconOptions">
      ${iconOptions.map((icon) => `<option value="${icon}">${icon}</option>`).join("")}
    </datalist>
    <aside class="module-sidebar" aria-label="Módulos editables">
      <div class="module-sidebar-head">
        <strong>Módulos</strong>
        <span>${moduleConfigs.length}</span>
      </div>
      <div class="module-nav">
        ${moduleConfigs.map((config) => `
          <button class="module-nav-btn ${config.key === activeModuleKey ? "active" : ""}" type="button" data-action="switch-module" data-module="${config.key}">
            <span class="material-symbols-rounded">${config.icon}</span>
            <span>${config.title}</span>
          </button>
        `).join("")}
      </div>
    </aside>
    <section class="module-workspace">
      ${renderModuleCard(activeConfig)}
    </section>
  `;
}

function renderModuleCard(config) {
  if (config.type === "texts") {
    return `
      <section class="module-card wide-module" data-module="${config.key}">
        ${moduleHeader(config)}
        <div class="module-row object-row text-object-row">
          ${config.fields.map((field) => renderInput(config.key, "object", field, getTextValue(field.key))).join("")}
        </div>
      </section>
    `;
  }

  if (config.type === "object") {
    return `
      <section class="module-card" data-module="${config.key}">
        ${moduleHeader(config)}
        <div class="module-row object-row">
          ${config.fields.map((field) => renderInput(config.key, "object", field, dashboardData[config.key][field.key])).join("")}
        </div>
      </section>
    `;
  }

  const rows = dashboardData[config.key] || [];
  return `
    <section class="module-card" data-module="${config.key}">
      ${moduleHeader(config)}
      <div class="module-rows">
        ${rows.map((row) => `
          <div class="module-row" data-row="${row.id}">
            ${config.fields.map((field) => renderInput(config.key, row.id, field, row[field.key])).join("")}
            <button class="mini-btn danger" type="button" title="Eliminar renglón" data-action="delete-row" data-module="${config.key}" data-id="${row.id}">
              <span class="material-symbols-rounded">delete</span>
            </button>
          </div>
        `).join("")}
      </div>
      <form class="module-add" data-action="add-row" data-module="${config.key}">
        ${config.fields.map((field) => renderInput(config.key, "new", field, "", true)).join("")}
        <button class="save-btn" type="submit"><span class="material-symbols-rounded">add</span> Agregar</button>
      </form>
    </section>
  `;
}

function moduleHeader(config) {
  return `
    <div class="module-card-head">
      <h3><span class="material-symbols-rounded">${config.icon}</span>${config.title}</h3>
      <small>${config.hint}</small>
    </div>
  `;
}

function renderInput(module, rowId, field, value, isNew = false) {
  const attrs = `data-module="${module}" data-row="${rowId}" data-field="${field.key}"`;
  const safeValue = escapeAttribute(value ?? "");
  if (field.type === "icon") {
    return `
      <label>${field.label}
        <div class="icon-picker">
          <span class="material-symbols-rounded">${escapeHtml(value || field.placeholder || "dashboard")}</span>
          <input ${attrs} type="text" list="iconOptions" value="${safeValue}" placeholder="${escapeAttribute(field.placeholder || "dashboard")}" />
        </div>
      </label>
    `;
  }
  if (field.type === "select") {
    return `
      <label>${field.label}
        <select ${attrs}>
          ${field.options.map((option) => `<option value="${escapeAttribute(option)}" ${option === value ? "selected" : ""}>${option}</option>`).join("")}
        </select>
      </label>
    `;
  }
  return `
    <label>${field.label}
      <input ${attrs} type="${field.type}" value="${safeValue}" placeholder="${escapeAttribute(field.placeholder || "")}" ${isNew ? "" : ""} />
    </label>
  `;
}

function handleEditorInput(event) {
  const input = event.target.closest("[data-module][data-row][data-field]");
  if (!input) return;
  const { module, row, field } = input.dataset;
  const value = input.type === "number" ? numeric(input.value) : input.value;
  if (field === "icon") updateIconPreview(input, value);
  if (row === "new") return;
  if (module === "texts") {
    textOverrides[field] = value;
    const element = document.querySelector(`[data-edit-key="${field}"]`);
    if (element) element.textContent = value;
    persistTextOverrides();
    return;
  }
  if (row === "object") {
    dashboardData[module][field] = value;
  } else {
    const item = (dashboardData[module] || []).find((current) => current.id === row);
    if (item) item[field] = value;
  }
  persistData();
  renderDashboardOnly();
}

function updateIconPreview(input, value) {
  const preview = input.closest(".icon-picker")?.querySelector(".material-symbols-rounded");
  if (preview) preview.textContent = value || "dashboard";
}

function handleEditorClick(event) {
  const navButton = event.target.closest("[data-action='switch-module']");
  if (navButton) {
    activeModuleKey = navButton.dataset.module;
    renderModuleEditor();
    return;
  }

  const button = event.target.closest("[data-action='delete-row']");
  if (!button) return;
  dashboardData[button.dataset.module] = (dashboardData[button.dataset.module] || []).filter((row) => row.id !== button.dataset.id);
  persistData();
  render();
}

function handleEditorSubmit(event) {
  const form = event.target.closest("[data-action='add-row']");
  if (!form) return;
  event.preventDefault();
  const module = form.dataset.module;
  const config = moduleConfigs.find((item) => item.key === module);
  const item = { id: uid(module) };
  config.fields.forEach((field) => {
    const input = form.querySelector(`[data-field="${field.key}"]`);
    item[field.key] = field.type === "number" ? numeric(input.value) : input.value.trim();
  });
  dashboardData[module] = [...(dashboardData[module] || []), item];
  persistData();
  render();
}

function renderDashboardOnly() {
  renderKpis();
  renderTrend();
  renderRotation();
  renderDemographics();
  renderAbsence();
  renderTenure();
  renderMotives();
  renderExecutiveSummary();
}

function updateChart(id, config) {
  const ctx = document.querySelector(`#${id}`);
  config.options = { ...config.options, responsive: true, maintainAspectRatio: false, animation: false, animations: false };
  if (charts[id]) {
    charts[id].data = config.data;
    charts[id].options = { ...charts[id].options, ...config.options };
    charts[id].update("none");
    return;
  }
  charts[id] = new Chart(ctx, config);
}

function donut(labels, values) {
  const colors = labels.map((_, i) => donutPalette[i % donutPalette.length]);
  return {
    type: "doughnut",
    data: { labels, datasets: [{ data: values, backgroundColor: colors, borderWidth: 0 }] },
    options: { cutout: "64%", plugins: { legend: { display: false } } }
  };
}

function renderBars(selector, rows) {
  const cleanRows = rows.map((row) => ({ label: row.label, value: numeric(row.value) }));
  const max = Math.max(...cleanRows.map((row) => row.value), 1);
  document.querySelector(selector).innerHTML = cleanRows.length
    ? cleanRows.map((row) => `
      <div class="bar-row">
        <span>${escapeHtml(row.label)}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${(row.value / max) * 100}%"></div></div>
        <strong>${row.value}</strong>
      </div>
    `).join("")
    : `<div class="bar-row"><span>Sin datos</span><div class="bar-track"></div><strong>0</strong></div>`;
}

function sortedWaves() {
  return [...dashboardData.waves].sort((a, b) => new Date(b.date) - new Date(a.date));
}

function numeric(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function pct(value, total) {
  return Math.round((value / total) * 100);
}

function formatLongDate(value) {
  if (!value) return "Sin fecha";
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long" }).format(date);
}

function uid(prefix) {
  return crypto.randomUUID ? crypto.randomUUID() : `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttribute(value) {
  return escapeHtml(value);
}

function getTextValue(key) {
  return textOverrides[key] ?? document.querySelector(`[data-edit-key="${key}"]`)?.textContent.trim() ?? "";
}

async function exportPng() {
  closeAdmin();
  const canvas = await html2canvas(document.querySelector("#dashboard"), { backgroundColor: "#f3f4f5", scale: 2 });
  const link = document.createElement("a");
  link.download = "summary-dashboard-rh.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}
