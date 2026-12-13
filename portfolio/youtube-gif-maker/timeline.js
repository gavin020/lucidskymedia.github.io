import "./motion-keyframes.js";
import { byId as $, clamp, newId, canvasBlob, notify, linkExport, saveLocal, renderJob } from "./motion-utils.js";
import { clipEnd, lengthOf, timelineLength, inspectAsset, releaseAsset, createMonitor, titleCanvas } from "./motion-render.js";
import { storage, packProject, unpackProject } from "./motion-state.js";

const MAX_BYTES = 75_000_000;
const MAX_SECONDS = 60;
const MAX_ASSETS = 24;
const MAX_CLIPS = 36;
const MAX_LAYERS = 6;
const motion = globalThis.GKKeyframes;
const SIZES = ["640x360", "1280x720", "720x1280", "720x720", "1920x1080"];
const KINDS = ["video", "audio", "image", "gif"];
const empty = () => ({ size: "640x360", fps: 24, fade: 0, video: ["v1", "v2"], audio: ["a1", "a2"], muted: {}, clips: [] });
const copy = value => structuredClone(value);
const seconds = value => Number(value.toFixed(5));
const clipDefaults = { start: 0, in: 0, out: 3, speed: 1, scale: 100, opacity: 100, x: 50, y: 50, volume: 100,
  mute: false, text: "", animation: "none", effect: "none", keys: [] };

function safeAssets(assets) {
  if (!Array.isArray(assets) || assets.length > MAX_ASSETS) throw new Error("Het project bevat te veel bronbestanden.");
  const ids = new Set();
  let size = 0;
  for (const asset of assets) {
    if (!asset || typeof asset.id !== "string" || ids.has(asset.id) || !KINDS.includes(asset.kind) ||
        typeof asset.name !== "string" || !(asset.blob instanceof Blob) || !asset.blob.size ||
        !Number.isFinite(asset.duration) || asset.duration <= 0) throw new Error("Dit project bevat ongeldige mediagegevens.");
    ids.add(asset.id);
    size += asset.blob.size;
  }
  if (size > MAX_BYTES) throw new Error("Dit project bevat meer dan 75 MB bronmateriaal.");
}

function normalize(project, assets) {
  if (!project || !SIZES.includes(project.size) || ![24, 25, 30].includes(project.fps) ||
      !Number.isFinite(project.fade) || project.fade < 0 || project.fade > 10 || !Array.isArray(project.clips) ||
      project.clips.length > MAX_CLIPS) throw new Error("De montagegegevens zijn ongeldig.");
  const result = empty();
  for (const [key, prefix] of [["video", "v"], ["audio", "a"]]) {
    const ids = project[key];
    if (!Array.isArray(ids) || ids.length < 2 || ids.length > MAX_LAYERS ||
        new Set(ids).size !== ids.length || ids.some(id => typeof id !== "string" || !new RegExp("^" + prefix + "[1-6]$").test(id))) {
      throw new Error("De laagindeling van het project is ongeldig.");
    }
    result[key] = [...ids];
  }
  const known = new Map(assets.map(asset => [asset.id, asset]));
  const clips = new Set();
  for (const clip of project.clips) {
    if (!clip || typeof clip.id !== "string" || clips.has(clip.id)) throw new Error("Het project bevat een ongeldige clip.");
    clips.add(clip.id);
    const asset = known.get(clip.asset);
    const kind = clip.kind;
    const videoLayer = result.video.includes(clip.track);
    if ((!asset && kind !== "title") || (kind !== "title" && kind !== asset.kind) ||
        (kind === "audio" ? !result.audio.includes(clip.track) : !videoLayer)) {
      throw new Error("Een clip verwijst naar onbekende media of de verkeerde laag.");
    }
    const bounds = {
      start: [0, MAX_SECONDS], in: [0, asset?.duration ?? MAX_SECONDS],
      out: [0, asset?.duration ?? MAX_SECONDS], speed: [.25, 4], scale: [10, 200],
      opacity: [0, 100], x: [0, 100], y: [0, 100], volume: [0, 200],
    };
    for (const [key, [min, max]] of Object.entries(bounds)) {
      if (!Number.isFinite(clip[key]) || clip[key] < min || clip[key] > max + .001) throw new Error("Controleer de clipinstellingen.");
    }
    if (clip.out - clip.in < .01 || clipEnd(clip) > MAX_SECONDS + .00001) {
      throw new Error("Zet de uitvoertijd na de invoertijd. Gebruik maximaal 60 seconden tijdlijn.");
    }
    const collision = result.clips.some(other => other.track === clip.track &&
      clip.start < clipEnd(other) - .00005 && other.start < clipEnd(clip) - .00005);
    if (collision) throw new Error("Op dezelfde laag overlappen twee clips. Kies een andere positie of laag.");
    if (kind === "title" && (typeof clip.text !== "string" || !clip.text.trim() || clip.text.length > 100 ||
        !["none", "fade", "slide"].includes(clip.animation))) throw new Error("Vul een titel in van maximaal 100 tekens.");
    const effect = clip.effect ?? "none";
    if (!motion.effects.includes(effect)) throw new Error("Dit project bevat een onbekend beeldeffect.");
    result.clips.push({ ...clip, effect, keys: motion.validate(clip.keys), mute: !!clip.mute });
  }
  result.size = project.size; result.fps = project.fps; result.fade = project.fade;
  for (const track of [...result.video, ...result.audio]) result.muted[track] = !!project.muted?.[track];
  return result;
}

export function buildTimeline() {
  let project = empty();
  let assets = [];
  let selection = "";
  let position = 0;
  let scale = 90;
  let playback = 0;
  let anchorTime = 0;
  let anchorPosition = 0;
  let restoring = true;
  let exportController;
  let saveTimer;
  let saves = Promise.resolve();
  let deferred = false;
  const history = [];
  const monitor = createMonitor($("timeline-preview"), () => project, () => assets);
  const message = (text, error = false) => notify($("timeline-status"), text, error);
  const form = $("clip-settings");

  function storedAssets() {
    return assets.map(({ id, name, kind, duration, blob }) => ({ id, name, kind, duration, blob }));
  }

  function persist() {
    if (restoring) return;
    clearTimeout(saveTimer);
    const record = { project: copy(project), assets: storedAssets() };
    saves = saves.catch(() => {}).then(async () => {
      await storage("draft", "put", record);
      $("save-status").textContent = "Concept opgeslagen";
    }).catch(() => { $("save-status").textContent = "Maak een projectbestand om te bewaren"; });
  }

  function changed() {
    clearTimeout(saveTimer);
    $("save-status").textContent = "Concept opslaan…";
    saveTimer = setTimeout(persist, 160);
  }

  function update(next) {
    const safe = normalize(next, assets);
    history.push(copy(project));
    if (history.length > 28) history.shift();
    project = safe;
    refresh();
    changed();
  }

  function trackLabel(track) {
    const number = track.slice(1);
    return (track[0] === "v" ? "Video " : "Audio ") + number;
  }

  function drawBin() {
    $("media-bin").replaceChildren(...assets.map(asset => {
      const li = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = asset.name;
      name.title = asset.name;
      const add = document.createElement("button");
      add.type = "button";
      add.className = "text-button";
      add.textContent = "+ Tijdlijn";
      add.setAttribute("aria-label", "Voeg " + asset.name + " toe aan de tijdlijn");
      add.addEventListener("click", () => protect(() => placeAsset(asset)));
      li.append(name, add);
      if (!project.clips.some(clip => clip.asset === asset.id) &&
          !history.some(entry => entry.clips.some(clip => clip.asset === asset.id))) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "text-button";
        remove.textContent = "×";
        remove.setAttribute("aria-label", "Verwijder " + asset.name + " uit media");
        remove.addEventListener("click", () => {
          assets = assets.filter(item => item.id !== asset.id);
          releaseAsset(asset);
          drawBin();
          changed();
        });
        li.append(remove);
      }
      return li;
    }));
  }

  function selected() {
    return project.clips.find(clip => clip.id === selection);
  }

  function drawInspector() {
    const clip = selected();
    form.hidden = !clip;
    $("no-selection").hidden = !!clip;
    $("split").disabled = !clip;
    if (!clip) return;
    const list = clip.kind === "audio" ? project.audio : project.video;
    form.elements.track.replaceChildren(...list.map(track => new Option(trackLabel(track), track)));
    $("clip-name").textContent = clip.kind === "title" ? clip.text : assets.find(asset => asset.id === clip.asset)?.name;
    $("visual-settings").hidden = clip.kind === "audio";
    $("motion-settings").hidden = clip.kind === "audio";
    $("title-settings").hidden = clip.kind !== "title";
    $("sound-settings").hidden = ["image", "gif", "title"].includes(clip.kind);
    for (const input of form.elements) {
      if (!input.name) continue;
      if (input.type === "checkbox") input.checked = !!clip[input.name];
      else input.value = typeof clip[input.name] === "number" ? seconds(clip[input.name]) : clip[input.name];
    }
    drawKeys(clip);
  }

  function drawKeys(clip) {
    $("keyframe-list").replaceChildren(...clip.keys.filter(key => key.at >= clip.in && key.at <= clip.out).map(key => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "secondary";
      const time = clip.start + (key.at - clip.in) / clip.speed;
      button.dataset.keyAt = time;
      button.textContent = "◆ " + time.toLocaleString("nl-NL", { maximumFractionDigits: 2 }) + " s";
      button.title = "X " + key.x + "% · Y " + key.y + "% · dekking " + key.opacity + "%";
      button.addEventListener("click", () => {
        scrub(time);
        form.elements.x.value = key.x;
        form.elements.y.value = key.y;
        form.elements.opacity.value = key.opacity;
        $("key-easing").value = key.ease;
      });
      return button;
    }));
    syncKeyMarkers();
  }

  function syncKeyMarkers() {
    const clip = selected();
    if (!clip || clip.kind === "audio") return;
    let active = false;
    for (const key of $("keyframe-list").children) {
      const here = Math.abs(Number(key.dataset.keyAt) - position) < .5 / project.fps;
      key.setAttribute("aria-pressed", String(here));
      active ||= here;
    }
    $("keyframe-remove").disabled = !active;
  }

  function trackWidth() {
    const scroll = $("timeline-scroll");
    const label = scroll.clientWidth < 480 ? 88 : 106;
    const end = Math.min(MAX_SECONDS, Math.max(10, Math.ceil(timelineLength(project) + 2)));
    return Math.max(scroll.clientWidth - label - 2, end * scale);
  }

  function drawTracks() {
    const offset = $("timeline-scroll").scrollLeft;
    const content = $("timeline-content");
    const width = trackWidth();
    content.style.width = "calc(var(--track-label) + " + width + "px)";
    content.style.setProperty("--second", scale + "px");
    const step = scale < 54 ? 5 : scale > 260 ? .25 : 1;
    const ticks = [];
    for (let second = 0; second * scale < width; second += step) {
      const tick = document.createElement("span");
      tick.className = "tick";
      tick.style.left = second * scale + "px";
      tick.textContent = second.toLocaleString("nl-NL") + "s";
      ticks.push(tick);
    }
    $("ruler").replaceChildren(...ticks);
    const layers = [...project.video].reverse().concat(project.audio);
    $("tracks").replaceChildren(...layers.map(track => {
      const row = document.createElement("div");
      const name = document.createElement("div");
      const label = document.createElement("span");
      const mute = document.createElement("button");
      const lane = document.createElement("div");
      const isAudio = track[0] === "a";
      row.className = "track-row";
      name.className = "track-name";
      lane.className = "lane";
      lane.dataset.kind = isAudio ? "audio" : "video";
      label.textContent = trackLabel(track);
      mute.type = "button";
      mute.textContent = project.muted[track] ? "Uit" : "M";
      mute.title = "Dempen";
      mute.setAttribute("aria-label", "Geluid dempen op " + trackLabel(track));
      mute.setAttribute("aria-pressed", String(!!project.muted[track]));
      mute.addEventListener("click", () => {
        const next = copy(project);
        next.muted[track] = !next.muted[track];
        update(next);
      });
      name.append(label, mute);
      for (const clip of project.clips.filter(item => item.track === track)) lane.append(clipButton(clip));
      row.append(name, lane);
      return row;
    }));
    $("timeline-scroll").scrollLeft = offset;
  }

  function clipButton(clip) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "clip clip-" + clip.kind;
    button.style.left = clip.start * scale + "px";
    button.style.width = Math.max(5, lengthOf(clip) * scale) + "px";
    button.textContent = clip.kind === "title" ? clip.text : assets.find(asset => asset.id === clip.asset)?.name;
    button.title = button.textContent + " · Sleep om te verplaatsen of sleep een rand om te trimmen";
    button.setAttribute("aria-pressed", String(clip.id === selection));
    button.dataset.clip = clip.id;
    for (const key of clip.keys.filter(key => key.at >= clip.in && key.at <= clip.out)) {
      const marker = document.createElement("span");
      marker.className = "clip-keyframe";
      marker.setAttribute("aria-hidden", "true");
      marker.style.left = (key.at - clip.in) / (clip.out - clip.in) * 100 + "%";
      button.append(marker);
    }
    button.addEventListener("click", () => {
      selection = clip.id;
      drawInspector();
      for (const item of $("tracks").querySelectorAll(".clip")) item.setAttribute("aria-pressed", String(item.dataset.clip === selection));
    });
    function edgeAt(clientX) {
      const bounds = button.getBoundingClientRect();
      if (bounds.width < 23) return "";
      if (clientX - bounds.left <= 7) return "left";
      if (bounds.right - clientX <= 7) return "right";
      return "";
    }
    button.addEventListener("pointermove", event => {
      if (!button.hasPointerCapture(event.pointerId)) button.style.cursor = edgeAt(event.clientX) ? "ew-resize" : "grab";
    });
    button.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      const start = event.clientX;
      const edge = edgeAt(start);
      const sourceEnd = assets.find(asset => asset.id === clip.asset)?.duration ?? MAX_SECONDS;
      const snap = value => Math.round(value * project.fps) / project.fps;
      let next = { ...clip };
      let dragged = false;
      button.setPointerCapture(event.pointerId);
      const move = event => {
        if (Math.abs(event.clientX - start) < 4 && !dragged) return;
        dragged = true;
        const change = (event.clientX - start) / scale;
        if (edge === "left") {
          next.start = clamp(snap(clip.start + change), Math.max(0, clip.start - clip.in / clip.speed),
            Math.max(clip.start, clipEnd(clip) - 1 / project.fps));
          next.in = clip.in + (next.start - clip.start) * clip.speed;
        } else if (edge === "right") {
          const end = clamp(snap(clipEnd(clip) + change), Math.min(clipEnd(clip), clip.start + 1 / project.fps),
            Math.min(MAX_SECONDS, clip.start + (sourceEnd - clip.in) / clip.speed));
          next.out = clamp(clip.in + (end - clip.start) * clip.speed, clip.in + .01, sourceEnd);
        } else {
          next.start = clamp(snap(clip.start + change), 0, MAX_SECONDS - lengthOf(clip));
        }
        button.style.left = next.start * scale + "px";
        button.style.width = Math.max(5, lengthOf(next) * scale) + "px";
      };
      const complete = event => {
        button.removeEventListener("pointermove", move);
        button.removeEventListener("pointerup", complete);
        button.removeEventListener("pointercancel", complete);
        if (!dragged) return;
        if (event.type === "pointercancel") { drawTracks(); return; }
        selection = clip.id;
        const state = { ...project, clips: project.clips.map(item => item.id === clip.id ? next : item) };
        protect(() => update(state), drawTracks);
      };
      button.addEventListener("pointermove", move);
      button.addEventListener("pointerup", complete);
      button.addEventListener("pointercancel", complete);
    });
    return button;
  }

  function updatePosition() {
    $("playhead").style.left = "calc(var(--track-label) + " + position * scale + "px)";
    const frame = Math.floor(position * project.fps + .00001);
    const whole = Math.floor(frame / project.fps);
    $("timecode").value = [Math.floor(whole / 60), whole % 60, frame % project.fps].map(n => String(n).padStart(2, "0")).join(":");
    monitor.paint(position, !!playback);
    syncKeyMarkers();
  }

  function refresh() {
    $("canvas-size").value = project.size;
    $("timeline-fps").value = project.fps;
    $("fade-out").value = project.fade;
    $("undo").disabled = !history.length;
    $("add-video").disabled = project.video.length >= MAX_LAYERS;
    $("add-audio").disabled = project.audio.length >= MAX_LAYERS;
    drawTracks(); drawBin(); drawInspector(); updatePosition();
  }

  function stop() {
    cancelAnimationFrame(playback);
    playback = 0;
    $("play").textContent = "Afspelen";
    updatePosition();
  }

  function step(now) {
    const end = timelineLength(project);
    position = Math.min(end, anchorPosition + (now - anchorTime) / 1000);
    if (position >= end) { stop(); return; }
    playback = requestAnimationFrame(step);
    updatePosition();
  }

  function scrub(value) {
    if (playback) stop();
    position = clamp(value, 0, MAX_SECONDS);
    updatePosition();
  }

  function protect(action, rollback) {
    message("");
    return Promise.resolve().then(action).catch(error => {
      message(error.message || "Deze actie is mislukt.", true);
      rollback?.();
    });
  }

  function firstFree(list, at, duration) {
    for (const track of list) {
      if (!project.clips.some(clip => clip.track === track && at < clipEnd(clip) && clip.start < at + duration)) {
        return { track, start: at };
      }
    }
    const track = list[0];
    const end = Math.max(at, ...project.clips.filter(clip => clip.track === track).map(clipEnd));
    return { track, start: end };
  }

  function placeAsset(asset) {
    if (project.clips.length >= MAX_CLIPS) throw new Error("Je hebt het maximum van 36 clips bereikt.");
    const at = position >= MAX_SECONDS ? 0 : position;
    const duration = Math.min(asset.kind === "image" ? 3 : asset.duration, MAX_SECONDS - at, 60);
    const place = firstFree(asset.kind === "audio" ? project.audio : project.video, at, duration);
    const end = Math.min(duration, MAX_SECONDS - place.start);
    if (end < .02) throw new Error("Er is geen ruimte meer op deze laag. Verplaats de afspeelkop of voeg een laag toe.");
    const clip = { ...clipDefaults, ...place, out: end, id: newId(), asset: asset.id, kind: asset.kind };
    const next = copy(project);
    next.clips.push(clip);
    selection = clip.id;
    update(next);
    position = place.start;
    updatePosition();
  }

  function kindOf(file) {
    if (file.type === "image/gif" || /\.gif$/i.test(file.name)) return "gif";
    if (file.type.startsWith("image/") || /\.(png|jpe?g|webp|bmp)$/i.test(file.name)) return "image";
    if (file.type.startsWith("audio/") || /\.(aac|m4a|wav|mp3|flac|ogg|opus)$/i.test(file.name)) return "audio";
    return "video";
  }

  async function importAsset(file, place = true) {
    if (assets.length >= MAX_ASSETS) throw new Error("Dit project gebruikt al 24 bronbestanden.");
    if (assets.reduce((size, asset) => size + asset.blob.size, file.size) > MAX_BYTES || !file.size) {
      throw new Error("Dit project mag maximaal 75 MB bronmateriaal bevatten.");
    }
    const kind = kindOf(file);
    const inspected = await inspectAsset(file, kind);
    const asset = { id: newId(), blob: file, name: file.name || "Nieuw bestand", kind, ...inspected };
    assets.push(asset);
    drawBin(); changed();
    if (place) placeAsset(asset);
    return asset;
  }

  async function load(record) {
    safeAssets(record.assets);
    const next = normalize(record.project, record.assets);
    const nextAssets = [];
    try {
      for (const asset of record.assets) {
        const entry = { ...asset };
        if (asset.kind === "image" || asset.kind === "gif") Object.assign(entry, await inspectAsset(asset.blob, asset.kind));
        nextAssets.push(entry);
      }
    } catch (error) {
      for (const asset of nextAssets) releaseAsset(asset);
      throw error;
    }
    stop();
    monitor.dispose();
    for (const asset of assets) releaseAsset(asset);
    assets = nextAssets; project = next; selection = ""; position = 0; history.length = 0;
    refresh();
  }

  async function start() {
    if (deferred) return;
    deferred = true;
    refresh();
    try {
      const record = await storage("draft");
      if (record) {
        await load(record);
        $("save-status").textContent = "Concept hersteld";
      }
    } catch (error) {
      message("Automatisch herstel: " + error.message, true);
    } finally {
      restoring = false;
    }
    const handoff = await storage("handoff").catch(() => null);
    if (handoff) await protect(async () => {
      await importAsset(handoff);
      await storage("handoff", "delete");
    });
  }

  $("timeline-file").addEventListener("change", event => {
    const files = [...event.target.files];
    event.target.value = "";
    protect(async () => { for (const file of files) await importAsset(file); });
  });
  $("add-demo").addEventListener("click", () => protect(async () => {
    const response = await fetch("demo.mp4");
    if (!response.ok) throw new Error("De voorbeeldclip is niet bereikbaar.");
    await importAsset(new File([await response.blob()], "GK Motion · demo.mp4", { type: "video/mp4" }));
  }));
  $("add-title").addEventListener("click", () => protect(() => {
    const next = copy(project);
    const end = Math.max(.25, Math.min(3, MAX_SECONDS - position));
    const base = firstFree([...project.video].reverse(), position, end);
    const clip = { ...clipDefaults, ...base, y: 72, out: end, id: newId(), asset: "", kind: "title", text: "Mijn titel", animation: "fade" };
    next.clips.push(clip);
    selection = clip.id;
    update(next);
    form.elements.text.focus();
    form.elements.text.select();
  }));
  for (const kind of ["video", "audio"]) $(kind === "video" ? "add-video" : "add-audio").addEventListener("click", () => protect(() => {
    const next = copy(project);
    next[kind].push(kind[0] + (next[kind].length + 1));
    update(next);
  }));
  for (const [id, remove] of [["keyframe-add", false], ["keyframe-remove", true]]) {
    $(id).addEventListener("click", () => protect(() => {
      const next = copy(project);
      const clip = next.clips.find(item => item.id === selection);
      if (!clip || clip.kind === "audio" || position < clip.start || position > clipEnd(clip) + .00001) {
        throw new Error("Zet de afspeelkop binnen de geselecteerde beeldclip.");
      }
      const at = seconds(clamp(motion.clipTime(clip, position), clip.in, clip.out));
      const matched = clip.keys.findIndex(key => Math.abs(key.at - at) < .5 / project.fps * clip.speed);
      if (remove) {
        if (matched >= 0) clip.keys.splice(matched, 1);
      } else {
        const key = { at, x: Number(form.elements.x.value), y: Number(form.elements.y.value),
          opacity: Number(form.elements.opacity.value), ease: $("key-easing").value };
        if (matched >= 0) clip.keys[matched] = key;
        else {
          if (!clip.keys.length && at - clip.in > .002) clip.keys.push({ at: clip.in, x: clip.x,
            y: clip.y, opacity: clip.opacity, ease: key.ease });
          clip.keys.push(key);
        }
        clip.keys.sort((a, b) => a.at - b.at);
      }
      update(next);
    }));
  }
  $("delete-clip").addEventListener("click", () => protect(() => update({ ...project, clips: project.clips.filter(clip => clip.id !== selection) })));
  $("undo").addEventListener("click", () => {
    if (!history.length) return;
    project = history.pop(); refresh(); changed();
    message("Laatste wijziging teruggedraaid.");
  });
  $("split").addEventListener("click", () => protect(() => {
    const original = selected();
    if (!original) return;
    const split = original.in + (position - original.start) * original.speed;
    if (split <= original.in + .01 || split >= original.out - .01) throw new Error("Zet de afspeelkop binnen de geselecteerde clip.");
    const next = copy(project);
    const cut = next.clips.find(clip => clip.id === selection);
    const after = { ...cut, id: newId(), start: position, in: split };
    cut.out = split;
    next.clips.push(after);
    selection = after.id;
    update(next);
  }));
  $("play").addEventListener("click", () => {
    if (playback) { stop(); return; }
    const end = timelineLength(project);
    if (!end) { message("Zet eerst een clip op de tijdlijn.", true); return; }
    if (position >= end) position = 0;
    anchorTime = performance.now(); anchorPosition = position;
    $("play").textContent = "Pauzeren";
    playback = requestAnimationFrame(step);
    updatePosition();
  });
  $("previous-frame").addEventListener("click", () => scrub(position - 1 / project.fps));
  $("next-frame").addEventListener("click", () => scrub(position + 1 / project.fps));
  $("timeline-content").addEventListener("pointerdown", event => {
    if (event.target.closest("button, .track-name") || !event.target.closest(".lane")) return;
    const origin = event.target.closest(".lane").getBoundingClientRect().left;
    const seek = event => scrub(Math.round((event.clientX - origin) / scale * project.fps) / project.fps);
    const lane = event.target.closest(".lane");
    lane.setPointerCapture(event.pointerId);
    seek(event);
    lane.addEventListener("pointermove", seek);
    const clear = () => lane.removeEventListener("pointermove", seek);
    lane.addEventListener("pointerup", clear, { once: true });
    lane.addEventListener("pointercancel", clear, { once: true });
  });
  $("timeline-zoom").addEventListener("input", event => {
    scale = Number(event.target.value);
    drawTracks(); updatePosition();
    const scroll = $("timeline-scroll");
    if (position * scale > scroll.scrollLeft + scroll.clientWidth - 120) {
      scroll.scrollLeft = position * scale - scroll.clientWidth / 2;
    }
  });
  new ResizeObserver(() => { if ($("mode-montage").hidden) return; drawTracks(); updatePosition(); }).observe($("timeline-scroll"));
  $("timeline-scroll").addEventListener("keydown", event => {
    if (event.target.closest("button")) return;
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    scrub(position + (event.key === "ArrowRight" ? 1 : -1) / project.fps);
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    protect(() => {
      const next = copy(project);
      const clip = next.clips.find(item => item.id === selection);
      for (const input of form.elements) if (input.name) {
        clip[input.name] = input.type === "checkbox" ? input.checked : input.type === "number" ? Number(input.value) : input.value;
      }
      update(next);
    }, drawInspector);
  });
  for (const [id, key, read] of [["canvas-size", "size", String], ["timeline-fps", "fps", Number], ["fade-out", "fade", Number]]) {
    $(id).addEventListener("change", event => protect(() => update({ ...project, [key]: read(event.target.value) }), refresh));
  }
  $("save-project").addEventListener("click", () => protect(() => {
    saveLocal(packProject(project, storedAssets()), "GK Motion project.gkmotion");
    persist();
    message("Project met alle media opgeslagen. Open dit bestand om later verder te werken.");
  }));
  $("open-project").addEventListener("click", () => $("project-file").click());
  $("project-file").addEventListener("change", event => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    protect(async () => {
      await load(await unpackProject(file, MAX_BYTES));
      persist();
      message("Project en bronmateriaal geopend.");
    });
  });
  window.addEventListener("pagehide", persist);
  document.addEventListener("visibilitychange", () => { if (document.hidden) persist(); });

  $("timeline-export").addEventListener("click", () => {
    if (exportController) { exportController.abort(); return; }
    protect(async () => {
      const duration = timelineLength(project);
      if (!duration) throw new Error("Zet eerst een clip op de tijdlijn.");
      stop();
      persist();
      const state = copy(project);
      const format = $("timeline-format").value.toLowerCase();
      const [width, height] = state.size.split("x").map(Number);
      if (format === "gif" && width * height * duration * state.fps > 850_000_000) {
        throw new Error("Deze GIF-export is groot. Kies een kleinere resolutie of kortere tijdlijn.");
      }
      exportController = new AbortController();
      $("timeline-export").textContent = "Stop export";
      $("timeline-download").hidden = true;
      try {
        const order = [...state.video, ...state.audio];
        const clips = state.clips.sort((a, b) => order.indexOf(a.track) - order.indexOf(b.track));
        const files = storedAssets().filter(asset => clips.some(clip => clip.asset === asset.id));
        for (const clip of clips) {
          clip.mute = clip.mute || state.muted[clip.track];
          if (clip.kind !== "title") continue;
          clip.asset = clip.id;
          files.push({ id: clip.id, kind: "title", blob: await canvasBlob(titleCanvas(clip.text, width, height)) });
        }
        const blob = await renderJob({ type: "timeline", format, clips, files,
          project: { width, height, fps: state.fps, seconds: duration, fade: Math.min(duration, state.fade) } },
        messageText => message(messageText), exportController.signal);
        linkExport($("timeline-download"), blob, "GK Motion montage." + format);
        window.gkCountUsage?.("timeline");
        message("Export gereed · " + (blob.size / 1000).toLocaleString("nl-NL", { maximumFractionDigits: 0 }) + " KB");
      } finally {
        exportController = undefined;
        $("timeline-export").textContent = "Exporteer tijdlijn ↓";
      }
    });
  });
  return { start, stop, refresh, importAsset: file => protect(() => importAsset(file)) };
}
