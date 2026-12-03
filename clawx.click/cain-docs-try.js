/* CAIN-42 interactive docs (2026-10-13).
 *
 * Loaded by cain-teacher.js on /docs/ pages only. Two things:
 *   1. Every curl example on a docs page that calls this site's /fabric/ or /accounts/ API gets a "Run" button: the
 *      request runs here, in the browser, against the same origin, with your signed-in key, and the real response is
 *      shown under the example. Nothing else can be called (no other host, no other path prefix).
 *   2. /docs/start and /docs/quickstart get a guided panel that walks the whole first-agent journey for real:
 *      see a decision -> create an agent key -> the agent asks -> you approve -> the agent asks again -> ALLOWED.
 * Output is always set as text (never HTML). The agent key lives in sessionStorage for this tab only.
 */
(function () {
  "use strict";
  if (!/^\/docs\//.test(location.pathname) || window.__cainDocsTry) return;
  window.__cainDocsTry = true;

  var TIMEOUT_MS = 60000;   // an approved retry measured 5-25 s on 2026-10-13 (it waits for a consensus round)
  var ALLOWED_PREFIX = /^\/(fabric|accounts)\//;

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k) || ""; localStorage.setItem(k, v); } catch (e) { return ""; } }
  function sess(k, v) { try { if (v === undefined) return sessionStorage.getItem(k) || ""; if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return ""; } }
  function myKey() { return store("cainstudio_api_key") || store("cain_api_key"); }
  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === "style") e.style.cssText = attrs[k]; else e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }
  function last4(k) { return k ? "…" + k.slice(-4) : ""; }

  var CSS = ".cdt-btn{font:600 13px/1 system-ui,sans-serif;padding:7px 12px;border-radius:8px;border:1px solid #d42232;" +
    "background:#d42232;color:#fff;cursor:pointer;margin:6px 8px 0 0}.cdt-btn[disabled]{opacity:.55;cursor:wait}" +
    ".cdt-btn.ghost{background:transparent;color:inherit;border-color:#888}" +
    // a link styled as a button: page rules like ".tp-main a" painted its text CAIN red on the red fill (1.46:1)
    ".tp-main a.cdt-btn,a.cdt-btn{color:#fff}.tp-main a.cdt-btn.ghost,a.cdt-btn.ghost{color:inherit}" +
    ".cdt-out{white-space:pre-wrap;word-break:break-word;font:12.5px/1.45 ui-monospace,Menlo,Consolas,monospace;" +
    "background:rgba(127,127,127,.12);border-radius:8px;padding:10px 12px;margin:8px 0 14px;max-height:340px;overflow:auto}" +
    ".cdt-v{display:inline-block;font:700 12px/1 system-ui;padding:4px 8px;border-radius:6px;margin-right:6px}" +
    ".cdt-ok{background:#1f7a3a;color:#fff}.cdt-hold{background:#a86b00;color:#fff}.cdt-no{background:#b3261e;color:#fff}" +
    ".cdt-wait{background:#555;color:#fff}.cdt-panel{border:1px solid rgba(127,127,127,.35);border-radius:12px;padding:16px 18px;margin:18px 0}" +
    ".cdt-panel h2{margin-top:0}.cdt-step{margin:14px 0 4px}.cdt-step b{display:block;margin-bottom:2px}" +
    ".cdt-muted{opacity:.75;font-size:.92em}.cdt-key{font:12.5px ui-monospace,Menlo,monospace;padding:6px 8px;width:min(420px,100%);" +
    "border-radius:6px;border:1px solid #888;background:transparent;color:inherit}";
  document.head.appendChild(el("style", {}, CSS));

  /* ------------------------------------------------------------------ request */
  function call(method, path, body, key) {
    if (!ALLOWED_PREFIX.test(path)) return Promise.reject(new Error("only /fabric/ and /accounts/ can be run from the docs"));
    var ctl = window.AbortController ? new AbortController() : null, timer = ctl && setTimeout(function () { ctl.abort(); }, TIMEOUT_MS);
    var h = { "content-type": "application/json" };
    if (key) h["X-API-Key"] = key;
    var t0 = performance.now();
    return fetch(path, { method: method, headers: h, body: body == null ? undefined : (typeof body === "string" ? body : JSON.stringify(body)),
                         credentials: "omit", signal: ctl ? ctl.signal : undefined })
      .then(function (r) {
        return r.text().then(function (txt) {
          var data; try { data = JSON.parse(txt); } catch (e) { data = txt; }
          return { status: r.status, data: data, ms: Math.round(performance.now() - t0) };
        });
      })
      .catch(function (e) {
        if (e && e.name === "AbortError") return { status: 0, timeout: true, ms: TIMEOUT_MS, data: null };
        throw e;
      })
      .finally(function () { if (timer) clearTimeout(timer); });
  }

  function verdictBadge(res) {
    if (res.timeout) return ["cdt-wait", "NO ANSWER YET"];
    var d = res.data || {};
    var v = d.verdict || (res.status >= 400 ? "HTTP " + res.status : "OK " + res.status);
    var cls = /^ALLOWED/.test(v) && d.blocked === false ? "cdt-ok" : v === "REQUIRE_APPROVAL" ? "cdt-hold" : res.status < 400 && !d.verdict ? "cdt-ok" : "cdt-no";
    return [cls, v];
  }
  function show(out, res, note) {
    out.textContent = "";
    var b = verdictBadge(res);
    out.appendChild(el("span", { "class": "cdt-v " + b[0] }, b[1]));
    out.appendChild(document.createTextNode(res.timeout
      ? " No answer within 60 s. Treat it as 'do not run' (that is what your agent must do), then ask again.\n"
      : " " + res.ms + " ms\n"));
    if (note) out.appendChild(document.createTextNode(note + "\n\n"));
    if (!res.timeout) out.appendChild(document.createTextNode(typeof res.data === "string" ? res.data : JSON.stringify(res.data, null, 2)));
  }
  function fail(out, e) { out.textContent = "Could not reach CAIN: " + (e && e.message || e) + "\nNothing ran. Check your connection and try again."; }

  /* ---------------------------------------------- 1. Run buttons on curl examples */
  function parseCurl(text) {
    var src = text.replace(/\\\n/g, " ");
    if (!/^\s*curl\b/.test(src)) return null;
    var url = (src.match(/['"]?(https:\/\/(?:cainstudio\.online|mcpgate\.online|clawx\.click)(\/[^\s'"]*))['"]?/) || [])[2];
    if (!url || !ALLOWED_PREFIX.test(url)) return null;
    var method = (src.match(/-X\s+([A-Z]+)/) || [])[1];
    var body = (src.match(/(?:-d|--data(?:-raw)?)\s+'([^']*)'/) || [])[1];
    if (body == null) body = (src.match(/(?:-d|--data(?:-raw)?)\s+"((?:[^"\\]|\\.)*)"/) || [])[1];
    // Not runnable as written: placeholders (<id>, {id}, ...) or an empty path segment (decisions//signature).
    if (/[<{]|\.\.\./.test(url) || /\/\//.test(url)) return null;
    return { method: method || (body != null ? "POST" : "GET"), path: url, body: body, needsKey: /X-API-Key/i.test(src) };
  }
  Array.prototype.forEach.call(document.querySelectorAll(".docs-body pre"), function (pre) {
    var lines = pre.textContent.split("\n"), first = -1;
    for (var i = 0; i < lines.length; i++) if (/^\s*curl\b/.test(lines[i])) { first = i; break; }
    if (first < 0) return;
    var cmd = [], j = first;
    while (j < lines.length) { cmd.push(lines[j]); if (!/\\\s*$/.test(lines[j])) break; j++; }
    var spec = parseCurl(cmd.join("\n"));
    if (!spec) return;
    // A request that creates something (a rule, an agent key, an approval) creates it in YOUR account: say so on the button.
    var creates = spec.method !== "GET" && !/^\/fabric\/(decisions|try)\b/.test(spec.path);
    var bar = el("div"), btn = el("button", { "class": "cdt-btn", type: "button" }, creates ? "▶ Run (creates it in your account)" : "▶ Run this request"),
        out = el("div", { "class": "cdt-out", hidden: "" });
    bar.appendChild(btn);
    if (spec.needsKey) bar.appendChild(el("span", { "class": "cdt-muted" }, myKey() ? " with your key " + last4(myKey()) : " needs your key: sign in first"));
    pre.parentNode.insertBefore(bar, pre.nextSibling); bar.parentNode.insertBefore(out, bar.nextSibling);
    btn.addEventListener("click", function () {
      var key = spec.needsKey ? myKey() : "";
      if (spec.needsKey && !key) { out.hidden = false; out.textContent = "Sign in (or create a free account) to run this with your own key: /signup?next=" + location.pathname; return; }
      btn.disabled = true; out.hidden = false; out.textContent = "Asking CAIN…";
      call(spec.method, spec.path, spec.body, key).then(function (r) { show(out, r); }, function (e) { fail(out, e); })
        .finally(function () { btn.disabled = false; });
    });
  });

  /* ---------------------------------------------- 2. Guided panel (start, quickstart) */
  if (!/^\/docs\/(start|quickstart)\/?$/.test(location.pathname)) return;
  var host = document.querySelector(".docs-body");
  if (!host) return;
  // the docs page reserves this block server-side so filling it does not move the article (older cached pages: create it)
  var reserved = document.getElementById("try");
  var panel = reserved || el("section", { "class": "cdt-panel", id: "try" });
  panel.appendChild(el("h2", {}, "Try it here, for real (no terminal needed)"));
  panel.appendChild(el("p", { "class": "cdt-muted" },
    "Each button sends a real request to CAIN from this page and shows CAIN's real answer. Steps 2 to 6 use your own " +
    "free account, so they appear in your dashboard too."));
  function step(title, help) {
    var s = el("div", { "class": "cdt-step" }); s.appendChild(el("b", {}, title));
    if (help) s.appendChild(el("span", { "class": "cdt-muted" }, help));
    var row = el("div"), out = el("div", { "class": "cdt-out", hidden: "" });
    s.appendChild(row); s.appendChild(out); panel.appendChild(s);
    return { row: row, out: out };
  }
  function button(row, label, fn, ghost) {
    var b = el("button", { "class": "cdt-btn" + (ghost ? " ghost" : ""), type: "button" }, label);
    b.addEventListener("click", function () { b.disabled = true; Promise.resolve(fn()).finally(function () { b.disabled = false; }); });
    row.appendChild(b); return b;
  }

  var s1 = step("1. See a real decision (no account)", " CAIN checks an action and answers. A brand-new agent's first action waits for a person.");
  button(s1.row, "▶ Ask CAIN", function () {
    s1.out.hidden = false; s1.out.textContent = "Asking CAIN…";
    return call("POST", "/fabric/try?scenario=safe-read").then(function (r) { show(s1.out, r, "This ran on a throwaway demo account."); }, function (e) { fail(s1.out, e); });
  });
  button(s1.row, "▶ Try a prompt-injection attack", function () {
    s1.out.hidden = false; s1.out.textContent = "Asking CAIN…";
    return call("POST", "/fabric/try?scenario=prompt-injection").then(function (r) { show(s1.out, r, "An agent tricked into exfiltrating data. CAIN blocks the action."); }, function (e) { fail(s1.out, e); });
  }, true);

  var s2 = step("2. Your account", "");
  function renderAccount() {
    s2.row.textContent = "";
    if (myKey()) {
      s2.row.appendChild(el("span", {}, "Signed in: using your account key " + last4(myKey()) + ". "));
      var a = el("a", { href: "/dashboard#/keys" }, "See it in your dashboard"); s2.row.appendChild(a);
    } else {
      s2.row.appendChild(el("span", {}, "Create a free account (no card) and you come straight back here: "));
      s2.row.appendChild(el("a", { "class": "cdt-btn", href: "/signup?next=" + encodeURIComponent(location.pathname + "#try") }, "Create free account"));
      s2.row.appendChild(el("a", { "class": "cdt-btn ghost", href: "/login?next=" + encodeURIComponent(location.pathname + "#try") }, "Sign in"));
    }
  }
  renderAccount();

  var ARGS = { to: "team@example.com", subject: "Weekly report" };
  var s3 = step("3. Give your AI agent its own key", " An agent gets its own key, so it can ask but can never approve itself.");
  button(s3.row, "▶ Create agent key", function () {
    s3.out.hidden = false;
    if (!myKey()) { s3.out.textContent = "Step 2 first: create a free account or sign in."; return; }
    s3.out.textContent = "Creating…";
    return call("POST", "/fabric/agent-keys", { name: "docs-try-bot" }, myKey()).then(function (r) {
      if (r.data && r.data.agent_key) { sess("cdt_agent_key", r.data.agent_key); }
      var safe = r.data && typeof r.data === "object" ? Object.assign({}, r.data, r.data.agent_key ? { agent_key: r.data.agent_key.slice(0, 8) + "… (kept in this tab only)" } : {}) : r.data;
      show(s3.out, { status: r.status, ms: r.ms, data: safe }, r.data && r.data.agent_key ? "Your agent now has its own key. Next: let it ask." : "");
    }, function (e) { fail(s3.out, e); });
  });

  var s4 = step("4. The agent asks: 'may I send this email?'", " A new agent has no track record, so the answer is REQUIRE_APPROVAL. That is correct.");
  button(s4.row, "▶ Agent asks", function () {
    s4.out.hidden = false;
    var ak = sess("cdt_agent_key"); if (!ak) { s4.out.textContent = "Step 3 first: create the agent key."; return; }
    s4.out.textContent = "Asking CAIN…";
    return call("POST", "/fabric/decisions", { path: "/tools/send_email", agent_id: "docs-try-bot", payload: ARGS }, ak).then(function (r) {
      var ap = null;
      ((r.data && r.data.stages) || []).forEach(function (st) { if (st.stage === "approval" && st.data && st.data.approval_id) ap = st.data.approval_id; });
      if (ap) sess("cdt_approval", ap);
      show(s4.out, r, ap ? "Waiting for you: approval " + ap + ". Next: approve it as the account owner." : "");
    }, function (e) { fail(s4.out, e); });
  });

  var s5 = step("5. You approve it", " You approve with your own account key. The approval covers this exact email, once.");
  button(s5.row, "▶ Approve", function () {
    s5.out.hidden = false;
    var ap = sess("cdt_approval"); if (!ap) { s5.out.textContent = "Step 4 first: let the agent ask."; return; }
    s5.out.textContent = "Approving…";
    return call("POST", "/fabric/approvals/" + encodeURIComponent(ap) + "/approve", { note: "approved from the docs" }, myKey())
      .then(function (r) { show(s5.out, r, r.status < 400 ? "Approved. Next: the agent asks again." : ""); }, function (e) { fail(s5.out, e); });
  });

  var s6 = step("6. The agent asks again", " Now it may run, once. This answer can take several seconds: several servers agree on every ALLOWED.");
  button(s6.row, "▶ Agent asks again", function () {
    s6.out.hidden = false;
    var ak = sess("cdt_agent_key"); if (!ak) { s6.out.textContent = "Steps 3 to 5 first."; return; }
    s6.out.textContent = "Asking CAIN… (up to 60 s)";
    return call("POST", "/fabric/decisions", { path: "/tools/send_email", agent_id: "docs-try-bot", payload: ARGS }, ak).then(function (r) {
      var ok = r.data && /^ALLOWED/.test(r.data.verdict || "") && r.data.blocked === false;
      if (ok) sess("cdt_approval", null);
      show(s6.out, r, ok ? "ALLOWED: your agent may now send this one email. Ask a third time and it is held again: approvals are single-use. That is the whole loop."
                         : r.timeout ? "" : "Not allowed yet. If you changed anything, or already used this approval, go back to step 4.");
    }, function (e) { fail(s6.out, e); });
  });

  panel.appendChild(el("p", { "class": "cdt-muted" },
    "In your own code the agent does exactly this: ask before acting, act only on ALLOWED, and treat no answer as no. " +
    "Every decision above is in your dashboard with its signed record."));
  var firstH = host.querySelector("h2");
  if (!reserved) host.insertBefore(panel, firstH || host.firstChild);   // right after the page's introduction
  if (location.hash === "#try") panel.scrollIntoView();
})();
