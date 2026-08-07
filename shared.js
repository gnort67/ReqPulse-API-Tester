// ReqPulse — shared utilities (used by popup.js and webview.js)

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function formatBytes(bytes) {
  if (!bytes || bytes < 0) return "0 B";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1024 / 1024).toFixed(2) + " MB";
}

function b64EncodeUnicode(str) {
  return btoa(unescape(encodeURIComponent(str)));
}

function methodClass(method) {
  return "m-" + String(method || "get").toLowerCase();
}

function statusClass(status) {
  if (!status || status === 0) return "serr";
  if (status >= 200 && status < 300) return "s2xx";
  if (status >= 300 && status < 400) return "s3xx";
  if (status >= 400 && status < 500) return "s4xx";
  return "s5xx";
}

function uid() {
  return "id" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function formatDateTime(ts, lang) {
  const locale = lang === "vi" ? "vi-VN" : "en-US";
  try {
    return new Intl.DateTimeFormat(locale, {
      year: "numeric", month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit"
    }).format(new Date(ts));
  } catch (e) {
    return new Date(ts).toLocaleString();
  }
}

/**
 * Syntax-highlight a JSON.stringify(..., null, 2) string.
 * Safe against injection: every matched token is escaped individually,
 * and the untouched structural characters ({}[],:\s) carry no HTML risk.
 */
function highlightJSON(jsonStr) {
  const pattern = /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g;
  return jsonStr.replace(pattern, (match) => {
    let cls = "tok-number";
    if (/^"/.test(match)) {
      cls = /:$/.test(match) ? "tok-key" : "tok-string";
    } else if (/^(true|false)$/.test(match)) {
      cls = "tok-boolean";
    } else if (/^null$/.test(match)) {
      cls = "tok-null";
    }
    return '<span class="' + cls + '">' + escapeHtml(match) + "</span>";
  });
}

/**
 * Build a collapsible tree view (DOM) for arbitrary JSON-parsed data.
 * All text is inserted via textContent, so it is inherently XSS-safe.
 */
function createTreeView(data) {
  const root = document.createElement("div");
  root.className = "tree-root";
  root.appendChild(renderTreeNode(data, null));
  return root;
}

function renderTreeNode(value, key) {
  const wrap = document.createElement("div");
  const isObj = value !== null && typeof value === "object";
  wrap.className = "tree-node" + (isObj ? "" : " leaf");

  const line = document.createElement("div");
  line.className = "tree-line";

  if (isObj) {
    const isArray = Array.isArray(value);
    const entries = isArray ? value.map((v, i) => [i, v]) : Object.entries(value);

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "tree-toggle";
    toggle.innerHTML = icon("chevronDown", 12);
    toggle.addEventListener("click", () => {
      const collapsed = wrap.classList.toggle("collapsed");
      toggle.innerHTML = icon(collapsed ? "chevronRight" : "chevronDown", 12);
    });
    line.appendChild(toggle);

    if (key !== null) {
      const keyEl = document.createElement("span");
      keyEl.className = "tok-key tree-key";
      keyEl.textContent = (isArray ? key : '"' + key + '"') + ": ";
      line.appendChild(keyEl);
    }

    const openEl = document.createElement("span");
    openEl.className = "tree-bracket";
    openEl.textContent = isArray ? "[" : "{";
    line.appendChild(openEl);

    const summaryEl = document.createElement("span");
    summaryEl.className = "tree-summary";
    const noun = isArray ? (entries.length === 1 ? " item" : " items") : (entries.length === 1 ? " key" : " keys");
    summaryEl.textContent = " " + entries.length + noun;
    line.appendChild(summaryEl);

    wrap.appendChild(line);

    const childrenEl = document.createElement("div");
    childrenEl.className = "tree-children";
    entries.forEach(([k, v]) => childrenEl.appendChild(renderTreeNode(v, k)));
    wrap.appendChild(childrenEl);

    const closeEl = document.createElement("div");
    closeEl.className = "tree-close";
    closeEl.textContent = isArray ? "]" : "}";
    wrap.appendChild(closeEl);
  } else {
    if (key !== null) {
      const keyEl = document.createElement("span");
      keyEl.className = "tok-key tree-key";
      keyEl.textContent = (typeof key === "number" ? key : '"' + key + '"') + ": ";
      line.appendChild(keyEl);
    }
    const valEl = document.createElement("span");
    let cls = "tok-number";
    let text;
    if (value === null) { cls = "tok-null"; text = "null"; }
    else if (typeof value === "boolean") { cls = "tok-boolean"; text = String(value); }
    else if (typeof value === "string") { cls = "tok-string"; text = '"' + value + '"'; }
    else { text = String(value); }
    valEl.className = cls;
    valEl.textContent = text;
    line.appendChild(valEl);
    wrap.appendChild(line);
  }

  return wrap;
}
