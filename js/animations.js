/* =========================================================
   AMARR SALON — animations.js
   Signature motion layer: custom gold cursor, magnetic
   buttons, curtain-wipe text & image reveals, parallax,
   and count-up stats. Vanilla JS, respects reduced motion.
   ========================================================= */
(function () {
  "use strict";

  var REDUCE = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FINE_POINTER = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  document.addEventListener("DOMContentLoaded", function () {
    if (!REDUCE && FINE_POINTER) initCursor();
    initMagneticButtons();
    initSplitText();
    initCurtainReveal();
    if (!REDUCE) initParallax();
    initCounters();
    initHeroParticles();
    if (!REDUCE && FINE_POINTER) initTilt3D();
    initFlipCardTouchSupport();
    initHeroOrnament();
  });

  /* ---------- Custom cursor ---------- */
  function initCursor() {
    var dot = document.createElement("div");
    dot.className = "cursor-dot";
    var ring = document.createElement("div");
    ring.className = "cursor-ring";
    document.body.appendChild(dot);
    document.body.appendChild(ring);
    document.documentElement.classList.add("has-custom-cursor");

    var mouseX = window.innerWidth / 2, mouseY = window.innerHeight / 2;
    var ringX = mouseX, ringY = mouseY;

    window.addEventListener("mousemove", function (e) {
      mouseX = e.clientX;
      mouseY = e.clientY;
      dot.style.transform = "translate(" + mouseX + "px," + mouseY + "px) translate(-50%,-50%)";
    });

    (function loop() {
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;
      ring.style.transform = "translate(" + ringX + "px," + ringY + "px) translate(-50%,-50%)";
      requestAnimationFrame(loop);
    })();

    var hoverables = "a, button, .service-card, .g-item, .ig-item, .testi-card, input, textarea, select, .date-card, .slot-btn, .service-pill";
    document.addEventListener("mouseover", function (e) {
      if (e.target.closest && e.target.closest(hoverables)) ring.classList.add("cursor-hover");
    });
    document.addEventListener("mouseout", function (e) {
      if (e.target.closest && e.target.closest(hoverables)) ring.classList.remove("cursor-hover");
    });
    document.addEventListener("mousedown", function () { ring.classList.add("cursor-drag"); });
    document.addEventListener("mouseup", function () { ring.classList.remove("cursor-drag"); });
  }

  /* ---------- Magnetic buttons ---------- */
  function initMagneticButtons() {
    if (!FINE_POINTER || REDUCE) return;
    document.querySelectorAll(".btn").forEach(function (btn) {
      var strength = 0.35;
      btn.addEventListener("mousemove", function (e) {
        var r = btn.getBoundingClientRect();
        var relX = e.clientX - (r.left + r.width / 2);
        var relY = e.clientY - (r.top + r.height / 2);
        btn.style.transform = "translate(" + relX * strength + "px," + relY * strength + "px)";
      });
      btn.addEventListener("mouseleave", function () {
        btn.style.transform = "translate(0,0)";
      });
    });
  }

  /* ---------- Split text reveal (DOM-safe: preserves <br>, <em>, etc.) ---------- */
  var splitCounter;

  function initSplitText() {
    var targets = document.querySelectorAll(".hero h1, .page-banner h1, .section-head h2, .about-copy h2, .cta-band h2");
    if (!targets.length) return;

    targets.forEach(function (el) {
      if (el.dataset.split === "done") return;
      splitCounter = 0;
      var nodes = Array.prototype.slice.call(el.childNodes);
      el.innerHTML = "";
      nodes.forEach(function (node) { el.appendChild(processSplitNode(node)); });
      el.dataset.split = "done";
    });

    if (!("IntersectionObserver" in window)) {
      targets.forEach(function (el) { el.classList.add("split-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("split-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });
    targets.forEach(function (el) { io.observe(el); });
  }

  function processSplitNode(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      var frag = document.createDocumentFragment();
      var parts = node.textContent.split(/(\s+)/);
      parts.forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(part));
          return;
        }
        var line = document.createElement("span");
        line.className = "split-line";
        var word = document.createElement("span");
        word.className = "split-word";
        word.style.setProperty("--wi", splitCounter++);
        word.textContent = part;
        line.appendChild(word);
        frag.appendChild(line);
      });
      return frag;
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      if (node.tagName === "BR") return node.cloneNode(true);
      var clone = node.cloneNode(false);
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        clone.appendChild(processSplitNode(child));
      });
      return clone;
    }
    return node.cloneNode(true);
  }

  /* ---------- Curtain-wipe image reveal ---------- */
  function initCurtainReveal() {
    var targets = document.querySelectorAll(".about-frame .frame-img, .g-item, .ig-item");
    if (!targets.length) return;
    targets.forEach(function (el) { el.classList.add("curtain"); });

    if (!("IntersectionObserver" in window)) {
      targets.forEach(function (el) { el.classList.add("curtain-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          setTimeout(function () { entry.target.classList.add("curtain-in"); }, 80);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Parallax on hero / banner imagery ---------- */
  function initParallax() {
    var media = document.querySelectorAll(".hero-media img, .page-banner .hero-media img");
    if (!media.length) return;
    media.forEach(function (img) { img.classList.add("parallax-img"); });

    var ticking = false;
    function update() {
      var sy = window.scrollY;
      media.forEach(function (img) {
        var rect = img.closest("section").getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) {
          var offset = sy * 0.18;
          img.style.transform = "translateY(" + offset + "px) scale(1.08)";
        }
      });
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) {
        requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });
    update();
  }

  /* ---------- Count-up stats ---------- */
  function initCounters() {
    var els = document.querySelectorAll(".about-frame .badge strong");
    if (!els.length) return;
    els.forEach(function (el) {
      var text = el.textContent.trim();
      var match = text.match(/(\d+)(.*)/);
      if (!match) return;
      var target = parseInt(match[1], 10);
      var suffix = match[2] || "";
      el.dataset.target = target;
      el.dataset.suffix = suffix;
      el.textContent = "0" + suffix;
    });

    if (!("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.textContent = el.dataset.target + el.dataset.suffix; });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });
    els.forEach(function (el) { io.observe(el); });
  }

  function animateCount(el) {
    var target = parseInt(el.dataset.target, 10);
    var suffix = el.dataset.suffix;
    var duration = REDUCE ? 0 : 1200;
    var start = null;

    if (duration === 0) {
      el.textContent = target + suffix;
      return;
    }
    function step(ts) {
      if (!start) start = ts;
      var progress = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(eased * target) + suffix;
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- Ambient hero particles ---------- */
  function initHeroParticles() {
    if (REDUCE) return;
    var heroes = document.querySelectorAll(".hero");
    heroes.forEach(function (hero) {
      var wrap = document.createElement("div");
      wrap.className = "hero-particles";
      var count = 18;
      for (var i = 0; i < count; i++) {
        var span = document.createElement("span");
        var left = Math.random() * 100;
        var delay = Math.random() * 10;
        var dur = 8 + Math.random() * 10;
        var drift = (Math.random() * 60 - 30) + "px";
        span.style.left = left + "%";
        span.style.animationDelay = delay + "s";
        span.style.animationDuration = dur + "s";
        span.style.setProperty("--drift", drift);
        wrap.appendChild(span);
      }
      hero.insertBefore(wrap, hero.firstChild.nextSibling);
    });
  }

  /* ---------- 3D tilt-on-hover (gallery tiles + testimonial cards) ---------- */
  function initTilt3D() {
    var targets = document.querySelectorAll(".g-item, .ig-item, .testi-card");
    targets.forEach(function (el) {
      el.classList.add("tilt-target");
      var maxTilt = el.classList.contains("testi-card") ? 8 : 12;

      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;   // 0..1
        var py = (e.clientY - r.top) / r.height;   // 0..1
        var rotY = (px - 0.5) * (maxTilt * 2);
        var rotX = (0.5 - py) * (maxTilt * 2);
        el.style.transform =
          "perspective(1000px) rotateX(" + rotX.toFixed(2) + "deg) rotateY(" + rotY.toFixed(2) + "deg) translateZ(8px)";
      });
      el.addEventListener("mouseleave", function () {
        el.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0)";
      });
    });
  }

  /* ---------- Touch support for flip cards (no hover on touch devices) ---------- */
  function initFlipCardTouchSupport() {
    if (FINE_POINTER) return;
    document.querySelectorAll(".service-card").forEach(function (card) {
      card.addEventListener("click", function (e) {
        var isBackLink = e.target.closest(".card-back a");
        if (isBackLink) return; // let the Book This link work normally once flipped
        e.preventDefault();
        var wasFlipped = card.classList.contains("is-flipped");
        document.querySelectorAll(".service-card.is-flipped").forEach(function (c) {
          if (c !== card) c.classList.remove("is-flipped");
        });
        card.classList.toggle("is-flipped", !wasFlipped);
      });
    });
  }

  /* ---------- Hero 3D ornament (Three.js — rotating gold gem) ---------- */
  function initHeroOrnament() {
    var mount = document.querySelector("#hero-ornament");
    if (!mount || typeof THREE === "undefined") return;

    var width = mount.clientWidth || 320;
    var height = mount.clientHeight || 320;

    var renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    mount.appendChild(renderer.domElement);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 6.2);

    var gold = 0xD4AF37;
    var goldBright = 0xecd27f;

    var group = new THREE.Group();
    scene.add(group);

    // Core faceted gem (icosahedron) — wireframe over a translucent solid
    var geo = new THREE.IcosahedronGeometry(1.7, 0);
    var solidMat = new THREE.MeshBasicMaterial({ color: gold, transparent: true, opacity: 0.06 });
    var solid = new THREE.Mesh(geo, solidMat);
    group.add(solid);

    var wireGeo = new THREE.EdgesGeometry(geo);
    var wireMat = new THREE.LineBasicMaterial({ color: goldBright, transparent: true, opacity: 0.85 });
    var wireframe = new THREE.LineSegments(wireGeo, wireMat);
    group.add(wireframe);

    // Outer orbit ring
    var ringGeo = new THREE.TorusGeometry(2.5, 0.012, 8, 96);
    var ringMat = new THREE.MeshBasicMaterial({ color: gold, transparent: true, opacity: 0.5 });
    var ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2.4;
    scene.add(ring);

    var ring2 = ring.clone();
    ring2.rotation.x = Math.PI / 1.6;
    ring2.rotation.y = Math.PI / 5;
    scene.add(ring2);

    // Small orbiting points of light
    var pointsGeo = new THREE.BufferGeometry();
    var pointCount = 60;
    var positions = new Float32Array(pointCount * 3);
    for (var i = 0; i < pointCount; i++) {
      var radius = 2.9 + Math.random() * 0.6;
      var theta = Math.random() * Math.PI * 2;
      var phi = Math.acos((Math.random() * 2) - 1);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);
    }
    pointsGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    var pointsMat = new THREE.PointsMaterial({ color: goldBright, size: 0.028, transparent: true, opacity: 0.7 });
    var pointField = new THREE.Points(pointsGeo, pointsMat);
    scene.add(pointField);

    var mouseX = 0, mouseY = 0;
    if (FINE_POINTER) {
      window.addEventListener("mousemove", function (e) {
        mouseX = (e.clientX / window.innerWidth) - 0.5;
        mouseY = (e.clientY / window.innerHeight) - 0.5;
      });
    }

    var clock = new THREE.Clock();
    var rafId;
    function animate() {
      rafId = requestAnimationFrame(animate);
      var t = clock.getElapsedTime();
      group.rotation.y = t * 0.25 + mouseX * 0.6;
      group.rotation.x = Math.sin(t * 0.3) * 0.15 + mouseY * 0.4;
      ring.rotation.z = t * 0.15;
      ring2.rotation.z = -t * 0.12;
      pointField.rotation.y = -t * 0.06;
      renderer.render(scene, camera);
    }
    animate();

    window.addEventListener("resize", function () {
      var w = mount.clientWidth || width;
      var h = mount.clientHeight || height;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) cancelAnimationFrame(rafId);
      else animate();
    });
  }
})();
