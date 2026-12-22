/* Vizantu Pet — rastreamento. Os códigos ficam em config.js, em "tags".
   As ferramentas só carregam depois que a página terminou de abrir, para não atrasar o site.
   O que acontece antes disso fica na fila e é enviado em seguida.

   O que a pessoa fez        Meta                    Google Analytics      Google Ads
   abriu a página            PageView                page_view             visita
   abriu o formulário        FormularioAberto        formulario_aberto
   deixou nome e WhatsApp    Lead                    generate_lead         googleAdsLead
   respondeu uma etapa                               formulario_etapa
   completou o formulário    CompleteRegistration    lead_completo         googleAdsCompleto
   disse que não quer        LeadDesqualificado      lead_desqualificado
   clicou no WhatsApp        Contact                 clique_whatsapp

   O Clarity e o Tag Manager recebem todos, com o nome da coluna do Google Analytics.
   Nome, telefone, e-mail e respostas do formulário nunca vão para essas ferramentas.
   Se colocar o Tag Manager, não repita dentro dele uma ferramenta que já tem código no config.js:
   cada lead seria contado duas vezes. */
{
const T = (window.VP_CONFIG && window.VP_CONFIG.tags) || {};
const FORMATO = {
  metaPixel: /^\d{10,20}$/, googleAnalytics: /^G-[A-Z0-9]+$/, googleAds: /^AW-\d+$/,
  googleAdsLead: /^AW-\d+\/[\w-]+$/, googleAdsCompleto: /^AW-\d+\/[\w-]+$/, clarity: /^[a-z0-9]{6,}$/, tagManager: /^GTM-[A-Z0-9]+$/
};
// no computador de quem desenvolve nada é enviado, para não sujar os números
const local = /^(localhost|127\.|\[::1\]|$)/.test(location.hostname);
const id = {};
Object.keys(FORMATO).forEach(k => {
  const v = String(T[k] || '').trim();
  if (!v) return;
  if (!FORMATO[k].test(v)) { console.warn(`[Vizantu Pet] código em formato errado no config.js: ${k} = "${v}"`); return; }
  if (!local) id[k] = v;
});
if (!id.googleAds) { const c = id.googleAdsLead || id.googleAdsCompleto; if (c) id.googleAds = c.split('/')[0]; }

const carregar = src => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); };
const scripts = [];
const dl = window.dataLayer = window.dataLayer || [];
function gtag() { dl.push(arguments); }

const google = [id.googleAnalytics, id.googleAds].filter(Boolean);
if (google.length) {
  window.gtag = gtag;
  gtag('js', new Date());
  google.forEach(g => gtag('config', g));
  scripts.push('https://www.googletagmanager.com/gtag/js?id=' + google[0]);
}
if (id.tagManager) {
  dl.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  scripts.push('https://www.googletagmanager.com/gtm.js?id=' + id.tagManager);
}
if (id.metaPixel) {
  const f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
  window._fbq = f; f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
  f('init', id.metaPixel); f('track', 'PageView');
  scripts.push('https://connect.facebook.net/pt_BR/fbevents.js');
}
if (id.clarity) {
  const c = window.clarity = function () { (c.q = c.q || []).push(arguments); };
  scripts.push('https://www.clarity.ms/tag/' + id.clarity);
}
if (scripts.length) {
  const ir = () => (window.requestIdleCallback ? requestIdleCallback(() => scripts.forEach(carregar), { timeout: 1500 }) : setTimeout(() => scripts.forEach(carregar), 200));
  document.readyState === 'complete' ? ir() : addEventListener('load', ir, { once: true });
}

const META = {
  formulario_aberto: ['trackCustom', 'FormularioAberto'], generate_lead: ['track', 'Lead'], lead_completo: ['track', 'CompleteRegistration'],
  lead_desqualificado: ['trackCustom', 'LeadDesqualificado'], clique_whatsapp: ['track', 'Contact']
};
const ADS = { generate_lead: id.googleAdsLead, lead_completo: id.googleAdsCompleto };

/* leadId identifica o lead sem dizer quem é: serve para não contar duas vezes
   quando o CRM também avisar a Meta e o Google sobre o mesmo lead */
const versao = document.documentElement.dataset.versao || 'completa'; // teste A/B: qual página a pessoa viu
window.vpTrack = (evento, dados = {}, leadId) => {
  dados = { ...dados, versao };
  if (id.googleAnalytics) gtag('event', evento, { ...dados, send_to: id.googleAnalytics });
  if (ADS[evento] && id.googleAds) gtag('event', 'conversion', { send_to: ADS[evento], ...(leadId && { transaction_id: leadId }) });
  if (id.tagManager) dl.push({ event: evento, ...dados, ...(leadId && { lead_id: leadId }) });
  if (id.metaPixel && META[evento]) fbq(...META[evento], { versao }, leadId ? { eventID: `${leadId}-${evento}` } : undefined);
  if (id.clarity) clarity('event', evento);
};

document.addEventListener('click', e => { if (e.target.closest('a[href*="wa.me/"]')) window.vpTrack('clique_whatsapp'); });
}
