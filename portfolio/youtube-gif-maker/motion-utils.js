export const byId = (id) => document.getElementById(id);
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const newId = () => crypto.randomUUID();
export const delay = (ms = 0) => new Promise(resolve => setTimeout(resolve, ms));
export const canvasBlob = (canvas, type = "image/png", quality = .92) => new Promise((resolve, reject) =>
  canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Het beeld kon niet worden geëxporteerd.")), type, quality));

export function notify(target, message, error = false) {
  target.textContent = message;
  target.classList.toggle("is-error", error);
}

export function linkExport(anchor, blob, name) {
  if (anchor.dataset.blob) URL.revokeObjectURL(anchor.dataset.blob);
  const url = URL.createObjectURL(blob);
  anchor.href = url;
  anchor.dataset.blob = url;
  anchor.download = name;
  anchor.hidden = false;
}

export function saveLocal(blob, name) {
  const anchor = document.createElement("a");
  linkExport(anchor, blob, name);
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(anchor.dataset.blob), 30_000);
}

export function renderJob(data, status, signal) {
  return new Promise((resolve, reject) => {
    const worker = new Worker("motion-worker.js");
    const abort = () => finish(new Error("Export gestopt."));
    const deadline = setTimeout(() => finish(new Error("De export duurde te lang. Probeer minder lagen, een korter fragment of een lagere resolutie.")), 300_000);
    function finish(error, blob) {
      worker.terminate();
      clearTimeout(deadline);
      signal?.removeEventListener("abort", abort);
      if (error) reject(error);
      else resolve(blob);
    }
    if (signal?.aborted) return abort();
    signal?.addEventListener("abort", abort, { once: true });
    worker.onerror = () => finish(new Error("De video-engine stopte. Probeer een korter fragment of een lagere resolutie."));
    worker.onmessage = ({ data: result }) => {
      if (result.progress) status?.(result.progress);
      else if (result.error) finish(new Error(result.error));
      else finish(null, new Blob([result.output], { type: result.mime }));
    };
    worker.postMessage(data);
  });
}

export function waitMedia(media, event, timeout = 8000) {
  return new Promise((resolve, reject) => {
    let alarm = setTimeout(bad, timeout);
    function clear() {
      clearTimeout(alarm);
      media.removeEventListener(event, done);
      media.removeEventListener("error", bad);
    }
    function bad() { clear(); reject(new Error("Deze browser kan dit mediabestand niet lezen. Converteer het eerst naar MP4, WebM, MP3 of PNG.")); }
    function done() { clear(); resolve(); }
    media.addEventListener(event, done, { once: true });
    media.addEventListener("error", bad, { once: true });
  });
}

export async function mediaAt(video, time) {
  const target = clamp(time, 0, Math.max(0, video.duration - .001));
  if (Math.abs(video.currentTime - target) < .001 && video.readyState >= 2 && !video.seeking) return;
  const waiting = waitMedia(video, "seeked");
  video.currentTime = target;
  await waiting;
}

let decoder;
export async function animatedGif(blob, maxPixels = 5_000_000) {
  const buffer = await blob.arrayBuffer();
  const header = new DataView(buffer);
  if (header.byteLength < 13 || header.getUint32(0) !== 0x47494638) throw new Error("Dit bestand is geen leesbare GIF.");
  const width = header.getUint16(6, true);
  const height = header.getUint16(8, true);
  if (!width || !height || width * height > maxPixels) throw new Error("Deze GIF heeft een te hoge resolutie.");
  decoder ??= import("https://cdn.jsdelivr.net/npm/gifuct-js@2.1.2/+esm").catch(error => {
    decoder = undefined;
    throw error;
  });
  const { parseGIF, decompressFrame } = await decoder;
  const parsed = parseGIF(buffer);
  const frames = parsed.frames.filter(frame => frame.image);
  if (frames.length * width * height > maxPixels * 4 || frames.length > 240) {
    throw new Error("Deze GIF heeft te veel grote frames. Gebruik een kortere of kleinere GIF.");
  }
  const screen = document.createElement("canvas");
  const patch = document.createElement("canvas");
  screen.width = width; screen.height = height;
  const ctx = screen.getContext("2d", { willReadFrequently: true });
  const results = [];
  let duration = 0;
  try {
    for (const raw of frames) {
      const frame = decompressFrame(raw, parsed.gct, true);
      const { left, top, width: w, height: h } = frame.dims;
      const previous = frame.disposalType === 3 ? ctx.getImageData(0, 0, width, height) : null;
      patch.width = w; patch.height = h;
      patch.getContext("2d").putImageData(new ImageData(frame.patch, w, h), 0, 0);
      ctx.drawImage(patch, left, top);
      duration += Math.max(.02, (frame.delay || 100) / 1000);
      results.push({ end: duration, bitmap: await createImageBitmap(screen) });
      if (frame.disposalType === 2) ctx.clearRect(left, top, w, h);
      if (previous) ctx.putImageData(previous, 0, 0);
    }
  } catch (error) {
    for (const frame of results) frame.bitmap.close();
    throw error;
  }
  if (!results.length) throw new Error("Deze GIF bevat geen leesbare frames.");
  return {
    duration,
    frame: time => results.find(item => item.end > time % duration)?.bitmap || results.at(-1).bitmap,
    close: () => { for (const frame of results) frame.bitmap.close(); },
  };
}

export async function makeFrames(frameCount, draw, onProgress) {
  const frames = [];
  let size = 0;
  for (let index = 0; index < frameCount; index++) {
    const frame = await draw(index);
    size += frame.size;
    if (size > 60_000_000) throw new Error("Deze animatie is te groot voor de browser. Kies een kortere duur.");
    frames.push(frame);
    if (index % 4 === 0) {
      onProgress?.("Frames verwerken · " + (index + 1) + " / " + frameCount);
      await delay();
    }
  }
  return frames;
}
