/* Progressive campaign-to-customer motion layer for the homepage. */
(function () {
  "use strict";

  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduced = motionQuery.matches;
  var clamp = function (n, min, max) { return Math.max(min, Math.min(max, n)); };
  var easeOut = function (t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
  var easeInOut = function (t) { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  if (!reduced) {
    initHeadlineParticles();
    initDraggablePortraits();
    initWeightedPointer();
    initScrollScenes();
  }
  initBudgetPlay();
  initChoiceReceipt();

  function initHeadlineParticles() {
    var canvas = document.getElementById("campaignParticles");
    var hero = document.querySelector(".hero");
    var heading = hero && hero.querySelector("h1");
    if (!canvas || !hero || !heading || !window.WebGL2RenderingContext) return;

    var gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false
    });
    if (!gl) return;

    var vertexSource = `#version 300 es
      precision highp float;
      in vec2 a_start;
      in vec2 a_target;
      in float a_seed;
      in vec3 a_color;
      uniform vec2 u_resolution;
      uniform float u_progress;
      uniform float u_time;
      uniform float u_dpr;
      out vec3 v_color;
      out float v_seed;
      void main() {
        float arrive = u_progress * u_progress * (3.0 - 2.0 * u_progress);
        vec2 p = mix(a_start, a_target, arrive);
        float drift = (1.0 - arrive) * (1.0 - arrive);
        p += vec2(sin(u_time * 1.1 + a_seed * 19.0), cos(u_time * .9 + a_seed * 23.0)) * drift * 16.0;
        vec2 clip = vec2((p.x / u_resolution.x) * 2.0 - 1.0, 1.0 - (p.y / u_resolution.y) * 2.0);
        gl_Position = vec4(clip, 0.0, 1.0);
        gl_PointSize = u_dpr * (1.2 + a_seed * 2.1);
        v_color = a_color;
        v_seed = a_seed;
      }`;

    var fragmentSource = `#version 300 es
      precision highp float;
      in vec3 v_color;
      in float v_seed;
      uniform float u_time;
      out vec4 outColor;
      void main() {
        float d = length(gl_PointCoord - vec2(.5));
        float disc = 1.0 - smoothstep(.19, .5, d);
        float shimmer = .82 + .18 * sin(u_time * .8 + v_seed * 31.0);
        outColor = vec4(v_color, disc * shimmer * .76);
      }`;

    function compile(type, source) {
      var shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    }

    var vertexShader = compile(gl.VERTEX_SHADER, vertexSource);
    var fragmentShader = compile(gl.FRAGMENT_SHADER, fragmentSource);
    if (!vertexShader || !fragmentShader) return;
    var program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    var uniforms = {
      resolution: gl.getUniformLocation(program, "u_resolution"),
      progress: gl.getUniformLocation(program, "u_progress"),
      time: gl.getUniformLocation(program, "u_time"),
      dpr: gl.getUniformLocation(program, "u_dpr")
    };
    var buffers = [];
    var count = 0;
    var dpr = 1;
    var qualityStep = 0;
    var startedAt = 0;
    var lastFrame = 0;
    var frameTotal = 0;
    var frameCount = 0;
    var raf = 0;
    var setupToken = 0;
    var disposed = false;

    function deleteBuffers() {
      buffers.forEach(function (buffer) { gl.deleteBuffer(buffer); });
      buffers = [];
    }

    function setupBuffers() {
      setupToken += 1;
      var token = setupToken;
      deleteBuffers();
      if (disposed) return;
      var heroRect = hero.getBoundingClientRect();
      var titleRect = heading.getBoundingClientRect();
      if (heroRect.width < 1 || heroRect.height < 1 || titleRect.width < 1) return;

      var phone = window.matchMedia("(max-width: 640px)").matches;
      var baseDpr = Math.min(window.devicePixelRatio || 1, phone ? 1.08 : 1.42);
      dpr = Math.max(.7, baseDpr * (qualityStep ? .78 : 1));
      var width = Math.max(1, Math.round(heroRect.width * dpr));
      var height = Math.max(1, Math.round(heroRect.height * dpr));
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);

      var sampler = document.createElement("canvas");
      sampler.width = width;
      sampler.height = height;
      var ctx = sampler.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      var computed = window.getComputedStyle(heading);
      var fontSize = parseFloat(computed.fontSize) * dpr;
      var maxWidth = Math.max(60, Math.min(titleRect.width * dpr * .94, width * .92));
      var text = heading.textContent.replace(/\s+/g, " ").trim();
      ctx.font = computed.fontWeight + " " + fontSize + "px " + computed.fontFamily;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      var words = text.split(" ");
      var lines = [];
      var line = "";
      words.forEach(function (word) {
        var next = line ? line + " " + word : word;
        if (line && ctx.measureText(next).width > maxWidth) {
          lines.push(line);
          line = word;
        } else {
          line = next;
        }
      });
      if (line) lines.push(line);
      var cssLineHeight = parseFloat(computed.lineHeight);
      if (!isFinite(cssLineHeight)) cssLineHeight = parseFloat(computed.fontSize) * 1.12;
      var lineHeight = cssLineHeight * dpr;
      var centerY = (titleRect.top - heroRect.top + titleRect.height / 2) * dpr;
      var firstY = centerY - ((lines.length - 1) * lineHeight) / 2;
      lines.forEach(function (textLine, i) {
        ctx.fillText(textLine, width / 2, firstY + i * lineHeight, maxWidth);
      });

      var pixels;
      try { pixels = ctx.getImageData(0, 0, width, height).data; }
      catch (error) { return; }
      var target = [];
      var stride = phone ? 3 : 3;
      for (var y = 0; y < height; y += stride) {
        for (var x = 0; x < width; x += stride) {
          if (pixels[(y * width + x) * 4 + 3] > 90) target.push(x, y);
        }
      }
      if (!target.length || token !== setupToken) return;

      var requestedCount = phone ? 1150 : 2500;
      if (qualityStep) requestedCount = Math.round(requestedCount * .68);
      count = Math.max(120, Math.min(requestedCount, target.length));
      var starts = new Float32Array(count * 2);
      var destinations = new Float32Array(count * 2);
      var seeds = new Float32Array(count);
      var colors = new Float32Array(count * 3);
      var palette = [[.11, .49, .87], [.27, .72, .95], [.61, .82, .98], [.86, .64, .36]];
      for (var i = 0; i < count; i += 1) {
        var targetIndex = Math.floor((i / count) * (target.length / 2)) * 2;
        destinations[i * 2] = target[targetIndex];
        destinations[i * 2 + 1] = target[targetIndex + 1];
        var edge = Math.floor(Math.random() * 4);
        var sx = Math.random() * width;
        var sy = Math.random() * height;
        if (edge === 0) sy = -Math.random() * height * .45;
        if (edge === 1) sx = width + Math.random() * width * .35;
        if (edge === 2) sy = height + Math.random() * height * .35;
        if (edge === 3) sx = -Math.random() * width * .35;
        starts[i * 2] = sx;
        starts[i * 2 + 1] = sy;
        seeds[i] = Math.random();
        var color = palette[Math.floor(Math.random() * palette.length)];
        colors.set(color, i * 3);
      }

      gl.useProgram(program);
      function attribute(name, data, size) {
        var location = gl.getAttribLocation(program, name);
        var buffer = gl.createBuffer();
        buffers.push(buffer);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
      }
      attribute("a_start", starts, 2);
      attribute("a_target", destinations, 2);
      attribute("a_seed", seeds, 1);
      attribute("a_color", colors, 3);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
      canvas.classList.add("is-ready");
      canvas.classList.remove("is-settled");
      startedAt = 0;
      lastFrame = 0;
      frameTotal = 0;
      frameCount = 0;
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(render);
    }

    function render(now) {
      if (disposed || !count) return;
      if (!startedAt) startedAt = now;
      if (lastFrame) {
        frameTotal += now - lastFrame;
        frameCount += 1;
      }
      lastFrame = now;
      if (frameCount >= 42) {
        var average = frameTotal / frameCount;
        if (average > 22 && qualityStep < 2) {
          qualityStep += 1;
          setupBuffers();
          return;
        }
        frameCount = 0;
        frameTotal = 0;
      }

      var elapsed = now - startedAt;
      var progress = clamp(elapsed / 1520, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
      gl.uniform1f(uniforms.progress, progress);
      gl.uniform1f(uniforms.time, elapsed / 1000);
      gl.uniform1f(uniforms.dpr, dpr);
      gl.drawArrays(gl.POINTS, 0, count);

      if (progress < 1) {
        raf = requestAnimationFrame(render);
      } else {
        canvas.classList.add("is-settled");
        raf = 0;
      }
    }

    var resizeTimer = 0;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        if (disposed) return;
        if (canvas.classList.contains("is-settled")) {
          setupBuffers();
        } else {
          setupBuffers();
        }
      }, 180);
    }, { passive: true });

    canvas.addEventListener("webglcontextlost", function (event) {
      event.preventDefault();
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      canvas.classList.remove("is-ready", "is-settled");
    }, false);

    var start = function () {
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(setupBuffers).catch(function () {});
      } else {
        setupBuffers();
      }
    };
    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(function (entries) {
        if (entries.some(function (entry) { return entry.isIntersecting; })) {
          observer.disconnect();
          start();
        }
      }, { threshold: .05 });
      observer.observe(hero);
    } else {
      start();
    }
  }

  function initDraggablePortraits() {
    var photos = document.querySelectorAll("[data-drag-photo]");
    photos.forEach(function (photo) {
      var image = photo.querySelector("img");
      var filterId = photo.getAttribute("data-drag-photo") === "satya" ? "portraitRippleSatya" : "portraitRippleAnvesh";
      var displacement = document.querySelector("#" + filterId + " feDisplacementMap");
      var state = {
        x: 0, y: 0, targetX: 0, targetY: 0,
        vx: 0, vy: 0, pointerX: 0, pointerY: 0,
        lastMove: 0, dragging: false, raf: 0, speed: 0
      };

      function draw(now) {
        state.raf = 0;
        var dt = state.lastMove ? Math.min((now - state.lastMove) / 1000, .034) : 1 / 60;
        state.lastMove = now;
        var stiffness = state.dragging ? 240 : 190;
        var damping = state.dragging ? 22 : 20;
        var ax = (state.targetX - state.x) * stiffness - state.vx * damping;
        var ay = (state.targetY - state.y) * stiffness - state.vy * damping;
        state.vx += ax * dt;
        state.vy += ay * dt;
        state.x += state.vx * dt;
        state.y += state.vy * dt;
        var velocity = Math.sqrt(state.vx * state.vx + state.vy * state.vy);
        state.speed += (velocity - state.speed) * Math.min(1, dt * 9);
        var blur = clamp(state.speed * .0022, 0, 2.8);
        var ripple = clamp(state.speed / 1500, 0, .9);
        var rotateX = clamp(-state.vy * .018, -12, 12);
        var rotateY = clamp(state.vx * .018, -12, 12);
        photo.style.setProperty("--drag-x", state.x.toFixed(2) + "px");
        photo.style.setProperty("--drag-y", state.y.toFixed(2) + "px");
        photo.style.setProperty("--drag-rotate-x", rotateX.toFixed(2) + "deg");
        photo.style.setProperty("--drag-rotate-y", rotateY.toFixed(2) + "deg");
        photo.style.setProperty("--drag-blur", blur.toFixed(2) + "px");
        photo.style.setProperty("--ripple-opacity", ripple.toFixed(2));
        if (displacement) displacement.setAttribute("scale", String(Math.round(clamp(state.speed * .012, 0, 24))));

        var settled = Math.abs(state.x) < .12 && Math.abs(state.y) < .12 && Math.abs(state.vx) < 1.5 && Math.abs(state.vy) < 1.5;
        if (!state.dragging && settled) {
          state.x = 0; state.y = 0; state.vx = 0; state.vy = 0; state.speed *= .65;
          photo.style.setProperty("--drag-x", "0px");
          photo.style.setProperty("--drag-y", "0px");
          photo.style.setProperty("--drag-rotate-x", "0deg");
          photo.style.setProperty("--drag-rotate-y", "0deg");
          photo.style.setProperty("--drag-blur", "0px");
          photo.style.setProperty("--ripple-opacity", "0");
          if (displacement) displacement.setAttribute("scale", "0");
          photo.classList.remove("is-dragging");
          return;
        }
        state.raf = requestAnimationFrame(draw);
      }

      photo.addEventListener("pointerdown", function (event) {
        if (reduced) return;
        state.dragging = true;
        state.pointerX = event.clientX;
        state.pointerY = event.clientY;
        state.targetX = state.x;
        state.targetY = state.y;
        state.lastMove = performance.now();
        photo.classList.add("is-dragging");
        photo.setPointerCapture(event.pointerId);
        if (!state.raf) state.raf = requestAnimationFrame(draw);
      });
      photo.addEventListener("pointermove", function (event) {
        if (!state.dragging) return;
        var rect = photo.getBoundingClientRect();
        state.targetX = clamp(state.x + event.clientX - state.pointerX, -rect.width * .78, rect.width * .78);
        state.targetY = clamp(state.y + event.clientY - state.pointerY, -rect.height * .78, rect.height * .78);
        state.pointerX = event.clientX;
        state.pointerY = event.clientY;
      });
      function release() {
        if (!state.dragging) return;
        state.dragging = false;
        state.targetX = 0;
        state.targetY = 0;
        if (!state.raf) state.raf = requestAnimationFrame(draw);
      }
      photo.addEventListener("pointerup", release);
      photo.addEventListener("pointercancel", release);
      photo.addEventListener("lostpointercapture", release);
      photo.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
          release();
          return;
        }
        var impulse = 190;
        if (event.key === "ArrowLeft") state.vx -= impulse;
        else if (event.key === "ArrowRight") state.vx += impulse;
        else if (event.key === "ArrowUp") state.vy -= impulse;
        else if (event.key === "ArrowDown") state.vy += impulse;
        else return;
        event.preventDefault();
        state.vx = clamp(state.vx, -720, 720);
        state.vy = clamp(state.vy, -720, 720);
        if (!state.raf) state.raf = requestAnimationFrame(draw);
      });
    });
  }

  function initWeightedPointer() {
    var follower = document.querySelector(".weighted-pointer");
    if (!follower || reduced) return;
    var targetX = -60, targetY = -60, x = -60, y = -60, vx = 0, vy = 0;
    var lastTime = 0, raf = 0, hideTimer = 0, active = false, pressed = false;

    function frame(now) {
      raf = 0;
      var dt = lastTime ? Math.min((now - lastTime) / 1000, .034) : 1 / 60;
      lastTime = now;
      var ax = (targetX - x) * 230 - vx * 27;
      var ay = (targetY - y) * 230 - vy * 27;
      vx += ax * dt; vy += ay * dt;
      x += vx * dt; y += vy * dt;
      follower.style.transform = "translate3d(" + (x - 13.5).toFixed(2) + "px," + (y - 13.5).toFixed(2) + "px,0) rotate(" + clamp(vx * .035, -9, 9).toFixed(2) + "deg) scale(" + (pressed ? 1.12 : 1) + ")";
      if (active || Math.abs(vx) + Math.abs(vy) > .2) raf = requestAnimationFrame(frame);
    }
    function wake() { if (!raf) raf = requestAnimationFrame(frame); }

    document.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch" && !pressed) return;
      targetX = event.clientX; targetY = event.clientY;
      active = true;
      follower.classList.add("is-visible");
      window.clearTimeout(hideTimer);
      wake();
    }, { passive: true });
    document.addEventListener("pointerdown", function (event) {
      pressed = true;
      targetX = event.clientX; targetY = event.clientY;
      follower.classList.add("is-visible", "is-pressed");
      active = true;
      wake();
    }, { passive: true });
    document.addEventListener("pointerup", function () {
      pressed = false;
      follower.classList.remove("is-pressed");
      if (window.matchMedia("(pointer: coarse)").matches) {
        active = false;
        hideTimer = window.setTimeout(function () { follower.classList.remove("is-visible"); }, 460);
      }
      wake();
    }, { passive: true });
    window.addEventListener("blur", function () {
      active = false;
      follower.classList.remove("is-visible", "is-pressed");
    });
  }

  function initScrollScenes() {
    var tracks = Array.prototype.slice.call(document.querySelectorAll("[data-scroll-scene]"));
    if (!tracks.length || reduced) return;
    var ticking = false;
    var pageHeight = 1;

    function update() {
      ticking = false;
      var doc = document.documentElement;
      pageHeight = Math.max(1, doc.scrollHeight - window.innerHeight);
      var wholeProgress = clamp((window.scrollY || doc.scrollTop) / pageHeight, 0, 1);
      var shift = wholeProgress < .52 ? wholeProgress / .52 * 82 : 82 + (wholeProgress - .52) / .48 * 112;
      document.body.style.setProperty("--ambient-shift", shift.toFixed(1) + "deg");

      tracks.forEach(function (track) {
        var pin = track.querySelector(".journey-pin");
        if (!pin) return;
        var rect = track.getBoundingClientRect();
        var travel = Math.max(1, track.offsetHeight - pin.offsetHeight);
        var stickyTop = parseFloat(window.getComputedStyle(pin).top) || 0;
        var progress = clamp((stickyTop - rect.top) / travel, 0, 1);
        track.style.setProperty("--scene-progress", progress.toFixed(4));
        pin.style.setProperty("--scene-progress", progress.toFixed(4));

        if (track.getAttribute("data-scroll-scene") === "assembly") {
          var split = easeInOut((progress - .16) / .27) * (1 - easeInOut((progress - .73) / .25));
          var splitScale = window.innerWidth <= 640 ? .48 : (window.innerWidth <= 900 ? .72 : 1);
          track.querySelectorAll("[data-receipt-piece]").forEach(function (piece) {
            var dx = parseFloat(piece.getAttribute("data-split-x")) || 0;
            var dy = parseFloat(piece.getAttribute("data-split-y")) || 0;
            var rotation = parseFloat(piece.getAttribute("data-split-rotate")) || 0;
            piece.style.setProperty("--piece-x", (dx * split * splitScale).toFixed(1) + "px");
            piece.style.setProperty("--piece-y", (dy * split * splitScale).toFixed(1) + "px");
            piece.style.setProperty("--piece-z", (42 * split).toFixed(1) + "px");
            piece.style.setProperty("--piece-turn", (rotation * split).toFixed(2) + "deg");
          });
          var receipt = track.querySelector(".campaign-receipt");
          if (receipt) receipt.style.setProperty("--receipt-tilt", (-5 + progress * 8).toFixed(2) + "deg");
          var orbitOne = track.querySelector(".assembly-orbit--one");
          var orbitTwo = track.querySelector(".assembly-orbit--two");
          if (orbitOne) orbitOne.style.setProperty("--orbit-turn", (progress * 18).toFixed(1) + "deg");
          if (orbitTwo) orbitTwo.style.setProperty("--orbit-turn", (progress * -24).toFixed(1) + "deg");
        } else if (track.getAttribute("data-scroll-scene") === "allocation") {
          var ticket = track.querySelector(".allocation-ticket");
          if (ticket) {
            ticket.style.setProperty("--allocation-tilt", (-4 + progress * 8).toFixed(2) + "deg");
            ticket.style.setProperty("--allocation-lift", (Math.sin(progress * Math.PI) * -12).toFixed(1) + "px");
          }
          track.querySelectorAll(".allocation-ring").forEach(function (ring, i) {
            ring.style.setProperty("--orbit-turn", (progress * (i ? -20 : 24)).toFixed(1) + "deg");
          });
        }
      });
    }

    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate, { passive: true });
    window.addEventListener("orientationchange", requestUpdate, { passive: true });
    requestUpdate();
  }

  function initBudgetPlay() {
    var slider = document.getElementById("budgetMix");
    if (!slider) return;
    var searchOutput = document.getElementById("searchShare");
    var socialOutput = document.getElementById("socialShare");
    var searchBar = document.getElementById("searchBar");
    var socialBar = document.getElementById("socialBar");
    var result = document.getElementById("mixResult");

    function update() {
      var search = clamp(parseInt(slider.value, 10) || 0, 0, 100);
      var social = 100 - search;
      if (searchOutput) searchOutput.textContent = search + "%";
      if (socialOutput) socialOutput.textContent = social + "%";
      if (searchBar) searchBar.style.setProperty("--share", search + "%");
      if (socialBar) socialBar.style.setProperty("--share", social + "%");
      if (result) result.textContent = search + "% Search · " + social + "% Social";
      document.documentElement.dataset.searchShare = String(search);
    }
    slider.addEventListener("input", update);
    update();
  }

  function initChoiceReceipt() {
    var receipt = document.getElementById("choiceReceipt");
    if (!receipt) return;
    var output = receipt.querySelector("[data-choice-result]");
    document.addEventListener("click", function (event) {
      var choice = event.target.closest("[data-journey-choice]");
      if (!choice || !output) return;
      var name = choice.getAttribute("data-journey-choice") || "Your next step";
      var search = document.documentElement.dataset.searchShare;
      output.textContent = name + (search ? " · " + search + "% Search / " + (100 - Number(search)) + "% Social" : "");
      receipt.hidden = false;
      receipt.classList.remove("is-active");
      requestAnimationFrame(function () { receipt.classList.add("is-active"); });
    });
  }
})();
