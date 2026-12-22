// Junta src/index.html + src/css/*.css + src/js/*.js (por ordem do nome) num único app/index.html.
// Gera também artifact/index.html: a mesma app para publicar como página na conta Claude (sem <html>/<head>/<body>,
// sem manifesto nem service worker, que essa página não usa).
import {readFileSync, writeFileSync, readdirSync, mkdirSync} from 'node:fs';
// Limite de tamanho da app: se for ultrapassado, o build falha (a app abre devagar nos telemóveis mais fracos).
const LIMITE_KB = 2300;
import {createHash} from 'node:crypto';
const u = p => new URL(p, import.meta.url);
const dir = d => readdirSync(u('./src/' + d)).filter(f => /\.(css|js)$/.test(f)).sort().map(f => readFileSync(u(`./src/${d}/${f}`), 'utf8').replace(/\n$/, '')).join('\n');
const tpl = readFileSync(u('./src/index.html'), 'utf8');
const js = dir('js'), css = dir('css'), versao = createHash('sha1').update(tpl + css + js).digest('hex').slice(0, 8);
const jsv = js.replace("'@VERSAO@'", `'${versao}'`);
// Para publicar na conta Claude: tudo num só ficheiro.
const html = tpl.replace('<!-- @CSS -->', () => css).replace('<!-- @JS -->', () => jsv);
// Na app (GitHub Pages): o código vai num ficheiro à parte, app.js. O navegador guarda o código já compilado de um
// ficheiro .js (o de um <script> dentro da página não), e a app arranca cerca de 40 % mais depressa da segunda vez.
// O nome leva a versão, para a página e o código nunca ficarem em versões diferentes.
const appjs = `app.js?v=${versao}`;
writeFileSync(u('./app/index.html'), html.replace('<script>\n' + jsv + '\n</script>', () => `<script src="${appjs}"></script>`));
writeFileSync(u('./app/app.js'), jsv + '\n');
if (!readFileSync(u('./app/index.html'), 'utf8').includes(`<script src="${appjs}">`)) { console.error('Não foi possível separar o app.js do index.html.'); process.exit(1); }
// a versão do service worker acompanha o código: muda sozinha a cada alteração (não é preciso mexer à mão)
const sw = readFileSync(u('./app/sw.js'), 'utf8'), sw2 = sw.replace(/^const VERSAO = '[^']*';/m, `const VERSAO = 'caderno-ef-${versao}';`).replace(/^const APPJS = '[^']*';/m, `const APPJS = './${appjs}';`);
if (sw2 !== sw) writeFileSync(u('./app/sw.js'), sw2);
const head = html.slice(html.indexOf('<head>') + 6, html.indexOf('</head>')), body = html.slice(html.indexOf('<body>') + 6, html.lastIndexOf('</body>'));
const art = '<meta name="claude:viewport-fit-sides" content="cover">\n' + head
  .replace(/<meta (charset|name="(viewport|theme-color|apple-mobile-web-app-[^"]*|mobile-web-app-capable)")[^>]*>\n?/g, '')
  .replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g, '')
  + '\n<style>body::before{content:"";position:fixed;inset:0 0 auto;height:env(safe-area-inset-top,0px);z-index:25;background:var(--surface)}</style>\n'
  + body.replace(/<script>if \('serviceWorker'[^\n]*<\/script>\n?/, '');
mkdirSync(u('./artifact/'), {recursive: true});
writeFileSync(u('./artifact/index.html'), art);
const kb = Math.round(Buffer.byteLength(html) / 1024);
if (kb > LIMITE_KB) { console.error(`A app tem ${kb} KB, acima do limite de ${LIMITE_KB} KB. Reduza o tamanho ou suba o limite em build.mjs com razão.`); process.exit(1); }
console.log(`app/index.html e artifact/index.html construídos (${kb} KB, versão ${versao})`);
