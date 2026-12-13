import { byId as $ } from "./motion-utils.js";
import { buildTimeline } from "./timeline.js";
import { buildPhoto, buildCutout, buildParticles } from "./creative-tools.js";

const modes = { montage: "Montage", afbeelding: "Afbeelding", uitsnijden: "Uitsnijden", particles: "Particles" };
const timeline = buildTimeline();

async function insert(file) {
  location.hash = "montage";
  await timeline.start();
  await timeline.importAsset(file);
}

buildPhoto();
buildCutout(insert);
const particles = buildParticles(insert);

function route() {
  const mode = location.hash.slice(1);
  const active = Object.hasOwn(modes, mode) ? mode : "montage";
  document.title = modes[active] + " — GK Motion Tool";
  for (const name of Object.keys(modes)) {
    $("mode-" + name).hidden = active !== name;
    const link = document.querySelector('.tool-nav a[href="#' + name + '"]');
    if (active === name) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (active === "montage") timeline.start().then(timeline.refresh);
  else timeline.stop();
  if (active === "particles") particles.enter();
  else particles.leave();
}

window.addEventListener("hashchange", route);
route();
if (window.parent !== window && location.origin !== "null") {
  document.body.classList.add("embedded");
  new ResizeObserver(() => window.parent.postMessage({
    type: "gk-motion-size", height: Math.ceil(document.body.getBoundingClientRect().height) + 2,
  }, location.origin)).observe(document.body);
}
