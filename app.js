// Static, browser-only QR code generator. No server, no network calls.
const QR = window.QRCode;

const STATS_KEY = "qrcode-generator:stats:v1";
const MARGIN = 4;
const SCALE = 8;
const HISTORY_LIMIT = 25;

const state = {
  type: "url",
  values: { url: "", text: "", email: "", phone: "" },
  wifi: { ssid: "", pass: "", enc: "WPA", hidden: false },
  fg: "#000000",
  bg: "#ffffff",
  modules: 29,
  userEc: "M",
  logo: null,
  logoDataUrl: null,
};

const $ = (id) => document.getElementById(id);

function effectiveEc() {
  return state.logo ? "H" : state.userEc;
}

function content() {
  const value = state.values[state.type];
  switch (state.type) {
    case "url":
    case "text":
      return value.trim() || null;
    case "email":
      return value.trim() ? `mailto:${value.trim()}` : null;
    case "phone":
      return value.trim() ? `tel:${value.trim()}` : null;
    case "wifi": {
      const { ssid, pass, enc, hidden } = state.wifi;
      if (!ssid.trim()) return null;
      let text = `WIFI:T:${enc};S:${ssid.trim()};`;
      if (enc !== "nopass" && pass) text += `P:${pass};`;
      if (hidden) text += "H:1;";
      return `${text};`;
    }
    default:
      return null;
  }
}

function applyTypeUI() {
  document.querySelectorAll("#input-area [data-for]").forEach((field) => {
    field.hidden = field.dataset.for !== state.type;
  });
}

function applyEcUI() {
  document.querySelectorAll('input[name="ec"]').forEach((radio) => {
    radio.checked = radio.value === effectiveEc();
    radio.disabled = Boolean(state.logo);
  });
}

function render() {
  const text = content();
  const canvas = $("qr");
  if (!text) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    $("qr-meta").textContent = "Enter text, a URL, or WiFi details to generate a QR code.";
    $("download-png").disabled = true;
    $("download-svg").disabled = true;
    return;
  }

  const ec = effectiveEc();
  const options = {
    errorCorrectionLevel: ec,
    margin: MARGIN,
    color: { dark: state.fg, light: state.bg },
    scale: SCALE,
  };
  const pixels = (state.modules + MARGIN * 2) * SCALE;
  canvas.width = pixels;
  canvas.height = pixels;

  QR.toCanvas(canvas, text, options, (error) => {
    if (error) {
      $("qr-meta").textContent = `Could not generate QR: ${error.message}`;
      return;
    }
    if (state.logo) drawLogo(canvas);
    $("qr-meta").textContent =
      `${state.modules} modules · error correction ${ec}` +
      (state.logo ? " · logo overlay" : "");
    $("download-png").disabled = false;
    $("download-svg").disabled = false;
    recordGeneration(text, ec);
  });
}

// Logo sits in the middle with a white ring of padding. High error
// correction (set when a logo is loaded) keeps the symbol scannable.
function drawLogo(canvas) {
  const ctx = canvas.getContext("2d");
  const modulePx = canvas.width / (state.modules + MARGIN * 2);
  const logoMax = state.modules * modulePx * 0.3;
  const padding = Math.max(4, modulePx * 0.35);
  const box = logoMax + padding * 2;
  const centre = canvas.width / 2;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(centre - box / 2, centre - box / 2, box, box);

  const image = state.logo;
  const longest = Math.max(image.naturalWidth, image.naturalHeight);
  const width = logoMax * (image.naturalWidth / longest);
  const height = logoMax * (image.naturalHeight / longest);
  ctx.drawImage(image, centre - width / 2, centre - height / 2, width, height);
}

function downloadPng() {
  const source = $("qr");
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  canvas.getContext("2d").drawImage(source, 0, 0);

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = `qrcode-${state.type}.png`;
  link.click();
  recordDownload();
}

function downloadSvg() {
  const text = content();
  if (!text) return;
  const options = {
    errorCorrectionLevel: effectiveEc(),
    margin: MARGIN,
    color: { dark: state.fg, light: state.bg },
  };

  QR.toString(text, options, (error, svg) => {
    if (error) return;
    if (state.logo) svg = addLogoToSvg(svg);
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `qrcode-${state.type}.svg`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    recordDownload();
  });
}

function addLogoToSvg(svg) {
  const image = state.logo;
  const longest = Math.max(image.naturalWidth, image.naturalHeight);
  const logoMax = state.modules * 0.3;
  const padding = 0.35;
  const box = logoMax + padding * 2;
  const centre = state.modules / 2 + MARGIN;
  const width = logoMax * (image.naturalWidth / longest);
  const height = logoMax * (image.naturalHeight / longest);
  const overlay =
    `<rect x="${centre - box / 2}" y="${centre - box / 2}" width="${box}" height="${box}" fill="#ffffff"/>` +
    `<image x="${centre - width / 2}" y="${centre - height / 2}" width="${width}" height="${height}" ` +
    `href="${state.logoDataUrl}"/>`;
  return svg.replace("</svg>", `${overlay}</svg>`);
}

function loadStats() {
  const empty = {
    generated: 0,
    downloads: 0,
    byType: { url: 0, text: 0, wifi: 0, email: 0, phone: 0 },
    history: [],
  };
  try {
    const saved = JSON.parse(localStorage.getItem(STATS_KEY));
    if (!saved || typeof saved !== "object") return empty;
    return {
      generated: Number(saved.generated) || 0,
      downloads: Number(saved.downloads) || 0,
      byType: { ...empty.byType, ...saved.byType },
      history: Array.isArray(saved.history) ? saved.history.slice(0, HISTORY_LIMIT) : [],
    };
  } catch {
    return empty;
  }
}

function saveStats(stats) {
  localStorage.setItem(STATS_KEY, JSON.stringify(stats));
}

function recordGeneration(text, ec) {
  const stats = loadStats();
  stats.generated += 1;
  stats.byType[state.type] = (stats.byType[state.type] || 0) + 1;
  stats.history.unshift({
    time: Date.now(),
    type: state.type,
    preview: text.slice(0, 80),
    modules: state.modules,
    ec,
    logo: Boolean(state.logo),
  });
  stats.history = stats.history.slice(0, HISTORY_LIMIT);
  saveStats(stats);
  renderStats();
}

function recordDownload() {
  const stats = loadStats();
  stats.downloads += 1;
  saveStats(stats);
  renderStats();
}

function addRow(list, primary, secondary) {
  const row = document.createElement("li");
  const left = document.createElement("span");
  left.textContent = primary;
  const right = document.createElement("span");
  right.className = "muted";
  right.textContent = secondary;
  row.append(left, right);
  list.append(row);
}

function renderStats() {
  const stats = loadStats();
  $("stat-total-generated").textContent = stats.generated;
  $("stat-downloads").textContent = stats.downloads;

  const byType = $("stats-by-type");
  byType.replaceChildren();
  for (const type of Object.keys(stats.byType)) {
    addRow(byType, type, `${stats.byType[type]}`);
  }

  const history = $("stats-history");
  history.replaceChildren();
  if (!stats.history.length) {
    const row = document.createElement("li");
    row.className = "muted";
    row.textContent = "No generations yet.";
    history.append(row);
    return;
  }
  for (const item of stats.history) {
    const when = new Date(item.time).toLocaleString();
    addRow(history, `${item.type}: ${item.preview}`, `${when} · ${item.modules}m · ${item.ec}${item.logo ? " · logo" : ""}`);
  }
}

let renderTimer;
function scheduleRender() {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(render, 250);
}

$("type").addEventListener("change", (event) => {
  state.type = event.target.value;
  applyTypeUI();
  scheduleRender();
});

document.querySelectorAll("#input-area input, #input-area textarea, #input-area select").forEach((input) => {
  const field = input.closest("[data-for]");
  input.addEventListener("input", () => {
    if (field.dataset.for === "wifi") {
      if (input.id === "wifi-ssid") state.wifi.ssid = input.value;
      else if (input.id === "wifi-pass") state.wifi.pass = input.value;
      else if (input.id === "wifi-enc") state.wifi.enc = input.value;
      else if (input.id === "wifi-hidden") state.wifi.hidden = input.checked;
    } else {
      state.values[field.dataset.for] = input.value;
    }
    scheduleRender();
  });
});

$("fg").addEventListener("input", (event) => {
  state.fg = event.target.value;
  scheduleRender();
});
$("bg").addEventListener("input", (event) => {
  state.bg = event.target.value;
  scheduleRender();
});
$("size").addEventListener("input", (event) => {
  state.modules = Number(event.target.value);
  $("size-out").textContent = state.modules;
  scheduleRender();
});

document.querySelectorAll('input[name="ec"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    if (state.logo) return;
    state.userEc = radio.value;
    scheduleRender();
  });
});

$("logo-input").addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  if (!file || !file.type.startsWith("image/")) return;
  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => {
      state.logo = image;
      state.logoDataUrl = reader.result;
      applyEcUI();
      $("logo-hint").textContent = "Logo loaded. High error correction (H) is on for scannability. Replace it by choosing another file, or remove it below.";
      render();
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
});

$("logo-remove").addEventListener("click", () => {
  state.logo = null;
  state.logoDataUrl = null;
  $("logo-input").value = "";
  applyEcUI();
  $("logo-hint").textContent = "Optional: upload a church logo to overlay in the centre of the QR with white padding. Adding a logo automatically switches to high error correction (H) so the code stays scannable.";
  render();
});

$("download-png").addEventListener("click", downloadPng);
$("download-svg").addEventListener("click", downloadSvg);

$("stats-toggle").addEventListener("click", () => {
  const panel = $("stats");
  panel.hidden = !panel.hidden;
  $("stats-toggle").textContent = panel.hidden ? "View stats" : "Hide stats";
  if (!panel.hidden) renderStats();
});

$("stats-clear").addEventListener("click", () => {
  localStorage.removeItem(STATS_KEY);
  renderStats();
});

applyTypeUI();
applyEcUI();
renderStats();
render();
