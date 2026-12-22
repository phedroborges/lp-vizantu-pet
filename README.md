# Página da Vizantu Pet

Site de uma página, em HTML, CSS e JavaScript puros.

## Colocar no ar com o Easypanel

1. Crie um serviço do tipo **App**.
2. Em **Source**, aponte para `phedroborges/lp-vizantu-pet`, branch `main`, caminho `/`.
3. Em **Build**, escolha **Dockerfile** (arquivo `Dockerfile`).
4. Clique em **Deploy**.
5. Em **Domains**, coloque o domínio com a porta **80** e HTTPS ligado.

Não precisa de variável de ambiente, banco nem volume.

## Preencher antes de anunciar

No arquivo `assets/js/config.js`:

- `webhookUrl`: endereço que recebe os leads do formulário. **Vazio, nenhum lead é enviado.**
- `whatsapp`: número com DDI e DDD, só dígitos. Vazio, o botão do WhatsApp leva para o formulário.

## Códigos de rastreamento

No mesmo `config.js`, em `tags`, cole só o código de cada ferramenta (Meta, Google Analytics, Google Ads, Clarity e, se usar, Tag Manager). Campo vazio não carrega nada. A tabela do que cada uma mede está no topo de `assets/js/track.js`.

Tudo em `config.js` fica visível no site: não coloque senha nem chave ali.

## Formato dos leads

O formato do que é enviado está no topo de `assets/js/form.js`.

## Teste A/B

- Página completa: `lp.vizantu.pet` (`index.html`, `site.css`, `form.js` e outros)
- Página simples: `lps.vizantu.pet` (`simples.html`, `simples.css`, `simples.js`)

As duas saem do mesmo serviço: o `Caddyfile` escolhe a página pelo domínio. As duas usam `base.css`, `config.js` e `track.js`. Todo evento e todo lead levam `versao` ("completa" ou "simples"). Para comparar, use o evento `generate_lead` e, depois, quantas reuniões cada uma gerou.

## Mexer no site

- Textos: `index.html`
- Política de privacidade: `privacidade.html`
- Cases: `assets/js/cases.js`
- Visual: `assets/css/site.css`

A pasta `dist/` é gerada na hora do deploy e não vai para o Git. Para gerar no computador: `node build.mjs`.
