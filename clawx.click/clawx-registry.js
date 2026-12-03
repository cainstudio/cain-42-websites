/* clawx.click: CAIN-42 Evidence Registry (owner directive 2026-11-11).
   Renders every published claim, gate, evidence bundle, cluster proof and monitor, and re-checks them in the browser.
   Uses the verification functions of /cain-verify-lib.js (parse, canon, H, edOk, membership, verifyQC), which
   reproduce Python's canonical JSON byte for byte. Statuses are copied from the files exactly as published; a check
   that cannot run is reported as NOT CHECKED, never as passed. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var X = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var te = new TextEncoder();
  var hexOf = function (buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return x.toString(16).padStart(2, "0"); }).join(""); };
  var short = function (h, n) { h = String(h || ""); n = n || 12; return h.length > n * 2 ? h.slice(0, n) + "…" + h.slice(-4) : h; };
  var fmtBytes = function (b) { var u = ["B", "KB", "MB", "GB"], i = 0; while (b >= 1024 && i < 3) { b /= 1024; i++; } return (i ? b.toFixed(1) : b) + " " + u[i]; };
  var V = function (x) { return (x && typeof x === "object" && "s" in x && "v" in x) ? x.v : x; };   // Num -> number

  function stClass(s) {
    s = String(s || "").toUpperCase();
    if (/^(VERIFIED|PASS|PASSED|OPERATIONAL|VALID|BENCHMARKED|TESTED|OK|REAL|MATCH)$/.test(s)) return "ok";
    if (/FAIL|INVALID|MISMATCH|BROKEN|NOT_OPERATIONAL|MISSING/.test(s)) return "bad";
    if (/SIMULATED|PARTIAL|DEGRADED|UNVERIFIED|NOT VERIFIED|NOT_IMPLEMENTED|SUPERSEDED|CHANGED|STALE/.test(s)) return "warn";
    return "na";
  }
  var badge = function (s) { return '<span class="cxr-st ' + stClass(s) + '">' + X(s) + "</span>"; };

  async function getText(u) { var r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw new Error("HTTP " + r.status + " " + u); return r.text(); }
  async function getJSON(u) { return JSON.parse(await getText(u)); }
  async function getExact(u) { return parse(await getText(u)); }     // keeps number lexemes for canonical hashing
  async function shaURL(u) { var r = await fetch(u, { cache: "no-store" }); if (!r.ok) return { status: r.status }; return { status: 200, sha: hexOf(await crypto.subtle.digest("SHA-256", await r.arrayBuffer())) }; }
  function omit(o, keys) { var r = {}; Object.keys(o).forEach(function (k) { if (keys.indexOf(k) < 0) r[k] = o[k]; }); return r; }

  /* ------------------------------------------------------------------ verification run */
  var checks = [];
  function addCheck(name, result, detail) {
    checks.push([name, result, detail]);
    var tb = $("#cxr-checks tbody");
    tb.innerHTML = checks.map(function (c, i) { return "<tr><td class=num>" + (i + 1) + "</td><td>" + X(c[0]) + "</td><td>" + badge(c[1]) + "</td><td>" + c[2] + "</td></tr>"; }).join("");
  }

  var PIN = null;
  async function runSignedDocs(idx, reg) {
    try {
      var k = await getJSON("/evidence/claims/evidence-root.pub.json"); PIN = k.public_key_b64;
      $("#cxr-rootkey").textContent = PIN + "  (epoch " + k.key_epoch + ")";
      var same = [idx.evidence_root_public_key_b64, reg && reg.evidence_root_public_key_b64].filter(Boolean).every(function (x) { return x === PIN; });
      addCheck("Evidence-root public key published, and the same key named inside the signed documents", same ? "PASS" : "FAIL",
        "key <code>" + X(PIN) + "</code> from <a href='/evidence/claims/evidence-root.pub.json'>evidence-root.pub.json</a>. Your browser cannot fetch the other two sites (this site's content-security policy), so the check that the key is identical on all 3 sites is in <code>verify_all.py</code>.");
    } catch (e) { addCheck("Evidence-root public key", "NOT CHECKED", X(e.message)); return; }
    try {
      var body = omit(idx, ["digest", "evidence_root_public_key_b64", "signature_b64", "signature_covers"]);
      var d = await H(body), ok = d === idx.digest && await edOk(PIN, idx.signature_b64, idx.digest);
      $("#cxr-indexdigest").textContent = idx.digest;
      addCheck("Signed evidence index: SHA-256 recomputed from canonical JSON and Ed25519 signature verified", ok ? "PASS" : "FAIL",
        "recomputed <code>" + short(d, 16) + "</code> vs published <code>" + short(idx.digest, 16) + "</code> · <a href='/cain42-evidence-index.json'>file</a>");
    } catch (e) { addCheck("Signed evidence index", "NOT CHECKED", X(e.message)); }
    if (reg) try {
      var rd = await H(omit(reg, ["registry_digest", "signature_b64"]));
      var rok = rd === reg.registry_digest && await edOk(PIN, reg.signature_b64, reg.registry_digest);
      addCheck("Signed claims register (" + reg.claims.length + " claims): digest recomputed and signature verified", rok ? "PASS" : "FAIL",
        "issued " + X(reg.issued_at) + " at commit <code>" + short(reg.git_commit, 10) + "</code> · <a href='/evidence/claims/CAIN42_FINAL_PUBLIC_CLAIMS.json'>file</a>");
    } catch (e) { addCheck("Signed claims register", "NOT CHECKED", X(e.message)); }
  }

  /* ------------------------------------------------------------------ proof chains */
  async function runChain(panel) {
    var dir = panel.dataset.cluster, base = "/evidence/" + dir + "/";
    var meta = $(".cxr-chain-meta", panel), box = $(".cxr-chain", panel);
    try {
      var idx = await getExact(base + "index.json"), list = idx.proofs, n = list.length, from = Math.max(0, n - 24);
      var latest = list[n - 1], mb = membership(idx.membership), operational = 0, bad = 0, blocks = [], qcNote = "no OPERATIONAL proof in the window";
      for (var i = from; i < n; i++) {
        var e = list[i], p = await getExact(base + e.file), b = p.body, why = [];
        var d = await H(b);
        if (d !== p.proof_hash || d !== e.proof_hash) why.push("hash does not match content");
        if (!PIN || !await edOk(PIN, p.evidence_root_signature_b64, p.proof_hash)) why.push("signature invalid");
        if (V(b.n) !== i) why.push("sequence number");
        if (i > 0 && b.previous_proof_hash !== list[i - 1].proof_hash) why.push("link to previous proof broken");
        if (b.verdict === "OPERATIONAL") operational++;
        if (why.length) bad++;
        blocks.push({ i: i, e: e, b: b, why: why, p: p });
      }
      // Re-verify the quorum certificates of the newest OPERATIONAL proof in the window.
      for (var j = blocks.length - 1; j >= 0; j--) {
        if (blocks[j].b.verdict !== "OPERATIONAL") continue;
        var w = blocks[j].b.write, r1 = await verifyQC(w.commit_qc, mb, idx.configuration_hash), r2 = await verifyQC(w.prepare_qc, mb, idx.configuration_hash);
        qcNote = (r1[0] && r2[0]) ? "PASS" : "FAIL: " + (r1[1] || r2[1]);
        addCheck(idx.cluster_id + ": quorum certificates of proof #" + blocks[j].i + " (PREPARE + COMMIT, " + mb.quorum + " of " + mb.members.length + " member signatures)",
          (r1[0] && r2[0]) ? "PASS" : "FAIL", "sequence " + X(V(w.sequence)) + "; " + X(r1[1] || r2[1] || "every vote signature verifies against the pinned member keys"));
        break;
      }
      addCheck(idx.cluster_id + ": last " + blocks.length + " of " + n + " proofs re-hashed, signatures verified, chain links checked",
        bad ? "FAIL" : "PASS", bad + " invalid; " + operational + " of " + blocks.length + " OPERATIONAL in this window; newest verdict " + badge(latest.verdict) + " at " + X(latest.at));
      var lb = blocks[blocks.length - 1].b;
      meta.innerHTML = "<table>" +
        "<tr><td>Newest proof</td><td>#" + (n - 1) + " · " + X(latest.at) + " · " + badge(latest.verdict) + (lb.reason ? " · " + X(lb.reason) : "") + "</td></tr>" +
        "<tr><td>Health</td><td>" + X((lb.participation || {}).health || "") + " · " + X(V(lb.replicas_reachable)) + " of " + mb.members.length + " replicas reachable</td></tr>" +
        "<tr><td>Proof hash</td><td><code>" + X(latest.proof_hash) + "</code></td></tr>" +
        "<tr><td>Membership</td><td>N=" + mb.members.length + ", f=" + mb.f + ", quorum " + mb.quorum + " · config <code>" + short(idx.configuration_hash, 12) + "</code></td></tr>" +
        "<tr><td>Members</td><td>" + mb.members.map(function (m) { return X(m) + " <code>" + short(mb.keys[m], 8) + "</code>"; }).join("<br>") + "</td></tr>" +
        "<tr><td>Quorum certificates</td><td>" + X(qcNote) + "</td></tr>" +
        "<tr><td>Files</td><td><a href='" + base + "index.json'>index.json</a> · <a href='" + base + "latest.json'>latest.json</a> · <a href='" + base + "REPRODUCE.txt'>REPRODUCE.txt</a></td></tr></table>";
      box.innerHTML = blocks.map(function (k) {
        var cls = k.why.length ? "bad" : (k.b.verdict === "OPERATIONAL" ? "ok" : "warn");
        var t = "#" + k.i + " " + k.b.at + " " + k.b.verdict + "\nhash " + k.e.proof_hash + "\nprev " + k.b.previous_proof_hash + (k.why.length ? "\nPROBLEM: " + k.why.join(", ") : "\nre-hashed, signature and link verified");
        return '<a class="cxr-block ' + cls + '" href="' + base + k.e.file + '" title="' + X(t) + '"><b>#' + k.i + "</b>" + X(String(k.b.at).slice(5, 16).replace("T", " ")) + "<br>" + X(k.e.proof_hash.slice(0, 8)) + "</a>";
      }).join("");
    } catch (e) { meta.textContent = "Could not load: " + e.message; addCheck(dir + " proof chain", "NOT CHECKED", X(e.message)); }
  }

  /* ------------------------------------------------------------------ claims */
  function renderClaims(idx) {
    var claims = idx.claims, sel = $("#cxr-claim-status"), q = $("#cxr-claim-q"), tb = $("#cxr-claims-t tbody");
    var statuses = Array.from(new Set(claims.map(function (c) { return c.status; }))).sort();
    sel.innerHTML += statuses.map(function (s) { return "<option>" + X(s) + "</option>"; }).join("");
    function draw() {
      var s = sel.value, t = q.value.toLowerCase();
      var rows = claims.filter(function (c) { return (!s || c.status === s) && (!t || (c.id + " " + c.statement + " " + c.limits).toLowerCase().indexOf(t) >= 0); });
      $("#cxr-claim-count").textContent = rows.length + " of " + claims.length + " claims";
      tb.innerHTML = rows.map(function (c) {
        var arts = (c.artifacts || []).map(function (a) { return "<a href='/evidence/" + X(a.file) + "'>" + X(a.file.split("/").pop()) + "</a>"; }).join("<br>");
        var rep = (c.reproduce || []).map(function (u) { return "<a href='" + X(u) + "'>reproduce</a>"; }).join(" ");
        return "<tr data-id='" + X(c.id) + "'><td><code>" + X(c.id) + "</code></td><td>" + badge(c.status) + "</td><td class=num>" + X(c.evidence_level) + "</td><td>" + X(c.statement) +
          (c.limits ? "<span class=cxr-lim><b>Limits:</b> " + X(c.limits) + "</span>" : "") + (c.verify ? "<span class=cxr-lim><b>Verify:</b> <code>" + X(c.verify) + "</code></span>" : "") +
          "</td><td>" + (arts || "<span class=cxr-lim>no pinned artifact</span>") + "</td><td>" + ((c.artifacts || []).length ? "<button class=cxr-btn data-rehash>Re-hash " + c.artifacts.length + "</button><div class=cxr-lim data-out></div>" : "") + rep + "</td></tr>";
      }).join("");
    }
    sel.onchange = draw; q.oninput = draw; draw();
    tb.addEventListener("click", async function (ev) {
      var btn = ev.target.closest("[data-rehash]"); if (!btn) return;
      var tr = btn.closest("tr"), c = claims.find(function (x) { return x.id === tr.dataset.id; }), out = $("[data-out]", tr);
      btn.disabled = true; var ok = 0, lines = [];
      for (var a of c.artifacts) {
        var r = await shaURL("/evidence/" + a.file);
        var st = r.status !== 200 ? "MISSING (HTTP " + r.status + ")" : (r.sha === a.sha256 ? "MATCH" : "MISMATCH");
        if (st === "MATCH") ok++; lines.push(badge(st) + " " + X(a.file.split("/").pop()));
      }
      out.innerHTML = "<b>" + ok + "/" + c.artifacts.length + "</b> match the signed SHA-256<br>" + lines.join("<br>"); btn.disabled = false;
    });
  }

  function renderGates(idx) {
    $("#cxr-gates-t tbody").innerHTML = (idx.gates || []).map(function (g) {
      return "<tr><td><code>" + X(g.gate) + "</code></td><td>" + X(g.requirement) + "</td><td>" + badge(g.status) + "</td><td>" + X(g.evidence_and_limits) +
        ((g.links || []).length ? "<span class=cxr-lim>" + g.links.map(function (u) { return "<a href='" + X(u) + "'>" + X(u.replace(/^https?:\/\/[^/]+/, "")) + "</a>"; }).join(" · ") + "</span>" : "") + "</td></tr>";
    }).join("") || "<tr><td colspan=4>No gates in the index.</td></tr>";
  }

  /* ------------------------------------------------------------------ all evidence */
  var FILES = null;
  async function files() { if (!FILES) FILES = (await getJSON("/evidence-catalog-files.json")).files; return FILES; }
  function renderBundles(cat) {
    var rows = cat.bundles, kindSel = $("#cxr-b-kind"), q = $("#cxr-b-q"), only = $("#cxr-b-claimed"), tb = $("#cxr-bundles-t tbody");
    $("#cxr-catgen").textContent = cat.generated_at + " by " + cat.generator;
    Array.from(new Set(rows.map(function (r) { return r.kind; }))).sort().forEach(function (k) { kindSel.insertAdjacentHTML("beforeend", "<option>" + X(k) + "</option>"); });
    function draw() {
      var k = kindSel.value, t = q.value.toLowerCase();
      var list = rows.filter(function (r) { return (!k || r.kind === k) && (!only.checked || r.claims.length) && (!t || (r.bundle + " " + r.title).toLowerCase().indexOf(t) >= 0); });
      $("#cxr-b-count").textContent = list.length + " of " + rows.length + " bundles · " + list.reduce(function (s, r) { return s + r.files; }, 0).toLocaleString() + " files";
      tb.innerHTML = list.map(function (r) {
        var open = [r.entry ? "<a href='/evidence/" + X(r.entry) + "'>page</a>" : "", r.reproduce ? "<a href='/evidence/" + X(r.reproduce) + "'>reproduce</a>" : ""]
          .concat(r.verifiers.map(function (v) { return "<a href='/evidence/" + X(v) + "'>" + X(v.split("/").pop()) + "</a>"; })).filter(Boolean).join(" · ");
        var cl = r.claims.map(function (c) { return "<code>" + X(c.id) + "</code> " + badge(c.status); }).join("<br>");
        if (r.pinned_mismatch) cl += "<br>" + badge("HASH_MISMATCH") + " " + r.pinned_mismatch + " pinned file(s)";
        var href = r.entry ? "/evidence/" + X(r.entry) : "/evidence/#b-" + X(r.bundle.replace(/[^A-Za-z0-9_-]/g, "-"));   // its entry page, or its section of the /evidence/ index
        return "<tr data-b='" + X(r.bundle) + "'><td><a href='" + href + "'><code>" + X(r.bundle) + "</code></a>" + (r.title ? "<span class=cxr-lim>" + X(r.title) + "</span>" : "") +
          "<span class=cxr-lim>" + X(r.kind) + "</span></td><td class=num>" + X(r.dated || r.newest_file_at.slice(0, 10)) + "</td><td class=num>" + r.files.toLocaleString() + "</td><td class=num>" + fmtBytes(r.bytes) +
          "</td><td>" + (cl || "<span class=cxr-lim>none</span>") + "</td><td>" + (open || "<a href='" + href + "'>browse</a>") + "</td><td><button class=cxr-btn data-files>Files</button> <button class=cxr-btn data-rh>Re-hash</button><div class=cxr-lim data-out></div></td></tr>";
      }).join("");
    }
    kindSel.onchange = draw; q.oninput = draw; only.onchange = draw; draw();
    tb.addEventListener("click", async function (ev) {
      var tr = ev.target.closest("tr[data-b]"); if (!tr) return;
      var b = tr.dataset.b, pref = b === "(top-level)" ? null : b + "/";
      var mine = function (all) { return all.filter(function (f) { return pref ? f.path.indexOf(pref) === 0 : f.path.indexOf("/") < 0; }); };
      if (ev.target.closest("[data-files]")) {
        var nx = tr.nextElementSibling; if (nx && nx.classList.contains("cxr-sub")) { nx.remove(); return; }
        var fl = mine(await files());
        tr.insertAdjacentHTML("afterend", "<tr class=cxr-sub><td colspan=7><div class=cxr-files-wrap><table class=cxr-files><tbody>" + fl.map(function (f) {
          return "<tr><td><a href='/evidence/" + X(f.path) + "'>" + X(f.path) + "</a></td><td class=num>" + fmtBytes(f.size) + "</td><td><code>" + X(f.sha256) + "</code></td><td>" + (f.claims ? "signed: " + f.claims.map(X).join(", ") : "") + "</td></tr>";
        }).join("") + "</tbody></table></div></td></tr>");
      }
      if (ev.target.closest("[data-rh]")) {
        var btn = ev.target.closest("[data-rh]"), out = $("[data-out]", tr), list = mine(await files()), n = { MATCH: 0, CHANGED: 0, MISSING: 0, MISMATCH: 0 }, done = 0, bads = [];
        btn.disabled = true;
        var queue = list.slice(), worker = async function () {
          while (queue.length) {
            var f = queue.shift(), r = await shaURL("/evidence/" + f.path), st;
            if (r.status !== 200) st = "MISSING";
            else if (f.pinned_sha256) st = r.sha === f.pinned_sha256 ? "MATCH" : "MISMATCH";      // signed hash
            else st = r.sha === f.sha256 ? "MATCH" : "CHANGED";                                    // listing hash only
            n[st]++; done++; if (st !== "MATCH" && bads.length < 8) bads.push(badge(st) + " " + X(f.path));
            if (done % 25 === 0 || !queue.length) out.innerHTML = done + "/" + list.length + " re-hashed";
          }
        };
        await Promise.all([worker(), worker(), worker(), worker()]);
        out.innerHTML = "<b>" + n.MATCH + "/" + list.length + "</b> match" + (n.MISMATCH ? " · " + badge("MISMATCH") + " " + n.MISMATCH + " differ from the SIGNED hash" : "") +
          (n.CHANGED ? " · " + n.CHANGED + " changed since the listing was built (live files are rewritten as new proofs arrive)" : "") + (n.MISSING ? " · " + n.MISSING + " missing" : "") + (bads.length ? "<br>" + bads.join("<br>") : "");
        btn.disabled = false;
      }
    });
  }

  /* ------------------------------------------------------------------ monitors */
  function renderCV(cv) {
    var l = cv.latest, h = cv.last_24h;
    $("#cxr-cv").innerHTML = "<p>Latest run " + X(l.at) + ": <b>" + l.passed + "/" + l.total + "</b> " + badge(l.status) + " · last 24 h: " + h.all_pass_runs + " of " + h.runs + " runs fully passed, " + h.checks_passed + "/" + h.checks_run + " checks passed.</p>" +
      "<table class=cxr-files><tbody>" + l.checks.map(function (c) { return "<tr><td>" + X(c.check) + "</td><td>" + badge(c.pass ? "PASS" : "FAIL") + "</td><td class=cxr-lim>" + X(String(c.detail || "").slice(0, 160)) + "</td></tr>"; }).join("") + "</tbody></table>" +
      (h.failures && h.failures.length ? "<p class=cxr-lim>Failures in the last 24 h (" + h.failures.length + "): " + h.failures.slice(-6).map(function (f) { return X(f.at) + " " + X(f.check); }).join(" · ") + "</p>" : "");
  }
  async function renderIM(raw) {
    var doc = parse(raw), m = JSON.parse(raw), sig = m.signature, res = "NOT CHECKED";
    try { var d = await H(Object.assign({ domain: sig.domain }, omit(doc, ["signature"]))); res = (d === sig.digest_sha256 && PIN && sig.public_key_b64 === PIN && await edOk(PIN, sig.signature_b64, sig.digest_sha256)) ? "PASS" : "FAIL"; } catch (e) { res = "NOT CHECKED"; }
    addCheck("Integrity monitor report: digest recomputed and Ed25519 signature verified", res, "run " + X(m.run_at) + ", monitor result " + badge(m.result));
    var cnt = Object.keys(m.counts).map(function (k) { return badge(k) + " " + m.counts[k]; }).join(" &nbsp; ");
    var sites = Object.keys(m.proof_fabric_per_site).map(function (s) { var x = m.proof_fabric_per_site[s]; return X(s) + " " + badge(x.result) + " " + x.passed + " passed"; }).join("<br>");
    var off = m.claims.filter(function (c) { return c.status !== "PASS"; });
    $("#cxr-im").innerHTML = "<p>Run " + X(m.run_at) + ": " + badge(m.result) + " · signature " + badge(res) + "</p><p>" + sites + "</p><p>Claims: " + cnt + "</p>" +
      ((m.registry_and_claims.failed_checks || []).length ? "<p class=cxr-lim>Failed checks: " + m.registry_and_claims.failed_checks.map(X).join(", ") + "</p>" : "") +
      "<table class=cxr-files><tbody>" + off.map(function (c) { return "<tr><td><code>" + X(c.claim) + "</code></td><td>" + badge(c.status) + "</td><td class=cxr-lim>register: " + X(c.claim_status) + (c.problems.length ? "; " + X(c.problems.join("; ")) : "") + "</td></tr>"; }).join("") + "</tbody></table>";
  }
  function renderFW(f) {
    $("#cxr-fw").innerHTML = "<p>" + f.files_tracked.toLocaleString() + " files tracked · " + Object.keys(f.grades).map(function (g) { return badge(g) + " " + f.grades[g]; }).join(" ") + " · " + f.findings + " findings</p><p class=cxr-lim>Last checked " + X(f.last_checked_at) + "; last change " + X(f.last_change_at) + ". FALSEWORK is a heuristic detector: a REAL grade means no fabrication pattern was found, not that the code is correct.</p>";
  }
  function renderNow(n) {
    var by = n.claims.by_status || {};
    $("#cxr-now").innerHTML = "<table class=cxr-files><tbody>" +
      "<tr><td>Overall</td><td>" + badge(n.overall_status) + "</td></tr>" +
      "<tr><td>Repository head</td><td><code>" + X(short(n.repository.head_commit, 10)) + "</code> " + X(n.repository.head_subject) + "</td></tr>" +
      "<tr><td>Gateway started</td><td>" + X(n.deployment.gateway_started_at) + " at <code>" + X(short(n.deployment.commit_at_gateway_start, 10)) + "</code></td></tr>" +
      "<tr><td>Fabric</td><td>" + X(n.live.fabric_mode) + ", " + X(n.live.fabric_stage_count) + " stages · cluster " + X(n.live.cluster_size) + " / quorum " + X(n.live.quorum) + "</td></tr>" +
      "<tr><td>Conformance</td><td>" + X(n.live.conformance_summary) + "</td></tr>" +
      "<tr><td>Claims by status</td><td>" + Object.keys(by).map(function (k) { return badge(k) + " " + by[k]; }).join(" ") + "</td></tr>" +
      "<tr><td>Snapshot</td><td>" + X(n.generated_at) + "</td></tr></tbody></table>";
    var kl = n.known_limitations || [];
    $("#cxr-limits").innerHTML = "<p class=cxr-note>" + kl.length + " limitations, copied verbatim from <a href='/now.json'>now.json</a> (" + X(n.generated_at) + ").</p><ol class=cxr-ol>" +
      kl.map(function (x) { return "<li>" + X(typeof x === "string" ? x : JSON.stringify(x)) + "</li>"; }).join("") + "</ol>";
  }

  function tiles(idx, cat, reg) {
    var by = (idx.claims_registry || {}).claims_by_status || {}, t = cat.totals, g = idx.gates_summary || {};
    var cell = function (v, l) { return "<div class=cxr-tile><b>" + X(v) + "</b><span>" + l + "</span></div>"; };
    $("#cxr-tiles").innerHTML = cell(idx.claims.length, "signed public claims") +
      Object.keys(by).sort().map(function (k) { return cell(by[k], "claims " + X(k)); }).join("") +
      cell(t.bundles, "evidence bundles") + cell(t.files.toLocaleString(), "evidence files (" + fmtBytes(t.bytes) + ")") +
      cell(t.pinned_hash_match + " / " + t.pinned_by_signed_claims, "signed-claim files matching their signed hash") +
      cell(t.pinned_missing.length, "signed-claim files missing from the server") +
      Object.keys(g).map(function (k) { return cell(g[k], "gates " + X(k)); }).join("");
    if (t.pinned_missing.length) addCheck("Files pinned by a signed claim but not served (from the catalog build)", "MISSING", t.pinned_missing.map(function (f) { return "<code>" + X(f) + "</code>"; }).join("<br>"));
  }

  /* ------------------------------------------------------------------ etcd live */
  async function runEtcd() {
    try {
      var cap = await getJSON("/evidence/etcd-coordination-2026-10-15/ETCD_CLUSTER.json"), live = await getJSON("/etcd-live.json");
      var capSha = await shaURL("/evidence/etcd-coordination-2026-10-15/ETCD_CLUSTER.json");
      var js = function (k) { var r = live.responses[k]; if (!r || r.http !== 200) return null; try { return JSON.parse(r.body); } catch (e) { return null; } };
      var st = js("status"), ml = js("members"), ver = js("version"), hl = js("health");
      var got = ml ? ml.members.map(function (m) { return String(m.ID) + "|" + m.name; }).sort().join(",") : null;
      var want = cap.members.map(function (m) { return String(m.id) + "|" + m.name; }).sort().join(",");
      var age = (Date.now() - Date.parse(live.checked_at)) / 1000, stale = !(age < 300);
      var rows = [
        ["Signed capture unchanged (SHA-256 matches the signed evidence index)", capSha.sha === "d365aadfeb30155b9a1084d27956cea2414c0d5d9b74601424d2a8c3f1e18dc1" && capSha.sha === live.capture_sha256,
          "<code>" + short(capSha.sha, 12) + "</code>"],
        ["cluster id", !!st && (st.header || {}).cluster_id === cap.cluster_id, "live <code>" + X(st && st.header && st.header.cluster_id) + "</code>, captured <code>" + X(cap.cluster_id) + "</code>"],
        ["raft leader", !!st && String(st.leader) === String(cap.leader.member_id), "live <code>" + X(st && st.leader) + "</code>, captured <code>" + X(cap.leader.member_id) + "</code> (" + X(cap.leader.name) + ")"],
        ["member set", got === want, (ml ? ml.members.length : 0) + " live members vs " + cap.members.length + " captured"],
        ["etcd version", !!ver && ver.etcdserver === cap.etcd_version, "live " + X(ver && ver.etcdserver) + ", captured " + X(cap.etcd_version)],
        ["health", !!hl && hl.health === "true", "/health = " + X(hl && hl.health)],
        ["fresh (fetched less than 5 minutes ago)", !stale, "fetched " + X(live.checked_at) + " (" + Math.round(age) + " s ago)"]
      ];
      var all = rows.every(function (r) { return r[1]; });
      $("#cxr-etcd-checks").innerHTML = "<p>" + badge(all ? "PASS" : (stale ? "STALE" : "FAIL")) + " endpoint <code>" + X(live.endpoint) + "</code> (read-only proxy)</p><table class=cxr-files><tbody>" +
        rows.map(function (r) { return "<tr><td>" + X(r[0]) + "</td><td>" + badge(r[1] ? "PASS" : "FAIL") + "</td><td class=cxr-lim>" + r[2] + "</td></tr>"; }).join("") + "</tbody></table>" +
        "<p class=cxr-lim>Response times: " + Object.keys(live.responses).map(function (k) { var r = live.responses[k]; return X(k) + " " + (r.http ? r.ms + " ms" : X(r.error || "no reply")); }).join(" · ") + "</p>";
      addCheck("etcd coordination cluster: the verifier's 5 checks re-run in this browser on responses fetched " + Math.round(age) + " s ago", all ? "PASS" : (stale ? "STALE" : "FAIL"),
        "cluster <code>" + X(cap.cluster_id) + "</code>, " + cap.members.length + " members, leader " + X(cap.leader.name) + " · <a href='#etcd'>details</a>");
      var leader = st ? String(st.leader) : "";
      $("#cxr-etcd-members").innerHTML = ml ? "<table class=cxr-files><tbody><tr><td><b>Name</b></td><td><b>Member id</b></td><td><b>Region</b></td><td><b>Client URL</b></td><td></td></tr>" +
        ml.members.map(function (m) { var c = cap.members.find(function (x) { return String(x.id) === String(m.ID); }) || {};
          return "<tr><td>" + X(m.name) + "</td><td><code>" + X(m.ID) + "</code></td><td>" + X(c.region || "?") + "</td><td><code>" + X((m.clientURLs || [])[0]) + "</code></td><td>" + (String(m.ID) === leader ? badge("LEADER") : "") + "</td></tr>"; }).join("") +
        "</tbody></table><p class=cxr-lim>Raft term " + X(st && st.raftTerm) + ", raft index " + X(st && st.raftIndex) + ", database " + X(st && st.dbSize) + " bytes.</p>" : badge("NOT CHECKED") + " member list not available";
      $("#cxr-etcd-hist").innerHTML = (live.history || []).map(function (h) { return '<span class="cxr-block cxr-tick ' + (h.pass ? "ok" : "bad") + '" title="' + X(h.at + " " + (h.pass ? "PASS" : "FAIL")) + '"></span>'; }).join("");
      $("#cxr-etcd-cmd").textContent = live.reproduce;
    } catch (e) { $("#cxr-etcd-checks").textContent = "Could not load: " + e.message; addCheck("etcd coordination cluster", "NOT CHECKED", X(e.message)); }
  }

  // Browsers without WebCrypto Ed25519 cannot check signatures here (the library's CDN fallback is blocked by this
  // site's content-security policy). Signature checks then report NOT CHECKED, never FAIL and never PASS.
  var ED = null;
  async function edSupported() {
    if (ED !== null) return ED;
    try { await crypto.subtle.importKey("raw", new Uint8Array(32).fill(1), { name: "Ed25519" }, false, ["verify"]); ED = true; } catch (e) { ED = false; }
    return ED;
  }
  var rawAdd = addCheck;
  addCheck = function (name, result, detail) {
    if (ED === false && /signature|certificates/i.test(name) && result === "FAIL")
      return rawAdd(name, "NOT CHECKED", "This browser has no WebCrypto Ed25519, so signatures could not be checked here. Use a current browser or the offline verifiers below.");
    return rawAdd(name, result, detail);
  };
  async function main() {
    await edSupported();
    var idxRaw, idx, reg = null, cat;
    try { idxRaw = await getText("/cain42-evidence-index.json"); idx = JSON.parse(idxRaw); } catch (e) { addCheck("Load signed evidence index", "NOT CHECKED", X(e.message)); return; }
    try { reg = await getExact("/evidence/claims/CAIN42_FINAL_PUBLIC_CLAIMS.json"); } catch (e) { addCheck("Load signed claims register", "NOT CHECKED", X(e.message)); }
    await runSignedDocs(parse(idxRaw), reg);
    renderClaims(idx); renderGates(idx);
    try { cat = await getJSON("/evidence-catalog.json"); tiles(idx, cat, reg); renderBundles(cat); } catch (e) { addCheck("Load evidence catalog", "NOT CHECKED", X(e.message)); }
    getJSON("/continuous-verification.json").then(renderCV).catch(function (e) { $("#cxr-cv").textContent = e.message; });
    getJSON("/evidence/keystone-codebase-scan-live.json").then(renderFW).catch(function (e) { $("#cxr-fw").textContent = e.message; });
    getJSON("/now.json").then(renderNow).catch(function (e) { $("#cxr-now").textContent = e.message; });
    try { await renderIM(await getText("/evidence/integrity-monitor/latest.json")); } catch (e) { $("#cxr-im").textContent = e.message; }
    await runEtcd();
    var panels = document.querySelectorAll(".cxr-chains .cxr-panel");
    for (var i = 0; i < panels.length; i++) await runChain(panels[i]);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", main); else main();
})();
