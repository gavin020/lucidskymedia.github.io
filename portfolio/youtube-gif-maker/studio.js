const $ = (id) => document.getElementById(id);
const form = $("studio");
const previewButtons = [...document.querySelectorAll("[data-preview]")];
const sourceButtons = [...document.querySelectorAll("[data-source]")];
const presets = [...document.querySelectorAll("[data-kb]")];
const pixels = new Intl.NumberFormat("nl-NL");
const decimal = new Intl.NumberFormat("nl-NL", { maximumFractionDigits: 2 });
const colors = { brightness: 0, contrast: 1, saturation: 1, hue: 0 };
const files = /\.(?:mp4|mov|m4v|webm|mkv|avi|mxf|ogv|gif)(?:[?#]|$)/i;
const stream = /\.(?:m3u8|mpd)(?:[?#]|$)/i;
const formatTypes = { gif: "image/gif", mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime" };
const origin = location.origin;
const video = $("video-preview");
const image = $("image-preview");
const resultVideo = $("result-video");
const embed = $("embed");

let engine = "browser";
let source = "link";
let matches = [];
let localFile;
let localUrl;
let preview = "result";
let sourcePreview;
let resultUrl;
let resultFormat;
let busy = false;

const endpoint = (path) => new URL(`api/${path}`, location.href);

function select(button, active) {
  button.classList.toggle("selected", active);
  button.setAttribute("aria-pressed", String(active));
}

function showError(message) {
  $("error").textContent = message;
  $("error").hidden = !message;
}

function status(message) {
  $("status").textContent = message;
}

function safeUrl(text) {
  try {
    const link = new URL(text.trim());
    if (["https:", "http:"].includes(link.protocol) && !link.username && !link.password && text.length <= 8192) {
      return link;
    }
  } catch {
    // The form shows invalid URLs next to the input.
  }
  return null;
}

function readTime(text) {
  const clean = text.trim().replace(",", ".");
  if (!/^\d+(?::\d{1,2}){0,2}(?:\.\d{1,2})?$/.test(clean)) return NaN;
  const parts = clean.split(":").map(Number);
  if (parts.slice(1).some((part) => part >= 60)) return NaN;
  return parts.reduce((seconds, part) => seconds * 60 + part, 0);
}

function showPanel(panel) {
  preview = panel;
  for (const button of previewButtons) select(button, button.dataset.preview === panel);
  $("source-panel").hidden = panel !== "source";
  $("result-panel").hidden = panel !== "result";
  $("source-tools").hidden = panel !== "source";
  $("result-info").hidden = panel !== "result" || !resultUrl || busy;
  if (panel === "result") {
    video.pause();
    embed.removeAttribute("src");
  } else {
    resultVideo.pause();
    if (sourcePreview?.type === "embed" && !embed.hasAttribute("src")) embed.src = sourcePreview.url;
  }
}

function showSource(info) {
  sourcePreview = info;
  const url = info?.url;
  const playable = info?.type === "video";
  const picture = info?.type === "image";
  const embedded = info?.type === "embed";
  video.pause();
  video.removeAttribute("src");
  image.removeAttribute("src");
  embed.removeAttribute("src");
  video.hidden = !playable;
  image.hidden = !picture;
  embed.hidden = !embedded;
  $("source-empty").hidden = !info || playable || picture || embedded;
  $("source-empty").querySelector("strong").textContent = "Open de bronvideo";
  $("source-empty").querySelector("p").textContent = "Deze bron wordt op het oorspronkelijke platform afgespeeld.";
  $("use-position").hidden = !playable;
  $("open-source").hidden = !info?.page;
  if (info?.page) $("open-source").href = info.page;
  if (playable) video.src = url;
  if (picture) image.src = url;
  previewButtons[0].disabled = !info;
  showPanel(info ? "source" : "result");
}

function updateSource(next) {
  source = next;
  for (const button of sourceButtons) select(button, button.dataset.source === source);
  $("link-source").hidden = source !== "link";
  $("file-source").hidden = source !== "file";
  $("url").disabled = source !== "link";
  $("file").disabled = source !== "file";
  showSource(source === "file" && localFile ? localPreview() : null);
}

function localPreview() {
  const kind = /\.gif$/i.test(localFile.name) || localFile.type === "image/gif" ? "image" : "video";
  return { type: kind, url: localUrl };
}

function setLocalFile(file) {
  if (localUrl) URL.revokeObjectURL(localUrl);
  localFile = file;
  localUrl = file ? URL.createObjectURL(file) : undefined;
  updateSource("file");
}

function showMatches(results) {
  matches = results;
  $("matches").hidden = results.length === 0;
  $("match-count").textContent = results.length === 1 ? "1 video gevonden" : `${results.length} video’s gevonden`;
  $("sources").replaceChildren(...results.map((item, index) => {
    const option = document.createElement("option");
    option.value = index;
    option.textContent = [item.title, item.seconds ? `${decimal.format(item.seconds)} sec` : ""].filter(Boolean).join(" · ");
    return option;
  }));
}

function currentMatch() {
  return matches[$("sources").value];
}

function previewMatch() {
  const match = currentMatch();
  if (!match) return;
  const url = safeUrl(match.url);
  if (!url) return;
  const time = Math.max(0, Math.floor(readTime($("start").value) || 0));
  const parts = url.pathname.split("/").filter(Boolean);
  const yt = url.hostname === "youtu.be" ? parts[0]
    : ["youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com"].includes(url.hostname)
      ? url.searchParams.get("v") ?? (["shorts", "embed", "live"].includes(parts[0]) ? parts[1] : "") : "";
  let info = { type: "external", url: url.href, page: url.href };
  if (/^[\w-]{11}$/.test(yt ?? "")) {
    info = { ...info, type: "embed", url: `https://www.youtube-nocookie.com/embed/${yt}?start=${time}` };
  } else if (/(^|\.)vimeo\.com$/.test(url.hostname) && /^\d+$/.test(parts.at(-1) ?? "")) {
    const player = new URL(`https://player.vimeo.com/video/${parts.at(-1)}#t=${time}s`);
    if (url.searchParams.has("h")) player.searchParams.set("h", url.searchParams.get("h"));
    info = { ...info, type: "embed", url: player.href };
  } else if (files.test(url.href) || /\.m3u8(?:[?#]|$)/i.test(url.href)) {
    info.type = /\.gif(?:[?#]|$)/i.test(url.href) ? "image" : "video";
    if (time && info.type === "video") url.hash = `t=${time}`;
    info.url = url.href;
  }
  showSource(info);
}

function browserMatch(url, title) {
  return {
    url: url.href,
    title: title || url.pathname.split("/").filter(Boolean).at(-1) || url.hostname,
  };
}

async function api(path, body, settings) {
  const target = endpoint(path);
  if (settings) {
    for (const [key, value] of Object.entries(settings)) target.searchParams.set(key, typeof value === "boolean" ? Number(value) : value);
  }
  const response = await fetch(target, { method: "POST", headers: { "X-GK-Motion": "1" }, body });
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    throw new Error(problem.error || "De lokale engine reageert niet. Open GK Motion Tool opnieuw.");
  }
  return response;
}

async function findSources() {
  const url = safeUrl($("url").value);
  if (!url) throw new Error("Plak een geldige http- of https-link.");
  let results;
  if (engine === "native") {
    results = (await (await api("detect", url.href)).json()).sources;
  } else if (files.test(url.href)) {
    results = [browserMatch(url)];
  } else {
    throw new Error("Platform- en paginalinks hebben de lokale engine nodig. Gebruik hier een directe videolink of een bestand.");
  }
  showMatches(results);
  status($("match-count").textContent);
  return results;
}

function clickedDetectedSource() {
  return runTask("Video’s zoeken…", async () => {
    const results = await findSources();
    if (results.length === 1) previewMatch();
  });
}

async function readDirect(match) {
  const url = safeUrl(match.url);
  if (stream.test(url.href)) throw new Error("Een HLS- of DASH-stream heeft de lokale engine nodig.");
  let response;
  try {
    response = await fetch(url.href, { credentials: "omit" });
  } catch {
    throw new Error("De website blokkeert toegang vanuit je browser. Open GK Motion Tool lokaal of kies een videobestand.");
  }
  if (!response.ok) throw new Error("Deze videolink is verlopen of niet beschikbaar.");
  if (!response.body) throw new Error("Deze browser kan de videobron niet inlezen.");
  const limit = 100_000_000;
  const reader = response.body.getReader();
  if (Number(response.headers.get("Content-Length")) > limit) {
    await reader.cancel();
    throw new Error("De browser-engine leest bestanden tot 100 MB. Open GK Motion Tool lokaal voor grotere bestanden.");
  }
  const data = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new Error("De browser-engine leest bestanden tot 100 MB. Open GK Motion Tool lokaal voor grotere bestanden.");
    }
    data.push(value);
  }
  return new Blob(data, { type: response.headers.get("Content-Type") || "application/octet-stream" });
}

function updateSize() {
  const canvas = $("canvas").value;
  $("side-wrap").hidden = canvas !== "source";
  $("fit-wrap").hidden = canvas === "source";
  for (const id of ["width", "height"]) {
    $(id + "-wrap").hidden = canvas !== "custom";
    $(id).disabled = canvas !== "custom";
  }
  $("side").disabled = canvas !== "source";
}

function updateExport() {
  const gif = $("format").value === "GIF";
  $("gif-options").hidden = !gif;
  $("kb").disabled = !gif;
  $("video-options").hidden = gif;
  $("full").disabled = gif || $("reverse").checked;
  if ($("full").disabled) $("full").checked = false;
  $("duration").disabled = $("full").checked;
  $("start").disabled = $("full").checked;
  $("fps").max = gif ? 50 : 60;
  if (gif && Number($("fps").value) > 50) $("fps").value = 50;
  if (!busy) $("create").textContent = `Exporteer ${$("format").value}`;
  updateLength();
}

function updateLength() {
  const time = Number($("duration").value) / Number($("speed").value);
  $("output-length").textContent = !$("full").checked && Number.isFinite(time) && time > 0
    ? `Speelduur export · ${decimal.format(time)} sec` : "";
}

function updateColor() {
  for (const id of Object.keys(colors)) {
    $(id + "-value").value = decimal.format(Number($(id).value)) + (id === "hue" ? "°" : "");
  }
  const chain = `brightness(${1 + Number($("brightness").value)}) contrast(${$("contrast").value}) saturate(${$("saturation").value}) hue-rotate(${$("hue").value}deg)`;
  video.style.filter = chain;
  image.style.filter = chain;
}

function updatePresets() {
  for (const button of presets) select(button, button.dataset.kb === $("kb").value);
}

function settings() {
  const full = $("full").checked;
  const start = full ? 0 : readTime($("start").value);
  const duration = Number($("duration").value);
  const speed = Number($("speed").value);
  const format = $("format").value.toLowerCase();
  const canvas = $("canvas").value;
  const [width, height] = canvas === "custom" ? [Number($("width").value), Number($("height").value)]
    : canvas === "source" ? [0, 0] : canvas.split("x").map(Number);
  if (!Number.isFinite(start) || start < 0 || start > 86400) {
    $("start").focus();
    throw new Error("Vul een geldige starttijd in, bijvoorbeeld 1:24 of 84,5.");
  }
  if (!full && (duration / speed < .1 || duration / speed > 120)) {
    throw new Error("Kies instellingen waarbij de export tussen 0,1 en 120 seconden duurt.");
  }
  if (format !== "gif" && (width % 2 || height % 2)) throw new Error("Gebruik voor video een even breedte en hoogte.");
  return {
    format, start, duration, full, width, height, speed, fit: $("fit").value,
    kb: Number($("kb").value) || 800, fps: Number($("fps").value),
    side: Number($("side").value) || 480, reverse: $("reverse").checked, audio: $("audio").checked,
    ...Object.fromEntries(Object.keys(colors).map((id) => [id, Number($(id).value)])),
  };
}

function updateResult() {
  $("pending").hidden = !busy;
  $("empty").hidden = busy || !!resultUrl;
  $("result-image").hidden = busy || resultFormat !== "gif";
  resultVideo.hidden = busy || !resultFormat || resultFormat === "gif" || resultVideo.dataset.failed === "1";
  $("result-empty").hidden = busy || resultVideo.dataset.failed !== "1" || resultFormat === "gif";
  $("result-info").hidden = busy || preview !== "result" || !resultUrl;
}

function showResult(blob, info, format) {
  if (resultUrl) URL.revokeObjectURL(resultUrl);
  resultUrl = URL.createObjectURL(blob);
  resultFormat = format;
  resultVideo.pause();
  delete resultVideo.dataset.failed;
  if (format === "gif") {
    resultVideo.removeAttribute("src");
    $("result-image").src = resultUrl;
  } else {
    $("result-image").removeAttribute("src");
    resultVideo.src = resultUrl;
  }
  $("download").href = resultUrl;
  $("download").download = `gk-motion.${format}`;
  $("download").textContent = `↓ Download ${format === "webm" ? "WebM" : format.toUpperCase()}`;
  $("out-size").textContent = `${decimal.format(Math.ceil(blob.size / 10) / 100)} KB`;
  $("out-duration").textContent = info.seconds ? `${decimal.format(info.seconds)} sec` : "—";
  $("out-resolution").textContent = info.width ? `${pixels.format(info.width)} × ${pixels.format(info.height)}` : "—";
  $("out-fps").textContent = `${info.fps} fps`;
  showPanel("result");
  window.gkCountUsage?.("converter");
  status(`Export gereed. ${$("out-size").textContent}.`);
}

function enterTask(message) {
  busy = true;
  $("controls").disabled = true;
  $("pending-label").textContent = message;
  status(message);
  updateResult();
}

async function runTask(message, action, render = false) {
  if (busy) return;
  showError("");
  enterTask(message);
  if (render) {
    showPanel("result");
    if (matchMedia("(max-width: 760px)").matches) $("preview").scrollIntoView({ block: "nearest" });
  }
  try {
    await action();
    if ($("status").textContent === message) status("");
  } catch (error) {
    showError(error.message || "Er ging iets mis. Probeer het opnieuw.");
    status("");
    if (render && matchMedia("(max-width: 760px)").matches) $("error").scrollIntoView({ block: "nearest" });
  } finally {
    busy = false;
    $("controls").disabled = false;
    updateResult();
    updateExport();
  }
}

function browserRender(blob, parameters) {
  if (location.protocol === "file:") {
    throw new Error("Open de portfolio via Start Portfolio.command of open de online projectpagina.");
  }
  if (blob.size > 100_000_000) {
    throw new Error("De browser-engine leest bestanden tot 100 MB. Open GK Motion Tool lokaal voor grotere bestanden.");
  }
  const worker = new Worker("browser-worker.js");
  return new Promise((resolve, reject) => {
    worker.onerror = () => {
      worker.terminate();
      reject(new Error("De browser-engine is gestopt. Probeer een korter fragment of lagere resolutie."));
    };
    worker.onmessage = ({ data }) => {
      if (data.progress) {
        $("pending-label").textContent = data.progress;
        return;
      }
      worker.terminate();
      if (data.error) {
        reject(new Error(data.error));
      } else {
        resolve({ blob: new Blob([data.data], { type: formatTypes[parameters.format] }), info: data.info });
      }
    };
    worker.postMessage({ file: blob, settings: parameters });
  });
}

async function selectedLink() {
  let link = currentMatch();
  if (!link) {
    const results = await findSources();
    if (results.length > 1) {
      throw new Error("Er zijn meerdere video’s gevonden. Kies een bron bovenaan en klik nogmaals op exporteren.");
    }
    link = results[0];
  }
  if (engine === "native" && !link.id) {
    const sources = (await (await api("detect", link.url)).json()).sources;
    if (sources.length !== 1) {
      showMatches(sources);
      throw new Error("Kies de juiste video uit de gevonden bronnen.");
    }
    link = sources[0];
  }
  return link;
}

async function makeExport() {
  const parameters = settings();
  let body = source === "file" ? localFile : await selectedLink();
  if (!body) throw new Error("Kies eerst een videobestand of plak een video-URL.");
  if (source === "file" && body.size > 500_000_000) throw new Error("Kies een videobestand van maximaal 500 MB.");
  if (source === "file" && !parameters.full && Number.isFinite(video.duration) &&
      !video.hidden && parameters.start + parameters.duration > video.duration + .035) {
    throw new Error("Dit fragment loopt voorbij het einde. Kies een eerdere starttijd of kortere duur.");
  }
  if (engine === "native") {
    $("pending-label").textContent = source === "link" ? "Bron ophalen en exporteren…" : "Export maken…";
    const response = await api(source === "file" ? "video" : "clip", source === "file" ? body : body.id, parameters);
    showResult(await response.blob(), JSON.parse(response.headers.get("X-Motion-Info")), parameters.format);
  } else {
    if (source === "link") body = await readDirect(body);
    $("pending-label").textContent = "Browser-engine laden…";
    const { blob, info } = await browserRender(body, parameters);
    showResult(blob, info, parameters.format);
  }
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function downloadSource() {
  const link = await selectedLink();
  if (engine === "native") {
    const response = await api("download", link.id);
    const filename = /filename="([\w.-]+)"/.exec(response.headers.get("Content-Disposition"))?.[1] || "bronvideo";
    saveBlob(await response.blob(), filename);
  } else {
    const name = new URL(link.url).pathname.split("/").filter(Boolean).at(-1) || "bronvideo";
    saveBlob(await readDirect(link), name);
  }
  status("Download van bronvideo gestart.");
}

// Executed only when the user clicks the bookmark from their active video page.
function captureLoadedSources(editor) {
  const links = new Map();
  function add(raw, direct = false) {
    try {
      const url = new URL(raw, location.href);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.href.length > 5000) return;
      if (direct || /\.(mp4|m4v|webm|mov|m3u8|mpd|mkv)([?#]|$)/i.test(url.href) ||
          /(^|\.)(youtube(?:-nocookie)?\.com|vimeo\.com|wistia\.net|dailymotion\.com|brightcove\.net)$/.test(url.hostname)) {
        links.set(url.href, true);
      }
    } catch {
      return;
    }
  }
  for (const item of document.querySelectorAll("video, video source, iframe[src]")) {
    if (item.currentSrc || item.src) add(item.currentSrc || item.src, item.tagName !== "IFRAME");
  }
  for (const item of performance.getEntriesByType("resource")) {
    add(item.name, item.initiatorType === "video");
  }
  const target = new URL(editor);
  const values = [...links.keys()].slice(0, 20);
  while (values.length && encodeURIComponent(JSON.stringify(values)).length > 18_000) values.pop();
  target.hash = "bronnen=" + encodeURIComponent(JSON.stringify(values));
  window.open(target.href, "_blank", "noopener");
}

function setupBookmark() {
  if (origin === "null") {
    $("capture").hidden = true;
    return;
  }
  const editor = new URL("index.html", location.href);
  $("bookmark").href = `javascript:(${captureLoadedSources.toString()})(${JSON.stringify(editor.href)});void 0`;
  $("bookmark").addEventListener("click", (event) => {
    event.preventDefault();
    showError("Sleep ‘Zoek videobronnen’ naar je bladwijzerbalk en klik erop op de pagina met de video.");
  });
  if (!location.hash.startsWith("#bronnen=")) return;
  try {
    const captured = JSON.parse(decodeURIComponent(location.hash.slice(9)));
    const links = Array.isArray(captured) ? captured.slice(0, 20).filter((value) => typeof value === "string")
      .map(safeUrl).filter(Boolean) : [];
    history.replaceState(null, "", editor.href);
    if (links.length) {
      showMatches(links.map((url) => browserMatch(url)));
      status($("match-count").textContent);
    } else {
      showError("Geen geladen videolinks gevonden. Speel de video kort af of probeer de pagina-URL.");
    }
  } catch {
    showError("De verzamelde videolinks konden niet worden gelezen.");
  }
}

for (const button of sourceButtons) button.addEventListener("click", () => {
  if (source !== button.dataset.source) updateSource(button.dataset.source);
  showError("");
});
for (const button of previewButtons) button.addEventListener("click", () => showPanel(button.dataset.preview));
for (const button of presets) button.addEventListener("click", () => {
  $("kb").value = button.dataset.kb;
  updatePresets();
});
for (const id of ["format", "reverse", "full"]) $(id).addEventListener("change", updateExport);
for (const id of ["duration", "speed"]) $(id).addEventListener("input", updateLength);
for (const id of Object.keys(colors)) $(id).addEventListener("input", updateColor);
$("reset-color").addEventListener("click", () => {
  for (const [id, value] of Object.entries(colors)) $(id).value = value;
  updateColor();
});
$("canvas").addEventListener("change", updateSize);
$("kb").addEventListener("input", updatePresets);
$("url").addEventListener("input", () => {
  showMatches([]);
  showSource(null);
  showError("");
});
$("file").addEventListener("change", () => {
  setLocalFile($("file").files[0]);
  showError("");
});
$("detect").addEventListener("click", clickedDetectedSource);
$("preview-source").addEventListener("click", previewMatch);
$("sources").addEventListener("change", () => {
  showError("");
  if (preview === "source") previewMatch();
});
$("source-download").addEventListener("click", () => runTask("Bronvideo ophalen…", downloadSource));
$("use-position").addEventListener("click", () => {
  if (video.readyState) $("start").value = video.currentTime.toFixed(2).replace(".", ",");
});
$("demo").addEventListener("click", () => runTask("Voorbeeld laden…", async () => {
  const response = await fetch("demo.mp4");
  if (!response.ok) throw new Error("De voorbeeldclip is niet bereikbaar.");
  setLocalFile(new File([await response.blob()], "GK-Motion-demo.mp4", { type: "video/mp4" }));
  $("start").value = "0:00";
  $("duration").value = "3";
  updateLength();
}));
video.addEventListener("error", () => {
  if (sourcePreview?.type !== "video" || !video.hasAttribute("src")) return;
  video.hidden = true;
  $("use-position").hidden = true;
  $("source-empty").hidden = false;
  $("source-empty").querySelector("strong").textContent = "Geen videovoorbeeld";
  $("source-empty").querySelector("p").textContent = "Je kunt deze bron wel proberen te exporteren.";
});
resultVideo.addEventListener("loadedmetadata", () => {
  if (resultFormat === "gif" || !resultUrl) return;
  $("out-duration").textContent = Number.isFinite(resultVideo.duration) ? `${decimal.format(resultVideo.duration)} sec` : $("out-duration").textContent;
  $("out-resolution").textContent = `${pixels.format(resultVideo.videoWidth)} × ${pixels.format(resultVideo.videoHeight)}`;
});
resultVideo.addEventListener("error", () => {
  if (resultVideo.hasAttribute("src")) {
    resultVideo.dataset.failed = "1";
    updateResult();
  }
});
form.addEventListener("invalid", (event) => {
  const detail = event.target.closest("details");
  if (detail) detail.open = true;
}, true);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  runTask("Export voorbereiden…", makeExport, true);
});

async function setupEngine() {
  if (location.protocol !== "file:") {
    try {
      const response = await fetch(endpoint("status"), { cache: "no-store", signal: AbortSignal.timeout(2500) });
      if (response.ok && (await response.json()).native) engine = "native";
    } catch {
      // Static hosting uses the browser engine.
    }
  }
  $("engine").textContent = engine === "native" ? "Lokale engine" : "Browser-engine";
  if (engine === "browser") {
    $("source-hint").textContent = "Directe videolinks met browsertoegang werken hier. Gebruik de lokale engine voor YouTube en paginalinks.";
  }
}
updateSize();
updatePresets();
updateExport();
setupBookmark();
setupEngine();
if (window.parent !== window && location.origin !== "null") {
  document.body.classList.add("embedded");
  const notifySize = () => window.parent.postMessage({
    type: "gk-motion-size", height: Math.ceil(document.body.getBoundingClientRect().height) + 2,
  }, location.origin);
  new ResizeObserver(notifySize).observe(document.body);
}

async function openInTimeline() {
  let file;
  if (source === "file") {
    if (!localFile) throw new Error("Kies eerst een videobestand.");
    file = localFile;
  } else {
    const link = await selectedLink();
    const response = engine === "native" ? await api("download", link.id) : null;
    if (response && Number(response.headers.get("Content-Length")) > 75_000_000) {
      await response.body?.cancel();
      throw new Error("Dit bestand is groter dan 75 MB. Exporteer eerst het fragment dat je wilt monteren.");
    }
    const blob = response ? await response.blob() : await readDirect(link);
    const name = response ? /filename="([\w.-]+)"/.exec(response.headers.get("Content-Disposition"))?.[1] : "";
    file = new File([blob], name || link.title || "bronvideo", { type: blob.type });
  }
  if (file.size > 75_000_000) throw new Error("Montage accepteert maximaal 75 MB per project. Exporteer eerst een korter fragment.");
  const { storage } = await import("./motion-state.js");
  await storage("handoff", "put", file);
  location.href = "edit.html#montage";
}

async function extractAudio() {
  const format = $("audio-format").value.toLowerCase();
  if (source === "file" && !localFile) throw new Error("Kies eerst een bestand met geluid.");
  let blob;
  if (engine === "native") {
    const response = source === "file" ? await api("audio-file", localFile, { format }) :
      await api("audio", (await selectedLink()).id, { format });
    blob = await response.blob();
  } else {
    const file = source === "file" ? localFile : await readDirect(await selectedLink());
    if (file.size > 100_000_000) throw new Error("De browser-engine leest bestanden tot 100 MB.");
    const { renderJob } = await import("./motion-utils.js");
    blob = await renderJob({ type: "audio", format, file }, (message) => { $("pending-label").textContent = message; });
  }
  saveBlob(blob, "gk-motion." + format);
  window.gkCountUsage?.("audio");
  status("Audio gedownload.");
}

$("link-edit").addEventListener("click", () => runTask("Bron laden voor montage…", openInTimeline, true));
$("file-edit").addEventListener("click", () => runTask("Bestand openen in montage…", openInTimeline, true));
$("extract-audio").addEventListener("click", () => runTask("Audio ophalen…", extractAudio, true));
