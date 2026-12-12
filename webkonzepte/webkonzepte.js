(() => {
  const root = document.documentElement;
  const card = document.querySelector("[data-preview-card]");
  const previewRegion = document.querySelector("[data-preview-region]");
  const viewport = document.querySelector("[data-preview-viewport]");
  const iframe = document.querySelector(".preview-live");
  const toggle = document.querySelector("[data-preview-toggle]");
  const status = document.querySelector("[data-preview-status]");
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
      "hero.eyebrow": "Web & Design · Sammlung",
      "hero.title": "WebKonzepte",
      "hero.lead": "Eigenständige Webseitenideen, die Gestaltung und Bewegung erlebbar machen. Sieh dir eine Vorschau direkt im Browserfenster an oder öffne das Beispiel in voller Größe.",
      "hero.count": "1 Beispiel",
      "hero.jump": "Zum Beispiel",
      "showcase.eyebrow": "Webdesign zum Erkunden",
      "showcase.title": "Das erste Beispiel.",
      "showcase.lead": "Jedes Konzept erhält ein eigenes Browserfenster. Weitere Webseiten kommen hier dazu, sobald sie bereit sind.",
      "grow.imageAlt": "Grow Pflanzen-Designbeispiel",
      "grow.frameTitle": "Grow Live-Vorschau",
      "grow.category": "Webdesign-Beispiel",
      "grow.index": "01 · 01",
      "grow.description": "Ein atmosphärisches Webdesign-Beispiel mit tiefen Pflanzenmotiven, ruhigen Übergängen und mehrschichtiger Parallax-Bewegung.",
      "grow.open": "Ganzes Beispiel ansehen",
      "preview.badge": "Live-Vorschau",
      "preview.action": "Live-Vorschau laden",
      "preview.close": "Vorschau schließen",
      "preview.loading": "Live-Vorschau wird geladen …",
      "preview.hint": "Mit Maus oder Tastatur über das Fenster fahren oder die Vorschau laden.",
      "preview.ready": "Die Live-Vorschau ist bereit. Öffne das ganze Beispiel für die vollständige Ansicht.",
      "preview.unavailable": "Die eingebettete Vorschau ist nicht verfügbar. Das Vorschaubild bleibt sichtbar; das ganze Beispiel lässt sich separat öffnen.",
      "closing.text": "Noch mehr Projekte entdecken?",
      "closing.link": "Zur Projektübersicht",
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
      "hero.eyebrow": "Web & Design · Collection",
      "hero.title": "WebKonzepte",
      "hero.lead": "Independent website ideas that bring design and motion to life. Explore a preview right inside the browser window or open the full example.",
      "hero.count": "1 example",
      "hero.jump": "View example",
      "showcase.eyebrow": "Explore web design",
      "showcase.title": "The first example.",
      "showcase.lead": "Each concept gets its own browser window. More websites will appear here as they are ready.",
      "grow.imageAlt": "Grow botanical website design example",
      "grow.frameTitle": "Grow live preview",
      "grow.category": "Website design example",
      "grow.index": "01 · 01",
      "grow.description": "An atmospheric website example with deep botanical imagery, calm transitions, and layered parallax motion.",
      "grow.open": "Open the full example",
      "preview.badge": "Live preview",
      "preview.action": "Load live preview",
      "preview.close": "Close preview",
      "preview.loading": "Loading live preview …",
      "preview.hint": "Hover over or focus the window, or load the preview.",
      "preview.ready": "The live preview is ready. Open the full example to see it at full size.",
      "preview.unavailable": "The embedded preview is unavailable. The image remains visible; you can open the full example separately.",
      "closing.text": "Looking for more projects?",
      "closing.link": "Back to projects",
      "footer.projects": "Projects",
    },
  };

  let language = "de";
  let pinned = false;
  let hovering = false;
  let focused = false;
  let dismissed = false;
  let loaded = false;
  let previewFailed = false;

  function localValue(key) {
    try { return window.localStorage.getItem(key); } catch (_) { return null; }
  }

  function setText(key, value) {
    document.querySelectorAll('[data-i18n="' + key + '"]').forEach((element) => {
      element.textContent = value;
    });
    document.querySelectorAll('[data-i18n-alt="' + key + '"]').forEach((element) => {
      element.setAttribute("alt", value);
    });
    document.querySelectorAll('[data-i18n-title="' + key + '"]').forEach((element) => {
      element.setAttribute("title", value);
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
    updatePreviewState();
    try { window.localStorage.setItem("portfolio-lang", language); } catch (_) {}
  }

  function setAppearance(mode) {
    const allowed = ["system", "light", "dark"].includes(mode) ? mode : "system";
    root.dataset.appearance = allowed;
    const select = document.getElementById("appearance-mode");
    if (select) select.value = allowed;
    try { window.localStorage.setItem("portfolio-appearance", allowed); } catch (_) {}
  }

  function loadPreview() {
    if (!iframe || loaded) return;
    const source = iframe.getAttribute("data-src");
    if (!source) return;
    loaded = true;
    iframe.setAttribute("src", source);
  }

  function unloadPreview() {
    if (!iframe || !loaded) return;
    loaded = false;
    previewFailed = false;
    if (viewport) viewport.classList.remove("is-ready");
    iframe.setAttribute("aria-hidden", "true");
    iframe.setAttribute("tabindex", "-1");
    iframe.removeAttribute("src");
  }

  function updatePreviewState() {
    if (!card || !toggle) return;
    const active = pinned || (!dismissed && (hovering || focused));
    card.classList.toggle("is-preview-active", active);
    if (iframe) {
      iframe.setAttribute("aria-hidden", active ? "false" : "true");
      iframe.setAttribute("tabindex", active ? "0" : "-1");
    }
    toggle.setAttribute("aria-pressed", pinned ? "true" : "false");
    const labelElement = toggle.querySelector("[data-i18n]");
    if (labelElement) {
      labelElement.textContent = copy[language][pinned ? "preview.close" : "preview.action"];
    }
    if (active) loadPreview();
    else unloadPreview();

    if (status) {
      if (previewFailed) status.textContent = copy[language]["preview.unavailable"];
      else if (viewport && viewport.classList.contains("is-ready")) status.textContent = copy[language]["preview.ready"];
      else if (active && loaded) status.textContent = copy[language]["preview.loading"];
      else status.textContent = copy[language]["preview.hint"];
    }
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

  if (previewRegion) {
    previewRegion.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      hovering = true;
      dismissed = false;
      updatePreviewState();
    });
    previewRegion.addEventListener("pointerleave", () => {
      hovering = false;
      updatePreviewState();
    });
  }

  if (card) {
    card.addEventListener("focusin", () => {
      focused = true;
      dismissed = false;
      updatePreviewState();
    });
    card.addEventListener("focusout", (event) => {
      if (!card.contains(event.relatedTarget)) {
        focused = false;
        dismissed = false;
        updatePreviewState();
      }
    });
  }

  if (toggle) {
    toggle.addEventListener("click", () => {
      if (pinned) {
        pinned = false;
        dismissed = true;
      } else {
        pinned = true;
        dismissed = false;
      }
      updatePreviewState();
    });
  }

  if (iframe) {
    iframe.addEventListener("load", () => {
      if (!loaded || !iframe.hasAttribute("src")) return;
      try {
        const frameDocument = iframe.contentDocument;
        if (!frameDocument || !frameDocument.body) throw new Error("Preview unavailable");
        if (viewport) viewport.classList.add("is-ready");
      } catch (_) {
        previewFailed = true;
      }
      updatePreviewState();
    });
  }
})();
