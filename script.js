(function () {
  var cv = document.getElementById('snow');
  if (!cv || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) { if (cv) cv.hidden = true; return; }
  var ctx = cv.getContext('2d');
  var track = document.getElementById('track');
  var w = 0, h = 0, dpr = 1, flakes = [], last = 0, t = 0, run = true;
  var STEP = 6, CAP = 16, RATE = 28, cols = 0, pile = new Float32Array(0);

  function make(first) {
    var z = Math.random();
    return {
      x: Math.random() * w,
      y: first ? Math.random() * h : -10,
      r: 0.8 + z * z * 2.6,
      v: 22 + z * 70,
      s: 0.4 + Math.random() * 1.2,
      p: Math.random() * 6.28,
      a: 0.35 + z * 0.55
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(Math.min(220, Math.max(70, (w * h) / 9000)));
    flakes.length = 0;
    cols = Math.ceil(w / STEP) + 1;
    pile = new Float32Array(cols);
    for (var q = 0; q < cols; q++) pile[q] = 0;
    for (var i = 0; i < n; i++) flakes.push(make(true));
  }

  function frame(ts) {
    if (!run) return;
    var dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016);
    last = ts; t += dt;
    var page = track ? track.scrollLeft / Math.max(1, track.clientWidth) : 0;
    var k = Math.max(0, Math.min(1, page - 1));
    var c = Math.round(255 - 127 * k);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgb(' + c + ',' + c + ',' + c + ')';
    for (var r = 1; r < cols - 1; r++) {
      var avg = (pile[r - 1] + pile[r + 1]) / 2;
      var ex = pile[r] - avg;
      if (ex > 0.5) { var mv = ex * 0.4; pile[r] -= mv; pile[r - 1] += mv / 2; pile[r + 1] += mv / 2; }
    }
    ctx.globalAlpha = 0.93;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (var p = 0; p < cols; p++) ctx.lineTo(p * STEP, h - pile[p]);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    var wind = Math.sin(t * 0.25) * 14;
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.v * dt;
      f.x += (Math.sin(t * f.s + f.p) * 14 + wind * (0.3 + f.r / 3)) * dt;
      var col = Math.round(f.x / STEP);
      if (col >= 0 && col < cols && f.y + f.r >= h - pile[col]) {
        for (var d = -3; d <= 3; d++) {
          var cc = col + d;
          if (cc >= 0 && cc < cols && pile[cc] < CAP) pile[cc] += (f.r * RATE / 7) * (1 - Math.abs(d) / 4);
        }
        flakes[i] = make(false);
        continue;
      }
      if (f.y > h + 10) { flakes[i] = make(false); continue; }
      if (f.x < -10) f.x = w + 10; else if (f.x > w + 10) f.x = -10;
      ctx.globalAlpha = f.a;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }

  document.addEventListener('visibilitychange', function () {
    run = !document.hidden;
    if (run) { last = 0; requestAnimationFrame(frame); }
  });
  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
})();

(function () {
  var root = document.documentElement;
  var video = document.getElementById('bgvid');
  var gate = document.getElementById('gate');
  var content = document.getElementById('heroContent');
  var enterBtn = document.getElementById('enterBtn');
  var soundBtn = document.getElementById('soundBtn');

  function label() {
    soundBtn.textContent = video.muted ? 'Sound off' : 'Sound on, 50%';
  }

  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* entrance sound */
  var clickSound = new Audio('click-sound.mp3');
  clickSound.preload = 'auto';

  /* video audio fades in after the entrance sound */
  function fadeIn(wait) {
    video.volume = 0;
    setTimeout(function () {
      var start = Date.now();
      var id = setInterval(function () {
        var k = Math.min(1, (Date.now() - start) / 900);
        video.volume = 0.5 * k;
        if (k === 1) clearInterval(id);
      }, 40);
    }, wait);
  }

  function enter() {
    try {
      var c = clickSound.play();
      if (c && c.catch) c.catch(function () {});
    } catch (e) {}
    try {
      video.currentTime = 0;
      video.muted = false;
      fadeIn(600);
      var p = video.play();
      if (p && p.catch) p.catch(function () { video.muted = true; label(); });
    } catch (e) {}
    enterBtn.disabled = true;
    content.hidden = false;
    label();
    gate.classList.add('opening');
    setTimeout(function () {
      root.classList.remove('locked');
      gate.classList.add('gone');
      gate.setAttribute('aria-hidden', 'true');
      document.getElementById('topLogo').hidden = false;
      document.getElementById('menuWrap').hidden = false;
      document.getElementById('track').scrollTo(0, 0);
    }, still ? 0 : 1100);
  }

  /* the logo casts its shadow away from the cursor */
  gate.addEventListener('pointermove', function (e) {
    gate.style.setProperty('--sx', ((0.5 - e.clientX / window.innerWidth) * 44).toFixed(1) + 'px');
    gate.style.setProperty('--sy', ((0.42 - e.clientY / window.innerHeight) * 44).toFixed(1) + 'px');
  }, { passive: true });

  enterBtn.addEventListener('click', enter);

  var topLogo = document.getElementById('topLogo');
  var logoImg = topLogo.querySelector('img');
  var logoAngle = 0;
  function halfTurn() {
    logoAngle += 90;
    logoImg.style.transform = 'rotate(' + logoAngle + 'deg)';
  }
  topLogo.addEventListener('mouseenter', halfTurn);
  topLogo.addEventListener('focus', halfTurn);

  var hero = document.getElementById('home');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      root.classList.toggle('off-hero', !entries[0].isIntersecting);
    }, { threshold: 0.5 }).observe(hero);
  } else {
    document.getElementById('track').addEventListener('scroll', function () {
      root.classList.toggle('off-hero', document.getElementById('track').scrollLeft > window.innerWidth * 0.5);
    }, { passive: true });
  }

  var menuBtn = document.getElementById('menuBtn');
  var menuList = document.getElementById('menuList');
  var menuLabel = document.getElementById('menuLabel');

  function setMenu(open) {
    menuList.hidden = !open;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuLabel.textContent = open && !root.classList.contains('off-hero') ? 'Close' : 'Menu';
  }

  var menuWrap = document.getElementById('menuWrap');
  menuBtn.addEventListener('click', function () { setMenu(menuList.hidden); });
  menuList.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !menuList.hidden) { setMenu(false); menuBtn.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (!menuList.hidden && !e.target.closest('.menu-wrap')) setMenu(false);
  });

  soundBtn.addEventListener('click', function () {
    video.muted = !video.muted;
    if (!video.muted) video.volume = 0.5;
    label();
  });
})();

(function () {
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('dragstart', function (e) { e.preventDefault(); });
  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase();
    var ctrl = e.ctrlKey || e.metaKey;
    var blocked =
      e.key === 'F12' ||
      (ctrl && e.shiftKey && (k === 'i' || k === 'j' || k === 'c')) ||
      (ctrl && (k === 'u' || k === 's')) ||
      (e.metaKey && e.altKey && (k === 'i' || k === 'j' || k === 'u' || k === 'c'));
    if (blocked) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
})();

(function () {
  var root = document.documentElement;
  var track = document.getElementById('track');
  var pages = track.querySelectorAll('.page');
  var armed = true;
  var last = 0;

  function index() {
    return Math.round(track.scrollLeft / track.clientWidth);
  }

  var dots = document.querySelectorAll('#dots button');
  var raf = 0;
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function mark() {
    var n = index();
    for (var d = 0; d < dots.length; d++) {
      if (d === n) dots[d].setAttribute('aria-current', 'true');
      else dots[d].removeAttribute('aria-current');
    }
  }

  function ease(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function animateTo(i) {
    cancelAnimationFrame(raf);
    var from = track.scrollLeft;
    var to = i * track.clientWidth;
    if (still || from === to) { track.scrollLeft = to; return; }
    var dur = 950;
    var t0 = 0;
    track.style.scrollSnapType = 'none';
    track.style.scrollBehavior = 'auto';
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur);
      track.scrollLeft = from + (to - from) * ease(k);
      if (k < 1) raf = requestAnimationFrame(step);
      else {
        track.style.scrollSnapType = '';
        track.style.scrollBehavior = '';
      }
    }
    raf = requestAnimationFrame(step);
  }

  var SECRET = '/s';
  var secretT = 0;
  var hintEl = null;
  function secret() {
    if (!SECRET) return;
    var now = Date.now();
    if (now - secretT < 3000) {
      var veil = document.createElement('div');
      veil.setAttribute('aria-hidden', 'true');
      veil.style.cssText = 'position:fixed;inset:0;background:#1d1d1d;opacity:0;z-index:100;transition:opacity .6s ease;pointer-events:none';
      document.body.appendChild(veil);
      window.addEventListener('pageshow', function () { veil.remove(); }, { once: true });
      requestAnimationFrame(function () { veil.style.opacity = '1'; });
      setTimeout(function () { location.href = SECRET; }, still ? 0 : 650);
      return;
    }
    secretT = now;
    if (!hintEl) {
      hintEl = document.createElement('div');
      hintEl.setAttribute('aria-hidden', 'true');
      hintEl.textContent = 'Keep scrolling...';
      hintEl.style.cssText = 'position:fixed;left:50%;bottom:60px;transform:translateX(-50%);z-index:45;font-size:13px;color:#fff;mix-blend-mode:difference;pointer-events:none;opacity:0;transition:opacity .4s ease';
      document.body.appendChild(hintEl);
    }
    hintEl.style.opacity = '1';
    setTimeout(function () { if (hintEl) hintEl.style.opacity = '0'; }, 2600);
  }

  function go(step) {
    if (root.classList.contains('locked')) return;
    var cur = Math.round(track.scrollLeft / track.clientWidth);
    if (step > 0 && cur >= pages.length - 1) { secret(); return; }
    animateTo(Math.max(0, Math.min(pages.length - 1, cur + step)));
  }

  for (var d = 0; d < dots.length; d++) {
    (function (n) {
      dots[n].addEventListener('click', function () { animateTo(n); });
    })(d);
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || root.classList.contains('locked')) return;
    var t = document.getElementById(a.getAttribute('href').slice(1));
    for (var n = 0; n < pages.length; n++) {
      if (pages[n] === t) { e.preventDefault(); animateTo(n); return; }
    }
  });

  track.addEventListener('scroll', mark, { passive: true });
  mark();

  track.addEventListener('wheel', function (e) {
    if (root.classList.contains('locked')) return;
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    var pg = e.target.closest && e.target.closest('.page');
    if (pg && pg.scrollHeight > pg.clientHeight + 2 && ((e.deltaY > 0 && pg.scrollTop + pg.clientHeight < pg.scrollHeight - 1) || (e.deltaY < 0 && pg.scrollTop > 0))) return;
    e.preventDefault();
    var now = Date.now();
    if (now - last >= 250) armed = true;
    last = now;
    if (!armed || Math.abs(e.deltaY) < 4) return;
    armed = false;
    go(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });

  var sx = 0, sy = 0;
  track.addEventListener('touchstart', function (e) {
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
  }, { passive: true });
  track.addEventListener('touchend', function (e) {
    var dx = sx - e.changedTouches[0].clientX;
    var dy = sy - e.changedTouches[0].clientY;
    if (Math.abs(dy) > 50 && Math.abs(dy) > Math.abs(dx) * 1.2) go(dy > 0 ? 1 : -1);
  }, { passive: true });

  window.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    var k = e.key;
    if (k === 'ArrowDown' || k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); go(1); }
    else if (k === 'ArrowUp' || k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); go(-1); }
  });
})();

(function () {
  var sec = document.getElementById('numbers');
  var nums = sec.querySelectorAll('b[data-to]');
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var raf = 0;

  function run() {
    cancelAnimationFrame(raf);
    if (still) return;
    var t0 = 0;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / 1500);
      var e = 1 - Math.pow(1 - k, 4);
      for (var i = 0; i < nums.length; i++) {
        var from = +nums[i].getAttribute('data-from');
        var to = +nums[i].getAttribute('data-to');
        nums[i].textContent = Math.round(from + (to - from) * e);
      }
      if (k < 1) raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
  }

  function reset() {
    cancelAnimationFrame(raf);
    for (var i = 0; i < nums.length; i++) nums[i].textContent = nums[i].getAttribute('data-from');
  }

  /* live numbers; if a request fails, the number written in index.html stays */
  function live(name, url, key) {
    var b = sec.querySelector('b[data-live="' + name + '"]');
    if (!b) return;
    fetch(url)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || typeof d[key] !== 'number') return;
        var shown = b.textContent === b.getAttribute('data-to');
        b.setAttribute('data-to', d[key]);
        if (shown) b.textContent = d[key];
      })
      .catch(function () {});
  }
  live('discord', 'https://discord.com/api/v10/invites/htvkytAzGU?with_counts=true', 'approximate_member_count');
  live('github', 'https://api.github.com/users/Shadowniko1', 'followers');

  if ('IntersectionObserver' in window && !still) {
    reset();
    new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) run(); else reset();
    }, { threshold: 0.6 }).observe(sec);
  }
})();

(function () {
  var video = document.getElementById('bgvid');
  var hero = document.getElementById('home');
  var btn = document.getElementById('soundBtn');
  if (!video || !hero || !btn || !('IntersectionObserver' in window)) return;
  var auto = false;
  var user = false;
  function say() { btn.textContent = video.muted ? 'Sound off' : 'Sound on, 50%'; }
  btn.addEventListener('click', function () { user = video.muted; auto = false; });
  new IntersectionObserver(function (entries) {
    if (document.documentElement.classList.contains('locked')) return;
    if (entries[0].isIntersecting) {
      if (auto && !user) { video.muted = false; video.volume = 0.5; say(); }
      auto = false;
    } else if (!video.muted) {
      video.muted = true; auto = true; say();
    }
  }, { threshold: 0.5 }).observe(hero);
})();
