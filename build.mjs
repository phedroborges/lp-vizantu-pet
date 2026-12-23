/* Monta a versão de publicar em dist/: node build.mjs
   Junta e encolhe CSS e JS, põe o CSS dentro do HTML e copia só o que a página usa.
   Edite sempre os arquivos de assets/ e index.html; dist/ é gerada de novo a cada vez. */
import { execFileSync } from 'child_process';
import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { geraPet } from './pet/gera.mjs';
const root = import.meta.dirname, out = path.join(root, 'dist');
const min = (code, loader) => execFileSync('npx', ['--yes', 'esbuild@0.28.2', '--minify', '--charset=utf8', '--loader=' + loader, '--target=' + (loader === 'css' ? 'safari16,chrome110' : 'es2020')], { input: code, cwd: '/', maxBuffer: 1e8 }).toString().trim();
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

/* cada página leva o próprio CSS dentro dela e o próprio arquivo de JavaScript */
function monta(pagina) {
let html = read(pagina);
const js = min([...html.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map(m => read(m[1])).join('\n;'), 'js');
const css = min([...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m => read(m[1])).join('\n').replaceAll('../fonts/', 'assets/fonts/'), 'css');
const app = `assets/app.${createHash('sha256').update(js).digest('hex').slice(0, 8)}.js`;

html = html
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<meta name="claude:search"[^>]*>\s*/, '')
  .replace(/\s*<script defer src="[^"]+"><\/script>/g, '')
  .replace(/(<link rel="stylesheet" href="[^"]+">\s*)+/, () => `<script defer src="${app}"></script>\n<style>${css}</style>\n`)
  .replace(/>\s*\n\s*</g, '>\n<');
return { pagina, html, js, app };
}
const paginas = ['index.html', 'simples.html'].map(monta);

// site vizantu.pet (páginas para o Google): sai em dist/pet, com o rastreamento das outras páginas
const petJs = min(['assets/js/config.js', 'assets/js/track.js'].map(read).join('\n;'), 'js');
const petApp = `assets/app.${createHash('sha256').update(petJs).digest('hex').slice(0, 8)}.js`;
const pet = geraPet({ min, app: petApp }).saida;

// só vai para a pasta o que o HTML, o CSS ou o JS citam
const js = paginas.map(p => p.js).join('\n'), all = paginas.map(p => p.html).join('\n') + js + Object.values(pet).join('\n'), used = new Set([...all.matchAll(/assets\/(?:img|fonts)\/[\w./-]+\.(?:webp|jpg|svg|woff2)/g)].map(m => m[0]));
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const img = walk(path.join(root, 'assets/img')).map(f => path.relative(root, f));
// caminhos montados no JS: assets/img/case/${f}.webp
img.forEach(f => { const n = path.basename(f, path.extname(f)).replace(/-p$/, ''); if (new RegExp(`["'\`]${n}["'\`]`).test(js) && (!f.includes('/dogs/') || f.endsWith('-p.webp'))) used.add(f); });

fs.rmSync(out, { recursive: true, force: true });
const put = (f, d) => { const p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, d); };
paginas.forEach(p => { put(p.pagina, p.html); put(p.app, p.js); });
// política de privacidade: página à parte, sem JavaScript nem rastreamento
put('privacidade.html', read('privacidade.html').replace(/<style>([\s\S]*?)<\/style>/, (_, c) => `<style>${min(c, 'css')}</style>`));
used.forEach(f => put(f, fs.readFileSync(path.join(root, f))));
put(petApp, petJs);
Object.entries(pet).forEach(([f, d]) => put('pet/' + f, d));
['favicon.svg', 'favicon.png', 'logo.png'].forEach(f => put('pet/' + f, fs.readFileSync(path.join(root, 'pet', f))));
// já deixa pronto o arquivo comprimido que o servidor entrega (ver Caddyfile)
[...paginas.flatMap(p => [p.pagina, p.app]), 'privacidade.html', petApp, ...Object.keys(pet).map(f => 'pet/' + f)].forEach(f => {
  const d = fs.readFileSync(path.join(out, f));
  put(f + '.br', zlib.brotliCompressSync(d, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: d.length } }));
  put(f + '.gz', zlib.gzipSync(d, { level: 9 }));
});
console.log([...used].sort().join('\n'), paginas.map(p => `\n${p.pagina}: HTML ${p.html.length}  JS ${p.js.length}`).join(''), `\nvizantu.pet: ${Object.keys(pet).length} arquivos`);
