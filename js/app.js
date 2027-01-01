/* ==========================================================================
   Programowanie mikrokontrolerów SP58 — Interactive Enhancements
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Theme Persistence (Light / Dark)
     ------------------------------------------------------------------------ */
  const THEME_KEY = "sp58_arduino_theme";
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const btn = document.getElementById("themeToggle");
    if (btn) {
      const isDark = theme === "dark";
      btn.setAttribute("aria-label", isDark ? "Przełącz na tryb jasny" : "Przełącz na tryb ciemny");
      btn.setAttribute("title", isDark ? "Tryb jasny" : "Tryb ciemny");
      btn.setAttribute("aria-pressed", isDark ? "true" : "false");
      btn.innerHTML = isDark
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
    }
  }

  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    const preferred = saved || document.documentElement.getAttribute("data-theme") || "light";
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
     2. Toast Feedback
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
     3. Mobile Sidebar Drawer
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
     4. Reading Progress Bar & Back-to-Top Button
     ------------------------------------------------------------------------ */
  function initScrollUI() {
    const bar = document.getElementById("readingProgress");
    const topBtn = document.getElementById("backToTop");
    let ticking = false;

    function updateScrollUI() {
      ticking = false;
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (bar) {
        const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
        bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      }
      if (topBtn) {
        if (scrollTop > 360) topBtn.classList.add("visible");
        else topBtn.classList.remove("visible");
      }
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateScrollUI);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    updateScrollUI();

    if (topBtn) {
      topBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }

  /* ------------------------------------------------------------------------
     5. Arduino C++ Lightweight Tokenizer & Copy-to-Clipboard
     ------------------------------------------------------------------------ */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isSafeHref(href) {
    if (typeof href !== "string" || !href.trim()) return false;
    const trimmed = href.trim();
    if (/^https:\/\//i.test(trimmed)) return true;
    return !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  }

  function trapFocus(container, e) {
    if (e.key !== "Tab") return;
    const focusables = Array.from(
      container.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter((el) => el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  const CPP_KEYWORDS = new Set([
    "void", "int", "const", "bool", "boolean", "byte", "char", "float", "double",
    "long", "unsigned", "signed", "short", "uint8_t", "uint16_t", "uint32_t",
    "int8_t", "int16_t", "int32_t", "size_t", "enum", "struct", "static",
    "volatile", "nullptr", "sizeof", "if", "else", "for", "while", "do",
    "return", "break", "continue", "switch", "case", "default", "true", "false",
    "String"
  ]);

  const ARDUINO_FUNCS = new Set([
    "setup", "loop", "pinMode", "digitalWrite", "digitalRead", "analogWrite",
    "analogRead", "delay", "delayMicroseconds", "millis", "micros", "tone",
    "noTone", "pulseIn", "map", "constrain", "random", "randomSeed", "Serial",
    "SoftwareSerial", "EEPROM", "OneWire", "DallasTemperature", "Adafruit_NeoPixel"
  ]);

  const ARDUINO_CONSTS = new Set([
    "HIGH", "LOW", "INPUT", "OUTPUT", "INPUT_PULLUP", "A0", "A1", "A2", "A3", "A4", "A5",
    "NEO_GRB", "NEO_KHZ800"
  ]);

  function highlightArduino(code) {
    const tokenRe = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#\s*(?:include|define)\b|\b(?:0[xX][0-9A-Fa-f]+|\d+(?:\.\d+)?)\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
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
    const copiedHtml =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span>Skopiowano!</span>';

    document.querySelectorAll(".code-card").forEach((card) => {
      const codeEl = card.querySelector("pre code");
      const copyBtn = card.querySelector(".copy-btn");
      if (!codeEl) return;

      const rawText = codeEl.textContent;
      codeEl.innerHTML = highlightArduino(rawText);

      if (copyBtn) {
        const defaultHtml = copyBtn.innerHTML;
        let copyTimer = null;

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
            clearTimeout(copyTimer);
            copyBtn.classList.add("copied");
            copyBtn.innerHTML = copiedHtml;
            showToast("Kod skopiowany do schowka");
            copyTimer = setTimeout(() => {
              copyBtn.classList.remove("copied");
              copyBtn.innerHTML = defaultHtml;
            }, 1800);
          } catch (err) {
            showToast("Nie udało się skopiować kodu");
          }
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     6. Interactive Parts Checklists (localStorage per page)
     ------------------------------------------------------------------------ */
  function initPartsChecklists() {
    const pageId = document.body.getAttribute("data-page") || "page";
    document.querySelectorAll(".parts-list").forEach((list, listIdx) => {
      list.setAttribute("role", "group");
      if (!list.getAttribute("aria-label")) {
        list.setAttribute("aria-label", "Lista komponentów");
      }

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
     7. Accordion Group "Rozwiń / Zwiń wszystkie"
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
     8. Fullscreen Image Lightbox with Zoom & Keyboard Navigation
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
    let lastFocused = null;

    function show(idx) {
      const wasOpen = lb.classList.contains("open");
      if (!wasOpen) lastFocused = document.activeElement;
      current = (idx + frames.length) % frames.length;
      lbImg.classList.remove("zoomed");
      lbImg.src = frames[current].currentSrc || frames[current].src;
      lbImg.alt = frames[current].alt || "";
      lbCounter.textContent = (current + 1) + " / " + frames.length;
      lbPrev.style.display = frames.length > 1 ? "grid" : "none";
      lbNext.style.display = frames.length > 1 ? "grid" : "none";
      lb.classList.add("open");
      document.body.style.overflow = "hidden";
      if (!wasOpen) lbClose.focus();
    }

    function close() {
      lb.classList.remove("open");
      lbImg.classList.remove("zoomed");
      document.body.style.overflow = "";
      if (lastFocused && typeof lastFocused.focus === "function" && lastFocused.isConnected) {
        lastFocused.focus();
      }
      lastFocused = null;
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
      if (e.key === "Tab") {
        trapFocus(lb, e);
      } else if (e.key === "Escape") {
        close();
      } else if (e.key === "ArrowLeft") {
        show(current - 1);
      } else if (e.key === "ArrowRight") {
        show(current + 1);
      } else if (e.key === "+" || e.key === "=") {
        lbImg.classList.add("zoomed");
      } else if (e.key === "-") {
        lbImg.classList.remove("zoomed");
      }
    });
  }

  /* ------------------------------------------------------------------------
     9. Automatic Sticky Table of Contents & Scroll-Spy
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

    let tocTicking = false;
    function updateActiveToc() {
      tocTicking = false;
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const atBottom = window.innerHeight + scrollTop >= document.documentElement.scrollHeight - 8;
      let activeIdx = 0;

      if (atBottom) {
        activeIdx = targets.length - 1;
      } else {
        const offset = 150;
        for (let i = 0; i < targets.length; i++) {
          if (targets[i].getBoundingClientRect().top <= offset) {
            activeIdx = i;
          }
        }
      }
      links.forEach((l, j) => l.classList.toggle("active", j === activeIdx));
    }

    function onTocScroll() {
      if (!tocTicking) {
        tocTicking = true;
        requestAnimationFrame(updateActiveToc);
      }
    }

    window.addEventListener("scroll", onTocScroll, { passive: true });
    updateActiveToc();
  }

  /* ------------------------------------------------------------------------
     10. Global Cross-Page Search Modal (Ctrl+K / Button)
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
          '<button type="button" class="icon-btn search-close-btn" id="searchClose" aria-label="Zamknij wyszukiwarkę">✕</button>' +
        "</div>" +
        '<div id="searchResults" class="search-results"></div>' +
      "</div>";
    document.body.appendChild(modal);

    const input = document.getElementById("searchInput");
    const resultsEl = document.getElementById("searchResults");
    const closeBtn = document.getElementById("searchClose");
    let resultLinks = [];
    let selectedIdx = -1;
    let lastFocused = null;

    function norm(s) {
      return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }

    function setSelected(idx) {
      if (!resultLinks.length) {
        selectedIdx = -1;
        return;
      }
      selectedIdx = (idx + resultLinks.length) % resultLinks.length;
      resultLinks.forEach((a, i) => a.classList.toggle("selected", i === selectedIdx));
      resultLinks[selectedIdx].scrollIntoView({ block: "nearest" });
    }

    function render(query) {
      const q = norm(query.trim());
      const matches = q
        ? index.filter((item) => norm(item.title + " " + item.keywords + " " + item.snippet).includes(q))
        : index.filter((item) => !item.href.includes("#"));

      resultsEl.textContent = "";
      resultLinks = [];
      selectedIdx = -1;

      if (!matches.length) {
        const empty = document.createElement("div");
        empty.className = "search-empty";
        empty.textContent = "Brak wyników dla „" + query + "”";
        resultsEl.appendChild(empty);
        return;
      }

      const frag = document.createDocumentFragment();
      matches.forEach((item) => {
        if (!isSafeHref(item.href)) return;
        const a = document.createElement("a");
        a.className = "search-result-item";
        a.setAttribute("href", item.href);

        const titleEl = document.createElement("div");
        titleEl.className = "search-result-title";
        titleEl.textContent = item.title;

        const snippetEl = document.createElement("div");
        snippetEl.className = "search-result-snippet";
        snippetEl.textContent = item.snippet;

        a.appendChild(titleEl);
        a.appendChild(snippetEl);
        frag.appendChild(a);
        resultLinks.push(a);
      });
      resultsEl.appendChild(frag);

      if (q && resultLinks.length) {
        setSelected(0);
      }
    }

    function openSearch() {
      const openLb = document.querySelector(".lightbox.open");
      if (openLb) {
        const lbCloseBtn = document.getElementById("lbClose");
        if (lbCloseBtn) lbCloseBtn.click();
      }
      lastFocused = document.activeElement;
      modal.classList.add("open");
      document.body.style.overflow = "hidden";
      render("");
      input.value = "";
      setTimeout(() => input.focus(), 20);
    }

    function closeSearch() {
      if (!modal.classList.contains("open")) return;
      modal.classList.remove("open");
      document.body.style.overflow = "";
      if (lastFocused && typeof lastFocused.focus === "function" && lastFocused.isConnected) {
        lastFocused.focus();
      }
      lastFocused = null;
    }

    trigger.addEventListener("click", openSearch);
    closeBtn.addEventListener("click", closeSearch);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeSearch();
    });
    resultsEl.addEventListener("click", (e) => {
      if (e.target.closest(".search-result-item")) closeSearch();
    });
    input.addEventListener("input", () => render(input.value));

    modal.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        trapFocus(modal, e);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelected(selectedIdx + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelected(selectedIdx <= 0 ? resultLinks.length - 1 : selectedIdx - 1);
      } else if (e.key === "Enter" && document.activeElement === input && resultLinks.length) {
        e.preventDefault();
        const target = resultLinks[selectedIdx >= 0 ? selectedIdx : 0];
        if (target) target.click();
      }
    });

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
