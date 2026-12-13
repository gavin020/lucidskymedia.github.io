import { buildPhotoLayers } from "./photo-layers.js";
import { byId as $, clamp, canvasBlob, notify, linkExport, renderJob, animatedGif, makeFrames, mediaAt, waitMedia } from "./motion-utils.js";

function canvas(width, height) {
  const result = document.createElement("canvas");
  result.width = width; result.height = height;
  return result;
}

function dimensions(width, height, limit) {
  const factor = Math.min(1, limit / Math.max(width, height));
  return [Math.max(2, Math.round(width * factor)), Math.max(2, Math.round(height * factor))];
}

function coordinates(event, element) {
  const bounds = element.getBoundingClientRect();
  return { x: clamp((event.clientX - bounds.left) / bounds.width, 0, .99999),
    y: clamp((event.clientY - bounds.top) / bounds.height, 0, .99999) };
}

function toolAction(id, status, action) {
  const button = $(id);
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      await action();
    } catch (error) {
      notify($(status), error.message || "Deze actie is mislukt.", true);
    } finally { button.disabled = false; }
  });
}

function whenFile(id, status, callback) {
  $(id).addEventListener("change", async event => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 75_000_000) {
      notify($(status), "Kies een bestand van maximaal 75 MB.", true);
      return;
    }
    try { await callback(file); } catch (error) { notify($(status), error.message, true); }
  });
}

export function buildPhoto() {
  const target = $("photo-canvas");
  const controls = ["photo-light", "photo-contrast", "photo-saturation"];
  const status = (text, error = false) => notify($("photo-status"), text, error);
  const ctx = target.getContext("2d");
  let original;
  let source;
  let start;
  let crop;
  const layers = buildPhotoLayers(target, redraw, status, () => !!source);

  function redraw(outline = true) {
    ctx.clearRect(0, 0, target.width, target.height);
    if (!source) return;
    if ("filter" in ctx) {
      ctx.filter = ["brightness", "contrast", "saturate"].map((item, index) =>
        item + "(" + Number($(controls[index]).value) / 100 + ")").join(" ");
    }
    ctx.drawImage(source, 0, 0);
    if ("filter" in ctx) ctx.filter = "none";
    else {
      const light = Number($(controls[0]).value) / 100;
      const contrast = Number($(controls[1]).value) / 100;
      const saturation = Number($(controls[2]).value) / 100;
      if (light !== 1 || contrast !== 1 || saturation !== 1) {
        const image = ctx.getImageData(0, 0, target.width, target.height);
        for (let i = 0; i < image.data.length; i += 4) {
          const gray = image.data[i] * .2126 + image.data[i + 1] * .7152 + image.data[i + 2] * .0722;
          for (let channel = 0; channel < 3; channel++) {
            image.data[i + channel] = ((gray + (image.data[i + channel] - gray) * saturation) * light - 128) * contrast + 128;
          }
        }
        ctx.putImageData(image, 0, 0);
      }
    }
    layers.composite(ctx);
    if (!crop || !outline) return;
    ctx.strokeStyle = "#dbfa4c";
    ctx.lineWidth = Math.max(2, target.width / 360);
    ctx.strokeRect(crop.x, crop.y, crop.w, crop.h);
  }

  function show(next) {
    source = next;
    crop = undefined;
    target.width = next.width; target.height = next.height;
    layers.sync();
    redraw();
    status(next.width + " × " + next.height + " px");
  }

  async function load(file) {
    const bitmap = await createImageBitmap(file);
    const [width, height] = dimensions(bitmap.width, bitmap.height, 3072);
    const next = canvas(width, height);
    next.getContext("2d").drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    original = next;
    layers.clear();
    $("photo-download").hidden = true;
    for (const id of controls) $(id).value = "100";
    show(next);
  }
  whenFile("photo-file", "photo-status", load);
  toolAction("photo-example", "photo-status", async () => {
    const response = await fetch("key-visual.webp");
    if (!response.ok) throw new Error("Voorbeeld niet bereikbaar.");
    await load(await response.blob());
  });
  toolAction("photo-reset", "photo-status", () => {
    if (!original) return;
    for (const id of controls) $(id).value = "100";
    show(original);
  });
  toolAction("photo-rotate", "photo-status", () => {
    if (!source) throw new Error("Open eerst een afbeelding.");
    const rotated = canvas(source.height, source.width);
    const context = rotated.getContext("2d");
    context.translate(rotated.width, 0);
    context.rotate(Math.PI / 2);
    context.drawImage(source, 0, 0);
    show(rotated);
  });
  for (const id of controls) $(id).addEventListener("input", () => redraw());
  target.addEventListener("pointerdown", event => {
    if (!source) return;
    const point = coordinates(event, target);
    if (!layers.down(point)) start = point;
    target.setPointerCapture(event.pointerId);
  });
  target.addEventListener("pointermove", event => {
    const end = coordinates(event, target);
    if (!start) { layers.move(end); return; }
    crop = { x: Math.floor(Math.min(start.x, end.x) * target.width),
      y: Math.floor(Math.min(start.y, end.y) * target.height), w: Math.round(Math.abs(end.x - start.x) * target.width),
      h: Math.round(Math.abs(end.y - start.y) * target.height) };
    redraw();
  });
  for (const event of ["pointerup", "pointercancel"]) target.addEventListener(event, () => { start = undefined; layers.up(); });
  toolAction("photo-crop", "photo-status", () => {
    if (!crop || crop.w < 2 || crop.h < 2) throw new Error("Sleep eerst een uitsnedekader op de afbeelding.");
    const next = canvas(crop.w, crop.h);
    next.getContext("2d").drawImage(source, crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h);
    show(next);
  });
  toolAction("photo-export", "photo-status", async () => {
    if (!source) throw new Error("Open eerst een afbeelding.");
    const format = $("photo-format").value.toLowerCase();
    redraw(false);
    const still = await canvasBlob(target, ["png", "jpeg", "webp"].includes(format) ? "image/" + format : "image/png");
    redraw();
    const blob = ["png", "jpeg", "webp"].includes(format) ? still : await renderJob({ type: "photo", format, file: still }, status);
    if (blob.type !== "image/" + format && format === "webp") throw new Error("Deze browser ondersteunt geen WebP-uitvoer.");
    linkExport($("photo-download"), blob, "GK Motion afbeelding." + format);
    window.gkCountUsage?.("photo");
    status("Afbeelding klaar · " + target.width + " × " + target.height + " px");
  });
}

const MODELS = {
  person: "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter_landscape/float16/1/selfie_segmenter_landscape.tflite",
  object: "https://storage.googleapis.com/mediapipe-models/interactive_segmenter/magic_touch/float32/1/magic_touch.tflite",
};
const VISION = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21";
let models;
let activeModel;

async function getModel(method) {
  models ??= import(VISION + "/vision_bundle.mjs").then(async sdk => ({
    sdk, files: await sdk.FilesetResolver.forVisionTasks(VISION + "/wasm"),
  })).catch(error => { models = undefined; throw error; });
  if (activeModel?.method === method) return activeModel.model;
  if (activeModel) { activeModel.model.close(); activeModel = undefined; }
  const { sdk, files } = await models;
  const options = { baseOptions: { modelAssetPath: MODELS[method], delegate: "CPU" },
    outputCategoryMask: false, outputConfidenceMasks: true };
  const model = method === "object" ? await sdk.InteractiveSegmenter.createFromOptions(files, options) :
    await sdk.ImageSegmenter.createFromOptions(files, { ...options, runningMode: "IMAGE" });
  activeModel = { method, model };
  return model;
}

function alphaMask(mask, target, soft = true, invert = false) {
  if (!mask) throw new Error("Het model heeft geen masker teruggegeven.");
  const output = canvas(mask.width, mask.height);
  const context = output.getContext("2d");
  const pixels = context.createImageData(mask.width, mask.height);
  const values = mask.getAsFloat32Array();
  for (let index = 0; index < values.length; index++) {
    const confidence = invert ? 1 - values[index] : values[index];
    pixels.data[index * 4 + 3] = soft ? clamp((confidence - .35) / .4, 0, 1) * 255 : (confidence > .5 ? 255 : 0);
  }
  context.putImageData(pixels, 0, 0);
  const view = target.getContext("2d");
  view.globalCompositeOperation = "destination-in";
  view.drawImage(output, 0, 0, target.width, target.height);
  view.globalCompositeOperation = "source-over";
}

function colorKey(target, hex, tolerance) {
  const rgb = hex.slice(1).match(/../g).map(number => Number.parseInt(number, 16));
  const ctx = target.getContext("2d");
  const image = ctx.getImageData(0, 0, target.width, target.height);
  const alphaDistance = (red, green, blue) => Math.hypot(red - rgb[0], green - rgb[1], blue - rgb[2]);
  for (let index = 0; index < image.data.length; index += 4) {
    const dist = alphaDistance(image.data[index], image.data[index + 1], image.data[index + 2]);
    image.data[index + 3] *= clamp((dist - tolerance + 12) / 24, 0, 1);
  }
  ctx.putImageData(image, 0, 0);
}

function silhouette(source) {
  const size = dimensions(source.width, source.height, 240);
  const rough = canvas(...size);
  const ctx = rough.getContext("2d");
  ctx.drawImage(source, 0, 0, ...size);
  const image = ctx.getImageData(0, 0, ...size).data;
  const segments = [];
  for (let y = 0; y < size[1]; y++) {
    let run = -1;
    for (let x = 0; x <= size[0]; x++) {
      const solid = x < size[0] && image[(y * size[0] + x) * 4 + 3] > 127;
      if (solid && run < 0) run = x;
      if (!solid && run >= 0) {
        segments.push("M" + run + "," + y + "h" + (x - run) + "v1H" + run + "z");
        run = -1;
      }
    }
  }
  if (!segments.length) throw new Error("Het masker heeft geen zichtbaar onderwerp om te traceren.");
  return new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="' + source.width + '" height="' + source.height +
    '" viewBox="0 0 ' + size.join(" ") + '"><path fill="#111" d="' + segments.join("") + '"/></svg>'], { type: "image/svg+xml" });
}

export function buildCutout(insert) {
  const target = $("cutout-canvas");
  const status = (text, error = false) => notify($("cutout-status"), text, error);
  let media;
  let sourceURL;
  let video = false;
  let point;
  let readyMask = false;
  let working = false;
  let exported;
  let filename;

  async function load(file) {
    if (working) return;
    const isVideo = file.type.startsWith("video/") || /\.(mp4|mov|webm|m4v)$/i.test(file.name);
    let next;
    let url;
    try {
      if (isVideo) {
        next = document.createElement("video");
        next.preload = "auto";
        next.muted = true; next.playsInline = true;
        url = URL.createObjectURL(file);
        const waiting = waitMedia(next, "loadeddata");
        next.src = url;
        await waiting;
        if (!Number.isFinite(next.duration)) throw new Error("Gebruik een videobestand met een vaste speelduur.");
      } else next = await createImageBitmap(file);
    } catch (error) {
      if (url) URL.revokeObjectURL(url);
      throw error;
    }
    if (sourceURL) URL.revokeObjectURL(sourceURL);
    if (video && media) { media.pause(); media.removeAttribute("src"); media.load(); }
    else media?.close();
    media = next;
    video = isVideo;
    sourceURL = url;
    point = undefined;
    readyMask = false;
    exported = undefined;
    $("cutout-download").hidden = true;
    $("cutout-timeline").hidden = true;
    $("cutout-time").hidden = !video;
    $("cutout-start").value = "0";
    if (video) $("cutout-duration").value = String(Math.min(3, Math.floor(media.duration * 100) / 100));
    const format = $("cutout-format");
    for (const option of format.options) option.hidden = video !== ["GIF", "WebM"].includes(option.value);
    format.value = video ? "GIF" : "PNG";
    $("cutout-method").querySelector('[value="object"]').disabled = video;
    if (video && $("cutout-method").value === "object") $("cutout-method").value = "person";
    methodChanged();
    showOriginal();
  }

  function showOriginal() {
    if (!media) return;
    [target.width, target.height] = dimensions(media.videoWidth || media.width, media.videoHeight || media.height, video ? 640 : 1536);
    target.getContext("2d").drawImage(media, 0, 0, target.width, target.height);
    readyMask = false;
  }

  function methodChanged() {
    const method = $("cutout-method").value;
    $("key-color").hidden = method !== "key";
    $("cutout-help").textContent = method === "object" ? "Klik op het lichtste deel of midden van het object. Het model bepaalt de omtrek." :
      method === "key" ? "Kies de achtergrondkleur en pas de tolerantie aan. Dit werkt het best bij een egale achtergrond." :
        "De herkenning draait op je apparaat. De eerste keer wordt het model geladen.";
    if (media) showOriginal();
  }

  async function prep(method) {
    if (!media) throw new Error("Open eerst een foto of korte video.");
    if (method === "key") return null;
    if (method === "object" && (video || !point)) throw new Error("Klik eerst op het object in een foto.");
    status("Uitsnijmodel laden…");
    try { return await getModel(method); } catch {
      throw new Error("Het uitsnijmodel kon niet laden. Controleer je internetverbinding of gebruik Kleur verwijderen.");
    }
  }

  function process(method, model) {
    const ctx = target.getContext("2d");
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.drawImage(media, 0, 0, target.width, target.height);
    if (method === "key") colorKey(target, $("chroma-color").value, Number($("tolerance").value));
    else if (method === "person") {
      model.segment(target, result => {
        const masks = result.confidenceMasks;
        alphaMask(masks?.[1] || masks?.[0], target);
      });
    } else {
      model.segment(target, { keypoint: point }, result => {
        const masks = result.confidenceMasks;
        alphaMask(masks?.[1] || masks?.[0], target);
      });
    }
    readyMask = true;
  }

  function range() {
    const start = Number($("cutout-start").value);
    const duration = Number($("cutout-duration").value);
    if (start < 0 || !Number.isFinite(start) || !(duration >= .25 && duration <= 5) || start + duration > media.duration + .028) {
      throw new Error("Kies een fragment van 0,25 tot 5 seconden binnen de video.");
    }
    return { start, duration };
  }

  async function tryPreview() {
    if (working) return;
    working = true;
    try {
      const method = $("cutout-method").value;
      const model = await prep(method);
      if (video) await mediaAt(media, range().start);
      process(method, model);
      status("Maskervoorbeeld klaar.");
    } finally { working = false; }
  }

  whenFile("cutout-file", "cutout-status", load);
  $("cutout-method").addEventListener("change", methodChanged);
  for (const id of ["chroma-color", "tolerance", "cutout-start"]) $(id).addEventListener("change", () => { readyMask = false; });
  target.addEventListener("click", event => {
    if ($("cutout-method").value !== "object" || working || !media || video) return;
    point = coordinates(event, target);
    tryPreview().catch(error => status(error.message, true));
  });
  toolAction("cutout-preview", "cutout-status", tryPreview);
  toolAction("cutout-export", "cutout-status", async () => {
    if (working) return;
    working = true;
    try {
      const method = $("cutout-method").value;
      const model = await prep(method);
      const format = $("cutout-format").value.toLowerCase();
      let blob;
      if (!video) {
        if (!readyMask) process(method, model);
        blob = format === "svg" ? silhouette(target) : await canvasBlob(target);
      } else {
        const { start, duration } = range();
        const fps = 12;
        const frames = await makeFrames(Math.ceil(duration * fps), async index => {
          await mediaAt(media, start + index / fps);
          process(method, model);
          return canvasBlob(target);
        }, status);
        blob = await renderJob({ type: "frames", format, fps, frames }, status);
      }
      exported = blob;
      filename = "GK Motion uitsnede." + format;
      linkExport($("cutout-download"), blob, filename);
      $("cutout-timeline").hidden = format === "svg";
      window.gkCountUsage?.("cutout");
      status("Uitgesneden bestand klaar.");
    } finally { working = false; }
  });
  $("cutout-timeline").addEventListener("click", () => {
    if (exported) insert(new File([exported], filename, { type: exported.type }));
  });
}

function seed(index) {
  const x = Math.sin(index * 127.1 + 8.21) * 43758.5453;
  return x - Math.floor(x);
}

export function buildParticles(insert) {
  const target = $("particle-canvas");
  const ctx = target.getContext("2d");
  const status = (text, error = false) => notify($("particle-status"), text, error);
  let location = [.5, .65];
  let animation = 0;
  let zero = 0;
  let time = 0;
  let running = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let sprite;
  let gif;
  let saved;
  let savedName;
  let exporting = false;
  $("particle-play").textContent = running ? "Pauzeer" : "Afspelen";

  function paint(time, context = ctx) {
    const value = id => Number($("particle-" + id).value);
    const duration = clamp(value("duration") || 3, 1, 5);
    const count = value("count");
    const spread = value("spread") * Math.PI / 180;
    const direction = value("angle") * Math.PI / 180;
    const width = context.canvas.width;
    const height = context.canvas.height;
    context.clearRect(0, 0, width, height);
    context.fillStyle = $("particle-color").value;
    for (let index = 0; index < count; index++) {
      const base = index * 6;
      const lifetime = duration * (.5 + .5 * seed(base + 3));
      const age = (time + seed(base + 4) * duration) % duration;
      if (age >= lifetime) continue;
      const angle = direction + (seed(base) - .5) * spread;
      const velocity = value("speed") * (.3 + seed(base + 1));
      const x = width * location[0] + Math.cos(angle) * velocity * age;
      const y = height * location[1] + Math.sin(angle) * velocity * age + .5 * value("gravity") * age * age;
      const size = value("size") * (.3 + seed(base + 2));
      const alpha = clamp(Math.min(age * 8, (lifetime - age) * 2.7), 0, 1);
      const image = gif ? gif.frame(age) : sprite;
      if (image) {
        const factor = size / Math.max(image.width, image.height);
        const w = image.width * factor;
        const h = image.height * factor;
        context.globalAlpha = alpha;
        context.drawImage(image, x - w / 2, y - h / 2, w, h);
      } else {
        context.globalAlpha = alpha;
        context.beginPath();
        context.arc(x, y, size * .29, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.globalAlpha = 1;
  }

  function loop(now) {
    time = (now - zero) / 1000;
    paint(time);
    animation = requestAnimationFrame(loop);
  }

  function enter() {
    if (!animation && running) {
      zero = performance.now() - time * 1000;
      animation = requestAnimationFrame(loop);
    }
    paint(time);
  }

  function leave() { cancelAnimationFrame(animation); animation = 0; }

  whenFile("particle-file", "particle-status", async file => {
    const isGif = file.type === "image/gif" || /\.gif$/i.test(file.name);
    let nextGif;
    let nextSprite;
    if (isGif) nextGif = await animatedGif(file, 1_500_000);
    else {
      nextSprite = await createImageBitmap(file);
      if (nextSprite.width * nextSprite.height > 4_000_000) {
        nextSprite.close();
        throw new Error("Kies een PNG van maximaal 4 megapixels.");
      }
    }
    sprite?.close();
    gif?.close();
    sprite = nextSprite;
    gif = nextGif;
    paint(time);
    status("Particle ingesteld op " + file.name + ".");
  });
  $("particle-play").addEventListener("click", () => {
    running = !running;
    $("particle-play").textContent = running ? "Pauzeer" : "Afspelen";
    if (running) enter();
    else leave();
  });
  $("particle-restart").addEventListener("click", () => {
    time = 0; zero = performance.now(); paint(0);
  });
  target.addEventListener("click", event => {
    const point = coordinates(event, target);
    location = [point.x, point.y];
    paint(time);
  });
  for (const field of $("mode-particles").querySelectorAll('input:not([type="file"])')) {
    field.addEventListener("input", () => { if (!running) paint(time); });
  }
  toolAction("particle-export", "particle-status", async () => {
    if (exporting) return;
    exporting = true;
    const format = $("particle-format").value.toLowerCase();
    try {
      if (format === "png") saved = await canvasBlob(target);
      else {
        const output = canvas(640, 360);
        const context = output.getContext("2d");
        const fps = 15;
        const duration = clamp(Number($("particle-duration").value) || 3, 1, 5);
        const frames = await makeFrames(Math.ceil(duration * fps), index => { paint(index / fps, context); return canvasBlob(output); }, status);
        saved = await renderJob({ type: "frames", format, fps, frames }, status);
      }
      savedName = "GK Motion particles." + format;
      linkExport($("particle-download"), saved, savedName);
      $("particle-timeline").hidden = false;
      window.gkCountUsage?.("particles");
      status("Particle-export gereed.");
    } finally { exporting = false; }
  });
  $("particle-timeline").addEventListener("click", () => {
    if (saved) insert(new File([saved], savedName, { type: saved.type }));
  });
  return { enter, leave };
}
