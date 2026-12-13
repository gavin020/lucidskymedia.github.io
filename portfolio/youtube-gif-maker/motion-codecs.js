const MOTION_INPUT = ["-protocol_whitelist", "file",
  "-format_whitelist", "mov,matroska,webm,avi,mpegts,flv,ogg,mpeg,m4v,mxf,gif,png_pipe,jpeg_pipe,webp_pipe,image2,mp3,wav,aac,flac,bmp_pipe,tiff_pipe,av1,ivf"];
const MOTION_MIMES = { mp4: "video/mp4", webm: "video/webm", gif: "image/gif", bmp: "image/bmp", tiff: "image/tiff",
  mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4" };

const f = number => Number(number.toFixed(5)).toString();

function tempoChain(speed) {
  const filters = [];
  while (speed > 2 || speed < .5) {
    const factor = speed > 2 ? 2 : .5;
    filters.push("atempo=" + factor);
    speed /= factor;
  }
  if (speed !== 1) filters.push("atempo=" + f(speed));
  return filters;
}

function jobCodec(format, alpha = false) {
  if (format === "webm") return ["-c:v", "libvpx", "-crf", "13", "-b:v", "3M", "-deadline", "good", "-cpu-used", "5",
    "-threads", "1", "-auto-alt-ref", "0", "-pix_fmt", alpha ? "yuva420p" : "yuv420p", "-c:a", "libopus"];
  if (format === "mp4") return ["-c:v", "libx264", "-crf", "19", "-preset", "ultrafast", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"];
  return [];
}

function timelineGraph(project, clips, files, audioStreams) {
  const { width, height, fps, seconds, fade } = project;
  const graph = ["color=c=black:s=" + width + "x" + height + ":r=" + fps + ":d=" + f(seconds) + "[base]"];
  const audioLabels = [];
  const motion = globalThis.GKKeyframes;
  let layer = "base";
  clips.forEach((clip, index) => {
    const input = files.findIndex(file => file.id === clip.asset);
    const file = files[input];
    const duration = (clip.out - clip.in) / clip.speed;
    const end = clip.start + duration;
    if (!clip.videoOff && file.kind !== "audio") {
      const vw = Math.max(2, Math.round(width * clip.scale / 100));
      const vh = Math.max(2, Math.round(height * clip.scale / 100));
      const chain = [
        "trim=start=" + f(clip.in) + ":end=" + f(clip.out),
        "setpts=(PTS-STARTPTS)/" + f(clip.speed),
        "scale=" + vw + ":" + vh + ":force_original_aspect_ratio=decrease:flags=bicubic",
        "setsar=1", "format=rgba",
      ];
      if (clip.effect === "mono") chain.push("hue=s=0", "format=rgba");
      if (clip.effect === "soft") chain.push("gblur=sigma=2:planes=7");
      if (clip.effect === "punch") chain.push("eq=contrast=1.24:saturation=1.25", "format=rgba");
      const keys = clip.keys || [];
      const opacity = keys[0]?.opacity ?? clip.opacity;
      if (keys.some(key => key.opacity !== opacity)) {
        const clock = "(T*" + f(clip.speed) + "+" + f(clip.in) + ")";
        const dynamic = motion.expression(keys, "opacity", clock, clip.opacity);
        chain.push("format=gbrap", "geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='alpha(X,Y)*(" + dynamic + ")/100'");
      } else if (opacity < 100) chain.push("colorchannelmixer=aa=" + f(opacity / 100));
      if (clip.animation === "fade") chain.push("fade=t=in:st=0:d=.3:alpha=1");
      chain.push("setpts=PTS+" + f(clip.start) + "/TB");
      graph.push("[" + input + ":v]" + chain.join(",") + "[v" + index + "]");
      const time = "((t-" + f(clip.start) + ")*" + f(clip.speed) + "+" + f(clip.in) + ")";
      const posX = motion.expression(keys, "x", time, clip.x);
      const posY = motion.expression(keys, "y", time, clip.y);
      const x = "W*(" + posX + ")/100-w/2";
      const slide = clip.animation === "slide" ? "+30*max(0,1-(t-" + f(clip.start) + ")/0.35)" : "";
      const y = "H*(" + posY + ")/100-h/2" + slide;
      const next = "layer" + index;
      graph.push("[" + layer + "][v" + index + "]overlay=x='" + x + "':y='" + y + "':eof_action=pass:repeatlast=0:enable='gte(t," +
        f(clip.start) + ")*lt(t," + f(end) + ")'[" + next + "]");
      layer = next;
    }
    if (!clip.mute && clip.volume > 0 && audioStreams.has(input)) {
      const chain = ["atrim=start=" + f(clip.in) + ":end=" + f(clip.out), "asetpts=PTS-STARTPTS",
        ...tempoChain(clip.speed), "aresample=48000", "aformat=channel_layouts=stereo",
        "volume=" + f(clip.volume / 100), "adelay=" + Math.round(clip.start * 1000) + ":all=1"];
      graph.push("[" + input + ":a]" + chain.join(",") + "[a" + index + "]");
      audioLabels.push("[a" + index + "]");
    }
  });
  const fadeOut = fade > 0 ? "fade=t=out:st=" + f(seconds - fade) + ":d=" + f(fade) : "null";
  graph.push("[" + layer + "]" + fadeOut + "[finished]");
  if (audioLabels.length) {
    graph.push(audioLabels.join("") + "amix=inputs=" + audioLabels.length + ":normalize=0:duration=longest,alimiter=limit=0.95:level=0,apad[outaudio]");
  }
  return { graph, audio: !!audioLabels.length };
}
