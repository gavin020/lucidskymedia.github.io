/* Shared by the preview module and the FFmpeg worker. Coordinates are source seconds. */
globalThis.GKKeyframes = (() => {
  const effects = ["none", "mono", "soft", "punch"];
  const easing = ["linear", "smooth", "hold"];
  const round = number => Number(number.toFixed(5)).toString();
  const clipTime = (clip, playhead) => clip.in + (playhead - clip.start) * clip.speed;

  function value(keys, property, time, fallback) {
    if (!keys?.length) return fallback;
    if (time <= keys[0].at) return keys[0][property];
    for (let index = 1; index < keys.length; index++) {
      const first = keys[index - 1];
      const next = keys[index];
      if (time >= next.at) continue;
      let part = (time - first.at) / (next.at - first.at);
      if (first.ease === "smooth") part = part * part * (3 - 2 * part);
      if (first.ease === "hold") part = 0;
      return first[property] + (next[property] - first[property]) * part;
    }
    return keys.at(-1)[property];
  }

  function expression(keys, property, clock, fallback) {
    if (!keys?.length) return round(fallback);
    let output = round(keys.at(-1)[property]);
    for (let index = keys.length - 2; index >= 0; index--) {
      const from = keys[index];
      const to = keys[index + 1];
      const start = round(from[property]);
      let factor = "clip((" + clock + "-" + round(from.at) + ")/" + round(to.at - from.at) + ",0,1)";
      if (from.ease === "smooth") factor = "(pow(" + factor + ",2)*(3-2*" + factor + "))";
      const interpolation = from.ease === "hold" || to[property] === from[property] ? start :
        start + "+(" + round(to[property] - from[property]) + ")*" + factor;
      output = "if(lt(" + clock + "," + round(to.at) + ")," + interpolation + "," + output + ")";
    }
    return output;
  }

  function validate(keys) {
    if (keys === undefined) return [];
    if (!Array.isArray(keys) || keys.length > 12) throw new Error("Per clip zijn maximaal twaalf keyframes mogelijk.");
    let previous = -1;
    return keys.map(key => {
      if (!key || !Number.isFinite(key.at) || key.at < 0 || key.at > 86400 ||
          key.at - previous < .001 || !easing.includes(key.ease) ||
          [key.x, key.y, key.opacity].some(number => !Number.isFinite(number) || number < 0 || number > 100)) {
        throw new Error("Dit project bevat ongeldige keyframes.");
      }
      previous = key.at;
      return { at: key.at, x: key.x, y: key.y, opacity: key.opacity, ease: key.ease };
    });
  }

  return { effects, easing, value, expression, validate, clipTime };
})();
