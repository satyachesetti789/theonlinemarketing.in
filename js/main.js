/* The Online Marketing — shared site behaviour (home, article, and 404 pages) */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Auto year in footer */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* Mobile menu (with focus return on Escape) */
  var btn = document.getElementById("menuBtn");
  var nav = document.getElementById("navlinks");
  if (btn && nav) {
    var setMenu = function (open) {
      nav.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", String(open));
    };
    btn.addEventListener("click", function () {
      setMenu(!nav.classList.contains("open"));
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("click", function (e) {
      if (nav.classList.contains("open") && !nav.contains(e.target) && !btn.contains(e.target)) {
        setMenu(false);
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        setMenu(false);
        btn.focus();
      }
    });
  }

  /* Portrait & author avatar load/error handling (no inline onerror handlers) */
  document.querySelectorAll(".portrait img, .mini img").forEach(function (im) {
    var container = im.parentNode;
    var onLoad = function () {
      if (im.naturalWidth > 0) container.classList.add("has-photo");
    };
    var onError = function () {
      im.classList.add("is-broken");
      container.classList.remove("has-photo");
    };
    if (im.complete) {
      if (im.naturalWidth > 0) onLoad();
      else onError();
    } else {
      im.addEventListener("load", onLoad);
      im.addEventListener("error", onError);
    }
  });

  /* Scroll-reveal, chart bars, growth engine, and nav scroll-spy */
  var revealAll = function () {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
    var chart = document.querySelector(".chart");
    if (chart) chart.classList.add("in");
    var eng = document.querySelector(".engine");
    if (eng) eng.classList.add("in");
  };

  if ("IntersectionObserver" in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

    document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });
    document.querySelectorAll(".stagger").forEach(function (container) {
      var base = parseInt(container.getAttribute("data-d") || "0", 10);
      Array.prototype.forEach.call(container.children, function (child, i) {
        child.classList.add("reveal");
        child.style.setProperty("--d", (base + i * 70) + "ms");
        io.observe(child);
      });
    });

    var chart = document.querySelector(".chart");
    if (chart) {
      var cio = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            chart.classList.add("in");
            cio.unobserve(chart);
          }
        });
      }, { threshold: 0.25 });
      cio.observe(chart);
    }

    var eng = document.querySelector(".engine");
    if (eng) {
      var eio = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            eng.classList.add("in");
            eio.unobserve(eng);
          }
        });
      }, { threshold: 0.2 });
      eio.observe(eng);
    }

    /* Count-up animation: preserves decimals, skips <= 1, uses early threshold */
    var countIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        countIO.unobserve(entry.target);
        var el = entry.target;
        var finalText = el.textContent.trim();
        var match = finalText.match(/^([^\d]*?)([\d,]+(?:\.(\d+))?)([^\d]*)$/);
        if (!match) return;
        var pre = match[1];
        var numStr = match[2];
        var decimals = match[3] ? match[3].length : 0;
        var post = match[4];
        var target = parseFloat(numStr.replace(/,/g, ""));
        if (!isFinite(target) || target <= 1) return;

        var useComma = numStr.indexOf(",") > -1;
        var dur = 1200;
        var t0 = null;
        var formatVal = function (val) {
          if (decimals > 0) {
            return val.toFixed(decimals);
          }
          var rounded = Math.round(val);
          return useComma ? rounded.toLocaleString("en-IN") : String(rounded);
        };
        var frame = function (t) {
          if (t0 === null) t0 = t;
          var p = Math.min((t - t0) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = p < 1 ? (pre + formatVal(target * eased) + post) : finalText;
          if (p < 1) requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      });
    }, { threshold: 0.15 });
    document.querySelectorAll(".metric strong, .stat strong, .engine-stat strong").forEach(function (el) {
      countIO.observe(el);
    });
  } else {
    revealAll();
  }

  /* Nav scroll-spy across all main sections (clears active on unlinked sections) */
  var navLinks = Array.prototype.filter.call(
    document.querySelectorAll(".navlinks a[href^='#']"),
    function (a) { return !a.classList.contains("panel-cta"); }
  );
  if (navLinks.length && "IntersectionObserver" in window) {
    var linkById = Object.create(null);
    navLinks.forEach(function (a) {
      var id = a.getAttribute("href").slice(1);
      if (id) linkById[id] = a;
    });
    var sections = document.querySelectorAll("main section[id]");
    if (sections.length) {
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          navLinks.forEach(function (a) { a.classList.remove("active"); });
          var active = linkById[entry.target.id];
          if (active) active.classList.add("active");
        });
      }, { rootMargin: "-40% 0px -55% 0px" });
      sections.forEach(function (sec) { spy.observe(sec); });
    }
  }

  /* rAF-throttled scroll handler: progress scaleX, scrolled nav state, hero parallax */
  var prog = document.querySelector(".progress");
  var navBar = document.querySelector(".nav");
  var vw = !reduced ? document.querySelector(".visual-wrap") : null;
  var scrollTick = false;

  var updateOnScroll = function () {
    scrollTick = false;
    var h = document.documentElement;
    var y = window.scrollY || h.scrollTop || 0;
    var max = h.scrollHeight - h.clientHeight;
    if (prog) {
      var ratio = max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0;
      prog.style.transform = "scaleX(" + ratio + ")";
    }
    if (navBar) navBar.classList.toggle("scrolled", y > 10);
    if (vw && y < 1200) {
      vw.style.transform = "translateY(" + Math.min(y * 0.06, 60) + "px)";
    }
  };
  document.addEventListener("scroll", function () {
    if (!scrollTick) {
      scrollTick = true;
      requestAnimationFrame(updateOnScroll);
    }
  }, { passive: true });
  updateOnScroll();

  /* Cursor spotlight on dark tiles */
  document.querySelectorAll(".visual, .cta").forEach(function (el) {
    el.addEventListener("mousemove", function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100) + "%");
      el.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100) + "%");
    });
  });

  /* Magnetic buttons (pointer devices only, respecting reduced motion) */
  if (!reduced) {
    document.querySelectorAll(".btn").forEach(function (b) {
      b.addEventListener("mousemove", function (e) {
        var r = b.getBoundingClientRect();
        var dx = (e.clientX - r.left - r.width / 2) / r.width;
        var dy = (e.clientY - r.top - r.height / 2) / r.height;
        b.style.transform = "translate(" + (dx * 6) + "px," + (dy * 4 - 1) + "px)";
      });
      b.addEventListener("mouseleave", function () { b.style.transform = ""; });
    });
  }
})();
