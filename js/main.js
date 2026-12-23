/* Ubuntu Purchasing Center — main script (vanilla JS, no dependencies) */
(function () {
  "use strict";
  var cfg = window.UPC_CONFIG || {};
  var doc = document;
  doc.documentElement.classList.add("js");

  function waLink(message) {
    return "https://wa.me/" + (cfg.whatsappNumber || "263772362318") + "?text=" + encodeURIComponent(message || cfg.whatsappGreeting || "");
  }

  /* ---------- WhatsApp links (floating button + inline) ---------- */
  doc.querySelectorAll("[data-wa]").forEach(function (el) {
    el.setAttribute("href", waLink(cfg.whatsappGreeting));
    el.setAttribute("target", "_blank");
    el.setAttribute("rel", "noopener");
  });

  /* ---------- Footer year ---------- */
  doc.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Sticky header state ---------- */
  var header = doc.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 24); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Mobile navigation ---------- */
  var toggle = doc.querySelector(".nav-toggle");
  var drawer = doc.getElementById("mobile-nav");
  if (toggle && drawer) {
    var closeBtn = drawer.querySelector(".nav-close");
    var backdrop = drawer.querySelector(".mobile-nav__backdrop");
    var openNav = function () {
      drawer.classList.add("is-open");
      drawer.setAttribute("aria-hidden", "false");
      toggle.setAttribute("aria-expanded", "true");
      doc.body.classList.add("nav-open");
      setTimeout(function () { closeBtn && closeBtn.focus(); }, 50);
    };
    var closeNav = function () {
      drawer.classList.remove("is-open");
      drawer.setAttribute("aria-hidden", "true");
      toggle.setAttribute("aria-expanded", "false");
      doc.body.classList.remove("nav-open");
      toggle.focus();
    };
    toggle.addEventListener("click", openNav);
    closeBtn && closeBtn.addEventListener("click", closeNav);
    backdrop && backdrop.addEventListener("click", closeNav);
    doc.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) closeNav();
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth >= 1024 && drawer.classList.contains("is-open")) closeNav();
    });
  }

  /* ---------- Scroll reveal ---------- */
  var reveals = doc.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); io.unobserve(entry.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- Services sub-navigation active state ---------- */
  var subLinks = doc.querySelectorAll(".subnav a[href^='#']");
  if (subLinks.length && "IntersectionObserver" in window) {
    var map = {};
    subLinks.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          subLinks.forEach(function (a) { a.classList.remove("is-active"); });
          var link = map[entry.target.id];
          if (link) link.classList.add("is-active");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(map).forEach(function (id) { var s = doc.getElementById(id); if (s) so.observe(s); });
  }

  /* ---------- Contact enquiry form ---------- */
  var form = doc.getElementById("enquiry-form");
  if (form) {
    var status = doc.getElementById("form-status");
    var typeSelect = form.querySelector("#enquiry-type");

    // Pre-select enquiry type from ?enquiry= parameter (used by CTAs on other pages)
    var presets = {
      partnership: "Manufacturer / Producer Partnership",
      sourcing: "Product Sourcing",
      purchasing: "Purchasing Enquiry",
      distribution: "Distribution Partnership",
      export: "Export Enquiry",
      general: "General Enquiry"
    };
    try {
      var q = new URLSearchParams(window.location.search).get("enquiry");
      if (q && presets[q] && typeSelect) typeSelect.value = presets[q];
    } catch (e) { /* older browsers: ignore */ }

    var rules = {
      name: function (v) { return v.trim().length >= 2 ? "" : "Please enter your full name."; },
      email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Please enter a valid email address."; },
      phone: function (v) {
        if (!v.trim()) return "";
        return /^\+?[0-9\s()-]{7,20}$/.test(v.trim()) ? "" : "Please enter a valid phone number, e.g. +263 77 123 4567.";
      },
      type: function (v) { return v ? "" : "Please select the type of enquiry."; },
      message: function (v) { return v.trim().length >= 10 ? "" : "Please tell us a little more (at least 10 characters)."; }
    };

    var validateField = function (input) {
      var rule = rules[input.name];
      if (!rule) return true;
      var msg = rule(input.value);
      var field = input.closest(".field");
      var err = field && field.querySelector(".field__error");
      if (field) field.classList.toggle("has-error", !!msg);
      if (err) err.textContent = msg;
      input.setAttribute("aria-invalid", msg ? "true" : "false");
      return !msg;
    };

    form.querySelectorAll("input, select, textarea").forEach(function (input) {
      input.addEventListener("blur", function () { if (input.value) validateField(input); });
      input.addEventListener("input", function () {
        if (input.closest(".field").classList.contains("has-error")) validateField(input);
      });
    });

    var showStatus = function (type, html) {
      status.className = "form-status form-status--" + type + " is-visible full";
      status.innerHTML = html;
    };

    var collect = function () {
      var d = {};
      ["name", "company", "email", "phone", "type", "message"].forEach(function (k) {
        var el = form.elements[k];
        d[k] = el ? el.value.trim() : "";
      });
      return d;
    };

    var buildMessage = function (d) {
      return [
        "NEW ENQUIRY — " + (cfg.businessName || "Ubuntu Purchasing Center") + " website",
        "",
        "Enquiry type: " + d.type,
        "Full name: " + d.name,
        "Company / Organisation: " + (d.company || "Not provided"),
        "Email: " + d.email,
        "Phone: " + (d.phone || "Not provided"),
        "",
        "Message:",
        d.message
      ].join("\n");
    };

    var validateAll = function () {
      var ok = true, first = null;
      form.querySelectorAll("input, select, textarea").forEach(function (input) {
        if (!validateField(input)) { ok = false; if (!first) first = input; }
      });
      if (!ok) {
        showStatus("err", "Please correct the highlighted fields before sending your enquiry.");
        first && first.focus();
      }
      return ok;
    };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validateAll()) return;
      var d = collect();
      var win = window.open(waLink(buildMessage(d)), "_blank", "noopener");
      if (!win) window.location.href = waLink(buildMessage(d));
      showStatus("ok", "<strong>Your enquiry is ready in WhatsApp.</strong> WhatsApp has opened with your details pre-filled — please press <em>Send</em> in WhatsApp to deliver it to our team. Prefer email? Use the <em>Send by Email</em> button instead.");
    });

    var emailBtn = doc.getElementById("send-email");
    if (emailBtn) {
      emailBtn.addEventListener("click", function () {
        if (!validateAll()) return;
        var d = collect();
        var subject = "Website enquiry: " + d.type + " — " + d.name;
        window.location.href = "mailto:" + (cfg.email || "skhakuts@gmail.com") +
          "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(buildMessage(d));
        showStatus("ok", "<strong>Your email is ready.</strong> Your email application should now open with the enquiry pre-filled — please press <em>Send</em> to deliver it. If nothing opened, email us directly at <a href=\"mailto:" + cfg.email + "\">" + cfg.email + "</a>.");
      });
    }
  }

  /* ---------- Basic source-viewing deterrents ----------
     NOTE: These only discourage casual copying. They cannot truly prevent
     access to frontend code. Never place secrets in frontend files. */
  var isEditable = function (el) {
    return el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  };
  doc.addEventListener("contextmenu", function (e) {
    if (!isEditable(e.target)) e.preventDefault();
  });
  doc.addEventListener("keydown", function (e) {
    // e.code is layout-independent (macOS Option key alters e.key)
    var k = e.code && e.code.indexOf("Key") === 0 ? e.code.slice(3).toLowerCase() : (e.key || "").toLowerCase();
    var mod = e.ctrlKey || e.metaKey;
    if (
      e.key === "F12" ||
      (mod && !e.shiftKey && !e.altKey && k === "u") ||               // view source
      (mod && e.shiftKey && (k === "i" || k === "j" || k === "c")) ||  // devtools (Win/Linux)
      (e.metaKey && e.altKey && (k === "i" || k === "j" || k === "c" || k === "u")) // devtools (macOS)
    ) {
      e.preventDefault();
    }
  });
  doc.addEventListener("dragstart", function (e) {
    if (e.target && e.target.tagName === "IMG") e.preventDefault();
  });
})();
