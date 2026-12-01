(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // menu
  var menu = $('#menuBtn'), links = $('#navLinks');
  function setMenu(open) {
    links.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  menu.addEventListener('click', function () { setMenu(!links.classList.contains('open')); });
  $$('a', links).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  // scroll progress
  var bar = $('.progress');
  function onScroll() {
    var max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? scrollY / max : 0) + ')';
    $('.nav').classList.toggle('solid', scrollY > 20);
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // portfolio rows: one cover steps to the left every 2.5 seconds, the middle one is raised
  var STEP_MS = 2500, userPaused = calm, motion = $('#motionBtn');
  var rows = $$('.row').map(function (el, index) {
    var track = $('.track', el), all = $$('.work', track), filter = 'all';
    var busy = false, hover = false, seen = false, startX = null, swiped = false;
    function shown() { return parseInt(getComputedStyle(el).getPropertyValue('--shown'), 10) || 5; }
    function raise(shift) {
      var mid = Math.floor(shown() / 2) + (shift || 0);
      Array.prototype.forEach.call(track.children, function (c, i) { c.classList.toggle('up', i === mid); });
    }
    function fill() {
      var list = all.filter(function (w) { return filter !== 'all' || w.dataset.all === '1'; });
      track.innerHTML = '';
      list.forEach(function (w) { track.appendChild(w); });
      // enough copies that no gap ever shows at the right edge
      while (track.children.length < shown() + 2) list.forEach(function (w) {
        var c = w.cloneNode(true); c.setAttribute('aria-hidden', 'true'); $('button', c).tabIndex = -1; track.appendChild(c);
      });
      track.style.transition = 'none'; track.style.transform = ''; busy = false; raise();
    }
    function distance() { return track.children[1].offsetLeft - track.children[0].offsetLeft; }
    function slide(dir) {
      if (busy) return;
      busy = true;
      var d = distance(), time = calm ? 0 : 700;
      if (dir < 0) {
        track.style.transition = 'none';
        track.insertBefore(track.lastElementChild, track.firstElementChild);
        track.style.transform = 'translateX(' + -d + 'px)';
        raise(1); track.offsetWidth;
      }
      track.style.transition = 'transform ' + time + 'ms cubic-bezier(.65,0,.25,1)';
      track.style.transform = 'translateX(' + (dir > 0 ? -d : 0) + 'px)';
      raise(dir > 0 ? 1 : 0);
      setTimeout(function () {
        el.classList.add('settle');
        track.style.transition = 'none';
        if (dir > 0) track.appendChild(track.firstElementChild);
        track.style.transform = ''; raise(); track.offsetWidth;
        el.classList.remove('settle'); busy = false;
      }, time + 20);
    }
    $('.next', el).addEventListener('click', function () { slide(1); });
    $('.prev', el).addEventListener('click', function () { slide(-1); });
    var view = $('.viewport', el);
    view.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true; });
    view.addEventListener('pointerleave', function () { hover = false; });
    view.addEventListener('pointerdown', function (e) { startX = e.clientX; swiped = false; });
    view.addEventListener('pointerup', function (e) {
      if (startX !== null && Math.abs(e.clientX - startX) > 40) { swiped = true; slide(e.clientX < startX ? 1 : -1); }
      startX = null;
    });
    view.addEventListener('pointercancel', function () { startX = null; });
    view.addEventListener('click', function (e) { if (swiped) { e.stopPropagation(); swiped = false; } }, true);
    view.addEventListener('scroll', function () { view.scrollLeft = 0; });
    new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }, { threshold: .35 }).observe(view);
    fill();
    // rows start slightly apart so they move one after another
    setTimeout(function () {
      setInterval(function () {
        var focused = el.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
        if (!userPaused && seen && !hover && !focused && !document.hidden && !$('#lightbox').open) slide(1);
      }, STEP_MS);
    }, index * 450);
    return {
      el: el, refill: fill,
      show: function (f) { el.hidden = f !== 'all' && f !== el.dataset.row; filter = f; fill(); }
    };
  });
  $$('[data-filter]').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('[data-filter]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      rows.forEach(function (r) { r.show(b.dataset.filter); });
    });
  });
  if (motion) {
    var label = function () { motion.textContent = userPaused ? 'Start movement' : 'Pause movement'; motion.setAttribute('aria-pressed', userPaused); };
    motion.addEventListener('click', function () { userPaused = !userPaused; label(); });
    label();
  }
  var lastWidth = innerWidth;
  addEventListener('resize', function () { if (innerWidth !== lastWidth) { lastWidth = innerWidth; rows.forEach(function (r) { r.refill(); }); } });

  // pricing tabs
  var tabs = $$('[role=tab]');
  function pick(t) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
      $('#' + x.getAttribute('aria-controls')).hidden = !on;
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { pick(t); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { var n = tabs[(i + d + tabs.length) % tabs.length]; pick(n); n.focus(); }
    });
  });
  if (tabs.length) pick(tabs[0]);

  // chosen plan goes into the form
  $$('[data-plan]').forEach(function (a) {
    a.addEventListener('click', function () {
      var m = $('#f-msg'), s = $('#f-service'), panel = a.closest('.panel');
      if (!m.value) m.value = 'I am interested in the ' + a.dataset.plan + ' package. ';
      s.value = panel && panel.id === 'p-combo' ? 'Cover + formatting combo' : 'Book cover design';
    });
  });

  // lightbox
  var box = $('#lightbox');
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.zoom');
    if (!b) return;
    var im = $('img', b);
    $('img', box).src = im.src; $('img', box).alt = im.alt; $('p', box).textContent = im.alt;
    box.showModal();
  });
  $('.close', box).addEventListener('click', function () { box.close(); });
  box.addEventListener('click', function (e) { if (e.target === box) box.close(); });

  // video
  var v = $('#introVideo'), play = $('#playBtn');
  if (v) {
    v.removeAttribute('controls');
    play.classList.add('ready');
    play.addEventListener('click', function () { v.setAttribute('controls', ''); v.play(); });
    v.addEventListener('play', function () { play.classList.remove('ready'); v.setAttribute('controls', ''); });
  }

  // the inquiry form becomes a ready-to-send WhatsApp message
  $$('form.inquiry').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var rows = [['name', 'Name'], ['book_title', 'Book title'], ['service', 'Service'], ['imagery', 'Cover imagery'], ['budget', 'Budget'], ['deadline', 'Deadline'], ['message', 'Project']];
      var text = 'Hi Rafiqul, I have a design project.';
      rows.forEach(function (r) {
        var v = f.elements[r[0]].value.trim();
        if (v) text += '\n' + r[1] + ': ' + v;
      });
      var url = 'https://wa.me/8801611738965?text=' + encodeURIComponent(text);
      var note = $('#formNote', f), link = document.createElement('a');
      link.href = url; link.target = '_blank'; link.rel = 'noopener'; link.textContent = 'Open WhatsApp';
      note.textContent = 'If WhatsApp did not open, use this link: '; note.appendChild(link);
      window.open(url, '_blank', 'noopener');
    });
  });

  if (calm) return;

  // hero books follow the pointer
  var hero = $('.hero'), fan = $('#fan');
  if (fan && matchMedia('(pointer: fine)').matches) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      fan.style.setProperty('--rx', ((e.clientY - r.top) / r.height - .5) * -9 + 'deg');
      fan.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 14 + 'deg');
    });
    hero.addEventListener('pointerleave', function () {
      fan.style.setProperty('--rx', '0deg'); fan.style.setProperty('--ry', '0deg');
    });
  }

  // cover tilt and shine
  if (matchMedia('(pointer: fine)').matches) $$('.grid .work .zoom').forEach(function (b) {
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      b.style.transform = 'perspective(800px) rotateY(' + (x - .5) * 12 + 'deg) rotateX(' + (.5 - y) * 10 + 'deg) translateY(-6px)';
      b.style.setProperty('--mx', x * 100 + '%'); b.style.setProperty('--my', y * 100 + '%');
    });
    b.addEventListener('pointerleave', function () { b.style.transform = ''; });
  });

  // gold dust in the hero
  var c = $('#dust');
  if (c) {
    var g = c.getContext('2d'), dots = [], W, H, on = true;
    var size = function () {
      W = c.width = c.offsetWidth; H = c.height = c.offsetHeight;
      dots = Array.from({ length: Math.min(70, W / 18 | 0) }, function () {
        return { x: Math.random() * W, y: Math.random() * H, r: .5 + Math.random() * 1.7, v: .1 + Math.random() * .35, p: Math.random() * 7 };
      });
    };
    var draw = function (t) {
      if (on) {
        g.clearRect(0, 0, W, H);
        dots.forEach(function (d) {
          d.y -= d.v; if (d.y < -3) d.y = H + 3;
          g.fillStyle = 'rgba(246,219,150,' + (.2 + .4 * (.5 + .5 * Math.sin(t / 700 + d.p))) + ')';
          g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fill();
        });
      }
      requestAnimationFrame(draw);
    };
    size(); addEventListener('resize', size); requestAnimationFrame(draw);
    new IntersectionObserver(function (es) { on = es[0].isIntersecting; }).observe(c);
  }
})();
