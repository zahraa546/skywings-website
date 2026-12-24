/* ==========================================================================
   SkyWings project showcase — interactions (vanilla JS, no dependencies)
   Sections:
     1. Helpers
     2. Navigation (solid bar, mobile menu, active link)
     3. Scroll reveal + counters
     4. Feature explorer
     5. Demo video
     6. Database diagram switcher
     7. Gallery filter
     8. Lightbox
     9. Missing-image placeholders
    10. Back to top
   ========================================================================== */
(function () {
  "use strict";

  /* ---------- 1. Helpers ---------- */
  var $  = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasIO = "IntersectionObserver" in window;

  /* ---------- 2. Navigation ---------- */
  var nav = $("#nav");
  var navLinks = $("#navLinks");
  var navToggle = $("#navToggle");

  function onScrollNav() {
    nav.classList.toggle("is-solid", window.scrollY > 24);
  }
  onScrollNav();
  window.addEventListener("scroll", onScrollNav, { passive: true });

  function setMenu(open) {
    navLinks.classList.toggle("is-open", open);
    nav.classList.toggle("menu-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  navToggle.addEventListener("click", function () {
    setMenu(!navLinks.classList.contains("is-open"));
  });
  // Close menu after choosing a link, on Escape, or when resized to desktop
  $$("a", navLinks).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  window.addEventListener("resize", function () { if (window.innerWidth > 860) setMenu(false); });

  // Active link = the section currently in the middle of the viewport.
  var sectionMap = {};   // section id -> nav link
  $$("a[data-nav]").forEach(function (a) { sectionMap[a.getAttribute("href").slice(1)] = a; });
  var trackedIds = Object.keys(sectionMap);
  // "challenges" and "about" don't have their own link: highlight nothing for them.
  var observed = trackedIds.concat(["challenges", "about"]).map(function (id) { return document.getElementById(id); }).filter(Boolean);

  function setActive(id) {
    $$("a[data-nav]").forEach(function (a) { a.classList.remove("is-active"); });
    if (sectionMap[id]) sectionMap[id].classList.add("is-active");
  }
  if (hasIO) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) setActive(en.target.id); });
    }, { rootMargin: "-45% 0px -50% 0px" });
    observed.forEach(function (s) { navObserver.observe(s); });
  }

  /* ---------- 3. Scroll reveal + counters ---------- */
  var revealEls = $$(".reveal");
  function countUp(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (isNaN(target) || reduceMotion) { return; }
    var start = null, dur = 1100;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    el.textContent = "0";
    requestAnimationFrame(step);
  }
  if (hasIO && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("is-in");
        $$("[data-count]", en.target).forEach(countUp);
        obs.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- 4. Feature explorer ---------- */
  var featList = $("#featList");
  var featImg = $("#featImg");
  var featFile = $("#featFile");
  var featTitle = $("#featTitle");
  var featText = $("#featText");
  var featThumbs = $("#featThumbs");
  var featBody = featImg ? featImg.parentNode : null;
  var featNotice = null;

  function showFeatureImage(name, alt) {
    var src = "assets/" + name + ".png";
    if (featNotice) { featNotice.remove(); featNotice = null; }
    featImg.style.display = "";
    featImg.classList.add("is-swapping");
    window.setTimeout(function () {
      featImg.onerror = function () {
        featImg.style.display = "none";
        featNotice = document.createElement("div");
        featNotice.className = "is-missing-feature";
        featNotice.textContent = "Screenshot missing: " + src;
        featBody.appendChild(featNotice);
      };
      featImg.src = src;
      featImg.alt = alt || "";
      featFile.textContent = name + ".png";
      featImg.classList.remove("is-swapping");
    }, reduceMotion ? 0 : 150);
  }

  function selectFeature(btn) {
    $$(".feat", featList).forEach(function (b) {
      var on = b === btn;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
    });
    var imgs = btn.getAttribute("data-img").split(",").map(function (s) { return s.trim(); });
    var alt = btn.getAttribute("data-alt");
    showFeatureImage(imgs[0], alt);
    featTitle.innerHTML = btn.getAttribute("data-title");
    featText.innerHTML = btn.getAttribute("data-text");

    // extra thumbnails when a feature has more than one screenshot
    featThumbs.innerHTML = "";
    featThumbs.hidden = imgs.length < 2;
    if (imgs.length > 1) {
      imgs.forEach(function (name, i) {
        var t = document.createElement("button");
        t.type = "button";
        t.className = i === 0 ? "is-active" : "";
        t.setAttribute("aria-label", "Show " + name.replace(/-/g, " "));
        t.innerHTML = '<img alt="" src="assets/' + name + '.png">';
        t.addEventListener("click", function () {
          $$("button", featThumbs).forEach(function (x) { x.classList.remove("is-active"); });
          t.classList.add("is-active");
          showFeatureImage(name, alt);
        });
        featThumbs.appendChild(t);
      });
    }
  }
  if (featList) {
    $$(".feat", featList).forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectFeature(btn);
        // on small screens the image sits below the list: bring it into view
        if (window.innerWidth <= 1080) {
          var panel = $(".explorer__panel");
          var top = panel.getBoundingClientRect().top;
          if (top > window.innerHeight * 0.7 || top < 0) {
            panel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
          }
        }
      });
    });
    // Arrow-key navigation inside the list (accessibility)
    featList.addEventListener("keydown", function (e) {
      if (["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].indexOf(e.key) < 0) return;
      var items = $$(".feat", featList);
      var i = items.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      var next = (e.key === "ArrowDown" || e.key === "ArrowRight") ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
      items[next].focus();
      selectFeature(items[next]);
    });
  }

  /* ---------- 5. Demo video ---------- */
  var video = $("#demoVideo");
  var player = $("#player");
  var playBtn = $("#playBtn");
  if (video) {
    playBtn.addEventListener("click", function () { video.play(); });
    video.addEventListener("play",  function () { player.classList.add("is-playing"); });
    video.addEventListener("pause", function () { if (!video.ended) player.classList.remove("is-playing"); });
    video.addEventListener("ended", function () { player.classList.remove("is-playing"); });
    // Hide the "placeholder" label once a real (longer) recording is in place.
    video.addEventListener("loadedmetadata", function () {
      if (video.duration > 10) player.classList.add("is-real");
    });
  }

  /* ---------- 6. Database diagram switcher ---------- */
  var dbFigure = $("#dbFigure");
  var dbImg = $("#dbImg");
  var dbCaptions = {
    "database-er-diagram": "ER diagram — Chen notation (draw.io)",
    "database-eer-schema": "Relational schema — MySQL Workbench EER model"
  };
  $$(".seg button").forEach(function (b) {
    b.addEventListener("click", function () {
      var name = b.getAttribute("data-db");
      $$(".seg button").forEach(function (x) {
        x.classList.toggle("is-active", x === b);
        x.setAttribute("aria-selected", String(x === b));
      });
      dbImg.style.opacity = 0;
      window.setTimeout(function () {
        dbImg.src = "assets/" + name + ".png";
        dbImg.style.opacity = 1;
      }, reduceMotion ? 0 : 180);
      dbFigure.setAttribute("data-src", "assets/" + name + ".png");
      dbFigure.setAttribute("data-cap", dbCaptions[name]);
    });
  });

  /* ---------- 7. Gallery filter ---------- */
  var shots = $$("#gallery-grid .shot");
  $$(".filters button").forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.getAttribute("data-filter");
      $$(".filters button").forEach(function (x) { x.classList.toggle("is-active", x === b); });
      shots.forEach(function (s) {
        s.classList.toggle("is-hidden", f !== "all" && s.getAttribute("data-cat") !== f);
      });
    });
  });

  /* ---------- 8. Lightbox ---------- */
  var lb = $("#lightbox");
  var lbImg = $("#lbImg");
  var lbCap = $("#lbCap");
  var lbCount = $("#lbCount");
  var lbPrev = $("#lbPrev");
  var lbNext = $("#lbNext");
  var lbItems = [];
  var lbIndex = 0;
  var lastFocus = null;

  function renderLb() {
    var it = lbItems[lbIndex];
    lbImg.src = it.src;
    lbImg.alt = it.cap;
    lbCap.textContent = it.cap;
    lbCount.textContent = lbItems.length > 1 ? (lbIndex + 1) + " / " + lbItems.length : "";
    var multi = lbItems.length > 1;
    lbPrev.style.visibility = multi ? "visible" : "hidden";
    lbNext.style.visibility = multi ? "visible" : "hidden";
  }
  function openLb(trigger) {
    lastFocus = trigger;
    var inGallery = trigger.closest("#gallery-grid");
    var group = inGallery ? shots.filter(function (s) { return !s.classList.contains("is-hidden"); }) : [trigger];
    lbItems = group.map(function (s) { return { src: s.getAttribute("data-src"), cap: s.getAttribute("data-cap") }; });
    lbIndex = Math.max(0, group.indexOf(trigger));
    renderLb();
    lb.hidden = false;
    document.body.style.overflow = "hidden";
    $("#lbClose").focus();
  }
  function closeLb() {
    lb.hidden = true;
    lbImg.removeAttribute("src");
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  function stepLb(d) {
    if (lbItems.length < 2) return;
    lbIndex = (lbIndex + d + lbItems.length) % lbItems.length;
    renderLb();
  }
  $$(".lightbox-trigger").forEach(function (t) { t.addEventListener("click", function () { openLb(t); }); });
  $("#lbClose").addEventListener("click", closeLb);
  lbPrev.addEventListener("click", function () { stepLb(-1); });
  lbNext.addEventListener("click", function () { stepLb(1); });
  lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener("keydown", function (e) {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLb();
    else if (e.key === "ArrowLeft") stepLb(-1);
    else if (e.key === "ArrowRight") stepLb(1);
    else if (e.key === "Tab") {              // keep focus inside the dialog
      var f = [$("#lbClose"), lbPrev, lbNext].filter(function (x) { return x.style.visibility !== "hidden"; });
      var i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
  // swipe on touch screens
  var touchX = null;
  lb.addEventListener("touchstart", function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) stepLb(dx < 0 ? 1 : -1);
    touchX = null;
  }, { passive: true });

  /* ---------- 9. Missing-image placeholders ----------
     If a screenshot file is absent, show a clearly labelled placeholder
     (never a broken-image icon) telling you which file to add. */
  function markMissing(img) {
    var shot = img.closest(".shot");
    if (!shot) return;
    var file = (img.getAttribute("src") || "").split("/").pop();
    shot.classList.add("missing");
    shot.setAttribute("data-missing", "Screenshot placeholder\nAdd assets/" + file);
  }
  $$("#gallery-grid .shot img").forEach(function (img) {
    if (img.complete && img.naturalWidth === 0) markMissing(img);
    img.addEventListener("error", function () { markMissing(img); });
  });

  /* ---------- 10. Back to top ---------- */
  var toTop = $("#toTop");
  window.addEventListener("scroll", function () {
    toTop.classList.toggle("is-visible", window.scrollY > 700);
  }, { passive: true });
  toTop.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  });
})();

// Airplane under the mouse cursor (computers only)
const cursorPlane = document.getElementById("cursorPlane");
let lastX = 0, lastY = 0, angle = 0;
document.addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse") return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  if (Math.hypot(dx, dy) > 3) {                 // turn only on a real movement
    angle = Math.atan2(dy, dx) * 180 / Math.PI;
    lastX = e.clientX; lastY = e.clientY;
  }
  cursorPlane.style.opacity = 1;
  cursorPlane.style.transform = `translate(${e.clientX - 6}px, ${e.clientY + 18}px) rotate(${angle}deg)`;
});
