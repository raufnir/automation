/* Rauf — portfolio interactions.
   Everything here degrades to a fully readable static page if JS is off. */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------
     1. Scroll progress rail
     --------------------------------------------------------------- */
  var bar = document.querySelector('.progress');
  if (bar) {
    var ticking = false;
    var setProgress = function () {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      var p = max > 0 ? h.scrollTop / max : 0;
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      ticking = false;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { window.requestAnimationFrame(setProgress); ticking = true; }
    }, { passive: true });
    setProgress();
  }

  /* ---------------------------------------------------------------
     2. Reveal on scroll — opacity + transform only, so no layout thrash
     --------------------------------------------------------------- */
  var targets = [].slice.call(document.querySelectorAll('.rv'));
  if (!('IntersectionObserver' in window) || reduced) {
    targets.forEach(function (el) { el.classList.add('rv-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        var group = el.parentElement ? [].slice.call(el.parentElement.children).filter(function (c) {
          return c.classList && c.classList.contains('rv');
        }) : [];
        var i = group.indexOf(el);
        el.style.setProperty('--d', (i > 0 ? Math.min(i, 6) * 70 : 0) + 'ms');
        el.classList.add('rv-in');
        io.unobserve(el);
      });
    }, { rootMargin: '240px 0px -6% 0px', threshold: 0.06 });
    targets.forEach(function (el) { io.observe(el); });

    /* Safety sweep. A very fast scroll can outrun observer delivery, and a
       .rv element that never gets its class stays at opacity 0 — invisible
       content, which is far worse than a missed animation. After scrolling
       settles, reveal anything at or above the fold that the observer missed. */
    var sweepTimer = null;
    var sweep = function () {
      var vh = window.innerHeight;
      targets.forEach(function (el) {
        if (el.classList.contains('rv-in')) return;
        if (el.getBoundingClientRect().top < vh) {
          el.style.setProperty('--d', '0ms');
          el.classList.add('rv-in');
          io.unobserve(el);
        }
      });
    };
    window.addEventListener('scroll', function () {
      window.clearTimeout(sweepTimer);
      sweepTimer = window.setTimeout(sweep, 140);
    }, { passive: true });
    window.addEventListener('load', sweep);
  }

  /* ---------------------------------------------------------------
     3. Count-up on the stat rail
     --------------------------------------------------------------- */
  var counters = [].slice.call(document.querySelectorAll('[data-count]'));
  /* The true figure ships in the HTML so the rail still reads correctly with
     scripting off. Zero it here, before the observer fires, so the count-up
     starts from nothing exactly as it did when 0 was hard-coded in markup. */
  counters.forEach(function (el) { el.textContent = '0'; });
  var runCount = function (el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var dec = (el.getAttribute('data-dec') | 0);
    var suffix = el.getAttribute('data-suffix') || '';
    if (reduced) { el.textContent = target.toFixed(dec) + suffix; return; }
    var dur = 1100, t0 = null;
    var step = function (ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(dec) + suffix;
      if (p < 1) window.requestAnimationFrame(step);
      else el.textContent = target.toFixed(dec) + suffix;
    };
    window.requestAnimationFrame(step);
  };
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(runCount);
  }

  /* ---------------------------------------------------------------
     4. Scroll-spy for the side nav
     --------------------------------------------------------------- */
  var links = [].slice.call(document.querySelectorAll('.sidenav a[href^="#"]'));
  var sections = links.map(function (a) { return document.querySelector(a.getAttribute('href')); }).filter(Boolean);
  if (sections.length && 'IntersectionObserver' in window) {
    var current = null;
    var sio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        if (current === e.target.id) return;
        current = e.target.id;
        links.forEach(function (a) {
          a.classList.toggle('on', a.getAttribute('href') === '#' + current);
        });
      });
    }, { rootMargin: '-14% 0px -70% 0px', threshold: 0 });
    sections.forEach(function (s) { sio.observe(s); });
  }

  /* ---------------------------------------------------------------
     5. Lightbox for the workflow screenshots
     --------------------------------------------------------------- */
  var lb = document.querySelector('.lb');
  if (lb) {
    var lbImg = lb.querySelector('img');
    var lbCap = lb.querySelector('figcaption');
    var lastFocus = null;

    var open = function (src, alt, cap) {
      lastFocus = document.activeElement;
      lbImg.src = src; lbImg.alt = alt || '';
      lbCap.textContent = cap || '';
      lb.classList.add('open');
      document.body.style.overflow = 'hidden';
      window.requestAnimationFrame(function () { lb.classList.add('show'); });
      lb.querySelector('.lb-x').focus();
    };
    var close = function () {
      lb.classList.remove('show');
      var done = function () {
        lb.classList.remove('open');
        lbImg.removeAttribute('src');
        document.body.style.overflow = '';
        if (lastFocus) lastFocus.focus();
      };
      if (reduced) done(); else window.setTimeout(done, 300);
    };

    document.addEventListener('click', function (ev) {
      var shot = ev.target.closest ? ev.target.closest('.shot') : null;
      if (shot) {
        var img = shot.querySelector('img');
        var fig = shot.closest('figure');
        var cap = fig ? fig.querySelector('figcaption') : null;
        if (img) open(img.getAttribute('data-full') || img.src, img.alt, cap ? cap.textContent : '');
        return;
      }
      if (ev.target === lb || (ev.target.classList && ev.target.classList.contains('lb-x'))) close();
    });
    document.addEventListener('keydown', function (ev) {
      if (!lb.classList.contains('open')) return;
      if (ev.key === 'Escape') { close(); return; }
      /* Trap. The dialog holds exactly one focusable control, so Tab and
         Shift+Tab both resolve to the same place — keeping focus inside
         instead of letting it walk into the page behind the overlay. */
      if (ev.key === 'Tab') { ev.preventDefault(); lb.querySelector('.lb-x').focus(); }
    });
  }

  /* ---------------------------------------------------------------
     6. Hero lattice — a slow node graph, on-theme and cheap to draw.
        Pauses when off-screen and when the tab is hidden.
     --------------------------------------------------------------- */
  var cv = document.getElementById('lattice');
  if (cv && !reduced) {
    var ctx = cv.getContext('2d');
    var nodes = [], raf = null, running = false, dpr = 1, W = 0, H = 0;

    var resize = function () {
      var host = cv.parentElement;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = host.clientWidth; H = host.clientHeight;
      cv.width = Math.floor(W * dpr); cv.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };

    var seed = function () {
      var density = Math.max(16, Math.min(46, Math.round((W * H) / 26000)));
      nodes = [];
      for (var i = 0; i < density; i++) {
        nodes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.13,
          vy: (Math.random() - 0.5) * 0.13,
          r: Math.random() * 1.5 + 0.9
        });
      }
    };

    var LINK = 168;
    var draw = function () {
      ctx.clearRect(0, 0, W, H);
      var i, j, a, b, dx, dy, d;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        a.x += a.vx; a.y += a.vy;
        if (a.x < -20) a.x = W + 20; else if (a.x > W + 20) a.x = -20;
        if (a.y < -20) a.y = H + 20; else if (a.y > H + 20) a.y = -20;
      }
      ctx.lineWidth = 1;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        for (j = i + 1; j < nodes.length; j++) {
          b = nodes[j];
          dx = a.x - b.x; dy = a.y - b.y;
          d = Math.sqrt(dx * dx + dy * dy);
          if (d < LINK) {
            ctx.strokeStyle = 'rgba(217,142,50,' + (0.16 * (1 - d / LINK)).toFixed(3) + ')';
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        ctx.fillStyle = 'rgba(237,184,104,0.34)';
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
      }
      raf = window.requestAnimationFrame(draw);
    };

    var start = function () { if (!running) { running = true; draw(); } };
    var stop = function () { running = false; if (raf) window.cancelAnimationFrame(raf); raf = null; };

    resize();
    var rt = null;
    window.addEventListener('resize', function () {
      window.clearTimeout(rt); rt = window.setTimeout(resize, 180);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { e.isIntersecting ? start() : stop(); });
      }, { threshold: 0 }).observe(cv);
    } else { start(); }
  }

  /* ---------------------------------------------------------------
     8. Sticky bar — reveal once the hero has gone past.
        Deliberately not "hide on scroll down": on a page this long the
        reader is almost always scrolling down, and a bar that keeps
        leaving is worse than one that is simply always there.
     --------------------------------------------------------------- */
  var bar2 = document.getElementById('topbar');
  var hero = document.querySelector('.hero');
  if (bar2 && hero) {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { bar2.classList.toggle('up', !e.isIntersecting); });
      }, { rootMargin: '-72% 0px 0px 0px', threshold: 0 }).observe(hero);
    } else {
      bar2.classList.add('up');
    }
  }

  /* ---------------------------------------------------------------
     9. Mobile contents — collapse again after a jump, so the reader
        lands on the section rather than on a list covering it.
     --------------------------------------------------------------- */
  var mob = document.querySelector('.mobnav');
  if (mob) {
    mob.addEventListener('click', function (ev) {
      var a = ev.target.closest ? ev.target.closest('a[href^="#"]') : null;
      if (a) mob.removeAttribute('open');
    });
  }

  /* ---------------------------------------------------------------
     7. Stamp the build date so the page never claims stale freshness
     --------------------------------------------------------------- */
  var y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();

  /* ---------------------------------------------------------------
     10. Selected builds reel
         The track is animated in CSS with a single -50% translate, which
         only loops seamlessly if the card set appears exactly twice. The
         clone is made here rather than in the markup so the source stays
         one set, and so a no-JS visitor gets a plain scrollable rail
         instead of a track that translates half of itself off-screen.

         Everything below is transform- or scroll-based. Nothing measures
         layout on a timer and nothing runs per-frame.
     --------------------------------------------------------------- */
  var reel = document.querySelector('[data-reel]');
  if (reel) {
    var track = reel.querySelector('[data-reel-track]');
    var view = reel.querySelector('.reel-view');
    var cards = track ? [].slice.call(track.children) : [];

    if (track && view && cards.length && !reduced) {
      /* One clone of the set, hidden from assistive tech and from Tab order,
         so the reel reads as six builds rather than twelve. */
      cards.forEach(function (card) {
        var copy = card.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        [].slice.call(copy.querySelectorAll('a,button')).forEach(function (el) {
          el.setAttribute('tabindex', '-1');
        });
        track.appendChild(copy);
      });
      reel.classList.add('is-live');

      /* Any deliberate interaction hands control to the reader. The CSS
         pauses on :hover and :focus-within already; this covers pointer
         drag, wheel and touch, where the pointer may leave the element
         mid-gesture. Control returns after a idle beat. */
      var idle = null;
      var hold = function () {
        reel.classList.add('is-manual');
        window.clearTimeout(idle);
        idle = window.setTimeout(function () {
          reel.classList.remove('is-manual');
        }, 3200);
      };
      ['pointerdown', 'wheel', 'touchstart', 'scroll'].forEach(function (ev) {
        view.addEventListener(ev, hold, { passive: true });
      });

      /* Pointer drag to pan. Native overflow already gives touch and
         trackpad panning; this adds click-and-drag for a mouse. */
      var down = false, startX = 0, startL = 0, moved = false;
      view.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'touch') return;
        down = true; moved = false;
        startX = e.clientX; startL = view.scrollLeft;
      });
      view.addEventListener('pointermove', function (e) {
        if (!down) return;
        var dx = e.clientX - startX;
        if (Math.abs(dx) > 3) {
          moved = true;
          if (view.setPointerCapture && e.pointerId != null) {
            try { view.setPointerCapture(e.pointerId); } catch (err) {}
          }
        }
        view.scrollLeft = startL - dx;
      });
      var release = function () { down = false; };
      view.addEventListener('pointerup', function (e) {
        /* Suppress the click that ends a real drag, so panning the rail
           never navigates to a case study by accident. */
        if (moved) {
          var kill = function (ev) { ev.preventDefault(); ev.stopPropagation(); };
          view.addEventListener('click', kill, { capture: true, once: true });
          window.setTimeout(function () {
            view.removeEventListener('click', kill, true);
          }, 0);
        }
        release();
      });
      view.addEventListener('pointercancel', release);
      view.addEventListener('pointerleave', release);
    }
  }

  /* ---------------------------------------------------------------
     11. System-in-focus architecture nodes
         Progressive disclosure, one stage open at a time. With JS off the
         detail panels stay hidden and the stage list still reads in order;
         each panel's text is also on the case study page.
     --------------------------------------------------------------- */
  var archNodes = [].slice.call(document.querySelectorAll('.arch-node'));
  if (archNodes.length) {
    var closeAll = function (except) {
      archNodes.forEach(function (btn) {
        if (btn === except) return;
        btn.setAttribute('aria-expanded', 'false');
        var p = document.getElementById(btn.getAttribute('aria-controls'));
        if (p) p.hidden = true;
      });
    };
    archNodes.forEach(function (btn) {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (!panel) return;
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') === 'true';
        closeAll(btn);
        btn.setAttribute('aria-expanded', open ? 'false' : 'true');
        panel.hidden = open;
      });
    });
    /* Open the decisive stage by default so the section is never a row of
       closed doors. Stage 02 is where the order is actually judged. */
    var first = archNodes[1] || archNodes[0];
    if (first) {
      var fp = document.getElementById(first.getAttribute('aria-controls'));
      if (fp) { first.setAttribute('aria-expanded', 'true'); fp.hidden = false; }
    }
  }

})();
