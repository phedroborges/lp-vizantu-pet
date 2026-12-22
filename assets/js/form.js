/* Vizantu Pet — formulário em etapas
   Cada etapa respondida é enviada para VP_CONFIG.webhookUrl (POST, JSON).
   Formato do envio:
   {
     evento: "lead_etapa" | "lead_completo" | "lead_desqualificado",
     versao: "completa" | "simples" (teste A/B; a simples manda tudo num envio só, ver simples.js),
     lead_id, etapa (1..8), etapa_id, total_etapas,
     dados: { nome, whatsapp, email, negocio, tipo[], cidade, uf, funcionarios,
              problemas[], faturamento, ciente, aceite },
     consentimento: { aceito, texto, politica, politica_versao, aceito_em, fuso, onde, pagina, navegador },
     origem: { utm_source, utm_medium, utm_campaign, utm_content, utm_term,
               fbclid, gclid, ttclid, referrer, pagina_entrada },
     pagina, enviado_em
   }
   "consentimento" é a prova da autorização: o texto exato que a pessoa marcou, onde e quando.
   Nada é enviado antes dela. Quem recebe deve guardar uma linha por aceite, sem editar depois,
   e somar o que só o servidor sabe: endereço IP e a hora em que chegou. */
{
const $ = s => document.querySelector(s);
const C = window.VP_CONFIG || {};
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'vp_lead_v2';
const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } },
  set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} }
};
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2));

// origem do lead (primeiro toque)
function origin() {
  const q = new URLSearchParams(location.search);
  const o = {};
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid', 'ttclid'].forEach(k => { if (q.get(k)) o[k] = q.get(k); });
  o.referrer = document.referrer || '';
  o.pagina_entrada = location.href.split('#')[0];
  return o;
}

const TIPOS = [
  ['Pet shop', '03-fachada-do-pet-shop'], ['Banho e tosa', '21-banho-e-tosa'], ['Consultório', '23-agenda-do-pet'],
  ['Clínica', '18-agenda-e-horarios'], ['Hospital veterinário', '25-analise-de-resultados'], ['Hotel pet', '22-hotel-pet'], ['Outro', '']
];
const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
const STEPS = [
  { id: 'contato', title: 'Pra começar: como te chamo e qual o seu WhatsApp?', hint: 'É por ele que a gente marca a reunião.', consent: true,
    fields: [['nome', 'Seu nome', 'text', 'name', 'Como você se chama?'], ['whatsapp', 'WhatsApp com DDD', 'tel', 'tel', '(00) 00000-0000']] },
  { id: 'email', title: 'Qual o seu melhor e-mail?', hint: 'Para mandar o convite da reunião.',
    fields: [['email', 'E-mail', 'email', 'email', 'seu@email.com']] },
  { id: 'negocio', title: 'Me conta do seu negócio', hint: 'Pode marcar mais de um tipo, como loja e consultório.',
    fields: [['negocio', 'Nome do negócio', 'text', 'organization', 'Ex.: Pet Shop Amigo Fiel']], opts: { name: 'tipo', multi: true, list: TIPOS } },
  { id: 'local', title: 'Onde fica a loja?', hint: 'Atendemos o Brasil todo, on-line.', local: true },
  { id: 'equipe', title: 'Quantas pessoas trabalham no negócio?', hint: 'Contando com você.',
    opts: { name: 'funcionarios', list: ['Só eu', '2 a 3', '4 a 10', '11 a 20', 'Mais de 20'].map(x => [x]) } },
  { id: 'problema', title: 'O que mais pesa hoje?', hint: 'Pode marcar mais de um.',
    opts: { name: 'problemas', multi: true, wide: true, list: [
      ['Falta de cliente novo (gerar demanda)'], ['Cliente que não volta (recompra)'], ['Horário vazio na agenda'],
      ['Atendimento da equipe no WhatsApp (treinamento)'], ['Não sei de onde vem o cliente'],
      ['Google e Instagram desorganizados'], ['Outro']] } },
  { id: 'faturamento', title: 'Quanto o negócio fatura por mês, mais ou menos?', hint: 'Fica só entre a gente. Serve para preparar a reunião.',
    opts: { name: 'faturamento', wide: true, list: ['Até R$ 50 mil', 'R$ 50 mil a R$ 80 mil', 'R$ 80 mil a R$ 150 mil', 'R$ 150 mil a R$ 300 mil', 'Mais de R$ 300 mil'].map(x => [x]) } },
  { id: 'ciencia', title: 'Só pra alinhar antes da reunião', aware: true, next: 'Quero minha reunião',
    opts: { name: 'ciente', wide: true, list: [['Entendi, quero conversar'], ['Não era o que eu procurava']] } }
];
const TOTAL = STEPS.length;

/* o texto do aceite mora no formulário do topo (index.html); aqui ele é só repetido */
const ACEITE = $('[data-mini] .consent span').innerHTML;
const POLITICA_VERSAO = '2026-12-22'; // mudou o texto de privacidade.html, muda aqui também
const registrarAceite = (caixa, onde) => ({
  aceito: true, texto: caixa.closest('label').textContent.trim().replace(/\s+/g, ' '),
  politica: new URL('/privacidade', location.href).href, politica_versao: POLITICA_VERSAO,
  aceito_em: new Date().toISOString(), fuso: Intl.DateTimeFormat().resolvedOptions().timeZone,
  onde, pagina: location.href.split('#')[0], navegador: navigator.userAgent
});

let S = { id: uid(), step: 0, data: {}, origem: origin(), fim: null };
const saved = store.get();
if (saved && saved.id) { S = saved; if (!S.origem) S.origem = origin(); if (typeof S.data.tipo === 'string') S.data.tipo = S.data.tipo ? [S.data.tipo] : []; }

const body = $('#qzBody'), form = $('#qzForm'), back = $('#qzBack'), next = $('#qzNext'), bar = $('#qzBar'), err = $('#qzErr'), nextBtn = next.closest('button');
const quiz = $('#quiz'), home = $('#quizHome'), modal = $('#modal'), slot = $('#modalSlot');

function maskPhone(v) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d ? '(' + d : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
body.addEventListener('change', () => { err.textContent = ''; }); // o aviso some assim que a pessoa corrige
const okPhone = v => /^\d{10,11}$/.test(String(v).replace(/\D/g, ''));
const okMail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim());

/* cada passo conta uma vez por lead, mesmo se a pessoa voltar e responder de novo */
function medir(evento, etapa, etapa_id) {
  const nome = evento !== 'lead_etapa' ? evento : etapa === 1 ? 'generate_lead' : 'formulario_etapa';
  const chave = nome + etapa;
  S.medidos = S.medidos || [];
  if (S.medidos.includes(chave)) return;
  S.medidos.push(chave); save();
  window.vpTrack(nome, { etapa, etapa_id }, S.id);
}

function send(evento, etapa) {
  const st = STEPS[etapa - 1];
  medir(evento, etapa, st ? st.id : 'fim');
  const payload = {
    evento, versao: 'completa', lead_id: S.id, etapa, etapa_id: st ? st.id : 'fim', total_etapas: TOTAL,
    dados: S.data, consentimento: S.consentimento, origem: S.origem, pagina: location.href.split('#')[0], enviado_em: new Date().toISOString()
  };
  if (!C.webhookUrl) { console.info('[Vizantu Pet] webhook não configurado. Envio:', payload); return; }
  try {
    fetch(C.webhookUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), keepalive: true, mode: 'cors' })
      .catch(e => console.warn('[Vizantu Pet] falha no envio', e));
  } catch (e) { console.warn('[Vizantu Pet] falha no envio', e); }
}

function optHTML(o, i) {
  const { name, multi } = STEPS[S.step].opts;
  const [label, img] = o;
  const val = S.data[name];
  const on = multi ? (val || []).includes(label) : val === label;
  const id = `o-${name}-${i}`;
  return `<label class="opt" for="${id}"><input id="${id}" type="${multi ? 'checkbox' : 'radio'}" name="${name}" value="${esc(label)}"${on ? ' checked' : ''}>${img ? `<img src="assets/img/icones/${img}.webp" alt="" width="36" height="36">` : ''}<span>${esc(label)}</span>${multi ? '<span class="box"><svg><use href="#i-check"/></svg></span>' : ''}</label>`;
}

function render() {
  err.textContent = '';
  const nome = (S.data.nome || '').split(' ')[0];
  if (S.fim) {
    bar.style.transform = 'scaleX(1)';
    back.hidden = true; nextBtn.hidden = true;
    body.innerHTML = S.fim === 'ok'
      ? `<div class="done"><img src="assets/img/dogs/pitbull-p.webp" alt="" width="165" height="218"><h3>Pronto, ${esc(nome) || 'tudo certo'}!</h3><p class="hint">O Phedro vai te chamar no WhatsApp para marcar a reunião.${C.whatsapp ? ' Se preferir, chame agora.' : ''}</p>${C.whatsapp ? `<a class="btn" href="https://wa.me/${esc(C.whatsapp)}?text=${encodeURIComponent(C.whatsappMsg || '')}">Chamar no WhatsApp</a>` : ''}<button class="btn ghost" type="button" id="qzNew">Enviar outro contato</button></div>`
      : `<div class="done"><h3>Tudo bem, ${esc(nome) || 'obrigado'}!</h3><p class="hint">A Vizantu Pet é uma assessoria mensal de performance e vendas só para negócios pet. Se um dia fizer sentido, é só voltar aqui.</p><button class="btn ghost" type="button" id="qzNew">Recomeçar</button></div>`;
    $('#qzNew').onclick = () => { S = { id: uid(), step: 0, data: {}, origem: S.origem, fim: null }; save(); render(); };
    return;
  }
  const st = STEPS[S.step];
  back.hidden = S.step === 0; nextBtn.hidden = false;
  next.textContent = st.next || 'Continuar';
  bar.style.transform = `scaleX(${S.step / TOTAL})`;
  let h = `<p class="qz-step">Pergunta ${S.step + 1} de ${TOTAL}</p><h3>${esc(st.title)}</h3>`;
  if (st.hint) h += `<p class="hint">${esc(st.hint)}</p>`;
  if (st.aware) h += `<div class="aware">A <b>Vizantu Pet</b> é uma assessoria de performance e vendas <b>especialista só em negócios pet</b>: pet shops, banho e tosa, clínicas, hospitais veterinários e hotéis pet. O trabalho é mensal, e o valor é apresentado na reunião.</div>`;
  h += '<div class="qz-fields">';
  (st.fields || []).forEach(([k, lb, type, ac, ph]) => {
    h += `<label for="f-${k}">${esc(lb)}<input id="f-${k}" name="${k}" type="${type}" autocomplete="${ac}"${type === 'tel' ? ' inputmode="tel"' : ''} placeholder="${esc(ph || lb)}" value="${esc(S.data[k])}"></label>`;
  });
  if (st.local) {
    h += `<label for="f-cidade">Cidade<input id="f-cidade" name="cidade" autocomplete="address-level2" placeholder="Cidade" value="${esc(S.data.cidade)}"></label>`;
    h += `<label for="f-uf">Estado<select id="f-uf" name="uf" autocomplete="address-level1"><option value="">Selecione</option>${UFS.map(u => `<option${S.data.uf === u ? ' selected' : ''}>${u}</option>`).join('')}</select></label>`;
  }
  if (st.opts) h += `<div class="opts${st.opts.wide ? ' wide' : ''}">${st.opts.list.map(optHTML).join('')}</div>`;
  if (st.consent) h += `<label class="consent" for="f-aceite"><input id="f-aceite" name="aceite" type="checkbox"${S.data.aceite ? ' checked' : ''}><span>${ACEITE}</span></label>`;
  h += '</div>';
  body.innerHTML = h;
  body.style.animation = 'none'; void body.offsetWidth; body.style.animation = '';
  const tel = $('#f-whatsapp');
  if (tel) tel.addEventListener('input', () => { tel.value = maskPhone(tel.value); });
  // escolha única sem outros campos: avança sozinho
  if (st.opts && !st.opts.multi && !st.fields) {
    body.querySelectorAll('input[type=radio]').forEach(r => r.addEventListener('change', () => setTimeout(() => form.requestSubmit(), 220)));
  }
}

function read() {
  const st = STEPS[S.step];
  const d = S.data;
  (st.fields || []).forEach(([k]) => { d[k] = $('#f-' + k).value.trim(); });
  if (st.local) { d.cidade = $('#f-cidade').value.trim(); d.uf = $('#f-uf').value; }
  if (st.opts) {
    const { name, multi } = st.opts;
    const on = [...body.querySelectorAll(`input[name="${name}"]:checked`)].map(i => i.value);
    d[name] = multi ? on : (on[0] || '');
  }
  if (st.consent) {
    const caixa = $('#f-aceite');
    d.aceite = caixa.checked;
    S.consentimento = caixa.checked ? registrarAceite(caixa, 'formulário') : null;
  }
}

function check() {
  const st = STEPS[S.step], d = S.data;
  if (st.id === 'contato') {
    if (!d.nome) return 'Escreve o seu nome.';
    if (!okPhone(d.whatsapp)) return 'Confere o WhatsApp: DDD e número.';
  }
  if (st.id === 'email' && !okMail(d.email)) return 'Confere o e-mail.';
  if (st.id === 'negocio') { if (!d.negocio) return 'Escreve o nome do negócio.'; if (!(d.tipo || []).length) return 'Escolhe o tipo de negócio.'; }
  if (st.id === 'local' && (!d.cidade || !d.uf)) return 'Preenche a cidade e o estado.';
  if (st.opts && !st.opts.multi && !d[st.opts.name]) return 'Escolhe uma opção.';
  if (st.opts && st.opts.multi && !(d[st.opts.name] || []).length) return 'Marca pelo menos uma opção.';
  if (st.consent && !d.aceite) return 'Marca a autorização para a gente poder te chamar.';
  return '';
}

function save() { store.set(S); }

form.addEventListener('submit', e => {
  e.preventDefault();
  if (S.fim) return;
  read();
  const m = check();
  if (m) { err.textContent = m; return; }
  const n = S.step + 1;
  const st = STEPS[S.step];
  if (st.id === 'ciencia' && S.data.ciente !== 'Entendi, quero conversar') {
    S.fim = 'nao'; save(); send('lead_desqualificado', n); render(); return;
  }
  if (n >= TOTAL) {
    S.fim = 'ok'; save(); send('lead_completo', n); render(); paws(); return;
  }
  send('lead_etapa', n);
  S.step = n; save(); render();
  quiz.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
});
back.addEventListener('click', () => { read(); S.step = Math.max(0, S.step - 1); save(); render(); });

function paws() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div');
  box.className = 'paws';
  const cols = ['#6435E7', '#9147FF', '#7B3EF3', '#FFFFFF'];
  for (let i = 0; i < 36; i++) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.innerHTML = '<use href="#half-r"/>';
    s.style.left = Math.random() * 100 + 'vw';
    s.style.color = cols[i % 4];
    s.style.animationDuration = 1.6 + Math.random() * 1.6 + 's';
    s.style.animationDelay = Math.random() * .6 + 's';
    box.appendChild(s);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 4000);
}

/* abrir e fechar o formulário por cima da página */
let abriu = false;
const aberto = () => { if (!abriu) { abriu = true; window.vpTrack('formulario_aberto'); } };
quiz.addEventListener('focusin', aberto); // quem responde direto na página, sem abrir a janela
function open() {
  aberto();
  slot.appendChild(quiz);
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  const f = quiz.querySelector('input:not([type=radio]):not([type=checkbox])');
  setTimeout(() => (f || nextBtn).focus({ preventScroll: true }), 60);
}
function close() {
  modal.hidden = true;
  home.appendChild(quiz);
  document.body.style.overflow = '';
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-open-form]')) { e.preventDefault(); open(); }
  if (e.target.closest('[data-close]')) close();
});
addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) close(); });

/* formulário rápido (topo do site): nome + WhatsApp, depois segue no passo 2 */
document.querySelectorAll('[data-mini]').forEach(mini => {
  const mt = mini.querySelector('[name=whatsapp]'), mn = mini.querySelector('[name=nome]'), me = mini.querySelector('.err'), ma = mini.querySelector('[name=aceite]');
  ma.addEventListener('change', () => { me.textContent = ''; });
  mt.addEventListener('input', () => { mt.value = maskPhone(mt.value); });
  mini.addEventListener('submit', e => {
    e.preventDefault();
    const nome = mn.value.trim(), tel = mt.value.trim();
    if (!nome) { me.textContent = 'Escreve o seu nome.'; mn.focus(); return; }
    if (!okPhone(tel)) { me.textContent = 'Confere o WhatsApp: DDD e número.'; mt.focus(); return; }
    if (!ma.checked) { me.textContent = 'Marca a autorização para a gente poder te chamar.'; ma.focus(); return; }
    me.textContent = '';
    if (S.fim) S = { id: uid(), step: 0, data: {}, origem: S.origem, fim: null };
    S.data.nome = nome; S.data.whatsapp = tel; S.data.aceite = true;
    S.consentimento = registrarAceite(ma, 'topo da página');
    send('lead_etapa', 1);
    S.step = Math.max(1, S.step); save(); render(); open();
  });
});

/* recarregar a página sem perder o que foi digitado */
const hot = window.claude && window.claude.hot;
if (hot) {
  hot.snapshot(() => S);
  hot.ready(d => { if (d && d.id) { S = d; render(); } });
}
render();
}
