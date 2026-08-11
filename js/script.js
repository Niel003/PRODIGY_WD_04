/* =========================================================================
   AI_Dev_Core — Interactivity
   - Three.js interactive 3D particle sphere (mouse-reactive)
   - Scroll-spy navigation
   - Mobile menu toggle
   - Scroll reveal animations (IntersectionObserver)
   - Magnetic buttons
   - 3D tilt on project cards + holographic profile card
   - Project category filter
   - Terminal modal overlay
   - Contact form with validation + Supabase submission
   ========================================================================= */

import * as THREE from "three";
import { createClient } from "@supabase/supabase-js";


const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

(function () {
  "use strict";

  /* =======================================================================
     1. THREE.JS — Interactive particle sphere in hero
     ======================================================================= */
  var hero3d = document.getElementById("hero3d");
  if (hero3d) {
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(
      60,
      hero3d.clientWidth / hero3d.clientHeight,
      0.1,
      1000
    );
    camera.position.z = 5;

    var renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
    });
    renderer.setSize(hero3d.clientWidth, hero3d.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    hero3d.appendChild(renderer.domElement);

    // --- Particle sphere ---
    var particleCount = 1200;
    var geometry = new THREE.BufferGeometry();
    var positions = new Float32Array(particleCount * 3);
    var colors = new Float32Array(particleCount * 3);
    var sphereRadius = 2;

    var cyan = new THREE.Color(0x06b6d4);
    var glow = new THREE.Color(0x00f0ff);
    var purple = new THREE.Color(0xa855f7);

    for (var i = 0; i < particleCount; i++) {
      var phi = Math.acos(-1 + (2 * i) / particleCount);
      var theta = Math.sqrt(particleCount * Math.PI) * phi;
      var r = sphereRadius * (0.9 + Math.random() * 0.15);

      positions[i * 3] = r * Math.cos(theta) * Math.sin(phi);
      positions[i * 3 + 1] = r * Math.sin(theta) * Math.sin(phi);
      positions[i * 3 + 2] = r * Math.cos(phi);

      var t = i / particleCount;
      var c = t < 0.5
        ? cyan.clone().lerp(glow, t * 2)
        : glow.clone().lerp(purple, (t - 0.5) * 2);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    var material = new THREE.PointsMaterial({
      size: 0.035,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    var sphere = new THREE.Points(geometry, material);
    scene.add(sphere);

    // --- Inner wireframe dodecahedron ---
    var dodecaGeo = new THREE.DodecahedronGeometry(1.2, 0);
    var wireMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      wireframe: true,
      transparent: true,
      opacity: 0.15,
    });
    var dodeca = new THREE.Mesh(dodecaGeo, wireMat);
    scene.add(dodeca);

    // --- Connecting lines (neural network effect) ---
    var lineCount = 80;
    var lineGeo = new THREE.BufferGeometry();
    var linePositions = new Float32Array(lineCount * 6);
    for (var j = 0; j < lineCount; j++) {
      var a = Math.floor(Math.random() * particleCount);
      var b = Math.floor(Math.random() * particleCount);
      linePositions[j * 6] = positions[a * 3];
      linePositions[j * 6 + 1] = positions[a * 3 + 1];
      linePositions[j * 6 + 2] = positions[a * 3 + 2];
      linePositions[j * 6 + 3] = positions[b * 3];
      linePositions[j * 6 + 4] = positions[b * 3 + 1];
      linePositions[j * 6 + 5] = positions[b * 3 + 2];
    }
    lineGeo.setAttribute("position", new THREE.BufferAttribute(linePositions, 3));
    var lineMat = new THREE.LineBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.1,
    });
    var neuralLines = new THREE.LineSegments(lineGeo, lineMat);
    scene.add(neuralLines);

    // --- Mouse tracking ---
    var mouseX = 0;
    var mouseY = 0;
    var targetX = 0;
    var targetY = 0;

    window.addEventListener("mousemove", function (e) {
      mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
      targetX = mouseX * 0.5;
      targetY = mouseY * 0.5;
    });

    // --- Resize ---
    function resize3d() {
      if (!hero3d) return;
      var w = hero3d.clientWidth;
      var h = hero3d.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener("resize", resize3d);

    // --- Animation loop ---
    var clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      var elapsed = clock.getElapsedTime();

      sphere.rotation.y += 0.0015;
      sphere.rotation.x += 0.0008;
      dodeca.rotation.y -= 0.003;
      dodeca.rotation.x += 0.002;
      neuralLines.rotation.y = sphere.rotation.y;
      neuralLines.rotation.x = sphere.rotation.x;

      // Mouse attraction — subtle orbital offset
      sphere.position.x += (targetX - sphere.position.x) * 0.03;
      sphere.position.y += (targetY - sphere.position.y) * 0.03;
      dodeca.position.copy(sphere.position);
      neuralLines.position.copy(sphere.position);

      // Pulse the dodecahedron
      var pulse = 1 + Math.sin(elapsed * 2) * 0.05;
      dodeca.scale.setScalar(pulse);

      renderer.render(scene, camera);
    }
    animate();
  }

  /* =======================================================================
     2. NAVBAR — scroll detection + mobile menu
     ======================================================================= */
  var navbar = document.querySelector(".navbar");
  var menuToggle = document.querySelector(".menu-toggle");
  var navLinks = document.querySelector(".nav-links");
  var navLinkEls = document.querySelectorAll(".nav-link");
  var sections = document.querySelectorAll("section[id], header[id]");

  if (navbar) {
    var onScroll = function () {
      navbar.classList.toggle("scrolled", window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  if (menuToggle && navLinks) {
    var setMenu = function (open) {
      menuToggle.classList.toggle("active", open);
      navLinks.classList.toggle("active", open);
      menuToggle.setAttribute("aria-expanded", String(open));
    };

    menuToggle.addEventListener("click", function () {
      setMenu(!menuToggle.classList.contains("active"));
    });

    navLinks.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () { setMenu(false); });
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 860) setMenu(false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setMenu(false);
    });
  }

  /* =======================================================================
     3. SCROLL-SPY — active nav link
     ======================================================================= */
  if (sections.length && navLinkEls.length) {
    var spyObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var id = entry.target.getAttribute("id");
            navLinkEls.forEach(function (link) {
              link.classList.toggle(
                "active",
                link.getAttribute("href") === "#" + id
              );
            });
          }
        });
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    sections.forEach(function (sec) { spyObserver.observe(sec); });
  }

  /* =======================================================================
     4. SCROLL REVEAL — IntersectionObserver
     ======================================================================= */
  var revealEls = document.querySelectorAll(".reveal");
  if (revealEls.length) {
    var revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -60px 0px" }
    );
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  }

  /* =======================================================================
     5. MAGNETIC BUTTONS
     ======================================================================= */
  var magnetics = document.querySelectorAll(".magnetic");
  magnetics.forEach(function (btn) {
    btn.style.willChange = "transform";
    btn.addEventListener("mousemove", function (e) {
      var rect = btn.getBoundingClientRect();
      var x = e.clientX - rect.left - rect.width / 2;
      var y = e.clientY - rect.top - rect.height / 2;
      btn.style.transform = "translate(" + x * 0.25 + "px, " + y * 0.25 + "px)";
    });
    btn.addEventListener("mouseleave", function () {
      btn.style.transform = "translate(0, 0)";
    });
  });

  /* =======================================================================
     6. 3D TILT — holographic profile card
     ======================================================================= */
  var holoCard = document.getElementById("holoCard");
  if (holoCard) {
    var cardRect = null;
    holoCard.addEventListener("mousemove", function (e) {
      if (!cardRect) cardRect = holoCard.getBoundingClientRect();
      var x = e.clientX - cardRect.left;
      var y = e.clientY - cardRect.top;
      var cx = cardRect.width / 2;
      var cy = cardRect.height / 2;
      var rx = ((y - cy) / cy) * -10;
      var ry = ((x - cx) / cx) * 10;
      holoCard.style.transform =
        "perspective(1200px) rotateX(" + rx + "deg) rotateY(" + ry + "deg)";
    });
    holoCard.addEventListener("mouseenter", function () {
      cardRect = holoCard.getBoundingClientRect();
    });
    holoCard.addEventListener("mouseleave", function () {
      holoCard.style.transform = "perspective(1200px) rotateX(0) rotateY(0)";
      cardRect = null;
    });
  }

  /* =======================================================================
     7. 3D TILT — project cards
     ======================================================================= */
  var tiltCards = document.querySelectorAll("[data-tilt]");
  tiltCards.forEach(function (card) {
    var rect = null;
    card.addEventListener("mousemove", function (e) {
      if (!rect) rect = card.getBoundingClientRect();
      var x = e.clientX - rect.left;
      var y = e.clientY - rect.top;
      var cx = rect.width / 2;
      var cy = rect.height / 2;
      var rx = ((y - cy) / cy) * -6;
      var ry = ((x - cx) / cx) * 6;
      card.style.transform =
        "perspective(1000px) rotateX(" + rx + "deg) rotateY(" + ry + "deg) translateY(-6px)";
    });
    card.addEventListener("mouseenter", function () {
      rect = card.getBoundingClientRect();
    });
    card.addEventListener("mouseleave", function () {
      card.style.transform = "perspective(1000px) rotateX(0) rotateY(0)";
      rect = null;
    });
  });

  /* =======================================================================
     8. PROJECT FILTER
     ======================================================================= */
  var filterBtns = document.querySelectorAll(".filter-btn");
  var projectCards = document.querySelectorAll(".project-card");

  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      filterBtns.forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");

      var filter = btn.getAttribute("data-filter");
      projectCards.forEach(function (card) {
        var cat = card.getAttribute("data-category");
        var show = filter === "all" || cat === filter;
        card.classList.toggle("hidden", !show);
      });
    });
  });

  /* =======================================================================
     9. TERMINAL MODAL — Read Full Log
     ======================================================================= */
  var modal = document.getElementById("storyModal");
  var openBtn = document.getElementById("openStoryBtn");
  var closeBtn = document.getElementById("closeStoryBtn");

  if (modal && openBtn) {
    var openModal = function () {
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    };
    var closeModal = function () {
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    };

    openBtn.addEventListener("click", openModal);
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeModal();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modal.classList.contains("open")) closeModal();
    });
  }

  /* =======================================================================
     10. CONTACT FORM — validation + Supabase submission
     ======================================================================= */
  var form = document.getElementById("contactForm");
  var submitBtn = document.getElementById("submitBtn");
  var feedback = document.getElementById("formFeedback");

  if (form) {
    var showError = function (fieldId, msg) {
      var field = document.getElementById(fieldId).closest(".form-field");
      field.classList.add("error");
      var errEl = field.querySelector(".field-error");
      if (errEl) errEl.textContent = msg;
    };

    var clearError = function (fieldId) {
      var field = document.getElementById(fieldId).closest(".form-field");
      field.classList.remove("error");
    };

    var validateEmail = function (email) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    };

    ["name", "email", "message"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", function () { clearError(id); });
      }
    });

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      feedback.classList.remove("show", "success", "error");
      feedback.textContent = "";

      var name = document.getElementById("name").value.trim();
      var email = document.getElementById("email").value.trim();
      var message = document.getElementById("message").value.trim();
      var hasError = false;

      if (!name) { showError("name", "// ERR: name required"); hasError = true; }
      if (!email) { showError("email", "// ERR: email required"); hasError = true; }
      else if (!validateEmail(email)) { showError("email", "// ERR: invalid email format"); hasError = true; }
      if (!message) { showError("message", "// ERR: payload empty"); hasError = true; }

      if (hasError) return;

      submitBtn.classList.add("loading");
      submitBtn.disabled = true;

      try {
        var { error: insertError } = await supabase
          .from("contact_submissions")
          .insert({ name: name, email: email, message: message });

        if (insertError) throw insertError;

        feedback.textContent = "// ACK: message transmitted successfully";
        feedback.classList.add("show", "success");
        form.reset();
      } catch (err) {
        feedback.textContent = "// ERR: transmission failed. retry...";
        feedback.classList.add("show", "error");
      } finally {
        submitBtn.classList.remove("loading");
        submitBtn.disabled = false;
      }
    });
  }

  /* =======================================================================
     11. FOOTER YEAR
     ======================================================================= */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
