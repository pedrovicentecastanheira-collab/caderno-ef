// Verifica o JavaScript da app antes de publicar: junta os módulos pela ordem do build (todos partilham o mesmo
// âmbito global) e procura erros que partem a app sem os testes darem por isso: nomes declarados duas vezes,
// variáveis que não existem, chaves repetidas, código inalcançável e atribuições a constantes.
import {readFileSync, readdirSync} from 'node:fs';
import {ESLint} from 'eslint';
import globals from 'globals';
const u = p => new URL(p, import.meta.url);
const fs = readdirSync(u('../src/js/')).filter(f => f.endsWith('.js')).sort();
let code = '', mapa = [];
fs.forEach(f => { const t = readFileSync(u('../src/js/' + f), 'utf8').replace(/\n$/, '') + '\n'; mapa.push([code.split('\n').length, f]); code += t; });
const onde = l => { let r = mapa[0]; for (const m of mapa) if (m[0] <= l) r = m; return [r[1], l - r[0] + 1]; };
const eslint = new ESLint({overrideConfigFile: true, overrideConfig: [{
  languageOptions: {ecmaVersion: 2023, sourceType: 'script', globals: {...globals.browser,
    XLSX: 'readonly', qrcode: 'readonly', google: 'readonly', gapi: 'readonly', msal: 'readonly'}},
  rules: {'no-undef': 'error', 'no-redeclare': 'error', 'no-dupe-keys': 'error', 'no-unreachable': 'error', 'no-const-assign': 'error',
    'no-dupe-args': 'error', 'no-self-assign': 'error', 'no-unsafe-finally': 'error', 'no-obj-calls': 'error', 'valid-typeof': 'error', 'use-isnan': 'error'}}]});
const [res] = await eslint.lintText(code, {filePath: 'caderno-ef.js'});
const erros = res.messages.filter(m => m.severity === 2);
erros.forEach(m => { const [f, l] = onde(m.line); console.log(`${f}:${l}  ${m.message}${m.ruleId ? ' (' + m.ruleId + ')' : ''}`); });
if (erros.length) { console.log(`\n${erros.length} problema(s) no JavaScript.`); process.exit(1); }
console.log(`JavaScript sem problemas (${fs.length} módulos).`);
