import "./motion-keyframes.js";
import { animatedGif, clamp, waitMedia } from "./motion-utils.js";

export function lengthOf(clip) {
  return (clip.out - clip.in) / clip.speed;
}

export function clipEnd(clip) {
  return clip.start + lengthOf(clip);
}

export function timelineLength(project) {
  return project.clips.reduce((end, clip) => Math.max(end, clipEnd(clip)), 0);
}

export function paintTitle(context, text, width, height) {
  const size = Math.round(width * .059);
  context.save();
  context.font = "750 " + size + "px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#ffffff";
  context.shadowColor = "#000b";
  context.shadowBlur = Math.max(3, size * .15);
  context.fillText(text, width / 2, height / 2, width * .88);
  context.restore();
}

export function titleCanvas(text, width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paintTitle(canvas.getContext("2d"), text, width, height);
  return canvas;
}

export async function inspectAsset(blob, kind) {
  if (kind === "image") {
    const bitmap = await createImageBitmap(blob);
    if (bitmap.width * bitmap.height > 15_000_000) {
      bitmap.close();
      throw new Error("Dit beeld is te groot. Gebruik een afbeelding van maximaal 15 megapixels.");
    }
    return { duration: 60, bitmap };
  }
  if (kind === "gif") {
    const gif = await animatedGif(blob);
    return { duration: gif.duration, gif };
  }
  const url = URL.createObjectURL(blob);
  const media = document.createElement(kind);
  const loaded = waitMedia(media, "loadedmetadata");
  media.preload = "metadata";
  media.src = url;
  try {
    await loaded;
    if (!Number.isFinite(media.duration) || !media.duration) throw new Error("De lengte van dit bestand kon niet worden bepaald.");
    if (kind === "video" && media.videoWidth * media.videoHeight > 8_350_000) {
      throw new Error("Converteer deze bron eerst naar maximaal 4K. Dan blijft de tijdlijn lichter.");
    }
    return { duration: media.duration };
  } finally {
    media.removeAttribute("src");
    media.load();
    URL.revokeObjectURL(url);
  }
}

export function releaseAsset(asset) {
  asset.bitmap?.close();
  asset.gif?.close();
  if (asset.url) URL.revokeObjectURL(asset.url);
}

function activeClips(project, time) {
  const trackOrder = [...project.video, ...project.audio];
  return project.clips.filter(clip => time >= clip.start && time < clipEnd(clip) + .00001)
    .sort((a, b) => trackOrder.indexOf(a.track) - trackOrder.indexOf(b.track));
}

export function createMonitor(canvas, project, assets) {
  const context = canvas.getContext("2d");
  let play = false;
  let time = 0;
  let queued = 0;
  const players = new Map();

  function mediaFor(asset, clip) {
    if (!players.has(clip.id)) {
      const media = document.createElement(asset.kind);
      media.preload = "auto";
      media.playsInline = true;
      media.src = asset.url ||= URL.createObjectURL(asset.blob);
      media.addEventListener("seeked", queuedPaint);
      media.addEventListener("loadeddata", queuedPaint, { once: true });
      players.set(clip.id, media);
    }
    return players.get(clip.id);
  }

  function queuedPaint() {
    if (queued) return;
    queued = requestAnimationFrame(() => { queued = 0; paint(time, play); });
  }

  function discard(id, media) {
    media.pause();
    media.removeAttribute("src");
    media.load();
    players.delete(id);
  }

  function paint(position, playing = false) {
    time = position;
    play = playing;
    const projectValue = project();
    const [width, height] = projectValue.size.split("x").map(Number);
    const ratio = Math.min(1, 960 / Math.max(width, height));
    const w = Math.round(width * ratio);
    const h = Math.round(height * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    context.fillStyle = "#050505";
    context.fillRect(0, 0, w, h);
    const tracks = activeClips(projectValue, time);
    for (const [id, media] of players) {
      if (!tracks.some(clip => clip.id === id)) discard(id, media);
    }
    for (const clip of tracks) {
      const elapsed = time - clip.start;
      const inTime = clip.in + elapsed * clip.speed;
      const asset = assets().find(item => item.id === clip.asset);
      const muted = clip.mute || !!projectValue.muted[clip.track];
      let image;
      if (clip.kind === "title") image = titleCanvas(clip.text, w, h);
      else if (asset?.kind === "image") image = asset.bitmap;
      else if (asset?.kind === "gif") image = asset.gif?.frame(inTime);
      else if (asset) {
        const media = mediaFor(asset, clip);
        media.muted = muted || !playing;
        media.volume = clamp(clip.volume / 100, 0, 1);
        media.playbackRate = clip.speed;
        if (media.readyState && !media.seeking && Math.abs(media.currentTime - inTime) > (playing ? .16 : .002)) {
          media.currentTime = clamp(inTime, 0, Math.max(0, media.duration - .001));
        }
        if (playing && media.paused) media.play().catch(() => {});
        if (!playing && !media.paused) media.pause();
        if (asset.kind === "video" && media.readyState >= 2) image = media;
      }
      if (!image) continue;
      const iw = image.videoWidth || image.width;
      const ih = image.videoHeight || image.height;
      const scale = Math.min(w / iw, h / ih) * clip.scale / 100;
      const slide = clip.animation === "slide" ? 30 * Math.max(0, 1 - elapsed / .35) * ratio : 0;
      const motion = globalThis.GKKeyframes;
      const x = motion.value(clip.keys, "x", inTime, clip.x);
      const y = motion.value(clip.keys, "y", inTime, clip.y);
      const opacity = motion.value(clip.keys, "opacity", inTime, clip.opacity);
      const effect = { mono: "grayscale(1)", soft: "blur(2px)", punch: "contrast(1.24) saturate(1.25)" }[clip.effect];
      if (effect && "filter" in context) context.filter = effect;
      context.globalAlpha = opacity / 100 * (clip.animation === "fade" ? clamp(elapsed / .3, 0, 1) : 1);
      context.drawImage(image, w * x / 100 - iw * scale / 2, h * y / 100 - ih * scale / 2 + slide,
        iw * scale, ih * scale);
      context.globalAlpha = 1;
      if (effect && "filter" in context) context.filter = "none";
    }
    const duration = timelineLength(projectValue);
    const fade = Math.min(duration, projectValue.fade);
    if (fade > 0) {
      context.fillStyle = "#000";
      context.globalAlpha = clamp((time - (duration - fade)) / fade, 0, 1);
      context.fillRect(0, 0, w, h);
      context.globalAlpha = 1;
    }
  }

  return { paint, dispose: () => { for (const [id, media] of players) discard(id, media); } };
}
