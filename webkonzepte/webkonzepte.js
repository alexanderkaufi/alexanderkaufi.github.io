(() => {
  const root = document.documentElement;
  const viewport = document.querySelector("[data-preview-viewport]");
  const start = document.querySelector(".preview-start");
  const dialog = document.getElementById("grow-dialog");
  const template = document.getElementById("preview-template");
  const website = document.querySelector(".open-example");
  const year = document.getElementById("current-year");

  const copy = {
    de: {
      title: "WebKonzepte — Webseitenbeispiele | Alexander Kaufmann",
      description: "Eigenständige Webseitenideen und Designbeispiele von Alexander Kaufmann. Entdecke Grow als erstes Beispiel mit einer Live-Vorschau.",
      skip: "Zum Inhalt springen",
      "nav.label": "Hauptnavigation",
      "nav.brand": "Zur Projektübersicht",
      "nav.projects": "Projekte",
      "language.label": "Sprache",
      "theme.label": "Farbschema",
      "theme.system": "System",
      "theme.light": "Hell",
      "theme.dark": "Dunkel",
      "hero.title": "WebKonzepte",
      "hero.mouse": "Bewege die Maus über das Bild und probiere die Website direkt aus.",
      "hero.touch": "Tippe auf das Bild, um die Website auszuprobieren.",
      "grow.frameTitle": "Grow Live-Vorschau",
      "grow.category": "Raumbegrünung",
      "grow.open": "Website öffnen",
      "preview.start": "Vorschau starten",
      "preview.close": "Schließen",
      "preview.loading": "Lädt …",
      "preview.ready": "Live",
      "preview.unavailable": "Vorschau nicht verfügbar",
      "footer.projects": "Projekte",
    },
    en: {
      title: "WebKonzepte — Website Examples | Alexander Kaufmann",
      description: "Independent website ideas and design examples by Alexander Kaufmann. Explore Grow as the first example with a live preview.",
      skip: "Skip to content",
      "nav.label": "Main navigation",
      "nav.brand": "Back to projects",
      "nav.projects": "Projects",
      "language.label": "Language",
      "theme.label": "Color scheme",
      "theme.system": "System",
      "theme.light": "Light",
      "theme.dark": "Dark",
      "hero.title": "WebKonzepte",
      "hero.mouse": "Hover over the image to try the website right here.",
      "hero.touch": "Tap the image to try the website.",
      "grow.frameTitle": "Grow live preview",
      "grow.category": "Indoor greenery",
      "grow.open": "Open website",
      "preview.start": "Start preview",
      "preview.close": "Close",
      "preview.loading": "Loading …",
      "preview.ready": "Live",
      "preview.unavailable": "Preview unavailable",
      "footer.projects": "Projects",
    },
  };

  let language = "de";
  let frame = null;
  let leaveTimer;

  function localValue(key) {
    try { return window.localStorage.getItem(key); } catch (_) { return null; }
  }

  function setText(key, value) {
    document.querySelectorAll('[data-i18n="' + key + '"]').forEach((element) => {
      element.textContent = value;
    });
    document.querySelectorAll('[data-i18n-aria="' + key + '"]').forEach((element) => {
      element.setAttribute("aria-label", value);
    });
  }

  function applyLanguage(nextLanguage) {
    language = nextLanguage === "en" ? "en" : "de";
    const dict = copy[language];
    root.lang = language;
    document.title = dict.title;

    const description = document.querySelector('meta[name="description"]');
    const socialTitle = document.querySelector('meta[property="og:title"]');
    const socialDescription = document.querySelector('meta[property="og:description"]');
    if (description) description.setAttribute("content", dict.description);
    if (socialTitle) socialTitle.setAttribute("content", dict.title);
    if (socialDescription) socialDescription.setAttribute("content", dict.description);

    Object.entries(dict).forEach(([key, value]) => setText(key, value));
    document.querySelectorAll("[data-language]").forEach((button) => {
      button.setAttribute("aria-pressed", button.getAttribute("data-language") === language ? "true" : "false");
    });
    if (frame) frame.title = dict["grow.frameTitle"];
    document.querySelectorAll("[data-preview-status]").forEach((status) => {
      if (status.dataset.state) status.textContent = dict["preview." + status.dataset.state];
    });
    try { window.localStorage.setItem("portfolio-lang", language); } catch (_) {}
  }

  function setAppearance(mode) {
    const allowed = ["system", "light", "dark"].includes(mode) ? mode : "system";
    root.dataset.appearance = allowed;
    const select = document.getElementById("appearance-mode");
    if (select) select.value = allowed;
    try { window.localStorage.setItem("portfolio-appearance", allowed); } catch (_) {}
  }

  document.querySelectorAll("[data-language]").forEach((button) => {
    button.addEventListener("click", () => applyLanguage(button.getAttribute("data-language")));
  });

  const appearanceSelect = document.getElementById("appearance-mode");
  if (appearanceSelect) {
    appearanceSelect.addEventListener("change", (event) => setAppearance(event.currentTarget.value));
  }

  setAppearance(localValue("portfolio-appearance") || "system");
  applyLanguage(localValue("portfolio-lang") || (navigator.language && navigator.language.toLowerCase().startsWith("en") ? "en" : "de"));
  if (year) year.textContent = String(new Date().getFullYear());

  function setStatus(container, state) {
    const status = container.querySelector("[data-preview-status]");
    status.dataset.state = state;
    status.textContent = state ? copy[language]["preview." + state] : "";
  }

  function unloadPreview() {
    clearTimeout(leaveTimer);
    frame?.remove();
    frame = null;
    setStatus(viewport.parentElement, "");
    setStatus(dialog, "");
  }

  function closePreview(event) {
    // Let Grow handle Escape first when its own menu or dialog is open.
    if (event.key !== "Escape" || event.defaultPrevented || !frame) return;
    event.preventDefault();
    if (dialog.open) dialog.close();
    else {
      unloadPreview();
      start.focus({ preventScroll: true });
    }
  }

  function loadPreview(container) {
    const enlarged = container === dialog;
    const header = enlarged ? dialog : viewport.parentElement;
    const next = template.content.querySelector("iframe").cloneNode();
    frame = next;
    next.title = copy[language]["grow.frameTitle"];
    next.tabIndex = -1;
    setStatus(header, "loading");
    next.addEventListener("load", () => {
      if (frame !== next) return;
      const doc = next.contentDocument;
      if (!doc?.querySelector("main")) {
        unloadPreview();
        setStatus(header, "unavailable");
        return;
      }
      doc.defaultView.addEventListener("keydown", closePreview);
      next.classList.add("is-ready");
      setStatus(header, "ready");
      if (enlarged) {
        next.tabIndex = 0;
        next.focus();
      }
    });
    next.src = website.href;
    container.append(next);
  }

  viewport.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "touch" || dialog.open) return;
    clearTimeout(leaveTimer);
    if (!frame) loadPreview(viewport);
  });

  viewport.addEventListener("pointerleave", () => {
    if (!dialog.open && frame) leaveTimer = setTimeout(unloadPreview, 500);
  });

  start.addEventListener("click", () => {
    unloadPreview();
    dialog.showModal();
    loadPreview(dialog);
  });
  document.addEventListener("keydown", closePreview);
  dialog.querySelector(".preview-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    unloadPreview();
    start.focus({ preventScroll: true });
  });
})();
