/* Vizantu Pet — manda o lead para o CRM (VP_CONFIG.webhookUrl).
   Se a internet cair ou o servidor estiver reiniciando, tenta de novo algumas vezes.
   Cada envio leva tudo o que a pessoa já respondeu, então só o mais novo precisa chegar. */
{
let ultimo = 0;
window.vpEnviar = envio => {
  const url = (window.VP_CONFIG || {}).webhookUrl;
  if (!url) { console.info('[Vizantu Pet] webhook não configurado. Envio:', envio); return; }
  const vez = ++ultimo, esperas = [2000, 8000, 25000];
  const tenta = () => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(envio), keepalive: true, mode: 'cors' })
    .then(r => { if (r.status >= 500 || r.status === 429) throw new Error('HTTP ' + r.status); })
    .catch(e => {
      const espera = esperas.shift();
      if (espera && vez === ultimo) setTimeout(() => { if (vez === ultimo) tenta(); }, espera);
      else console.warn('[Vizantu Pet] falha no envio', e);
    });
  tenta();
};
}
