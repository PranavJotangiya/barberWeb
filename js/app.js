/* =========================================================
   AMARR SALON — app.js
   Shared behaviour: navigation, scroll reveal, progress bar,
   back-to-top, active link highlighting, inquiry form.
   Vanilla JS only — no dependencies.
   ========================================================= */
(function () {
  "use strict";

  /* ---------- Business config (edit these with real details) ---------- */
  window.AMARR = {
    phone: "+919876543210",
    phoneDisplay: "+91 98765 43210",
    whatsappMessage: "Hi Amarr Salon, I'd like to book an appointment.",
    instagram: "https://instagram.com/amarrsalon",
    email: "hello@amarrsalon.com",
    address: "Amarr Salon 1, Sadguru Saran, MG Road, Near Malbar Hills, Nikol, Ahmedabad, Gujarat 380049"
  };

  document.addEventListener("DOMContentLoaded", function () {
    initNav();
    initScrollProgress();
    initReveal();
    initToTop();
    initActiveLink();
    initInquiryForm();
    initYear();
    wireWhatsAppLinks();
  });

  /* ---------- Navigation ---------- */
  function initNav() {
    var nav = document.querySelector(".site-nav");
    var toggle = document.querySelector(".nav-toggle");
    var links = document.querySelector(".nav-links");
    if (!nav) return;

    var onScroll = function () {
      if (window.scrollY > 40) nav.classList.add("scrolled");
      else nav.classList.remove("scrolled");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    if (toggle && links) {
      toggle.addEventListener("click", function () {
        var isOpen = links.classList.toggle("open");
        toggle.classList.toggle("open", isOpen);
        toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
        document.body.style.overflow = isOpen ? "hidden" : "";
      });
      links.querySelectorAll("a").forEach(function (a) {
        a.addEventListener("click", function () {
          links.classList.remove("open");
          toggle.classList.remove("open");
          document.body.style.overflow = "";
        });
      });
    }
  }

  /* ---------- Scroll progress (gold thread at top of viewport) ---------- */
  function initScrollProgress() {
    var bar = document.querySelector(".scroll-progress");
    if (!bar) return;
    var update = function () {
      var h = document.documentElement;
      var scrollTop = h.scrollTop || document.body.scrollTop;
      var height = h.scrollHeight - h.clientHeight;
      var pct = height > 0 ? (scrollTop / height) * 100 : 0;
      bar.style.width = pct + "%";
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
  }

  /* ---------- Scroll reveal via IntersectionObserver ---------- */
  function initReveal() {
    var targets = document.querySelectorAll(
      ".reveal, .reveal-scale, .reveal-left, .reveal-right, .thread-divider, .eyebrow"
    );
    if (!("IntersectionObserver" in window)) {
      targets.forEach(function (t) { t.classList.add("is-visible"); });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -60px 0px" }
    );
    targets.forEach(function (t) { io.observe(t); });

    // Stagger children that opt in via [data-stagger]
    document.querySelectorAll("[data-stagger]").forEach(function (group) {
      Array.prototype.forEach.call(group.children, function (child, i) {
        child.style.setProperty("--i", i);
      });
    });
  }

  /* ---------- Back to top ---------- */
  function initToTop() {
    var btn = document.querySelector(".to-top");
    if (!btn) return;
    window.addEventListener(
      "scroll",
      function () {
        if (window.scrollY > 600) btn.classList.add("show");
        else btn.classList.remove("show");
      },
      { passive: true }
    );
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------- Active nav link based on current page ---------- */
  function initActiveLink() {
    var path = window.location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll(".nav-links a[href]").forEach(function (a) {
      var href = a.getAttribute("href");
      if (href === path || (path === "" && href === "index.html")) {
        a.classList.add("active");
      }
    });
  }

  /* ---------- Footer year ---------- */
  function initYear() {
    var el = document.querySelector("#year");
    if (el) el.textContent = new Date().getFullYear();
  }

  /* ---------- WhatsApp / Call links auto-fill from config ---------- */
  function wireWhatsAppLinks() {
    var cfg = window.AMARR;
    document.querySelectorAll("[data-whatsapp]").forEach(function (a) {
      var msg = encodeURIComponent(cfg.whatsappMessage);
      a.href = "https://wa.me/" + cfg.phone.replace("+", "") + "?text=" + msg;
      a.target = "_blank";
      a.rel = "noopener";
    });
    document.querySelectorAll("[data-call]").forEach(function (a) {
      a.href = "tel:" + cfg.phone;
    });
    document.querySelectorAll("[data-instagram]").forEach(function (a) {
      a.href = cfg.instagram;
      a.target = "_blank";
      a.rel = "noopener";
    });
    document.querySelectorAll("[data-email]").forEach(function (a) {
      a.href = "mailto:" + cfg.email;
    });
  }

  /* ---------- Inquiry form (contact.html) — sends via WhatsApp, no backend ---------- */
  function initInquiryForm() {
    var form = document.querySelector("#inquiry-form");
    if (!form) return;

    // Floating label support for non-empty selects
    form.querySelectorAll(".field select").forEach(function (sel) {
      var field = sel.closest(".field");
      var sync = function () {
        field.classList.toggle("filled", sel.value !== "");
      };
      sel.addEventListener("change", sync);
      sync();
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = new FormData(form);
      var name = (data.get("name") || "").toString().trim();
      var phone = (data.get("phone") || "").toString().trim();
      var service = (data.get("service") || "").toString().trim();
      var message = (data.get("message") || "").toString().trim();

      if (!name || !phone) {
        showFormNote(form, "Please share your name and phone number so we can reach you.");
        return;
      }

      var lines = [
        "Hi Amarr Salon, I'd like to enquire about an appointment.",
        "Name: " + name,
        "Phone: " + phone
      ];
      if (service) lines.push("Service: " + service);
      if (message) lines.push("Message: " + message);

      var cfg = window.AMARR;
      var url = "https://wa.me/" + cfg.phone.replace("+", "") + "?text=" + encodeURIComponent(lines.join("\n"));
      window.open(url, "_blank", "noopener");
      showFormNote(form, "Opening WhatsApp with your details filled in — just hit send.");
      form.reset();
    });
  }

  function showFormNote(form, text) {
    var note = form.querySelector(".form-note");
    if (!note) return;
    note.textContent = text;
    note.style.color = "var(--gold-bright)";
  }
})();
