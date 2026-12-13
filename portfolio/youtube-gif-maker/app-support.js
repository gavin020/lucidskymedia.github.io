(function () {
  const config = window.GK_MOTION_DELIVERY;
  if (!config) return;
  const installed = ["127.0.0.1", "localhost"].includes(location.hostname) && !location.pathname.includes("/youtube-gif-maker/");
  const key = "gk-motion-usage-opt-in";
  const preference = () => {
    try { return localStorage.getItem(key) === "1"; } catch { return false; }
  };
  const footer = document.createElement("footer");
  footer.className = "gk-app-footer";
  const credit = document.createElement("a");
  credit.href = config.website;
  credit.className = "gk-credit";
  credit.target = "_blank";
  credit.rel = "noopener noreferrer";
  credit.textContent = "GK · Gavin Kempenaar ↗";
  const guide = document.createElement("a");
  guide.href = "help.html";
  guide.target = "_blank";
  guide.rel = "noopener";
  guide.textContent = "Handleiding";
  const project = document.createElement("a");
  project.href = config.project;
  project.target = "_blank";
  project.rel = "noopener noreferrer";
  project.textContent = "Project en feedback ↗";
  footer.append(credit, guide, project);
  if (installed) {
    const details = document.createElement("details");
    const title = document.createElement("summary");
    title.textContent = "Gebruiksstatistieken";
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = preference();
    const explanation = document.createElement("p");
    explanation.textContent = "Standaard uit. Deel bij een geslaagde export een willekeurige installatiecode en het type bewerking. Bestanden en links blijven op je apparaat.";
    input.addEventListener("change", () => {
      try { localStorage.setItem(key, input.checked ? "1" : "0"); }
      catch { input.checked = false; }
    });
    label.append(input, document.createTextNode(" Deel anoniem gebruik"));
    details.append(title, label, explanation);
    footer.append(details);
  }
  document.body.append(footer);

  let running = false;
  window.gkCountUsage = async action => {
    if (!installed || !preference() || running) return;
    let id;
    const day = new Date().toISOString().slice(0, 10);
    try {
      if (localStorage.getItem("gk-motion-usage-ack") === day) return;
      id = localStorage.getItem("gk-motion-usage-id") || crypto.randomUUID();
      localStorage.setItem("gk-motion-usage-id", id);
    } catch { return; }
    running = true;
    try {
      const base = config.liveBase ? config.liveBase.replace(/\/?$/, "/") : new URL("delivery/", location.href);
      const response = await fetch(new URL("usage", base), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }), signal: AbortSignal.timeout(6000),
      });
      if (response.ok) localStorage.setItem("gk-motion-usage-ack", day);
    } catch {
      // Usage is optional and cannot interrupt the export.
    } finally { running = false; }
  };
})();
