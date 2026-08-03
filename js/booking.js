/* =========================================================
   AMARR SALON — booking.js
   Client-side appointment booking flow.

   IMPORTANT (please read):
   This is a static site with no server or database, so slot
   availability is tracked in the visitor's own browser via
   localStorage. That means it correctly prevents the SAME
   visitor from double-booking a slot, and gives them a live
   "My Bookings" list they can cancel from — but it does NOT
   sync across different visitors' devices in real time.
   The booking is only truly confirmed once it reaches you via
   the WhatsApp message generated at the final step. For real
   cross-device slot locking, this would need a small backend
   (e.g. Firebase, or a booking API) — happy to wire that up
   if you want it later.
   ========================================================= */
(function () {
  "use strict";

  var STORAGE_KEY = "amarrBookings";
  var OPEN_HOUR = 10;   // 10:00
  var CLOSE_HOUR = 20;  // 20:00 (last slot leaves room to finish by close)
  var SLOT_MINUTES = 45;
  var DAYS_AHEAD = 21;
  var CLOSED_WEEKDAY = 1; // 0=Sun ... 1=Mon closed, matches contact page hours

  var SERVICES = [
    "Hair Cut", "Hair Styling", "Hair Spa", "Hair Colour", "Beard Styling",
    "Facial", "Keratin", "Smoothening", "Bridal Makeup", "Hair Treatment"
  ];

  var state = {
    service: null,
    date: null,   // "YYYY-MM-DD"
    time: null,   // "HH:MM"
    step: 1
  };

  document.addEventListener("DOMContentLoaded", function () {
    if (!document.querySelector("#booking-app")) return;
    renderServices();
    renderDates();
    renderMyBookings();
    wireStepNav();
    wireForm();
    goToStep(1);
  });

  /* ---------- Storage helpers ---------- */
  function getBookings() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (e) {
      return [];
    }
  }
  function saveBookings(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }
  function isSlotTaken(date, time) {
    return getBookings().some(function (b) { return b.date === date && b.time === time; });
  }

  /* ---------- Date helpers ---------- */
  function toISODate(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function formatSlotTime(hour, minute) {
    var h = hour % 24;
    var ampm = h >= 12 ? "PM" : "AM";
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ":" + String(minute).padStart(2, "0") + " " + ampm;
  }

  /* ---------- Step 1: Service ---------- */
  function renderServices() {
    var wrap = document.querySelector("#service-list");
    if (!wrap) return;
    SERVICES.forEach(function (s) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "service-pill";
      btn.textContent = s;
      btn.addEventListener("click", function () {
        state.service = s;
        wrap.querySelectorAll(".service-pill").forEach(function (b) { b.classList.remove("selected"); });
        btn.classList.add("selected");
        updateSummary();
        goToStep(2);
      });
      wrap.appendChild(btn);
    });
  }

  /* ---------- Step 2: Date ---------- */
  function renderDates() {
    var wrap = document.querySelector("#date-scroll");
    if (!wrap) return;
    var today = new Date();
    var count = 0;
    var offset = 0;
    while (count < DAYS_AHEAD) {
      var d = new Date(today);
      d.setDate(today.getDate() + offset);
      offset++;
      if (d.getDay() === CLOSED_WEEKDAY) continue;
      count++;

      var iso = toISODate(d);
      var card = document.createElement("button");
      card.type = "button";
      card.className = "date-card";
      card.innerHTML =
        '<span class="dow">' + d.toLocaleDateString("en-IN", { weekday: "short" }) + "</span>" +
        '<span class="dnum">' + d.getDate() + "</span>" +
        '<span class="mon">' + d.toLocaleDateString("en-IN", { month: "short" }) + "</span>";
      card.addEventListener("click", function () {
        state.date = iso;
        state.time = null;
        wrap.querySelectorAll(".date-card").forEach(function (b) { b.classList.remove("selected"); });
        card.classList.add("selected");
        renderSlots();
        updateSummary();
        goToStep(3);
      });
      wrap.appendChild(card);
    }
  }

  /* ---------- Step 3: Time slots ---------- */
  function renderSlots() {
    var wrap = document.querySelector("#slot-grid");
    if (!wrap || !state.date) return;
    wrap.innerHTML = "";

    var slots = [];
    var totalStart = OPEN_HOUR * 60;
    var totalEnd = CLOSE_HOUR * 60;
    for (var t = totalStart; t + SLOT_MINUTES <= totalEnd; t += SLOT_MINUTES) {
      slots.push(t);
    }

    var now = new Date();
    var isToday = state.date === toISODate(now);
    var nowMinutes = now.getHours() * 60 + now.getMinutes();

    slots.forEach(function (mins) {
      var hour = Math.floor(mins / 60);
      var minute = mins % 60;
      var hhmm = String(hour).padStart(2, "0") + ":" + String(minute).padStart(2, "0");
      var taken = isSlotTaken(state.date, hhmm);
      var past = isToday && mins <= nowMinutes;

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "slot-btn" + (taken ? " booked" : "") + (past ? " past" : "");
      btn.disabled = taken || past;
      btn.innerHTML = "<span>" + formatSlotTime(hour, minute) + "</span>" +
        (taken ? '<small>Booked</small>' : past ? '<small>Past</small>' : '');
      btn.addEventListener("click", function () {
        state.time = hhmm;
        wrap.querySelectorAll(".slot-btn").forEach(function (b) { b.classList.remove("selected"); });
        btn.classList.add("selected");
        updateSummary();
        goToStep(4);
      });
      wrap.appendChild(btn);
    });
  }

  /* ---------- Step navigation ---------- */
  function wireStepNav() {
    document.querySelectorAll("[data-step-back]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        goToStep(Math.max(1, state.step - 1));
      });
    });
    document.querySelectorAll(".step-dot").forEach(function (dot) {
      dot.addEventListener("click", function () {
        var target = parseInt(dot.getAttribute("data-goto"), 10);
        if (target === 2 && !state.service) return;
        if (target === 3 && !state.date) return;
        if (target === 4 && !state.time) return;
        goToStep(target);
      });
    });
  }

  function goToStep(n) {
    state.step = n;
    document.querySelectorAll(".booking-panel").forEach(function (panel) {
      panel.classList.toggle("active", parseInt(panel.getAttribute("data-panel"), 10) === n);
    });
    document.querySelectorAll(".step-dot").forEach(function (dot) {
      var d = parseInt(dot.getAttribute("data-goto"), 10);
      dot.classList.toggle("done", d < n);
      dot.classList.toggle("active", d === n);
    });
    var appEl = document.querySelector("#booking-app");
    if (appEl) appEl.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------- Summary sidebar ---------- */
  function updateSummary() {
    var s = document.querySelector("#sum-service");
    var d = document.querySelector("#sum-date");
    var t = document.querySelector("#sum-time");
    if (s) s.textContent = state.service || "—";
    if (d) {
      d.textContent = state.date
        ? new Date(state.date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })
        : "—";
    }
    if (t) {
      if (state.time) {
        var parts = state.time.split(":");
        t.textContent = formatSlotTime(parseInt(parts[0], 10), parseInt(parts[1], 10));
      } else {
        t.textContent = "—";
      }
    }
  }

  /* ---------- Step 4: Details + confirm ---------- */
  function wireForm() {
    var form = document.querySelector("#booking-form");
    if (!form) return;

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!state.service || !state.date || !state.time) {
        setFormMsg("Please choose a service, date and time slot first.");
        return;
      }
      if (isSlotTaken(state.date, state.time)) {
        setFormMsg("Sorry, that slot was just taken — please pick another.");
        renderSlots();
        goToStep(3);
        return;
      }

      var data = new FormData(form);
      var name = (data.get("name") || "").toString().trim();
      var phone = (data.get("phone") || "").toString().trim();
      var notes = (data.get("notes") || "").toString().trim();

      if (!name || !phone) {
        setFormMsg("Please share your name and phone number.");
        return;
      }

      var booking = {
        id: "AMR-" + Date.now().toString(36).toUpperCase(),
        service: state.service,
        date: state.date,
        time: state.time,
        name: name,
        phone: phone,
        notes: notes,
        createdAt: new Date().toISOString()
      };

      var list = getBookings();
      list.push(booking);
      saveBookings(list);

      renderConfirmation(booking);
      renderMyBookings();
      goToStep(5);
      form.reset();

      // Reset selection state for a fresh future booking
      state = { service: null, date: null, time: null, step: 1 };
      document.querySelectorAll(".service-pill, .date-card, .slot-btn").forEach(function (b) {
        b.classList.remove("selected");
      });
    });
  }

  function setFormMsg(msg) {
    var el = document.querySelector("#booking-form-msg");
    if (el) el.textContent = msg;
  }

  function renderConfirmation(booking) {
    var panel = document.querySelector("#confirmation-content");
    if (!panel) return;
    var niceDate = new Date(booking.date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    var parts = booking.time.split(":");
    var niceTime = formatSlotTime(parseInt(parts[0], 10), parseInt(parts[1], 10));

    panel.innerHTML =
      '<div class="confirm-id">Booking Ref: ' + booking.id + "</div>" +
      "<h3>You're booked, " + escapeHtml(booking.name) + "!</h3>" +
      '<ul class="confirm-details">' +
        "<li><span>Service</span><strong>" + escapeHtml(booking.service) + "</strong></li>" +
        "<li><span>Date</span><strong>" + niceDate + "</strong></li>" +
        "<li><span>Time</span><strong>" + niceTime + "</strong></li>" +
        "<li><span>Phone</span><strong>" + escapeHtml(booking.phone) + "</strong></li>" +
      "</ul>" +
      '<p class="confirm-note">This slot is now reserved in your browser. To make sure the studio has it too, send us the confirmation on WhatsApp below.</p>';

    var waBtn = document.querySelector("#confirm-whatsapp");
    if (waBtn) {
      var cfg = window.AMARR || { phone: "919876543210" };
      var lines = [
        "Hi Amarr Salon, I've just booked an appointment on the website:",
        "Ref: " + booking.id,
        "Name: " + booking.name,
        "Phone: " + booking.phone,
        "Service: " + booking.service,
        "Date: " + niceDate,
        "Time: " + niceTime
      ];
      if (booking.notes) lines.push("Notes: " + booking.notes);
      waBtn.href = "https://wa.me/" + cfg.phone.replace("+", "") + "?text=" + encodeURIComponent(lines.join("\n"));
      waBtn.target = "_blank";
      waBtn.rel = "noopener";
    }
  }

  /* ---------- My Bookings (this browser) ---------- */
  function renderMyBookings() {
    var wrap = document.querySelector("#my-bookings-list");
    var empty = document.querySelector("#my-bookings-empty");
    if (!wrap) return;
    var list = getBookings().slice().sort(function (a, b) {
      return (a.date + a.time).localeCompare(b.date + b.time);
    });

    wrap.innerHTML = "";
    if (!list.length) {
      if (empty) empty.style.display = "block";
      return;
    }
    if (empty) empty.style.display = "none";

    list.forEach(function (b) {
      var niceDate = new Date(b.date + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
      var parts = b.time.split(":");
      var niceTime = formatSlotTime(parseInt(parts[0], 10), parseInt(parts[1], 10));

      var row = document.createElement("div");
      row.className = "booking-item";
      row.innerHTML =
        '<div class="bi-main">' +
          "<strong>" + escapeHtml(b.service) + "</strong>" +
          '<span>' + niceDate + " &middot; " + niceTime + "</span>" +
        "</div>" +
        '<button type="button" class="bi-cancel" aria-label="Cancel booking">Cancel</button>';

      row.querySelector(".bi-cancel").addEventListener("click", function () {
        var updated = getBookings().filter(function (x) { return x.id !== b.id; });
        saveBookings(updated);
        renderMyBookings();
        renderSlots();
      });
      wrap.appendChild(row);
    });
  }

  function escapeHtml(str) {
    var div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }
})();
