/* Rózsa Apartman: shared behaviour for both language pages.
   Texts that differ per language come from <html data-*> attributes and the markup itself. */
(function () {
  "use strict";

  var doc = document.documentElement;
  var t = {
    required: doc.dataset.msgRequired || "Please fill in this field.",
    email: doc.dataset.msgEmail || "Please enter a valid e-mail address.",
    dates: doc.dataset.msgDates || "Departure must be after arrival.",
    sending: doc.dataset.msgSending || "Sending…",
    failed: doc.dataset.msgFailed || "Sending failed. Please call or e-mail us.",
    photo: doc.dataset.msgPhoto || "Photo"
  };

  /* Mobile navigation */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    var setOpen = function (open) {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
    };
    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setOpen(false); toggle.focus(); }
    });
  }

  /* Dates: never in the past, departure always after arrival */
  function isoDay(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  function nextDay(value) { var d = new Date(value + "T12:00:00"); d.setDate(d.getDate() + 1); return isoDay(d); }
  var today = isoDay(new Date());
  function pairDates(arrival, departure) {
    if (!arrival || !departure) return;
    arrival.min = today;
    departure.min = nextDay(today);
    arrival.addEventListener("change", function () {
      if (!arrival.value) return;
      departure.min = nextDay(arrival.value);
      if (departure.value && departure.value <= arrival.value) departure.value = "";
    });
  }
  pairDates(document.getElementById("q-arrival"), document.getElementById("q-departure"));
  pairDates(document.getElementById("start-date"), document.getElementById("end-date"));

  /* Hero starter form carries its values into the full inquiry form */
  var starter = document.getElementById("starter-form");
  var form = document.getElementById("inquiry-form");
  if (starter && form) {
    starter.addEventListener("submit", function (e) {
      e.preventDefault();
      [["q-arrival", "start-date"], ["q-departure", "end-date"], ["q-adults", "adults-inquiry"], ["q-children", "children-inquiry"]]
        .forEach(function (pair) {
          var from = document.getElementById(pair[0]);
          var to = document.getElementById(pair[1]);
          if (from && to && from.value) to.value = from.value;
        });
      var start = document.getElementById("start-date");
      var end = document.getElementById("end-date");
      if (start.value) end.min = nextDay(start.value);
      document.getElementById("send-inquiry").scrollIntoView();
      document.getElementById("name").focus({ preventScroll: true });
    });
  }

  /* "Request a quote" on a room selects it in the form and shows it as a chip */
  var roomSelect = document.getElementById("room-type");
  var chip = document.querySelector(".room-chip");
  function showRoomChip() {
    if (!chip || !roomSelect) return;
    var opt = roomSelect.options[roomSelect.selectedIndex];
    var has = roomSelect.value !== "";
    chip.classList.toggle("is-shown", has);
    chip.querySelector("[data-room-name]").textContent = has ? opt.textContent : "";
  }
  if (roomSelect) roomSelect.addEventListener("change", showRoomChip);
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-pick-room]");
    if (!btn || !roomSelect) return;
    roomSelect.value = btn.getAttribute("data-pick-room");
    showRoomChip();
  });

  /* Photo viewer: rooms (with description) and gallery (photos only) */
  var viewer = document.getElementById("viewer");
  if (viewer && typeof viewer.showModal === "function") {
    var img = viewer.querySelector(".viewer-stage img");
    var title = viewer.querySelector("[data-viewer-title]");
    var beds = viewer.querySelector("[data-viewer-beds]");
    var text = viewer.querySelector("[data-viewer-text]");
    var count = viewer.querySelector("[data-viewer-count]");
    var pick = viewer.querySelector("[data-viewer-pick]");
    var list = [], alts = [], index = 0, opener = null;

    var show = function (i) {
      index = (i + list.length) % list.length;
      img.src = list[index];
      img.alt = alts[index] || "";
      count.textContent = (index + 1) + " / " + list.length;
    };
    var open = function (images, start, info) {
      list = images.src; alts = images.alt;
      viewer.classList.toggle("is-photo-only", !info);
      if (info) {
        title.textContent = info.title;
        beds.textContent = info.beds;
        text.textContent = info.text;
        pick.setAttribute("data-pick-room", info.value);
      }
      show(start);
      opener = document.activeElement;
      viewer.showModal();
    };

    document.querySelectorAll(".room").forEach(function (room) {
      var srcs = room.dataset.images.split(",").map(function (s) { return s.trim(); });
      var name = room.querySelector("h3").textContent;
      var info = {
        title: name,
        beds: room.querySelector(".room-beds").textContent,
        text: room.querySelector(".room-details").textContent.trim(),
        value: room.dataset.room
      };
      var images = { src: srcs, alt: srcs.map(function (_, i) { return name + " – " + t.photo + " " + (i + 1); }) };
      room.querySelectorAll("[data-open-viewer]").forEach(function (btn) {
        btn.addEventListener("click", function () { open(images, 0, info); });
      });
    });

    var galleryButtons = Array.prototype.slice.call(document.querySelectorAll(".gallery-grid button"));
    var galleryImages = {
      src: galleryButtons.map(function (b) { return b.dataset.full; }),
      alt: galleryButtons.map(function (b) { return b.querySelector("img").alt; })
    };
    galleryButtons.forEach(function (btn, i) {
      btn.addEventListener("click", function () { open(galleryImages, i, null); });
    });

    viewer.querySelector(".viewer-prev").addEventListener("click", function () { show(index - 1); });
    viewer.querySelector(".viewer-next").addEventListener("click", function () { show(index + 1); });
    viewer.querySelector(".viewer-close").addEventListener("click", function () { viewer.close(); });
    pick.addEventListener("click", function () { viewer.close(); });
    viewer.addEventListener("click", function (e) { if (e.target === viewer) viewer.close(); });
    viewer.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") show(index - 1);
      if (e.key === "ArrowRight") show(index + 1);
    });
    viewer.addEventListener("close", function () { if (opener) opener.focus(); });
    var touchX = null;
    img.addEventListener("touchstart", function (e) { touchX = e.touches[0].clientX; }, { passive: true });
    img.addEventListener("touchend", function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
      touchX = null;
    });
  }

  /* Inquiry form: inline validation, then send to Web3Forms without leaving the page */
  if (form) {
    var status = form.querySelector(".form-status");
    var done = document.querySelector(".form-done");
    var setError = function (input, message) {
      var field = input.closest(".field");
      var err = field.querySelector(".field-error");
      if (!err && !message) { input.removeAttribute("aria-invalid"); return; }
      if (!err) {
        err = document.createElement("p");
        err.className = "field-error";
        err.id = input.id + "-error";
        field.appendChild(err);
      }
      err.textContent = message;
      field.classList.toggle("has-error", !!message);
      if (message) input.setAttribute("aria-describedby", err.id); else input.removeAttribute("aria-describedby");
      input.setAttribute("aria-invalid", message ? "true" : "false");
    };
    var check = function (input) {
      var msg = "";
      if (input.validity.valueMissing) msg = t.required;
      else if (input.type === "email" && input.validity.typeMismatch) msg = t.email;
      else if (input.id === "end-date" && input.value && form.elements["start-date"].value && input.value <= form.elements["start-date"].value) msg = t.dates;
      else if (!input.validity.valid) msg = input.validationMessage;
      setError(input, msg);
      return !msg;
    };
    form.setAttribute("novalidate", "");
    form.querySelectorAll("input, select, textarea").forEach(function (input) {
      if (input.type === "hidden" || input.type === "checkbox") return;
      input.addEventListener("blur", function () { if (input.closest(".field").classList.contains("has-error") || input.value) check(input); });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var firstBad = null;
      form.querySelectorAll(".field input, .field select, .field textarea").forEach(function (input) {
        if (!check(input) && !firstBad) firstBad = input;
      });
      if (firstBad) { firstBad.focus(); return; }

      var submit = form.querySelector("[type=submit]");
      submit.disabled = true;
      status.classList.remove("is-error");
      status.textContent = t.sending;

      fetch(form.action, { method: "POST", headers: { Accept: "application/json" }, body: new FormData(form) })
        .then(function (r) { return r.json().catch(function () { return { success: r.ok }; }); })
        .then(function (res) {
          if (!res.success) throw new Error(res.message || "failed");
          form.hidden = true;
          done.hidden = false;
          done.setAttribute("tabindex", "-1");
          done.focus();
        })
        .catch(function () {
          status.classList.add("is-error");
          status.textContent = t.failed;
          submit.disabled = false;
        });
    });
  }

  /* Footer button that reopens the TermsFeed cookie preferences */
  document.querySelectorAll("[data-cookie-settings]").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      var link = document.getElementById("open_preferences_center");
      if (link) link.click();
    });
  });
})();
