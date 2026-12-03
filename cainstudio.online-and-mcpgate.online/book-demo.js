// Book a demo: posts to /api/demo-request (contract in platform-gateway/demo_requests.py) and shows only what the
// server confirmed. A request that was not stored never shows "received". External file: clawx.click's CSP blocks
// inline script.
(function () {
  "use strict";
  var form = document.getElementById("bd-form");
  if (!form) return;
  var err = document.getElementById("bd-error");
  var btn = document.getElementById("bd-submit");
  var SITES = ["cainstudio.online", "mcpgate.online", "clawx.click"];
  var EMAIL = /^[^@\s<>"',;]{1,64}@[A-Za-z0-9.-]{1,253}\.[A-Za-z]{2,24}$/;

  function site() {
    var h = location.hostname.replace(/^www\./, "");
    return SITES.indexOf(h) >= 0 ? h : "";
  }

  function showError(msg, field) {
    err.textContent = msg;
    err.hidden = false;
    if (field) { field.setAttribute("aria-invalid", "true"); field.focus(); }
  }

  form.addEventListener("input", function (e) {
    if (e.target.getAttribute("aria-invalid")) e.target.removeAttribute("aria-invalid");
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    err.hidden = true;
    var f = form.elements;
    var required = [["name", "Please enter your name."], ["email", "Please enter your work email."],
                    ["company", "Please enter your company."]];
    for (var i = 0; i < required.length; i++) {
      if (!f[required[i][0]].value.trim()) return showError(required[i][1], f[required[i][0]]);
    }
    if (!EMAIL.test(f.email.value.trim())) return showError("That email address does not look valid.", f.email);

    var body = {
      name: f.name.value.trim(), email: f.email.value.trim(), company: f.company.value.trim(),
      role: f.role.value.trim(), team_size: f.team_size.value, interest: f.interest.value,
      message: f.message.value.trim(), site: site(), website: f.website.value
    };
    btn.disabled = true;
    btn.textContent = "Sending…";

    fetch("/api/demo-request", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: "unexpected response (" + r.status + ")" }; });
    }).then(function (res) {
      if (!res || !res.ok) throw new Error((res && res.error) || "the request was not accepted");
      done(res, body.email);
    }).catch(function (x) {
      showError("Your request was not sent: " + x.message + ". You can also email firmeai2026@gmail.com.");
      btn.disabled = false;
      btn.textContent = "Request demo";
    });
  });

  function done(res, email) {
    form.hidden = true;
    var box = document.getElementById("bd-done");
    document.getElementById("bd-ref").textContent = res.id || "";
    var text = document.getElementById("bd-done-text");
    var book = document.getElementById("bd-book");
    if (res.booking_url) {
      book.href = res.booking_url;
      book.hidden = false;
      text.textContent = "Pick a time that suits you now, or we will email " + email + " to arrange one.";
    } else {
      text.textContent = "We will email " + email + " to confirm a time.";
    }
    box.hidden = false;
    box.focus();
  }
})();
