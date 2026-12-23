// Instantâneos do HTML: garante que uma arrumação do código não muda nada do que se vê.
// Uso (com o servidor: node tests/serve.mjs):
//   node tools/instantaneos.mjs guardar   → guarda o HTML de vários ecrãs em muitos estados
//   node tools/instantaneos.mjs comparar  → volta a gerar e diz o que ficou diferente (sai com 1 se houver diferenças)
// Os estados são sempre os mesmos: turma de exemplo, relógio fixo e números «aleatórios» repetíveis.
import {chromium} from '@playwright/test';
import {existsSync, readFileSync, writeFileSync, mkdirSync} from 'node:fs';
const modo = process.argv[2] || 'comparar', F = 'test-results/instantaneos.json';
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const b = await chromium.launch(exe ? {executablePath: exe} : {}); const c = await b.newContext({viewport: {width: 390, height: 844}, locale: 'pt-PT', timezoneId: 'Europe/Lisbon'});
await c.addInitScript(() => { window.__semente = (s0) => { let s = s0; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }; window.__semente(12345); });
await c.route(/youtube|vimeo|ytimg|fonts\.(googleapis|gstatic)|cdnjs/, r => r.abort());
const p = await c.newPage(); await p.clock.setFixedTime(new Date('2026-11-25T10:00:00'));
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(process.env.CADERNO_URL || 'http://localhost:8770/'); await p.waitForFunction(() => typeof CFG !== 'undefined' && CFG);
const out = await p.evaluate(() => {
  window.__semente(12345);   // recomeça aqui: o que corre ao arrancar não muda os ids da turma de exemplo
  makeDemo(); const o = {}, t0 = turma(), als0 = alunosOf(t0);
  if (als0[0]) als0[0].saude = 'Asma: tem a bomba no saco';   // para o alerta de saúde do modo aula
  // nota ajustada com comentário, marcas do atletismo e correções das fases do salto (relatórios)
  if (als0[0]) { const v = avalOf(t0.id, 1), a0 = als0[0].id, m0 = Object.keys(((v.af || {})[a0]) || {})[0] || 'Voleibol', alt = fsTecs(t0.ciclo, ATL_ALT)[0];
    v.mn = {[a0]:{[m0]:{n:18, c:'Bom trabalho'}}}; v.mk = {[a0]:{res:[612, 598], vel:[7.1], alt:[118]}};
    if (alt) v.fs = {[a0]:{[ATL_ALT]:{[alt.c.id]:{s:[1, 0, null, 1], e:[null, 1, null, null]}}}}; S.aval[v.id] = v; }
  // uma aula anterior com plano (para «Repetir a aula anterior?»)
  { const ant = aulasOf(t0.id)[0]; if (ant) ant.plano = {aq:{txt:'Corrida e mobilização', min:10}, pf:[{nome:'Passe em pares', min:20, crit:'Bola alta'}], rc:{txt:'Alongamentos', min:5}}; }
  Object.values(S.turmas).forEach(t => { UI.turma = t.id; const als = alunosOf(t);
    [1, 2, 3].forEach(p => { UI.p = p;
      o[`inicio|${t.id}|${p}`] = vInicio();
      UI.tab = 'avaliar'; UI.avMode = 'grelha';
      o[`gtoolbar|${t.id}|${p}|doms`] = gToolbar(true); o[`gtoolbar|${t.id}|${p}|sem`] = gToolbar(false);
      als.forEach(al => { o[`rel|${t.id}|${p}|${al.id}`] = relHtml(t, p, al); o[`relal|${t.id}|${p}|${al.id}`] = relAlunoHtml(t, p, al); });
    });
    UI.p = 1; UI.tab = 'turma';
    // ficha do aluno: todos os separadores, sozinha e ao lado da lista (computador)
    if (als[0]) { const ttsAntes = window.speechSynthesis; [1, 2].forEach(p => { UI.p = p; als.slice(0, 3).forEach(al => ATABS.map(x => x[0]).forEach(k => { UI.atab = k; o[`ficha|${t.id}|${p}|${al.id}|${k}`] = vAlunoPage(t, al, false); if (al === als[0]) o[`ficha-pc|${t.id}|${p}|${al.id}|${k}`] = vAlunoPage(t, al, true); })); }); delete UI.atab; void ttsAntes; }
    aulasOf(t.id).slice(0, 8).forEach(a => { UI.maula = a.id; ['antes', 'durante', 'depois'].forEach(st => { UI.mstep = st; UI.tsub = 'aula'; o[`aula|${t.id}|${a.id}|${st}`] = vModoAula(t); }); });
    // uma aula nova sem plano, depois de aulas com plano (repetir a aula anterior)
    const a = Object.values(S.aulas).filter(x => x.turmaId === t.id).pop();
    if (a) { const n = {id:'aula-nova-' + t.id, turmaId:t.id, data:'2026-11-25', materias:(a.materias || []).slice(), presencas:{}}; S.aulas[n.id] = n; UI.maula = n.id; UI.mstep = 'antes'; o[`aula|${t.id}|nova|antes`] = vModoAula(t); }
  });
  // Início noutras situações: aula agora e a seguir, aulas já dadas hoje, e o Início personalizado
  UI.turma = t0.id; UI.p = 1; const hor = t0.horario;
  [['agora', [{d:3, h:'09:45'}, {d:3, h:'11:30'}, {d:3, h:'15:00'}]], ['seguir', [{d:3, h:'11:30'}]], ['ja-dadas', [{d:3, h:'08:00'}]]].forEach(([n, hs]) => { t0.horario = hs; o[`inicio-${n}`] = vInicio(); });
  t0.horario = [{d:3, h:'09:45'}]; UI.iniOff = []; UI.iniOrd = ['ultimas', 'turmas']; o['inicio-pers'] = vInicio(); delete UI.iniOff; delete UI.iniOrd;
  t0.alunos.length && (o['inicio-sem-alunos-outra'] = (() => { const t1 = {id:'t-vazia', nome:'5.º Z', ciclo:'2', ano:5, alunos:[], horario:[{d:3, h:'09:50'}]}; S.turmas[t1.id] = t1; UI.turma = t1.id; const r = vInicio(); UI.turma = t0.id; delete S.turmas[t1.id]; return r; })());
  t0.horario = hor;
  // compara o que o navegador lê (o mesmo DOM é o mesmo ecrã), não a forma exata do texto
  const d = document.createElement('div'); Object.keys(o).forEach(k => { d.innerHTML = o[k]; o[k] = d.innerHTML; });
  return o;
});
await b.close();
if (errs.length) { console.log('Erros de JavaScript:', errs); process.exit(1); }
mkdirSync('test-results', {recursive: true});
if (modo === 'guardar') { writeFileSync(F, JSON.stringify(out)); console.log(`${Object.keys(out).length} instantâneos guardados em ${F}`); process.exit(0); }
const ref = JSON.parse(readFileSync(F, 'utf8')), dif = [];
new Set([...Object.keys(ref), ...Object.keys(out)]).forEach(k => { if (ref[k] !== out[k]) dif.push(k); });
dif.slice(0, 10).forEach(k => { const a = ref[k] || '', z = out[k] || ''; let i = 0; while (i < a.length && a[i] === z[i]) i++;
  console.log(`DIFERENTE ${k}\n  antes:  …${a.slice(Math.max(0, i - 80), i + 120)}\n  depois: …${z.slice(Math.max(0, i - 80), i + 120)}`); });
console.log(dif.length ? `${dif.length} de ${Object.keys(ref).length} instantâneos diferentes.` : `Os ${Object.keys(ref).length} instantâneos são iguais.`);
process.exit(dif.length ? 1 : 0);
