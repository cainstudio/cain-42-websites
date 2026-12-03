/* PROOFLOOP pilot intake (loop-paid.html). Stripe redirects here with ?session_id=cs_...; the server checks the
   payment with Stripe before it accepts anything. Without a session id, the server matches the checkout email. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var form = $("lo-form");
  if (!form) return;
  var params = new URLSearchParams(location.search);
  var sid = params.get("session_id") || "";
  if (sid.indexOf("{") >= 0) sid = "";          // an unfilled Stripe template, not a real id
  var state = $("lo-paystate"), result = $("lo-result"), submit = $("lo-submit");

  function show(el, kind, html) { el.className = "lo-msg lo-" + kind; el.innerHTML = html; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
  var FALLBACK = "Our order form is being switched on right now. Please email your file, one sentence about the defect " +
    "and (if you have one) your acceptance test to <a href=\"mailto:firmeai2026@gmail.com?subject=PROOFLOOP%20pilot%20-%20my%20file\">firmeai2026@gmail.com</a>. " +
    "Your 48-hour clock starts once we have your file and an agreed acceptance test, and we reply within one business day.";
  function errText(res, body) {
    if (res.status === 404 || res.status === 405) return null;   // the order service is not live yet
    var d = body && body.detail;
    if (typeof d === "string") return d;
    if (Array.isArray(d) && d.length) return "Please check the form: " + (d[0].msg || "a field is missing");
    if (res.status === 429) return "Too many tries from this connection. Please wait a few minutes and try again.";
    return "Something went wrong (HTTP " + res.status + "). Nothing was charged again. Please try once more.";
  }

  // 1. Payment state
  if (sid) {
    fetch("/loop/payment?session_id=" + encodeURIComponent(sid), {headers: {"Accept": "application/json"}})
      .then(function (r) { return r.json().then(function (b) { return [r, b]; }); })
      .then(function (rb) {
        var r = rb[0], b = rb[1];
        if (!r.ok) { var m = errText(r, b); show(state, m === null ? "info" : "err", m === null ? FALLBACK : esc(m)); return; }
        if (b.order_exists && b.order_url) {
          show(state, "ok", "You already sent your file for this payment. <a href=\"" + esc(b.order_url) + "\">Open your order page</a>.");
          form.style.display = "none";
          return;
        }
        if (b.paid) {
          show(state, "ok", "<span class=\"lo-paid\">Paid</span> Stripe confirmed your $500 PROOFLOOP pilot. Fill in the form below.");
          if (b.email && !$("lo-email").value) $("lo-email").value = b.email;
          if (b.name && !$("lo-name").value) $("lo-name").value = b.name;
        } else {
          show(state, "err", "Stripe has not confirmed this payment yet. If you just paid, wait a minute and reload this page.");
        }
      })
      .catch(function () { show(state, "info", "We could not reach the payment check just now. You can still send the form; we confirm the payment when you submit."); });
  } else {
    show(state, "info", "Paid already? Open the link Stripe showed after payment (it contains your checkout " +
      "reference). For security, an email address alone cannot claim an order. If you lost the link, email " +
      "<a href=\"mailto:firmeai2026@gmail.com?subject=PROOFLOOP%20pilot%20-%20recover%20my%20order\">firmeai2026@gmail.com</a> " +
      "from the address you paid with.");
    form.style.display = "none";
  }

  // 2. File drop / picker
  function readFile(f) {
    if (!f) return;
    if (f.size > 100000) { show(result, "err", "That file is larger than the pilot allows (100 KB). Send one module."); return; }
    var rd = new FileReader();
    rd.onload = function () { $("lo-source").value = rd.result; $("lo-filename").value = f.name; };
    rd.readAsText(f);
  }
  $("lo-file").addEventListener("change", function (e) { readFile(e.target.files[0]); });
  var drop = $("lo-drop");
  ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("lo-over"); }); });
  ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("lo-over"); }); });
  drop.addEventListener("drop", function (e) { readFile(e.dataTransfer.files[0]); });

  // 3. Submit
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var email = $("lo-email").value.trim(), source = $("lo-source").value, defect = $("lo-defect").value.trim();
    if (email.indexOf("@") < 1) { show(result, "err", "Enter the email address you used at checkout."); $("lo-email").focus(); return; }
    if (!source.trim()) { show(result, "err", "Add the Python file you want fixed."); $("lo-source").focus(); return; }
    if (defect.length < 10) { show(result, "err", "Describe the defect in one sentence: what should happen, and what happens instead."); $("lo-defect").focus(); return; }
    submit.disabled = true; submit.textContent = "Checking payment and scanning your file…";
    show(result, "info", "Sending…");
    fetch("/loop/orders", {
      method: "POST", headers: {"Content-Type": "application/json", "Accept": "application/json"},
      body: JSON.stringify({stripe_session_id: sid, email: email, customer_name: $("lo-name").value.trim(),
        company: $("lo-company").value.trim(), filename: $("lo-filename").value.trim() || "module.py",
        source: source, defect: defect, acceptance_test: $("lo-test").value})
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { return [r, b]; }); })
      .then(function (rb) {
        var r = rb[0], b = rb[1];
        if (!r.ok || !b.order_url) {
          var m = errText(r, b);
          show(result, m === null ? "info" : "err", m === null ? FALLBACK : esc(m));
          submit.disabled = false; submit.textContent = "Send my file";
          return;
        }
        var url = location.origin + b.order_url;
        try { localStorage.setItem("cain42-loop-order", b.order_url); } catch (x) {}
        show(result, "ok", "Received. Your order is <b>" + esc(b.ref) + "</b>. Save this private link; it is the only way to open your order:<div class=\"lo-copy\">" + esc(url) + "</div>Opening it now…");
        setTimeout(function () { location.href = b.order_url; }, 2500);
      })
      .catch(function () {
        show(result, "err", "We could not reach the server. Your file was not sent. Check your connection and try again.");
        submit.disabled = false; submit.textContent = "Send my file";
      });
  });
})();
