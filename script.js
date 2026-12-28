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
    var c = 255;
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
  var clickSound = new Audio('click-sound.mp3');
  clickSound.preload = 'auto';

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

  gate.addEventListener('pointermove', function (e) {
    gate.style.setProperty('--sx', ((0.5 - e.clientX / window.innerWidth) * 44).toFixed(1) + 'px');
    gate.style.setProperty('--sy', ((0.42 - e.clientY / window.innerHeight) * 44).toFixed(1) + 'px');
  }, { passive: true });

  enterBtn.addEventListener('click', enter);

  var topLogo = document.getElementById('topLogo');
  var drawTimer = 0;
  function redraw() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    clearTimeout(drawTimer);
    topLogo.classList.remove('draw');
    topLogo.getBoundingClientRect();
    topLogo.classList.add('draw');
    drawTimer = setTimeout(function () { topLogo.classList.remove('draw'); }, 2300);
  }
  topLogo.addEventListener('mouseenter', redraw);
  topLogo.addEventListener('focus', redraw);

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
    if (window.secretRadar) window.secretRadar.off();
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
      veil.style.cssText = 'position:fixed;inset:0;background:#121212;opacity:0;z-index:100;transition:opacity .6s ease;pointer-events:none';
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
    if (window.secretRadar && window.secretRadar.scroll(step)) return;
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
    if (!root.classList.contains('trapped') && pg && pg.scrollHeight > pg.clientHeight + 2 && ((e.deltaY > 0 && pg.scrollTop + pg.clientHeight < pg.scrollHeight - 1) || (e.deltaY < 0 && pg.scrollTop > 0))) return;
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

(function () {
  var root = document.documentElement;
  var bar = document.getElementById('secretBar');
  var cv = document.getElementById('radar');
  if (!bar || !cv) return;
  var ctx = cv.getContext('2d');
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAU = Math.PI * 2, TURN = 3200;
  var trapped = false, open = false, found = false;
  var w = 0, h = 0, cx = 0, cy = 0, R = 0, specks = [];
  var mx = null, my = null, raf = 0, t0 = 0, prev = 0, hit = 0;

  function point(e) { mx = e.clientX; my = e.clientY; }
  window.addEventListener('pointermove', point, { passive: true });
  window.addEventListener('pointerdown', point, { passive: true });

  function size() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = cv.clientWidth; h = cv.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = w / 2; cy = h / 2; R = Math.min(w, h) * 0.45;
    specks = [];
    var blobs = [[-1.1, .82, .5, .09], [-.35, .84, .4, .07], [.25, .78, .35, .06], [2.2, .72, .5, .2], [2.6, .5, .4, .25], [1.9, .4, .6, .3]];
    for (var b = 0; b < blobs.length; b++) {
      for (var i = 0; i < 260; i++) {
        var a = blobs[b][0] + (Math.random() + Math.random() - 1) * blobs[b][2];
        var d = blobs[b][1] + (Math.random() + Math.random() - 1) * blobs[b][3];
        specks.push({ a: (a + TAU) % TAU, d: d, s: Math.random() < .15 ? 2.4 : 1.3 });
      }
    }
  }

  function line(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  function ring(r) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke(); }

  function draw(ts) {
    if (!open) return;
    if (!t0) t0 = ts;
    var sweep = ((ts - t0) / TURN * TAU) % TAU;
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, w, h);

    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,.16)';
    for (var x = cx % 34; x < w; x += 34) line(x, 0, x, h);
    for (var y = cy % 34; y < h; y += 34) line(0, y, w, y);

    var far = Math.sqrt(w * w + h * h) / 2;
    if (ctx.createConicGradient) {
      var g = ctx.createConicGradient(sweep, cx, cy);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(.76, 'rgba(255,255,255,0)');
      g.addColorStop(.9, 'rgba(255,255,255,.16)');
      g.addColorStop(1, 'rgba(255,255,255,.95)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
      ctx.globalAlpha = .12;
      ctx.beginPath(); ctx.arc(cx, cy, far, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = '#fff';
    line(cx, cy, cx + Math.cos(sweep) * far, cy + Math.sin(sweep) * far);

    ctx.fillStyle = '#fff';
    for (var i = 0; i < specks.length; i++) {
      var p = specks[i];
      var age = ((sweep - p.a + TAU) % TAU) / TAU;
      ctx.globalAlpha = .08 + .85 * Math.pow(1 - age, 3);
      ctx.fillRect(cx + Math.cos(p.a) * p.d * R, cy + Math.sin(p.a) * p.d * R, p.s, p.s);
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ring(R * .32); ring(R * .64); ring(R * .96); ring(R);
    for (var s = 0; s < 4; s++) {
      var q = s * Math.PI / 4;
      line(cx - Math.cos(q) * R, cy - Math.sin(q) * R, cx + Math.cos(q) * R, cy + Math.sin(q) * R);
    }
    for (var k = 0; k < 72; k++) {
      var u = k * TAU / 72;
      line(cx + Math.cos(u) * R, cy + Math.sin(u) * R, cx + Math.cos(u) * (R + 6), cy + Math.sin(u) * (R + 6));
    }

    if (mx !== null) {
      var box = cv.getBoundingClientRect();
      var tx = mx - box.left, ty = my - box.top;
      var ang = (Math.atan2(ty - cy, tx - cx) + TAU) % TAU;
      var moved = (sweep - prev + TAU) % TAU;
      if (still || (ang - prev + TAU) % TAU <= moved) { found = true; hit = ts; }
      if (found) target(tx, ty, ts);
    }
    prev = sweep;
    raf = requestAnimationFrame(draw);
  }

  function target(x, y, ts) {
    var fresh = Math.max(0, 1 - (ts - hit) / 700);
    var r = 16 + fresh * 22;
    ctx.strokeStyle = '#dd0426'; ctx.fillStyle = '#dd0426';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 5]); line(cx, cy, x, y); ctx.setLineDash([]);
    ctx.lineWidth = 2.5;
    for (var i = 0; i < 4; i++) {
      var dx = i % 2 ? 1 : -1, dy = i < 2 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(x + dx * r, y + dy * (r - 8));
      ctx.lineTo(x + dx * r, y + dy * r);
      ctx.lineTo(x + dx * (r - 8), y + dy * r);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(x, y, 3 + fresh * 4, 0, TAU); ctx.fill();
    var text = 'found you  ' + Math.round(x) + ' : ' + Math.round(y);
    ctx.font = '13px monospace';
    var tw = ctx.measureText(text).width;
    var lx = x + r + 10 + tw > w ? x - r - 10 - tw : x + r + 10;
    var ly = Math.max(18, y - r);
    ctx.fillStyle = '#050505'; ctx.fillRect(lx - 5, ly - 13, tw + 10, 18);
    ctx.fillStyle = '#fff'; ctx.fillText(text, lx, ly);
  }

  function show() {
    open = true; found = false; t0 = 0; prev = 0;
    size();
    root.classList.add('radar-on');
    raf = requestAnimationFrame(draw);
  }

  function off() {
    trapped = false; open = false;
    cancelAnimationFrame(raf);
    root.classList.remove('trapped', 'radar-on');
    bar.setAttribute('aria-pressed', 'false');
  }

  bar.addEventListener('click', function () {
    if (trapped) { off(); return; }
    trapped = true;
    root.classList.add('trapped');
    bar.setAttribute('aria-pressed', 'true');
  });

  window.secretRadar = {
    off: off,
    scroll: function (step) {
      if (!trapped) return false;
      if (!open) show();
      else if (step < 0) off();
      return true;
    }
  };

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && trapped) off(); });
  window.addEventListener('resize', function () { if (open) size(); });
})();
