/* Quorum-QaaS demo: live cluster status, co-sign a digest through the
   4-replica PBFT cluster, and verify any receipt against the pinned membership.
   Talks only to /api/v1/quorum/* on this site. Data is hashed in the browser;
   only the SHA-256 digest is sent. The API key is used for one request and
   never stored. Every server value is inserted with textContent. */
(function () {
  "use strict";
  var root = document.getElementById("quorum-qaas");
  if (!root) return;
  var $ = function (sel) { return root.querySelector(sel); };
  var el = function (tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  };
  var pin = null, lastReceipt = null;

  if (!document.getElementById("qq-live-style")) {
    var st = document.createElement("style");
    st.id = "qq-live-style";
    st.textContent =
      "#quorum-qaas .qq-live{display:inline-flex;align-items:center;gap:9px}" +
      "#quorum-qaas .qq-live-dot{width:10px;height:10px;border-radius:50%;background:#39ff14;" +
      "box-shadow:0 0 6px #39ff14,0 0 14px #39ff14;animation:qq-dot 2.8s ease-in-out infinite}" +
      "#quorum-qaas .qq-live-txt{font-weight:900;letter-spacing:.14em;color:#b6ff9e;" +
      "text-shadow:0 0 4px #39ff14,0 0 10px #39ff14,0 0 22px #39ff14,0 0 40px #1fd60a;" +
      "animation:qq-glow 2.8s ease-in-out infinite}" +
      "@keyframes qq-glow{0%,100%{text-shadow:0 0 3px #39ff14,0 0 7px #39ff14,0 0 14px #1fd60a;opacity:.85}" +
      "50%{text-shadow:0 0 6px #39ff14,0 0 16px #39ff14,0 0 32px #39ff14,0 0 56px #1fd60a;opacity:1}}" +
      "@keyframes qq-dot{0%,100%{transform:scale(.85);box-shadow:0 0 4px #39ff14,0 0 8px #39ff14;opacity:.75}" +
      "50%{transform:scale(1.15);box-shadow:0 0 8px #39ff14,0 0 20px #39ff14,0 0 34px #1fd60a;opacity:1}}" +
      "@media (prefers-reduced-motion:reduce){#quorum-qaas .qq-live-dot,#quorum-qaas .qq-live-txt{animation:none}}";
    document.head.appendChild(st);
  }

  function api(method, path, body, headers) {
    var h = headers || {};
    if (body) h["content-type"] = "application/json";
    return fetch(path, { method: method, headers: h, body: body ? JSON.stringify(body) : undefined,
                         credentials: "omit" }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; });
    });
  }

  function sha256hex(text) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) {
        return ("0" + b.toString(16)).slice(-2);
      }).join("");
    });
  }

  function row(box, k, v, cls) {
    var r = el("div", "qq-kv");
    r.appendChild(el("span", "qq-k", k));
    r.appendChild(el("span", "qq-v" + (cls ? " " + cls : ""), v));
    box.appendChild(r);
  }

  function detail(body) {
    var d = body && body.detail;
    if (d && typeof d === "object") return (d.verdict || "") + " " + (d.reason || "");
    return d || "request failed";
  }

  function loadStatus() {
    var box = $(".qq-status");
    box.textContent = "Reading the live cluster…";
    api("GET", "/api/v1/quorum/status").then(function (r) {
      box.textContent = "";
      if (r.status !== 200) { box.appendChild(el("span", "qq-bad", "Status unavailable (" + r.status + ")")); return; }
      var s = r.body;
      pin = s.configuration_hash;
      row(box, "Cluster", s.cluster_id + " · N=" + s.n + ", f=" + s.f + ", quorum " + s.quorum);
      var regions = Object.keys(s.placement || {}).map(function (k) { return s.placement[k]; });
      row(box, "Replicas", regions.join(" · "));
      // HEALTHY and DEGRADED both mean a 3-of-4 quorum is reachable and
      // committing: the cluster is live. HALTED (no quorum, or a fork) is not.
      var r2 = el("div", "qq-kv");
      r2.appendChild(el("span", "qq-k", "Status"));
      var v = el("span", "qq-v");
      if (s.health === "HEALTHY" || s.health === "DEGRADED") {
        var live = el("span", "qq-live");
        live.appendChild(el("span", "qq-live-dot"));
        live.appendChild(el("span", "qq-live-txt", "LIVE"));
        v.appendChild(live);
      } else {
        v.appendChild(el("span", "qq-bad", s.health || "UNKNOWN"));
      }
      r2.appendChild(v);
      box.appendChild(r2);
      row(box, "Membership hash", s.configuration_hash, "qq-mono");
    });
  }

  function showReceipt(body) {
    var out = $(".qq-out");
    out.textContent = "";
    var r = body.receipt;
    lastReceipt = r;
    out.appendChild(el("div", "qq-verdict qq-ok", "NOTARIZED — committed by a Byzantine quorum"));
    row(out, "Sequence", body.sequence);
    row(out, "Digest", r.digest, "qq-mono");
    var signers = Object.keys(((r.commit_qc || {}).bundle || {}).individual_signatures || {});
    row(out, "Commit signers", signers.length + " of 4: " + signers.join(", "));
    row(out, "Decision hash", (r.commit_qc || {}).decision_hash || "", "qq-mono");
    if (body.idempotent_replay) row(out, "Note", "same request_id and digest: the original commit was returned");
    $(".qq-download").disabled = false;
  }

  $(".qq-notarize").addEventListener("click", function () {
    var out = $(".qq-out");
    var text = $(".qq-data").value;
    var key = $(".qq-key").value.trim();
    out.textContent = "";
    if (!key) { out.appendChild(el("div", "qq-bad", "Paste your API key (free at /signup) to co-sign.")); return; }
    if (!text) { out.appendChild(el("div", "qq-bad", "Enter some text, or paste a SHA-256 digest.")); return; }
    var isDigest = /^[0-9a-fA-F]{64}$/.test(text.trim());
    var btn = this;
    btn.disabled = true;
    (isDigest ? Promise.resolve(text.trim().toLowerCase()) : sha256hex(text)).then(function (digest) {
      out.appendChild(el("div", "qq-muted", "SHA-256 (computed in your browser): " + digest));
      out.appendChild(el("div", "qq-muted", "Ordering through PBFT…"));
      return api("POST", "/api/v1/quorum/notarize", { digest: digest }, { "X-API-Key": key });
    }).then(function (r) {
      if (r.status === 200) showReceipt(r.body);
      else { out.appendChild(el("div", "qq-bad", "NOT NOTARIZED (" + r.status + "): " + detail(r.body))); }
    }).catch(function (e) {
      out.appendChild(el("div", "qq-bad", "Request failed: " + e));
    }).then(function () { btn.disabled = false; });
  });

  $(".qq-download").addEventListener("click", function () {
    if (!lastReceipt) return;
    var blob = new Blob([JSON.stringify(lastReceipt, null, 1)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "quorum-receipt-" + lastReceipt.sequence + ".json";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });

  $(".qq-verify").addEventListener("click", function () {
    var out = $(".qq-vout");
    out.textContent = "";
    var receipt;
    try { receipt = JSON.parse($(".qq-receipt").value || (lastReceipt ? JSON.stringify(lastReceipt) : "")); }
    catch (e) { out.appendChild(el("div", "qq-bad", "Paste a receipt (JSON).")); return; }
    api("POST", "/api/v1/quorum/verify", { receipt: receipt, pin: pin }).then(function (r) {
      if (r.status !== 200) { out.appendChild(el("div", "qq-bad", "Verifier unavailable (" + r.status + ")")); return; }
      var ok = r.body.verdict === "NOTARIZED";
      out.appendChild(el("div", "qq-verdict " + (ok ? "qq-ok" : "qq-bad"), r.body.verdict));
      (r.body.checks || []).forEach(function (c) {
        out.appendChild(el("div", c.ok ? "qq-pass" : "qq-fail", (c.ok ? "PASS  " : "FAIL  ") + c.check));
      });
    });
  });

  loadStatus();
})();
