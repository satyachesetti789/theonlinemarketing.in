/* The Online Marketing — shared site behaviour (home, work, article, legal, and 404 pages) */
(function () {
  "use strict";

  /* Centralized Calendly booking destination for every primary CTA. */
  var BOOKING_URL = "https://calendly.com/hello-theonlinemarketing/new-meeting";

  var root = document.documentElement;
  root.classList.add("js");

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Safe analytics helper (no-op unless GA4 gtag or Plausible is configured) */
  var trackEvent = function (name, props) {
    if (!name) return;
    if (typeof window.gtag === "function") {
      window.gtag("event", name, props || {});
    }
    if (typeof window.plausible === "function") {
      window.plausible(name, props ? { props: props } : undefined);
    }
  };

  /* Hydrate centralized booking URL onto all primary booking CTAs once configured */
  if (BOOKING_URL) {
    document.querySelectorAll("[data-booking-link]").forEach(function (a) {
      a.setAttribute("href", BOOKING_URL);
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
    });
  }

  /* Lightweight event tracking for [data-track] elements */
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-track]");
    if (!el) return;
    var eventName = el.getAttribute("data-track");
    var label = el.getAttribute("data-track-label") || el.getAttribute("href") || "";
    trackEvent(eventName, label ? { label: label } : undefined);
  });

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

  /* Scroll-reveal, chart bars, and growth engine (never mutates metric text) */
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
  document.querySelectorAll(".visual, .scorecard, .cta").forEach(function (el) {
    el.addEventListener("mousemove", function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100) + "%");
      el.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100) + "%");
    });
  });

  /* Magnetic buttons (respecting reduced motion) */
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

  /* Accessible sample-deliverable modal preview */
  var lastModalTrigger = null;
  var closeOpenModals = function () {
    document.querySelectorAll(".modal.open").forEach(function (m) {
      m.classList.remove("open");
      m.setAttribute("aria-hidden", "true");
    });
    document.body.style.overflow = "";
    if (lastModalTrigger) {
      lastModalTrigger.focus();
      lastModalTrigger = null;
    }
  };
  document.addEventListener("click", function (e) {
    var opener = e.target.closest("[data-modal-open]");
    if (opener) {
      var id = opener.getAttribute("data-modal-open");
      var modal = id ? document.getElementById(id) : null;
      if (modal) {
        lastModalTrigger = opener;
        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
        var closeBtn = modal.querySelector("[data-modal-close]");
        if (closeBtn) closeBtn.focus();
      }
      return;
    }
    if (e.target.closest("[data-modal-close]")) {
      closeOpenModals();
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && document.querySelector(".modal.open")) {
      closeOpenModals();
    }
  });

  /* Pre-qualification inquiry form (falls back cleanly to prefilled mailto: until endpoint is wired) */
  var form = document.querySelector("[data-inquiry-form]");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var status = form.querySelector(".inquiry-status");
      var website = (form.elements.website ? form.elements.website.value : "").trim();
      var spend = form.elements.spend ? form.elements.spend.value : "";
      var bottleneck = form.elements.bottleneck ? form.elements.bottleneck.value : "";
      var contact = (form.elements.contact ? form.elements.contact.value : "").trim();

      trackEvent("form_submit", { spend: spend, bottleneck: bottleneck });

      var endpoint = form.getAttribute("data-endpoint") || "";
      if (endpoint) {
        if (status) status.textContent = "Sending your details...";
        fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({ website: website, spend: spend, bottleneck: bottleneck, contact: contact })
        }).then(function (res) {
          if (!res.ok) throw new Error("Request failed");
          form.reset();
          if (status) status.textContent = "Thanks — received. We will reply within one business day.";
        }).catch(function () {
          if (status) status.textContent = "Could not submit automatically. Please email hello@theonlinemarketing.in directly.";
        });
        return;
      }

      var body = [
        "Website: " + website,
        "Monthly media spend: " + spend,
        "Primary bottleneck: " + bottleneck,
        "Contact: " + contact
      ].join("\n");
      var mailto = "mailto:hello@theonlinemarketing.in?subject=" +
        encodeURIComponent("Growth audit inquiry — " + (website || "theonlinemarketing.in")) +
        "&body=" + encodeURIComponent(body);
      if (status) {
        status.textContent = "Opening your email client with your details prefilled (or message us on WhatsApp below).";
      }
      window.location.href = mailto;
    });
  }
})();
