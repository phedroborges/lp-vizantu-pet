/* Vizantu Pet — versão simples (teste A/B): um formulário só, de uma tela.
   O envio tem o mesmo formato da página completa (ver o topo de form.js), com versao: "simples".
   Aqui o contato chega inteiro de uma vez, então o evento é sempre "lead_completo". */
{
const $ = (s, r = document) => r.querySelector(s);
const C = window.VP_CONFIG || {};
const form = $('#cad'), err = $('.err', form), fone = $('#sFone'), caixa = $('#sAceite');
const id = crypto.randomUUID ? crypto.randomUUID() : 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2);
const POLITICA_VERSAO = '2026-12-22'; // mudou o texto de privacidade.html, muda aqui também
const pagina = location.href.split('#')[0];

const origem = { referrer: document.referrer || '', pagina_entrada: pagina };
const q = new URLSearchParams(location.search);
['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid', 'ttclid'].forEach(k => { if (q.get(k)) origem[k] = q.get(k); });

fone.addEventListener('input', () => {
  const d = fone.value.replace(/\D/g, '').slice(0, 11), m = d.length > 10 ? 7 : 6;
  fone.value = d.length < 3 ? (d && '(' + d) : `(${d.slice(0, 2)}) ${d.slice(2, m)}${d.length > m ? '-' + d.slice(m) : ''}`;
});
form.addEventListener('input', () => { err.textContent = ''; });

let abriu = false;
form.addEventListener('focusin', () => { if (!abriu) { abriu = true; window.vpTrack('formulario_aberto', { onde: 'formulário' }); } });

form.addEventListener('submit', e => {
  e.preventDefault();
  const nome = $('#sNome').value.trim(), whatsapp = fone.value, tipo = $('#sTipo').value;
  const falta = !nome ? ['Escreva o seu nome.', '#sNome']
    : !/^\d{10,11}$/.test(whatsapp.replace(/\D/g, '')) ? ['Confira o WhatsApp: DDD e número.', '#sFone']
    : !tipo ? ['Escolha qual é o seu negócio.', '#sTipo']
    : !caixa.checked ? ['Marque a autorização para a gente poder te chamar.', '#sAceite'] : null;
  if (falta) { err.textContent = falta[0]; $(falta[1]).focus(); return; }

  const agora = new Date().toISOString();
  const envio = {
    evento: 'lead_completo', versao: 'simples', lead_id: id, etapa: 1, etapa_id: 'contato', total_etapas: 1,
    dados: { nome, whatsapp, tipo: [tipo], aceite: true },
    consentimento: {
      aceito: true, texto: caixa.closest('label').textContent.trim().replace(/\s+/g, ' '),
      politica: new URL('/privacidade', location.href).href, politica_versao: POLITICA_VERSAO,
      aceito_em: agora, fuso: Intl.DateTimeFormat().resolvedOptions().timeZone,
      onde: 'formulário', pagina, navegador: navigator.userAgent
    },
    origem, pagina, enviado_em: agora
  };
  window.vpTrack('generate_lead', { etapa: 1, etapa_id: 'contato' }, id);
  if (C.webhookUrl) {
    fetch(C.webhookUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(envio), keepalive: true, mode: 'cors' })
      .catch(x => console.warn('[Vizantu Pet] falha no envio', x));
  } else console.info('[Vizantu Pet] webhook não configurado. Envio:', envio);

  const ok = document.createElement('div');
  ok.className = 'ok'; ok.tabIndex = -1;
  ok.innerHTML = '<h3></h3><p>A gente vai te chamar no WhatsApp para marcar a conversa.</p>';
  $('h3', ok).textContent = `Pronto, ${nome.split(' ')[0]}!`;
  form.replaceChildren(ok); ok.focus({ preventScroll: true });
  form.scrollIntoView({ block: 'center' });
});

/* celular: o botão fixo aparece depois do topo e some no formulário */
const visto = new Map();
const io = new IntersectionObserver(es => {
  es.forEach(e => visto.set(e.target.id, e.isIntersecting));
  $('#fixo').classList.toggle('on', !visto.get('inicio') && !visto.get('contato'));
});
io.observe($('#inicio')); io.observe($('#contato'));
$('#year').textContent = new Date().getFullYear();
}
