/**
 * The builder preview runs the project's code in a sandboxed frame with no `allow-same-origin`: it gets an
 * opaque origin, so it cannot read Pebblo's storage, reach into the app's page or call the API as the
 * person looking at it. Everything the builder needs from it (visual edit, errors) goes through
 * postMessage, handled by this small script added to the top of the previewed page.
 *
 * The script runs next to the project's own code, so the page can send these messages too. The builder
 * therefore treats them as untrusted: it only shows a toolbar or saves HTML it asked for, and never
 * acts on its own (no AI requests, no credits) because of a message.
 */

export const BRIDGE_ID = "__sr-bridge";
const STYLE_ID = "__sr-visual-style";
const HOVER = "__sr-hover";
const SELECTED = "__sr-selected";

/** Messages from the preview. Every one carries `sr: 1` so other postMessage traffic is ignored. */
export type FromPreview =
  | { sr: 1; type: "ready" }
  | { sr: 1; type: "log"; level: "error" | "warn"; message: string }
  | { sr: 1; type: "select"; tag: string; label: string; text: string; top: number; left: number; width: number }
  | { sr: 1; type: "deselect" }
  | { sr: 1; type: "html"; nonce: string; html: string };

export type EditOp = { op: "text"; value: string } | { op: "color"; value: string } | { op: "size"; value: number } | { op: "delete" };
/** Messages to the preview. */
export type ToPreview = { sr: 1; type: "visual"; on: boolean } | { sr: 1; type: "deselect" } | ({ sr: 1; type: "edit"; nonce: string } & EditOp);

/** Checks a message really has the shape the builder expects, with sane sizes. */
export function readMessage(data: unknown): FromPreview | null {
  if (!data || typeof data !== "object") return null;
  const m = data as Record<string, unknown>;
  if (m.sr !== 1 || typeof m.type !== "string") return null;
  const str = (v: unknown, max: number) => typeof v === "string" && v.length <= max;
  const num = (v: unknown) => typeof v === "number" && Number.isFinite(v);
  switch (m.type) {
    case "ready":
    case "deselect":
      return { sr: 1, type: m.type };
    case "log":
      return (m.level === "error" || m.level === "warn") && str(m.message, 2000) ? { sr: 1, type: "log", level: m.level, message: m.message as string } : null;
    case "select":
      return str(m.tag, 40) && str(m.label, 200) && str(m.text, 5000) && num(m.top) && num(m.left) && num(m.width)
        ? { sr: 1, type: "select", tag: m.tag as string, label: m.label as string, text: m.text as string, top: m.top as number, left: m.left as number, width: m.width as number }
        : null;
    case "html":
      return str(m.nonce, 64) && str(m.html, 5_000_000) ? { sr: 1, type: "html", nonce: m.nonce as string, html: m.html as string } : null;
    default:
      return null;
  }
}

/**
 * Runs inside the preview. Kept as plain ES5-style code in a function so it can be turned into a string.
 * - Opaque-origin pages cannot use localStorage, sessionStorage or cookies; generated apps often do, so
 *   they get in-memory stand-ins (cleared when the preview reloads).
 * - Uncaught errors and console.error are sent to the builder's console.
 * - Visual edit: hover and click outlines, then edits the builder asks for; replies with the new HTML
 *   (without this script or the outlines).
 */
function bridge(ids: { bridge: string; style: string; hover: string; selected: string }) {
  var w = window as unknown as Record<string, unknown>;
  var send = function (m: Record<string, unknown>) {
    m.sr = 1;
    try {
      window.parent.postMessage(m, "*");
    } catch (e) {
      /* the builder is gone */
    }
  };

  var memory = function () {
    var d: Record<string, string> = {};
    return {
      getItem: function (k: string) {
        return Object.prototype.hasOwnProperty.call(d, k) ? d[k] : null;
      },
      setItem: function (k: string, v: unknown) {
        d[String(k)] = String(v);
      },
      removeItem: function (k: string) {
        delete d[k];
      },
      clear: function () {
        d = {};
      },
      key: function (i: number) {
        var keys = Object.keys(d);
        return i < keys.length ? keys[i] : null;
      },
      get length() {
        return Object.keys(d).length;
      },
    };
  };
  ["localStorage", "sessionStorage"].forEach(function (name) {
    try {
      void w[name];
    } catch (e) {
      try {
        Object.defineProperty(window, name, { value: memory(), configurable: true });
      } catch (e2) {
        /* leave it */
      }
    }
  });
  try {
    void document.cookie;
  } catch (e) {
    var jar: Record<string, string> = {};
    try {
      Object.defineProperty(document, "cookie", {
        configurable: true,
        get: function () {
          return Object.keys(jar)
            .map(function (k) {
              return k + "=" + jar[k];
            })
            .join("; ");
        },
        set: function (v: string) {
          var pair = String(v).split(";")[0] || "";
          var i = pair.indexOf("=");
          if (i > 0) jar[pair.slice(0, i).trim()] = pair.slice(i + 1).trim();
        },
      });
    } catch (e2) {
      /* leave it */
    }
  }

  var text = function (v: unknown) {
    try {
      return v instanceof Error ? v.name + ": " + v.message : typeof v === "string" ? v : JSON.stringify(v);
    } catch (e) {
      return String(v);
    }
  };
  window.addEventListener("error", function (e) {
    send({ type: "log", level: "error", message: String(e.message || "Error").slice(0, 2000) });
  });
  window.addEventListener("unhandledrejection", function (e) {
    send({ type: "log", level: "error", message: ("Unhandled promise rejection: " + text(e.reason)).slice(0, 2000) });
  });
  var origError = console.error;
  console.error = function () {
    send({ type: "log", level: "error", message: Array.prototype.map.call(arguments, text).join(" ").slice(0, 2000) });
    return origError.apply(console, arguments as unknown as unknown[]);
  };

  var visual = false;
  var sel: HTMLElement | null = null;
  var styleEl: HTMLStyleElement | null = null;
  var over = function (e: Event) {
    var t = e.target as HTMLElement;
    if (t && t.classList) t.classList.add(ids.hover);
  };
  var out = function (e: Event) {
    var t = e.target as HTMLElement;
    if (t && t.classList) t.classList.remove(ids.hover);
  };
  var clearSel = function () {
    if (sel) sel.classList.remove(ids.selected);
    sel = null;
  };
  var click = function (e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    var el = e.target as HTMLElement;
    if (!el || el === document.body || el === document.documentElement) return;
    clearSel();
    sel = el;
    el.classList.add(ids.selected);
    var r = el.getBoundingClientRect();
    send({
      type: "select",
      tag: el.tagName.toLowerCase().slice(0, 40),
      label: (el.innerText || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40),
      text: (el.textContent || "").slice(0, 5000),
      top: r.top,
      left: r.left,
      width: window.innerWidth,
    });
  };
  var setVisual = function (on: boolean) {
    if (on === visual) return;
    visual = on;
    if (on) {
      styleEl = document.createElement("style");
      styleEl.id = ids.style;
      styleEl.textContent = "." + ids.hover + "{outline:2px dashed #4F46E5!important;outline-offset:2px;cursor:pointer}." + ids.selected + "{outline:2px solid #4F46E5!important;outline-offset:2px}";
      document.head.appendChild(styleEl);
      document.addEventListener("mouseover", over);
      document.addEventListener("mouseout", out);
      document.addEventListener("click", click, true);
    } else {
      if (styleEl) styleEl.remove();
      document.removeEventListener("mouseover", over);
      document.removeEventListener("mouseout", out);
      document.removeEventListener("click", click, true);
      var marked = document.querySelectorAll("." + ids.hover + ", ." + ids.selected);
      for (var i = 0; i < marked.length; i++) marked[i]!.classList.remove(ids.hover, ids.selected);
      sel = null;
    }
  };
  var serialize = function () {
    var clone = document.documentElement.cloneNode(true) as HTMLElement;
    var drop = clone.querySelectorAll("#" + ids.bridge + ", #" + ids.style);
    for (var i = 0; i < drop.length; i++) drop[i]!.remove();
    var marked = clone.querySelectorAll("." + ids.hover + ", ." + ids.selected);
    for (var j = 0; j < marked.length; j++) {
      marked[j]!.classList.remove(ids.hover, ids.selected);
      if (!marked[j]!.getAttribute("class")) marked[j]!.removeAttribute("class");
    }
    return "<!doctype html>\n" + clone.outerHTML;
  };

  window.addEventListener("message", function (e) {
    if (e.source !== window.parent) return;
    var m = e.data as Record<string, unknown>;
    if (!m || m.sr !== 1) return;
    if (m.type === "visual") setVisual(!!m.on);
    else if (m.type === "deselect") clearSel();
    else if (m.type === "edit" && sel && typeof m.nonce === "string") {
      if (m.op === "text") sel.textContent = String(m.value);
      else if (m.op === "color") sel.style.color = String(m.value);
      else if (m.op === "size") {
        var size = parseFloat(getComputedStyle(sel).fontSize) || 16;
        sel.style.fontSize = Math.max(10, size + Number(m.value)) + "px";
      } else if (m.op === "delete") sel.remove();
      sel = null;
      send({ type: "html", nonce: m.nonce, html: serialize() });
    }
  });
  document.addEventListener("DOMContentLoaded", function () {
    send({ type: "ready" });
  });
}

const BRIDGE_SOURCE = `(${bridge.toString()})(${JSON.stringify({ bridge: BRIDGE_ID, style: STYLE_ID, hover: HOVER, selected: SELECTED })});`;

/** The page to show in the preview: the project's HTML with the bridge first, before any of its scripts. */
export function withBridge(html: string) {
  const tag = `<script id="${BRIDGE_ID}">${BRIDGE_SOURCE.replace(/<\/script/gi, "<\\/script")}</script>`;
  const head = /<head(\s[^>]*)?>/i.exec(html);
  if (head) return html.slice(0, head.index + head[0].length) + tag + html.slice(head.index + head[0].length);
  const doc = /<html(\s[^>]*)?>/i.exec(html);
  if (doc) return html.slice(0, doc.index + doc[0].length) + `<head>${tag}</head>` + html.slice(doc.index + doc[0].length);
  return tag + html;
}

/** Sandbox for the preview frame. Never add allow-same-origin: it would give the project's code Pebblo's access. */
export const PREVIEW_SANDBOX = "allow-scripts allow-forms allow-modals";
