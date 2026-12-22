/* Monta a versão de publicar em dist/: node build.mjs
   Junta e encolhe CSS e JS, põe o CSS dentro do HTML e copia só o que a página usa.
   Edite sempre os arquivos de assets/ e index.html; dist/ é gerada de novo a cada vez. */
import { execFileSync } from 'child_process';
import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
const root = import.meta.dirname, out = path.join(root, 'dist');
const min = (code, loader) => execFileSync('npx', ['--yes', 'esbuild@0.28.2', '--minify', '--charset=utf8', '--loader=' + loader, '--target=' + (loader === 'css' ? 'safari16,chrome110' : 'es2020')], { input: code, cwd: '/', maxBuffer: 1e8 }).toString().trim();
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let html = read('index.html');

const js = min([...html.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map(m => read(m[1])).join('\n;'), 'js');
const css = min(read('assets/css/site.css').replaceAll('../fonts/', 'assets/fonts/'), 'css');
const app = `assets/app.${createHash('sha256').update(js).digest('hex').slice(0, 8)}.js`;

html = html
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<meta name="claude:search"[^>]*>\s*/, '')
  .replace(/\s*<script defer src="[^"]+"><\/script>/g, '')
  .replace('<link rel="stylesheet" href="assets/css/site.css">', () => `<script defer src="${app}"></script>\n<style>${css}</style>`)
  .replace(/>\s*\n\s*</g, '>\n<');

// só vai para a pasta o que o HTML, o CSS ou o JS citam
const all = html + js, used = new Set([...all.matchAll(/assets\/(?:img|fonts)\/[\w./-]+\.(?:webp|jpg|svg|woff2)/g)].map(m => m[0]));
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const img = walk(path.join(root, 'assets/img')).map(f => path.relative(root, f));
// caminhos montados no JS: assets/img/case/${f}.webp
img.forEach(f => { const n = path.basename(f, path.extname(f)).replace(/-p$/, ''); if (new RegExp(`["'\`]${n}["'\`]`).test(js) && (!f.includes('/dogs/') || f.endsWith('-p.webp'))) used.add(f); });

fs.rmSync(out, { recursive: true, force: true });
const put = (f, d) => { const p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, d); };
put('index.html', html); put(app, js);
// política de privacidade: página à parte, sem JavaScript nem rastreamento
put('privacidade.html', read('privacidade.html').replace(/<style>([\s\S]*?)<\/style>/, (_, c) => `<style>${min(c, 'css')}</style>`));
used.forEach(f => put(f, fs.readFileSync(path.join(root, f))));
// já deixa pronto o arquivo comprimido que o servidor entrega (ver Caddyfile)
['index.html', 'privacidade.html', app].forEach(f => {
  const d = fs.readFileSync(path.join(out, f));
  put(f + '.br', zlib.brotliCompressSync(d, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: d.length } }));
  put(f + '.gz', zlib.gzipSync(d, { level: 9 }));
});
console.log([...used].sort().join('\n'), `\nHTML ${html.length}  JS ${js.length}`);
