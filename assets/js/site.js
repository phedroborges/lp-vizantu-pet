/* Vizantu Pet — comportamento da página.
   Regra de movimento: cada seção anima uma vez ao aparecer e fica pronta.
   Rolar para cima não desfaz nada. */
{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const C = window.VP_CONFIG || {};
const brl = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR');

/* aparece uma vez: adiciona .in e esquece o elemento */
function once(els, fn, opts = { rootMargin: '0px 0px -12% 0px' }) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    e.target.classList.add('in');
    fn && fn(e.target);
  }), opts);
  els.forEach(el => el && io.observe(el));
}
/* número que sobe até o valor (só na primeira vez) */
function countTo(el, to, ms, fmt = v => Math.round(v).toLocaleString('pt-BR'), from = 0) {
  if (reduce) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const step = now => {
    const p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(from + (to - from) * e);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- cabeçalho ---------- */
const top = $('#top');
const heroSec = $('#inicio');
const onScroll = () => {
  top.classList.toggle('solid', scrollY > 40);
  document.body.classList.toggle('past-hero', scrollY > heroSec.offsetHeight - 200);
};
addEventListener('scroll', onScroll, { passive: true }); onScroll();
const contatoSec = $('#contato');
if (contatoSec) {
  new IntersectionObserver(es => {
    document.body.classList.toggle('no-contato', es.at(-1).isIntersecting);
  }, { threshold: .05 }).observe(contatoSec);
}

/* ---------- 1. hero: a cidade ---------- */
const NOTES = {
  instagram: ['Viu o anúncio no Instagram', 'Instagram aprendeu o perfil'],
  google: ['Buscou “pet shop perto de mim”', 'Google aprendeu a busca'],
  gmb: ['Abriu o seu perfil no Google', 'conferiu horário e avaliações'],
  reclame: ['Conferiu sua reputação', 'Reclame Aqui'],
  cidade: ['Te achou no app da cidade', 'ex.: SoloTudo, Ache Rápido'],
  tiktok: ['Assistiu 3 vídeos no TikTok', 'TikTok aprendeu o perfil'],
  site: ['Viu o catálogo no site', 'ração 10 kg'],
  whatsapp: ['+1 conversa no WhatsApp', 'origem: anúncio do Instagram'],
  compra: ['+1 venda · R$ 189', 'registrada no sistema da loja'],
  recompra: ['Recompra em 3 dias', 'aviso automático no WhatsApp']
};
const feed = $('#heroFeed');
/* avisos: cada um muda de posição por transição, então podem chegar rápido sem pular */
function pushNote(k) {
  if (!feed) return;
  const [t, s] = NOTES[k];
  const li = document.createElement('li');
  li.className = 'new';
  li.style.setProperty('--p', 0);
  li.innerHTML = `<svg><use href="#i-${k}"/></svg><span><b></b><small></small></span>`;
  li.querySelector('b').textContent = t;
  li.querySelector('small').textContent = s;
  feed.prepend(li);
  void li.offsetWidth;
  li.classList.remove('new');
  [...feed.children].forEach((el, i) => {
    el.style.setProperty('--p', Math.min(i, 3));
    if (i > 2 && !el.classList.contains('old')) { el.classList.add('old'); setTimeout(() => el.remove(), 420); }
  });
}
/* convite para descer: a página rola um pouquinho e volta, duas vezes. Uma vez por visita,
   só para quem ainda não mexeu em nada, e para na hora se a pessoa tocar, clicar, rolar ou digitar */
let mexeu = false;
const SINAIS = ['wheel', 'touchstart', 'pointerdown', 'keydown', 'focusin'];
const parou = () => { mexeu = true; SINAIS.forEach(e => removeEventListener(e, parou)); };
SINAIS.forEach(e => addEventListener(e, parou, { passive: true }));
function convida() {
  if (mexeu || reduce || document.hidden || scrollY > 2) return;
  const alto = Math.min(120, innerHeight * .14), ida = 1000;
  let t0 = 0;
  requestAnimationFrame(function passo(t) {
    if (mexeu) return;
    t0 = t0 || t;
    const p = Math.min((t - t0) / ida, 2);
    scrollTo({ top: alto * (1 - Math.cos(2 * Math.PI * p)) / 2, behavior: 'instant' });
    if (p < 2) requestAnimationFrame(passo); else parou();
  });
}
const heroEl = $('#heroMap'), stage = $('#stage');
if (heroEl && window.VPMap) {
  const hero = VPMap.create(heroEl, {
    callouts: true, speed: 230, returnSpeed: 1300, pause: 1500,
    view(w, h) {
      return w < 760
        ? { follow: true, tilt: 50, persp: 800, scale: Math.min(.82, w / 560), ax: .5, ay: .56, ox: .5, oy: .1, mk: .82, fade: 0 }
        : { follow: true, tilt: 54, persp: 1000, scale: Math.max(.56, Math.min(.86, w / 1700, h / 560)), ax: .52, ay: h < 340 ? .9 : .74, ox: .5, oy: .12, mk: .96, fade: 0 };
    },
    onStop(k) { const [t, s] = NOTES[k]; hero.setCallout(k, t, s); pushNote(k); },
    onReduced() { ['whatsapp', 'compra', 'recompra'].forEach(pushNote); }
  });
  if (reduce) stage.classList.add('open', 'opened');
  else {
    hero.play(false);
    // a pupila abre e vira o mapa; o cliente só começa a andar quando dá para ver
    requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.add('open')));
    heroEl.addEventListener('transitionend', e => {
      if (e.target !== heroEl || e.propertyName !== 'clip-path') return;
      stage.classList.add('opened'); hero.play(true); setTimeout(convida, 1300);
    });
  }
}

/* ---------- 2. problema: cada venda perdida entra no cupom ---------- */
const lossV = $('#lossV'), lossM = $('#lossM');
let lossNow = 0;
const evs = $$('.ev'), dayFill = $('#dayFill');
let evN = 0;
/* quem chega pulando a página também vê a conta inteira: conta este e todos os anteriores */
once(evs, el => { while (evN <= evs.indexOf(el)) { evs[evN].classList.add('in'); perde(evs[evN++]); } }, { rootMargin: '0px 0px -34% 0px' });
function perde(el) {
  dayFill.style.transform = `scaleY(${(evs.indexOf(el) + 1) / evs.length})`;
  $$('.ticker', el).forEach(t => countTo(t, +t.dataset.to, 1400));
  const add = +el.dataset.loss || 0;
  if (!add) return;
  const from = lossNow; lossNow += add;
  $(`#cupom [data-l="${el.dataset.n}"]`).classList.add('on');
  countTo(lossV, lossNow, 700, brl, from);
  countTo(lossM, lossNow * 26, 700, brl, from * 26);
}
once([$('#virada'), $('#contato')], null, { rootMargin: '0px 0px -25% 0px' });

/* ---------- 3. arquitetura: a jornada no celular ----------
   Cada toque abre a próxima tela a partir do dedo, como a pupila que abre no topo do site.
   tap = onde o dedo toca, em % da tela. */
const u = (k, c = '') => `<svg class="${c}"><use href="#i-${k}"/></svg>`;
const ARQ = [
  { k: 'instagram', st: 'Viu o anúncio', v: 8, tap: [50, 84], up: 'Vê o seu anúncio de ração no Instagram', dn: 'Anúncio com oferta clara, para quem tem cachorro e mora perto', li: 'Viu o anúncio de ração 15 kg', p: ['meta'],
    h: `<div class="ig-h">${u('compra')}<span><b>seupetshop</b><small>Patrocinado</small></span></div><div class="ig-p"><b class="a">Ração 15 kg com entrega hoje</b><img src="assets/img/dogs/caramelo-p.webp" alt="" width="440" height="642" loading="lazy"></div><div class="ig-c a" style="--i:2">Saiba mais ${u('ne')}</div><div class="ig-t a" style="--i:3"><b>312 curtidas</b><span>A ração do seu cachorro chega hoje aí.</span></div>` },
  { k: 'google', st: 'Pesquisando', v: 22, tap: [50, 62], up: 'Pesquisa no Google para comparar', dn: 'Você aparece no topo da busca e no mapa', li: 'Buscou “ração perto de mim”', p: ['google'],
    h: `<div class="go-l">${u('google')}</div><div class="go-b"><span class="dig">ração perto de mim</span></div><div class="go-r a" style="--i:3"><small>Patrocinado</small><b>Seu Pet Shop: ração com entrega hoje</b><span>Peça pelo WhatsApp e receba em casa.</span></div><div class="go-r m a" style="--i:5"><i class="mp"></i><b>Seu Pet Shop</b><span><em>4,9 ★</em> · 128 avaliações</span><span class="ok">Aberto agora · 2 km</span></div>` },
  { k: 'gmb', st: 'Interessada na loja', v: 36, tap: [80, 57], up: 'Abre o seu perfil e lê as avaliações', dn: 'Horário certo, fotos novas e avaliações respondidas', li: 'Leu as avaliações, mora a 2 km', p: ['google'],
    h: `<div class="gm-m"><i class="pino">${u('gmb')}</i></div><div class="gm-c"><b>Seu Pet Shop</b><span><em>4,9 ★★★★★</em> 128 avaliações</span><span class="ok">Aberto · fecha às 18:00</span><div class="gm-a"><i>Rotas</i><i>Ligar</i><i class="s">Site</i></div><p class="a" style="--i:3">“Responderam rápido e entregaram no mesmo dia.”</p><p class="r a" style="--i:5"><b>Resposta da loja</b>Obrigado! Um abraço no Thor.</p></div>` },
  { k: 'site', st: 'Interessada na loja', v: 50, tap: [50, 88], up: 'Olha o preço no seu site', dn: 'Catálogo com preço e botão que abre o WhatsApp', li: 'Viu a ração de 15 kg no catálogo', p: ['meta', 'google', 'tiktok'],
    h: `<div class="st-h"><b>Seu Pet Shop</b><span>Loja · Banho · Entrega</span></div><div class="st-f a"><img src="assets/img/icones/04-recompra-de-racao.webp" alt="" width="220" height="224" loading="lazy"><div><b>Ração 15 kg</b><strong>R$ 189</strong><small>Entrega hoje</small></div></div><div class="st-g"><div class="a" style="--i:2"><img src="assets/img/icones/21-banho-e-tosa.webp" alt=""><b>Banho</b><span>R$ 95</span></div><div class="a" style="--i:3"><img src="assets/img/icones/22-hotel-pet.webp" alt=""><b>Caminha</b><span>R$ 129</span></div></div><div class="st-w">${u('whatsapp')}Pedir no WhatsApp</div>` },
  { k: 'whatsapp', st: 'Cliente interessada', v: 74, tap: [88, 92], up: 'Chama no WhatsApp e fecha o pedido', dn: 'Equipe responde em 3 minutos com script, e a IA confere', li: 'Chamou, atendida pela Ana em 3 min', p: ['meta'],
    h: `<div class="wa-h">${u('compra')}<span><b>Seu Pet Shop</b><small>online</small></span></div><div class="wa-c"><p class="me a" style="--i:1">Oi! Quero a ração de 15 kg do catálogo<small>10:12</small></p><p class="a" style="--i:5">Oi, Marina! Aqui é a Ana. Temos sim, R$ 189. Entrego hoje até as 17h, pode ser?<small>10:15</small></p><p class="me a" style="--i:9">Pode! Pago no Pix<small>10:16</small></p><p class="a" style="--i:13">Fechado! Já está separando aqui.<small>10:16</small></p></div><div class="wa-i"><span>Mensagem</span><i>${u('ne')}</i></div>` },
  { k: 'entrega', st: 'Cliente interessada', v: 86, tap: [50, 78], up: 'Acompanha a entrega', dn: 'Pedido no sistema da loja, com aviso a cada etapa', li: 'Pedido saiu para entrega', p: [],
    h: `<svg class="en-m" viewBox="0 0 300 640" preserveAspectRatio="xMidYMid slice"><rect width="300" height="640" fill="#EDEDED"/><path d="M-10 120H310M-10 260H310M-10 400H310M60 -10V650M170 -10V650M260 -10V650" stroke="#fff" stroke-width="22"/><path d="M60 90V260H170V400H260V480" fill="none" stroke="#C9B4FF" stroke-width="9"/><path class="en-r" pathLength="1" d="M60 90V260H170V400H260V480" fill="none" stroke="#7B3EF3" stroke-width="9"/></svg><i class="en-l">${u('compra')}</i><i class="en-c"><svg><use href="#i-home"/></svg></i><i class="en-k">${u('entrega')}</i><div class="en-t a" style="--i:2"><small>Pedido da Marina</small><b>Saiu para entrega</b><span>Chega em 12 minutos</span></div>` },
  { k: 'compra', st: 'Cliente', v: 94, tap: null, up: 'Recebe a ração em casa', dn: 'Venda registrada com a origem: anúncio do Instagram', li: 'Comprou R$ 189, origem registrada', p: ['meta', 'google', 'tiktok'],
    h: `<svg class="vd-k" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#fff"/><path pathLength="1" d="M29 51l15 15 28-31" fill="none" stroke="#7B3EF3" stroke-width="9"/></svg><small class="a" style="--i:3">Venda registrada</small><b class="a" style="--i:4">R$ 189</b><dl class="a" style="--i:6"><div><dt>Cliente</dt><dd>Marina, nova</dd></div><div><dt>Produto</dt><dd>Ração 15 kg</dd></div><div><dt>Veio de</dt><dd>${u('instagram')}Anúncio</dd></div></dl>` },
  { k: 'recompra', st: 'Cliente recorrente', v: 100, tap: null, up: 'Compra de novo sem precisar lembrar', dn: 'Aviso de recompra automático, antes de a ração acabar', li: 'Aviso automático de recompra em 28 dias', p: ['meta', 'google'],
    h: `<div class="lk"><b><span id="diaN">28</span></b><span>dias depois</span></div><div class="nt n1">${u('whatsapp')}<div><b>Seu Pet Shop</b><p>Oi, Marina! A ração do Bob deve estar acabando. Mando outra de 15 kg?</p></div></div><div class="nt n2"><div><b>Você</b><p>Nossa, na hora certa. Pode mandar!</p></div></div><div class="nt n3">${u('compra')}<div><b>+1 venda · R$ 189</b><p>sem gastar com anúncio</p></div></div>` }
];
const telas = $('#telas');
if (telas) {
  telas.innerHTML = ARQ.map(s => `<div class="tl t-${s.k}">${s.h}</div>`).join('');
  const T = $$('.tl', telas), dedo = $('#toque'), list = $('#leadList'), playBtn = $('#arqPlay');
  list.innerHTML = ARQ.map((s, i) => `<li data-i="${i}"><button type="button"><svg aria-hidden="true"><use href="#i-${s.k}"/></svg><span>${s.li}</span></button></li>`).join('');
  const texts = [['#capUp', 'up'], ['#capDn', 'dn']].map(([q, f]) => { const el = $(q); el.classList.add('swap'); return [el, f]; });
  const counts = { meta: 0, google: 0, tiktok: 0 };
  const HOLD = [3000, 3400, 3400, 3000, 4800, 3600, 3400, 6200];
  let i = -1, z = 1, playing = false, vis = false, nPct = 0, swapT = 0, cheiaT = 0, timers = [];
  const clear = () => { timers.forEach(clearTimeout); timers = []; dedo.classList.remove('on', 'ap'); };
  function go(n) {
    const s = ARQ[n], ant = ARQ[i], el = T[n];
    // abre a partir de onde o dedo tocou; fora da ordem, abre do centro
    const [x, y] = ant && n === i + 1 && ant.tap || [50, 50];
    clear();
    if (n !== i) {
      const primeiro = i === -1;
      el.classList.add('zero'); el.classList.remove('on', 'cheia', 'fora');
      el.style.setProperty('--x', x + '%'); el.style.setProperty('--y', y + '%');
      el.style.zIndex = ++z; void el.offsetWidth;
      if (primeiro) {
        el.classList.add('on', 'cheia');
        T.forEach(t => t !== el && t.classList.add('fora'));
        el.classList.remove('zero');
      } else {
        el.classList.remove('zero'); el.classList.add('on');
        clearTimeout(cheiaT);
        cheiaT = setTimeout(() => { el.classList.add('cheia'); T.forEach(t => t !== el && t.classList.add('fora')); }, 680);
      }
    }
    i = n;
    clearTimeout(swapT); texts.forEach(([e]) => e.classList.add('out'));
    swapT = setTimeout(() => texts.forEach(([e, f]) => { e.textContent = s[f]; e.classList.remove('out'); }), reduce ? 0 : 170);
    $('#jorN').textContent = n + 1;
    if (s.k === 'recompra') countTo($('#diaN'), 28, 1100, undefined, 1);
    aviso(s, n);
    $('#leadStatus').textContent = s.st;
    countTo($('#leadPct'), s.v, 500, v => Math.round(v) + '%', nPct); nPct = s.v;
    $('#leadBar').style.transform = `scaleX(${s.v / 100})`;
    $$('li', list).forEach((li, j) => { li.classList.toggle('got', j <= n); li.classList.toggle('cur', j === n); });
    const c = { meta: 0, google: 0, tiktok: 0 };
    ARQ.slice(0, n + 1).forEach(q => q.p.forEach(k => c[k]++));
    Object.keys(c).forEach(q => {
      const el = $(`.plat[data-plat="${q}"]`); $('b', el).textContent = c[q];
      if (c[q] > counts[q]) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
      counts[q] = c[q];
    });
    plan();
  }
  /* celular: dois avisos por cima do aparelho contam o que a ficha conta no computador */
  const avs = $('#arqAvs'), [avN, avF] = $$('.av', avs), segs = $$('#jorP li');
  let avT = 0;
  function aviso(s, n) {
    segs.forEach((e, j) => e.classList.toggle('on', j <= n));
    avs.classList.add('out'); clearTimeout(avT);
    avT = setTimeout(() => {
      $('b', avN).textContent = s.dn;
      $('use', avF).setAttribute('href', '#i-' + s.k);
      $('small', avF).textContent = 'A IA anotou sobre a cliente';
      $('b', avF).textContent = s.li; $('span', avF).textContent = s.v + '%';
      $('i', avF).style.transform = `scaleX(${s.v / 100})`;
      avs.classList.remove('out');
    }, reduce ? 0 : 160);
  }
  /* o dedo chega, aperta e só então a tela troca */
  function plan() {
    clear();
    if (!playing || !vis || reduce) return;
    const tap = ARQ[i].tap, H = HOLD[i];
    if (tap) {
      dedo.style.left = tap[0] + '%'; dedo.style.top = tap[1] + '%';
      timers.push(setTimeout(() => dedo.classList.add('on'), H - 800), setTimeout(() => dedo.classList.add('ap'), H - 170));
    }
    timers.push(setTimeout(() => go((i + 1) % ARQ.length), H));
  }
  const setBtn = () => { playBtn.innerHTML = `<svg aria-hidden="true"><use href="#i-${playing ? 'pause' : 'play'}"/></svg>`; playBtn.setAttribute('aria-label', playing ? 'Pausar' : 'Continuar'); };
  /* a seção segura na tela e a rolagem passa as etapas. Só em janela baixa demais elas passam sozinhas (mesma medida no site.css) */
  const cel = matchMedia('(max-width:760px)'), pc = matchMedia('(min-width:1101px) and (min-height:600px),(min-width:761px) and (max-width:1100px) and (min-height:920px)');
  const trilho = $('.arq-grid'), rolagem = () => cel.matches || pc.matches;
  /* no computador a primeira tela já chega à vista, então ela dura meia etapa */
  const medida = () => { const el = cel.matches ? $('#dia') : $('#arqFix'), r = trilho.getBoundingClientRect(), topo = parseFloat(getComputedStyle(el).top), ini = cel.matches ? 0 : .5; return { r, topo, ini, livre: r.height - el.offsetHeight, passos: ARQ.length - ini }; };
  function rola() {
    if (!rolagem()) return;
    const { r, topo, ini, livre, passos } = medida(), andou = topo - r.top;
    document.body.classList.toggle('na-jornada', cel.matches && andou > 0 && andou < livre);
    if (livre <= 0) return;
    if (andou < -innerHeight || andou > livre + innerHeight) {
      const borda = andou <= 0 ? 0 : ARQ.length - 1;
      if (i !== borda) go(borda);
      return;
    }
    const p = ini + Math.max(0, Math.min(.9999, andou / livre)) * passos, n = Math.max(0, Math.min(ARQ.length - 1, Math.floor(p))), tap = ARQ[n].tap;
    if (n !== i) go(n);
    if (tap) { dedo.style.left = tap[0] + '%'; dedo.style.top = tap[1] + '%'; }
    dedo.classList.toggle('on', !!tap && p - n > .6); dedo.classList.toggle('ap', !!tap && p - n > .9);
  }
  const modo = () => { playing = !reduce && !rolagem(); setBtn(); document.body.classList.remove('na-jornada'); plan(); rola(); };
  addEventListener('scroll', rola, { passive: true }); [cel, pc].forEach(m => m.addEventListener('change', modo));
  go(0); modo();
  new IntersectionObserver(e => { vis = e.at(-1).isIntersecting; vis ? plan() : clear(); }, { threshold: .35 }).observe($('.fone-w'));
  playBtn.onclick = () => { playing = !playing; setBtn(); plan(); };
  $('#arqRestart').onclick = () => { playing = !reduce; setBtn(); go(0); };
  list.addEventListener('click', e => { const li = e.target.closest('li'); if (!li) return;
    const n = +li.dataset.i;
    if (!rolagem()) { playing = false; setBtn(); go(n); return; }
    const { r, topo, ini, livre, passos } = medida();
    scrollTo({ top: scrollY + r.top - topo + Math.max(0, (n + .3 - ini) / passos) * livre, behavior: 'instant' });
  });
}

/* ---------- 4. auditoria: painel ---------- */
const DASH = {
  antes: {
    k: { tempo: 42, sem: 23, nota: 6.1, perd: 31 },
    st: { tempo: ['bad', 'Crítico'], sem: ['bad', 'Crítico'], nota: ['warn', 'Atenção'], perd: ['bad', 'Crítico'] },
    hours: [12, 25, 48, 63, 40, 22, 55, 71, 58, 34, 28, 46],
    split: [38, 39, 23], team: [['Ana', 8.7], ['Bruno', 6.0], ['Carla', 4.9]]
  },
  depois: {
    k: { tempo: 3, sem: 2, nota: 9.2, perd: 4 },
    st: { tempo: ['good', 'Na meta'], sem: ['good', 'Na meta'], nota: ['good', 'Ótimo'], perd: ['good', 'Na meta'] },
    hours: [2, 3, 4, 5, 3, 2, 4, 6, 4, 3, 2, 3],
    split: [91, 7, 2], team: [['Ana', 9.6], ['Bruno', 9.1], ['Carla', 8.8]]
  }
};
const dash = $('#dash');
if (dash) {
  const HMAX = 80, hb = $('#hourBars'), tip = $('#hourTip');
  hb.innerHTML = DASH.antes.hours.map((_, i) => `<div class="hb" data-h="${8 + i}" style="--i:${i}"><i></i><span>${8 + i}h</span></div>`).join('') + `<b class="goal-line" style="bottom:calc(22px + (100% - 22px) * ${5 / HMAX})"></b>`;
  const SPLIT = [['good', 'Em até 5 min'], ['warn', 'De 5 a 60 min'], ['bad', 'Sem resposta']];
  $('#stack').innerHTML = SPLIT.map(s => `<i class="${s[0]}"></i>`).join('');
  $('#stackLeg').innerHTML = SPLIT.map(s => `<li><i class="${s[0]}"></i>${s[1]} <b></b></li>`).join('');
  $('#team').innerHTML = DASH.antes.team.map(t => `<li><span>${t[0]}</span><i><em></em></i><b></b></li>`).join('');
  let mode = 'antes', cur = { ...DASH.antes.k }, seen = false;
  const fmtK = (k, v) => k === 'nota' ? v.toFixed(1).replace('.', ',') : String(Math.round(v));
  function apply(m, animate) {
    const d = DASH[m];
    Object.keys(d.k).forEach(k => {
      const el = $(`[data-k="${k}"]`);
      if (animate) countTo(el, d.k[k], 600, v => fmtK(k, v), cur[k]); else el.textContent = fmtK(k, d.k[k]);
      const s = $(`[data-st="${k}"]`); s.className = 'st ' + d.st[k][0]; s.textContent = d.st[k][1];
    });
    cur = { ...d.k };
    $$('.hb', hb).forEach((b, i) => {
      const v = d.hours[i];
      b.querySelector('i').style.transform = `scaleY(${seen ? v / HMAX : 0})`;
      b.dataset.v = v;
      b.className = 'hb ' + (v <= 5 ? 'good' : v <= 30 ? 'warn' : 'bad');
    });
    let at = 0;
    $$('#stack i').forEach((el, i) => { el.style.transform = `translateX(${at}%) scaleX(${seen ? Math.max(0, d.split[i] - .7) / 100 : 0})`; at += d.split[i]; });
    $$('#stackLeg b').forEach((el, i) => el.textContent = d.split[i] + '%');
    $$('#team li').forEach((li, i) => {
      const v = d.team[i][1];
      li.querySelector('em').style.transform = `scaleX(${seen ? v / 10 : 0})`;
      li.querySelector('b').textContent = v.toFixed(1).replace('.', ',');
      li.className = v >= 8.5 ? 'good' : v >= 6 ? 'warn' : 'bad';
    });
  }
  dash.classList.add('ready');
  apply('antes', false);
  /* troca sozinho: 5 s no antes, 8 s no depois. Quem clica assume o controle. */
  const seg = $('.seg', dash), segT = $('.seg-t', seg);
  let auto = !reduce, naTela = false, tm = 0, fio = null;
  const setMode = m => {
    mode = m;
    $$('button', seg).forEach(x => x.setAttribute('aria-selected', x.dataset.mode === m));
    seg.classList.toggle('right', m === 'depois');
    apply(m, true); arma();
  };
  const arma = () => {
    clearTimeout(tm); fio && fio.cancel(); fio = null;
    if (!auto || !naTela || !seen) return;
    const ms = mode === 'antes' ? 5000 : 8000;
    fio = segT.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: ms, easing: 'linear' });
    tm = setTimeout(() => setMode(mode === 'antes' ? 'depois' : 'antes'), ms);
  };
  once([dash], () => { seen = true; apply(mode, false); arma(); }, { rootMargin: '0px 0px -30% 0px' });
  new IntersectionObserver(e => { naTela = e[0].isIntersecting; arma(); }, { threshold: .2 }).observe(dash);
  seg.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; auto = false; if (b.dataset.mode !== mode) setMode(b.dataset.mode); else arma(); });
  hb.addEventListener('pointerover', e => {
    const b = e.target.closest('.hb'); if (!b) return;
    tip.hidden = false;
    tip.textContent = `${b.dataset.h}h · ${b.dataset.v} min`;
    const r = b.getBoundingClientRect(), pr = hb.getBoundingClientRect();
    tip.style.left = (r.left - pr.left + r.width / 2) + 'px';
  });
  hb.addEventListener('pointerleave', () => { tip.hidden = true; });
}

/* a IA lê a conversa: o olho desce, a marcação aparece */
const reader = $('#reader');
if (reader) {
  const eye = $('.rd-eye', reader), rds = $$('.rd', reader);
  if (reduce) rds.forEach(r => r.classList.add('on'));
  else once([reader], () => rds.forEach((r, i) => setTimeout(() => {
    r.classList.add('on');
    eye.style.transform = `translateY(${r.offsetTop + r.offsetHeight / 2 - 18}px)`;
  }, 200 + i * 520 + (i > 4 ? 300 : 0))), { rootMargin: '0px 0px -20% 0px' });
}

/* ---------- 5. método ---------- */
const steps = $$('.step'), metFill = $('#metFill');
once(steps, el => {
  metFill.style.transform = `scaleY(${(steps.indexOf(el) + 1) / steps.length})`;
  $$('.ticker', el).forEach(t => countTo(t, +t.dataset.to, 800));
}, { rootMargin: '0px 0px -30% 0px' });

/* só anda quando está na tela */
function whenVisible(el, fn, ms) {
  let id = 0;
  new IntersectionObserver(e => {
    clearInterval(id); id = 0;
    el.classList.toggle('vis', e[0].isIntersecting);
    if (e[0].isIntersecting && fn && !reduce) id = setInterval(fn, ms);
  }, { threshold: .25 }).observe(el);
}

/* 04: anúncios no ar, um de cada vez */
const ads = $('#ads');
if (ads) {
  const cards = $$('.ad', ads), MS = 3400;
  let n = 0, bar = null;
  const show = k => {
    n = k; bar && bar.cancel();
    cards.forEach((c, i) => c.classList.toggle('on', i === n));
    if (reduce) return;
    bar = $('.ad-pg i', cards[n]).animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: MS, easing: 'linear' });
    const em = $('footer em', cards[n]), v = +em.textContent;
    setTimeout(() => { em.textContent = v + 1; em.animate([{ transform: 'translateY(-8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.23,1,.32,1)' }); }, 1500);
  };
  show(0);
  whenVisible(ads, () => show((n + 1) % cards.length), MS);
}

/* 05: laboratório, time de futebol */
const labF = $('#labF');
if (labF) {
  const POOL = [['Vídeo do banho', 9], ['Antes e depois', 14], ['Oferta de ração', 7], ['Tour da loja', 19], ['Dica da equipe', 8], ['Cupom de volta', 16], ['Vídeo da tutora', 6], ['Carrossel de preços', 21], ['Bastidor da tosa', 10], ['Pergunta comum', 15], ['Filhote novo', 8], ['Pacote mensal', 18]];
  let nx = 0;
  const cols = [[], [], []];
  const mk = (c) => {
    const [n, v] = POOL[nx++ % POOL.length], el = document.createElement('div');
    el.className = 'pl off'; el.innerHTML = `<b></b><span></span>`; el.firstChild.textContent = n;
    const o = { el, v }; cols[c].push(o); labF.appendChild(el); return o;
  };
  const place = () => cols.forEach((col, c) => col.forEach((o, r) => {
    o.el.style.setProperty('--c', c); o.el.style.setProperty('--r', r);
    o.el.classList.toggle('t', c === 2); o.el.classList.toggle('b', c === 0);
    o.el.lastChild.textContent = c === 1 ? 'testando' : `R$ ${o.v} por conversa`;
  }));
  mk(2); mk(0); mk(2); mk(0); mk(1); mk(1);
  cols.forEach((col, c) => { if (c !== 1) col.forEach(o => { if ((c === 2) !== (o.v < 11)) o.v = c === 2 ? 9 : 17; }); });
  place(); cols.flat().forEach(o => o.el.classList.remove('off'));
  whenVisible(labF, () => {
    const o = cols[1].shift(), to = o.v < 11 ? 2 : 0;
    cols[to].unshift(o);
    if (cols[to].length > 3) { const x = cols[to].pop(); x.el.classList.add('off'); setTimeout(() => x.el.remove(), 260); }
    place();
    setTimeout(() => { const n = mk(1); place(); void n.el.offsetWidth; n.el.classList.remove('off'); }, 420);
  }, 2600);
}

/* ---------- 6. cases: um slide por parte da história, dados em cases.js ---------- */
const CASES = window.VP_CASES || [], caseBox = $('#caseBox');
if (caseBox && CASES.length) {
  const img = (f, alt, w, h) => `<img src="assets/img/case/${f}.webp" alt="${alt}" width="${w}" height="${h}" loading="lazy">`;
  const roda = c => {
    const n = c.canais.length;
    let h = '';
    c.canais.forEach(([k, t], i) => {
      const a = (-90 + i * 360 / n) * Math.PI / 180, x = 300 + Math.cos(a) * 172, y = 300 + Math.sin(a) * 172, x2 = 300 + Math.cos(a) * 84, y2 = 300 + Math.sin(a) * 84;
      h += `<path class="cv-l" d="M${x} ${y}L${x2} ${y2}"/><path class="cv-d" d="M${x} ${y}L${x2} ${y2}"/><g class="cn" style="--i:${i}"><circle cx="${x}" cy="${y}" r="33" fill="#fff"/><use href="#i-${k}" x="${x - 19}" y="${y - 19}" width="38" height="38"/><text x="${x}" y="${y < 200 && Math.abs(x - 300) < 9 ? y - 43 : y + 52}">${t}</text></g>`;
    });
    return `<svg viewBox="0 0 600 600" role="img" aria-label="${c.centro.join(' ')} no centro, ${n} canais em volta e o movimento por fora"><defs><path id="anel" d="M300,300 m-262,0 a262,262 0 1,1 524,0 a262,262 0 1,1 -524,0"/></defs><circle class="mv-a" cx="300" cy="300" r="270"/><g class="mv-t"><text><textPath href="#anel" textLength="1640">${c.anel}</textPath></text></g>${h}<circle cx="300" cy="300" r="82" fill="#7B3EF3"/><text class="cv-n" x="300" y="306">${c.centro[0]}</text><text class="cv-s" x="300" y="332">${c.centro[1]}</text></svg>`;
  };
  const NOMES = ['O depoimento', 'O crescimento', 'O segredo', 'A loja'];
  const html = c => `
    <div class="cc">
      <div class="cc-top"><div class="cc-logo">${c.logos.map(l => `<img src="assets/img/case/${l}.webp" alt="" width="84" height="84" loading="lazy">`).join('')}<div><b>${c.nome}</b><span>${c.sub}</span></div></div>
        <div class="cc-tabs" role="tablist" aria-label="Partes do case">${NOMES.map((n, i) => `<button type="button" role="tab" aria-selected="${!i}">${n}</button>`).join('')}</div></div>
      <div class="cc-track" tabindex="0" aria-label="Case ${c.nome}">
        <article class="cs s-vid"><div class="vd">${img(c.video.poster, '', 720, 730)}${c.video.url ? '<button type="button" class="vd-p" aria-label="Assistir ao depoimento"><svg><use href="#i-play"/></svg></button>' : '<span class="vd-e"><svg><use href="#i-play"/></svg>Vídeo em breve</span>'}</div><div><h3>${c.video.h}</h3><p>${c.video.p}</p></div></article>
        <article class="cs s-cresc"><div><strong>${c.cresc.n}</strong><h3>${c.cresc.h}</h3><p>${c.cresc.p}</p></div>
          <div class="rev-bars">${c.cresc.barras.map(([t, v, r, g]) => `<div class="rb${g ? ' goal' : ''}" style="--n:${v / c.cresc.barras.at(-1)[1]}"><b>${r}</b><i></i><span>${t}</span></div>`).join('')}</div></article>
        <article class="cs s-seg"><div><h3>${c.segredo.h}</h3><p>${c.segredo.p}</p><ul>${c.segredo.fatos.map(f => `<li><b>${f[0]}</b>${f[1]}</li>`).join('')}</ul></div><div class="roda">${roda(c.segredo)}</div></article>
        <article class="cs s-loja"><div class="lj-f">${c.loja.fotos.map(f => img(...f)).join('')}</div>
          <div class="lj-t"><h3>${c.loja.h}</h3><p>${c.loja.p}</p><ul>${c.loja.links.map(l => `<li><a href="${l[3]}" target="_blank" rel="noopener">${u(l[0])}<span><b>${l[1]}</b><small>${l[2]}</small></span>${u('ne', 'ne')}</a></li>`).join('')}</ul></div></article>
      </div>
      <div class="cc-nav"><button type="button" class="ctl" data-d="-1" aria-label="Anterior"><svg><use href="#i-arrow"/></svg></button><button type="button" class="ctl" data-d="1" aria-label="Próximo"><svg><use href="#i-arrow"/></svg></button><span class="cc-prox"></span></div>
      <ul class="case-stats">${c.stats.map(s => `<li><b>${s[0]}</b><span>${s[1]}</span></li>`).join('')}</ul>
    </div>`;
  function mount(k) {
    const c = CASES[k]; caseBox.innerHTML = html(c);
    const tr = $('.cc-track', caseBox), sl = $$('.cs', tr), tb = $$('.cc-tabs button', caseBox), [pv, nx] = $$('.cc-nav .ctl', caseBox), px = $('.cc-prox', caseBox);
    let at = 0;
    const ajustaAltura = n => {
      tr.style.height = innerWidth <= 760 && sl[n] ? sl[n].offsetHeight + 'px' : '';
    };
    const mark = n => {
      at = n; tb.forEach((b, i) => b.setAttribute('aria-selected', i === n));
      pv.disabled = n === 0; nx.disabled = n === sl.length - 1;
      px.textContent = n < sl.length - 1 ? 'A seguir: ' + NOMES[n + 1].toLowerCase() : '';
      const b = tb[n], bx = b.parentNode; bx.scrollTo({ left: b.offsetLeft - 20, behavior: reduce ? 'auto' : 'smooth' });
      ajustaAltura(n);
    };
    const ir = n => tr.scrollTo({ left: sl[n].offsetLeft - sl[0].offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
    let raf = 0;
    tr.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const n = Math.round(tr.scrollLeft / tr.clientWidth); if (n !== at) mark(n); }); }, { passive: true });
    tb.forEach((b, i) => b.onclick = () => ir(i));
    pv.onclick = () => ir(Math.max(0, at - 1)); nx.onclick = () => ir(Math.min(sl.length - 1, at + 1));
    addEventListener('resize', () => ajustaAltura(at));
    mark(0);
    sl.forEach(s => $$('img', s).forEach(im => im.addEventListener('load', () => ajustaAltura(at))));
    once(sl, null, { threshold: .3 });
    whenVisible($('.roda', caseBox));
    const pl = $('.vd-p', caseBox);
    if (pl) pl.onclick = () => { $('.vd', caseBox).innerHTML = /\.mp4($|\?)/.test(c.video.url) ? `<video src="${c.video.url}" controls autoplay playsinline></video>` : `<iframe src="${c.video.url}" allow="autoplay; fullscreen" allowfullscreen title="Depoimento ${c.nome}"></iframe>`; };
  }
  const tabs = $('#caseTabs');
  if (CASES.length > 1) {
    tabs.innerHTML = CASES.map((c, i) => `<button type="button" role="tab" aria-selected="${!i}">${c.nome}</button>`).join('');
    tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const bs = $$('button', tabs); bs.forEach(x => x.setAttribute('aria-selected', x === b)); mount(bs.indexOf(b)); });
  } else tabs.remove();
  mount(0);
}
once([$('#normas'), $('#garV'), $('#pqStage')], null, { rootMargin: '0px 0px -25% 0px' });
once([$('#howSteps')], null, { rootMargin: '0px 0px -5% 0px' });
once([$('#finalDog')], null, { rootMargin: '0px 0px -40% 0px' });

/* ---------- 8. para quem: um cachorro por tipo de negócio ---------- */
const PQ = [
  ['Pet shop', 'caramelo', ['“O cliente da ração some e eu nem percebo.”', '“Posto todo dia e o WhatsApp não toca.”'], 'Aviso de recompra, catálogo com preço e anúncio de produto.'],
  ['Banho e tosa', 'dalmata', ['“Quarta e quinta a agenda fica vazia.”', '“Minha equipe demora para responder e eu só descubro depois.”'], 'Anúncio para os dias vazios, script e tempo de resposta.'],
  ['Consultório', 'salsicha', ['“O Google mostra horário errado e ninguém arruma.”', '“O tutor pergunta e some.”'], 'Busca no Google, perfil arrumado e atendimento com script.'],
  ['Clínica e hospital', 'pastor', ['“Não sei de onde vem o tutor que chega aqui.”', '“Cada atendente responde de um jeito.”'], 'Origem de cada contato e auditoria da equipe com IA.'],
  ['Hotel pet', 'pitbull', ['“Só lota em feriado.”', '“O tutor tem medo de deixar e eu não sei mostrar que é seguro.”'], 'Vídeo que passa confiança e reserva antecipada.']
];
const pqL = $('#pqList'), pqD = $('#pqDogs'), pqS = $('#pqSay');
if (pqL) {
  pqL.innerHTML = PQ.map((q, i) => `<button type="button" role="tab" id="pq-${i}" aria-controls="pqSay">${q[0]}</button>`).join('');
  pqD.innerHTML = PQ.map(() => '<img alt="" width="440" height="642" decoding="async">').join('');
  /* os cinco cachorros carregam bem antes de a seção chegar */
  const carrega = () => $$('img', pqD).forEach((m, i) => { if (!m.src) m.src = `assets/img/dogs/${PQ[i][1]}-p.webp`; });
  if (document.readyState === 'complete') setTimeout(carrega, 600); else addEventListener('load', () => setTimeout(carrega, 600));
  once([$('#case')], carrega, { rootMargin: '1500px 0px' });
  pqS.innerHTML = '<h3>Você já disse isso?</h3><div class="falas"><p></p><p></p><div class="res"><small>O que a gente faz</small><b></b></div></div>';
  const box = $('.falas', pqS); let tm = 0;
  const pick = (n, first) => {
    $$('button', pqL).forEach((b, i) => { b.setAttribute('aria-selected', i === n); b.tabIndex = i === n ? 0 : -1; });
    if (!first || reduce) $$('img', pqD).forEach((m, i) => m.classList.toggle('on', i === n));
    pqS.setAttribute('aria-labelledby', 'pq-' + n);
    const fill = () => { const [a, b] = $$('p', box); a.textContent = PQ[n][2][0]; b.textContent = PQ[n][2][1]; $('b', box).textContent = PQ[n][3]; box.classList.remove('out'); };
    clearTimeout(tm);
    if (first || reduce) fill(); else { box.classList.add('out'); tm = setTimeout(fill, 150); }
  };
  pick(0, true);
  once([pqD], () => { if (!$('img.on', pqD)) { carrega(); $('img', pqD).classList.add('on'); } }, { rootMargin: '0px 0px -30% 0px' });
  pqL.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick($$('button', pqL).indexOf(b)); });
  pqL.addEventListener('keydown', e => {
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return;
    e.preventDefault(); const bs = $$('button', pqL), n = (bs.indexOf(document.activeElement) + d + bs.length) % bs.length;
    pick(n); bs[n].focus();
  });
}

/* faixa de canais: repete até passar da tela, em qualquer largura, para nunca abrir um vazio */
const track = $('.chan-track');
if (track) {
  const base = [...track.children], W = () => base.reduce((a, n) => a + n.offsetWidth, 0);
  let tem = 0;
  const enche = () => {
    const w = W() || 1, meia = Math.max(1, Math.ceil(innerWidth / w)), vezes = meia * 2;
    if (vezes === tem) return; tem = vezes;
    track.replaceChildren(...base);
    for (let k = 1; k < vezes; k++) base.forEach(n => { const c = n.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });
    track.style.animationDuration = Math.round(w * meia / 32) + 's';
  };
  enche(); addEventListener('resize', enche); document.fonts && document.fonts.ready.then(() => { tem = 0; enche(); });
}

/* WhatsApp e ano */
const wpp = $('#wppBtn');
if (wpp && C.whatsapp) {
  wpp.href = `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(C.whatsappMsg || '')}`;
  wpp.hidden = false;
}
const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();
}
