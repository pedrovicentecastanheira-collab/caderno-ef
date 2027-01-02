// Testes rápidos às contas da avaliação e à proteção dos dados. Não dependem do aparelho: correm só no projeto
// «computador». Cada teste monta uma turma pequena dentro da página e confere os resultados com contas feitas à mão.
import {test, expect} from '@playwright/test';

let errs = [];
test.beforeEach(async ({page}, ti) => {
  test.skip(ti.project.name !== 'computador', 'contas iguais em todos os aparelhos');
  errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.clock.setFixedTime(new Date('2026-11-25T10:00:00'));
  await page.goto('/');
  await page.waitForFunction(() => typeof CFG !== 'undefined' && CFG !== null);
  // uma turma de teste com uma aluna de 14 anos, sem aulas (0 faltas, 0 sem material)
  await page.evaluate(() => {
    const t = {id:'tt', nome:'9.º T', ciclo:'3', ano:9, escala:'0-20', alunos:[{id:'a1', nome:'Ana Teste', sexo:'F', i31:14, num:1, disp:[]}]};
    S.turmas.tt = t; UI.turma = 'tt'; UI.p = 1;
    window.T = t; window.AL = t.alunos[0];
    window.V = p => { const v = avalOf('tt', p || 1); S.aval[v.id] = v; return v; };
  });
});
test.afterEach(() => expect(errs, 'erros de JavaScript na página').toEqual([]));

test('nível das matérias e nota das atividades físicas (AF)', async ({page}) => {
  const r = await page.evaluate(() => { const v = V(); v.af = {a1:{Voleibol:'E', Basquetebol:'E', Futebol:'A'}}; return calc(T, 1, AL); });
  expect(r.lv).toEqual({Voleibol:'E', Basquetebol:'E', Futebol:'A'});
  expect(r.AF).toBeCloseTo((15 + 15 + 19) / 3, 10);
  // valor de cada nível
  expect(await page.evaluate(() => LVP)).toEqual({NI:4, PI:8, I:11, PE:13, E:15, PA:17, A:19});
});

test('nível a partir das competências assinaladas: metade de um nível dá PI, PE ou PA', async ({page}) => {
  const r = await page.evaluate(() => {
    const cs = compsOf('3', 'Voleibol'), ids = k => compsNivel(cs, k).map(c => c.id), tk = l => Object.fromEntries(l.map(id => [id, true]));
    const I = ids('I'), E = ids('E'), A = ids('A'), meio = l => l.slice(0, Math.ceil(l.length / 2)), quase = l => l.slice(0, Math.ceil(l.length / 2) - 1);
    return {nada:lvFromTicks('3', 'Voleibol', {}), poucoI:lvFromTicks('3', 'Voleibol', tk(quase(I))), meioI:lvFromTicks('3', 'Voleibol', tk(meio(I))), I:lvFromTicks('3', 'Voleibol', tk(I)),
      meioE:lvFromTicks('3', 'Voleibol', tk([...I, ...meio(E)])), E:lvFromTicks('3', 'Voleibol', tk([...I, ...E])), meioA:lvFromTicks('3', 'Voleibol', tk([...I, ...E, ...meio(A)])),
      A:lvFromTicks('3', 'Voleibol', tk([...I, ...E, ...A])), soE:lvFromTicks('3', 'Voleibol', tk(E)), nI:I.length};
  });
  expect(r.nI).toBeGreaterThan(1);
  expect(r).toMatchObject({nada:'NI', poucoI:'NI', meioI:'PI', I:'I', meioE:'PE', E:'E', meioA:'PA', A:'A', soE:'NI'});
});

test('aptidão física: zona pela idade e pelo sexo, lado pior nos testes com dois lados, nota APF', async ({page}) => {
  const r = await page.evaluate(() => {
    const out = {incoerentes:[], zonas:[]};
    // tabelas coerentes: a zona do perfil atlético fica sempre do lado melhor da zona saudável
    FIT.filter(f => !f.bool).forEach(f => ['M', 'F'].forEach(sx => { for (let age = 9; age <= 18; age++) { const ref = fitRef(f.k, sx, age); if (!ref) continue;
      if (ref.za != null && (f.dir > 0 ? ref.za < ref.zs : ref.za > ref.zs)) out.incoerentes.push(`${f.k} ${sx} ${age}`);
      const al = {sexo:sx}, pior = ref.zs - f.dir * (Math.abs(ref.zs) * .5 + 1), melhor = ref.za != null ? ref.za : ref.zs;
      out.zonas.push([autoZone(f, al, age, ref.zs) >= 1, autoZone(f, al, age, pior) === 0, autoZone(f, al, age, melhor) === (ref.za != null ? 2 : 1)].every(Boolean) || `${f.k} ${sx} ${age}`); } }));
    // a idade conta: o mesmo resultado pode mudar de zona com a idade
    const vv = FIT.find(f => f.k === 'vaivem'), r12 = fitRef('vaivem', 'M', 12), r17 = fitRef('vaivem', 'M', 17);
    out.idade = [r12.zs !== r17.zs];
    // dois lados: conta o pior
    const om = FIT.find(f => f.bi && !f.bool); out.pior = om ? fitPior(om, om.dir > 0 ? 10 : 20, om.dir > 0 ? 20 : 10) : null; out.piorEsperado = 10;
    // nota APF: todas as zonas saudáveis
    const v = V(); v.fit = {a1:{}}; FIT.forEach(f => { if (f.bool) v.fit.a1[f.k] = 'S'; else { const ref = fitRef(f.k, 'F', 14); if (ref) { if (f.bi) { v.fit.a1[f.k + '_d'] = ref.zs; v.fit.a1[f.k + '_e'] = ref.zs; } v.fit.a1[f.k] = ref.zs; } } });
    const c = calc(T, 1, AL), esperado = Math.max(0, Math.min(20, FIT.reduce((s, f) => s + (c.zones[f.k] != null ? f.pts[c.zones[f.k]] || 0 : 0), 0) + 5));
    out.apf = [c.APF, esperado]; out.zonasCalc = Object.values(c.zones).filter(z => z != null).every(z => z >= 1);
    return out;
  });
  expect(r.incoerentes).toEqual([]);
  expect(r.zonas.filter(x => x !== true)).toEqual([]);
  expect(r.idade).toEqual([true]);
  expect(r.pior).toBe(r.piorEsperado);
  expect(r.apf[0]).toBe(r.apf[1]); expect(r.zonasCalc).toBe(true);
});

test('nota final: percentagens do regime, regra dos 10 valores, escala 1-5 e atitudes', async ({page}) => {
  const r = await page.evaluate(() => {
    const v = V(); v.af = {a1:{Voleibol:'E', Basquetebol:'E', Futebol:'A'}}; v.con = {a1:14}; v.av = {a1:{resp:2, emp:3, lid:1}};
    v.fit = {a1:{}}; FIT.forEach(f => { if (f.bool) v.fit.a1[f.k] = 'S'; else { const ref = fitRef(f.k, 'F', 14); if (ref) { if (f.bi) { v.fit.a1[f.k + '_d'] = ref.zs; v.fit.a1[f.k + '_e'] = ref.zs; } v.fit.a1[f.k] = ref.zs; } } });
    const a = calc(T, 1, AL);
    const AV = .1 * 19 + .2 * 19 + .3 * 15.5 + .2 * 19 + .2 * 11.5;   // pontualidade e material sem faltas: nível 3
    const fin = Math.round(a.AF * .45 + a.APF * .15 + 14 * .15 + AV * .25);
    v.con.a1 = 9; const b = calc(T, 1, AL);                                // um domínio abaixo de 10: Não apto, no máximo 9
    v.con.a1 = 14; T.escala = '1-5'; v.con.a1 = 4; const e = calc(T, 1, AL); T.escala = '0-20'; v.con.a1 = 14;
    AL.regime = 'Dispensa Total'; const d = calc(T, 1, AL); AL.regime = 'Normal';
    return {AVc:a.AV, AV, FIN:a.FIN, fin, EST:a.EST, b:[b.FIN, b.EST], CON15:e.CON, d:[d.FIN, Math.round(14 * .75 + AV * .25), d.afOn, d.apfOn]};
  });
  expect(r.AVc).toBeCloseTo(r.AV, 10);
  expect(r.FIN).toBe(r.fin); expect(r.EST).toBe('Apto');
  expect(r.b[1]).toBe('Não apto'); expect(r.b[0]).toBeLessThanOrEqual(9);
  expect(r.CON15).toBe(16);
  expect(r.d[0]).toBe(r.d[1]); expect(r.d.slice(2)).toEqual([false, false]);
});

test('faltas e material contam nas atitudes; percentagens editáveis só valem se somarem 100%', async ({page}) => {
  expect(await page.evaluate(() => [0, 1, 2, 3, 4, 9].map(idxFromCount))).toEqual([3, 2, 1, 1, 0, 0]);
  const r = await page.evaluate(() => {
    const orig = JSON.stringify(REG.Normal), out = {};
    CFG.pond = {reg:{Normal:{af:50, apf:15, con:15, av:25}}}; pondAplicar(); out.soma105 = JSON.stringify(REG.Normal) === orig;   // 105%: ficam as oficiais
    CFG.pond = {reg:{Normal:{af:40, apf:20, con:15, av:25}}}; pondAplicar(); out.soma100 = [REG.Normal.af, REG.Normal.apf];
    delete CFG.pond; pondAplicar(); out.reposto = JSON.stringify(REG.Normal) === orig;
    return out;
  });
  expect(r.soma105).toBe(true); expect(r.soma100).toEqual([.4, .2]); expect(r.reposto).toBe(true);
});

test('nota ajustada de uma matéria entra na média das matérias', async ({page}) => {
  const r = await page.evaluate(() => { const v = V(); v.af = {a1:{Voleibol:'E', Basquetebol:'I'}}; v.mn = {a1:{Voleibol:{n:20, c:''}}}; const c = calc(T, 1, AL); return [c.AF, c.notaM && c.notaM.Voleibol]; });
  expect(r[1]).toBe(20); expect(r[0]).toBeCloseTo((20 + 11) / 2, 10);
});

test('marcas: tabela do professor por sexo e ano, nota mais alta atingida, e nível pela nota', async ({page}) => {
  const r = await page.evaluate(() => { T.ano = 10; return MKM.map(m => { const l = mkRef(m, AL), [nt, lt] = l[0], [nb, lb] = l[l.length - 1], pior = MK[m].menor ? lb * 1.5 : lb / 2;
    return [m, mkNota(m, lt, AL) === nt, mkNota(m, lb >= MK_ABERTO ? 3000 : lb, AL) === nb, mkNota(m, MK[m].menor ? lt - 1 : lt + 1, AL) === nt, mkNota(m, pior, AL) === (lb >= MK_ABERTO ? nb : nb - 1)]; }); });
  r.forEach(([m, ...ok]) => expect(ok, m).toEqual([true, true, true, true]));
  expect(await page.evaluate(() => [0, 5.9, 6, 9.5, 12, 14, 16, 18, 20].map(mkNivel))).toEqual(['NI', 'NI', 'PI', 'I', 'PE', 'E', 'PA', 'A', 'A']);
  // valores da folha: velocidade 5.º ano rapazes 6,55 s = 20 e 6,57 s = 19; salto 10.º raparigas 135 cm = 20; 4 voltas 9:22 = 20 (rapazes)
  const v = await page.evaluate(() => { const M = Object.assign({}, AL, {sexo:'M'}), F = Object.assign({}, AL, {sexo:'F'}); T.ano = 5; const a = [mkNota(ATL_VEL, 6.55, M), mkNota(ATL_VEL, 6.57, M)];
    T.ano = 10; return [...a, mkNota(ATL_ALT, 135, F), mkNota(ATL_RES, 562, M), mkNota(ATL_RES, 563, M), JSON.stringify(mkRef(ATL_VEL, M)) !== JSON.stringify(mkRef(ATL_VEL, F))]; });
  expect(v).toEqual([20, 19, 20, 20, 19, true]);
});

test('natação no 3.º ciclo: 12 minutos de nado contínuo em piscinas, níveis 2 a 5; no secundário, 100 m estilos', async ({page}) => {
  const r = await page.evaluate(() => { T.ano = 9; const d = MK['Natação'], v = V(1); v.materias = ['Natação']; v.mk = {a1:{n12:[20]}};
    const o = {k:d.k, tipo:d.tipo, lido:mkLer('Natação', '18'), mau:Number.isNaN(mkLer('Natação', '12:30')), fmt:mkFmt('Natação', 18),
      notas:[0, 15, 16, 18, 19, 21, 22, 30].map(x => mkNota('Natação', x, AL)), niv:[7, 12, 16, 19].map(x => nivel(T, x)),
      nm:calc(T, 1, AL).mk['Natação'].nm, crono:mkProvasCrono().includes('Natação')};
    T.ano = 11; o.sec = MK['Natação'].k; o.cronoSec = mkProvasCrono().includes('Natação'); return o; });
  expect(r).toEqual({k:'n12', tipo:'n', lido:18, mau:true, fmt:'18 piscinas', notas:[7, 7, 12, 12, 16, 16, 19, 19], niv:[2, 3, 4, 5], nm:16, crono:false, sec:'nat', cronoSec:true});
});

test('corrida de resistência: o vaivém da resistência (não o do FITescola) conta no seu período, em média com as voltas, só se a matéria for dada', async ({page}) => {
  const r = await page.evaluate(() => { T.ano = 9; const v = V(1); v.mk = {a1:{vv:[50]}}; v.fit = {a1:{vaivem:79}};
    const sem = calc(T, 1, AL).mk[ATL_RES] || null;
    v.materias = [ATL_RES]; const so = calc(T, 1, AL).mk[ATL_RES];
    v.mk.a1.res = [666]; const ambos = calc(T, 1, AL).mk[ATL_RES];
    return {sem, so:[so.nvv, so.nm], ambos:[ambos.n4, ambos.nvv, ambos.nm], nota:calc(T, 1, AL).notaM[ATL_RES], vv:[vvNota(79, AL), vvNota(78, AL), vvNota(10, AL)]}; });
  // raparigas do 9.º: 79 percursos = 20, 74–78 = 19, abaixo de 28 = 9; 4 voltas em 11:06 = 20
  expect(r).toEqual({sem:null, so:[14, 14], ambos:[20, 14, 17], nota:17, vv:[20, 19, 9]});
});

test('corrida de resistência: corta-mato pela tabela da escola, média das três provas e o último corta-mato até ao período', async ({page}) => {
  const r = await page.evaluate(() => { T.ano = 10; const M = Object.assign({}, AL, {sexo:'M'});
    // tabela: 10.º rapazes 7:53 = 20, 7:54 = 19, mais de 11:07 = 10; 9.º raparigas 8:30 = 19 (nível 5), 10:00 = 16
    const tab = [mkNota(CM, 473, M), mkNota(CM, 474, M), mkNota(CM, 700, M)];
    T.ano = 9; tab.push(mkNota(CM, 510, AL), mkNota(CM, 600, AL));
    const v1 = V(1); v1.mk = {a1:{cm:[600]}};                       // corta-mato no 1.º período: 16
    const v2 = V(2); v2.materias = [ATL_RES]; v2.fit = {a1:{vaivem:90}}; v2.mk = {a1:{res:[666], vv:[50]}};   // voltas 20, vaivém 14 (o do FITescola não conta)
    const x = calc(T, 2, AL).mk[ATL_RES];
    return {tab, tres:[x.n4, x.nvv, x.ncm, x.nm], cm:mkFmt(CM, x.cm), fora:MKM.includes(CM)}; });
  expect(r).toEqual({tab:[20, 19, 10, 19, 16], tres:[20, 14, 16, 16.7], cm:'10:00', fora:false});
});

test('grelha: a Corrida de Resistência mostra 4 voltas, vaivém e corta-mato, cada um com a sua nota', async ({page}) => {
  const r = await page.evaluate(() => { T.ano = 9; const v = V(1); v.materias = [ATL_RES]; v.mk = {a1:{res:[666], cm:[600], vv:[50]}};
    const c = gCtx(T), cols = gCols(T, c.v), i = cols.findIndex(x => x.k === 'm:' + ATL_RES), ks = cols.slice(i, i + 4).map(x => x.k);
    const sh = k => gShow(c, cols.find(x => x.k === k), AL).txt;
    const out = {ks, txt:[sh('mk:res'), sh('mk:vv'), sh('mk:cm')]};
    gSet(c, cols.find(x => x.k === 'mk:vv'), AL, 79); out.vv = mkLista(avalOf(T.id, 1), 'a1', VV); out.fit = (avalOf(T.id, 1).fit || {}).a1; return out; });
  expect(r).toEqual({ks:['m:' + 'Corrida de Resistência', 'mk:res', 'mk:vv', 'mk:cm'], txt:['11:06 (20)', '50 (14)', '10:00 (16)'], vv:[79], fit:undefined});
});

test('aptidão física ajustada à mão substitui a do FITescola na nota final e pode voltar atrás', async ({page}) => {
  const r = await page.evaluate(() => { const v = V(1); v.fit = {a1:{vaivem:50}};
    const antes = calc(T, 1, AL).APF; v.apfN = {a1:{n:17}}; const x = calc(T, 1, AL);
    delete v.apfN.a1; const depois = calc(T, 1, AL).APF; return {antes, aj:[x.APF, x.APFc, x.apfAj], depois}; });
  expect(r.aj[0]).toBe(17); expect(r.aj[1]).toBe(r.antes); expect(r.aj[2]).toBe(true); expect(r.depois).toBe(r.antes);
});

test('nota final alterada: nível no básico, motivo na ata, sinal na pauta e avisos de consistência', async ({page}) => {
  const r = await page.evaluate(() => { const v = V(1); v.af = {a1:{Voleibol:'E'}}; v.con = {a1:14}; v.av = {a1:{pont:3, mat:3, resp:3, emp:3, lid:3}}; v.fit = {a1:{vaivem:50}};
    const antes = calc(T, 1, AL); v.finN = {a1:{lv:5, n:finNotaDoNivel(5)}};
    const x = calc(T, 1, AL), ata1 = ataTexto(T, 1); v.finN.a1.c = 'Empenho excecional.'; const ata2 = ataTexto(T, 1);
    const avisos = consist(T, 1).map(o => o.txt).filter(s => /alterada/.test(s));
    v.mn = {a1:{Voleibol:{n:9}}}; const av2 = consist(T, 1).map(o => o.txt).filter(s => /Voleibol alterada/.test(s));
    return {fc:antes.FIN, fin:x.FIN, finc:x.FINc, niv:nivel(T, x.FIN), est:x.EST, marca:ajMarca(x, 'FIN').includes('*'), ata1:/Ana Teste: de nível \d para nível 5 — \(sem motivo escrito\)/.test(ata1), ata2:ata2.includes('para nível 5 — Empenho excecional.'), avisos:avisos.length, av2:av2.length,
      niveis:[1, 2, 3, 4, 5].map(l => nivel(T, finNotaDoNivel(l)))}; });
  expect(r.fin).toBe(19); expect(r.finc).toBe(r.fc); expect(r.niv).toBe(5); expect(r.est).toBe('Apto'); expect(r.marca).toBe(true);
  expect(r.ata1).toBe(true); expect(r.ata2).toBe(true); expect(r.avisos).toBeGreaterThanOrEqual(1); expect(r.av2).toBe(1);
  expect(r.niveis).toEqual([1, 2, 3, 4, 5]);
});

test('relatório com o comentário da aptidão física e corta-mato importado do Excel pelo nome', async ({page}) => {
  await page.addScriptTag({path:'node_modules/xlsx/dist/xlsx.full.min.js'});
  const r = await page.evaluate(() => { const v = V(1); v.apfN = {a1:{c:'Melhorou muito a resistência.'}};
    const rel = relHtml(T, 1, AL).includes('Melhorou muito a resistência.');
    const ws = XLSX.utils.aoa_to_sheet([['Resultados'], [], ['Posição', 'Dorsal', 'Nome', 'Turma', 'Tempo'], [1, 10, 'Ana Teste', '9.º T', '08:30.20'], [2, 11, 'Outra Pessoa', '9.º Z', 0.0059]]);
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, '9.º Ano Feminino');
    const ls = cmLinhas(wb), sim = cmJuntar(ls, 1, false), antes = mkLista(avalOf('tt', 1), 'a1', CM).length;
    const fez = cmJuntar(ls, 1, true); cmJuntar(ls, 1, true);
    return {rel, n:ls.length, t2:Math.round(ls[1].s), sim:sim.ok, antes, fez:fez.ok, sem:fez.sem, lista:mkLista(avalOf('tt', 1), 'a1', CM)}; });
  expect(r).toEqual({rel:true, n:2, t2:510, sim:1, antes:0, fez:1, sem:1, lista:[510.2]});
});

test('pedagogia: critérios de sucesso, feedback, época desportiva, planos, balanço, encarregados, calendário e observação de aulas', async ({page}) => {
  const r = await page.evaluate(() => {
    const out = {};
    // turma maior: 8 alunos inventados
    T.alunos = Array.from({length:8}, (_, i) => ({id:'b' + i, nome:'Aluno ' + 'ABCDEFGH'[i] + ' Teste', sexo:i % 2 ? 'M' : 'F', i31:14, num:i + 1, disp:[]}));
    const v = V(1); v.materias = ['Voleibol']; v.af = {}; T.alunos.forEach((al, i) => v.af[al.id] = {Voleibol:i < 2 ? 'NI' : 'E'});
    v.con = {}; v.av = {}; v.apfN = {}; T.alunos.forEach(al => { v.apfN[al.id] = {n:14}; v.con[al.id] = 14; v.av[al.id] = {pont:3, mat:3, resp:3, emp:3, lid:3}; });
    // 1. critérios
    const a = {id:'au1', turmaId:'tt', data:today(), materias:['Voleibol'], presencas:{}}; S.aulas.au1 = a;
    out.crit = critSugerir(T, a).length;
    // 2. feedback
    a.fb = {b0:2}; out.fb = [fbRecente(T, 'b0', 28), fbRecente(T, 'b1', 28)];
    // 3. época
    edCriar(T, 2, 'Época teste'); const ed = T.ed; out.eq = ed.eq.map(e => e.al.length);
    ed.jogos.push({id:'j1', data:today(), a:ed.eq[0].id, b:ed.eq[1].id, ga:3, gb:1, fa:2, fb:3});
    out.tab = edTabela(ed).map(o => [o.e.nome, o.P]); out.pap = edPapeis(ed, ed.eq[0])[1].p;
    // 4. planos de melhoria
    out.cand = pmCandidatos(T, 1).map(o => o.al.id);
    v.pm = {b0:{Voleibol:{meta:'Passe de frente', tar:'', rev:today()}}};
    const al1 = alertsOf(T, 1).map(x => x.txt);
    out.rev = al1.some(x => x.includes('Rever o plano de melhoria') && x.includes('Voleibol'));
    // 6 e 7. balanço e metas
    CFG.metas = {geral:95}; const b = balTurma(T, 1); out.bal = [b.fe, b.suc, b.meta];
    out.meta = alertsOf(T, 1).some(x => x.txt.includes('abaixo da meta de 95%'));
    out.btxt = balTexto(1).includes('9.º T: ' + b.suc + '% de sucesso');
    // 8. encarregados
    const ps = psTexto(T, 1, T.alunos[0]); out.ps = [ps.includes('Aluno Teste (9.º T'), ps.includes('Precisa de melhorar em Voleibol'), ps.includes('sem faltas')];
    // 9. calendário
    T.cal = [{id:'c1', data:pgIso(3), tit:'Vaivém'}, {id:'c2', data:pgIso(20), tit:'Corta-mato'}];
    const al2 = alertsOf(T, 1).map(x => x.txt); out.cal = [al2.some(x => x.startsWith('Vaivém daqui a 3 dias')), al2.some(x => x.startsWith('Corta-mato'))];
    // 10. observação de aulas
    out.oa = oaResumo({data:'2026-11-20', papel:'observei', quem:'Colega X', turma:'8.º B', it:{obj:4, fb:1}, fortes:'Boa organização.'});
    return out; });
  expect(r.crit).toBeGreaterThan(0);
  expect(r.fb).toEqual([2, 0]);
  expect(r.eq).toEqual([4, 4]);
  expect(r.tab).toEqual([['Azuis', 5], ['Vermelhos', 4]]);
  expect(r.pap).toBe('Capitão');
  expect(r.cand).toEqual(['b0', 'b1']);
  expect(r.rev).toBe(true);
  expect(r.bal[0]).toBe(8); expect(r.bal[2]).toBe(95); expect(r.meta).toBe(r.bal[1] < 95); expect(r.btxt).toBe(true);
  expect(r.ps).toEqual([true, true, true]);
  expect(r.cal).toEqual([true, false]);
  expect(r.oa).toContain('aula de Colega X'); expect(r.oa).toContain('Feedback aos alunos: A melhorar'); expect(r.oa).toContain('Destaques: objetivos claros');
});

test('dados protegidos: registos estragados de parte; atualização que falha deixa os dados como estavam', async ({page}) => {
  const r = await page.evaluate(() => {
    const D = {cfg:{geral:{schema:SCHEMA}}, turmas:{t1:{id:'t1', alunos:[{id:'x'}, null, {nome:'sem id'}]}, mau:'texto', t2:{id:'t2'}},
      aulas:{a1:{id:'a1', turmaId:'t1', data:'2026-10-01'}, a2:{id:'a2'}}, aval:{v1:{id:'v1', turmaId:'t1'}, v2:{turmaId:'t1'}}, fotos:null, docs:[], hist:{}};
    const n = sanear(D);
    // uma conversão que rebenta: corre numa cópia e os dados ficam iguais
    const E = {cfg:{geral:{schema:SCHEMA - 1}}, turmas:{t1:{id:'t1', alunos:[]}}, aulas:{}, aval:{}, fotos:{}, docs:{}, hist:{}}, antes = JSON.stringify(E);
    MIGRATIONS.push({v:SCHEMA, run() { throw new Error('conversão de teste'); }});
    let ret; const st = Store.save; Store.save = () => {}; try { ret = migrate(E, true); } finally { MIGRATIONS.pop(); Store.save = st; }
    return {n, turmas:Object.keys(D.turmas), alunos:D.turmas.t1.alunos.length, t2:D.turmas.t2.alunos, aulas:Object.keys(D.aulas), aval:Object.keys(D.aval), docs:D.docs,
      igual:JSON.stringify(E) === antes, ret, esperado:SCHEMA - 1, log:ERRLOG.some(x => /atualização dos dados falhou/.test(x.msg))};
  });
  expect(r).toMatchObject({turmas:['t1', 't2'], alunos:1, t2:[], aulas:['a1'], aval:['v1'], docs:{}, igual:true, log:true}); expect(r.ret).toBe(r.esperado);
  expect(r.n).toBe(7);   // 2 alunos, 1 turma, 1 turma sem lista de alunos, 1 aula, 1 avaliação, docs
  await page.waitForTimeout(1700);   // o aviso aparece depois
  await expect(page.locator('#toast')).toContainText('Ficaram como estavam');
});

test('ecrãs protegidos: um erro numa parte mostra um aviso e fica registado', async ({page}) => {
  const r = await page.evaluate(() => { const f = protege('Teste', () => { throw new Error('rebentou de propósito'); }); return [f(), ERRLOG.some(x => x.msg === 'rebentou de propósito' && x.onde === 'Teste')]; });
  expect(r[0]).toContain('Esta parte não abriu'); expect(r[1]).toBe(true);
  await page.waitForTimeout(50);
  expect(errs).toEqual(['rebentou de propósito']); errs = [];   // volta a ser lançado fora do desenho, para a consola
  // aviso de versão nova
  await page.evaluate(() => avisoVersao());
  await expect(page.locator('#upd')).toContainText('versão nova');
  await page.click('#upd [data-a="upd-x"]');
  await expect(page.locator('#upd')).toHaveCount(0);
});

test('início de sessão na Google: o endereço de regresso é sempre o mesmo, abra-se a app onde se abrir', async ({page}) => {
  const r = await page.evaluate(() => ['/caderno-ef/', '/caderno-ef/index.html', '/caderno-ef/app/', '/caderno-ef/app/index.html', '/caderno-ef', '/'].map(caminhoBase));
  expect(r).toEqual(['/caderno-ef/', '/caderno-ef/', '/caderno-ef/', '/caderno-ef/', '/caderno-ef/', '/']);
});

test('frases para o aluno: 2.ª pessoa, sem cortes, sem termos de programa', async ({page}) => {
  const maus = await page.evaluate(() => {
    const ms = ['Voleibol', 'Futebol', 'Andebol', 'Basquetebol', 'Ginástica de Solo', 'Ginástica Acrobática', 'Badminton', 'Atletismo', 'Natação', 'Ginástica de Aparelhos (Trampolins)'], out = [];
    for (const ci of ['2', '3', 'S']) for (const m of ms) (compsOf(ci, m) || []).filter(contaNivel).forEach(c => {
      const a = cAluno(ci, m, c), w = a.split(' ').length, prob = [];
      if (/\b(seu|sua|seus|suas|ele)\b/i.test(a)) prob.push('3.ª pessoa');
      if (/\b(se|quando) (tem|está|recebe|recupera|consegue|pode)(?=[\s,.]|$)/i.test(a)) prob.push('verbo');
      if (/exercícios?[- ]critério|oportunamente|repulsão/i.test(a)) prob.push('termo do programa');
      if (w < 3 || w > 20) prob.push(w + ' palavras');
      if (/[‚„]|\s[,.]|\.\.$/.test(a)) prob.push('pontuação');
      if (/^[a-zà-ú]/.test(a)) prob.push('minúscula');
      if (prob.length) out.push(`${ci} ${m} ${c.id}: ${prob.join(', ')} — ${a}`);
    });
    return out;
  });
  expect(maus).toEqual([]);
});

test('natação: 100 m estilos com nota metade técnica e metade tempo, e dados do Avançado sem jogos tradicionais', async ({page}) => {
  const r = await page.evaluate(() => { T.ano = 11; const M = Object.assign({}, AL, {sexo:'M'}), F = Object.assign({}, AL, {sexo:'F'});
    return {lido:mkLer('Natação', '1:35'), n20:mkNota('Natação', 85, M), n10:mkNota('Natação', 155, F), n9:mkNota('Natação', 200, F), tec:MK['Natação'].tec,
      jt:compsOf('3', 'Natação').some(c => /jogos tradicionais/i.test(c.txt)), crol:compsOf('3', 'Natação').filter(c => /^A1\./.test(c.id)).every(c => /técnica de Crol/i.test(c.ctx))}; });
  expect(r).toEqual({lido:95, n20:20, n10:10, n9:9, tec:.5, jt:false, crol:true});
});

test('registos repetidos: competências oficiais sem níveis juntos e arrumação de turmas, alunos e aulas em duplicado', async ({page}) => {
  const c = await page.evaluate(() => {
    const sk = compsOf('3', 'Skateboarding'), ids = sk.map(x => x.id), itens = Object.values(AE26).flatMap(o => Object.values(o)).flatMap(m => ['I', 'E', 'A'].flatMap(k => Array.isArray(m[k]) ? m[k] : []));
    return {niv:[...new Set(sk.map(x => x.k))], unicos:ids.length === new Set(ids).size, jogosNoCampismo:compsOf('2', 'Campismo/Pioneirismo').some(x => /jogos tradicionais/i.test(x.txt)),
      jtp:compsOf('2', 'Jogos Tradicionais Populares').length, titulos:itens.filter(([, t]) => /[a-z.;:)]\s+(ATIVIDADES DE|SKATEBOARDING|NATAÇÃO)\b/.test(t)).length};
  });
  expect(c).toEqual({niv:['I', 'E', 'A'], unicos:true, jogosNoCampismo:false, jtp:2, titulos:0});
  const r = await page.evaluate(async () => {
    T.horario = [{d:3, h:'10:00'}];                                           // uma aula à quarta-feira
    T.alunos.push({id:'a2', nome:'Ana  Teste', sexo:'F', i31:14, num:1, disp:[]}, {id:'a3', nome:'Rui Sousa', num:2, disp:[]});
    V().af = {a2:{Voleibol:'E'}};
    S.aulas.x1 = {id:'x1', turmaId:'tt', data:'2026-11-25', c:1, materias:['Voleibol'], sumario:'Passe.', presencas:{a1:'P', a2:'F', a3:'P'}};
    S.aulas.x2 = {id:'x2', turmaId:'tt', data:'2026-11-25', c:2, materias:['Futebol'], sumario:'', presencas:{a1:'A', a2:'P', a3:'P'}, auto:true};
    S.turmas.tt2 = {id:'tt2', nome:'9.º  T', ciclo:'3', ano:9, escala:'0-20', alunos:[{id:'b3', nome:'Rui Sousa', num:2, disp:[]}]};   // a mesma turma, criada noutro aparelho
    S.aulas.y1 = {id:'y1', turmaId:'tt2', data:'2026-11-18', c:3, materias:['Voleibol'], sumario:'Toque.', presencas:{b3:'F'}};
    const antes = verificar().map(x => x.k + ':' + x.n);
    await arrumar();
    const a25 = Object.values(S.aulas).filter(a => a.turmaId === 'tt' && a.data === '2026-11-25');
    return {antes, depois:verificar().map(x => x.k), turmas:Object.keys(S.turmas), alunos:S.turmas.tt.alunos.map(a => a.id), af:avalOf('tt', 1).af, n25:a25.length,
      pres:a25[0].presencas, sum:a25[0].sumario, mats:a25[0].materias, auto:!!a25[0].auto, y1:S.aulas.y1.turmaId + ' ' + JSON.stringify(S.aulas.y1.presencas)};
  });
  expect(r).toEqual({antes:['turmas2:1', 'alunos2:1', 'aulas2:1'], depois:[], turmas:['tt'], alunos:['a1', 'a3'], af:{a1:{Voleibol:'E'}}, n25:1,
    pres:{a1:'F', a3:'P'}, sum:'Passe.', mats:['Voleibol', 'Futebol'], auto:false, y1:'tt {"a3":"F"}'});
});

test('período novo: nas férias abre no período que acabou e, vazio, diz onde está o que foi registado', async ({page}) => {
  const r = await page.evaluate(() => {
    const v = V(1); v.fit = {a1:{vaivem:40}}; v.af = {a1:{Basquetebol:'E'}};
    const ab = [periodoAberto('2026-12-10'), periodoAberto('2027-01-01'), periodoAberto('2027-01-04')];
    UI.avMode = 'grelha'; UI.p = 2; const h2 = vAvaliar(T); UI.p = 1; const h1 = vAvaliar(T);
    return {ab, aviso2:h2.includes('data-a="per" data-p="1"') && h2.includes('continua guardado'), aviso1:h1.includes('continua guardado')};
  });
  expect(r).toEqual({ab:[1, 1, 2], aviso2:true, aviso1:false});
});

test('recuperar de uma cópia diária: traz os testes e os níveis que faltam sem apagar o que há agora', async ({page}) => {
  const r = await page.evaluate(() => {
    const v = V(1); v.fit = {a1:{vaivem:40, abd:''}}; v.af = {a1:{Basquetebol:'E'}};
    const copia = JSON.parse(JSON.stringify({turmas:S.turmas, aulas:{}, aval:{[v.id]:v}}));
    v.fit = {a1:{vaivem:'', abd:20}}; delete v.af.a1.Basquetebol; v.af.a1.Voleibol = 'I';   // depois da cópia: o vaivém e o basquetebol perderam-se; há dados novos
    const n = snapRecuperar(copia), w = S.aval[v.id];
    return {n, fit:w.fit.a1, af:w.af.a1, conta:snapConta(copia), nome:snapNome('snap:2026-12-31-antes-de-atualizar')};
  });
  expect(r).toEqual({n:1, fit:{vaivem:40, abd:20}, af:{Voleibol:'I', Basquetebol:'E'}, conta:'1 turmas · 1 testes de aptidão física (alunos) · 1 níveis · 0 aulas', nome:'quinta-feira, 31 de dezembro (antes de atualizar)'});
});

test('média final em décimas nos ecrãs do professor; a nota oficial continua inteira', async ({page}) => {
  const r = await page.evaluate(() => { const x = notaFinal({AF:13.26, APF:14, CON:12, AV:15, afOn:true, apfOn:true}, {af:.5, apf:.2, con:.15, av:.15});
    const y = notaFinal({AF:13, APF:9.2, CON:12, AV:15, afOn:true, apfOn:true}, {af:.5, apf:.2, con:.15, av:.15});
    return [x.FIN, finDec(x), y.FIN, finDec(y), finDec({FIN:null})]; });
  expect(r).toEqual([13, '13,5', 9, '9,0', '—']);   // 13,48: oficialmente 13, mas perto do 14
});

test('nível com a nota de 0 a 20 entre parênteses; alarme de perda e registo de eliminações', async ({page}) => {
  const r = await page.evaluate(async () => {
    const t = {id:'tq', nome:'8.º Q', ciclo:'3', ano:8, alunos:[{id:'q1', nome:'Ana', sexo:'F', i31:13, num:1}]}; S.turmas.tq = t; Store.save('turmas', t);
    const v = avalOf('tq', 1); v.materias = ['Voleibol']; v.fit = {q1:{vaivem:30}}; v.af = {q1:{Voleibol:'E'}}; touchAval(v);
    const nota = n20(notaMatDe(t, 1, t.alunos[0], 'Voleibol'));
    const a = contasDe(); const b = clone(a); b.por.tq.fit = 0; const falta = contasFalta(a, b);
    DEL_ORIGEM = 'teste'; Store.del('aulas', 'nada'); DEL_ORIGEM = null; delete S.turmas.tq; Store.del('turmas', 'tq');
    const L = JSON.parse(localStorage.getItem('ef:apagados') || '[]');
    return [nota, falta, L.slice(-2).map(x => x.de)];
  });
  expect(r).toEqual([' (15)', ['1 teste de aptidão física do 8.º Q'], ['teste', 'neste aparelho']]);
});

test('receber de outro aparelho: grava já e confirma que ficou guardado', async ({page}) => {
  const txt = JSON.stringify({app:'Caderno EF', versao:1, sync:true, sync2:true, dev:'outro', at:Date.now(), cfg:{}, turmas:{tr:{id:'tr', nome:'9.º R', ciclo:'3', ano:9, alunos:[]}}, aulas:{}, aval:{}, fotos:{}, docs:{}, hist:{}, meta:{}, tomb:{}});
  await page.evaluate(async txt => { await syncReceber(new File([txt], 'c.json', {type:'application/json'})); }, txt);
  await expect(page.locator('#sync-grav')).toContainText('Tudo gravado neste aparelho');
});

test('segurança: eliminação de outro aparelho espera decisão; Manter volta a ganhar; cópias longas arrumadas', async ({page}) => {
  const r = await page.evaluate(async () => {
    const t = {id:'ts1', nome:'8.º S', ciclo:'3', ano:8, alunos:[{id:'s1', nome:'Ana', sexo:'F', i31:13, num:1}]}; S.turmas.ts1 = t; Store.save('turmas', t);
    const v = avalOf('ts1', 1); v.fit = {s1:{vaivem:30}}; touchAval(v);
    const fut = Date.now() + 5000, d = JSON.parse(JSON.stringify(syncData())); d.dev = 'outroX'; d.at = fut; d.turmas = {}; d.aval = {}; d.aulas = {};
    d.meta = Object.fromEntries(Object.keys(folhas(v, '', {})).map(lp => [fsKey('aval', v.id) + FS_SEP + lp, 1])); d.tomb = {[fsKey('aval', v.id)]:fut};
    syncMerge(d); const espera = !!S.aval[v.id] && pendValidos().length >= 1, aviso = !!$('#pend-apag') || (render(), !!$('#pend-apag'));
    await pendFazer(pendValidos().filter(x => x.key === fsKey('aval', v.id)), 'manter');
    syncMerge(d); const ficou = !!S.aval[v.id] && !pendValidos().some(x => x.key === fsKey('aval', v.id));
    return [espera, aviso, ficou];
  });
  expect(r).toEqual([true, true, true]);
});

test('porquê esta nota: domínios, o que falta para o degrau seguinte e efeito de subir uma matéria sem gravar', async ({page}) => {
  const r = await page.evaluate(() => {
    const t = {id:'tp', nome:'8.º P', ciclo:'3', ano:8, alunos:[{id:'p1', nome:'Ana', sexo:'F', i31:13, num:1}]}; S.turmas.tp = t; Store.save('turmas', t); UI.turma = 'tp'; UI.p = 1;
    const v = avalOf('tp', 1); v.af = {p1:{Voleibol:'E', Basquetebol:'PE'}}; v.con = {p1:13}; v.av = {p1:{pont:3, mat:3, resp:3, emp:3, lid:3}}; v.apfN = {p1:{n:14}}; touchAval(v);
    const antes = JSON.stringify(S.aval.tp_1), e = efeitoSubir(t, 1, t.alunos[0], 'Basquetebol'), depois = JSON.stringify(S.aval.tp_1);
    sheetPorque('p1', 1); const txt = $('#sheet').innerText;
    return [antes === depois, e && e.para, e && e.mais > 0, /Matérias/.test(txt), /Subir para/.test(txt), proxDegrau({ciclo:'S'}, 13.2).alvo, proxDegrau(t, 13.2).alvo];
  });
  expect(r).toEqual([true, 'E', true, true, true, 13.5, 13.5]);
});

test('observar hoje: escolhe primeiro quem nunca foi observado; nível com uma só observação fica pouco sustentado', async ({page}) => {
  const r = await page.evaluate(() => {
    const t = {id:'to', nome:'7.º O', ciclo:'3', ano:7, alunos:[1, 2, 3, 4, 5].map(i => ({id:'o' + i, nome:'Aluno ' + i, sexo:'M', i31:12, num:i}))}; S.turmas.to = t;
    const v = avalOf('to', 1); v.ev = {o1:{Voleibol:{c1:[['2026-10-01', 1]]}}, o2:{Voleibol:{c1:[['2026-10-05', 1]]}}}; v.af = {o1:{Voleibol:'E'}}; S.aval[v.id] = v;
    const L = observarHoje(t, {data:'2026-10-20', materias:['Voleibol'], presencas:{o3:'F'}});
    return [L[0].xs.map(x => x.al.id), poucoSust(v, 'o1', 'Voleibol')];
  });
  expect(r).toEqual([['o4', 'o5', 'o1', 'o2'], true]);
});

test('histórico: repor o valor de antes de uma alteração; fecho com casos a rever', async ({page}) => {
  const r = await page.evaluate(() => {
    const t = {id:'th', nome:'9.º H', ciclo:'3', ano:9, alunos:[{id:'h1', nome:'Rui', sexo:'M', i31:14, num:1}]}; S.turmas.th = t; Store.save('turmas', t); UI.turma = 'th'; UI.p = 1;
    const v = avalOf('th', 1); v.af = {h1:{Futebol:'E'}}; touchAval(v); S.hist.th.ev.forEach(x => x.ts -= 60000);
    v.af.h1.Futebol = 'NI'; touchAval(v);
    const e = S.hist.th.ev.filter(x => x.f === 'af').pop(); const b = document.createElement('button');
    Object.assign(b.dataset, {ts:String(e.ts), aid:'h1', f:'af', rk:e.rk}); A['hist-rep'](b);
    v.con = {h1:5}; v.apfN = {h1:{n:12}}; v.av = {h1:{pont:2, mat:2, resp:2, emp:2, lid:2}}; touchAval(v);
    const casos = casosRever(t, 1).map(x => x.m.join('|'));
    return [avalOf('th', 1).af.h1.Futebol, e.dv, casos.some(c => /Não apto/.test(c))];
  });
  expect(r).toEqual(['E', 'E', true]);
});

test('ajuda: Mostrar como percorre os botões do ecrã; atalhos do que mais usa no Início', async ({page}) => {
  await page.evaluate(() => { makeDemo(); CFG.simples = false; UI.tab = 'avaliar'; render(); A['ajuda'](); });
  await page.click('#sheet [data-a="vg-ir"]');
  await expect(page.locator('#vg')).toBeVisible();
  const n = await page.evaluate(() => VG.passos.length);
  for (let i = 0; i < n; i++) await page.click('#vg [data-a="vg-seg"]');
  await expect(page.locator('#vg')).toHaveCount(0);
  const h = await page.evaluate(() => { localStorage.setItem('ef:uso', JSON.stringify({'sum-open':5, 'xlsx':4, 'nada':9})); UI.tab = 'inicio'; render(); return $('#main .atalhos') ? $('#main .atalhos').innerText : ''; });
  expect(h).toContain('Sumários'); expect(h).toContain('Pauta em Excel');
});
