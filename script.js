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
    var k = Math.max(0, Math.min(1, page - 2));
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
  var canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;

  if (canHover) {
    menuWrap.addEventListener('mouseenter', function () { setMenu(true); });
    menuWrap.addEventListener('mouseleave', function () { setMenu(false); });
  }

  menuBtn.addEventListener('click', function (e) {
    if (canHover && e.detail > 0) return;
    setMenu(menuList.hidden);
  });
  menuList.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') setMenu(false);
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
  var section = document.getElementById('saturn');
  var canvas = document.getElementById('space');
  var ctx = canvas.getContext('2d');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var w = 0, h = 0, R = 100, dpr = 1, ds = 1;
  var target = { x: 0, y: 0, mx: 0, my: 0, gl: 0 };
  var cur = { x: 0, y: 0, mx: 0, my: 0, gl: 0 };
  var pointerIn = false;
  var running = false;
  var last = 0;
  var clock = 0;

  var LEVELS = 6;
  var FLAT = 0.9;
  var RING_IN = 1.24;
  var RING_OUT = 2.27;
  var PLANET_COLORS = ['#8c8c8c', '#a3a3a3', '#bababa', '#d1d1d1', '#e8e8e8', '#ffffff', '#808080'];
  var RING_COLORS = ['#808080', '#e6e6e6', '#909090', '#c4c4c4'];
  var ZONE_BASE = [0.5, 1, 0.4, 0.8];

  var nPlanet = 0, nRing = 0;
  var planet, planetColor, ring, ringZone;
  var moonPts = new Float32Array(170 * 3);
  var stars = [];
  var planetKeep, planetRnd;

  function makeBuckets(n) {
    var all = [];
    for (var c = 0; c < n; c++) {
      var row = [];
      for (var l = 0; l < LEVELS; l++) row.push([]);
      all.push(row);
    }
    return all;
  }
  var pb = makeBuckets(PLANET_COLORS.length);
  var rbBack = makeBuckets(RING_COLORS.length);
  var rbFront = makeBuckets(RING_COLORS.length);
  var mb = makeBuckets(1);

  var lx = -0.55, ly = -0.5, lz = -0.7;
  var ll = Math.sqrt(lx * lx + ly * ly + lz * lz);
  lx /= ll; ly /= ll; lz /= ll;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function density(r) {
    if (r < RING_IN || r > RING_OUT) return 0;
    var d;
    if (r < 1.53) d = 0.16 + 0.1 * Math.sin(r * 60);
    else if (r < 1.95) d = 0.8 + 0.2 * Math.sin(r * 48) * Math.sin(r * 17);
    else if (r < 2.03) d = 0.05;
    else d = 0.5 + 0.12 * Math.sin(r * 70);
    if (Math.abs(r - 2.215) < 0.006) d = 0.02;
    d *= 0.55 + 0.45 * Math.sin(r * 120) * Math.sin(r * 37);
    return clamp(d, 0, 1);
  }

  function fib(buffer, n) {
    var golden = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < n; i++) {
      var y = 1 - ((i + 0.5) / n) * 2;
      var rr = Math.sqrt(1 - y * y);
      var a = i * golden;
      buffer[i * 3] = Math.cos(a) * rr;
      buffer[i * 3 + 1] = y;
      buffer[i * 3 + 2] = Math.sin(a) * rr;
    }
  }

  function build() {
    nPlanet = Math.round(clamp(R * R * 0.55, 1500, 17000));
    nRing = Math.round(nPlanet * 1.05);
    planet = new Float32Array(nPlanet * 3);
    planetColor = new Uint8Array(nPlanet);
    fib(planet, nPlanet);
    var i;
    for (i = 0; i < nPlanet; i++) {
      var y = planet[i * 3 + 1];
      var v = Math.sin(y * 15 + 0.6) * 0.45 + Math.sin(y * 34 + 2.1) * 0.25 + Math.sin(y * 6.5) * 0.3 + (Math.random() - 0.5) * 0.35;
      var idx = Math.floor(clamp((v + 1) / 2, 0, 0.999) * 6);
      if (Math.abs(y) > 0.86 && Math.random() < 0.6) idx = 6;
      planetColor[i] = idx;
    }

    planetKeep = new Float32Array(nPlanet);
    planetRnd = new Float32Array(nPlanet);
    for (i = 0; i < nPlanet; i++) {
      var yb = planet[i * 3 + 1];
      var bs = Math.sin(yb * 38 + 0.4) * Math.sin(yb * 17 + 1.3);
      planetKeep[i] = clamp(0.55 + 0.6 * bs + (Math.random() - 0.5) * 0.25, 0.18, 1);
      planetRnd[i] = Math.random();
    }

    ring = new Float32Array(nRing * 4);
    ringZone = new Uint8Array(nRing);
    var n = 0;
    while (n < nRing) {
      var r = RING_IN + Math.random() * (RING_OUT - RING_IN);
      if (Math.random() > density(r)) continue;
      var ang = Math.random() * Math.PI * 2;
      ring[n * 4] = ang;
      ring[n * 4 + 1] = (Math.random() - 0.5) * 0.008;
      ring[n * 4 + 2] = Math.pow(r, -1.5);
      ring[n * 4 + 3] = r;
      ringZone[n] = r < 1.53 ? 0 : r < 1.95 ? 1 : r < 2.03 ? 2 : 3;
      n++;
    }

    fib(moonPts, 170);

    stars.length = 0;
    var count = Math.round((w * h) / 9000);
    for (var s = 0; s < count; s++) {
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        d: 0.3 + Math.random() * 0.7,
        s: 0.5 + Math.random() * 0.9,
        p: Math.random() * 6.28,
        a: 0.25 + Math.random() * 0.5
      });
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = section.clientWidth;
    h = section.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = Math.min(w, h) * (w < 700 ? 0.16 : 0.17);
    ds = clamp(R / 150, 0.6, 1.3);
    target.mx = cur.mx = w / 2;
    target.my = cur.my = h / 2;
    build();
    draw();
  }

  function drawStars() {
    ctx.fillStyle = 'rgb(235,238,248)';
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var xx = (((s.x - cur.x * 22 * s.d) % w) + w) % w;
      var yy = (((s.y - 0) % h) + h) % h;
      ctx.globalAlpha = s.a * (0.7 + 0.3 * Math.sin(clock * 0.0016 + s.p));
      ctx.fillRect(xx, yy, s.s, s.s);
    }
    ctx.globalAlpha = 1;
  }

  function flush(buckets, colors, round) {
    for (var c = 0; c < buckets.length; c++) {
      ctx.fillStyle = colors[c];
      for (var b = 0; b < LEVELS; b++) {
        var list = buckets[c][b];
        if (!list.length) continue;
        ctx.globalAlpha = (b + 1) / LEVELS;
        ctx.beginPath();
        for (var i = 0; i < list.length; i += 3) {
          var rr = list[i + 2];
          if (round) {
            ctx.moveTo(list[i] + rr, list[i + 1]);
            ctx.arc(list[i], list[i + 1], rr, 0, 6.2832);
          } else {
            ctx.rect(list[i] - rr, list[i + 1] - rr, rr * 2, rr * 2);
          }
        }
        ctx.fill();
        list.length = 0;
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawSaturn() {
    var cx = w / 2;
    var cy = h / 2;

    var tilt = 0.5;
    var px = 0;
    var py = -Math.cos(tilt);
    var pz = -Math.sin(tilt);
    var pl = Math.sqrt(px * px + py * py + pz * pz);
    px /= pl; py /= pl; pz /= pl;

    var xl = Math.sqrt(px * px + py * py) || 1;
    var ax = -py / xl, ay = px / xl, az = 0;
    var bx = ay * pz - az * py;
    var by = az * px - ax * pz;
    var bz = ax * py - ay * px;

    var qx = cur.x * 0.5;
    var qy = -Math.cos(tilt);
    var qz = -Math.sin(tilt) + cur.y * 0.5;
    var ql = Math.sqrt(qx * qx + qy * qy + qz * qz);
    qx /= ql; qy /= ql; qz /= ql;
    var qxl = Math.sqrt(qx * qx + qy * qy) || 1;
    var rax = -qy / qxl, ray = qx / qxl, raz = 0;
    var rbx = ray * qz - raz * qy;
    var rby = raz * qx - rax * qz;
    var rbz = rax * qy - ray * qx;

    var ux = px / xl, uy = py / xl;
    var wx = -uy, wy = ux;
    var along = R * Math.sqrt(
      Math.pow(ax * ux + ay * uy, 2) + Math.pow(FLAT * (px * ux + py * uy), 2) + Math.pow(bx * ux + by * uy, 2)
    ) * 0.98;
    var perp = R * Math.sqrt(
      Math.pow(ax * wx + ay * wy, 2) + Math.pow(FLAT * (px * wx + py * wy), 2) + Math.pow(bx * wx + by * wy, 2)
    ) * 0.98;

    function inPlanet(sx, sy) {
      var dx = sx - cx, dy = sy - cy;
      var a = dx * ux + dy * uy;
      var p = dx * wx + dy * wy;
      return (a * a) / (along * along) + (p * p) / (perp * perp) < 1;
    }

    var F = R * 8;
    var pa = clock * 0.0001047;
    var cs = Math.cos(pa), sn = Math.sin(pa);
    var i, i3, x, y, z, yy, nx, ny, nz, vx, vy, vz, sc, sx, sy, br, sh, level;

    var halo = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.28);
    halo.addColorStop(0, 'rgba(255,255,255,0.16)');
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.28, 0, 6.2832);
    ctx.fill();

    var phi = clock * 0.00011 + 1.2;
    var mxl = Math.cos(phi) * 3.1;
    var mzl = Math.sin(phi) * 3.1;
    var myl = Math.sin(phi * 0.7) * 0.06;
    var mvx = mxl * rax + myl * qx + mzl * rbx;
    var mvy = mxl * ray + myl * qy + mzl * rby;
    var mvz = mxl * raz + myl * qz + mzl * rbz;
    var msc = F / (F + mvz * R);
    var mcx = cx + mvx * R * msc;
    var mcy = cy + mvy * R * msc;
    var moonBehind = mvz > 0;
    var moonHidden = moonBehind && inPlanet(mcx, mcy);
    var mr = R * 0.085 * msc;
    if (!moonHidden) {
      for (i = 0; i < 170; i++) {
        var ox = moonPts[i * 3], oy = moonPts[i * 3 + 1], oz = moonPts[i * 3 + 2];
        if (oz > 0) continue;
        br = clamp(ox * lx + oy * ly + oz * lz, 0, 1);
        level = Math.min(LEVELS - 1, Math.floor((0.08 + 0.92 * br) * LEVELS));
        mb[0][level].push(mcx + ox * mr, mcy + oy * mr, 0.9 * ds * msc);
      }
    }

    for (i = 0; i < nPlanet; i++) {
      i3 = i * 3;
      x = planet[i3] * cs + planet[i3 + 2] * sn;
      y = planet[i3 + 1];
      z = -planet[i3] * sn + planet[i3 + 2] * cs;
      nx = x * ax + y * px + z * bx;
      ny = x * ay + y * py + z * by;
      nz = x * az + y * pz + z * bz;
      if (nz > 0) continue;
      vx = nx - (1 - FLAT) * y * px;
      vy = ny - (1 - FLAT) * y * py;
      vz = nz - (1 - FLAT) * y * pz;
      sc = F / (F + vz * R);
      br = nx * lx + ny * ly + nz * lz;
      br = br > 0 ? Math.pow(br, 0.85) : 0;
      if (planetRnd[i] > planetKeep[i] * (0.5 + 0.5 * Math.min(1, br * 1.3))) continue;
      sh = 1;
      var nd = qx * nx + qy * ny + qz * nz;
      var ld = qx * lx + qy * ly + qz * lz;
      if (br > 0 && (ld > 0.001 || ld < -0.001)) {
        var t = -nd / ld;
        if (t > 0) {
          var hx = nx + t * lx;
          var hy = ny + t * ly;
          var hz = nz + t * lz;
          sh = 1 - 0.85 * density(Math.sqrt(hx * hx + hy * hy + hz * hz));
        }
      }
      level = Math.min(LEVELS - 1, Math.floor((0.06 + 0.94 * br * sh) * LEVELS));
      pb[planetColor[i]][level].push(cx + vx * R * sc, cy + vy * R * sc, 1.05 * ds * sc);
    }

    var ringT = clock * 0.0002635;
    for (i = 0; i < nRing; i++) {
      i3 = i * 4;
      var ra = ring[i3] + ring[i3 + 2] * ringT;
      x = Math.cos(ra) * ring[i3 + 3];
      y = ring[i3 + 1];
      z = Math.sin(ra) * ring[i3 + 3];
      vx = x * rax + y * qx + z * rbx;
      vy = x * ray + y * qy + z * rby;
      vz = x * raz + y * qz + z * rbz;
      sc = F / (F + vz * R);
      sx = cx + vx * R * sc;
      sy = cy + vy * R * sc;
      if (vz > 0 && inPlanet(sx, sy)) continue;
      var bb = vx * lx + vy * ly + vz * lz;
      var cc = x * x + y * y + z * z - 1;
      var shadow = bb < 0 && bb * bb - cc > 0 ? 0.16 : 1;
      var depth = 0.7 + 0.3 * clamp(0.5 - vz / 2.4, 0, 1);
      var zone = ringZone[i];
      level = Math.min(LEVELS - 1, Math.floor(clamp(ZONE_BASE[zone] * depth * shadow, 0.08, 1) * LEVELS));
      (vz > 0 ? rbBack : rbFront)[zone][level].push(sx, sy, 0.75 * ds * sc);
    }

    if (moonBehind) flush(mb, ['#c4c4c4'], true);
    flush(rbBack, RING_COLORS, false);
    flush(pb, PLANET_COLORS, true);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.atan2(uy, ux));
    ctx.beginPath();
    ctx.ellipse(0, 0, along, perp, 0, 0, 6.2832);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();
    flush(rbFront, RING_COLORS, false);
    if (!moonBehind) flush(mb, ['#c4c4c4'], true);

    var list = window.saturnMarks || [];
    var dRing = ringT - (drawSaturn.lastRing === undefined ? ringT : drawSaturn.lastRing);
    drawSaturn.lastRing = ringT;
    for (var mi = 0; mi < list.length; mi++) {
      var mk = list[mi];
      var hot = window.saturnHot === mk.id;
      if (!hot) mk.ph = (mk.ph || 0) + mk.w * dRing;
      var mang = mk.a + (mk.ph || 0);
      var gx = Math.cos(mang) * mk.r, gy = mk.y, gz = Math.sin(mang) * mk.r;
      var wx = gx * rax + gy * qx + gz * rbx;
      var wy = gx * ray + gy * qy + gz * rby;
      var wz = gx * raz + gy * qz + gz * rbz;
      var ms = F / (F + wz * R);
      var mpx = cx + wx * R * ms;
      var mpy = cy + wy * R * ms;
      mk.sx = mpx; mk.sy = mpy; mk.vis = false;
      if (wz > 0 && inPlanet(mpx, mpy)) continue;
      mk.vis = true;
      ctx.globalAlpha = hot ? 0.35 : 0.16;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(mpx, mpy, (hot ? 9 : 6) * ds * ms, 0, 6.2832);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = mk.me ? '#ffffff' : '#ffffff';
      ctx.beginPath();
      ctx.arc(mpx, mpy, (hot ? 3.2 : 2.1) * ds * ms, 0, 6.2832);
      ctx.fill();
      if (mk.me) {
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(mpx, mpy, 7 * ds * ms, 0, 6.2832);
        ctx.stroke();
      }
    }
  }

  function pickMark(e) {
    var list = window.saturnMarks || [];
    var rect = section.getBoundingClientRect();
    var x = e.clientX - rect.left, y = e.clientY - rect.top;
    if (e.target && e.target.closest && e.target.closest('#markUi')) return null;
    var best = null, bd = 16 * 16;
    for (var i = 0; i < list.length; i++) {
      if (!list[i].vis) continue;
      var dx = list[i].sx - x, dy = list[i].sy - y;
      var d2 = dx * dx + dy * dy;
      if (d2 < bd) { bd = d2; best = list[i]; }
    }
    return best;
  }

  function hover(e) {
    var hit = pickMark(e);
    window.saturnHot = hit ? hit.id : null;
    canvas.style.cursor = hit ? 'pointer' : '';
    if (window.onMarkHover) window.onMarkHover(hit, e.clientX, e.clientY);
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    drawStars();
    drawSaturn();
  }

  function frame(t) {
    if (!running) return;
    var dt = Math.min(48, last ? t - last : 16);
    last = t;
    clock += dt;

    if (!pointerIn) {
      target.x = 0;
      target.y = 0;
      target.gl = 0;
    }

    var k = 1 - Math.exp(-dt / 140);
    var kf = 1 - Math.exp(-dt / 70);
    cur.x += (target.x - cur.x) * k;
    cur.y += (target.y - cur.y) * k;
    cur.mx += (target.mx - cur.mx) * kf;
    cur.my += (target.my - cur.my) * kf;
    cur.gl += (target.gl - cur.gl) * k;

    draw();
    requestAnimationFrame(frame);
  }

  function start() {
    if (reduced || running) return;
    running = true;
    last = 0;
    requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
  }

  window.addEventListener('pointerdown', function (e) {
    var rect = section.getBoundingClientRect();
    if (rect.right <= 0 || rect.left >= window.innerWidth) return;
    hover(e);
  }, { passive: true });

  window.addEventListener('pointermove', function (e) {
    var rect = section.getBoundingClientRect();
    if (rect.right <= 0 || rect.left >= window.innerWidth) return;
    hover(e);
    target.x = clamp(((e.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
    target.y = clamp(((e.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);
    target.mx = e.clientX - rect.left;
    target.my = e.clientY - rect.top;
    target.gl = 1;
    pointerIn = true;
    if (reduced) {
      cur.x = target.x; cur.y = target.y;
      cur.mx = target.mx; cur.my = target.my;
      cur.gl = 1;
      draw();
    }
  }, { passive: true });

  document.documentElement.addEventListener('mouseleave', function () {
    pointerIn = false;
    target.gl = 0;
    if (reduced) {
      cur.x = 0; cur.y = 0; cur.gl = 0;
      draw();
    }
  });

  window.addEventListener('resize', resize);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) start(); else stop();
    }, { threshold: 0.05 }).observe(section);
  } else {
    start();
  }

  resize();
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

  var SECRET = 'https://s.shadowniko1.is-cool.dev';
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

  if ('IntersectionObserver' in window && !still) {
    reset();
    new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) run(); else reset();
    }, { threshold: 0.6 }).observe(sec);
  }
})();

window.GUESTBOOK = { url: 'https://lriubrijimtxxnwvyzae.supabase.co', key: 'sb_publishable_v6NYcTyR7rixWmgle1VwjA_-cANbL9U' };

(function () {
  var cfg = window.GUESTBOOK || {};
  var url = (cfg.url || '').replace(/\/+$/, '');
  var key = cfg.key || '';
  var ui = document.getElementById('markUi');
  if (!url || !key) return;
  ui.hidden = false;

  var panel = document.getElementById('markPanel');
  var btn = document.getElementById('markBtn');
  var hint = document.getElementById('markHint');
  var meBox = document.getElementById('markMe');
  var meAv = document.getElementById('markAv');
  var meName = document.getElementById('markName');
  var text = document.getElementById('markText');
  var bLogin = document.getElementById('markLogin');
  var bSave = document.getElementById('markSave');
  var bDel = document.getElementById('markDel');
  var bOut = document.getElementById('markOut');
  var status = document.getElementById('markStatus');
  var tip = document.getElementById('markTip');
  var tipAv = document.getElementById('tipAv');
  var tipName = document.getElementById('tipName');
  var tipMsg = document.getElementById('tipMsg');
  var DISCORD = 'https://cdn.discordapp.com/';
  var rows = [];
  var me = null;
  var token = '';

  function store(k, v) {
    try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {}
  }
  function load(k) {
    try { return localStorage.getItem(k); } catch (e) { return null; }
  }

  function fromHash() {
    var h = location.hash;
    if (h.indexOf('access_token=') === -1) return;
    var q = new URLSearchParams(h.slice(1));
    var t = q.get('access_token');
    var life = parseInt(q.get('expires_in') || '3600', 10);
    if (t) {
      store('sb_token', t);
      store('sb_exp', String(Date.now() + life * 1000));
      try { sessionStorage.setItem('goSaturn', '1'); } catch (e) {}
    }
    history.replaceState(null, '', location.pathname + location.search);
  }

  function headers(auth) {
    var h = { apikey: key };
    if (auth) h.Authorization = 'Bearer ' + token;
    return h;
  }

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function safeAvatar(u) {
    return typeof u === 'string' && u.indexOf(DISCORD) === 0 ? u : '';
  }

  function toMarks() {
    window.saturnMarks = rows.map(function (r) {
      var h1 = hash(r.user_id);
      var h2 = hash(r.user_id + 'r');
      var rad = 2.6 + (h2 % 1000) / 1000 * 0.8;
      return {
        id: r.user_id,
        name: r.name || 'anonymous',
        avatar: safeAvatar(r.avatar),
        message: r.message || '',
        a: (h1 % 3600) / 3600 * Math.PI * 2,
        r: rad,
        y: ((h1 >>> 8) % 100 / 100 - 0.5) * 0.1,
        w: Math.pow(rad, -1.5),
        me: !!(me && me.id === r.user_id)
      };
    });
  }

  function fetchMarks() {
    return fetch(url + '/rest/v1/marks?select=user_id,name,avatar,message&order=created_at.desc&limit=150', { headers: headers(false) })
      .then(function (r) { if (!r.ok) say('Could not load stars (' + r.status + ').'); return r.ok ? r.json() : []; })
      .then(function (d) { rows = Array.isArray(d) ? d : []; toMarks(); })
      .catch(function () {});
  }

  function fetchMe() {
    token = load('sb_token') || '';
    var exp = parseInt(load('sb_exp') || '0', 10);
    if (!token || Date.now() > exp) { token = ''; me = null; store('sb_token', null); return Promise.resolve(); }
    return fetch(url + '/auth/v1/user', { headers: headers(true) })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (u) {
        if (!u || !u.id) { token = ''; me = null; store('sb_token', null); return; }
        var m = u.user_metadata || {};
        me = { id: u.id, name: m.full_name || m.name || 'anonymous', avatar: safeAvatar(m.avatar_url || m.picture) };
      })
      .catch(function () { me = null; });
  }

  function mine() {
    for (var i = 0; i < rows.length; i++) if (me && rows[i].user_id === me.id) return rows[i];
    return null;
  }

  function render() {
    var own = mine();
    bLogin.hidden = !!me;
    meBox.hidden = !me;
    text.hidden = !me;
    bSave.hidden = !me;
    bDel.hidden = !me || !own;
    bOut.hidden = !me;
    if (!me) {
      hint.textContent = 'Sign in with Discord to add your own star to Saturn. One star per person.';
    } else {
      hint.textContent = own ? 'Your star is in orbit. You can change the message or remove it.' : 'Write a short message and your star will join the orbit.';
      meName.textContent = me.name;
      if (me.avatar) { meAv.src = me.avatar; meAv.hidden = false; } else { meAv.removeAttribute('src'); meAv.hidden = true; }
      if (own && !text.value) text.value = own.message;
      bSave.textContent = own ? 'Update my star' : 'Add my star';
    }
  }

  function say(t) { status.textContent = t; }

  function refresh() {
    return fetchMarks().then(render);
  }

  btn.addEventListener('click', function () {
    var open = panel.hidden;
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  bLogin.addEventListener('click', function () {
    try { sessionStorage.setItem('goSaturn', '1'); } catch (e) {}
    location.href = url + '/auth/v1/authorize?provider=discord&redirect_to=' + encodeURIComponent(location.origin + location.pathname);
  });

  bOut.addEventListener('click', function () {
    store('sb_token', null); store('sb_exp', null);
    token = ''; me = null; text.value = '';
    toMarks(); render(); say('');
  });

  bSave.addEventListener('click', function () {
    var msg = text.value.trim();
    if (!msg) { say('Write something first.'); return; }
    bSave.disabled = true;
    say('Saving...');
    var h = headers(true);
    h['Content-Type'] = 'application/json';
    h.Prefer = 'resolution=merge-duplicates,return=minimal';
    fetch(url + '/rest/v1/marks?on_conflict=user_id', { method: 'POST', headers: h, body: JSON.stringify({ message: msg }) })
      .then(function (r) {
        if (!r.ok) {
          return r.text().then(function (t) {
            var m = '';
            try { m = JSON.parse(t).message || ''; } catch (e) {}
            throw new Error(r.status + (m ? ' ' + m : ''));
          });
        }
        say('Saved. Your star is in orbit.');
        return refresh();
      })
      .catch(function (err) { say('Could not save (' + (err && err.message ? err.message : 'network') + ').'); })
      .then(function () { bSave.disabled = false; });
  });

  bDel.addEventListener('click', function () {
    if (!me) return;
    fetch(url + '/rest/v1/marks?user_id=eq.' + encodeURIComponent(me.id), { method: 'DELETE', headers: headers(true) })
      .then(function (r) {
        if (!r.ok) throw new Error('del');
        text.value = '';
        say('Star removed.');
        return refresh();
      })
      .catch(function () { say('Could not remove it. Try again.'); });
  });

  window.onMarkHover = function (m, x, y) {
    if (!m) { tip.hidden = true; return; }
    tipName.textContent = m.name;
    tipMsg.textContent = m.message;
    if (m.avatar) { tipAv.src = m.avatar; tipAv.hidden = false; } else { tipAv.removeAttribute('src'); tipAv.hidden = true; }
    tip.hidden = false;
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var left = Math.min(window.innerWidth - w - 12, x + 16);
    var top = Math.min(window.innerHeight - h - 12, y + 16);
    tip.style.transform = 'translate(' + Math.max(12, left) + 'px,' + Math.max(12, top) + 'px)';
  };

  var enter = document.getElementById('enterBtn');
  if (enter) {
    enter.addEventListener('click', function () {
      var go = false;
      try { go = sessionStorage.getItem('goSaturn') === '1'; sessionStorage.removeItem('goSaturn'); } catch (e) {}
      if (!go) return;
      setTimeout(function () {
        var t = document.getElementById('track');
        t.style.scrollBehavior = 'auto';
        t.scrollLeft = t.clientWidth;
        t.style.scrollBehavior = '';
        panel.hidden = false;
        btn.setAttribute('aria-expanded', 'true');
      }, 1200);
    });
  }

  fromHash();
  fetchMe().then(function () { return fetchMarks(); }).then(render);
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
