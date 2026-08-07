// ReqPulse — main application logic
// Author: gnort67

(() => {
  "use strict";

  /* ============================================================
     State
     ============================================================ */
  const DEFAULT_SETTINGS = {
    theme: "auto",
    language: "en",
    fontSize: "md",
    glass: "medium",
    timeout: 30
  };

  let settings = { ...DEFAULT_SETTINGS };
  let history = [];
  let collections = [];

  let currentController = null;
  let isSending = false;
  let lastResponse = null; // { rawText, isJson, prettyText, parsedData }

  const appEl = document.getElementById("app");

  /* ============================================================
     Small utilities
     ============================================================ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // escapeHtml, formatBytes, b64EncodeUnicode, methodClass, statusClass,
  // uid, formatDateTime(ts, lang) and highlightJSON() all come from shared.js

  function showToast(message, type) {
    const container = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = "toast" + (type ? " " + type : "");
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.2s ease";
      setTimeout(() => el.remove(), 220);
    }, 2400);
  }

  function showModal(el) { el.classList.remove("hidden"); }
  function hideModal(el) { el.classList.add("hidden"); }

  let confirmCallback = null;
  function showConfirm(text, onConfirm) {
    $("#confirm-dialog-text").textContent = text;
    confirmCallback = onConfirm;
    showModal($("#confirm-dialog"));
  }

  /* ============================================================
     Icons injection
     ============================================================ */
  function renderIcons(root = document) {
    $$("[data-icon]", root).forEach((el) => {
      const name = el.getAttribute("data-icon");
      const size = el.getAttribute("data-icon-size") ? parseInt(el.getAttribute("data-icon-size"), 10) : 18;
      el.innerHTML = icon(name, size);
    });
  }

  /* ============================================================
     KV list manager (params / headers / form body)
     ============================================================ */
  function createKVManager({ listEl, emptyEl, addBtn, keyPlaceholderKey, valPlaceholderKey, onChange }) {
    let items = [];
    const rowEls = new Map(); // item.id -> { row, toggle, keyInput, valInput }

    function updateEmptyState() {
      if (items.length === 0) {
        emptyEl.classList.remove("hidden");
        listEl.classList.add("hidden");
      } else {
        emptyEl.classList.add("hidden");
        listEl.classList.remove("hidden");
      }
    }

    function buildRow(item, animate) {
      const row = document.createElement("div");
      row.className = "kv-row" + (animate ? " kv-row-enter" : "");

      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "kv-toggle" + (item.enabled ? " checked" : "");
      toggle.innerHTML = item.enabled ? icon("check", 11) : "";
      toggle.setAttribute("aria-label", "toggle");
      toggle.addEventListener("click", () => {
        item.enabled = !item.enabled;
        toggle.classList.toggle("checked", item.enabled);
        toggle.innerHTML = item.enabled ? icon("check", 11) : "";
        fire();
      });

      const keyInput = document.createElement("input");
      keyInput.type = "text";
      keyInput.placeholder = t(keyPlaceholderKey);
      keyInput.value = item.key;
      keyInput.spellcheck = false;
      keyInput.addEventListener("input", (e) => {
        item.key = e.target.value;
        fire();
      });

      const valInput = document.createElement("input");
      valInput.type = "text";
      valInput.placeholder = t(valPlaceholderKey);
      valInput.value = item.value;
      valInput.spellcheck = false;
      valInput.addEventListener("input", (e) => {
        item.value = e.target.value;
        fire();
      });

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "kv-remove";
      removeBtn.innerHTML = icon("x", 14);
      removeBtn.addEventListener("click", () => {
        items = items.filter((i) => i.id !== item.id);
        const refs = rowEls.get(item.id);
        if (refs) refs.row.remove();
        rowEls.delete(item.id);
        updateEmptyState();
        fire();
      });

      row.append(toggle, keyInput, valInput, removeBtn);
      rowEls.set(item.id, { row, toggle, keyInput, valInput });
      return row;
    }

    // Full rebuild — only used for bulk loads (setItems), never while typing,
    // so it never steals focus out from under the person.
    function render() {
      listEl.innerHTML = "";
      rowEls.clear();
      items.forEach((item) => listEl.appendChild(buildRow(item, false)));
      updateEmptyState();
    }

    // Append exactly one new row without touching any existing row's DOM —
    // this is what keeps focus/caret position intact while typing.
    function appendItem(item, animate) {
      items.push(item);
      listEl.appendChild(buildRow(item, animate));
      updateEmptyState();
    }

    function fire() { if (onChange) onChange(); }

    if (addBtn) {
      addBtn.addEventListener("click", () => {
        const item = { id: uid(), enabled: true, key: "", value: "" };
        appendItem(item, true);
        const refs = rowEls.get(item.id);
        if (refs) refs.keyInput.focus();
      });
    }

    return {
      getAll: () => items,
      getEnabled: () => items.filter((i) => i.enabled && i.key.trim() !== ""),
      setItems: (arr) => {
        items = (arr || []).map((i) => ({
          id: uid(), enabled: i.enabled !== false, key: i.key || "", value: i.value || ""
        }));
        render();
      },
      clear: () => { items = []; render(); },
      render
    };
  }

  const paramsManager = createKVManager({
    listEl: document.getElementById("params-list"),
    emptyEl: document.getElementById("params-empty"),
    addBtn: document.getElementById("params-add"),
    keyPlaceholderKey: "key_placeholder",
    valPlaceholderKey: "value_placeholder"
  });

  const headersManager = createKVManager({
    listEl: document.getElementById("headers-list"),
    emptyEl: document.getElementById("headers-empty"),
    addBtn: document.getElementById("headers-add"),
    keyPlaceholderKey: "key_placeholder",
    valPlaceholderKey: "value_placeholder"
  });

  const bodyKVManager = createKVManager({
    listEl: document.getElementById("body-kv-list"),
    emptyEl: document.createElement("div"), // body kv uses its own hint element, unused here
    addBtn: document.getElementById("body-kv-add"),
    keyPlaceholderKey: "key_placeholder",
    valPlaceholderKey: "value_placeholder"
  });

  /* ============================================================
     Navigation (top-level views)
     ============================================================ */
  function switchView(view) {
    $$(".navbtn").forEach((b) => b.classList.toggle("active", b.dataset.view === view));
    $$(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + view));
    if (view === "saved") renderSavedList();
    if (view === "history") renderHistoryList();
  }
  $$(".navbtn").forEach((btn) => btn.addEventListener("click", () => switchView(btn.dataset.view)));

  /* ============================================================
     Request sub-tabs
     ============================================================ */
  $$("#request-tabstrip .tabbtn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$("#request-tabstrip .tabbtn").forEach((b) => b.classList.toggle("active", b === btn));
      $$(".tabpanel").forEach((p) => p.classList.toggle("active", p.dataset.panel === btn.dataset.tab));
    });
  });

  /* Response sub-tabs */
  $$(".tabstrip.small .tabbtn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".tabstrip.small .tabbtn").forEach((b) => b.classList.toggle("active", b === btn));
      $$("[data-rpanel]").forEach((p) => p.classList.toggle("hidden", p.dataset.rpanel !== btn.dataset.rtab));
      document.getElementById("resp-view-mode").classList.toggle("hidden", btn.dataset.rtab !== "body");
    });
  });

  /* ============================================================
     Method select coloring
     ============================================================ */
  const methodSelect = document.getElementById("method-select");
  methodSelect.addEventListener("change", () => {
    methodSelect.setAttribute("data-method", methodSelect.value);
    syncBodyAvailability();
  });

  function syncBodyAvailability() {
    // no hard restriction — user may still choose a body type; we simply
    // omit the body automatically for GET/HEAD when actually sending.
  }

  /* ============================================================
     Body type panel
     ============================================================ */
  const bodyTypeSelect = document.getElementById("body-type-select");
  const bodyNoneHint = document.getElementById("body-none-hint");
  const bodyTextarea = document.getElementById("body-textarea");
  const bodyKvList = document.getElementById("body-kv-list");
  const bodyKvAdd = document.getElementById("body-kv-add");
  const bodyFormatBtn = document.getElementById("body-format-btn");

  function updateBodyTypeUI() {
    const val = bodyTypeSelect.value;
    bodyNoneHint.classList.toggle("hidden", val !== "none");
    bodyTextarea.classList.toggle("hidden", !(val === "json" || val === "text"));
    bodyKvList.classList.toggle("hidden", !(val === "form" || val === "formdata"));
    bodyKvAdd.classList.toggle("hidden", !(val === "form" || val === "formdata"));
    bodyFormatBtn.classList.toggle("hidden", val !== "json");
    if (val === "form" || val === "formdata") bodyKVManager.render();
  }
  bodyTypeSelect.addEventListener("change", updateBodyTypeUI);

  bodyFormatBtn.addEventListener("click", () => {
    try {
      const parsed = JSON.parse(bodyTextarea.value);
      bodyTextarea.value = JSON.stringify(parsed, null, 2);
    } catch (e) {
      showToast(t("toast_invalid_json"), "error");
    }
  });

  /* ============================================================
     Auth panel
     ============================================================ */
  const authTypeSelect = document.getElementById("auth-type-select");
  const authNoneHint = document.getElementById("auth-none-hint");
  const authBearer = document.getElementById("auth-bearer");
  const authBasic = document.getElementById("auth-basic");
  const authApikey = document.getElementById("auth-apikey");

  function updateAuthTypeUI() {
    const val = authTypeSelect.value;
    authNoneHint.classList.toggle("hidden", val !== "none");
    authBearer.classList.toggle("hidden", val !== "bearer");
    authBasic.classList.toggle("hidden", val !== "basic");
    authApikey.classList.toggle("hidden", val !== "apikey");
  }
  authTypeSelect.addEventListener("change", updateAuthTypeUI);

  /* ============================================================
     Building the request
     ============================================================ */
  function normalizeUrl(raw) {
    let s = raw.trim();
    if (!s) return null;
    if (!/^https?:\/\//i.test(s)) s = "https://" + s;
    return s;
  }

  function buildFinalUrl() {
    const base = normalizeUrl(document.getElementById("url-input").value);
    if (!base) return null;
    let url;
    try {
      url = new URL(base);
    } catch (e) {
      return null;
    }
    paramsManager.getEnabled().forEach((p) => url.searchParams.append(p.key, p.value));

    if (authTypeSelect.value === "apikey") {
      const addTo = document.getElementById("auth-apikey-addto").value;
      const key = document.getElementById("auth-apikey-key").value.trim();
      const val = document.getElementById("auth-apikey-value").value;
      if (addTo === "query" && key) url.searchParams.append(key, val);
    }
    return url;
  }

  function buildHeaders() {
    const headers = {};
    headersManager.getEnabled().forEach((h) => { headers[h.key] = h.value; });

    const hasHeaderCI = (name) => Object.keys(headers).some((k) => k.toLowerCase() === name.toLowerCase());

    const authType = authTypeSelect.value;
    if (authType === "bearer") {
      const token = document.getElementById("auth-token").value.trim();
      if (token && !hasHeaderCI("authorization")) headers["Authorization"] = "Bearer " + token;
    } else if (authType === "basic") {
      const user = document.getElementById("auth-username").value;
      const pass = document.getElementById("auth-password").value;
      if ((user || pass) && !hasHeaderCI("authorization")) {
        headers["Authorization"] = "Basic " + b64EncodeUnicode(user + ":" + pass);
      }
    } else if (authType === "apikey") {
      const addTo = document.getElementById("auth-apikey-addto").value;
      const key = document.getElementById("auth-apikey-key").value.trim();
      const val = document.getElementById("auth-apikey-value").value;
      if (addTo === "header" && key && !hasHeaderCI(key)) headers[key] = val;
    }
    return headers;
  }

  function buildBody(method, headers) {
    const type = bodyTypeSelect.value;
    if (method === "GET" || method === "HEAD") return { body: undefined, headers };
    const hasHeaderCI = (name) => Object.keys(headers).some((k) => k.toLowerCase() === name.toLowerCase());

    if (type === "none") return { body: undefined, headers };

    if (type === "json") {
      const raw = bodyTextarea.value;
      if (raw.trim() === "") return { body: undefined, headers };
      try {
        JSON.parse(raw);
      } catch (e) {
        return { error: "invalid_json" };
      }
      if (!hasHeaderCI("content-type")) headers["Content-Type"] = "application/json";
      return { body: raw, headers };
    }

    if (type === "text") {
      const raw = bodyTextarea.value;
      if (!hasHeaderCI("content-type")) headers["Content-Type"] = "text/plain";
      return { body: raw, headers };
    }

    if (type === "form") {
      const usp = new URLSearchParams();
      bodyKVManager.getEnabled().forEach((i) => usp.append(i.key, i.value));
      if (!hasHeaderCI("content-type")) headers["Content-Type"] = "application/x-www-form-urlencoded";
      return { body: usp.toString(), headers };
    }

    if (type === "formdata") {
      const fd = new FormData();
      bodyKVManager.getEnabled().forEach((i) => fd.append(i.key, i.value));
      return { body: fd, headers }; // let the browser set the multipart boundary
    }

    return { body: undefined, headers };
  }

  function collectRequestState() {
    return {
      method: methodSelect.value,
      url: document.getElementById("url-input").value,
      params: paramsManager.getAll(),
      headers: headersManager.getAll(),
      bodyType: bodyTypeSelect.value,
      bodyText: bodyTextarea.value,
      bodyKV: bodyKVManager.getAll(),
      authType: authTypeSelect.value,
      auth: {
        token: document.getElementById("auth-token").value,
        username: document.getElementById("auth-username").value,
        password: document.getElementById("auth-password").value,
        apikeyKey: document.getElementById("auth-apikey-key").value,
        apikeyValue: document.getElementById("auth-apikey-value").value,
        apikeyAddTo: document.getElementById("auth-apikey-addto").value
      }
    };
  }

  function loadRequestState(reqState) {
    if (!reqState) return;
    methodSelect.value = reqState.method || "GET";
    methodSelect.setAttribute("data-method", methodSelect.value);
    document.getElementById("url-input").value = reqState.url || "";
    paramsManager.setItems(reqState.params || []);
    headersManager.setItems(reqState.headers || []);
    bodyTypeSelect.value = reqState.bodyType || "none";
    bodyTextarea.value = reqState.bodyText || "";
    bodyKVManager.setItems(reqState.bodyKV || []);
    authTypeSelect.value = reqState.authType || "none";
    const auth = reqState.auth || {};
    document.getElementById("auth-token").value = auth.token || "";
    document.getElementById("auth-username").value = auth.username || "";
    document.getElementById("auth-password").value = auth.password || "";
    document.getElementById("auth-apikey-key").value = auth.apikeyKey || "";
    document.getElementById("auth-apikey-value").value = auth.apikeyValue || "";
    document.getElementById("auth-apikey-addto").value = auth.apikeyAddTo || "header";
    updateBodyTypeUI();
    updateAuthTypeUI();
    switchView("request");
    $$("#request-tabstrip .tabbtn").forEach((b, idx) => b.classList.toggle("active", idx === 0));
    $$(".tabpanel").forEach((p) => p.classList.toggle("active", p.dataset.panel === "params"));
  }

  /* ============================================================
     Sending the request
     ============================================================ */
  const sendBtn = document.getElementById("send-btn");
  const sendBtnLabel = document.getElementById("send-btn-label");
  const responseEmpty = document.getElementById("response-empty");
  const responseLoading = document.getElementById("response-loading");
  const responseContent = document.getElementById("response-content");

  function setLoadingUI(loading) {
    isSending = loading;
    sendBtn.classList.toggle("is-loading", loading);
    sendBtnLabel.textContent = loading ? t("btn_sending") : t("btn_send");
    if (loading) {
      responseEmpty.classList.add("hidden");
      responseContent.classList.add("hidden");
      responseLoading.classList.remove("hidden");
    } else {
      responseLoading.classList.add("hidden");
    }
  }

  sendBtn.addEventListener("click", () => {
    if (isSending) {
      if (currentController) currentController.abort();
      return;
    }
    sendRequest();
  });

  async function sendRequest() {
    const finalUrl = buildFinalUrl();
    if (!finalUrl) {
      showToast(t("toast_invalid_url"), "error");
      return;
    }

    const method = methodSelect.value;
    let headers = buildHeaders();
    const bodyResult = buildBody(method, headers);
    if (bodyResult.error === "invalid_json") {
      showToast(t("toast_invalid_json"), "error");
      return;
    }
    headers = bodyResult.headers;

    setLoadingUI(true);
    const controller = new AbortController();
    currentController = controller;
    let timedOut = false;
    const timeoutMs = (settings.timeout || 30) * 1000;
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);

    const startedAt = performance.now();
    let record = {
      id: uid(),
      ts: Date.now(),
      method,
      url: finalUrl.toString(),
      request: collectRequestState()
    };

    try {
      const resp = await fetch(finalUrl.toString(), {
        method,
        headers,
        body: bodyResult.body,
        signal: controller.signal
      });
      const elapsed = performance.now() - startedAt;
      const text = await resp.text();
      const byteLength = new TextEncoder().encode(text).length;

      renderResponseSuccess(resp, text, elapsed, byteLength);

      record.status = resp.status;
      record.ok = resp.ok;
      record.elapsed = Math.round(elapsed);
      record.size = byteLength;
      record.responseSnippet = text.slice(0, 4000);
    } catch (err) {
      const elapsed = performance.now() - startedAt;
      if (timedOut) {
        showToast(t("toast_timeout"), "error");
        renderResponseError(t("toast_timeout"), elapsed);
        record.status = 0;
        record.ok = false;
        record.elapsed = Math.round(elapsed);
        record.size = 0;
        record.responseSnippet = t("toast_timeout");
      } else if (err.name === "AbortError") {
        // user cancelled — no toast, just reset UI
        responseEmpty.classList.remove("hidden");
        record = null;
      } else {
        showToast(t("toast_network_error"), "error");
        renderResponseError(t("toast_network_error"), elapsed);
        record.status = 0;
        record.ok = false;
        record.elapsed = Math.round(elapsed);
        record.size = 0;
        record.responseSnippet = String(err.message || err);
      }
    } finally {
      clearTimeout(timer);
      currentController = null;
      setLoadingUI(false);
    }

    if (record) {
      history.unshift(record);
      if (history.length > 50) history = history.slice(0, 50);
      persistHistory();
    }
  }

  let lastResponseMeta = null; // { method, url, status, statusText, elapsed, size, headers:[[k,v]], cookies, ts }
  const viewModeSeg = document.getElementById("resp-view-mode");

  function renderResponseError(message, elapsed) {
    responseEmpty.classList.add("hidden");
    responseContent.classList.remove("hidden");
    const pill = document.getElementById("status-pill");
    pill.className = "status-pill serr";
    pill.textContent = "—";
    document.getElementById("response-time").textContent = Math.round(elapsed) + " ms";
    document.getElementById("response-size").textContent = "—";
    lastResponse = { rawText: message, isJson: false, prettyText: message, parsedData: null };
    lastResponseMeta = {
      method: methodSelect.value, url: document.getElementById("url-input").value,
      status: 0, statusText: "", elapsed: Math.round(elapsed), size: 0,
      headers: [], cookies: "", ts: Date.now()
    };
    setSegmentedValue(viewModeSeg, "text");
    updateViewModeAvailability();
    renderResponseBody();
    document.getElementById("response-headers").textContent = t("response_headers_empty");
    document.getElementById("response-cookies").textContent = t("response_cookies_empty");
  }

  function renderResponseSuccess(resp, text, elapsed, byteLength) {
    responseEmpty.classList.add("hidden");
    responseContent.classList.remove("hidden");

    const pill = document.getElementById("status-pill");
    const cls = statusClass(resp.status);
    pill.className = "status-pill " + cls;
    pill.textContent = resp.status + " " + (resp.statusText || "");

    document.getElementById("response-time").textContent = Math.round(elapsed) + " ms";
    document.getElementById("response-size").textContent = formatBytes(byteLength);

    let isJson = false;
    let prettyText = text;
    let parsedData = null;
    try {
      parsedData = JSON.parse(text);
      prettyText = JSON.stringify(parsedData, null, 2);
      isJson = true;
    } catch (e) { /* not JSON, keep raw */ }

    lastResponse = { rawText: text, isJson, prettyText, parsedData };
    setSegmentedValue(viewModeSeg, isJson ? "code" : "text");
    updateViewModeAvailability();
    renderResponseBody();

    // headers
    const headersEl = document.getElementById("response-headers");
    headersEl.innerHTML = "";
    const entries = Array.from(resp.headers.entries());
    if (entries.length === 0) {
      headersEl.textContent = t("response_headers_empty");
    } else {
      entries.forEach(([k, v]) => {
        const line = document.createElement("div");
        line.className = "kv-line";
        const kEl = document.createElement("span"); kEl.className = "k"; kEl.textContent = k;
        const vEl = document.createElement("span"); vEl.className = "v"; vEl.textContent = v;
        line.append(kEl, vEl);
        headersEl.appendChild(line);
      });
    }

    // cookies (browsers block reading Set-Cookie via fetch for security)
    const cookiesEl = document.getElementById("response-cookies");
    const setCookie = resp.headers.get("set-cookie");
    if (setCookie) {
      cookiesEl.textContent = setCookie;
    } else {
      cookiesEl.textContent = t("response_cookies_empty");
    }

    lastResponseMeta = {
      method: methodSelect.value, url: document.getElementById("url-input").value,
      status: resp.status, statusText: resp.statusText || "",
      elapsed: Math.round(elapsed), size: byteLength,
      headers: entries, cookies: setCookie || "", ts: Date.now()
    };
  }

  function updateViewModeAvailability() {
    const isJson = !!(lastResponse && lastResponse.isJson);
    $$("button", viewModeSeg).forEach((b) => {
      const needsJson = b.dataset.value === "code" || b.dataset.value === "tree";
      b.disabled = needsJson && !isJson;
      b.classList.toggle("disabled", needsJson && !isJson);
    });
  }

  function renderResponseBody() {
    const bodyEl = document.getElementById("response-body");
    const treeEl = document.getElementById("response-tree");
    const mode = viewModeSeg.getAttribute("data-value");
    if (!lastResponse) return;

    if (mode === "tree" && lastResponse.isJson) {
      bodyEl.classList.add("hidden");
      treeEl.classList.remove("hidden");
      treeEl.innerHTML = "";
      treeEl.appendChild(createTreeView(lastResponse.parsedData));
      return;
    }

    treeEl.classList.add("hidden");
    bodyEl.classList.remove("hidden");
    if (mode === "code" && lastResponse.isJson) {
      bodyEl.innerHTML = highlightJSON(lastResponse.prettyText);
    } else {
      bodyEl.textContent = lastResponse.isJson ? lastResponse.prettyText : lastResponse.rawText;
    }
  }

  wireSegmented(viewModeSeg, () => renderResponseBody());

  document.getElementById("resp-copy-btn").addEventListener("click", async () => {
    if (!lastResponse) return;
    try {
      await navigator.clipboard.writeText(lastResponse.rawText);
      showToast(t("toast_copied"), "success");
    } catch (e) {
      showToast(t("toast_error_generic"), "error");
    }
  });

  document.getElementById("resp-download-btn").addEventListener("click", () => {
    if (!lastResponse) return;
    const blob = new Blob([lastResponse.rawText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "reqpulse-response-" + Date.now() + (lastResponse.isJson ? ".json" : ".txt");
    a.click();
    URL.revokeObjectURL(url);
  });

  /* ============================================================
     Save / Saved requests
     ============================================================ */
  let saveDialogMode = "create"; // "create" | "rename"
  let renameTargetId = null;

  document.getElementById("save-btn").addEventListener("click", () => {
    saveDialogMode = "create";
    const url = document.getElementById("url-input").value.trim();
    if (!url) { showToast(t("toast_invalid_url"), "error"); return; }
    document.getElementById("save-name-input").value = "";
    showModal(document.getElementById("save-dialog"));
    document.getElementById("save-name-input").focus();
  });

  document.getElementById("save-cancel-btn").addEventListener("click", () => {
    hideModal(document.getElementById("save-dialog"));
  });

  document.getElementById("save-confirm-btn").addEventListener("click", () => {
    const name = document.getElementById("save-name-input").value.trim();
    if (!name) { showToast(t("toast_name_required"), "error"); return; }

    if (saveDialogMode === "create") {
      const entry = {
        id: uid(),
        name,
        createdAt: Date.now(),
        request: collectRequestState()
      };
      collections.unshift(entry);
      persistCollections();
      showToast(t("toast_saved"), "success");
    } else if (saveDialogMode === "rename" && renameTargetId) {
      const item = collections.find((c) => c.id === renameTargetId);
      if (item) {
        item.name = name;
        persistCollections();
        showToast(t("toast_renamed"), "success");
      }
    }
    renderSavedList();
    hideModal(document.getElementById("save-dialog"));
  });

  function renderSavedList() {
    const listEl = document.getElementById("saved-list");
    const emptyEl = document.getElementById("saved-empty");
    listEl.innerHTML = "";
    if (collections.length === 0) {
      emptyEl.classList.remove("hidden");
      listEl.classList.add("hidden");
      return;
    }
    emptyEl.classList.add("hidden");
    listEl.classList.remove("hidden");

    collections.forEach((item) => {
      const card = document.createElement("div");
      card.className = "item-card";

      const badge = document.createElement("span");
      badge.className = "method-badge " + methodClass(item.request.method);
      badge.textContent = item.request.method;

      const info = document.createElement("div");
      info.className = "item-info";
      const nameEl = document.createElement("div"); nameEl.className = "item-name"; nameEl.textContent = item.name;
      const urlEl = document.createElement("div"); urlEl.className = "item-url"; urlEl.textContent = item.request.url;
      info.append(nameEl, urlEl);

      const actions = document.createElement("div");
      actions.className = "item-actions";

      const renameBtn = document.createElement("button");
      renameBtn.className = "icon-btn sm";
      renameBtn.title = t("rename_action");
      renameBtn.innerHTML = icon("edit", 14);
      renameBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        saveDialogMode = "rename";
        renameTargetId = item.id;
        document.getElementById("save-name-input").value = item.name;
        showModal(document.getElementById("save-dialog"));
        document.getElementById("save-name-input").focus();
      });

      const delBtn = document.createElement("button");
      delBtn.className = "icon-btn sm";
      delBtn.title = t("delete_action");
      delBtn.innerHTML = icon("trash", 14);
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        showConfirm(t("delete_action") + "?", () => {
          collections = collections.filter((c) => c.id !== item.id);
          persistCollections();
          renderSavedList();
          showToast(t("toast_deleted"), "success");
        });
      });

      actions.append(renameBtn, delBtn);
      card.append(badge, info, actions);
      card.addEventListener("click", () => loadRequestState(item.request));
      listEl.appendChild(card);
    });
  }

  /* ============================================================
     History
     ============================================================ */
  function renderHistoryList() {
    const listEl = document.getElementById("history-list");
    const emptyEl = document.getElementById("history-empty");
    listEl.innerHTML = "";
    if (history.length === 0) {
      emptyEl.classList.remove("hidden");
      listEl.classList.add("hidden");
      return;
    }
    emptyEl.classList.add("hidden");
    listEl.classList.remove("hidden");

    history.forEach((item) => {
      const card = document.createElement("div");
      card.className = "item-card";

      const badge = document.createElement("span");
      badge.className = "method-badge " + methodClass(item.method);
      badge.textContent = item.method;

      const info = document.createElement("div");
      info.className = "item-info";
      const urlEl = document.createElement("div"); urlEl.className = "item-name"; urlEl.textContent = item.url;
      const sub = document.createElement("div"); sub.className = "item-sub";
      const dot = document.createElement("span"); dot.className = "status-dot " + statusClass(item.status);
      const subText = document.createElement("span"); subText.className = "item-url";
      subText.textContent = (item.status || t("status_failed")) + " · " + item.elapsed + " ms · " + formatDateTime(item.ts, currentLang);
      sub.append(dot, subText);
      info.append(urlEl, sub);

      const actions = document.createElement("div");
      actions.className = "item-actions";
      const delBtn = document.createElement("button");
      delBtn.className = "icon-btn sm";
      delBtn.title = t("delete_action");
      delBtn.innerHTML = icon("trash", 14);
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        history = history.filter((h) => h.id !== item.id);
        persistHistory();
        renderHistoryList();
      });
      actions.append(delBtn);

      card.append(badge, info, actions);
      card.addEventListener("click", () => loadRequestState(item.request));
      listEl.appendChild(card);
    });
  }

  document.getElementById("clear-history-btn").addEventListener("click", () => {
    if (history.length === 0) return;
    showConfirm(t("confirm_clear_history"), () => {
      history = [];
      persistHistory();
      renderHistoryList();
    });
  });

  /* ============================================================
     Settings — segmented controls
     ============================================================ */
  function setSegmentedValue(containerEl, value) {
    containerEl.setAttribute("data-value", value);
    $$("button", containerEl).forEach((b) => b.classList.toggle("active", b.dataset.value === value));
  }
  function wireSegmented(containerEl, cb) {
    $$("button", containerEl).forEach((b) => {
      b.addEventListener("click", () => {
        setSegmentedValue(containerEl, b.dataset.value);
        cb(b.dataset.value);
      });
    });
  }

  function computeEffectiveTheme(themeSetting) {
    if (themeSetting === "light" || themeSetting === "dark") return themeSetting;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function applyTheme() {
    appEl.setAttribute("data-theme", computeEffectiveTheme(settings.theme));
  }

  const langSeg = document.getElementById("lang-segmented");
  const themeSeg = document.getElementById("theme-segmented");
  const fontSeg = document.getElementById("fontsize-segmented");
  const glassSeg = document.getElementById("glass-segmented");

  wireSegmented(langSeg, (val) => {
    settings.language = val;
    currentLang = val;
    applyI18n(val);
    renderIcons();
    setLoadingUI(false);
    renderSavedList();
    renderHistoryList();
    persistSettings();
  });

  wireSegmented(themeSeg, (val) => {
    settings.theme = val;
    applyTheme();
    persistSettings();
  });

  wireSegmented(fontSeg, (val) => {
    settings.fontSize = val;
    appEl.setAttribute("data-fontsize", val);
    persistSettings();
  });

  wireSegmented(glassSeg, (val) => {
    settings.glass = val;
    appEl.setAttribute("data-glass", val);
    persistSettings();
  });

  const timeoutRange = document.getElementById("timeout-range");
  const timeoutValue = document.getElementById("timeout-value");
  timeoutRange.addEventListener("input", () => {
    timeoutValue.textContent = timeoutRange.value + "s";
  });
  timeoutRange.addEventListener("change", () => {
    settings.timeout = parseInt(timeoutRange.value, 10);
    persistSettings();
  });

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (settings.theme === "auto") applyTheme();
  });

  /* ============================================================
     Import / Export / Reset
     ============================================================ */
  document.getElementById("export-btn").addEventListener("click", () => {
    const payload = { settings, collections, history, exportedAt: Date.now(), app: "ReqPulse" };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const date = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = "reqpulse-backup-" + date + ".json";
    a.click();
    URL.revokeObjectURL(url);
    showToast(t("toast_exported"), "success");
  });

  document.getElementById("import-btn").addEventListener("click", () => {
    document.getElementById("import-file-input").click();
  });

  document.getElementById("import-file-input").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (data.settings) settings = { ...DEFAULT_SETTINGS, ...data.settings };
        if (Array.isArray(data.collections)) collections = data.collections;
        if (Array.isArray(data.history)) history = data.history;
        persistAll();
        applyAllSettingsToUI();
        renderSavedList();
        renderHistoryList();
        showToast(t("toast_imported"), "success");
      } catch (err) {
        showToast(t("toast_invalid_file"), "error");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  });

  document.getElementById("reset-btn").addEventListener("click", () => {
    showConfirm(t("confirm_reset_all"), () => {
      settings = { ...DEFAULT_SETTINGS };
      collections = [];
      history = [];
      persistAll();
      applyAllSettingsToUI();
      renderSavedList();
      renderHistoryList();
      showToast(t("toast_reset"), "success");
    });
  });

  /* ============================================================
     Modal wiring (generic)
     ============================================================ */
  document.getElementById("confirm-cancel-btn").addEventListener("click", () => {
    hideModal(document.getElementById("confirm-dialog"));
    confirmCallback = null;
  });
  document.getElementById("confirm-ok-btn").addEventListener("click", () => {
    hideModal(document.getElementById("confirm-dialog"));
    if (confirmCallback) confirmCallback();
    confirmCallback = null;
  });
  $$(".modal-overlay").forEach((overlay) => {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) hideModal(overlay);
    });
  });

  /* ============================================================
     Persistence
     ============================================================ */
  function persistSettings() { chrome.storage.local.set({ settings }); }
  function persistHistory() { chrome.storage.local.set({ history }); }
  function persistCollections() { chrome.storage.local.set({ collections }); }
  function persistAll() { chrome.storage.local.set({ settings, history, collections }); }

  async function loadState() {
    const data = await chrome.storage.local.get(["settings", "history", "collections"]);
    settings = { ...DEFAULT_SETTINGS, ...(data.settings || {}) };
    history = data.history || [];
    collections = data.collections || [];
  }

  function applyAllSettingsToUI() {
    currentLang = settings.language;
    applyI18n(settings.language);
    setSegmentedValue(langSeg, settings.language);
    setSegmentedValue(themeSeg, settings.theme);
    setSegmentedValue(fontSeg, settings.fontSize);
    setSegmentedValue(glassSeg, settings.glass);
    applyTheme();
    appEl.setAttribute("data-fontsize", settings.fontSize);
    appEl.setAttribute("data-glass", settings.glass);
    timeoutRange.value = settings.timeout;
    timeoutValue.textContent = settings.timeout + "s";
    renderIcons();
  }

  /* ============================================================
     Init
     ============================================================ */
  async function init() {
    await loadState();
    applyAllSettingsToUI();
    updateBodyTypeUI();
    updateAuthTypeUI();
    methodSelect.setAttribute("data-method", methodSelect.value);
    document.getElementById("url-input").focus();
  }

  init();
})();
