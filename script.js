(function () {
  var root = document.documentElement;
  var track = document.getElementById('track');
  var video = document.getElementById('bgvid');
  var enterBtn = document.getElementById('enterBtn');
  var soundBtn = document.getElementById('soundBtn');
  var menuBtn = document.getElementById('menuBtn');
  var menu = document.getElementById('menu');
  var label = document.getElementById('dockLabel');
  var pages = [].slice.call(track.querySelectorAll('.page'));
  var names = ['Home', 'Notes', 'Numbers', 'Links'];
  var click = new Audio('click-sound.mp3');
  var wanted = true;

  document.querySelectorAll('.list a, .notes li, .stat').forEach(function (el) {
    var i = [].indexOf.call(el.parentNode.children, el);
    el.style.setProperty('--i', i);
  });

  function say() { soundBtn.textContent = video.muted ? 'Sound off' : 'Sound on'; }
  function setLabel(text) {
    if (label.textContent === text) return;
    label.textContent = text;
    label.classList.remove('flip');
    label.getBoundingClientRect();
    label.classList.add('flip');
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (root.classList.contains('locked')) return;
      if (e.intersectionRatio >= 0.5) e.target.classList.add('in');
      else if (e.intersectionRatio < 0.02) e.target.classList.remove('in');
    });
  }, { root: track, threshold: [0, 0.02, 0.5] });
  pages.forEach(function (p) { io.observe(p); });

  function onScroll() {
    var p = track.scrollLeft / Math.max(1, track.clientWidth);
    root.style.setProperty('--p', p.toFixed(3));
    root.style.setProperty('--d', Math.min(1, p).toFixed(3));
    if (root.classList.contains('locked')) return;
    var n = Math.round(p);
    setLabel(names[n]);
    var mute = !wanted || n !== 0;
    if (video.muted !== mute) { video.muted = mute; video.volume = 0.5; say(); }
  }
  track.addEventListener('scroll', onScroll, { passive: true });

  function enter() {
    click.play().catch(function () {});
    video.currentTime = 0;
    video.muted = false;
    video.volume = 0;
    var t0 = Date.now();
    var id = setInterval(function () {
      var k = Math.min(1, (Date.now() - t0) / 1500);
      video.volume = 0.5 * k;
      if (k === 1) clearInterval(id);
    }, 50);
    video.play().catch(function () { video.muted = true; say(); });
    root.classList.remove('locked');
    say();
    setLabel('Home');
    setTimeout(function () { pages[0].classList.add('in'); }, 350);
  }
  enterBtn.addEventListener('click', enter);

  soundBtn.addEventListener('click', function () {
    video.muted = !video.muted;
    wanted = !video.muted;
    video.volume = 0.5;
    say();
  });

  function setMenu(open) {
    root.classList.toggle('open', open);
    menu.inert = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    track.inert = open;
  }
  menuBtn.addEventListener('click', function () { setMenu(!root.classList.contains('open')); });
  document.getElementById('scrim').addEventListener('click', function () { setMenu(false); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && root.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
  });
  window.addEventListener('keydown', function (e) {
    if (root.classList.contains('open') && /^(Arrow|Page)/.test(e.key)) e.stopImmediatePropagation();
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

  function go(step) {
    if (root.classList.contains('locked')) return;
    if (window.secretRadar && window.secretRadar.scroll(step)) return;
    var cur = Math.round(track.scrollLeft / track.clientWidth);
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

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(function () {});
