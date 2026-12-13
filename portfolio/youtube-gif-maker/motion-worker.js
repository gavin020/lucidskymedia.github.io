importScripts("browser-worker.js", "motion-keyframes.js", "motion-codecs.js");

function encodeMotion(core, args) {
  const { code, log } = exec(core, ["-hide_banner", "-loglevel", "error", ...args]);
  if (code) {
    console.error(log.slice(-1500));
    throw new Error("De export is mislukt. Controleer of het bestand het gekozen beeld of geluid bevat.");
  }
}

async function write(core, filename, blob) {
  core.FS.writeFile(filename, new Uint8Array(await blob.arrayBuffer()));
}

function graphGif(core, inputs, graph, output) {
  const colors = "palettegen=max_colors=256:reserve_transparent=1:stats_mode=diff";
  const dither = "paletteuse=dither=bayer:bayer_scale=4:alpha_threshold=100";
  const connected = graph.length ? graph.join(";") + ";[finished]" : "[0:v]";
  encodeMotion(core, [...inputs, "-filter_complex", connected + colors + "[palette]", "-map", "[palette]", "-frames:v", "1", "gk-palette.png"]);
  const paletteInput = inputs.filter(arg => arg === "-i").length;
  encodeMotion(core, [...inputs, "-i", "gk-palette.png", "-filter_complex", connected + "[" + paletteInput + ":v]" +
    dither + "[gif]", "-map", "[gif]", "-an", "-loop", "0", output]);
}

async function timelineJob(core, job, output) {
  const { project, files, clips, format } = job;
  const inputs = [];
  const audioStreams = new Set();
  for (const [index, file] of files.entries()) {
    const isStill = ["image", "title"].includes(file.kind);
    const path = "in-" + index + (isStill ? ".png" : "");
    await write(core, path, file.blob);
    if (!isStill && file.kind !== "gif" && format !== "gif" &&
        clips.some(clip => clip.asset === file.id && !clip.mute && clip.volume)) {
      const metadata = exec(core, ["-hide_banner", ...MOTION_INPUT, "-i", path]).log;
      if (/Stream #[^\n]*Audio:/.test(metadata)) audioStreams.add(index);
    }
    inputs.push(...MOTION_INPUT);
    if (isStill) inputs.push("-loop", "1", "-framerate", String(project.fps), "-t", String(61));
    inputs.push("-i", path);
  }
  const { graph, audio } = timelineGraph(project, clips, files, audioStreams);
  if (format === "gif") {
    graphGif(core, inputs, graph, output);
    return;
  }
  encodeMotion(core, [...inputs, "-filter_complex_threads", "1", "-filter_complex", graph.join(";"),
    "-map", "[finished]", ...(audio ? ["-map", "[outaudio]"] : ["-an"]), ...jobCodec(format), "-t", String(project.seconds), output]);
}

async function renderMotion(core, job) {
  const output = "motion." + job.format;
  if (job.type === "timeline") await timelineJob(core, job, output);
  if (job.type === "audio") {
    await write(core, "input", job.file);
    const codec = job.format === "mp3" ? ["-c:a", "libmp3lame", "-q:a", "2"] :
      job.format === "m4a" ? ["-c:a", "aac", "-b:a", "192k"] : ["-c:a", "pcm_s16le"];
    encodeMotion(core, [...MOTION_INPUT, "-i", "input", "-map", "0:a:0", "-vn", ...codec, output]);
  }
  if (job.type === "photo") {
    await write(core, "still.png", job.file);
    const args = ["-i", "still.png"];
    if (job.format === "gif") graphGif(core, args, [], output);
    else encodeMotion(core, [...args, "-frames:v", "1", output]);
  }
  if (job.type === "frames") {
    for (const [index, frame] of job.frames.entries()) await write(core, "frame" + String(index).padStart(4, "0") + ".png", frame);
    const args = ["-framerate", String(job.fps), "-i", "frame%04d.png"];
    if (job.format === "gif") graphGif(core, args, [], output);
    else encodeMotion(core, [...args, "-an", ...jobCodec(job.format, true), output]);
  }
  return core.FS.readFile(output);
}

self.onmessage = async ({ data: job }) => {
  try {
    self.postMessage({ progress: "Exportengine laden…" });
    const core = await loadCore();
    self.postMessage({ progress: "Export maken…" });
    const output = await renderMotion(core, job);
    self.postMessage({ output, mime: MOTION_MIMES[job.format] }, [output.buffer]);
  } catch (error) {
    const message = error instanceof WebAssembly.RuntimeError ? "Deze export past niet in het browsergeheugen. Kies een korter fragment of kleinere resolutie." : error.message;
    self.postMessage({ error: message || "De export kon niet worden gemaakt." });
  }
};
