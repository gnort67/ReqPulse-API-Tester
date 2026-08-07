// ReqPulse — web view page logic
// Author: gnort67

(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const pageEl = document.getElementById("page");
  let payload = null;

  function showToast(message, type) {
    const container = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = "toast" + (type ? " " + type : "");
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => el.remove(), 2400);
  }

  function setSegmentedValue(containerEl, value) {
    containerEl.setAttribute("data-value", value);
    $$("button", containerEl).forEach((b) => b.classList.toggle("active", b.dataset.value === value));
  }
  function wireSegmented(containerEl, cb) {
    $$("button", containerEl).forEach((b) => {
      b.addEventListener("click", () => {
        if (b.disabled) return;
        setSegmentedValue(containerEl, b.dataset.value);
        cb(b.dataset.value);
      });
    });
  }

  function renderIcons() {
    $$("[data-icon]").forEach((el) => {
      const name = el.getAttribute("data-icon");
      const size = el.getAttribute("data-icon-size") ? parseInt(el.getAttribute("data-icon-size"), 10) : 18;
      el.innerHTML = icon(name, size);
    });
  }

  /* ============================================================
     Theme / language (mirrors the popup's own settings so the
     web view feels consistent, but can also be changed here)
     ============================================================ */
  const themeSeg = document.getElementById("w-theme-segmented");
  const langSeg = document.getElementById("w-lang-segmented");

  function computeEffectiveTheme(themeSetting) {
    if (themeSetting === "light" || themeSetting === "dark") return themeSetting;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function applySettingsToUI(settings) {
    const theme = computeEffectiveTheme(settings.theme || "dark");
    pageEl.setAttribute("data-theme", theme);
    pageEl.setAttribute("data-glass", settings.glass || "medium");
    pageEl.setAttribute("data-fontsize", settings.fontSize || "md");
    currentLang = settings.language || "en";
    applyI18n(currentLang);
    setSegmentedValue(themeSeg, theme === "dark" ? "dark" : "light");
    setSegmentedValue(langSeg, currentLang);
    renderIcons();
  }

  wireSegmented(themeSeg, (val) => {
    pageEl.setAttribute("data-theme", val);
  });
  wireSegmented(langSeg, (val) => {
    currentLang = val;
    applyI18n(val);
    renderIcons();
    if (payload) renderAll();
  });

  /* ============================================================
     Rendering the response payload
     ============================================================ */
  const viewModeSeg = document.getElementById("w-view-mode");

  function updateViewModeAvailability() {
    const isJson = !!(payload && payload.isJson);
    $$("button", viewModeSeg).forEach((b) => {
      const needsJson = b.dataset.value === "code" || b.dataset.value === "tree";
      b.disabled = needsJson && !isJson;
      b.classList.toggle("disabled", needsJson && !isJson);
    });
  }

  function renderBody() {
    const bodyEl = document.getElementById("w-body");
    const treeEl = document.getElementById("w-tree");
    const mode = viewModeSeg.getAttribute("data-value");

    if (mode === "tree" && payload.isJson) {
      bodyEl.classList.add("hidden");
      treeEl.classList.remove("hidden");
      treeEl.innerHTML = "";
      try {
        treeEl.appendChild(createTreeView(JSON.parse(payload.prettyText)));
      } catch (e) { /* ignore */ }
      return;
    }

    treeEl.classList.add("hidden");
    bodyEl.classList.remove("hidden");
    if (mode === "code" && payload.isJson) {
      bodyEl.innerHTML = highlightJSON(payload.prettyText);
    } else {
      bodyEl.textContent = payload.isJson ? payload.prettyText : payload.rawText;
    }
  }

  wireSegmented(viewModeSeg, () => renderBody());

  function renderAll() {
    document.getElementById("w-method").textContent = payload.method;
    document.getElementById("w-method").className = "method-badge lg " + methodClass(payload.method);
    document.getElementById("w-url").textContent = payload.url;

    const pill = document.getElementById("w-status");
    pill.className = "status-pill " + statusClass(payload.status);
    pill.textContent = payload.status ? (payload.status + " " + (payload.statusText || "")) : "—";

    document.getElementById("w-time").textContent = payload.elapsed + " ms";
    document.getElementById("w-size").textContent = formatBytes(payload.size);
    document.getElementById("w-ts").textContent = formatDateTime(payload.ts, currentLang);

    setSegmentedValue(viewModeSeg, payload.isJson ? "code" : "text");
    updateViewModeAvailability();
    renderBody();

    const headersEl = document.getElementById("w-headers");
    headersEl.innerHTML = "";
    if (!payload.headers || payload.headers.length === 0) {
      headersEl.textContent = t("response_headers_empty");
    } else {
      payload.headers.forEach(([k, v]) => {
        const line = document.createElement("div");
        line.className = "kv-line";
        const kEl = document.createElement("span"); kEl.className = "k"; kEl.textContent = k;
        const vEl = document.createElement("span"); vEl.className = "v"; vEl.textContent = v;
        line.append(kEl, vEl);
        headersEl.appendChild(line);
      });
    }

    const cookiesEl = document.getElementById("w-cookies");
    cookiesEl.textContent = payload.cookies ? payload.cookies : t("response_cookies_empty");
  }

  $$(".panel-tabs .tabbtn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".panel-tabs .tabbtn").forEach((b) => b.classList.toggle("active", b === btn));
      $$("[data-rpanel]").forEach((p) => p.classList.toggle("hidden", p.dataset.rpanel !== btn.dataset.rtab));
      viewModeSeg.classList.toggle("hidden", btn.dataset.rtab !== "body");
    });
  });

  document.getElementById("w-copy").addEventListener("click", async () => {
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(payload.rawText);
      showToast(t("toast_copied"), "success");
    } catch (e) {
      showToast(t("toast_error_generic"), "error");
    }
  });

  document.getElementById("w-download").addEventListener("click", () => {
    if (!payload) return;
    const blob = new Blob([payload.rawText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "reqpulse-response-" + Date.now() + (payload.isJson ? ".json" : ".txt");
    a.click();
    URL.revokeObjectURL(url);
  });

  /* ============================================================
     Init
     ============================================================ */
  async function init() {
    renderIcons();
    let data;
    try {
      data = await chrome.storage.local.get(["webview_payload"]);
    } catch (e) {
      data = {};
    }
    payload = data.webview_payload || null;

    const settings = (payload && payload.settings) || { theme: "dark", language: "en", fontSize: "md", glass: "medium" };
    applySettingsToUI(settings);

    if (!payload) {
      document.getElementById("empty-state").classList.remove("hidden");
      document.getElementById("content").classList.add("hidden");
      return;
    }

    document.getElementById("empty-state").classList.add("hidden");
    document.getElementById("content").classList.remove("hidden");
    renderAll();
  }

  init();
})();
