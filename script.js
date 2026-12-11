/* =====================================================================
   CONSTRUCCIONES Y REMODELACIONES · «PLANO VIVO»
   Sin librerías externas: JS nativo (canvas, IntersectionObserver, rAF, WAAPI).
   Cada módulo va protegido con try/catch para que un fallo nunca deje
   la página vacía: el contenido es visible por defecto.
   ===================================================================== */
(function () {
  'use strict';

  /* ---------- CONSTANTES ÚNICAS (aquí vive el número de WhatsApp) ---------- */
  const WHATSAPP = "529991440731";            // vacío = se ocultan botones de WhatsApp
  const TEL = "+529991846331";
  const MAPS = "https://www.google.com/maps?q=20.9369254,-89.6386743";

  /* ---------- UTILIDADES ---------- */
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  const clamp = (v, a, b) => Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v));
  const safe = (name, fn) => { try { fn(); } catch (e) { if (window.console) console.warn('[' + name + ']', e); } };
  const vh = () => window.innerHeight || document.documentElement.clientHeight;
  const vw = () => window.innerWidth || document.documentElement.clientWidth;

  /* Registro de funciones que se recalculan en scroll/resize (con rAF) */
  const frameFns = [];
  let ticking = false;
  function runFrame() { ticking = false; frameFns.forEach(function (f) { safe('frame', f); }); }
  function requestFrame() { if (!ticking) { ticking = true; requestAnimationFrame(runFrame); } }
  window.addEventListener('scroll', requestFrame, { passive: true });
  window.addEventListener('resize', requestFrame);

  /* =====================================================================
     WHATSAPP
     ===================================================================== */
  function waUrl(msg) { return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(msg); }

  function whatsapp() {
    if (!WHATSAPP) { root.classList.add('no-wa'); }
    $$('[data-wa]').forEach(function (a) {
      if (!WHATSAPP) return;
      a.href = waUrl(a.getAttribute('data-msg') || 'Hola, quiero cotizar una obra.');
      a.target = '_blank';
      a.rel = 'noopener';
    });
    $$('[data-tel]').forEach(function (a) { a.href = 'tel:' + TEL; });
    $$('[data-maps]').forEach(function (a) { a.href = MAPS; });
  }

  /* =====================================================================
     CARGADOR + INTRO DEL HERO
     ===================================================================== */
  function ready() {
    root.classList.remove('loading');
    root.classList.add('ready');
    safe('conteo', function () {
      const el = $('#sealNum');
      if (!el) return;
      const t0 = performance.now(), D = reduce ? 1 : 1600;
      (function step(now) {
        const p = clamp((now - t0) / D);
        el.textContent = String(Math.round((1 - Math.pow(1 - p, 3)) * 40));
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    });
    safe('waPill', function () {
      const f = $('#waFloat');
      if (!f) return;
      setTimeout(function () { f.classList.add('open'); }, reduce ? 800 : 4000);
      setTimeout(function () { f.classList.remove('open'); }, reduce ? 4000 : 10000);
    });
    setTimeout(sweep, 400);
  }

  function cargador() {
    const el = $('#loader');
    if (!el) { ready(); return; }
    const num = $('#loaderNum');
    const DUR = reduce ? 300 : 1400;
    const t0 = performance.now();
    let done = false, loaded = document.readyState === 'complete';
    window.addEventListener('load', function () { loaded = true; });

    function finish() {
      if (done) return; done = true;
      if (num) num.textContent = '100%';
      el.classList.add('out');
      setTimeout(ready, reduce ? 40 : 450);
      setTimeout(function () { el.style.display = 'none'; el.setAttribute('aria-hidden', 'true'); }, reduce ? 120 : 800);
    }
    (function step(now) {
      const p = clamp((now - t0) / DUR);
      if (num) num.textContent = String(Math.round(p * 100)).padStart(3, '0') + '%';
      if (p < 1) requestAnimationFrame(step);
      else if (loaded) finish();
      else requestAnimationFrame(step);
    })(t0);
    setTimeout(finish, reduce ? 400 : 1700);   // temporizador duro
  }

  /* =====================================================================
     REVELADO (IntersectionObserver + respaldo por geometría)
     ===================================================================== */
  const revealEls = [];
  function reveal(el) { if (!el.classList.contains('in')) el.classList.add('in'); }
  function sweep() {
    const H = vh();
    revealEls.forEach(function (el) {
      if (el.classList.contains('in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < H * 0.98) reveal(el);   // dentro de la ventana o ya superado
    });
  }
  function revelado() {
    $$('.rv,.lam,.tile,.draw').forEach(function (el) { revealEls.push(el); });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
      }, { threshold: 0.01, rootMargin: '0px 0px -6% 0px' });
      revealEls.forEach(function (el) { io.observe(el); });
    }
    frameFns.push(sweep);
    setTimeout(sweep, 2000);
    setTimeout(sweep, 6000);
    window.addEventListener('load', function () { setTimeout(sweep, 1200); });
    // Failsafe final: nada puede quedar oculto para siempre
    setTimeout(function () { revealEls.forEach(function (el) { if (el.getBoundingClientRect().top < vh() * 1.5) reveal(el); }); }, 8000);
  }

  /* =====================================================================
     PROGRESO DE LECTURA, HEADER Y NAVEGACIÓN ACTIVA
     ===================================================================== */
  function progreso() {
    const hdr = $('#hdr');
    const links = $$('.nav a');
    const map = links.map(function (a) { return { a: a, s: $(a.getAttribute('href')) }; }).filter(function (m) { return m.s; });
    frameFns.push(function () {
      const max = document.documentElement.scrollHeight - vh();
      root.style.setProperty('--sp', max > 0 ? clamp(window.scrollY / max).toFixed(4) : 0);
      if (hdr) hdr.classList.toggle('solid', window.scrollY > 80);
      let cur = null;
      map.forEach(function (m) {
        const r = m.s.getBoundingClientRect();
        if (r.top < vh() * 0.4 && r.bottom > vh() * 0.4) cur = m.a;
      });
      links.forEach(function (a) { a.classList.toggle('active', a === cur); });
    });
  }

  /* =====================================================================
     MENÚ MÓVIL
     ===================================================================== */
  function menu() {
    const b = $('#burger'), m = $('#menu');
    if (!b || !m) return;
    function set(open) {
      root.classList.toggle('menu-open', open);
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    }
    b.addEventListener('click', function () { set(!root.classList.contains('menu-open')); });
    $$('a', m).forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
    window.addEventListener('resize', function () { if (vw() >= 1024) set(false); });
  }

  /* =====================================================================
     HERO · CANVAS DE AGUA, CUADRÍCULA, POLVO DE CAL Y ONDAS
     ===================================================================== */
  let heroVisible = true;
  function heroCanvas() {
    const cv = $('#heroCanvas'), hero = $('.hero');
    if (!cv || !hero) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    let W = 0, H = 0, dpr = 1, running = false, raf = 0;
    let lines = [], parts = [];
    const ripples = [];
    let px = .5, py = .5, sx = .5, sy = .5, lastRipple = 0, lastX = 0, lastY = 0;

    function build() {
      const mobile = vw() < 700;
      lines = [];
      const n = mobile ? 6 : 9;
      for (let i = 0; i < n; i++) {
        lines.push({
          base: H * (0.18 + 0.74 * i / (n - 1)),
          A1: 12 + Math.random() * 14, A2: 6 + Math.random() * 8,
          f1: 0.004 + Math.random() * 0.004, f2: 0.009 + Math.random() * 0.006,
          v1: 0.3 + Math.random() * 0.5, v2: 0.25 + Math.random() * 0.4,
          ph: Math.random() * 6.28, a: 0.05 + Math.random() * 0.11
        });
      }
      parts = [];
      const pc = mobile ? 18 : 40;
      for (let i = 0; i < pc; i++) {
        parts.push({ x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 1.8, vy: 6 + Math.random() * 14, ph: Math.random() * 6.28, sw: 8 + Math.random() * 18, a: .15 + Math.random() * .3 });
      }
    }
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = hero.clientWidth; H = hero.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
      if (!running) draw(performance.now() / 1000, 0.016);
    }
    function addRipple(x, y) {
      if (ripples.length >= 6) ripples.shift();
      ripples.push({ x: x, y: y, t: performance.now() });
    }
    let prev = 0;
    function draw(t, dt) {
      ctx.clearRect(0, 0, W, H);
      sx += (px - sx) * 0.05; sy += (py - sy) * 0.05;
      // (a) cuadrícula de plano con parallax
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(189,239,252,.06)';
      const ox = (sx - .5) * -24, oy = (sy - .5) * -24, g = 56;
      ctx.beginPath();
      for (let x = (ox % g) - g; x < W + g; x += g) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
      for (let y = (oy % g) - g; y < H + g; y += g) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
      ctx.stroke();
      // (b) líneas cáusticas de agua
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < lines.length; i++) {
        const L = lines[i];
        ctx.strokeStyle = 'rgba(25,198,242,' + L.a + ')';
        ctx.beginPath();
        for (let x = 0; x <= W + 8; x += 8) {
          const y = L.base + L.A1 * Math.sin(x * L.f1 + t * L.v1 + L.ph) + L.A2 * Math.sin(x * L.f2 - t * L.v2) + (sy - .5) * 14;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // (c) polvo de cal
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.y -= p.vy * dt;
        if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
        const x = p.x + Math.sin(t * 0.6 + p.ph) * p.sw;
        ctx.fillStyle = 'rgba(243,239,230,' + p.a + ')';
        ctx.beginPath(); ctx.arc(x, p.y, p.r, 0, 6.283); ctx.fill();
      }
      // (d) ondas del puntero
      const now = performance.now();
      for (let i = ripples.length - 1; i >= 0; i--) {
        const age = (now - ripples[i].t) / 2200;
        if (age >= 1) { ripples.splice(i, 1); continue; }
        ctx.strokeStyle = 'rgba(25,198,242,' + (0.4 * (1 - age)).toFixed(3) + ')';
        ctx.lineWidth = 1.5;
        for (let k = 0; k < 3; k++) {
          const r = age * 170 - k * 22;
          if (r > 0) { ctx.beginPath(); ctx.arc(ripples[i].x, ripples[i].y, r, 0, 6.283); ctx.stroke(); }
        }
      }
    }
    function loop(now) {
      if (!running) return;
      const t = now / 1000, dt = Math.min(0.05, t - prev || 0.016);
      prev = t;
      draw(t, dt);
      raf = requestAnimationFrame(loop);
    }
    function update() {
      const should = heroVisible && !document.hidden && !reduce;
      if (should && !running) { running = true; prev = performance.now() / 1000; raf = requestAnimationFrame(loop); }
      else if (!should && running) { running = false; cancelAnimationFrame(raf); }
    }
    size();
    window.addEventListener('resize', size);
    document.addEventListener('visibilitychange', update);
    frameFns.push(update);
    update();

    function point(e) {
      const r = hero.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      px = clamp(x / W); py = clamp(y / H);
      const now = performance.now();
      if (now - lastRipple > 300 && Math.hypot(x - lastX, y - lastY) > 60) { addRipple(x, y); lastRipple = now; lastX = x; lastY = y; }
    }
    hero.addEventListener('pointermove', point, { passive: true });
    hero.addEventListener('pointerdown', function (e) {
      const r = hero.getBoundingClientRect();
      addRipple(e.clientX - r.left, e.clientY - r.top);
    }, { passive: true });
  }

  /* =====================================================================
     HERO · SALIDA POR SCROLL E INCLINACIÓN 3D DE LA LÁMINA
     ===================================================================== */
  function heroScroll() {
    const hero = $('.hero'), tilt = $('#tiltbox'), art = $('#heroArt');
    if (!hero) return;
    frameFns.push(function () {
      const y = window.scrollY, H = vh();
      heroVisible = y < H * 1.1;
      root.style.setProperty('--hp', clamp(y / (H * 0.8)).toFixed(3));
      // En móvil la lámina se inclina con el scroll
      if (tilt && !fine && art) {
        const r = art.getBoundingClientRect();
        const p = clamp((H - r.top) / (H + r.height));
        tilt.style.setProperty('--rx', ((p - .5) * -10).toFixed(2) + 'deg');
      }
    });
    if (tilt && fine && art && !reduce) {
      art.addEventListener('pointermove', function (e) {
        const r = art.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
        tilt.style.setProperty('--ry', (nx * 12).toFixed(2) + 'deg');
        tilt.style.setProperty('--rx', (ny * -12).toFixed(2) + 'deg');
      });
      art.addEventListener('pointerleave', function () {
        tilt.style.setProperty('--ry', '0deg'); tilt.style.setProperty('--rx', '0deg');
      });
    }
  }

  /* =====================================================================
     MANIFIESTO (lectura palabra por palabra) + REGLA DE 40 AÑOS
     ===================================================================== */
  function manifiesto() {
    const p = $('#manifP');
    if (!p) return;
    // Divide cada texto en spans de palabra, respetando las palabras clave (.kw)
    const words = [];
    function wrapText(node, kwParent) {
      Array.from(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          const parts = n.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const s = document.createElement('span');
            s.className = 'w'; s.textContent = part;
            frag.appendChild(s); words.push({ el: s, kw: kwParent });
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.classList.contains('kw')) {
          wrapText(n, n);
        }
      });
    }
    wrapText(p, null);
    const total = words.length;
    function upd() {
      const r = p.getBoundingClientRect(), H = vh();
      const prog = clamp((H * 0.85 - r.top) / (H * 0.35 + r.height));
      words.forEach(function (w, i) {
        const on = prog >= (i + 1) / (total + 1) * 0.96;
        w.el.classList.toggle('on', on);
        if (w.kw) { const last = words.filter(function (x) { return x.kw === w.kw; }); if (w.el === last[last.length - 1].el) w.kw.classList.toggle('on', on); }
      });
    }
    frameFns.push(upd);
    upd();
  }

  function regla() {
    const el = $('#regla');
    if (!el) return;
    const ruler = $('.regla__ruler', el), num = $('#reglaN'), flags = $$('.flag', el);
    function upd() {
      const r = ruler.getBoundingClientRect(), H = vh();
      const p = clamp((H * 0.9 - r.top) / (H * 0.5));
      el.style.setProperty('--p', p.toFixed(4));
      if (num) num.textContent = String(Math.round(p * 40));
      flags.forEach(function (f) { f.classList.toggle('on', p * 100 >= parseFloat(f.getAttribute('data-at'))); });
    }
    frameFns.push(upd);
    upd();
  }

  /* =====================================================================
     SERVICIOS · CARRIL (fijado en escritorio, scroll nativo en móvil)
     ===================================================================== */
  function carril() {
    const c = $('#carril'), view = $('#carrilView'), track = $('#carrilTrack');
    if (!c || !view || !track) return;
    const cards = $$('.scard', track), fill = $('#carrilFill'), cur = $('#carrilCur');
    let pinned = false, maxShift = 0;

    function measure() {
      const should = vw() >= 1024;
      if (should) {
        c.classList.add('pin');
        const cs = getComputedStyle(view);
        const padL = parseFloat(cs.paddingLeft) || 0, padR = parseFloat(cs.paddingRight) || 0;
        maxShift = Math.max(0, track.scrollWidth - (view.clientWidth - padL - padR));
        c.style.setProperty('--max', maxShift);
        c.style.setProperty('--ch', (maxShift + vh()) + 'px');
        pinned = true;
      } else {
        c.classList.remove('pin');
        c.style.removeProperty('--ch'); c.style.removeProperty('--max');
        pinned = false;
      }
    }
    function upd() {
      let p = 0;
      if (pinned) {
        const r = c.getBoundingClientRect();
        p = clamp(-r.top / Math.max(1, r.height - vh()));
      } else {
        const max = view.scrollWidth - view.clientWidth;
        p = max > 0 ? clamp(view.scrollLeft / max) : 0;
      }
      c.style.setProperty('--p', p.toFixed(4));
      if (fill) fill.parentNode.style.setProperty('--p', p.toFixed(4));
      // tarjeta activa = la más cercana al centro de la vista
      const vr = view.getBoundingClientRect(), center = vr.left + vr.width / 2;
      let best = 0, bd = 1e9;
      cards.forEach(function (card, i) {
        const r = card.getBoundingClientRect();
        const d = Math.abs(r.left + r.width / 2 - center);
        if (d < bd) { bd = d; best = i; }
      });
      if (pinned) best = Math.round(p * (cards.length - 1));
      cards.forEach(function (card, i) { card.classList.toggle('is-active', i === best); });
      if (cur) cur.textContent = String(best + 1).padStart(2, '0');
    }
    measure(); upd();
    frameFns.push(upd);
    view.addEventListener('scroll', requestFrame, { passive: true });
    window.addEventListener('resize', function () { measure(); requestFrame(); });
    window.addEventListener('load', function () { measure(); requestFrame(); });
    // las fotos lazy pueden cambiar el ancho del carril
    $$('img', track).forEach(function (im) { im.addEventListener('load', function () { measure(); requestFrame(); }); });
  }

  /* =====================================================================
     ZOOM DE IMAGEN (obra a escala real)
     ===================================================================== */
  function zoom() {
    const z = $('#escala');
    if (!z) return;
    frameFns.push(function () {
      const r = z.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - vh()));
      z.style.setProperty('--p', p.toFixed(4));
      z.style.setProperty('--q', clamp(p / 0.7).toFixed(4));
    });
  }

  /* =====================================================================
     PROCESO (narrativa pegajosa)
     ===================================================================== */
  function proceso() {
    const steps = $$('.step[data-step]'), layers = $$('.stage__layer'), list = $('#steps');
    if (!steps.length || !layers.length) return;
    const num = $('#stNum'), cur = $('#stCur'), stage = $('#stage');
    let active = -1;
    function setActive(i) {
      if (i === active) return;
      active = i;
      steps.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
      layers.forEach(function (l, k) { l.classList.toggle('on', k <= i); });
      const t = String(i + 1).padStart(2, '0');
      if (num) num.textContent = t;
      if (cur) cur.textContent = t;
    }
    frameFns.push(function () {
      const H = vh();
      // línea de activación: centro de la ventana (en móvil, bajo el escenario fijo)
      let line = H * 0.5;
      if (vw() < 1024 && stage) line = stage.getBoundingClientRect().bottom + H * 0.18;
      let best = 0, bd = 1e9;
      steps.forEach(function (s, i) {
        const r = s.getBoundingClientRect();
        const d = Math.abs((r.top + r.height / 2) - line);
        if (d < bd) { bd = d; best = i; }
      });
      const lr = list.getBoundingClientRect();
      if (lr.top > line) best = 0;
      setActive(best);
      list.style.setProperty('--rp', clamp((H * 0.5 - lr.top) / lr.height).toFixed(4));
    });
  }

  /* =====================================================================
     COMPARADOR «DEL CONCRETO AL AGUA»
     ===================================================================== */
  function comparador() {
    const c = $('#cmp'), input = $('#cmpRange');
    if (!c || !input) return;
    let x = 50, dragging = false, auto = null, interacted = false;
    function set(v) { x = clamp(v, 0, 100); c.style.setProperty('--x', x.toFixed(2) + '%'); input.value = Math.round(x); }
    function fromEvent(e) { const r = c.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); }
    c.addEventListener('pointerdown', function (e) {
      interacted = true; if (auto) cancelAnimationFrame(auto);
      dragging = true; try { c.setPointerCapture(e.pointerId); } catch (_) {}
      fromEvent(e);
    });
    c.addEventListener('pointermove', function (e) { if (dragging) fromEvent(e); });
    const stop = function () { dragging = false; };
    c.addEventListener('pointerup', stop); c.addEventListener('pointercancel', stop);
    input.addEventListener('input', function () { interacted = true; set(parseFloat(input.value)); });
    // Demostración automática al entrar en vista (una vez)
    function demo() {
      if (reduce) return;
      const keys = [[0, 50], [900, 25], [2100, 75], [3000, 50]];
      const t0 = performance.now();
      (function step(now) {
        if (interacted) return;
        const t = now - t0;
        let v = 50;
        for (let i = 0; i < keys.length - 1; i++) {
          if (t >= keys[i][0] && t <= keys[i + 1][0]) {
            const k = (t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]);
            const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
            v = keys[i][1] + (keys[i + 1][1] - keys[i][1]) * e; break;
          }
        }
        set(v);
        if (t < keys[keys.length - 1][0]) auto = requestAnimationFrame(step);
      })(t0);
    }
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { demo(); io.disconnect(); } }, { threshold: 0.45 });
      io.observe(c);
    }
  }

  /* =====================================================================
     GALERÍA · PARALLAX INTERNO + LIGHTBOX (FLIP con WAAPI)
     ===================================================================== */
  function galeria() {
    const tiles = $$('.tile[data-i]');
    if (!tiles.length) return;
    frameFns.push(function () {
      const H = vh();
      tiles.forEach(function (t) {
        const r = t.getBoundingClientRect();
        if (r.bottom < -50 || r.top > H + 50) return;
        t.style.setProperty('--tp', clamp((H - r.top) / (H + r.height)).toFixed(3));
      });
    });

    const lb = $('#lb'), img = $('#lbImg'), cap = $('#lbCap'), count = $('#lbCount'), cta = $('#lbCta');
    if (!lb) return;
    const captions = ['Piscina con pérgola y cascada', 'Aplanado de barda', 'Piscina entre jardín', 'Barda aplanada', 'Piscina con fachada de color', 'Casa de dos niveles en obra gris', 'Borde y agua de piscina', 'Excavación con compresor', 'Barda de block con andamio'];
    const hasDialog = typeof lb.showModal === 'function';
    let idx = 0, lastTile = null;

    function show(i, animateFrom) {
      idx = (i + tiles.length) % tiles.length;
      const t = tiles[idx], im = $('img', t);
      img.src = im.currentSrc || im.src;
      img.alt = im.alt;
      img.width = im.naturalWidth || im.width; img.height = im.naturalHeight || im.height;
      cap.textContent = captions[idx] + ' · Obra real';
      count.textContent = String(idx + 1).padStart(2, '0') + '/' + String(tiles.length).padStart(2, '0');
      if (cta && WHATSAPP) cta.href = waUrl('Hola, vi la foto «' + captions[idx] + '» en su página y quiero algo así.');
      if (animateFrom && !reduce && img.animate) {
        const go = function () {
          const to = img.getBoundingClientRect(), from = animateFrom.getBoundingClientRect();
          if (!to.width || !from.width) return;
          img.animate([
            { transform: 'translate(' + (from.left - to.left) + 'px,' + (from.top - to.top) + 'px) scale(' + (from.width / to.width) + ',' + (from.height / to.height) + ')', opacity: .6 },
            { transform: 'none', opacity: 1 }
          ], { duration: 550, easing: 'cubic-bezier(.2,.7,.2,1)' });
        };
        if (img.complete) go(); else img.onload = go;
      } else if (img.animate && !reduce) {
        img.animate([{ opacity: 0, transform: 'translateX(20px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' });
      }
    }
    function open(i, tile) {
      lastTile = tile;
      if (hasDialog) { if (!lb.open) lb.showModal(); } else { lb.setAttribute('open', ''); }
      root.classList.add('menu-open');   // bloquea el scroll del fondo
      show(i, tile);
    }
    function close() {
      if (hasDialog) { if (lb.open) lb.close(); } else { lb.removeAttribute('open'); }
      root.classList.remove('menu-open');
      if (lastTile) lastTile.focus({ preventScroll: true });
    }
    tiles.forEach(function (t, i) { t.addEventListener('click', function () { open(i, t); }); });
    $('#lbClose').addEventListener('click', close);
    $('#lbPrev').addEventListener('click', function () { show(idx - 1); });
    $('#lbNext').addEventListener('click', function () { show(idx + 1); });
    lb.addEventListener('close', function () { root.classList.remove('menu-open'); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.hasAttribute('open')) return;
      if (e.key === 'ArrowLeft') show(idx - 1);
      else if (e.key === 'ArrowRight') show(idx + 1);
      else if (e.key === 'Escape' && !hasDialog) close();
    });
    // Deslizar con el dedo
    let sx0 = null;
    lb.addEventListener('pointerdown', function (e) { sx0 = e.clientX; });
    lb.addEventListener('pointerup', function (e) {
      if (sx0 === null) return;
      const dx = e.clientX - sx0; sx0 = null;
      if (Math.abs(dx) > 60) show(idx + (dx < 0 ? 1 : -1));
    });
  }

  /* =====================================================================
     TARJETAS 3D (solo con ratón fino)
     ===================================================================== */
  function tilt() {
    if (!fine || reduce) return;
    $$('.tcard__in').forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        const r = c.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
        c.style.setProperty('--ry', ((nx - .5) * 16).toFixed(2) + 'deg');
        c.style.setProperty('--rx', ((.5 - ny) * 16).toFixed(2) + 'deg');
        c.style.setProperty('--mx', (nx * 100).toFixed(1) + '%');
        c.style.setProperty('--my', (ny * 100).toFixed(1) + '%');
      });
      c.addEventListener('pointerleave', function () { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
    });
  }

  /* =====================================================================
     BOTONES MAGNÉTICOS
     ===================================================================== */
  function magnetico() {
    if (!fine || reduce) return;
    $$('[data-mag]').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        const r = b.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        b.style.setProperty('--mx', (clamp(dx, -1, 1) * 8).toFixed(1) + 'px');
        b.style.setProperty('--my', (clamp(dy, -1, 1) * 8).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', function () { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
    });
  }

  /* =====================================================================
     FAQ (apertura animada sobre <details>)
     ===================================================================== */
  function faq() {
    $$('#faqList details').forEach(function (d) {
      const sum = $('summary', d);
      sum.addEventListener('click', function (e) {
        e.preventDefault();
        if (!d.open) {
          // cierra las demás para mantener el orden visual
          $$('#faqList details.is-open').forEach(function (o) { if (o !== d) closeIt(o); });
          d.open = true;
          requestAnimationFrame(function () { requestAnimationFrame(function () { d.classList.add('is-open'); }); });
        } else { closeIt(d); }
      });
    });
    function closeIt(d) {
      d.classList.remove('is-open');
      setTimeout(function () { if (!d.classList.contains('is-open')) d.open = false; }, 460);
    }
  }

  /* =====================================================================
     FORMULARIO POR PASOS → WHATSAPP
     ===================================================================== */
  function formulario() {
    const form = $('#form');
    if (!form) return;
    const steps = $$('.fstep', form), dots = $$('#fprog b'), fill = $('#fprogFill'), prog = $('#fprog');
    const back = $('#fback'), next = $('#fnext'), send = $('#fsend'), err = $('#ferr'), done = $('#fdone'), card = $('#fcard');
    let cur = 0;

    function go(n) {
      cur = clamp(n, 0, steps.length - 1);
      steps.forEach(function (s, i) { s.classList.toggle('is-active', i === cur); });
      dots.forEach(function (d, i) { d.classList.toggle('on', i <= cur); });
      if (prog) prog.style.setProperty('--fp', (cur / (steps.length - 1)).toFixed(2));
      back.hidden = cur === 0;
      next.hidden = cur === steps.length - 1;
      send.hidden = cur !== steps.length - 1 || !WHATSAPP;
      err.textContent = '';
    }
    function valid() {
      if (cur === 0 && !$$('input[name=obra]:checked', form).length) { err.textContent = 'Elige al menos una opción para continuar.'; return false; }
      if (cur === 2 && !form.nombre.value.trim()) { err.textContent = 'Dinos tu nombre para saber cómo llamarte.'; form.nombre.focus(); return false; }
      err.textContent = ''; return true;
    }
    next.addEventListener('click', function () { if (valid()) go(cur + 1); });
    back.addEventListener('click', function () { go(cur - 1); });
    form.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); if (cur < steps.length - 1) { if (valid()) go(cur + 1); } else form.requestSubmit(); }
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!valid() || !WHATSAPP) return;
      const obras = $$('input[name=obra]:checked', form).map(function (i) { return i.value; }).join(', ');
      const esp = ($('input[name=espacio]:checked', form) || {}).value || 'no especificado';
      const zona = form.zona.value.trim() || 'no indicada';
      const det = form.mensaje.value.trim() || 'sin detalles';
      const msg = 'Hola, soy ' + form.nombre.value.trim() + '. Quiero cotizar: ' + obras + '. Es para: ' + esp + '. Zona: ' + zona + '. Detalles: ' + det + '. Los vi en su página web.';
      const url = waUrl(msg);
      form.hidden = true; done.hidden = false;
      const retry = $('#fretry'); if (retry) { retry.href = url; retry.target = '_blank'; }
      confeti(card);
      window.open(url, '_blank', 'noopener');
    });
    go(0);
  }
  function confeti(host) {
    if (reduce || !host.animate) return;
    for (let i = 0; i < 26; i++) {
      const l = document.createElement('i');
      l.className = 'confetti';
      const w = 14 + Math.random() * 30, a = Math.random() * 6.283, d = 80 + Math.random() * 170;
      l.style.width = w + 'px';
      if (i % 4 === 0) l.style.background = '#F5A23A';
      host.appendChild(l);
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d;
      l.animate([
        { transform: 'translate(-50%,-50%) rotate(' + (a * 57.3) + 'deg) scaleX(.2)', opacity: 1 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + (a * 57.3) + 'deg) scaleX(1)', opacity: 0 }
      ], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' }).onfinish = function () { l.remove(); };
    }
  }

  /* =====================================================================
     CONTACTO · COPIAR TELÉFONO + TOAST
     ===================================================================== */
  function toast(msg) {
    const t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }
  function contacto() {
    const b = $('#copyTel');
    if (!b) return;
    b.addEventListener('click', function () {
      const txt = '(999) 184 63 31';
      const ok = function () { toast('Teléfono copiado'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () { fallback(); });
      else fallback();
      function fallback() {
        const ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); ok(); } catch (_) { toast('Copia: ' + txt); }
        ta.remove();
      }
    });
  }

  /* =====================================================================
     CIERRE · WORDMARK QUE SE LLENA + VOLVER ARRIBA
     ===================================================================== */
  function cierre() {
    const w = $('#wordmark');
    if (w) frameFns.push(function () {
      const r = w.getBoundingClientRect(), H = vh();
      const p = clamp((H - r.top) / (H * 0.55));
      w.style.setProperty('--wp', (p * 108).toFixed(1) + '%');
    });
    const t = $('#toTop');
    if (t) t.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  }

  /* =====================================================================
     ARRANQUE
     ===================================================================== */
  safe('whatsapp', whatsapp);
  safe('menu', menu);
  safe('revelado', revelado);
  safe('progreso', progreso);
  safe('heroCanvas', heroCanvas);
  safe('heroScroll', heroScroll);
  safe('manifiesto', manifiesto);
  safe('regla', regla);
  safe('carril', carril);
  safe('zoom', zoom);
  safe('proceso', proceso);
  safe('comparador', comparador);
  safe('galeria', galeria);
  safe('tilt', tilt);
  safe('magnetico', magnetico);
  safe('faq', faq);
  safe('formulario', formulario);
  safe('contacto', contacto);
  safe('cierre', cierre);
  runFrame();
  safe('cargador', cargador);
})();
