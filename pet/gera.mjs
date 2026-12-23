/* Vizantu Pet — monta o site vizantu.pet a partir de pet/paginas/*.md (chamado pelo build.mjs).
   Página nova: crie o .md, com o mesmo cabeçalho das outras. Menu, sitemap.xml, llms.txt e dados
   estruturados saem sozinhos. Formato: "## título", listas, tabelas, "> citação", "?? pergunta". */
export const INDEXNOW = '71379069561ed73a128f55165b125140'; // código público do IndexNow (avisa o Bing quando uma página muda)
import fs from 'fs';
import path from 'path';
export const SITE = 'https://vizantu.pet';
const INSTA = 'https://www.instagram.com/vizantu/';
const AUTOR = { '@type': 'Person', '@id': 'https://vizantu.pet/#phedro-borges', name: 'Phedro Borges', jobTitle: 'Fundador da Vizantu Pet', image: 'https://vizantu.pet/assets/img/equipe/phedro-borges.webp', worksFor: { '@id': 'https://vizantu.pet/#empresa' } };
const LP = 'https://lp.vizantu.pet', EMP = SITE + '/#empresa', dir = import.meta.dirname, raiz = path.dirname(dir);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inl = s => esc(s)
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${u}"${/^http/.test(u) ? ' rel="noopener"' : ''}>${t}</a>`)
  .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
const limpo = s => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*/g, '');
const dataBR = d => new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d));
const medida = f => { // largura e altura do webp, para a página não pular
  const b = fs.readFileSync(path.join(raiz, 'assets/img', f + '.webp')), t = b.toString('latin1', 12, 16);
  if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (t === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
};
const img = (f, alt, extra = '') => { const [w, h] = medida(f); return `<img src="/assets/img/${f}.webp" width="${w}" height="${h}" alt="${esc(alt)}" ${extra}>`; };

function le(arq) {
  const linhas = fs.readFileSync(path.join(dir, 'paginas', arq), 'utf8').split('\n'), p = { arq, md: '' };
  let i = 0;
  for (; linhas[i].trim(); i++) { const n = linhas[i].indexOf(':'); p[linhas[i].slice(0, n)] = linhas[i].slice(n + 1).trim(); }
  p.md = linhas.slice(i).join('\n').trim();
  p.url = arq === 'index.md' ? '/' : '/' + arq.replace(/(\/index)?\.md$/, '');
  p.curto ||= limpo(p.h1.replace(' | ', ' '));
  const [corpo, ...perg] = p.md.split(/^\?\? /m);
  p.corpo = corpo; p.faq = perg.map(x => { const [q, ...r] = x.trim().split('\n'); return [q, r.join(' ').trim()]; });
  return p;
}

function blocos(txt, ctx) {
  return txt.trim().split(/\n\s*\n/).map(b => {
    const L = b.split('\n');
    if (ctx.listas[b.trim()]) return ctx.listas[b.trim()];
    if (L[0].startsWith('![')) { const m = L[0].match(/!\[(.*)\]\((.*)\)/); return `<figure>${img(m[2], m[1], 'loading="lazy"')}</figure>`; }
    if (L[0].startsWith('|')) {
      const cel = l => l.split('|').slice(1, -1).map(c => inl(c.trim()));
      return `<div class="tab" tabindex="0" role="region" aria-label="Tabela"><table${cel(L[0]).length > 2 ? ' class="larga-t"' : ''}><thead><tr>${cel(L[0]).map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${L.slice(2).map(l => `<tr>${cel(l).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
    if (/^- /.test(L[0])) return `<ul>${L.map(l => `<li>${inl(l.slice(2))}</li>`).join('')}</ul>`;
    if (/^\d+\. /.test(L[0])) return `<ol start="${parseInt(L[0])}">${L.map(l => `<li>${inl(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
    if (L[0].startsWith('> ')) return `<blockquote>${inl(L.map(l => l.slice(2)).join(' '))}</blockquote>`;
    return `<p>${inl(L.join(' '))}</p>`;
  }).join('\n');
}

export function geraPet({ min, app }) {
  const arqs = ['.', 'blog'].flatMap(d => fs.readdirSync(path.join(dir, 'paginas', d)).filter(f => f.endsWith('.md')).map(f => path.join(d, f)));
  const pg = arqs.map(le), por = g => pg.filter(p => p.grupo === g).sort((a, b) => a.ordem - b.ordem), guias = pg.filter(p => p.tipo === 'guia');
  const hoje = JSON.parse(fs.readFileSync(path.join(dir, 'datas.json'), 'utf8'));
  const cart = l => `<ul class="carts">${l.map(p => `<li><a class="cart" href="${p.url}"><b>${esc(p.curto)}</b><span>${esc(p.chamada || '')}</span></a></li>`).join('')}</ul>`;
  const listas = { '[[para-quem]]': cart(por('quem')), '[[servicos]]': cart(por('faz')), '[[guias]]': cart(guias) };
  const css = min(['assets/css/base.css', 'pet/pet.css'].map(f => fs.readFileSync(path.join(raiz, f), 'utf8')).join('\n').replaceAll('../fonts/', '/assets/fonts/'), 'css');
  const ref = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8'), simb = id => ref.match(new RegExp(`<symbol id="${id}"[\\s\\S]*?</symbol>`))[0];
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${ref.match(/<linearGradient id="g-pup"[\s\S]*?<\/linearGradient>/)[0]}</defs>${['wordmark', 'half-l', 'half-r', 'i-ne'].map(simb).join('')}</svg>`;
  const marca = ref.match(/<a class="brand" href="#inicio"[\s\S]*?<\/a>/)[0].replace('href="#inicio"', 'href="/"');
  const cta = (p, cls = '', t = 'Falar com especialista') => `<a class="btn ${cls}" href="${LP}/?utm_source=vizantu.pet&amp;utm_medium=organico&amp;utm_campaign=${p.url === '/' ? 'inicio' : p.url.split('/').pop()}#contato"><span>${t}</span><svg aria-hidden="true"><use href="#i-ne"/></svg></a>`;
  const nav = [['/#servicos', 'O que a gente faz'], ['/#para-quem', 'Para quem'], ['/case-casa-caramelo', 'Case'], ['/blog', 'Blog']];

  const pagina = p => {
    const [h1a, h1b] = p.h1.split(' | '), abs = SITE + p.url, mod = hoje[p.url] || p.data || hoje.padrao;
    const trilha = [['Início', '/']]; if (p.tipo === 'guia') trilha.push(['Blog', '/blog']); if (p.url !== '/') trilha.push([p.curto, p.url]);
    const secs = p.corpo.split(/^## /m).slice(1).map(s => { const n = s.indexOf('\n'); return [s.slice(0, n).trim(), s.slice(n)]; });
    const ancora = t => /^Para quem a gente/.test(t) ? 'para-quem' : t === 'O que a gente faz' ? 'servicos' : t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const rel = p.tipo === 'home' ? guias : p.tipo === 'blog' ? por('quem').concat(por('faz')) : p.tipo === 'guia' ? guias.filter(x => x !== p).slice(0, 4).concat(por('faz').slice(0, 2)) : [...por(p.grupo === 'faz' ? 'quem' : 'faz'), ...pg.filter(x => x.grupo === p.grupo && x !== p && p.grupo)].slice(0, 6);
    const ld = [
      { '@type': 'ProfessionalService', '@id': EMP, name: 'Vizantu Pet', url: SITE + '/', logo: SITE + '/logo.png', image: SITE + '/assets/img/link-vizantu-pet.jpg', description: pg.find(x => x.url === '/').resumo, slogan: 'Arquitetura de canais para negócios pet', email: 'contato@vizantu.com.br', taxID: '45.724.220/0001-04', areaServed: { '@type': 'Country', name: 'Brasil' }, parentOrganization: { '@type': 'Organization', name: 'Vizantu' }, alternateName: 'Vizantu', sameAs: [INSTA, 'https://www.tiktok.com/@vizantu', 'https://www.linkedin.com/company/vizantu/'], knowsAbout: ['marketing para pet shop', 'marketing veterinário', 'tráfego pago', 'social media', 'Perfil da Empresa no Google', 'arquitetura de canais'], hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Serviços', itemListElement: por('faz').map(s => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.curto, url: SITE + s.url } })) } },
      { '@type': 'WebSite', '@id': SITE + '/#site', url: SITE + '/', name: 'Vizantu Pet', inLanguage: 'pt-BR', publisher: { '@id': EMP } },
      { '@type': 'WebPage', '@id': abs + '#pagina', url: abs, name: p.titulo, description: p.desc, inLanguage: 'pt-BR', isPartOf: { '@id': SITE + '/#site' }, about: { '@id': EMP }, dateModified: mod }
    ];
    if (trilha.length > 1) ld.push({ '@type': 'BreadcrumbList', itemListElement: trilha.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) });
    if (p.tipo === 'servico') ld.push({ '@type': 'Service', name: limpo(p.h1.replace(' | ', ' ')), serviceType: p.curto, description: p.resumo, url: abs, provider: { '@id': EMP }, areaServed: { '@type': 'Country', name: 'Brasil' } });
    if (p.tipo === 'guia' || p.tipo === 'case') ld.push({ '@type': 'Article', headline: limpo(p.h1.replace(' | ', ' ')), description: p.desc, image: SITE + '/assets/img/' + (p.imagem ? p.imagem + '.webp' : 'link-vizantu-pet.jpg'), datePublished: p.data || hoje.padrao, dateModified: mod, author: AUTOR, publisher: { '@id': EMP }, mainEntityOfPage: { '@id': abs + '#pagina' }, inLanguage: 'pt-BR' });
    if (p.faq.length) ld.push({ '@type': 'FAQPage', '@id': abs + '#perguntas', mainEntity: p.faq.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: limpo(r) } })) });
    return `<!DOCTYPE html>
<html lang="pt-BR" data-versao="site">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(p.titulo)}</title>
<meta name="description" content="${esc(p.desc)}">
<meta name="robots" content="${p.tipo === '404' ? 'noindex' : 'index, follow, max-image-preview:large, max-snippet:-1'}">
${p.tipo === '404' ? '' : `<link rel="canonical" href="${abs}">`}
<meta property="og:type" content="${p.tipo === 'guia' ? 'article' : 'website'}">
<meta property="og:site_name" content="Vizantu Pet">
<meta property="og:locale" content="pt_BR">
<meta property="og:url" content="${abs}">
<meta property="og:title" content="${esc(p.titulo.replace(' | Vizantu Pet', ''))}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:image" content="${SITE}/assets/img/link-vizantu-pet.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0D0D0D">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon.png" type="image/png" sizes="96x96"><link rel="apple-touch-icon" href="/logo.png">
<link rel="preload" href="/assets/fonts/mona-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/poppins-400.woff2" as="font" type="font/woff2" crossorigin>
<script defer src="/${app}"></script>
<style>${css}</style>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld }).replace(/</g, '\\u003c')}</script>
</head>
<body>
${defs}
<a class="pulo" href="#conteudo">Pular para o conteúdo</a>
<header class="topo"><div class="topo-in">${marca}<nav class="nav" aria-label="Principal">${nav.map(([u, t]) => `<a href="${u}"${u === p.url ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>${cta(p, 'peq')}</div></header>
<main id="conteudo">
<div class="hero"><div class="wrap hero-in">
<div class="hero-t">${trilha.length > 1 ? `<nav class="trilha" aria-label="Você está em"><ol>${trilha.map(([n, u], i) => `<li>${i < trilha.length - 1 ? `<a href="${u}">${n}</a>` : `<span aria-current="page">${esc(n)}</span>`}</li>`).join('')}</ol></nav>` : ''}
<h1>${esc(h1a)} <b>${esc(h1b || '')}</b></h1>
<div class="acao">${cta(p)}<small>Reunião on-line, para todo o Brasil</small></div></div>
<div class="hero-c"><svg class="l" aria-hidden="true"><use href="#half-l"/></svg><svg class="r" aria-hidden="true"><use href="#half-r"/></svg>${img(`dogs/${p.cao}-p`, 'Cachorro com a bandana roxa da Vizantu Pet', 'fetchpriority="high"')}</div>
</div></div>
<div class="resumo"><div class="wrap"><small>${p.tipo === 'guia' ? 'Resposta rápida' : 'Em resumo'}${p.tipo === 'guia' ? '<i>Por Phedro Borges</i>' : ''}</small><p>${inl(p.resumo)}</p></div></div>
${p.imagem ? `<div class="larga"><div class="wrap">${img(p.imagem, p.imagemAlt)}</div></div>` : ''}
<article>
${secs.map(([t, c]) => `<section id="${ancora(t)}"><div class="wrap"><h2><span>${esc(t)}</span></h2><div class="tx">${blocos(c, { listas })}</div></div></section>`).join('\n')}
${p.faq.length ? `<section class="faq" id="perguntas"><div class="wrap"><h2><span>Perguntas frequentes</span></h2><div class="tx">${p.faq.map(([q, r]) => `<details><summary>${esc(q)}</summary><p>${inl(r)}</p></details>`).join('')}</div></div></section>` : ''}
${rel.length && p.tipo !== '404' ? `<section><div class="wrap"><h2><span>${p.tipo === 'home' ? 'Do nosso blog' : 'Veja também'}</span></h2><div class="tx">${cart(rel)}${p.tipo === 'guia' || p.tipo === 'case' ? `<div class="assina">${img('equipe/phedro-borges', 'Phedro Borges, da Vizantu Pet', 'loading="lazy"')}<p><b>Escrito por Phedro Borges</b>Fundador da Vizantu Pet, agência de marketing só para negócios pet.<br>Atualizado em <time datetime="${mod}">${dataBR(mod)}</time>.</p></div>` : ''}</div></div></section>` : ''}
</article>
<section class="fim"><div class="wrap"><div><h2>Quer ver o desenho <b>do seu negócio?</b></h2><p>Você responde o cadastro em 2 minutos e a gente chega na reunião com o <span style="white-space:nowrap">raio-x</span> dos seus canais.</p></div>${cta(p, '', 'Fazer meu cadastro')}</div></section>
</main>
<footer class="pe"><div class="wrap"><div class="pe-g"><div><b>Vizantu Pet</b>Agência de performance e vendas só para negócios pet. Atendimento on-line em todo o Brasil.</div>
${[['Para quem', por('quem')], ['O que a gente faz', [...por('faz'), pg.find(x => x.tipo === 'case')]], ['Blog', guias]].map(([t, l]) => `<div><b>${t}</b><ul>${l.map(x => `<li><a href="${x.url}">${esc(x.curto)}</a></li>`).join('')}</ul></div>`).join('')}</div>
<div class="pe-f"><span>© 2026 Vizantu Pet · CNPJ 45.724.220/0001-04</span><a href="mailto:contato@vizantu.com.br">contato@vizantu.com.br</a><a href="${INSTA}" rel="noopener me">Instagram @vizantu</a><a href="${LP}/privacidade">Política de privacidade</a></div></div></footer>
</body>
</html>`.replace(/>\s*\n\s*</g, '>\n<');
  };

  const saida = Object.fromEntries(pg.map(p => [(p.url === '/' ? 'index' : p.url.slice(1)) + '.html', pagina(p)]));
  const ind = pg.filter(p => p.tipo !== '404'), ordem = ['home', 'servico', 'case', 'blog', 'guia'];
  ind.sort((a, b) => ordem.indexOf(a.tipo) - ordem.indexOf(b.tipo));
  saida['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${ind.map(p => `  <url><loc>${SITE}${p.url}</loc><lastmod>${hoje[p.url] || p.data || hoje.padrao}</lastmod></url>`).join('\n')}\n</urlset>\n`;
  saida['robots.txt'] = `# Vizantu Pet: buscadores e assistentes de IA podem ler tudo\n${['*', 'Googlebot', 'Google-Extended', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Applebot', 'Applebot-Extended', 'meta-externalagent', 'CCBot'].map(b => 'User-agent: ' + b).join('\n')}\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`;
  const lista = (t, l) => `## ${t}\n\n${l.map(p => `- [${p.curto}](${SITE}${p.url}): ${p.desc}`).join('\n')}\n`;
  saida['llms.txt'] = `# Vizantu Pet\n\n> ${pg.find(p => p.url === '/').resumo}\n\nEmpresa: Vizantu Pet, braço da Vizantu dedicado a negócios pet. CNPJ 45.724.220/0001-04. Contato: contato@vizantu.com.br. Instagram: ${INSTA} Atende o Brasil todo, on-line, em português.\n\n${lista('Para quem', por('quem'))}\n${lista('Serviços', por('faz'))}\n${lista('Case', pg.filter(p => p.tipo === 'case'))}\n${lista('Guias', guias)}\n## Texto completo\n\n- [llms-full.txt](${SITE}/llms-full.txt): todas as páginas em um arquivo só\n`;
  saida['llms-full.txt'] = ind.map(p => `# ${p.h1.replace(' | ', ' ')}\n\nEndereço: ${SITE}${p.url}\n\n${p.resumo}\n\n${p.md.replace(/^\[\[.*\]\]$/gm, '').replace(/^\?\? /gm, '### ').replace(/\]\(\//g, `](${SITE}/`)}`).join('\n\n---\n\n') + '\n';
  saida[INDEXNOW + '.txt'] = INDEXNOW;
  return { saida, paginas: ind.map(p => SITE + p.url) };
}
