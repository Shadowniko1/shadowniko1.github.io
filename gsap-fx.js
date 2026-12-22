/* GSAP effects for Shadow site. Needs gsap.min.js and SplitText.min.js loaded first. */
(function () {
  if (!window.gsap || !window.SplitText) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(SplitText);

  var enterBtn = document.getElementById('enterBtn');
  var title = document.querySelector('.title');
  var linkTitles = document.querySelectorAll('#links .bt');
  var heading = document.querySelector('#links h2');
  var linksSec = document.getElementById('links');

  function ready(fn) {
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fn); else fn();
  }

  /* 1. hero title: letters rise after Enter */
  if (enterBtn && title) {
    var titleSplit = null;
    ready(function () {
      titleSplit = SplitText.create(title, { type: 'chars', mask: 'chars' });
      gsap.set(titleSplit.chars, { yPercent: 115 });
    });
    enterBtn.addEventListener('click', function () {
      if (!titleSplit) return;
      title.style.animation = 'none';
      gsap.to(titleSplit.chars, { yPercent: 0, duration: 1.1, stagger: 0.07, ease: 'power4.out', delay: 0.35 });
    });
  }

  /* 2. links page: link names rise in once, the first time the page is seen */
  if (linksSec && linkTitles.length && 'IntersectionObserver' in window) {
    var splits = [];
    ready(function () {
      for (var i = 0; i < linkTitles.length; i++) {
        var s = SplitText.create(linkTitles[i], { type: 'chars', mask: 'chars' });
        gsap.set(s.chars, { yPercent: 115 });
        splits.push(s);
      }
    });
    var seen = false;
    new IntersectionObserver(function (entries, obs) {
      if (seen || !entries[0].isIntersecting || !splits.length) return;
      seen = true;
      obs.disconnect();
      var tl = gsap.timeline({ delay: 0.25 });
      for (var j = 0; j < splits.length; j++) {
        tl.to(splits[j].chars, { yPercent: 0, duration: 0.9, stagger: 0.025, ease: 'power4.out' }, j * 0.12);
      }
    }, { threshold: 0.6 }).observe(linksSec);
  }

  /* 3. custom cursor: small dot, grows over links and buttons */
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine) {
    var dot = document.createElement('div');
    dot.setAttribute('aria-hidden', 'true');
    dot.style.cssText = 'position:fixed;left:0;top:0;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#fff;mix-blend-mode:difference;pointer-events:none;z-index:9999;opacity:0';
    document.body.appendChild(dot);
    var hide = document.createElement('style');
    hide.textContent = 'html.dotcur, html.dotcur *{cursor:none !important} html.dotcur textarea{cursor:text !important}';
    document.head.appendChild(hide);
    var qx = gsap.quickTo(dot, 'x', { duration: 0.25, ease: 'power3.out' });
    var qy = gsap.quickTo(dot, 'y', { duration: 0.25, ease: 'power3.out' });
    var shown = false;
    window.addEventListener('pointermove', function (e) {
      if (!shown) {
        shown = true;
        document.documentElement.classList.add('dotcur');
        gsap.set(dot, { x: e.clientX, y: e.clientY });
        gsap.to(dot, { opacity: 1, duration: 0.3 });
      }
      qx(e.clientX);
      qy(e.clientY);
      var t = e.target && e.target.closest ? e.target : null;
      var typing = t && t.closest('textarea, input');
      var over = (t && t.closest('a, button, #dots')) || window.saturnHot;
      gsap.to(dot, { scale: over ? 2.6 : 1, opacity: typing ? 0 : 1, duration: 0.3, ease: 'power3.out', overwrite: 'auto' });
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', function () {
      gsap.to(dot, { opacity: 0, duration: 0.2 });
      document.documentElement.classList.remove('dotcur');
      shown = false;
    });
  }
})();
