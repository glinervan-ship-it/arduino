/* ==========================================================================
   Programowanie mikrokontrolerów SP58 — Interactive Enhancements
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Navigation Manifest (exact 8 pages — without "Dioda LED")
     ------------------------------------------------------------------------ */
  const PAGES = [
    { id: "index", title: "Strona główna", href: "index.html", icon: "home" },
    { id: "dioda-led", title: "Dioda LED", href: "dioda-led.html", icon: "lightbulb" },
    { id: "przycisk", title: "Przycisk", href: "przycisk.html", icon: "toggle" },
    { id: "brzeczyk", title: "Brzęczyk (Buzzer)", href: "brzeczyk.html", icon: "volume" },
    { id: "gra-rewolwerowiec", title: "Gra rewolwerowiec", href: "gra-rewolwerowiec.html", icon: "crosshair" },
    { id: "czujnik-ds18b20", title: "Czujnik DS18B20", href: "czujnik-ds18b20.html", icon: "thermometer" },
    { id: "sygnalizacja-swietlna", title: "Sygnalizacja świetlna", href: "sygnalizacja-swietlna.html", icon: "traffic" },
    { id: "dioda-rgb", title: "Dioda RGB", href: "dioda-rgb.html", icon: "palette" },
    { id: "listwa-led-8xws2812", title: "Listwa LED 8xWS2812", href: "listwa-led-8xws2812.html", icon: "sparkles" },
    { id: "fotorezystor", title: "Fotorezystor", href: "fotorezystor.html", icon: "sun" },
    { id: "edison-v3", title: "Edison V3", href: "edison-v3.html", icon: "bot" },
    { id: "parking-helikopterow", title: "Parking helikopterów", href: "parking-helikopterow.html", icon: "radio" }
  ];

  /* ------------------------------------------------------------------------
     2. Theme Persistence (Light / Dark)
     ------------------------------------------------------------------------ */
  const THEME_KEY = "sp58_arduino_theme";
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const btn = document.getElementById("themeToggle");
    if (btn) {
      btn.setAttribute("aria-label", theme === "dark" ? "Przełącz na tryb jasny" : "Przełącz na tryb ciemny");
      btn.setAttribute("title", theme === "dark" ? "Tryb jasny" : "Tryb ciemny");
      btn.innerHTML = theme === "dark"
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
    }
  }

  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    const preferred = saved || "light";
    applyTheme(preferred);

    const btn = document.getElementById("themeToggle");
    if (btn) {
      btn.addEventListener("click", () => {
        const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
        applyTheme(next);
      });
    }
  }

  /* ------------------------------------------------------------------------
     3. Toast Feedback
     ------------------------------------------------------------------------ */
  let toastTimer = null;
  function showToast(msg) {
    let el = document.getElementById("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2000);
  }

  /* ------------------------------------------------------------------------
     4. Mobile Sidebar Drawer
     ------------------------------------------------------------------------ */
  function initSidebar() {
    const sidebar = document.getElementById("sidebar");
    const toggle = document.getElementById("menuToggle");
    const backdrop = document.getElementById("sidebarBackdrop");
    if (!sidebar || !toggle || !backdrop) return;

    function openMenu() {
      sidebar.classList.add("open");
      backdrop.classList.add("visible");
      toggle.setAttribute("aria-expanded", "true");
    }
    function closeMenu() {
      sidebar.classList.remove("open");
      backdrop.classList.remove("visible");
      toggle.setAttribute("aria-expanded", "false");
    }

    toggle.addEventListener("click", () => {
      if (sidebar.classList.contains("open")) closeMenu();
      else openMenu();
    });
    backdrop.addEventListener("click", closeMenu);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && sidebar.classList.contains("open")) closeMenu();
    });
  }

  /* ------------------------------------------------------------------------
     5. Reading Progress Bar & Back-to-Top Button
     ------------------------------------------------------------------------ */
  function initScrollUI() {
    const bar = document.getElementById("readingProgress");
    const topBtn = document.getElementById("backToTop");

    function onScroll() {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (bar) {
        const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
        bar.style.width = pct.toFixed(1) + "%";
      }
      if (topBtn) {
        if (scrollTop > 360) topBtn.classList.add("visible");
        else topBtn.classList.remove("visible");
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (topBtn) {
      topBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }

  /* ------------------------------------------------------------------------
     6. Arduino C++ Lightweight Tokenizer & Copy-to-Clipboard
     ------------------------------------------------------------------------ */
  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  const CPP_KEYWORDS = new Set([
    "void", "int", "const", "bool", "boolean", "byte", "char", "float", "double",
    "long", "unsigned", "signed", "short", "if", "else", "for", "while", "do",
    "return", "break", "continue", "switch", "case", "default", "true", "false",
    "String"
  ]);

  const ARDUINO_FUNCS = new Set([
    "setup", "loop", "pinMode", "digitalWrite", "digitalRead", "analogWrite",
    "analogRead", "delay", "delayMicroseconds", "millis", "micros", "tone",
    "noTone", "pulseIn", "random", "randomSeed", "Serial", "SoftwareSerial",
    "OneWire", "DallasTemperature", "Adafruit_NeoPixel"
  ]);

  const ARDUINO_CONSTS = new Set([
    "HIGH", "LOW", "INPUT", "OUTPUT", "INPUT_PULLUP", "A0", "A1", "A2", "A3", "A4", "A5",
    "NEO_GRB", "NEO_KHZ800"
  ]);

  function highlightArduino(code) {
    const tokenRe = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#\s*(?:include|define)\b|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
    let out = "";
    let last = 0;
    let m;
    while ((m = tokenRe.exec(code)) !== null) {
      if (m.index > last) {
        out += escapeHtml(code.slice(last, m.index));
      }
      const tok = m[0];
      const safe = escapeHtml(tok);
      if (tok.startsWith("//") || tok.startsWith("/*")) {
        out += '<span class="tok-comment">' + safe + "</span>";
      } else if (tok.startsWith('"') || tok.startsWith("'")) {
        out += '<span class="tok-string">' + safe + "</span>";
      } else if (tok.startsWith("#")) {
        out += '<span class="tok-preproc">' + safe + "</span>";
      } else if (/^\d/.test(tok)) {
        out += '<span class="tok-number">' + safe + "</span>";
      } else if (CPP_KEYWORDS.has(tok)) {
        out += '<span class="tok-keyword">' + safe + "</span>";
      } else if (ARDUINO_FUNCS.has(tok)) {
        out += '<span class="tok-arduino">' + safe + "</span>";
      } else if (ARDUINO_CONSTS.has(tok)) {
        out += '<span class="tok-const">' + safe + "</span>";
      } else {
        out += safe;
      }
      last = tokenRe.lastIndex;
    }
    if (last < code.length) {
      out += escapeHtml(code.slice(last));
    }
    return out;
  }

  function initCodeBlocks() {
    document.querySelectorAll(".code-card").forEach((card) => {
      const codeEl = card.querySelector("pre code");
      const copyBtn = card.querySelector(".copy-btn");
      if (!codeEl) return;

      const rawText = codeEl.textContent;
      codeEl.innerHTML = highlightArduino(rawText);

      if (copyBtn) {
        copyBtn.addEventListener("click", async () => {
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              await navigator.clipboard.writeText(rawText);
            } else {
              const ta = document.createElement("textarea");
              ta.value = rawText;
              ta.style.position = "fixed";
              ta.style.opacity = "0";
              document.body.appendChild(ta);
              ta.select();
              document.execCommand("copy");
              document.body.removeChild(ta);
            }
            const prev = copyBtn.innerHTML;
            copyBtn.classList.add("copied");
            copyBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span>Skopiowano!</span>';
            showToast("Kod skopiowany do schowka");
            setTimeout(() => {
              copyBtn.classList.remove("copied");
              copyBtn.innerHTML = prev;
            }, 1800);
          } catch (err) {
            showToast("Nie udało się skopiować kodu");
          }
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     7. Interactive Parts Checklists (localStorage per page)
     ------------------------------------------------------------------------ */
  function initPartsChecklists() {
    const pageId = document.body.getAttribute("data-page") || "page";
    document.querySelectorAll(".parts-list").forEach((list, listIdx) => {
      const key = "sp58_parts_" + pageId + "_" + listIdx;
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem(key) || "{}"); } catch (e) {}

      list.querySelectorAll("li").forEach((li, itemIdx) => {
        if (saved[itemIdx]) li.classList.add("checked");
        li.setAttribute("role", "checkbox");
        li.setAttribute("tabindex", "0");
        li.setAttribute("aria-checked", li.classList.contains("checked") ? "true" : "false");

        function toggleItem() {
          li.classList.toggle("checked");
          const isChecked = li.classList.contains("checked");
          li.setAttribute("aria-checked", isChecked ? "true" : "false");
          saved[itemIdx] = isChecked;
          try { localStorage.setItem(key, JSON.stringify(saved)); } catch (e) {}
        }

        li.addEventListener("click", toggleItem);
        li.addEventListener("keydown", (e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            toggleItem();
          }
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     8. Accordion Group "Rozwiń / Zwiń wszystkie"
     ------------------------------------------------------------------------ */
  function initAccordionToggles() {
    document.querySelectorAll("[data-accordion-toggle]").forEach((btn) => {
      const groupId = btn.getAttribute("data-accordion-toggle");
      const group = document.getElementById(groupId);
      if (!group) return;

      function syncLabel() {
        const items = Array.from(group.querySelectorAll("details.accordion-item"));
        const allOpen = items.length > 0 && items.every((d) => d.open);
        btn.textContent = allOpen ? "Zwiń wszystkie" : "Rozwiń wszystkie";
      }

      btn.addEventListener("click", () => {
        const items = Array.from(group.querySelectorAll("details.accordion-item"));
        const allOpen = items.length > 0 && items.every((d) => d.open);
        items.forEach((d) => { d.open = !allOpen; });
        syncLabel();
      });

      group.addEventListener("toggle", syncLabel, true);
      syncLabel();
    });
  }

  /* ------------------------------------------------------------------------
     9. Fullscreen Image Lightbox with Zoom & Keyboard Navigation
     ------------------------------------------------------------------------ */
  function initLightbox() {
    const frames = Array.from(document.querySelectorAll(".media-frame img"));
    if (!frames.length) return;

    const lb = document.createElement("div");
    lb.className = "lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Podgląd obrazu");
    lb.innerHTML =
      '<div class="lightbox-bar">' +
        '<span id="lbCounter">1 / ' + frames.length + "</span>" +
        '<div class="lightbox-actions">' +
          '<button type="button" class="lightbox-btn" id="lbZoom" title="Powiększ / pomniejsz" aria-label="Powiększ lub pomniejsz">' +
            '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>' +
          "</button>" +
          '<button type="button" class="lightbox-btn" id="lbClose" title="Zamknij (Esc)" aria-label="Zamknij">' +
            '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
          "</button>" +
        "</div>" +
      "</div>" +
      '<div class="lightbox-stage">' +
        '<button type="button" class="lightbox-nav lightbox-nav--prev" id="lbPrev" aria-label="Poprzednie zdjęcie">' +
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>' +
        "</button>" +
        '<img id="lbImg" class="lightbox-img" src="" alt="">' +
        '<button type="button" class="lightbox-nav lightbox-nav--next" id="lbNext" aria-label="Następne zdjęcie">' +
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>' +
        "</button>" +
      "</div>";
    document.body.appendChild(lb);

    const lbImg = document.getElementById("lbImg");
    const lbCounter = document.getElementById("lbCounter");
    const lbPrev = document.getElementById("lbPrev");
    const lbNext = document.getElementById("lbNext");
    const lbZoom = document.getElementById("lbZoom");
    const lbClose = document.getElementById("lbClose");
    let current = 0;

    function show(idx) {
      current = (idx + frames.length) % frames.length;
      lbImg.classList.remove("zoomed");
      lbImg.src = frames[current].currentSrc || frames[current].src;
      lbImg.alt = frames[current].alt || "";
      lbCounter.textContent = (current + 1) + " / " + frames.length;
      lbPrev.style.display = frames.length > 1 ? "grid" : "none";
      lbNext.style.display = frames.length > 1 ? "grid" : "none";
      lb.classList.add("open");
      document.body.style.overflow = "hidden";
    }

    function close() {
      lb.classList.remove("open");
      lbImg.classList.remove("zoomed");
      document.body.style.overflow = "";
    }

    frames.forEach((img, idx) => {
      const fig = img.closest(".media-frame");
      if (fig) {
        fig.setAttribute("tabindex", "0");
        fig.addEventListener("click", () => show(idx));
        fig.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            show(idx);
          }
        });
      }
    });

    lbClose.addEventListener("click", close);
    lbPrev.addEventListener("click", (e) => { e.stopPropagation(); show(current - 1); });
    lbNext.addEventListener("click", (e) => { e.stopPropagation(); show(current + 1); });
    lbZoom.addEventListener("click", (e) => { e.stopPropagation(); lbImg.classList.toggle("zoomed"); });
    lbImg.addEventListener("click", (e) => { e.stopPropagation(); lbImg.classList.toggle("zoomed"); });
    lb.addEventListener("click", (e) => {
      if (e.target === lb || e.target.classList.contains("lightbox-stage")) close();
    });

    document.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") show(current - 1);
      else if (e.key === "ArrowRight") show(current + 1);
      else if (e.key === "+" || e.key === "=") lbImg.classList.add("zoomed");
      else if (e.key === "-") lbImg.classList.remove("zoomed");
    });
  }

  /* ------------------------------------------------------------------------
     10. Automatic Sticky Table of Contents & Scroll-Spy
     ------------------------------------------------------------------------ */
  function initTOC() {
    const tocList = document.getElementById("tocList");
    const tocRail = document.getElementById("tocRail");
    if (!tocList || !tocRail) return;

    const targets = Array.from(document.querySelectorAll("[data-toc]"));
    if (targets.length < 2) {
      tocRail.style.display = "none";
      const layout = document.querySelector(".content-layout");
      if (layout) layout.classList.add("content-layout--full");
      return;
    }

    const links = targets.map((el, i) => {
      if (!el.id) el.id = "sekcja-" + (i + 1);
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.className = "toc-link";
      a.href = "#" + el.id;
      a.textContent = el.getAttribute("data-toc");
      li.appendChild(a);
      tocList.appendChild(li);
      return a;
    });

    function updateActiveToc() {
      let activeIdx = 0;
      const offset = 150;
      for (let i = 0; i < targets.length; i++) {
        if (targets[i].getBoundingClientRect().top <= offset) {
          activeIdx = i;
        }
      }
      links.forEach((l, j) => l.classList.toggle("active", j === activeIdx));
    }

    window.addEventListener("scroll", updateActiveToc, { passive: true });
    updateActiveToc();
  }

  /* ------------------------------------------------------------------------
     11. Global Cross-Page Search Modal (Ctrl+K / Button)
     ------------------------------------------------------------------------ */
  function initSearch() {
    const trigger = document.getElementById("searchTrigger");
    const index = window.SP58_SEARCH_INDEX || [];
    if (!trigger) return;

    const modal = document.createElement("div");
    modal.className = "modal-overlay";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Wyszukiwarka strony");
    modal.innerHTML =
      '<div class="search-dialog">' +
        '<div class="search-input-wrap">' +
          '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
          '<input id="searchInput" class="search-input" type="search" placeholder="Szukaj projektów, czujników, komend Arduino..." autocomplete="off">' +
          '<button type="button" class="icon-btn" id="searchClose" aria-label="Zamknij wyszukiwarkę" style="width:32px;height:32px;">✕</button>' +
        "</div>" +
        '<div id="searchResults" class="search-results"></div>' +
      "</div>";
    document.body.appendChild(modal);

    const input = document.getElementById("searchInput");
    const resultsEl = document.getElementById("searchResults");
    const closeBtn = document.getElementById("searchClose");

    function norm(s) {
      return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }

    function render(query) {
      const q = norm(query.trim());
      const matches = q
        ? index.filter((item) => norm(item.title + " " + item.keywords + " " + item.snippet).includes(q))
        : index;

      if (!matches.length) {
        resultsEl.innerHTML = '<div class="search-empty">Brak wyników dla „' + escapeHtml(query) + '”</div>';
        return;
      }

      resultsEl.innerHTML = matches
        .slice(0, 12)
        .map(
          (item) =>
            '<a class="search-result-item" href="' + item.href + '">' +
              '<div class="search-result-title">' + escapeHtml(item.title) + "</div>" +
              '<div class="search-result-snippet">' + escapeHtml(item.snippet) + "</div>" +
            "</a>"
        )
        .join("");
    }

    function openSearch() {
      modal.classList.add("open");
      render("");
      input.value = "";
      setTimeout(() => input.focus(), 20);
    }

    function closeSearch() {
      modal.classList.remove("open");
    }

    trigger.addEventListener("click", openSearch);
    closeBtn.addEventListener("click", closeSearch);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeSearch();
    });
    input.addEventListener("input", () => render(input.value));

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (modal.classList.contains("open")) closeSearch();
        else openSearch();
      } else if (e.key === "Escape" && modal.classList.contains("open")) {
        closeSearch();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initSidebar();
    initScrollUI();
    initCodeBlocks();
    initPartsChecklists();
    initAccordionToggles();
    initLightbox();
    initTOC();
    initSearch();
  });
})();
