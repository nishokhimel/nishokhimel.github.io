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

  // portfolio filter
  $$('[data-filter]').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.dataset.filter;
      $$('[data-filter]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      $$('#portfolio .work').forEach(function (w) {
        var show = f === 'all' ? w.dataset.all === '1' : w.dataset.cat === f;
        w.classList.toggle('hidden', !show);
      });
    });
  });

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
  $$('.zoom').forEach(function (b) {
    b.addEventListener('click', function () {
      var im = $('img', b);
      $('img', box).src = im.src; $('img', box).alt = im.alt; $('p', box).textContent = im.alt;
      box.showModal();
    });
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
  if (matchMedia('(pointer: fine)').matches) $$('.work .zoom').forEach(function (b) {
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
