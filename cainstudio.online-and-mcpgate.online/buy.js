/* Buy page and order page for the CAIN-42 products on sale. Talks only to /sell/*.
   All text from the server is written with textContent, never as HTML. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function money(n, billing) { return "$" + Number(n).toLocaleString("en-US") + (billing === "monthly" ? "/mo" : ""); }
  function api(path, opts) {
    return fetch(path, opts || {}).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (b) {
        if (!r.ok) throw new Error(b.detail || ("The server answered " + r.status + ". Nothing was saved."));
        return b;
      });
    });
  }
  function fail(box, e) {
    box.textContent = "";
    box.appendChild(el("p", "buy-error", (e && e.message) || "Something went wrong. Nothing was saved."));
  }

  /* ---------------- catalog + order form (buy.html) ---------------- */
  function renderCatalog(data, paid) {
    var list = $("buy-list");
    list.textContent = "";
    data.products.forEach(function (p) {
      var card = el("article", "buy-card");
      card.id = p.id;
      card.appendChild(el("p", "buy-family", p.family + (p.n <= 25 ? " · no. " + p.n + " of 25" : "")));
      card.appendChild(el("h2", "", p.name));
      card.appendChild(el("p", "buy-pitch", p.pitch));
      card.appendChild(el("p", "buy-buyer", "For: " + p.buyer));
      card.appendChild(el("p", "buy-tat", "Turnaround: " + p.tat));
      var ul = el("ul", "buy-deliver");
      p.deliverable.forEach(function (d) { ul.appendChild(el("li", "", d)); });
      card.appendChild(el("h3", "", "What you receive"));
      card.appendChild(ul);
      card.appendChild(el("h3", "", "Options"));
      Object.keys(p.tiers).forEach(function (t) {
        var v = p.tiers[t];
        var row = el("div", "buy-tier");
        var head = el("div", "buy-tier-head");
        head.appendChild(el("strong", "", v.label));
        head.appendChild(el("span", "buy-price", money(v.usd, v.billing)));
        row.appendChild(head);
        row.appendChild(el("p", "", v.what));
        var actions = el("div", "buy-actions");
        if (v.pay_url) {
          var a = el("a", "buy-btn", "Pay " + money(v.usd, v.billing));
          a.href = v.pay_url; a.rel = "noopener";
          actions.appendChild(a);
        }
        var b = el("button", v.pay_url ? "buy-btn buy-btn-quiet" : "buy-btn", v.pay_url ? "Request an invoice instead" : "Order (we invoice you)");
        b.type = "button";
        b.addEventListener("click", function () { openForm(p, t, null); });
        actions.appendChild(b);
        row.appendChild(actions);
        card.appendChild(row);
      });
      card.appendChild(el("h3", "", "Limits you should know"));
      var lim = el("ul", "buy-limits");
      p.limits.forEach(function (d) { lim.appendChild(el("li", "", d)); });
      card.appendChild(lim);
      if (p.demo) { var d = el("a", "buy-demo", "See the engine run live"); d.href = p.demo; card.appendChild(d); }
      list.appendChild(card);
    });
    if (paid && paid.paid) {
      var prod = data.products.filter(function (x) { return x.id === paid.product; })[0];
      if (prod) openForm(prod, paid.tier, paid);
    } else if (location.hash.length > 1) {
      var t = document.getElementById(location.hash.slice(1));
      if (t) t.scrollIntoView();
    }
  }

  function openForm(p, tier, paid) {
    var box = $("buy-form");
    box.textContent = "";
    box.hidden = false;
    var v = p.tiers[tier];
    box.appendChild(el("h2", "", (paid ? "Payment received. " : "") + p.name + " · " + v.label + " · " + money(v.usd, v.billing)));
    box.appendChild(el("p", "", paid
      ? "Tell us what to work on. The clock starts when you send this form."
      : "Send this request and you get a private order page. Nothing is owed and no clock runs until you pay the invoice or the pay link on that page."));
    var form = el("form", "buy-fields");
    function field(key, label, kind, required, value) {
      var w = el("label", "", label + (required ? " *" : ""));
      var i = kind === "textarea" ? el("textarea") : el("input");
      if (kind !== "textarea") i.type = kind === "email" ? "email" : "text";
      i.name = key; i.required = !!required; if (value) i.value = value;
      w.appendChild(i); form.appendChild(w); return i;
    }
    var email = field("email", "Work email", "email", true, paid && paid.email);
    var name = field("name", "Your name", "text", false, paid && paid.name);
    var company = field("company", "Company", "text", false, "");
    var inputs = p.intake.map(function (f) { return [f.key, field("in_" + f.key, f.label, f.kind, f.required, "")]; });
    var submit = el("button", "buy-btn", paid ? "Start my order" : "Send request");
    submit.type = "submit";
    form.appendChild(submit);
    var out = el("div", "buy-result");
    form.appendChild(out);
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      submit.disabled = true;
      var intake = {};
      inputs.forEach(function (x) { intake[x[0]] = x[1].value; });
      api("/sell/orders", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product: p.id, tier: tier, email: email.value, name: name.value, company: company.value,
          intake: intake, stripe_session_id: paid ? paid.session_id : "" })
      }).then(function (r) {
        location.href = r.order_url;
      }).catch(function (e) { submit.disabled = false; fail(out, e); });
    });
    box.appendChild(form);
    box.scrollIntoView();
  }

  function initBuy() {
    var sid = new URLSearchParams(location.search).get("session_id") || "";
    var list = $("buy-list");
    api("/sell/catalog").then(function (data) {
      if (!sid) return renderCatalog(data, null);
      return api("/sell/payment?session_id=" + encodeURIComponent(sid)).then(function (pay) {
        if (pay.order_exists && pay.order_url) { location.href = pay.order_url; return; }
        pay.session_id = sid;
        renderCatalog(data, pay);
        if (!pay.paid) $("buy-notice").textContent = "We could not confirm a payment for this checkout yet. If you just paid, wait a minute and reload.";
      });
    }).catch(function (e) { fail(list, e); });
  }

  /* ---------------- order page (buy-order.html) ---------------- */
  var LABEL = { requested: "Request received, awaiting payment", paid: "Paid, queued", in_progress: "In progress",
    needs_input: "We need something from you", delivered: "Delivered", refunded: "Refunded", cancelled: "Cancelled" };

  function renderOrder(o, token) {
    var box = $("order");
    box.textContent = "";
    box.appendChild(el("p", "buy-family", "Order " + o.ref));
    box.appendChild(el("h1", "", o.product_name + " · " + o.tier_label));
    box.appendChild(el("p", "buy-status buy-status-" + o.status, LABEL[o.status] || o.status));
    box.appendChild(el("p", "", "Price: " + money(o.price_usd, o.billing) + (o.due_at ? " · Due by " + o.due_at.replace("T", " ").replace("Z", " UTC") : " · No clock is running yet")));
    if (o.status === "requested") {
      if (o.pay_url) { var a = el("a", "buy-btn", "Pay " + money(o.price_usd, o.billing)); a.href = o.pay_url; a.rel = "noopener"; box.appendChild(a); }
      box.appendChild(el("p", "", "We will send an invoice to the email you gave. Work starts and the clock runs once payment is confirmed. Keep this page's address: it is your private link to this order."));
    }
    if (o.delivery) {
      var d = el("section", "buy-delivery");
      d.appendChild(el("h2", "", "Your deliverable"));
      d.appendChild(el("p", "", o.delivery.verdict + " — " + o.delivery.summary));
      var dl = el("a", "buy-btn", "Download the evidence bundle");
      dl.href = "/sell/orders/" + encodeURIComponent(token) + "/bundle";
      d.appendChild(dl);
      d.appendChild(el("p", "buy-mono", "SHA-256 " + o.delivery.sha256));
      d.appendChild(el("p", "", "The bundle passed its verifier before we released it. Unzip it and run the verifier inside to check it yourself; it needs none of our code."));
      box.appendChild(d);
    }
    box.appendChild(el("h2", "", "History"));
    var ev = el("ul", "buy-events");
    o.events.forEach(function (e) { ev.appendChild(el("li", "", e.at.replace("T", " ").replace("Z", "") + " · " + (LABEL[e.stage] || e.stage) + (e.note ? " · " + e.note : ""))); });
    box.appendChild(ev);
    box.appendChild(el("h2", "", "Messages"));
    var ms = el("div", "buy-messages");
    if (!o.messages.length) ms.appendChild(el("p", "", "No messages yet."));
    o.messages.forEach(function (m) {
      var p = el("p", "buy-msg buy-msg-" + (m.from === "customer" ? "you" : "us"));
      p.appendChild(el("strong", "", (m.from === "customer" ? "You" : "CAIN-42") + " · " + m.at.replace("T", " ").replace("Z", "") + " "));
      p.appendChild(el("span", "", m.text));
      ms.appendChild(p);
    });
    box.appendChild(ms);
    var form = el("form", "buy-fields");
    var ta = el("textarea"); ta.required = true; ta.maxLength = 4000; ta.placeholder = "Write to us about this order";
    var send = el("button", "buy-btn", "Send message"); send.type = "submit";
    var out = el("div", "buy-result");
    form.appendChild(ta); form.appendChild(send); form.appendChild(out);
    form.addEventListener("submit", function (e) {
      e.preventDefault(); send.disabled = true;
      api("/sell/orders/" + encodeURIComponent(token) + "/message", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: ta.value }) })
        .then(function (o2) { if (o.pay_url) o2.pay_url = o.pay_url; renderOrder(o2, token); })
        .catch(function (err) { send.disabled = false; fail(out, err); });
    });
    box.appendChild(form);
  }

  function initOrder() {
    var token = location.hash.slice(1);
    var box = $("order");
    if (!token) { box.textContent = "This page needs your private order link. Open the link you were given after ordering."; return; }
    api("/sell/orders/" + encodeURIComponent(token)).then(function (o) { renderOrder(o, token); }).catch(function (e) { fail(box, e); });
  }

  document.addEventListener("DOMContentLoaded", function () {
    if ($("buy-list")) initBuy();
    if ($("order")) initOrder();
  });
})();
