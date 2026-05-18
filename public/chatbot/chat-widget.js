/*
 * Rejuvenate & Refine — decision-tree FAQ chatbot widget
 * Pure frontend, zero dependencies, Shadow DOM isolated.
 * Embed with:  <script src="/chatbot/chat-widget.js"></script>
 *
 * Content lives in /chatbot/chat-config.json — edit that, not this file.
 */
(function () {
  "use strict";

  if (window.__rrChatbotLoaded) return;
  window.__rrChatbotLoaded = true;

  var CONFIG_URL = "/chatbot/chat-config.json";

  /* ----------------------------------------------------------------------
   * submitLead — POSTs the chat lead to the same /api/lead endpoint the
   * gift-card popup uses. Discriminates on channel:"chat" so the server
   * skips email + captcha validation and tags the GHL contact appropriately.
   *
   * Fire-and-forget on the caller side: this returns a Promise, but the chat
   * UX never awaits it. One retry on transport failure or 5xx after 500 ms.
   * Client (4xx) errors are not retried — they will not get better on retry.
   * After the retry, a warning is logged and the promise resolves; the chat
   * continues unaffected.
   * -------------------------------------------------------------------- */
  var LEAD_ENDPOINT = "/api/lead";
  var LEAD_RETRY_DELAY_MS = 500;

  function sleep(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  async function submitLead(lead) {
    console.log("[LEAD]", lead);

    var payload = {
      channel: "chat",
      firstName: lead.name,
      phone: lead.phone,
      interest: lead.interest || "",
      note: lead.note || "",
      tags: lead.tags && lead.tags.length ? lead.tags.slice() : ["website-chat"],
    };

    for (var attempt = 1; attempt <= 2; attempt++) {
      try {
        var res = await fetch(LEAD_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) return;
        if (res.status < 500) {
          console.warn(
            "[chatbot] /api/lead rejected lead (status " +
              res.status +
              "), not retrying",
          );
          return;
        }
        // 5xx → fall through to retry
      } catch (err) {
        console.warn("[chatbot] /api/lead network error:", err);
      }
      if (attempt < 2) await sleep(LEAD_RETRY_DELAY_MS);
    }
    console.warn("[chatbot] /api/lead failed after retry; lead not delivered");
  }

  /* ---------------------------------------------------------------- state */
  var state = {
    view: "closed", // "closed" | "leadForm" | "chat"
    config: null,
    configError: false,
    loading: false,
    lead: null, // { name, phone, interest, notes: [], tags: [] }
    nodeStack: ["main"],
    teaserDismissed: false,
    pulsed: false,
  };

  /* ----------------------------------------------------------------- refs */
  var host, shadow, root, bubbleEl, teaserEl, panelEl, bodyEl;

  /* --------------------------------------------------------------- icons */
  var ICON_CHAT =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/><path d="M8 12h.01"/><path d="M12 12h.01"/><path d="M16 12h.01"/></svg>';
  var ICON_CLOSE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="M6 6l12 12"/></svg>';
  var ICON_CHEVRON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
  var ICON_SEND =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>';

  /* --------------------------------------------------------------- styles */
  var STYLES = [
    ":host{all:initial;}",
    "*{box-sizing:border-box;margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;}",
    ".rr-root{position:fixed;bottom:24px;right:24px;z-index:2147483000;}",
    "@media (max-width:480px){.rr-root{bottom:16px;right:16px;}}",

    /* bubble */
    ".rr-bubble{width:60px;height:60px;border-radius:50%;background:#2563eb;color:#fff;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 24px rgba(37,99,235,.4);transition:transform .18s ease,box-shadow .18s ease;position:relative;}",
    ".rr-bubble:hover{transform:scale(1.06);box-shadow:0 8px 30px rgba(37,99,235,.5);}",
    ".rr-bubble svg{width:26px;height:26px;}",
    ".rr-bubble.rr-pulse::after{content:'';position:absolute;inset:0;border-radius:50%;border:2px solid #2563eb;animation:rr-pulse 2s ease-out 3;}",
    "@keyframes rr-pulse{0%{transform:scale(1);opacity:.7;}100%{transform:scale(1.8);opacity:0;}}",

    /* teaser */
    ".rr-teaser{position:absolute;bottom:74px;right:0;width:248px;background:#fff;border-radius:14px;padding:14px 32px 14px 14px;box-shadow:0 10px 34px rgba(17,24,39,.18);display:flex;gap:10px;align-items:flex-start;animation:rr-fade-up .3s ease;cursor:pointer;}",
    ".rr-teaser img{width:38px;height:38px;border-radius:50%;object-fit:cover;flex-shrink:0;}",
    ".rr-teaser p{font-size:13.5px;line-height:1.4;color:#1f2937;}",
    ".rr-teaser-close{position:absolute;top:8px;right:8px;width:20px;height:20px;border:none;background:transparent;color:#9ca3af;cursor:pointer;display:flex;align-items:center;justify-content:center;}",
    ".rr-teaser-close svg{width:14px;height:14px;}",

    /* panel */
    ".rr-panel{position:absolute;bottom:74px;right:0;width:374px;max-width:calc(100vw - 32px);height:600px;max-height:calc(100vh - 110px);background:#fff;border-radius:16px;box-shadow:0 18px 60px rgba(17,24,39,.28);display:flex;flex-direction:column;overflow:hidden;animation:rr-fade-up .26s ease;}",
    "@media (max-width:480px){.rr-panel{width:calc(100vw - 24px);height:calc(100vh - 96px);bottom:74px;}}",

    /* header */
    ".rr-header{background:linear-gradient(135deg,#3b82f6,#2563eb);color:#fff;padding:16px 16px;display:flex;align-items:center;gap:12px;flex-shrink:0;}",
    ".rr-header img{width:40px;height:40px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,.55);}",
    ".rr-header-title{flex:1;font-size:15.5px;font-weight:600;}",
    ".rr-header-btn{width:30px;height:30px;border:none;background:rgba(255,255,255,.16);color:#fff;border-radius:8px;cursor:pointer;display:flex;align-items:center;justify-content:center;}",
    ".rr-header-btn:hover{background:rgba(255,255,255,.28);}",
    ".rr-header-btn svg{width:18px;height:18px;}",

    /* body */
    ".rr-body{flex:1;overflow-y:auto;padding:18px 16px;background:#f6f7f9;}",
    ".rr-body::-webkit-scrollbar{width:6px;}",
    ".rr-body::-webkit-scrollbar-thumb{background:#d1d5db;border-radius:3px;}",

    /* lead form */
    ".rr-lead-greet{display:flex;gap:10px;align-items:flex-start;margin-bottom:16px;}",
    ".rr-lead-greet img{width:34px;height:34px;border-radius:50%;object-fit:cover;flex-shrink:0;}",
    ".rr-lead-greet p{background:#fff;border-radius:4px 14px 14px 14px;padding:11px 13px;font-size:13.5px;line-height:1.45;color:#1f2937;box-shadow:0 1px 3px rgba(17,24,39,.08);}",
    ".rr-field{margin-bottom:11px;}",
    ".rr-field label{display:block;font-size:11.5px;font-weight:600;color:#6b7280;margin-bottom:4px;}",
    ".rr-field input,.rr-field select,.rr-note textarea{width:100%;border:1px solid #d1d5db;border-radius:9px;padding:10px 12px;font-size:14px;color:#1f2937;background:#fff;outline:none;transition:border-color .15s ease,box-shadow .15s ease;}",
    ".rr-field input:focus,.rr-field select:focus,.rr-note textarea:focus{border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.15);}",
    ".rr-field input.rr-invalid{border-color:#dc2626;}",
    ".rr-disclaimer{background:#eef0f3;border-radius:9px;padding:10px 12px;font-size:11px;line-height:1.45;color:#6b7280;margin:13px 0;}",
    ".rr-submit{width:100%;background:#2563eb;color:#fff;border:none;border-radius:10px;padding:12px;font-size:14.5px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:7px;transition:background .15s ease;}",
    ".rr-submit:hover{background:#1d4ed8;}",
    ".rr-submit svg{width:16px;height:16px;}",

    /* chat bubbles */
    ".rr-msg{display:flex;margin-bottom:10px;animation:rr-fade-up .22s ease;}",
    ".rr-msg-bot{gap:8px;align-items:flex-start;}",
    ".rr-msg-bot img{width:28px;height:28px;border-radius:50%;object-fit:cover;flex-shrink:0;}",
    ".rr-bubble-bot{background:#fff;border-radius:4px 13px 13px 13px;padding:10px 13px;font-size:13.5px;line-height:1.5;color:#1f2937;box-shadow:0 1px 3px rgba(17,24,39,.08);max-width:84%;}",
    ".rr-bubble-bot p+p{margin-top:6px;}",
    ".rr-svc-title{font-weight:700;font-size:14.5px;}",
    ".rr-svc-sub{font-style:italic;color:#6b7280;font-size:12.5px;}",
    ".rr-msg-user{justify-content:flex-end;}",
    ".rr-bubble-user{background:#2563eb;color:#fff;border-radius:13px 13px 4px 13px;padding:10px 13px;font-size:13.5px;line-height:1.45;max-width:84%;}",

    /* facts */
    ".rr-facts{margin-top:9px;border-top:1px solid #eef0f3;padding-top:8px;}",
    ".rr-fact{display:flex;justify-content:space-between;gap:12px;font-size:12px;padding:2px 0;}",
    ".rr-fact span:first-child{color:#6b7280;}",
    ".rr-fact span:last-child{color:#1f2937;font-weight:500;text-align:right;}",

    /* contact block */
    ".rr-contact{background:#fff;border-radius:13px;padding:12px 13px;font-size:12.5px;line-height:1.55;color:#1f2937;box-shadow:0 1px 3px rgba(17,24,39,.08);margin-bottom:10px;}",
    ".rr-contact dt{color:#6b7280;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.03em;margin-top:8px;}",
    ".rr-contact dt:first-child{margin-top:0;}",
    ".rr-contact a{color:#2563eb;text-decoration:none;}",
    ".rr-hours{display:flex;justify-content:space-between;gap:12px;}",

    /* controls */
    ".rr-controls{display:flex;flex-direction:column;gap:7px;margin-top:4px;margin-bottom:4px;}",
    ".rr-opt{width:100%;text-align:left;background:#fff;border:1px solid #dbe0e6;border-radius:10px;padding:10px 13px;font-size:13.5px;color:#2563eb;font-weight:500;cursor:pointer;transition:background .14s ease,border-color .14s ease;}",
    ".rr-opt:hover{background:#eff4ff;border-color:#2563eb;}",
    ".rr-opt-back{color:#6b7280;}",
    ".rr-opt-back:hover{background:#f1f2f4;border-color:#cbd1d8;}",

    /* note capture */
    ".rr-note{display:flex;flex-direction:column;gap:8px;margin-top:4px;}",
    ".rr-note textarea{resize:none;min-height:74px;font-family:inherit;}",

    /* footer */
    ".rr-footer{flex-shrink:0;text-align:center;padding:8px;font-size:10.5px;color:#9ca3af;background:#fff;border-top:1px solid #eef0f3;}",

    /* misc */
    ".rr-loading{text-align:center;color:#6b7280;font-size:13px;padding:30px 0;}",
    "@keyframes rr-fade-up{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:translateY(0);}}",
  ].join("");

  /* -------------------------------------------------------------- helpers */
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function interpolate(str) {
    if (!str) return "";
    return String(str).replace(/\{([^}]+)\}/g, function (_, key) {
      if (key === "name") {
        return (state.lead && state.lead.name) || "there";
      }
      var parts = key.split(".");
      var val = state.config;
      for (var i = 0; i < parts.length && val != null; i++) {
        val = val[parts[i]];
      }
      return val == null ? "" : String(val);
    });
  }

  function avatar() {
    return (state.config && state.config.brand && state.config.brand.avatar) || "";
  }

  /* ---------------------------------------------------------------- build */
  function build() {
    host = document.createElement("div");
    host.id = "rr-chatbot-host";
    shadow = host.attachShadow({ mode: "open" });

    var style = document.createElement("style");
    style.textContent = STYLES;
    shadow.appendChild(style);

    root = el("div", "rr-root");
    shadow.appendChild(root);

    renderBubble();
    document.body.appendChild(host);
  }

  /* --------------------------------------------------------------- bubble */
  function renderBubble() {
    root.innerHTML = "";

    bubbleEl = el("button", "rr-bubble" + (state.pulsed ? "" : " rr-pulse"), ICON_CHAT);
    bubbleEl.setAttribute("aria-label", "Open chat");
    bubbleEl.addEventListener("click", openPanel);
    state.pulsed = true;
    root.appendChild(bubbleEl);

    if (!state.teaserDismissed) {
      window.setTimeout(showTeaser, 1400);
    }
  }

  function showTeaser() {
    if (state.teaserDismissed || state.view !== "closed" || !root) return;
    var text =
      (window.__rrTeaserText) ||
      "Hi there, have a question? Tap here.";
    teaserEl = el("div", "rr-teaser");
    var img = el("img");
    img.src = "/images/DrRobledo.webp";
    img.alt = "";
    teaserEl.appendChild(img);
    teaserEl.appendChild(el("p", null, escapeHtml(text)));
    var close = el("button", "rr-teaser-close", ICON_CLOSE);
    close.setAttribute("aria-label", "Dismiss");
    close.addEventListener("click", function (e) {
      e.stopPropagation();
      dismissTeaser();
    });
    teaserEl.appendChild(close);
    teaserEl.addEventListener("click", openPanel);
    root.appendChild(teaserEl);
  }

  function dismissTeaser() {
    state.teaserDismissed = true;
    if (teaserEl && teaserEl.parentNode) teaserEl.parentNode.removeChild(teaserEl);
    teaserEl = null;
  }

  /* ----------------------------------------------------------- open/close */
  function openPanel() {
    dismissTeaser();
    state.view = state.lead ? "chat" : "leadForm";
    renderPanel();

    if (!state.config && !state.loading) {
      state.loading = true;
      fetch(CONFIG_URL)
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        })
        .then(function (cfg) {
          state.config = cfg;
          state.loading = false;
          if (cfg.teaser && cfg.teaser.text) window.__rrTeaserText = cfg.teaser.text;
          renderPanel();
        })
        .catch(function (err) {
          console.error("[rr-chatbot] config load failed:", err);
          state.loading = false;
          state.configError = true;
          renderPanel();
        });
    }
  }

  function closePanel() {
    state.view = "closed";
    renderBubble();
  }

  /* ---------------------------------------------------------------- panel */
  function renderPanel() {
    root.innerHTML = "";

    bubbleEl = el("button", "rr-bubble", ICON_CHAT);
    bubbleEl.setAttribute("aria-label", "Open chat");
    bubbleEl.addEventListener("click", openPanel);
    root.appendChild(bubbleEl);

    panelEl = el("div", "rr-panel");
    panelEl.setAttribute("role", "dialog");
    panelEl.setAttribute("aria-label", "Chat with Rejuvenate & Refine");

    /* header */
    var header = el("div", "rr-header");
    var hImg = el("img");
    hImg.src = "/images/DrRobledo.webp";
    hImg.alt = "";
    header.appendChild(hImg);
    header.appendChild(el("div", "rr-header-title", "Have a question?"));
    var collapse = el("button", "rr-header-btn", ICON_CHEVRON);
    collapse.setAttribute("aria-label", "Close chat");
    collapse.addEventListener("click", closePanel);
    header.appendChild(collapse);
    panelEl.appendChild(header);

    /* body */
    bodyEl = el("div", "rr-body");
    panelEl.appendChild(bodyEl);

    /* footer */
    var footerText =
      (state.config && state.config.brand && state.config.brand.footerText) ||
      "Rejuvenate & Refine";
    panelEl.appendChild(el("div", "rr-footer", escapeHtml(footerText)));

    root.appendChild(panelEl);

    if (state.configError) {
      renderConfigError();
    } else if (state.loading || !state.config) {
      bodyEl.appendChild(el("div", "rr-loading", "Loading…"));
    } else if (state.view === "leadForm") {
      renderLeadForm();
    } else {
      renderChatFromStack();
    }
  }

  function renderConfigError() {
    bodyEl.innerHTML = "";
    bodyEl.appendChild(
      el(
        "div",
        "rr-loading",
        "We could not load the chat right now. Please call us at " +
          '<a href="tel:+14693970434" style="color:#2563eb;">(469) 397-0434</a>.'
      )
    );
  }

  /* ------------------------------------------------------------ lead form */
  function renderLeadForm() {
    bodyEl.innerHTML = "";
    var lf = state.config.leadForm;

    var greet = el("div", "rr-lead-greet");
    var gImg = el("img");
    gImg.src = avatar();
    gImg.alt = "";
    greet.appendChild(gImg);
    greet.appendChild(el("p", null, escapeHtml(lf.greeting)));
    bodyEl.appendChild(greet);

    var form = el("form");
    form.setAttribute("novalidate", "");

    var nameField = el("div", "rr-field");
    nameField.appendChild(el("label", null, escapeHtml(lf.nameLabel)));
    var nameInput = el("input");
    nameInput.type = "text";
    nameInput.autocomplete = "name";
    nameInput.placeholder = "Jane Doe";
    nameField.appendChild(nameInput);
    form.appendChild(nameField);

    var phoneField = el("div", "rr-field");
    phoneField.appendChild(el("label", null, escapeHtml(lf.phoneLabel)));
    var phoneInput = el("input");
    phoneInput.type = "tel";
    phoneInput.autocomplete = "tel";
    phoneInput.placeholder = "(469) 555-0100";
    phoneField.appendChild(phoneInput);
    form.appendChild(phoneField);

    var interestField = el("div", "rr-field");
    interestField.appendChild(el("label", null, escapeHtml(lf.interestLabel)));
    var select = el("select");
    (lf.interests || []).forEach(function (opt) {
      var o = el("option", null, escapeHtml(opt));
      o.value = opt;
      select.appendChild(o);
    });
    interestField.appendChild(select);
    form.appendChild(interestField);

    form.appendChild(el("div", "rr-disclaimer", escapeHtml(lf.disclaimer)));

    var submit = el(
      "button",
      "rr-submit",
      escapeHtml(lf.submitLabel) +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>'
    );
    submit.type = "submit";
    form.appendChild(submit);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = nameInput.value.trim();
      var phone = phoneInput.value.trim();
      var ok = true;
      if (!name) {
        nameInput.classList.add("rr-invalid");
        ok = false;
      } else {
        nameInput.classList.remove("rr-invalid");
      }
      if (!phone) {
        phoneInput.classList.add("rr-invalid");
        ok = false;
      } else {
        phoneInput.classList.remove("rr-invalid");
      }
      if (!ok) return;

      state.lead = {
        name: name,
        phone: phone,
        interest: select.value,
        notes: [],
        tags: ["website-chat"],
      };
      submitLead({
        name: state.lead.name,
        phone: state.lead.phone,
        interest: state.lead.interest,
        tags: state.lead.tags.slice(),
      });

      state.view = "chat";
      state.nodeStack = ["main"];
      renderPanel();
    });

    bodyEl.appendChild(form);
  }

  /* ----------------------------------------------------------------- chat */
  function renderChatFromStack() {
    bodyEl.innerHTML = "";
    var id = state.nodeStack[state.nodeStack.length - 1] || "main";
    renderNodeFresh(id);
  }

  function currentNodeId() {
    return state.nodeStack[state.nodeStack.length - 1];
  }

  function goToNode(id) {
    if (!state.config.nodes[id]) return;
    state.nodeStack.push(id);
    renderNodeFresh(id);
  }

  function back() {
    if (state.nodeStack.length > 1) state.nodeStack.pop();
    renderNodeFresh(currentNodeId());
  }

  function clearControls() {
    var ctrls = bodyEl.querySelectorAll(".rr-controls,.rr-note");
    for (var i = 0; i < ctrls.length; i++) {
      ctrls[i].parentNode.removeChild(ctrls[i]);
    }
  }

  function scrollBottom() {
    bodyEl.scrollTop = bodyEl.scrollHeight;
  }

  function appendBot(innerHtml) {
    var msg = el("div", "rr-msg rr-msg-bot");
    var img = el("img");
    img.src = avatar();
    img.alt = "";
    msg.appendChild(img);
    msg.appendChild(el("div", "rr-bubble-bot", innerHtml));
    bodyEl.appendChild(msg);
    scrollBottom();
  }

  function appendUser(text) {
    var msg = el("div", "rr-msg rr-msg-user");
    msg.appendChild(el("div", "rr-bubble-user", escapeHtml(text)));
    bodyEl.appendChild(msg);
    scrollBottom();
  }

  function factsHtml(facts) {
    var rows = facts
      .map(function (f) {
        return (
          '<div class="rr-fact"><span>' +
          escapeHtml(f.label) +
          "</span><span>" +
          escapeHtml(f.value) +
          "</span></div>"
        );
      })
      .join("");
    return '<div class="rr-facts">' + rows + "</div>";
  }

  function appendContact() {
    var c = state.config.contact;
    var hours = (c.hours || [])
      .map(function (h) {
        return (
          '<div class="rr-hours"><span>' +
          escapeHtml(h.day) +
          "</span><span>" +
          escapeHtml(h.time) +
          "</span></div>"
        );
      })
      .join("");
    var html =
      "<dl>" +
      "<dt>Address</dt><dd>" +
      escapeHtml(c.address) +
      "</dd>" +
      "<dt>Phone</dt><dd><a href=" +
      JSON.stringify(c.phoneHref) +
      ">" +
      escapeHtml(c.phone) +
      "</a></dd>" +
      "<dt>Email</dt><dd><a href=" +
      JSON.stringify("mailto:" + c.email) +
      ">" +
      escapeHtml(c.email) +
      "</a></dd>" +
      "<dt>Hours</dt><dd>" +
      hours +
      "</dd>" +
      "</dl>";
    bodyEl.appendChild(el("div", "rr-contact", html));
    scrollBottom();
  }

  function appendControls(options) {
    var wrap = el("div", "rr-controls");
    options.forEach(function (opt) {
      var isBack = !!opt.back;
      var btn = el("button", "rr-opt" + (isBack ? " rr-opt-back" : ""), escapeHtml(opt.label));
      btn.addEventListener("click", function () {
        if (opt.href) {
          var href = interpolate(opt.href);
          window.open(href, "_blank", "noopener");
          return;
        }
        clearControls();
        appendUser(opt.label);
        if (opt.back) {
          back();
        } else if (opt.goto) {
          goToNode(opt.goto);
        }
      });
      wrap.appendChild(btn);
    });
    bodyEl.appendChild(wrap);
    scrollBottom();
  }

  function appendFaqControls(node) {
    var wrap = el("div", "rr-controls");
    (node.faqs || []).forEach(function (faq) {
      var btn = el("button", "rr-opt", escapeHtml(faq.q));
      btn.addEventListener("click", function () {
        clearControls();
        appendUser(faq.q);
        appendBot("<p>" + escapeHtml(faq.a) + "</p>");
        appendFaqControls(node);
      });
      wrap.appendChild(btn);
    });
    (node.options || []).forEach(function (opt) {
      var btn = el("button", "rr-opt rr-opt-back", escapeHtml(opt.label));
      btn.addEventListener("click", function () {
        clearControls();
        appendUser(opt.label);
        if (opt.back) back();
        else if (opt.goto) goToNode(opt.goto);
      });
      wrap.appendChild(btn);
    });
    bodyEl.appendChild(wrap);
    scrollBottom();
  }

  function appendNoteCapture(noteCapture) {
    var wrap = el("div", "rr-note");
    var ta = el("textarea");
    ta.placeholder = noteCapture.placeholder || "Type your message…";
    wrap.appendChild(ta);
    var send = el(
      "button",
      "rr-submit",
      "Send" +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>'
    );
    send.type = "button";
    send.addEventListener("click", function () {
      var note = ta.value.trim();
      if (!note) {
        ta.style.borderColor = "#dc2626";
        return;
      }
      var tag = noteCapture.tag || "website-chat";
      state.lead.notes.push(note);
      if (state.lead.tags.indexOf(tag) === -1) state.lead.tags.push(tag);

      submitLead({
        name: state.lead.name,
        phone: state.lead.phone,
        interest: state.lead.interest,
        note: note,
        tags: state.lead.tags.slice(),
      });

      clearControls();
      appendUser(note);
      goToNode("note-sent");
    });
    wrap.appendChild(send);
    bodyEl.appendChild(wrap);
    scrollBottom();
  }

  function renderNodeFresh(id) {
    var node = state.config.nodes[id];
    if (!node) return;

    var html = "";
    if (node.title) {
      html += '<p class="rr-svc-title">' + escapeHtml(node.title) + "</p>";
      if (node.subtitle) {
        html += '<p class="rr-svc-sub">' + escapeHtml(node.subtitle) + "</p>";
      }
    }
    if (node.message) {
      html += "<p>" + escapeHtml(interpolate(node.message)) + "</p>";
    }
    if (node.facts && node.facts.length) {
      html += factsHtml(node.facts);
    }
    if (html) appendBot(html);

    if (node.showContact) appendContact();

    if (node.faqs && node.faqs.length) {
      appendFaqControls(node);
      return;
    }
    if (node.noteCapture) {
      appendNoteCapture(node.noteCapture);
      return;
    }
    if (node.options && node.options.length) {
      appendControls(node.options);
    }
  }

  /* ----------------------------------------------------------------- init */
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", build);
  } else {
    build();
  }
})();
