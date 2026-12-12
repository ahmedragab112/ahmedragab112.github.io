(function () {
  "use strict";

  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- theme ---------- */
  var themeBtn = document.getElementById("themeBtn");
  var meta = document.querySelector('meta[name="theme-color"]');

  function setTheme(mode) {
    root.setAttribute("data-theme", mode);
    if (meta) meta.setAttribute("content", mode === "light" ? "#F4F0E8" : "#0B0B0C");
    if (themeBtn) {
      var light = mode === "light";
      themeBtn.setAttribute("aria-pressed", light ? "true" : "false");
      themeBtn.setAttribute("aria-label", light ? "Switch to dark mode" : "Switch to light mode");
      var lbl = themeBtn.querySelector(".theme-lbl");
      if (lbl) lbl.textContent = light ? "Light" : "Dark";
    }
    try { localStorage.setItem("theme", mode); } catch (e) {}
  }

  setTheme(root.getAttribute("data-theme") === "light" ? "light" : "dark");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      setTheme(root.getAttribute("data-theme") === "light" ? "dark" : "light");
    });
  }

  /* ---------- live clock in the phone status bars ---------- */
  function tick() {
    var now = new Date();
    var h = now.getHours();
    var m = now.getMinutes();
    var ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    var txt = h + ":" + (m < 10 ? "0" + m : m) + " " + ampm;
    var nodes = document.querySelectorAll("[data-clock]");
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = txt;
  }
  tick();
  setInterval(tick, 20000);

  /* ---------- counters ---------- */
  function runCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var suffix = el.getAttribute("data-suffix") || "";
    if (isNaN(target)) return;
    if (reduce) { el.textContent = target + suffix; return; }
    var started = null;
    var dur = 1200;
    function frame(ts) {
      if (started === null) started = ts;
      var p = Math.min(1, (ts - started) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- masthead, reveals, counters, progress, parallax ---------- */
  var mast = document.querySelector(".mast");
  var bar = document.getElementById("progressBar");
  var heroDevice = document.querySelector(".hero-device");
  var revealables = Array.prototype.slice.call(document.querySelectorAll("[data-reveal], .shead"));
  var counters = Array.prototype.slice.call(document.querySelectorAll("[data-count]"));
  var entries = Array.prototype.slice.call(document.querySelectorAll(".entry[data-app]"));
  var rail = document.getElementById("railApp");
  var current = null;
  var queued = false;

  function near(el, ratio) {
    var r = el.getBoundingClientRect();
    return r.top < window.innerHeight * (ratio || 0.88) && r.bottom > 0;
  }

  function pass() {
    queued = false;
    var y = window.scrollY;
    if (mast) mast.classList.toggle("is-scrolled", y > 12);

    for (var i = revealables.length - 1; i >= 0; i--) {
      if (near(revealables[i])) {
        revealables[i].classList.add("is-in");
        revealables.splice(i, 1);
      }
    }

    for (var c = counters.length - 1; c >= 0; c--) {
      if (near(counters[c], 0.95)) {
        runCount(counters[c]);
        counters.splice(c, 1);
      }
    }

    if (bar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, y / max).toFixed(4) : 0) + ")";
    }

    if (heroDevice && !reduce) {
      heroDevice.style.setProperty("--py", (-Math.min(16, y * 0.035)).toFixed(1) + "px");
    }

    if (!entries.length || !rail) return;
    var mid = window.innerHeight * 0.5;
    var best = null;
    for (var j = 0; j < entries.length; j++) {
      var r = entries[j].getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) { best = entries[j]; break; }
    }
    if (!best) {
      for (var k = 0; k < entries.length; k++) {
        if (entries[k].getBoundingClientRect().top <= mid) best = entries[k];
      }
    }
    if (best && (!current || current.entry !== best)) select(best, 0);
  }

  function schedule() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(pass);
  }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);

  /* ---------- the app browser ---------- */
  var slots, nameEl, dotsEl, timer, hovering = false;

  function paint() {
    var shots = current.shots;
    for (var i = 0; i < slots.length; i++) {
      var img = slots[i];
      var shot = shots[i];
      if (!shot) { img.classList.remove("is-on"); continue; }
      if (img.getAttribute("src") !== shot.src) {
        img.classList.remove("is-on");
        (function (node, index) {
          node.onload = function () {
            if (current && current.index === index) node.classList.add("is-on");
          };
        })(img, i);
        img.setAttribute("src", shot.src);
        img.setAttribute("alt", shot.cap || "");
      }
      img.classList.toggle("is-on", i === current.index);
    }
    var dots = dotsEl.children;
    for (var d = 0; d < dots.length; d++) dots[d].classList.toggle("on", d === current.index);
  }

  function select(entry, startIndex) {
    if (current && current.entry === entry && startIndex == null) return;
    var data = [];
    try { data = JSON.parse(entry.getAttribute("data-shots") || "[]"); } catch (e) { data = []; }
    current = { entry: entry, shots: data, index: startIndex || 0 };
    nameEl.textContent = entry.getAttribute("data-name") || "";
    dotsEl.innerHTML = "";
    for (var i = 0; i < data.length; i++) dotsEl.appendChild(document.createElement("i"));
    for (var e = 0; e < entries.length; e++) entries[e].classList.toggle("is-active", entries[e] === entry);
    rail.classList.add("is-on");
    paint();
    restart();
  }

  function step(delta) {
    if (!current || current.shots.length < 2) return;
    current.index = (current.index + delta + current.shots.length) % current.shots.length;
    paint();
  }

  function restart() {
    if (timer) clearInterval(timer);
    if (reduce) return;
    timer = setInterval(function () {
      if (!hovering && current && near(rail.parentElement, 1)) step(1);
    }, 5200);
  }

  if (rail && entries.length) {
    slots = Array.prototype.slice.call(rail.querySelectorAll("img"));
    nameEl = document.getElementById("railName");
    dotsEl = document.getElementById("railDots");

    select(entries[0], 0);

    var stage = rail.parentElement;
    stage.addEventListener("click", function () { step(1); });
    stage.addEventListener("mouseenter", function () { hovering = true; });
    stage.addEventListener("mouseleave", function () { hovering = false; });

    entries.forEach(function (entry) {
      Array.prototype.forEach.call(entry.querySelectorAll("[data-shot-index]"), function (thumb) {
        thumb.addEventListener("click", function (ev) {
          ev.preventDefault();
          select(entry, parseInt(thumb.getAttribute("data-shot-index"), 10) || 0);
        });
      });
    });

    document.querySelectorAll("[data-jump]").forEach(function (a) {
      a.addEventListener("click", function (ev) {
        ev.preventDefault();
        var entry = document.querySelector('.entry[data-app="' + a.getAttribute("data-jump") + '"]');
        if (!entry) return;
        select(entry, 0);
        entry.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      });
    });
  }

  /* ---------- about app inside the phone ---------- */
  var aboutApp = document.getElementById("aboutApp");
  var aboutBack = document.getElementById("aboutBack");

  function openAbout(ev) {
    if (ev) ev.preventDefault();
    if (!aboutApp) return;
    aboutApp.classList.add("is-open");
    aboutApp.setAttribute("aria-hidden", "false");
    aboutApp.setAttribute("tabindex", "-1");
    aboutApp.focus({ preventScroll: true });
  }

  function closeAbout() {
    if (!aboutApp) return;
    aboutApp.classList.remove("is-open");
    aboutApp.setAttribute("aria-hidden", "true");
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-open-about]"), function (el) {
    el.addEventListener("click", openAbout);
  });
  if (aboutBack) aboutBack.addEventListener("click", closeAbout);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeAbout();
  });

  pass();
  window.addEventListener("load", pass);
  setTimeout(pass, 300);
  setTimeout(pass, 1200);
})();
