window.mountGKDelivery = function (target, language) {
  const nl = {
    heading: "Download GK Motion Tool", detail: "Voor macOS · ZIP met de lokale app en handleiding",
    download: "Download voor Mac ↓", downloads: "Downloads", installs: "Gebruikte installaties (opt-in)",
    stats: "Een installatie telt mee zodra iemand met toestemming een export maakt.",
    feedback: "Laat een tip of review achter", rating: "Beoordeling (optioneel)", skip: "Geen beoordeling",
    message: "Wat werkt goed of kan beter?", submit: "Stuur feedback", sent: "Bedankt, je feedback is ontvangen.",
    private: "Gavin ontvangt je bericht in zijn privé-inbox.",
    failed: "Je bericht kon niet worden opgeslagen. Probeer het opnieuw of stuur een e-mail.",
    rate: "Je hebt net meerdere berichten verstuurd. Probeer het later opnieuw.",
    email: "Mail een tip of review ↗", feedbackHeading: "Feedback over GK Motion Tool",
  };
  const en = {
    heading: "Download GK Motion Tool", detail: "For macOS · ZIP with the local app and guide",
    download: "Download for Mac ↓", downloads: "Downloads", installs: "Installations used (opt-in)",
    stats: "An installation counts once someone makes an export with usage sharing enabled.",
    feedback: "Leave a tip or review", rating: "Rating (optional)", skip: "No rating",
    message: "What works well or could be better?", submit: "Send feedback", sent: "Thanks, your feedback was received.",
    private: "Gavin receives your message in his private inbox.",
    failed: "Your message could not be saved. Try again or send an email.",
    rate: "You sent several messages recently. Try again later.",
    email: "Email a tip or review ↗", feedbackHeading: "GK Motion Tool feedback",
  };
  const es = {
    heading: "Descarga GK Motion Tool", detail: "Para macOS · ZIP con la aplicación local y la guía",
    download: "Descargar para Mac ↓", downloads: "Descargas", installs: "Instalaciones usadas (opt-in)",
    stats: "La instalación cuenta tras realizar una exportación con el uso compartido habilitado.",
    feedback: "Deja un consejo o reseña", rating: "Calificación (opcional)", skip: "Sin calificación",
    message: "¿Qué funciona bien o podría mejorar?", submit: "Enviar comentario", sent: "Gracias, recibimos tu comentario.",
    private: "Gavin recibe tu mensaje en su bandeja privada.",
    failed: "No pudimos guardar tu comentario. Inténtalo otra vez o envía un correo.",
    rate: "Enviaste varios mensajes. Inténtalo más tarde.",
    email: "Envía tu opinión por correo ↗", feedbackHeading: "Comentarios sobre GK Motion Tool",
  };
  const copy = { nl, en, es }[language] || en;
  const config = window.GK_MOTION_DELIVERY;
  const isLocal = ["127.0.0.1", "localhost"].includes(location.hostname);
  const localBase = isLocal ? new URL("youtube-gif-maker/delivery/", location.href).href : "";
  const endpoint = config?.liveBase ? config.liveBase.replace(/\/?$/, "/") : localBase;
  const staticZip = new URL("youtube-gif-maker/GK-Motion-Tool-macOS.zip", location.href);

  const node = (tag, text, className = "") => {
    const element = document.createElement(tag);
    element.className = className;
    if (text) element.textContent = text;
    return element;
  };
  const section = node("section", "", "case-section case-download");
  const heading = node("h2", copy.heading);
  const lead = node("div", "", "case-download-main");
  const group = node("div");
  const download = node("a", copy.download, "btn primary");
  download.href = !isLocal && config?.releaseDownload ? config.releaseDownload : staticZip.href;
  download.download = "GK-Motion-Tool-macOS.zip";
  group.append(heading, node("p", copy.detail), download);
  const stats = node("div", "", "case-download-stats");
  stats.hidden = true;
  lead.append(group, stats);
  const email = node("a", copy.email, "case-ideas-email");
  email.href = "mailto:Gavin.kempenaar@gmail.com?subject=" + encodeURIComponent(copy.feedbackHeading);
  const feedback = node("details", "", "case-feedback");
  feedback.append(node("summary", copy.feedback), email);
  section.append(lead, feedback);
  target.before(section);

  const format = new Intl.NumberFormat(language);
  function showStats(downloads, installations) {
    const summary = node("dl");
    const values = [[copy.downloads, downloads]];
    if (Number.isInteger(installations)) values.push([copy.installs, installations]);
    for (const [label, value] of values) {
      const metric = node("div");
      metric.append(node("dt", label), node("dd", format.format(value)));
      summary.append(metric);
    }
    stats.replaceChildren(summary);
    if (Number.isInteger(installations)) stats.append(node("p", copy.stats));
    stats.hidden = false;
  }
  async function updateStats() {
    try {
      if (endpoint) {
        const response = await fetch(new URL("stats", endpoint), { cache: "no-store", signal: AbortSignal.timeout(6000) });
        if (response.ok) {
          const result = await response.json();
          if (Number.isInteger(result.downloads) && Number.isInteger(result.installations)) {
            download.href = new URL("download", endpoint).href;
            showStats(result.downloads, result.installations);
            return;
          }
        }
      }
    } catch { /* The public GitHub release can provide downloads independently. */ }
    if (isLocal || !config?.releaseApi) return;
    try {
      const response = await fetch(config.releaseApi, { signal: AbortSignal.timeout(6000) });
      if (!response.ok) return;
      const result = await response.json();
      const asset = result.assets?.find(item => item.browser_download_url === config.releaseDownload);
      if (Number.isInteger(asset?.download_count)) {
        download.href = config.releaseDownload;
        showStats(asset.download_count);
      }
    } catch { /* The static ZIP is available as a fallback. */ }
  }
  updateStats();
  window.addEventListener("focus", updateStats);
  const cleanup = () => window.removeEventListener("focus", updateStats);
  if (!endpoint) return { section, cleanup };
  const form = node("form");
  const ratingLabel = node("label", copy.rating);
  const rating = node("select");
  rating.name = "rating";
  rating.add(new Option(copy.skip, "0"));
  for (let score = 5; score >= 1; score--) rating.add(new Option(score + " / 5", score));
  ratingLabel.append(rating);
  const messageLabel = node("label", copy.message);
  const message = node("textarea");
  message.name = "message";
  message.minLength = 8;
  message.maxLength = 1500;
  message.rows = 4;
  message.required = true;
  messageLabel.append(message);
  const trap = node("label", "Website", "feedback-trap");
  trap.setAttribute("aria-hidden", "true");
  const website = node("input");
  website.name = "website";
  website.tabIndex = -1;
  website.autocomplete = "off";
  trap.append(website);
  const submit = node("button", copy.submit, "btn primary");
  const status = node("p");
  status.setAttribute("role", "status");
  form.append(node("p", copy.private), ratingLabel, messageLabel, trap, submit, status);
  feedback.insertBefore(form, email);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    submit.disabled = true;
    status.textContent = "";
    try {
      const result = await fetch(new URL("feedback", endpoint), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: Number(rating.value), message: message.value.trim(), website: website.value }),
        signal: AbortSignal.timeout(10000),
      });
      if (!result.ok) {
        status.textContent = result.status === 429 ? copy.rate : copy.failed;
        return;
      }
      form.reset();
      status.textContent = copy.sent;
    } catch { status.textContent = copy.failed; }
    finally { submit.disabled = false; }
  });
  return { section, cleanup };
};
