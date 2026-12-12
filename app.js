(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

  /* ---------- masthead + reveal + entry tracking, one scroll pass ---------- */
  var mast = document.querySelector(".mast");
  var revealables = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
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
    if (mast) mast.classList.toggle("is-scrolled", window.scrollY > 12);

    for (var i = revealables.length - 1; i >= 0; i--) {
      if (near(revealables[i])) {
        revealables[i].classList.add("is-in");
        revealables.splice(i, 1);
      }
    }

    if (!entries.length || !rail) return;
    var mid = window.innerHeight * 0.5;
    var best = null;
    for (var j = 0; j < entries.length; j++) {
      var r = entries[j].getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) { best = entries[j]; break; }
      if (r.top > mid && !best) { best = best || null; }
    }
    if (!best) {
      /* between entries: keep the last one that is above the middle */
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
  var slots, nameEl, dotsEl, timer;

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
      if (current && near(rail.parentElement, 1)) step(1);
    }, 4600);
  }

  if (rail && entries.length) {
    slots = Array.prototype.slice.call(rail.querySelectorAll("img"));
    nameEl = document.getElementById("railName");
    dotsEl = document.getElementById("railDots");

    select(entries[0], 0);

    rail.parentElement.addEventListener("click", function () { step(1); });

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

  pass();
  window.addEventListener("load", pass);
  setTimeout(pass, 300);
  setTimeout(pass, 1200);
})();
