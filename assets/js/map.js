/* Vizantu Pet — a cidade do mapa: ruas, quarteirões, rota do tutor e câmera.
   O chão é um SVG estático dentro de um plano inclinado em 3D (CSS).
   Pinos, lugares e o tutor são HTML por cima, projetados a cada quadro,
   para ficarem em pé mesmo com o chão inclinado. */
window.VPMap = (() => {
  const W = 2020, H = 1290, PAD = 820, PW = W + PAD * 2, PH = H + PAD * 2;
  const X = [-780, -480, -180, 120, 420, 700, 1010, 1300, 1620, 1900, 2240, 2540, 2840];
  const Y = [-740, -450, -170, 110, 380, 640, 900, 1180, 1500, 1800, 2100];
  const AVE = new Set(['x1010', 'y640']);
  const sw = (axis, v) => AVE.has(axis + v) ? 58 : 36;
  const PARKS = new Set(['4,5', '7,3', '1,7', '10,2', '6,8']);
  const NAMES = [
    ['y', 380, 'RUA DAS FLORES', 760], ['y', 640, 'AVENIDA BRASIL', 1460], ['y', 900, 'RUA GOIÁS', 1180],
    ['y', 1180, 'RUA SETE', 1440], ['y', 110, 'RUA BAHIA', 860], ['x', 1010, 'AVENIDA CENTRAL', 300],
    ['x', 420, 'RUA DO PARQUE', 1030], ['x', 1620, 'RUA DA MATRIZ', 1080], ['x', 1900, 'RUA DO COMÉRCIO', 520]
  ];

  // rota do tutor: [x, y, parada]
  const R = [
    [230, 380], [300, 380, 'instagram'], [420, 380], [420, 520, 'google'], [420, 640], [560, 640, 'gmb'],
    [700, 640], [700, 900], [850, 900, 'reclame'], [1010, 900], [1010, 640], [1150, 640, 'cidade'],
    [1300, 640], [1300, 380], [1460, 380, 'tiktok'], [1620, 380], [1620, 640], [1620, 770, 'site'],
    [1620, 900], [1760, 900, 'whatsapp'], [1900, 900], [1900, 1040, 'compra'],
    [1900, 1180], [120, 1180], [120, 380], [230, 380, 'recompra']
  ];
  const LABEL = {
    instagram: 'Instagram', google: 'Google', gmb: 'Perfil no Google', reclame: 'Reclame Aqui', cidade: 'App da cidade',
    tiktok: 'TikTok', site: 'Site', whatsapp: 'WhatsApp'
  };
  const PLACES = [
    { k: 'recompra', cls: 'home', x: 205, y: 340, html: '<span class="pl-ico"><svg><use href="#i-home"/></svg></span><span class="pin-l">Casa da tutora</span>' },
    { k: 'compra', cls: 'store', x: 1975, y: 1046, html: '<img src="assets/img/icones/03-fachada-do-pet-shop.webp" alt="" width="96" height="96"><span class="pin-l">Seu pet shop</span>' },
    { k: '', cls: 'rival', x: 752, y: 770, html: '<img src="assets/img/icones/13-loja-fisica.webp" alt="" width="64" height="64"><span class="pin-l">Concorrente</span>' },
    { k: '', cls: 'rival', x: 1350, y: 520, html: '<img src="assets/img/icones/13-loja-fisica.webp" alt="" width="64" height="64"><span class="pin-l">Concorrente</span>' }
  ];

  // comprimentos ao longo da rota
  const cum = [0];
  for (let i = 1; i < R.length; i++) cum.push(cum[i - 1] + Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]));
  const TOTAL = cum[cum.length - 1];
  const STOPS = [];
  R.forEach((p, i) => { if (p[2]) STOPS.push({ k: p[2], at: cum[i], x: p[0], y: p[1] }); });
  const RETURN_FROM = STOPS.find(s => s.k === 'compra').at;
  function pointAt(d) {
    d = Math.max(0, Math.min(TOTAL, d));
    let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const a = R[i - 1], b = R[i], seg = cum[i] - cum[i - 1] || 1, t = (d - cum[i - 1]) / seg;
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, dx: Math.sign(b[0] - a[0]), dy: Math.sign(b[1] - a[1]) };
  }

  /* ---------- o chão (SVG estático, gerado uma vez) ---------- */
  let WORLD = null;
  function world() {
    if (WORLD) return WORLD;
    let s = 7;
    const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    const o = [];
    o.push(`<rect x="${-PAD}" y="${-PAD}" width="${PW}" height="${PH}" fill="#0D0D0D"/>`);
    // quarteirões
    for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Y.length - 1; j++) {
      const x0 = X[i] + sw('x', X[i]) / 2 + 8, x1 = X[i + 1] - sw('x', X[i + 1]) / 2 - 8;
      const y0 = Y[j] + sw('y', Y[j]) / 2 + 8, y1 = Y[j + 1] - sw('y', Y[j + 1]) / 2 - 8;
      if (PARKS.has(i + ',' + j)) {
        o.push(`<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="18" fill="#141414"/>`);
        o.push(`<path d="M${x0 + 20} ${y1 - 30} C ${x0 + (x1 - x0) * .4} ${y0 + 40}, ${x0 + (x1 - x0) * .6} ${y1 - 20}, ${x1 - 20} ${y0 + 30}" fill="none" stroke="#232323" stroke-width="10" stroke-linecap="round"/>`);
        for (let t = 0; t < 26; t++) {
          const tx = x0 + 20 + rnd() * (x1 - x0 - 40), ty = y0 + 20 + rnd() * (y1 - y0 - 40), r = 9 + rnd() * 9;
          o.push(`<circle cx="${tx.toFixed(1)}" cy="${(ty + 4).toFixed(1)}" r="${r.toFixed(1)}" fill="#080808"/><circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="${r.toFixed(1)}" fill="#262626"/>`);
        }
        continue;
      }
      o.push(`<rect x="${x0 - 6}" y="${y0 - 6}" width="${x1 - x0 + 12}" height="${y1 - y0 + 12}" rx="10" fill="#101010"/>`);
      const lots = [];
      (function split(x, y, w, h, d) {
        if (d > 3 || (w < 120 && h < 120) || (d > 1 && rnd() < .2)) { lots.push([x, y, w, h]); return; }
        const vert = w > h ? rnd() < .8 : rnd() < .2;
        const r = .35 + rnd() * .3, g = 8;
        if (vert) { const a = w * r; split(x, y, a - g / 2, h, d + 1); split(x + a + g / 2, y, w - a - g / 2, h, d + 1); }
        else { const a = h * r; split(x, y, w, a - g / 2, d + 1); split(x, y + a + g / 2, w, h - a - g / 2, d + 1); }
      })(x0, y0, x1 - x0, y1 - y0, 0);
      const roofs = ['#1D1D1D', '#222222', '#1A1A1A', '#272727', '#1F1F1F'];
      lots.forEach(([x, y, w, h]) => {
        if (w < 14 || h < 14) return;
        const e = 6 + rnd() * 16;
        o.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="#060606"/>`);
        o.push(`<rect x="${x.toFixed(1)}" y="${(y - e).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${roofs[Math.floor(rnd() * roofs.length)]}"/>`);
      });
    }
    // rio, por baixo das ruas (as ruas viram pontes)
    o.push('<path d="M-640 1100 C -300 1040, -80 990, 100 990 S 300 1130, 640 1075 S 1080 1000, 1250 1125 S 1430 1420, 1560 1900" fill="none" stroke="#0A0A0A" stroke-width="104" stroke-linecap="round"/>');
    o.push('<path d="M-640 1100 C -300 1040, -80 990, 100 990 S 300 1130, 640 1075 S 1080 1000, 1250 1125 S 1430 1420, 1560 1900" fill="none" stroke="#17131F" stroke-width="80" stroke-linecap="round"/>');
    o.push('<path d="M-640 1100 C -300 1040, -80 990, 100 990 S 300 1130, 640 1075 S 1080 1000, 1250 1125 S 1430 1420, 1560 1900" fill="none" stroke="#3A2D5C" stroke-width="2" stroke-dasharray="26 40" opacity=".8"/>');
    // ruas
    X.forEach(x => o.push(`<line x1="${x}" y1="${-PAD}" x2="${x}" y2="${H + PAD}" stroke="${AVE.has('x' + x) ? '#383838' : '#2B2B2B'}" stroke-width="${sw('x', x)}"/>`));
    Y.forEach(y => o.push(`<line x1="${-PAD}" y1="${y}" x2="${W + PAD}" y2="${y}" stroke="${AVE.has('y' + y) ? '#383838' : '#2B2B2B'}" stroke-width="${sw('y', y)}"/>`));
    o.push(`<line x1="1010" y1="${-PAD}" x2="1010" y2="${H + PAD}" stroke="#8A8A8A" stroke-opacity=".35" stroke-width="2" stroke-dasharray="20 18"/>`);
    o.push(`<line x1="${-PAD}" y1="640" x2="${W + PAD}" y2="640" stroke="#8A8A8A" stroke-opacity=".35" stroke-width="2" stroke-dasharray="20 18"/>`);
    // nomes das ruas
    NAMES.forEach(([a, v, t, at]) => {
      const tr = a === 'y' ? `translate(${at} ${v + 6})` : `translate(${v - 6} ${at}) rotate(-90)`;
      o.push(`<text transform="${tr}" font-family="Archivo,sans-serif" font-size="15" font-weight="600" letter-spacing="3" fill="#FFFFFF" fill-opacity=".3" text-anchor="middle">${t}</text>`);
    });
    WORLD = o.join('');
    return WORLD;
  }

  const routeD = 'M' + R.map(p => p[0] + ' ' + p[1]).join(' L');

  /* ---------- uma cidade montada num elemento ---------- */
  function create(el, opt) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.classList.add('city');
    el.innerHTML = `<div class="plane">
      <svg class="ground" width="${PW}" height="${PH}" viewBox="${-PAD} ${-PAD} ${PW} ${PH}">${world()}</svg>
      <svg class="trail" width="${PW}" height="${PH}" viewBox="${-PAD} ${-PAD} ${PW} ${PH}">
        <path class="r-all" d="${routeD}"/><path class="r-glow" d="${routeD}"/><path class="r-done" d="${routeD}"/>
      </svg></div><div class="ovl"></div>`;
    const plane = el.querySelector('.plane'), ovl = el.querySelector('.ovl');
    const done = el.querySelector('.r-done'), glow = el.querySelector('.r-glow');
    [done, glow].forEach(p => { p.style.strokeDasharray = TOTAL + ' ' + TOTAL; p.style.strokeDashoffset = TOTAL; });

    const marks = [];
    const add = (x, y, cls, html, k, base = 1) => {
      const m = document.createElement('div');
      m.className = 'mk ' + cls;
      m.innerHTML = `<div class="mk-in">${html}</div>`;
      ovl.appendChild(m);
      const o = { el: m, x, y, k, base };
      marks.push(o);
      return o;
    };
    PLACES.forEach(p => add(p.x, p.y, 'place ' + p.cls, p.html, p.k, p.cls === 'rival' ? .8 : 1));
    STOPS.forEach(s => {
      if (!LABEL[s.k]) return;
      add(s.x, s.y, 'pin', `<span class="pin-h"><svg><use href="#i-${s.k}"/></svg></span><span class="pin-l">${LABEL[s.k]}</span>`, s.k);
    });
    const walker = add(0, 0, 'walker', '<i class="w-ring"></i><span class="w-dot"></span>', '', 1);
    const call = opt.callouts ? add(0, 0, 'callout', '<b></b><small></small>', '', 1) : null;
    if (call) call.el.style.opacity = 0;

    let w = 0, h = 0, cam = { x: 0, y: 0 }, view = null, dist = 0, pause = 0, stopIdx = 0, playing = true, visible = true, last = 0, callKey = '';
    const byKey = k => marks.filter(m => m.k === k);

    function layout() {
      w = el.clientWidth; h = el.clientHeight;
      view = opt.view(w, h);
      el.style.perspective = view.persp + 'px';
      el.style.perspectiveOrigin = `${view.ox * w}px ${view.oy * h}px`;
      if (!view.follow) { cam.x = view.cx; cam.y = view.cy; }
    }
    function proj(x, y) {
      const t = view.tilt * Math.PI / 180, s = view.scale;
      const lx = (x - cam.x) * s, ly = (y - cam.y) * s;
      const ax = view.ax * w, ay = view.ay * h, ox = view.ox * w, oy = view.oy * h;
      const X0 = ax + lx, Y0 = ay + ly * Math.cos(t), Z = ly * Math.sin(t);
      const f = view.persp / (view.persp - Z);
      return [ox + (X0 - ox) * f, oy + (Y0 - oy) * f, f];
    }
    function draw() {
      const s = view.scale;
      plane.style.transform = `translate(${view.ax * w}px,${view.ay * h}px) rotateX(${view.tilt}deg) scale(${s}) translate(${-(cam.x + PAD)}px,${-(cam.y + PAD)}px)`;
      const off = Math.max(0, TOTAL - dist);
      done.style.strokeDashoffset = off; glow.style.strokeDashoffset = off;
      const p = pointAt(dist);
      walker.x = p.x; walker.y = p.y;
      if (call) { const t = byKey(callKey)[0]; if (t) { call.x = t.x; call.y = t.y; } }
      for (const m of marks) {
        const [px, py, f] = proj(m.x, m.y);
        const k = Math.max(.42, Math.min(1.25, f * view.mk * m.base));
        const out = px < -120 || px > w + 120 || py < -60 || py > h + 160;
        m.el.style.visibility = out ? 'hidden' : '';
        if (out) continue;
        m.el.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) scale(${k.toFixed(3)})`;
        m.el.style.zIndex = m === call ? 9999 : m === walker ? 9000 : Math.round(py);
        if (view.fade) m.el.style.opacity = m === call ? m.el.style.opacity : Math.max(0, Math.min(1, (py - h * view.fade) / (h * .14))).toFixed(2);
      }
    }
    function hit(i) {
      const st = STOPS[i];
      marks.forEach(m => m.el.classList.toggle('on', m.k === st.k));
      byKey(st.k).forEach(m => { m.el.classList.remove('pop'); void m.el.offsetWidth; m.el.classList.add('pop'); });
      walker.el.classList.toggle('fast', false);
      opt.onStop && opt.onStop(st.k, i);
    }
    function tick(now) {
      const dt = Math.min(64, now - (last || now)); last = now;
      if (visible && playing) {
        if (pause > 0) pause -= dt;
        else {
          const fast = dist >= RETURN_FROM && dist < TOTAL - 1;
          walker.el.classList.toggle('fast', fast);
          dist += dt * (fast ? opt.returnSpeed : opt.speed) / 1000;
          const st = STOPS[stopIdx];
          if (st && dist >= st.at) {
            dist = st.at; pause = opt.pause; hit(stopIdx); stopIdx++;
          }
          if (stopIdx >= STOPS.length && pause <= 0) { dist = 0; stopIdx = 0; opt.onLoop && opt.onLoop(); }
        }
      }
      if (visible) {
        if (view.follow) {
          const p = pointAt(dist), a = 1 - Math.exp(-dt / 420);
          cam.x += (p.x + p.dx * 60 - cam.x) * a; cam.y += (p.y + p.dy * 60 - cam.y) * a;
        }
        draw();
      }
      requestAnimationFrame(tick);
    }

    layout();
    if (view.follow) { const p = pointAt(0); cam.x = p.x; cam.y = p.y; }
    new ResizeObserver(() => { layout(); draw(); }).observe(el);
    new IntersectionObserver(e => { visible = e[0].isIntersecting; }, { rootMargin: '80px' }).observe(el);

    const api = {
      STOPS,
      setCallout(k, t, sub) {
        if (!call) return;
        callKey = k;
        call.el.querySelector('b').textContent = t;
        call.el.querySelector('small').textContent = sub;
        call.el.style.opacity = 1;
        call.el.classList.remove('pop'); void call.el.offsetWidth; call.el.classList.add('pop');
      },
      screen(k) { const m = byKey(k)[0]; if (!m) return null; const [x, y] = proj(m.x, m.y); return { x, y }; },
      play(v) { playing = v; },
      get playing() { return playing; },
      jump(i) { dist = STOPS[i].at; stopIdx = i + 1; pause = opt.pause; hit(i); if (view.follow) { const p = pointAt(dist); cam.x = p.x; cam.y = p.y; } draw(); },
      restart() { dist = 0; stopIdx = 0; pause = 0; marks.forEach(m => m.el.classList.remove('on')); opt.onLoop && opt.onLoop(); }
    };
    if (reduce) {
      // sem movimento: mostra o caminho inteiro e a loja
      playing = false; dist = RETURN_FROM; stopIdx = STOPS.findIndex(s => s.k === 'compra') + 1;
      const p = pointAt(dist); cam.x = view.follow ? p.x : cam.x; cam.y = view.follow ? p.y : cam.y;
      draw();
      opt.onReduced && opt.onReduced();
    }
    requestAnimationFrame(tick);
    return api;
  }

  return { create, STOPS, LABEL };
})();
