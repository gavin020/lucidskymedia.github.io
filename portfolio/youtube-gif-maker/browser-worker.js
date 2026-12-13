/* The single-thread FFmpeg build allows editing on ordinary static hosting. */
const coreBase = "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd/";
let corePromise;

function loadCore() {
  corePromise ??= (async () => {
    importScripts(coreBase + "ffmpeg-core.js");
    const config = btoa(JSON.stringify({ wasmURL: coreBase + "ffmpeg-core.wasm" }));
    return createFFmpegCore({ mainScriptUrlOrBlob: coreBase + "ffmpeg-core.js#" + config });
  })().catch((error) => {
    corePromise = undefined;
    throw error;
  });
  return corePromise;
}

function filter(s, side, fps, gif) {
  const divisible = gif ? 1 : 2;
  let scale;
  if (s.width && s.height) {
    const aspect = s.fit === "cover" ? "increase" : "decrease";
    scale = `scale=${s.width}:${s.height}:force_original_aspect_ratio=${aspect}:force_divisible_by=${divisible}`;
    scale += s.fit === "cover" ? `,crop=${s.width}:${s.height}` : `,pad=${s.width}:${s.height}:(ow-iw)/2:(oh-ih)/2`;
  } else {
    scale = `scale='min(iw,${side})':'min(ih,${side})':force_original_aspect_ratio=decrease:force_divisible_by=${divisible}`;
  }
  const chain = [`setpts=(PTS-STARTPTS)/${s.speed}`, scale, "setsar=1",
    `fps=${fps}:start_time=0:round=up:eof_action=pass`];
  if (s.reverse) chain.push("reverse");
  if (s.brightness !== 0 || s.contrast !== 1 || s.saturation !== 1) {
    chain.push(`eq=brightness=${s.brightness}:contrast=${s.contrast}:saturation=${s.saturation}`);
  }
  if (s.hue) chain.push(`hue=h=${s.hue}`);
  return chain.join(",");
}

function audioFilter(s) {
  const filters = ["asetpts=PTS-STARTPTS"];
  if (s.reverse) filters.push("areverse");
  let tempo = s.speed;
  while (tempo < .5 || tempo > 2) {
    const step = tempo < .5 ? .5 : 2;
    filters.push(`atempo=${step}`);
    tempo /= step;
  }
  if (tempo !== 1) filters.push(`atempo=${tempo}`);
  return filters.join(",");
}

function readMediaInfo(log) {
  const duration = /Duration: (\d+):(\d+):(\d+\.\d+)/.exec(log);
  const dimensions = /Stream #[^\n]*?Video:[^\n]*?\b(\d{2,5})x(\d{2,5})\b/.exec(log);
  return {
    seconds: duration ? Number(duration[1]) * 3600 + Number(duration[2]) * 60 + Number(duration[3]) : 0,
    width: dimensions ? Number(dimensions[1]) : 0,
    height: dimensions ? Number(dimensions[2]) : 0,
  };
}

function gifInfo(data, seconds, fps) {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const flags = data[10];
  const positions = [];
  let offset = 13 + (flags & 128 ? 3 * (2 << (flags & 7)) : 0);
  while (offset < data.length && data[offset] !== 0x3b) {
    const marker = data[offset];
    if (marker === 0x21) {
      if (data[offset + 1] === 0xf9) positions.push(offset + 4);
      offset += 2;
    } else if (marker === 0x2c) {
      const flags = data[offset + 9];
      offset += 11 + (flags & 128 ? 3 * (2 << (flags & 7)) : 0);
    } else {
      throw new Error("De GIF kon niet worden gelezen.");
    }
    while (offset < data.length && data[offset]) offset += 1 + data[offset];
    offset++;
  }
  const frames = positions.length;
  if (!frames || frames + 1 < Math.ceil(seconds * fps - 1e-8)) {
    throw new Error("Het fragment loopt voorbij het einde. Kies een eerdere starttijd of kortere duur.");
  }
  const total = Math.round(seconds * 100);
  positions.forEach((position, index) => {
    view.setUint16(position, Math.round((index + 1) * total / frames) - Math.round(index * total / frames), true);
  });
  return { seconds: total / 100, width: view.getUint16(6, true), height: view.getUint16(8, true), fps };
}

function exec(core, args) {
  let log = "";
  core.setLogger(({ message }) => { log += message + "\n"; });
  let code;
  try {
    code = core.exec(...args);
  } finally {
    core.reset();
  }
  return { code, log };
}

function encode(core, args, logLevel = "error") {
  const { code, log } = exec(core, ["-hide_banner", "-loglevel", logLevel, ...args]);
  if (code) throw new Error("Dit fragment kon niet worden verwerkt. Probeer een korter fragment of een ander bestand.");
  return log;
}

function render(core, s, output) {
  const inputOptions = ["-protocol_whitelist", "file",
    "-format_whitelist", "mov,matroska,webm,avi,mpegts,flv,ogg,mpeg,m4v,mxf,gif"];
  const { log } = exec(core, ["-hide_banner", ...inputOptions, "-i", "input"]);
  const source = readMediaInfo(log);
  if (!source.width) throw new Error("Dit bestand bevat geen leesbare video.");
  if (!s.full && source.seconds && (s.start >= source.seconds || s.start + s.duration > source.seconds + .085)) {
    throw new Error("Dit fragment loopt voorbij het einde van de video.");
  }
  if (s.full && (!source.seconds || source.seconds / s.speed > 120)) {
    throw new Error("De browser-engine verwerkt tot 120 seconden per export. Kies een fragment.");
  }
  const ratio = Math.min(1, s.side / Math.max(source.width, source.height));
  const pixels = s.width ? s.width * s.height : source.width * source.height * ratio ** 2;
  const seconds = s.duration / s.speed;
  if (s.reverse && pixels * Math.ceil(seconds * s.fps) * 5 > 180_000_000) {
    throw new Error("Kies voor achteruit afspelen in de browser een korter fragment of lagere resolutie.");
  }
  const trim = s.full ? [] : ["-ss", String(s.start), "-t", String(s.duration)];
  const base = [...inputOptions, ...trim, "-i", "input"];

  if (s.format === "gif") {
    const quality = [[1, 1, 256], [1, 1, 96], [.85, 1, 128], [.75, .85, 96], [.65, .75, 64],
      [.55, .65, 48], [.45, .55, 48], [.35, .45, 32], [.27, .35, 24], [.19, .25, 16], [.1, .12, 16]];
    for (const [scale, rate, colors] of quality) {
      const side = Math.max(32, Math.round(s.side * scale));
      const fps = Math.max(1, Math.round(s.fps * rate));
      const chain = filter(s, side, fps, true);
      encode(core, [...base, "-map", "0:V:0", "-an", "-vf", `${chain},palettegen=max_colors=${colors}:stats_mode=diff`,
        "-frames:v", "1", "palette.png"]);
      encode(core, [...base, "-i", "palette.png", "-filter_complex",
        `[0:V:0]${chain}[frames];[frames][1:v]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`,
        "-an", "-frames:v", String(Math.max(1, Math.ceil(seconds * fps - 1e-8))), "-loop", "0", output]);
      const data = core.FS.readFile(output);
      if (data.length <= s.kb * 1000) return { data, info: gifInfo(data, seconds, fps) };
    }
    throw new Error("De GIF past niet binnen je KB-limiet. Kies een korter fragment of een groter maximum.");
  }

  const audio = s.audio ? ["-map", "0:a:0?", "-af", audioFilter(s)] : ["-an"];
  const codecs = s.format === "webm"
    ? ["-c:v", "libvpx", "-crf", "17", "-b:v", "2M", "-deadline", "good", "-cpu-used", "5", "-threads", "1", "-c:a", "libopus"]
    : ["-c:v", "libx264", "-crf", "21", "-preset", "ultrafast", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart"];
  const outputSeconds = s.full ? source.seconds / s.speed : seconds;
  const length = ["-t", String(outputSeconds)];
  const chain = filter(s, s.side, s.fps, false) + `,tpad=stop_mode=clone:stop_duration=${1 / s.fps}`;
  const encoding = encode(core, [...base, "-map", "0:V:0", ...audio, "-vf", chain,
    "-pix_fmt", "yuv420p", ...codecs, ...length, output], "info");
  const { width, height } = readMediaInfo(encoding.split("Output #")[1] ?? "");
  return { data: core.FS.readFile(output), info: { width, height, seconds: outputSeconds, fps: s.fps } };
}

self.onmessage = async ({ data: { file, settings } }) => {
  let core;
  const output = `motion.${settings.format}`;
  try {
    try {
      core = await loadCore();
    } catch {
      throw new Error("De browser-engine is niet bereikbaar. Controleer je internetverbinding en probeer opnieuw.");
    }
    core.FS.writeFile("input", new Uint8Array(await file.arrayBuffer()));
    self.postMessage({ progress: "Export maken…" });
    const result = render(core, settings, output);
    self.postMessage(result, [result.data.buffer]);
  } catch (error) {
    const message = error instanceof WebAssembly.RuntimeError
      ? "De browser-engine kon deze export niet verwerken. Probeer een korter fragment of een andere resolutie."
      : error.message || "De export kon niet worden gemaakt.";
    self.postMessage({ error: message });
  } finally {
    if (core) {
      for (const name of ["input", output, "palette.png"]) {
        try {
          core.FS.unlink(name);
        } catch {
          // A failed or non-GIF render may have skipped this file.
        }
      }
    }
  }
};
