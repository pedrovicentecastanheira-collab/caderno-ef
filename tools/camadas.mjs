// Mostra as funções que módulos posteriores substituem («camadas»), por ordem de montagem.
// Uso: node tools/camadas.mjs [--min N]   (por omissão mostra as que têm 2 ou mais camadas)
import {readdirSync, readFileSync} from 'node:fs';
const dir = new URL('../src/js/', import.meta.url), min = +(process.argv[process.argv.indexOf('--min') + 1] || 2) || 2;
const re = /\{ ?(?:let [^;]+; )?const _[A-Za-z0-9]+ = ([A-Za-z0-9_$.]+|A\['[^']+'\])(?:\.bind\([A-Za-z]+\))?; ?\1 = /g;
const mapa = {}; let total = 0;
for (const f of readdirSync(dir).filter(x => x.endsWith('.js')).sort()) {
  const src = readFileSync(new URL(f, dir), 'utf8'); let m;
  while ((m = re.exec(src))) { (mapa[m[1]] = mapa[m[1]] || []).push(f.replace(/\.js$/, '')); total++; }
}
const lst = Object.entries(mapa).sort((a, b) => b[1].length - a[1].length);
console.log(`${total} camadas em ${lst.length} funções. Ganchos partilhados: aposRender(fn) e APAR_OPC (módulo 73).\n`);
for (const [fn, ms] of lst.filter(x => x[1].length >= min)) console.log(`${String(ms.length).padStart(2)}  ${fn}\n    ${ms.join(' → ')}`);
