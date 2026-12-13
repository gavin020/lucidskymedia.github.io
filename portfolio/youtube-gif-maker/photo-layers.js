import { byId as $, clamp } from "./motion-utils.js";

const MAX_LAYERS = 4;
const MAX_SIDE = 1600;
const blendModes = new Set(["source-over", "multiply", "screen", "overlay", "difference", "lighten"]);

function surface(width, height) {
  const part = document.createElement("canvas");
  part.width = width;
  part.height = height;
  return part;
}

export function buildPhotoLayers(target, redraw, status, hasBase) {
  const layers = [];
  let active;
  let stroke;
  const inputs = ["photo-layer-x", "photo-layer-y", "photo-layer-scale", "photo-layer-opacity", "photo-layer-blend"];
  const picker = $("photo-layer-picker");
  const controls = $("photo-layer-controls");
  const mode = $("photo-mask-mode");
  const add = $("photo-layer-file");
  const current = () => layers.find(item => item.id === active);
  const numberOf = value => String(value);

  function sync() {
    picker.replaceChildren(...layers.slice().reverse().map(layer => new Option(layer.name, layer.id)));
    if (active) picker.value = active;
    const layer = current();
    controls.hidden = !layer;
    picker.disabled = !layers.length;
    add.disabled = !hasBase() || layers.length >= MAX_LAYERS;
    const index = layers.indexOf(layer);
    $("photo-layer-up").disabled = index >= layers.length - 1;
    $("photo-layer-down").disabled = index < 1;
    $("photo-layer-visibility").checked = layer?.visible ?? true;
    if (!layer) return;
    [layer.x, layer.y, layer.scale, layer.opacity, layer.blend].forEach((value, index) => {
      $(inputs[index]).value = numberOf(value);
    });
  }

  function bounds(layer) {
    const fit = Math.min(target.width / layer.image.width, target.height / layer.image.height);
    const width = layer.image.width * fit * layer.scale / 100;
    const height = layer.image.height * fit * layer.scale / 100;
    return {
      left: target.width * layer.x / 100 - width / 2, top: target.height * layer.y / 100 - height / 2,
      width, height,
    };
  }

  function composite(context) {
    for (const layer of layers) {
      if (!layer.visible || layer.opacity === 0) continue;
      if (layer.dirty) {
        const part = layer.composite.getContext("2d");
        part.clearRect(0, 0, layer.image.width, layer.image.height);
        part.drawImage(layer.image, 0, 0);
        part.globalCompositeOperation = "destination-in";
        part.drawImage(layer.mask, 0, 0);
        part.globalCompositeOperation = "source-over";
        layer.dirty = false;
      }
      const { left, top, width, height } = bounds(layer);
      context.save();
      context.globalAlpha = layer.opacity / 100;
      context.globalCompositeOperation = layer.blend;
      context.drawImage(layer.composite, left, top, width, height);
      context.restore();
    }
  }

  function resetMask(layer) {
    const mask = layer.mask.getContext("2d");
    mask.clearRect(0, 0, layer.mask.width, layer.mask.height);
    mask.fillStyle = "#fff";
    mask.fillRect(0, 0, layer.mask.width, layer.mask.height);
    layer.dirty = true;
  }

  add.addEventListener("change", async () => {
    const file = add.files[0];
    add.value = "";
    if (!file || !hasBase() || layers.length >= MAX_LAYERS) return;
    if (file.size > 25_000_000) {
      status("Kies een laagafbeelding van maximaal 25 MB.", true);
      return;
    }
    const baseChanged = generation;
    let bitmap;
    add.disabled = true;
    try {
      bitmap = await createImageBitmap(file);
      if (baseChanged !== generation) return;
      const resize = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * resize));
      const height = Math.max(1, Math.round(bitmap.height * resize));
      const image = surface(width, height);
      image.getContext("2d").drawImage(bitmap, 0, 0, width, height);
      const layer = {
        id: crypto.randomUUID(), name: file.name, image,
        composite: surface(width, height), mask: surface(width, height), x: 50, y: 50, scale: 50, opacity: 100,
        blend: "source-over", visible: true,
      };
      resetMask(layer);
      layers.push(layer);
      active = layer.id;
      mode.value = "";
      redraw();
      status("Laag toegevoegd.");
    } catch { status("Dit bestand kon niet als afbeeldingslaag worden gelezen.", true); }
    finally { bitmap?.close(); sync(); }
  });

  picker.addEventListener("change", () => { active = picker.value; stroke = undefined; sync(); });
  for (const id of inputs) $(id).addEventListener("input", () => {
    const layer = current();
    if (!layer) return;
    layer.x = clamp(Number($(inputs[0]).value), 0, 100);
    layer.y = clamp(Number($(inputs[1]).value), 0, 100);
    layer.scale = clamp(Number($(inputs[2]).value), 5, 200);
    layer.opacity = clamp(Number($(inputs[3]).value), 0, 100);
    const blend = $(inputs[4]).value;
    layer.blend = blendModes.has(blend) ? blend : "source-over";
    redraw();
  });

  $("photo-layer-visibility").addEventListener("change", event => {
    if (!current()) return;
    current().visible = event.target.checked;
    redraw();
  });
  for (const [id, direction] of [["photo-layer-up", 1], ["photo-layer-down", -1]]) $(id).addEventListener("click", () => {
    const index = layers.indexOf(current());
    if (index < 0 || !layers[index + direction]) return;
    [layers[index], layers[index + direction]] = [layers[index + direction], layers[index]];
    sync(); redraw();
  });
  $("photo-layer-remove").addEventListener("click", () => {
    const index = layers.indexOf(current());
    if (index < 0) return;
    layers.splice(index, 1);
    active = layers.at(-1)?.id;
    sync(); redraw();
  });
  $("photo-mask-reset").addEventListener("click", () => {
    if (!current()) return;
    resetMask(current());
    redraw();
  });

  function maskPoint(layer, normalized) {
    const { left, top, width, height } = bounds(layer);
    return { x: (normalized.x * target.width - left) / width * layer.mask.width,
      y: (normalized.y * target.height - top) / height * layer.mask.height,
      size: Number($("photo-mask-size").value) * layer.mask.width / width };
  }

  function paintMask(layer, point) {
    const ctx = layer.mask.getContext("2d");
    ctx.save();
    ctx.globalCompositeOperation = mode.value === "hide" ? "destination-out" : "source-over";
    ctx.strokeStyle = ctx.fillStyle = "#fff";
    ctx.lineWidth = Math.max(1, point.size);
    ctx.lineCap = "round";
    ctx.beginPath();
    if (stroke) {
      ctx.moveTo(stroke.x, stroke.y);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
    } else {
      ctx.arc(point.x, point.y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    stroke = point;
    layer.dirty = true;
    redraw();
  }

  let generation = 0;
  sync();
  return {
    composite, sync,
    clear: () => { generation++; layers.length = 0; active = undefined; mode.value = ""; sync(); },
    down(normalized) {
      const layer = current();
      if (!layer || !mode.value) return false;
      stroke = undefined;
      if (!layer.visible) { status("Maak de laag zichtbaar om het masker te bewerken.", true); return true; }
      paintMask(layer, maskPoint(layer, normalized));
      return true;
    },
    move(normalized) {
      if (!stroke || !current() || !mode.value) return;
      paintMask(current(), maskPoint(current(), normalized));
    },
    up() { stroke = undefined; },
  };
}
