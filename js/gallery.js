/* =========================================================
   AMARR SALON — gallery.js
   Builds the client transformation masonry and the marketing
   Instagram-style grid directly from the images/ folders,
   with lazy loading and a shared lightbox.
   ========================================================= */
(function () {
  "use strict";

  /* Real files copied from images/client/ and images/marketing/ */
  var CLIENT_IMAGES = [
    "468334449_17962318994827156_5308327997177696110_n.jpg",
    "468401155_17962319435827156_3800926527431340647_n.jpg",
    "468402761_17962319036827156_6368158664889268429_n.jpg",
    "468432834_17962319072827156_2820922931195803570_n.jpg",
    "468521770_17962328102827156_1671077740146576892_n.jpg",
    "468544952_17962319390827156_7175106305772821934_n.jpg",
    "468549852_17962330667827156_6687534385401220839_n.jpg",
    "468567697_17962327847827156_3575360628636718818_n.jpg",
    "468571666_17962327883827156_591595255711768790_n.jpg",
    "468577536_17962327946827156_8633981865362382493_n.jpg",
    "475988988_17970401939827156_5238563444367927844_n.jpg",
    "480208902_594833713379527_948641514010735332_n.jpg",
    "480255762_593073373555561_8694628969437441768_n.jpg",
    "480298530_594833376712894_2960265638093704657_n.jpg"
  ];

  var MARKETING_IMAGES = [
    "636845718_878460598350169_3301376704196023053_n.jpg",
    "645779148_886758430853719_7257386502704809805_n.jpg",
    "645804358_887730287423200_8906630436297878321_n.jpg",
    "657323801_905348618994700_603847566359556266_n.jpg",
    "658218216_907437678785794_3060644305256539491_n.jpg",
    "701700171_18023756771827156_2110368366872762889_n.jpg",
    "701960205_18023756798827156_8578304173265952430_n.jpg",
    "702064739_18023756789827156_3783024326350461331_n.jpg",
    "702375650_18023756762827156_2107482092737236600_n.jpg",
    "marketing.jpg"
  ];

  var lightboxState = { list: [], index: 0 };

  document.addEventListener("DOMContentLoaded", function () {
    buildMasonry();
    buildIgGrid();
    buildLightbox();
    observeLazyItems();
  });

  function eyeSvg() {
    return '<svg viewBox="0 0 24 24"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>';
  }
  function igSvg() {
    return '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="1"/></svg>';
  }

  /* ---------- Client masonry ---------- */
  function buildMasonry() {
    var wrap = document.querySelector("#client-masonry");
    if (!wrap) return;
    var frag = document.createDocumentFragment();

    CLIENT_IMAGES.forEach(function (file, i) {
      var item = document.createElement("figure");
      item.className = "g-item reveal-scale";
      item.setAttribute("data-index", i);

      var img = document.createElement("img");
      img.setAttribute("data-src", "images/client/" + file);
      img.alt = "Amarr Salon client transformation, look " + (i + 1);
      img.loading = "lazy";
      img.width = 600;
      img.height = 750;

      var overlay = document.createElement("div");
      overlay.className = "g-overlay";
      overlay.innerHTML =
        '<span class="g-label">Transformation ' + (i + 1) + "</span>" +
        '<span class="g-view">' + eyeSvg() + "</span>";

      item.appendChild(img);
      item.appendChild(overlay);
      item.addEventListener("click", function () {
        openLightbox(CLIENT_IMAGES.map(function (f) { return "images/client/" + f; }), i);
      });
      frag.appendChild(item);
    });

    wrap.appendChild(frag);
  }

  /* ---------- Marketing Instagram-style grid ---------- */
  function buildIgGrid() {
    var wrap = document.querySelector("#marketing-grid");
    if (!wrap) return;
    var frag = document.createDocumentFragment();

    MARKETING_IMAGES.forEach(function (file, i) {
      var item = document.createElement("figure");
      item.className = "ig-item reveal-scale";

      var img = document.createElement("img");
      img.setAttribute("data-src", "images/marketing/" + file);
      img.alt = "Amarr Salon marketing feature " + (i + 1);
      img.loading = "lazy";
      img.width = 500;
      img.height = 500;

      var overlay = document.createElement("div");
      overlay.className = "ig-overlay";
      overlay.innerHTML = igSvg();

      item.appendChild(img);
      item.appendChild(overlay);
      item.addEventListener("click", function () {
        openLightbox(MARKETING_IMAGES.map(function (f) { return "images/marketing/" + f; }), i);
      });
      frag.appendChild(item);
    });

    wrap.appendChild(frag);
  }

  /* ---------- Lazy load with IntersectionObserver ---------- */
  function observeLazyItems() {
    var imgs = document.querySelectorAll("img[data-src]");
    if (!("IntersectionObserver" in window)) {
      imgs.forEach(loadImg);
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            loadImg(entry.target);
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "200px 0px" }
    );
    imgs.forEach(function (img) { io.observe(img); });

    // Reveal + lazy-load parent tiles as they enter view
    var tiles = document.querySelectorAll(".g-item, .ig-item");
    var io2 = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io2.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    tiles.forEach(function (t) { io2.observe(t); });
  }

  function loadImg(img) {
    var src = img.getAttribute("data-src");
    if (!src) return;
    img.src = src;
    img.addEventListener("load", function () {
      img.setAttribute("data-loaded", "true");
    });
  }

  /* ---------- Lightbox ---------- */
  function buildLightbox() {
    if (document.querySelector(".lightbox")) return;
    var lb = document.createElement("div");
    lb.className = "lightbox";
    lb.innerHTML =
      '<button class="lightbox-close" aria-label="Close">' +
        '<svg viewBox="0 0 24 24"><line x1="4" y1="4" x2="20" y2="20"/><line x1="20" y1="4" x2="4" y2="20"/></svg>' +
      "</button>" +
      '<button class="lightbox-prev" aria-label="Previous image">' +
        '<svg viewBox="0 0 24 24"><polyline points="15 6 9 12 15 18"/></svg>' +
      "</button>" +
      '<img alt="" />' +
      '<button class="lightbox-next" aria-label="Next image">' +
        '<svg viewBox="0 0 24 24"><polyline points="9 6 15 12 9 18"/></svg>' +
      "</button>" +
      '<div class="lightbox-counter"></div>';
    document.body.appendChild(lb);

    lb.querySelector(".lightbox-close").addEventListener("click", closeLightbox);
    lb.addEventListener("click", function (e) {
      if (e.target === lb) closeLightbox();
    });
    lb.querySelector(".lightbox-prev").addEventListener("click", function () { stepLightbox(-1); });
    lb.querySelector(".lightbox-next").addEventListener("click", function () { stepLightbox(1); });

    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
    });
  }

  function openLightbox(list, index) {
    lightboxState.list = list;
    lightboxState.index = index;
    renderLightbox();
    var lb = document.querySelector(".lightbox");
    lb.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function renderLightbox() {
    var lb = document.querySelector(".lightbox");
    var img = lb.querySelector("img");
    var counter = lb.querySelector(".lightbox-counter");
    img.src = lightboxState.list[lightboxState.index];
    counter.textContent = (lightboxState.index + 1) + " / " + lightboxState.list.length;
  }

  function stepLightbox(dir) {
    var len = lightboxState.list.length;
    lightboxState.index = (lightboxState.index + dir + len) % len;
    renderLightbox();
  }

  function closeLightbox() {
    var lb = document.querySelector(".lightbox");
    lb.classList.remove("open");
    document.body.style.overflow = "";
  }
})();
