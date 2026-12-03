/* Private PROOFLOOP order page. The order token lives in the URL fragment (#...), which browsers never send to the
   server in requests or Referer headers; the page reads it and calls /loop/orders/{token}. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  document.addEventListener("DOMContentLoaded", function () {
    var b = $("lo-copy");
    if (!b) return;
    b.addEventListener("click", function () {
      var url = location.href, ok = function () { $("lo-copy-ok").textContent = "Copied. Keep it somewhere safe."; };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(ok, function () { window.prompt("Copy your private link:", url); });
      } else { window.prompt("Copy your private link:", url); }
    });
  });
  var token = decodeURIComponent((location.hash || "").replace(/^#/, ""));
  if (!token) {
    try { var saved = localStorage.getItem("cain42-loop-order"); if (saved) { location.replace(saved); return; } } catch (x) {}
  }
  var base = "/loop/orders/" + encodeURIComponent(token);
  var HELP = {
    received: "We have your file and your payment. FALSEWORK is scanning it.",
    scanned: "FALSEWORK has scanned your file. Next we agree the acceptance test with you.",
    test_proposed: "We drafted an acceptance test. Please read it below and approve it, or tell us what to change.",
    test_agreed: "The acceptance test is agreed. We are writing the fix and will prove it against your test.",
    in_progress: "The fix is being written and proved in a locked sandbox: your test must fail on the old code and pass on the new.",
    needs_info: "We need something from you. Please read our latest message and reply below.",
    delivered: "Done. Your signed evidence bundle is ready to download.",
    refund_due: "We could not produce a signed, proved fix. Your pilot is being refunded; our message below says why.",
    refunded: "Your pilot was refunded."
  };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
  function when(iso) { if (!iso) return ""; var d = new Date(iso); return isNaN(d) ? iso : d.toLocaleString(undefined, {dateStyle: "medium", timeStyle: "short"}); }
  function show(el, kind, html) { el.className = "lo-msg lo-" + kind; el.innerHTML = html; }

  function render(o) {
    $("lo-load").style.display = "none";
    $("lo-order").hidden = false;
    document.title = o.ref + " · Your PROOFLOOP order | CAIN-42";
    $("lo-ref").textContent = o.ref;
    var dueEl = $("lo-due");
    if ($("lo-due-label")) $("lo-due-label").hidden = !o.due_at;
    if (!o.due_at) {
      // The 48-hour clock starts when the acceptance test is agreed (the promise on every sales page).
      dueEl.textContent = "The 48-hour clock starts when you approve the acceptance test" +
        (o.stage === "test_proposed" ? ". It is ready for you below." : ". We are drafting it now.");
      dueEl.className = "lo-due";
    } else {
      var due = new Date(o.due_at), hours = (due - new Date()) / 36e5;
      dueEl.textContent = when(o.due_at) + (o.stage === "delivered" ? "" : hours > 0 ? " (" + Math.ceil(hours) + " hours left)" : " (past due: you are owed a refund if you want one)");
      dueEl.className = "lo-due" + (hours <= 0 && o.stage !== "delivered" ? " lo-late" : "");
    }
    $("lo-stage").textContent = o.stage_label;
    $("lo-stage-help").textContent = HELP[o.stage] || "";
    var steps = $("lo-steps"); steps.innerHTML = "";
    var current = (o.timeline.filter(function (s) { return !s.done; })[0] || {}).stage;
    o.timeline.forEach(function (s) {
      var li = document.createElement("li");
      li.className = s.done ? "lo-done" : (s.stage === current ? "lo-now" : "");
      li.innerHTML = "<b>" + esc(s.label) + "</b>" + (s.at ? esc(when(s.at)) : (s.stage === current ? "Next" : "&nbsp;"));
      steps.appendChild(li);
    });

    // delivery
    var dlv = o.delivery;
    $("lo-delivery").hidden = !o.bundle_ready;
    if (o.bundle_ready && dlv) {
      $("lo-delivery-text").innerHTML = "Run <code>" + esc(dlv.run_id) + "</code>, verdict <b>" + esc(dlv.verdict) +
        "</b>. Before we released it, the bundle passed its own verifier with our pinned public key (" + esc(dlv.verifier_output) + ")." +
        (dlv.anchored ? " Its hash is co-signed by the CAIN-42 cluster; the receipt is in the bundle." : " This record was not co-signed on the CAIN-42 cluster; the signed record and its verifier stand on their own (see anchor-status.json in the bundle).") +
        (dlv.note ? "<br><br>" + esc(dlv.note) : "") + "<br><span class=\"lo-muted\">SHA-256 of the bundle: " + esc(dlv.bundle_sha256) + "</span>";
      $("lo-bundle").href = base + "/bundle";
      $("lo-verify-cmd").textContent = "python3 verify_keystone.py --pinned-pub <key>\n# then follow VERIFY.md in the bundle (acceptance test hash, quorum receipt)";
      fetch("/keystone/public-key", {headers: {"Accept": "application/json"}}).then(function (r) { return r.json(); })
        .then(function (k) { if (k && k.public_key_b64) $("lo-verify-cmd").textContent = "python3 verify_keystone.py --pinned-pub " + k.public_key_b64 + "\n# then follow VERIFY.md in the bundle (acceptance test hash, quorum receipt)"; })
        .catch(function () {});
    }

    // proposed test
    $("lo-test-card").hidden = !(o.proposed_test && !o.test_approved);
    if (o.proposed_test) $("lo-test").textContent = o.proposed_test;

    // scan
    $("lo-file").textContent = o.filename || "your file";
    var sc = o.scan || {};
    var f = sc.findings || [];
    $("lo-scan-sum").innerHTML = sc.error ? esc(sc.error) :
      "Grade <span class=\"lo-grade " + esc(sc.grade) + "\">" + esc(sc.grade || "UNKNOWN") + "</span> with " + f.length + " finding" + (f.length === 1 ? "" : "s") +
      (sc.scanned_ms != null ? ", in " + esc(sc.scanned_ms) + " ms." : ".") +
      (f.length ? "" : " The automatic scan found nothing it recognizes. We still look at the defect you described.") +
      (sc.security_scan_error ? " " + esc(sc.security_scan_error) + "." : "");
    var box = $("lo-findings"); box.innerHTML = "";
    f.forEach(function (x) {
      var d = document.createElement("div"); d.className = "lo-find";
      d.innerHTML = "<b>Line " + esc(x.line) + " · " + esc(x.check) + "</b> <span class=\"lo-muted\">" + esc(x.severity) + "</span><br>" +
        esc(x.detail) + (x.snippet ? "<br><code>" + esc(x.snippet) + "</code>" : "");
      box.appendChild(d);
    });

    // messages: operator notes + customer messages, oldest first
    var th = $("lo-thread"); th.innerHTML = "";
    (o.messages || []).forEach(function (m) {
      var li = document.createElement("li"); li.className = m.from === "customer" ? "" : "lo-them";
      li.innerHTML = "<small>" + (m.from === "customer" ? "You" : "CAIN-42 team") + " · " + esc(when(m.at)) + "</small>" + esc(m.text).replace(/\n/g, "<br>");
      th.appendChild(li);
    });
    if (!(o.messages || []).length) th.innerHTML = "<li><small>No messages yet.</small>Write to us any time below; it is attached to this order.</li>";

    $("lo-defect").textContent = o.defect;
    $("lo-sha").textContent = o.source_sha256;
  }

  function load() {
    if (!token) { show($("lo-load"), "err", "This page needs your private order link. Open the link you saved when you sent your file, or write to <a href=\"mailto:firmeai2026@gmail.com\">firmeai2026@gmail.com</a> with the email you paid with."); return; }
    fetch(base, {headers: {"Accept": "application/json"}, cache: "no-store"})
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { return [r, b]; }); })
      .then(function (rb) {
        if (!rb[0].ok) { show($("lo-load"), "err", esc((rb[1] && rb[1].detail) || "We could not load this order.")); return; }
        try { localStorage.setItem("cain42-loop-order", "/loop-order.html#" + token); } catch (x) {}
        render(rb[1]);
      })
      .catch(function () { show($("lo-load"), "err", "We could not reach the server. Your order is safe; reload in a moment."); });
  }

  $("lo-approve").addEventListener("click", function () {
    var b = this; b.disabled = true;
    fetch(base + "/approve-test", {method: "POST", headers: {"Accept": "application/json"}})
      .then(function (r) { return r.json().then(function (j) { if (r.ok) render(j); else alert(j.detail || "Could not approve the test."); }); })
      .finally(function () { b.disabled = false; });
  });

  $("lo-msg-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var text = $("lo-msg").value.trim(), out = $("lo-msg-result"), btn = $("lo-send");
    if (!text) return;
    btn.disabled = true;
    fetch(base + "/message", {method: "POST", headers: {"Content-Type": "application/json", "Accept": "application/json"}, body: JSON.stringify({text: text})})
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return [r, j]; }); })
      .then(function (rj) {
        if (rj[0].ok) { $("lo-msg").value = ""; render(rj[1]); show(out, "ok", "Sent. It is attached to your order."); }
        else show(out, "err", esc(rj[1].detail || "Could not send the message."));
      })
      .catch(function () { show(out, "err", "We could not reach the server. Your message was not sent."); })
      .finally(function () { btn.disabled = false; });
  });

  load();
  setInterval(function () { if (!document.hidden && token) load(); }, 60000);
  window.addEventListener("hashchange", function () { location.reload(); });
})();
