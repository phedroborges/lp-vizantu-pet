/* Vizantu Pet — versão simples (teste A/B): formulário curto, de uma tela, no topo e no fim da página.
   O envio tem o mesmo formato da página completa (ver o topo de form.js), com versao: "simples".
   Aqui o contato chega inteiro de uma vez, então o evento é sempre "lead_completo". */
{
const $ = (s, r = document) => r.querySelector(s);
const C = window.VP_CONFIG || {};
const forms = document.querySelectorAll('.cad-f'); // um no topo e outro no fim: é o mesmo lead
let abriu = false;
const id = crypto.randomUUID ? crypto.randomUUID() : 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2);
const POLITICA_VERSAO = '2026-12-22'; // mudou o texto de privacidade.html, muda aqui também
const pagina = location.href.split('#')[0];

const origem = { referrer: document.referrer || '', pagina_entrada: pagina };
const q = new URLSearchParams(location.search);
['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid', 'ttclid'].forEach(k => { if (q.get(k)) origem[k] = q.get(k); });

forms.forEach(form => {
const campo = n => form.elements[n], fone = campo('whatsapp'), caixa = $('.consent input', form), err = $('.err', form);
fone.addEventListener('input', () => {
  const d = fone.value.replace(/\D/g, '').slice(0, 11), m = d.length > 10 ? 7 : 6;
  fone.value = d.length < 3 ? (d && '(' + d) : `(${d.slice(0, 2)}) ${d.slice(2, m)}${d.length > m ? '-' + d.slice(m) : ''}`;
});
form.addEventListener('input', () => { err.textContent = ''; });

form.addEventListener('focusin', () => { if (!abriu) { abriu = true; window.vpTrack('formulario_aberto', { onde: form.dataset.onde }); } });

form.addEventListener('submit', e => {
  e.preventDefault();
  const nome = campo('nome').value.trim(), whatsapp = fone.value, tipo = campo('tipo').value;
  const falta = !nome ? ['Escreva o seu nome.', campo('nome')]
    : !/^\d{10,11}$/.test(whatsapp.replace(/\D/g, '')) ? ['Confira o WhatsApp: DDD e número.', fone]
    : !tipo ? ['Escolha qual é o seu negócio.', campo('tipo')]
    : !caixa.checked ? ['Marque a autorização para a gente poder te chamar.', caixa] : null;
  if (falta) { err.textContent = falta[0]; falta[1].focus(); return; }

  const agora = new Date().toISOString();
  const envio = {
    evento: 'lead_completo', versao: 'simples', lead_id: id, etapa: 1, etapa_id: 'contato', total_etapas: 1,
    dados: { nome, whatsapp, tipo: [tipo], aceite: true },
    consentimento: {
      aceito: true, texto: caixa.closest('label').textContent.trim().replace(/\s+/g, ' '),
      politica: new URL('/privacidade', location.href).href, politica_versao: POLITICA_VERSAO,
      aceito_em: agora, fuso: Intl.DateTimeFormat().resolvedOptions().timeZone,
      onde: form.dataset.onde, pagina, navegador: navigator.userAgent
    },
    origem, pagina, enviado_em: agora
  };
  window.vpTrack('generate_lead', { etapa: 1, etapa_id: 'contato' }, id);
  if (C.webhookUrl) {
    fetch(C.webhookUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(envio), keepalive: true, mode: 'cors' })
      .catch(x => console.warn('[Vizantu Pet] falha no envio', x));
  } else console.info('[Vizantu Pet] webhook não configurado. Envio:', envio);

  // os dois formulários viram o aviso: a pessoa não precisa preencher de novo
  forms.forEach(f => {
    const ok = document.createElement('div');
    ok.className = 'ok'; ok.tabIndex = -1;
    ok.innerHTML = '<h3></h3><p>A gente vai te chamar no WhatsApp para marcar a conversa.</p>';
    $('h3', ok).textContent = `Pronto, ${nome.split(' ')[0]}!`;
    f.replaceChildren(ok);
  });
  $('.ok', form).focus({ preventScroll: true });
  form.scrollIntoView({ block: 'center' });
});
});

/* depoimento: o vídeo só carrega quando a pessoa toca */
const caso = (window.VP_CASES || [])[0], url = caso && caso.video.url, vd = $('#vd');
if (url) {
  $('.vd-e', vd).remove();
  vd.insertAdjacentHTML('beforeend', '<button type="button" class="vd-p" aria-label="Assistir ao depoimento"><i></i></button>');
  $('.vd-p', vd).onclick = () => { vd.innerHTML = /\.mp4($|\?)/.test(url) ? `<video src="${url}" controls autoplay playsinline></video>` : `<iframe src="${url}" allow="autoplay; fullscreen" allowfullscreen title="Depoimento da Casa Caramelo"></iframe>`; };
}

/* celular: o botão fixo aparece depois do topo e some no formulário */
const visto = new Map();
const io = new IntersectionObserver(es => {
  es.forEach(e => visto.set(e.target.id, e.isIntersecting));
  $('#fixo').classList.toggle('on', !visto.get('inicio') && !visto.get('contato'));
});
io.observe($('#inicio')); io.observe($('#contato'));
$('#year').textContent = new Date().getFullYear();
}
