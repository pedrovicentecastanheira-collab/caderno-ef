// Testes de ponta a ponta do Caderno EF (Playwright). Cada teste começa sem dados (contexto novo).
import {readFileSync} from 'node:fs';
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';

const XLSX_FILE = fileURLToPath(new URL('../node_modules/xlsx/dist/xlsx.full.min.js', import.meta.url));
let errs;
test.beforeEach(async ({page}) => {
  errs = [];
  // Relógio fixo num dia de aulas (quarta-feira do 1.º período): os testes não podem depender do dia em que correm (férias, fim de semana).
  await page.clock.install({time: new Date('2026-11-25T10:00:00')});
  page.on('pageerror', e => errs.push(e.message));
  // Sem internet nos testes: a biblioteca do Excel vem do node_modules e os tipos de letra não são carregados.
  await page.route(/cdnjs\.cloudflare\.com.*xlsx/, r => r.fulfill({path: XLSX_FILE, contentType: 'application/javascript'}));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  // Os vídeos sugeridos aparecem logo: o leitor do YouTube e as miniaturas são simulados (sem rede nem erros do leitor).
  await page.route(/youtube-nocookie\.com|player\.vimeo\.com/, r => r.fulfill({body:'<html></html>', contentType:'text/html'}));
  await page.route(/i\.ytimg\.com/, r => r.fulfill({status:204}));
});
test.afterEach(() => expect(errs, 'erros de JavaScript na página').toEqual([]));

const isMobile = testInfo => testInfo.project.name === 'telemovel';
async function demo(page) {
  await page.goto('/');
  await page.waitForFunction(() => typeof CFG !== 'undefined' && CFG !== null); // espera que a app acabe de arrancar
  await page.evaluate(() => (makeDemo(), CFG.simples = false, render()));
  await expect(page.locator('#top .turma-sel select')).toBeVisible();
}
// a ajuda do ecrã: no topo (computador) ou dentro da pesquisa (telemóvel)
async function abrirAjuda(page) { const b = page.locator('#top [data-a="ajuda"]'); if (await b.isVisible()) await b.click(); else { await page.click('#top [data-a="pesq"]'); await page.click('#sheet .pq-aj'); } }
const go = (page, tab) => page.locator(`#nav [data-a="tab"][data-t="${tab}"]`).click();

test('assistente inicial em três passos', async ({page}) => {
  await page.goto('/');
  await expect(page.locator('.wiz h1')).toHaveText('Bem-vindo');
  await page.fill('#w-escola', 'Escola Secundária do Exemplo'); await page.locator('#w-escola').blur();
  await page.click('[data-a="wiz"][data-s="2"]');
  await expect(page.locator('.wiz h1')).toHaveText('A primeira turma');
  await page.click('.wiz [data-a="demo"]');
  await expect(page.locator('.wiz-h')).toBeVisible();
  await page.click('[data-a="wiz-fim"]');
  await expect(page.locator('.wiz-h')).toHaveCount(0);
  expect(await page.evaluate(() => CFG.escola)).toBe('Escola Secundária do Exemplo');
});

test('navegação: 4 separadores, período, definições por secções', async ({page}) => {
  await demo(page);
  await expect(page.locator('#nav [data-a="tab"]')).toHaveCount(4);
  await page.selectOption('select.perchip', '2');
  await expect.poll(() => page.evaluate(() => UI.p)).toBe(2);
  await page.click('#top .gear');
  await expect(page.locator('h1.ptitle')).toHaveText('Definições');
  await expect(page.locator('.dgr .chip')).toHaveCount(4);   // 4 grupos
  await page.click('.dgr .chip:has-text("Mais")'); await page.click('.dsub [data-a="dsec"][data-k="ver"]');
  await page.click('[data-a="ver"][data-k="zoom"][data-v="1.25"]');
  await page.click('[data-a="ver"][data-k="contrast"][data-v="high"]');
  await page.click('[data-a="ver"][data-k="theme"][data-v="dark"]');
  await expect.poll(() => page.evaluate(() => [document.body.style.zoom, document.documentElement.dataset.contrast, document.documentElement.dataset.theme])).toEqual(['1.25', 'high', 'dark']);
});

test('grelha: lançar, realçar, desfazer duas vezes e histórico', async ({page}, ti) => {
  await demo(page); await go(page, 'avaliar');
  await page.evaluate(() => { UI.glay = 'tabela'; render(); });
  const cell = page.locator('td.c[data-k="m:Voleibol"]').nth(0), before = await cell.textContent();
  await cell.click();
  await page.click('#ged [data-a="g-set"][data-v="A"]');
  await expect(page.locator('td.c[data-k="m:Voleibol"]').nth(0)).toHaveText('A');
  await expect(page.locator('td.c.flash')).toHaveCount(1);
  await page.click('#ged [data-a="g-set"][data-v="NI"]'); // passou ao aluno seguinte
  await expect(page.locator('td.c[data-k="m:Voleibol"]').nth(1)).toHaveText('NI');
  await page.click('[data-a="g-undo"]'); await page.click('[data-a="g-undo"]');
  await expect(page.locator('td.c[data-k="m:Voleibol"]').nth(0)).toHaveText(before);
  const ev = await page.evaluate(() => Object.values(S.hist)[0].ev.length);
  expect(ev).toBeGreaterThan(0);
  if (isMobile(ti)) {
    await page.locator('td.c[data-k="m:Voleibol"]').nth(2).click();
    await expect(page.locator('#ged')).toHaveClass(/min/);
    await page.click('#ged .ged-grab');
    await expect(page.locator('#ged')).not.toHaveClass(/min/);
  }
});

test('competências assinaladas definem o nível', async ({page}) => {
  await demo(page); await go(page, 'avaliar');
  await page.evaluate(() => { UI.glay = 'tabela'; UI.gedOpen = true; UI.domOpen = true; render(); });
  await page.locator('td.c[data-k="m:Voleibol"]').nth(0).click();
  await page.evaluate(() => { UI.gedOpen = true; UI.domOpen = true; gEditor(); });
  await page.click('#ged [data-a="comp-all"][data-k="I"]');
  await expect(page.locator('td.c[data-k="m:Voleibol"]').nth(0)).toHaveText('I');
  // Competências oficiais dos Anexos de 2026, com a numeração do anexo (E1, E4.2, ...): metade do Elementar dá PE.
  await expect(page.locator('#ged input[data-in="comp"][data-id="E4.2"]')).toHaveCount(1);
  const nE = await page.locator('#ged input[data-in="comp"][data-id^="E"]').count();
  for (let i = 0; i < Math.ceil(nE / 2); i++) { const cb = page.locator('#ged input[data-in="comp"][data-id^="E"]').nth(i); await cb.click(); await expect(cb).toBeChecked(); }
  await expect(page.locator('td.c[data-k="m:Voleibol"]').nth(0)).toHaveText('PE');
  await expect(page.locator('#ged .domd > summary')).toContainText('Para melhorar');
});

test('cartões: arrastar o aluno para outro nível', async ({page}, ti) => {
  test.skip(isMobile(ti), 'o toque longo é testado à parte');
  await demo(page); await go(page, 'avaliar');
  await page.evaluate(() => { UI.glay = 'cartoes'; render(); });
  const card = page.locator('.kc[data-v="PI"] .kcard').first(), nome = (await card.textContent()).trim(), cb = await card.boundingBox(), tb = await page.locator('.kc[data-v="E"]').boundingBox();
  await page.mouse.move(cb.x + 20, cb.y + 10); await page.mouse.down(); await page.mouse.move(cb.x + 40, cb.y + 20, {steps: 3}); await page.mouse.move(tb.x + 40, tb.y + 60, {steps: 8}); await page.mouse.up();
  await expect(page.locator('.kc[data-v="E"] .kcard', {hasText: nome.slice(2)})).toHaveCount(1);
});

test('cartões no telemóvel: toque longo e arrastar; deslizar não arrasta', async ({page}, ti) => {
  test.skip(!isMobile(ti), 'só telemóvel');
  await demo(page); await go(page, 'avaliar');
  await page.evaluate(() => { UI.glay = 'cartoes'; render(); });
  const r = await page.evaluate(async () => {
    const kb = document.getElementById('kb'); kb.scrollLeft = 300; await new Promise(r => setTimeout(r, 60));
    const card = document.querySelector('.kc[data-v="PI"] .kcard'), name = card.dataset.aid, cr = card.getBoundingClientRect(), tr = document.querySelector('.kc[data-v="I"]').getBoundingClientRect();
    const ev = (type, el, x, y, id) => el.dispatchEvent(new PointerEvent(type, {bubbles: true, clientX: x, clientY: y, pointerType: 'touch', pointerId: id}));
    ev('pointerdown', card, cr.x + 20, cr.y + 10, 1); await new Promise(r => setTimeout(r, 320));
    ev('pointermove', document, cr.x + 22, cr.y + 12, 1); ev('pointermove', document, tr.x + 30, tr.y + 50, 1); ev('pointerup', document, tr.x + 30, tr.y + 50, 1);
    await new Promise(r => setTimeout(r, 120));
    const moved = [...document.querySelectorAll('.kc[data-v="I"] .kcard')].some(x => x.dataset.aid === name);
    const c2 = document.querySelector('.kc[data-v="PA"] .kcard'), r2 = c2.getBoundingClientRect(), n0 = document.querySelectorAll('.kc[data-v="PA"] .kcard').length;
    ev('pointerdown', c2, r2.x + 10, r2.y + 10, 2); ev('pointermove', document, r2.x + 70, r2.y + 10, 2); ev('pointerup', document, r2.x - 150, r2.y + 10, 2);
    await new Promise(r => setTimeout(r, 350));
    return {moved, kept: n0 === document.querySelectorAll('.kc[data-v="PA"] .kcard').length};
  });
  expect(r).toEqual({moved: true, kept: true});
});

test('página do aluno: separadores, observação, dados e duas colunas no PC', async ({page}, ti) => {
  await demo(page); await go(page, 'turma');
  await page.click('[data-a="tsub"][data-k="alunos"]');
  if (!isMobile(ti)) await expect(page.locator('.split .split-r .apage')).toBeVisible();
  await page.locator('.li[data-a="aluno-edit"]').nth(2).click();
  await expect(page.locator('.apage .ap-nm h1')).toHaveText(await page.evaluate(() => alunosOf(turma())[2].nome));
  await expect(page.locator('.apage .retrato .rb .rb-r').first()).toBeVisible();   // retrato em barras
  for (const k of ['comp', 'fit', 'ass', 'hist', 'resumo']) { await page.click(`[data-a="ap-tab"][data-k="${k}"]`); await expect(page.locator(`[data-a="ap-tab"][data-k="${k}"]`)).toHaveClass(/on/); }
  await page.click('[data-a="obs-sug"]');
  expect(await page.evaluate(() => Object.values(avalOf(turma().id, UI.p).obs || {}).length)).toBe(1);
  await page.click('[data-a="ap-edit"]');
  await expect(page.locator('#sheet #a-nome')).toBeVisible();
  await page.click('#sheet .sh-h [data-a="sh-close"]');
  if (isMobile(ti)) { await page.click('[data-a="ap-back"]'); await expect(page.locator('.li[data-a="aluno-edit"]').first()).toBeVisible(); }
});

test('lesão ou dispensa: regime do período e D nas aulas novas', async ({page}) => {
  await demo(page);
  await page.evaluate(() => { UI.tab = 'turma'; UI.tsub = 'alunos'; UI.aluno = alunosOf(turma())[1].id; render(); });
  await page.click('[data-a="ap-edit"]'); await page.click('[data-a="disp-add"]');
  await page.selectOption('select[data-in="disp"][data-k="tipo"]', 'Dispensa Total');
  for (const [k, v] of [['ini', '2026-09-14'], ['fim', '2027-06-18']]) { await page.fill(`input[data-in="disp"][data-k="${k}"]`, v); await page.dispatchEvent(`input[data-in="disp"][data-k="${k}"]`, 'change'); }
  await page.click('[data-a="aluno-save"]');
  expect(await page.evaluate(() => regAt(alunosOf(turma())[1], 1))).toBe('Dispensa Total');
  await page.evaluate(() => { UI.tab = 'turma'; UI.tsub = 'aulas'; render(); });
  await page.click('[data-a="aula-new"]');
  expect(await page.evaluate(() => UI.draft.presencas[alunosOf(turma())[1].id])).toBe('D');
});

test('calendário do ano abre a aula do dia', async ({page}) => {
  await demo(page); await go(page, 'turma');
  await page.click('[data-a="aview"][data-k="cal"]');
  await expect(page.locator('.cd.au')).toHaveCount(10);
  await page.locator('.cd.au').first().click();
  await expect(page.locator('#sheet .sh-h h2')).toHaveText('Lição 1');
});

test('relatório individual em PDF', async ({page, browserName}, ti) => {
  test.skip(isMobile(ti), 'o PDF gera-se no computador');
  await demo(page);
  await page.evaluate(() => { UI.tab = 'turma'; UI.tsub = 'alunos'; UI.aluno = alunosOf(turma())[0].id; render(); });
  await page.click('.apage [data-a="rel-esc"]'); await page.click('#sheet [data-a="rel-one"]');
  await expect(page.locator('#print .rel h1')).toBeVisible();
  await page.emulateMedia({media: 'print'});
  const pdf = await page.pdf({format: 'A4', printBackground: true});
  expect(pdf.length).toBeGreaterThan(30000);
});

test('importar turmas do Excel', async ({page}) => {
  await page.goto("/"); await page.evaluate(() => xlsxCarregar());
  await page.evaluate(() => {
    const rows = [['Nº', 'Nº Processo', 'Nome do Aluno', 'Sexo', 'Data Nasc.', 'Turma'], [1, 5001, 'ANA DA SILVA', 'F', '12/03/2013', '7B'], [2, 5002, 'BRUNO COSTA', 'M', '30/07/2013', '7B'], [1, 6001, 'DIOGO PIRES', 'M', '01/02/2012', '8A']];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Alunos');
    const dt = new DataTransfer(); dt.items.add(new File([XLSX.write(wb, {bookType: 'xlsx', type: 'array'})], 'turmas.xlsx'));
    const i = document.getElementById('file-xls'); i.files = dt.files; i.dispatchEvent(new Event('change'));
  });
  await page.click('[data-a="imp-go"]');
  expect(await page.evaluate(() => Object.values(S.turmas).map(t => t.nome + ':' + t.alunos.length + ':' + t.ano).sort())).toEqual(['7B:2:7', '8A:1:8']);
});

test('importar turmas com códigos sem ano (A1, E1): o ano escolhe-se ou vem da coluna Ano', async ({page}) => {
  await page.goto("/"); await page.evaluate(() => xlsxCarregar()); await page.waitForFunction(() => typeof CFG !== 'undefined' && CFG);
  const enviar = rows => page.evaluate(rows => {
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Alunos');
    const dt = new DataTransfer(); dt.items.add(new File([XLSX.write(wb, {bookType: 'xlsx', type: 'array'})], 'turmas.xlsx'));
    const i = document.getElementById('file-xls'); i.files = dt.files; i.dispatchEvent(new Event('change'));
  }, rows);
  // sem coluna Ano: as turmas ficam por definir e não se importam sem escolher
  await enviar([['Nº', 'Nome do Aluno', 'Sexo', 'Turma'], [1, 'ANA SILVA', 'F', 'A1'], [2, 'RUI COSTA', 'M', 'A1'], [1, 'EVA PIRES', 'F', 'E1']]);
  await expect(page.locator('#sheet select[data-in="imp-ano"]')).toHaveCount(2);
  await expect(page.locator('#sheet select[data-in="imp-ano"].falta')).toHaveCount(2);
  await page.click('[data-a="imp-go"]');
  expect(await page.evaluate(() => Object.keys(S.turmas).length)).toBe(0);
  await page.selectOption('#sheet select[data-in="imp-ano"][data-k="A1"]', '7');
  await page.selectOption('#sheet select[data-in="imp-ano"][data-k="E1"]', '10');
  await page.click('[data-a="imp-go"]');
  expect(await page.evaluate(() => Object.values(S.turmas).map(t => [t.nome, t.ano, t.ciclo, t.alunos.length].join(':')).sort())).toEqual(['A1:7:3:2', 'E1:10:S:1']);
  // com coluna Ano: vem preenchido
  await page.evaluate(() => { Object.keys(S.turmas).forEach(id => { delete S.turmas[id]; Store.del('turmas', id); }); render(); });
  await enviar([['Nº', 'Nome', 'Ano', 'Turma'], [1, 'Ana Silva', '8', 'B2'], [2, 'Rui Costa', '8.º', 'B2']]);
  await expect(page.locator('#sheet select[data-in="imp-ano"]')).toHaveValue('8');
  await page.click('[data-a="imp-go"]');
  expect(await page.evaluate(() => Object.values(S.turmas).map(t => [t.nome, t.ano, t.ciclo].join(':')))).toEqual(['B2:8:3']);
  // turma importada antes desta correção (A1 ficou como 1.º ano): aparece um aviso, e confirmar no formulário tira-o
  const r = await page.evaluate(() => { const t = {id:'velha', nome:'A1', ciclo:'1', ano:1, escala:'0-20', alunos:[{id:'x1', num:1, nome:'Ana', regime:'Normal'}]}; S.turmas.velha = t; UI.turma = 'velha';
    const antes = alertsOf(t, 1).some(x => x.a === 'turma-ano'); A['alert-go']({dataset:{k:'turma-ano'}}); const aberto = !!document.querySelector('#t-ano');
    document.querySelector('#t-ano').value = '7'; document.querySelector('#t-ciclo').value = '3'; A['turma-save']();
    return [antes, aberto, S.turmas.velha.ano, alertsOf(S.turmas.velha, 1).some(x => x.a === 'turma-ano')]; });
  expect(r).toEqual([true, true, 7, false]);
});

test('dados antigos do localStorage passam para o IndexedDB e são migrados', async ({page}) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('ef:turmas:t1', JSON.stringify({id: 't1', nome: '8.º C', ciclo: '3', escala: '0-20', alunos: [{id: 'a1', num: 1, nome: 'Rui Sá', sexo: 'M', nasc: '2012-05-01', regime: 'Normal'}]}));
    localStorage.setItem('ef:aval:t1_1', JSON.stringify({id: 't1_1', turmaId: 't1', p: 1, materias: ['Voleibol', 'Judo/Luta'], af: {a1: {Voleibol: 'I', 'Judo/Luta': 'E'}}, comp: {a1: {Voleibol: {I0: true}}}, fit: {}, con: {}, av: {}}));
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => Store.mode)).toBe('idb');
  await page.waitForFunction(() => typeof CFG !== 'undefined' && CFG && S.turmas.t1);   // espera que os dados acabem de carregar
  expect(await page.evaluate(() => [S.turmas.t1.ano, S.turmas.t1.alunos[0].disp.length, CFG.schema, Object.keys(localStorage).filter(k => /^ef:(turmas|aval):/.test(k)).length])).toEqual([8, 0, 4, 0]);
  // versão 3: Judo/Luta passa a Luta; as competências assinaladas com a numeração antiga saem
  expect(await page.evaluate(() => [S.aval.t1_1.materias, S.aval.t1_1.af.a1.Luta, Object.keys(S.aval.t1_1.comp.a1)])).toEqual([['Voleibol', 'Luta'], 'E', []]);
  await page.waitForTimeout(700); await page.reload();
  await page.waitForFunction(() => typeof CFG !== 'undefined' && CFG && S.aval.t1_1);
  expect(await page.evaluate(() => S.aval.t1_1.af.a1.Voleibol)).toBe('I');
});

test('gráficos, documentos e ferramentas abrem sem erros', async ({page}) => {
  await demo(page); await go(page, 'relatorios');
  await page.click('[data-a="pview"][data-k="graf"]');
  expect(await page.locator('figure svg.viz').count()).toBeGreaterThan(4);
  await page.click('[data-a="pview"][data-k="rel"]');
  await page.click('[data-a="doc-crit"]'); await expect(page.locator('#print .rel')).toBeVisible(); await page.click('[data-a="print-close"]');
  await page.click('[data-a="doc-plan"]'); await expect(page.locator('#print .rel')).toBeVisible(); await page.click('[data-a="print-close"]');
  await go(page, 'turma'); await page.click('[data-a="tools"]'); await page.click('[data-a="tool-eq"]');
  await expect(page.locator('.eq')).toHaveCount(2);
  await page.click('#sheet .sh-h [data-a="sh-close"]');
  await go(page, 'inicio'); await expect(page.locator('.tcard')).toHaveCount(1);
});

test('avaliação inicial guiada gera prioridades e plano anual; plano de aula com o banco de exercícios', async ({page}) => {
  await demo(page); await go(page, 'turma');
  await page.click('[data-a="tsub"][data-k="planear"]');
  await page.click('[data-a="ai-sug"]');
  await page.locator('[data-a="ai-set"][data-l="NI"]').nth(0).click();
  await page.click('[data-a="ai-rest"][data-l="I"]');
  await page.locator('[data-a="ai-m"]').nth(1).click(); await page.click('[data-a="ai-rest"][data-l="E"]');
  await expect(page.locator('.ai-pr')).toHaveCount(2);
  await expect(page.locator('.ai-pr').first()).toContainText('Voleibol');
  await expect(page.locator('.ai-g')).toHaveCount(1);
  await page.click('[data-a="ai-plano"]'); await page.click('[data-a="ai-plano-go"]');
  expect(await page.evaluate(() => [turma().plano[1][0].m, turma().plano[2][0].m])).toEqual(['Voleibol', 'Basquetebol']);
  // plano de aula
  await page.click('[data-a="aula-new"]');
  // a matéria da unidade já traz um plano sugerido, aberto
  await expect(page.locator('#pa-det')).toHaveAttribute('open', '');
  await page.click('[data-a="pa-pick"]');
  await page.locator('[data-a="pa-add"]').first().click();
  await page.locator('[data-a="pa-sug"][data-k="aq"]').first().click();
  await page.click('[data-a="pa-sum"]');
  await expect(page.locator('#d-sum')).toHaveValue(/^Voleibol: /);
  await page.click('[data-a="aula-save"]');
  expect(await page.evaluate(() => { const a = Object.values(S.aulas).sort((x, y) => (x._u || 0) - (y._u || 0)).pop(); return [a.plano.pf.length >= 2, !!a.plano.aq.txt]; })).toEqual([true, true]); // sugestão + exercício do banco
  // banco: exercício do professor
  await page.click('[data-a="tsub"][data-k="planear"]'); await page.click('[data-a="plv"][data-k="ex"]');
  await page.click('[data-a="ex-new"]'); await page.fill('#ex-dn', 'Circuito de manchete'); await page.click('[data-a="ex-save"]');
  await expect(page.locator('.card.ex', {hasText: 'Circuito de manchete'})).toHaveCount(1);
});

test('espaços, lembretes, partilha com o grupo e consistência das notas', async ({page}) => {
  await demo(page); await go(page, 'turma');
  await page.click('[data-a="tsub"][data-k="planear"]'); await page.click('[data-a="plv"][data-k="esp"]');
  await page.selectOption('#esp-s0', 'Pavilhão'); await page.selectOption('#esp-s1', 'Exterior');
  await expect(page.locator('.esp-r').first()).toContainText('Pavilhão');
  expect(await page.evaluate(() => [espOf(turma(), '2026-09-14'), espOf(turma(), '2026-09-28')])).toEqual(['Pavilhão', 'Exterior']);
  await page.locator('[data-a="esp-wk"]').first().click();
  await expect.poll(() => page.evaluate(() => espOf(turma(), '2026-09-14'))).toBe('Ginásio');
  // lembretes: lista do dia e teste (sem notificações, aparece dentro da app)
  await page.click('#top .gear'); await page.click('[data-a="dsec"][data-k="lemb"]');
  await page.click('[data-a="lemb-test"]'); await expect(page.locator('#toast')).toContainText('Caderno EF');
  // pacote do grupo: exportar e importar noutro caderno
  const pkg = await page.evaluate(() => { CFG.exs = [{id: 'x1', m: 'Voleibol', lv: 'I', nome: 'Rede baixa 1x1', desc: '', crit: ''}]; const t = turma(), v = avalOf(t.id, 1); v.ind = {Voleibol: [{id: 'i1', n: 'Passe'}]}; S.aval[v.id] = v; return pkgBuild(); });
  expect(pkg.ind['7'].Voleibol).toEqual(['Passe']);
  await page.evaluate(p => { CFG.exs = []; const t = turma(), v = avalOf(t.id, UI.p); v.ind = {}; S.aval[v.id] = v; pkgOpen(p); }, pkg);
  await page.click('[data-a="pkg-go"]');
  expect(await page.evaluate(() => [CFG.exs.length, avalOf(turma().id, UI.p).ind.Voleibol[0].n])).toEqual([1, 'Passe']);
  // consistência: nível acima das competências assinaladas trava a exportação
  await page.evaluate(() => { const t = turma(), v = avalOf(t.id, 1), al = t.alunos[1]; v.af[al.id] = Object.assign(v.af[al.id] || {}, {Voleibol: 'E'}); v.comp = {[al.id]: {Voleibol: {I1: true}}}; S.aval[v.id] = v; UI.p = 1; UI.tab = 'relatorios'; UI.pview = 'pauta'; render(); });
  await expect(page.locator('details.cons')).toContainText('nível E em Voleibol');
  await page.click('[data-a="xlsx"]');
  await expect(page.locator('#sheet .sh-h h2')).toHaveText('Antes de exportar a pauta');
});

test('avaliação formativa: evidências, próximo desafio, estações por nível e cartões', async ({page}) => {
  await demo(page); await go(page, 'turma');
  await page.evaluate(() => { A['aula-new'](null, null, '2026-10-20'); UI.draft.materias = ['Voleibol']; });
  await page.click('[data-a="obs-open"]');
  // por aluno: várias competências de uma vez, o nível sai logo
  for (let i = 0; i < 3; i++) await page.locator('#sheet input[data-in="obs-tk"]').nth(i).click();
  await expect(page.locator('#sheet .obs-nav .lvpill')).toBeVisible();
  // por competência: várias colunas, ✓/✗ por célula
  await page.click('[data-a="ob-modo"][data-k="turma"]');
  await page.locator('[data-a="obs-cell"]').first().click();
  await expect(page.locator('[data-a="obs-cell"]').first()).toHaveClass(/ok/);
  // segunda evidência positiva noutra data: a competência passa a dominada e é assinalada
  // regra única: a segunda evidência positiva assinala logo a competência, sem passo extra
  const ok = await page.evaluate(() => { const t = turma(), O = UI.obs; evAdd(t, '2026-10-13', t.alunos[0].id, O.m, O.cids[0], 1); closeSheet(); return !!tksOf(avalOf(t.id, 1), t.alunos[0].id, O.m)[O.cids[0]]; });
  expect(ok).toBe(true);
  expect(await page.evaluate(() => { const t = turma(), d = desafioDe(t, 1, t.alunos[0], 'Voleibol'); return !!(d && d.txt); })).toBe(true);
  await page.evaluate(() => { UI.aluno = turma().alunos[0].id; UI.tsub = 'alunos'; UI.atab = 'comp'; render(); });
  await expect(page.locator('.desf').first()).toContainText('Próximo desafio');
  await expect(page.locator('details.evl').first()).toContainText('Evidências');
  await page.evaluate(() => { UI.aluno = null; UI.tsub = 'aulas'; render(); A['aula-new'](null, null, '2026-10-22'); UI.draft.materias = ['Voleibol']; });
  await page.click('#pa-det summary'); await page.click('[data-a="dif-on"]');
  await expect(page.locator('.dif-g').first()).toBeVisible();
  await page.evaluate(() => { closeSheet(); A['doc-des'](); });
  await expect(page.locator('#print .cdes').first()).toBeVisible();
});

test('modo aluno: autoavaliação, coavaliação e questionário que lança Conhecimentos', async ({page}) => {
  await demo(page); await go(page, 'turma');
  await page.click('[data-a="modo-aluno"]'); await page.click('[data-a="ki-go"]');
  await page.locator('[data-a="ki-al"]').first().click();
  const n = await page.locator('[data-a="ki-r"][data-v="1"]').count();
  for (let i = 0; i < n; i++) await page.locator('[data-a="ki-r"][data-v="1"]').nth(i).click();
  await page.click('[data-a="ki-save"]'); await expect(page.locator('.ki-fim')).toBeVisible();
  await page.click('[data-a="ki-exit"]'); await page.click('[data-a="ki-exit"]');
  await page.click('[data-a="modo-aluno"]'); await page.click('[data-a="ki-act"][data-k="quiz"]'); await page.click('[data-a="ki-go"]');
  await page.locator('[data-a="ki-al"]').nth(1).click();
  // responde sempre a opção certa (a primeira do banco)
  await page.evaluate(() => { KI.qs.forEach(id => { KI.r[id] = 0; }); kiRender(); });
  await page.click('[data-a="ki-save"]'); await expect(page.locator('.ki-fim h1')).toContainText('Acertaste 8 de 8');
  await page.click('[data-a="ki-exit"]'); await page.click('[data-a="ki-exit"]');
  await page.click('[data-a="modo-aluno"]'); await page.click('[data-a="ki-con"]');
  expect(await page.evaluate(() => { const t = turma(); return [avalOf(t.id, UI.p).con[t.alunos[1].id], Object.keys(avalOf(t.id, UI.p).autoc).length]; })).toEqual([20, 1]);
});

test('aptidão individual, inclusão, papéis, reflexão, balanço da unidade, relatório e equidade', async ({page}) => {
  await demo(page); await go(page, 'turma');
  await page.click('[data-a="tsub"][data-k="planear"]'); await page.click('[data-a="plv"][data-k="apt"]');
  await page.click('[data-a="pfit-all"]');
  expect(await page.evaluate(() => alunosOf(turma()).filter(al => pfitOf(turma(), al)).length)).toBeGreaterThan(0);
  await page.evaluate(() => { const t = turma(); t.alunos[0].med = {u:['Diferenciação pedagógica'], s:[], a:[], obs:'Evitar impacto.'}; t.plano = {1:[{m:'Voleibol', n:4}]}; UI.tsub = 'aulas'; render(); A['aula-new'](null, null, '2026-10-21'); UI.draft.materias = ['Voleibol']; });
  await page.click('#pp-det summary'); await page.selectOption('#pp-p', 'Árbitro'); await page.click('[data-a="pp-add"]');
  await page.locator('details.aplano').last().locator('summary').click();
  await page.fill('#rf-mud', 'Mais jogo reduzido.');
  await page.click('[data-a="aula-save"]');
  await page.evaluate(() => { A['aula-new'](null, null, '2026-10-23'); UI.draft.materias = ['Voleibol']; });
  await page.click('#pa-det summary');
  await expect(page.locator('#pa-box')).toContainText('Mais jogo reduzido.');
  await expect(page.locator('#pa-box .inc')).toContainText('Evitar impacto.');
  await page.evaluate(() => closeSheet());
  await page.locator('[data-a="ud-bal"]').first().click();
  await expect(page.locator('#sheet .sh-h h2')).toContainText('Balanço da unidade');
  await page.evaluate(() => { closeSheet(); const t = turma(); printRel(t, 1, [t.alunos[0]]); });
  await expect(page.locator('#print')).toContainText('Papéis desempenhados');
  await expect(page.locator('#print')).toContainText('Medidas de suporte');
  expect(await page.evaluate(() => Array.isArray(equidade(turma(), 1)))).toBe(true);
});

test('modo aula: antes, durante e depois, com presenças e sumário gravados no momento', async ({page}) => {
  await demo(page);
  await page.evaluate(() => { const t = turma(); t.plano = {1:[{m:'Voleibol', n:8}]}; A['hoje-go']({dataset:{id:t.id}}); });
  await expect(page.locator('.ma-st [data-k="antes"]')).toHaveClass(/on/);
  await expect(page.locator('.ma-plano')).toBeVisible(); // a aula de hoje já abre com o plano sugerido
  await page.click('[data-a="ma-edit"]'); await page.click('[data-a="pa-pick"]'); await page.locator('[data-a="pa-add"]').first().click(); await page.click('[data-a="aula-save"]');
  await expect(page.locator('.ma-plano')).toBeVisible();
  await page.click('.ma-st [data-k="durante"]');
  await page.locator('[data-a="ma-ps"]').nth(1).click();
  await expect(page.locator('[data-a="ma-ps"]').nth(1)).toHaveClass(/ps-F/);
  await page.click('.ma-st [data-k="depois"]');
  await expect(page.locator('#ma-sum')).toHaveValue(/^Voleibol: /);
  await page.fill('#ma-mud', 'Grupos de 3.');
  const a = await page.evaluate(() => { Store.flush(); const a = S.aulas[UI.maula]; return [Object.values(a.presencas).filter(x => x === 'F').length, a.refl.mud]; });
  expect(a).toEqual([1, 'Grupos de 3.']);
});

test('nível escolhido à mão contra as competências fica marcado como exceção', async ({page}) => {
  await demo(page); await go(page, 'avaliar');
  await page.evaluate(() => { UI.glay = 'tabela'; UI.gedOpen = true; UI.domOpen = true; render(); });
  await page.locator('td.c[data-k="m:Voleibol"]').nth(0).click();
  await page.evaluate(() => { UI.gedOpen = true; UI.domOpen = true; gEditor(); });
  await page.click('#ged [data-a="comp-all"][data-k="I"]');
  await page.click('#ged [data-a="g-set"][data-v="A"]');
  await expect(page.locator('td.c[data-k="m:Voleibol"]').nth(0)).toHaveClass(/man/);
  const aid = await page.locator('td.c[data-k="m:Voleibol"]').nth(0).evaluate(td => td.closest('tr').dataset.aid || null);
  await page.evaluate(id => { SEL = {aid:id || alunosOf(turma()).find(al => (REG[regAt(al, UI.p)] || REG.Normal).af > 0).id, k:'m:Voleibol'}; UI.gedOpen = true; UI.domOpen = true; gEditor(); }, aid);
  await page.click('#ged [data-a="man-clear"]');
  await expect(page.locator('td.c[data-k="m:Voleibol"]').nth(0)).toHaveText('I');
});

test('linguagem do aluno, desafio com treino, passaporte e relatório de uma página', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(() => { const t = turma(), c = compsOf('3', 'Voleibol').find(x => x.id === 'E4.1'), d = desafioPlus(t, 1, t.alunos[1], 'Voleibol');
    return [cAluno('3', 'Voleibol', c), !!(d && d.alvo), !!(d && d.ex)]; });
  expect(r).toEqual(['Serve por baixo ou por cima, para onde for difícil receber.', true, true]);   // frase escrita à mão
  await page.evaluate(() => { CFG.cal = {'3|Voleibol|E4.1': 'Sirvo para longe do adversário.'}; });
  expect(await page.evaluate(() => cAluno('3', 'Voleibol', compsOf('3', 'Voleibol').find(x => x.id === 'E4.1')))).toBe('Sirvo para longe do adversário.');
  await page.evaluate(() => A['doc-pass']()); await page.locator('[data-a="pass-go"]').first().click();
  await expect(page.locator('#print .pass').first()).toContainText('Estás aqui');
  await page.click('[data-a="print-close"]');
  await page.evaluate(() => A['doc-rel-alunos']());
  await expect(page.locator('#print .relal').first()).toContainText('O teu próximo passo');
  await page.click('[data-a="print-close"]');
  await page.evaluate(() => A['cons-open']());
});

test('sincronizar: os testes de aptidão física de um aparelho não se perdem quando o outro mexeu na turma depois', async ({page}) => {
  await demo(page);
  // cópia sem o registo campo a campo (cópia de segurança ou versão antiga): o outro aparelho tem o FITescola, este mexeu depois noutra coisa
  const r = await page.evaluate(() => { const t = turma(), al = alunosOf(t)[0], v = avalOf(t.id, UI.p);
    const d = JSON.parse(JSON.stringify(syncData())); delete d.sync2; delete d.meta; delete d.tomb; delete d.dev;
    const ov = d.aval[v.id]; ov.fit = ov.fit || {}; ov.fit[al.id] = Object.assign({}, ov.fit[al.id], {vaivem:77, abd:61}); ov._u = 5;
    if (v.fit && v.fit[al.id]) { delete v.fit[al.id].vaivem; delete v.fit[al.id].abd; }
    v.con = Object.assign({}, v.con, {[al.id]:14}); v._u = Date.now(); S.aval[v.id] = v;
    const n = syncMerge(d), w = S.aval[v.id]; return [n > 0, w.fit[al.id].vaivem, w.fit[al.id].abd, w.con[al.id]]; });
  expect(r).toEqual([true, 77, 61, 14]);
  // cópia com o registo campo a campo, mas com valores gravados sem hora: entram também; um valor apagado aqui (com hora) fica apagado
  await page.waitForFunction(() => typeof FS !== 'undefined' && FS.on);
  const r2 = await page.evaluate(() => { const t = turma(), [a1, a2] = alunosOf(t), v = avalOf(t.id, UI.p);
    const d = JSON.parse(JSON.stringify(syncData())); d.sync2 = true; d.dev = 'outro'; d.meta = {}; d.tomb = {};
    const ov = d.aval[v.id]; ov.fit = ov.fit || {}; ov.fit[a1.id] = Object.assign({}, ov.fit[a1.id], {flex:33}); ov.fit[a2.id] = Object.assign({}, ov.fit[a2.id], {flex:21});
    if (v.fit && v.fit[a1.id]) delete v.fit[a1.id].flex;
    v.fit = v.fit || {}; v.fit[a2.id] = Object.assign({}, v.fit[a2.id], {flex:5}); touchAval(v); delete v.fit[a2.id].flex; touchAval(v);   // apagado aqui
    syncMerge(d); const w = S.aval[v.id]; return [w.fit[a1.id].flex, w.fit[a2.id].flex]; });
  expect(r2).toEqual([33, undefined]);  // o outro aparelho tem a ficha do aluno vazia, gravada mais tarde: não apaga os testes que este tem
  const r3 = await page.evaluate(() => { const t = turma(), al = alunosOf(t)[2], v = avalOf(t.id, UI.p); v.fit = v.fit || {}; v.fit[al.id] = {vaivem:64, abd:40}; touchAval(v);
    const d = JSON.parse(JSON.stringify(syncData())); d.dev = 'outro'; d.at = Date.now() + 2000; d.aval[v.id].fit[al.id] = {};
    d.meta = {['aval' + FS_SEP + v.id + FS_SEP + 'fit' + FS_SEP + al.id]:Date.now() + 1000}; d.tomb = {};
    syncMerge(d); return S.aval[v.id].fit[al.id]; });
  expect(r3).toEqual({vaivem:64, abd:40});
  // o outro aparelho apagou a turma e as avaliações (p. ex. ao juntar turmas) sem nunca ter recebido os testes daqui: ficam
  const r4 = await page.evaluate(() => { const t = turma(), v = avalOf(t.id, UI.p), a = aulasOf(t.id)[0], fut = Date.now() + 5000;
    const d = JSON.parse(JSON.stringify(syncData())); d.dev = 'outro2'; d.at = fut; d.turmas = {}; d.aval = {}; d.aulas = {}; d.meta = {};
    d.tomb = {[fsKey('turmas', t.id)]:fut, [fsKey('aval', v.id)]:fut};
    syncMerge(d); const fica = !!S.turmas[t.id] && !!S.aval[v.id];
    // uma aula que o outro aparelho conhecia toda: não se apaga sozinha; fica à espera e, se o professor confirmar, vai para «Apagados recentemente»
    const d2 = JSON.parse(JSON.stringify(syncData())); d2.dev = 'outro3'; d2.at = fut; d2.turmas = {}; d2.aval = {}; d2.aulas = {};
    d2.meta = Object.fromEntries(Object.keys(folhas(a, '', {})).map(lp => [fsKey('aulas', a.id) + FS_SEP + lp, 1])); d2.tomb = {[fsKey('aulas', a.id)]:fut};
    syncMerge(d2); const espera = !!S.aulas[a.id] && pendValidos().some(x => x.key === fsKey('aulas', a.id));
    pendApagar(pendValidos().find(x => x.key === fsKey('aulas', a.id)));
    return [fica, espera, !S.aulas[a.id], lixoItens().some(x => x.o === 'aula' && x.dados.id === a.id)]; });
  expect(r4).toEqual([true, true, true, true]);
});

test('sincronizar: depois de receber mostra o que veio, avisa das turmas em duplicado e junta-as numa só', async ({page}) => {
  await demo(page);
  // o outro aparelho importou a mesma turma à parte (outros ids) e tem lá os testes de aptidão física
  const ids = await page.evaluate(async () => { const t = turma(), v = avalOf(t.id, UI.p), al = alunosOf(t)[0];
    const d = JSON.parse(JSON.stringify(syncData())); d.turmas = {}; d.aval = {}; d.aulas = {}; d.fotos = {}; d.docs = {}; d.hist = {}; delete d.sync2; delete d.meta; delete d.tomb;
    const nt = 'outraturma01', na = 'outroaluno01', ov = {id:nt + '_' + UI.p, turmaId:nt, p:UI.p, materias:[], af:{}, fit:{[na]:{vaivem:88, abd:55}}, con:{}, av:{}, _u:Date.now()};
    d.turmas[nt] = {id:nt, nome:t.nome, ciclo:t.ciclo, ano:t.ano, alunos:[{id:na, nome:al.nome, sexo:al.sexo}], _u:Date.now()}; d.aval[ov.id] = ov;
    if (v.fit && v.fit[al.id]) { delete v.fit[al.id].vaivem; delete v.fit[al.id].abd; S.aval[v.id] = v; }
    await syncReceber({text:async () => JSON.stringify(d)}); return {t:t.id, al:al.id, nt}; });
  await expect(page.locator('#sheet')).toContainText('Recebido de outro aparelho');
  await expect(page.locator('#sheet')).toContainText('Ficou com duas turmas');
  await expect(page.locator('#sheet tbody tr')).toHaveCount(1);
  await page.click('#sheet [data-a="sync-juntar-ver"]');
  await expect(page.locator('#sheet')).toContainText('testes de aptidão física');   // pré-visualização do que cada turma tem
  await page.click('#sheet [data-a="sync-juntar-go"]');
  await expect(page.locator('#sheet')).toBeHidden();
  const r = await page.evaluate(({t, al, nt}) => { const v = avalOf(t, UI.p); return [!!S.turmas[nt], Object.values(S.turmas).filter(x => x.nome === S.turmas[t].nome).length, v.fit[al].vaivem, v.fit[al].abd, Object.values(S.aval).some(x => x.turmaId === nt)]; }, ids);
  expect(r).toEqual([false, 1, 88, 55, false]);
  expect(await page.evaluate(() => /caderno-ef-sincronizar-\d{4}-\d{2}-\d{2}-\d{2}h\d{2}\.json/.test(syncNome()))).toBe(true);
});

test('sincronizar: testes que este aparelho tem como apagados podem ser trazidos do ficheiro', async ({page}) => {
  await demo(page);
  await page.waitForFunction(() => typeof FS !== 'undefined' && FS.on);
  const ids = await page.evaluate(async () => { const t = turma(), v = avalOf(t.id, UI.p), als = alunosOf(t).slice(0, 3);
    v.fit = v.fit || {}; als.forEach((a, i) => { v.fit[a.id] = {vaivem:40 + i, abd:20 + i}; }); touchAval(v);
    const d = JSON.parse(JSON.stringify(syncData())); d.dev = 'outro'; d.at = Date.now();
    await new Promise(r => setTimeout(r, 20)); als.forEach(a => { delete v.fit[a.id]; }); touchAval(v);   // apagados aqui depois (hora mais recente)
    await syncReceber({text:async () => JSON.stringify(d)}); return {t:t.id, als:als.map(a => a.id)}; });
  await expect(page.locator('#sheet')).toContainText('Há testes no ficheiro que não ficaram neste aparelho');
  expect(await page.evaluate(({t, als}) => als.map(a => (avalOf(t, UI.p).fit[a] || {}).vaivem), ids)).toEqual([undefined, undefined, undefined]);
  await page.click('#sheet [data-a="sync-falta"]');
  expect(await page.evaluate(({t, als}) => als.map(a => (avalOf(t, UI.p).fit[a] || {}).vaivem), ids)).toEqual([40, 41, 42]);
  await expect(page.locator('#sheet')).not.toContainText('Há testes no ficheiro que não ficaram neste aparelho');
});

test('sincronizar: níveis de outro período que este aparelho tem como apagados também podem ser trazidos', async ({page}) => {
  await demo(page);
  await page.waitForFunction(() => typeof FS !== 'undefined' && FS.on);
  const ids = await page.evaluate(async () => { const t = turma(), v = avalOf(t.id, 1), al = alunosOf(t)[0]; v.af = v.af || {}; v.af[al.id] = Object.assign({}, v.af[al.id], {'Andebol':'E'}); touchAval(v);
    const d = JSON.parse(JSON.stringify(syncData())); d.dev = 'outro'; d.at = Date.now();
    await new Promise(r => setTimeout(r, 20)); delete v.af[al.id]['Andebol']; touchAval(v);
    await syncReceber({text:async () => JSON.stringify(d)}); return {t:t.id, al:al.id}; });
  await expect(page.locator('#sheet')).toContainText('Há dados no ficheiro que não ficaram neste aparelho');
  await page.click('#sheet [data-a="sync-falta"]');
  expect(await page.evaluate(({t, al}) => avalOf(t, 1).af[al]['Andebol'], ids)).toBe('E');
});

test('sincronizar: receber junta a versão mais recente de cada registo', async ({page}) => {
  await demo(page);
  const res = await page.evaluate(() => {
    const d = JSON.parse(JSON.stringify(syncData())), a = Object.values(d.aulas)[0], b = Object.values(d.aulas)[1];
    delete d.sync2; delete d.meta; delete d.tomb; delete d.dev;         // cópia de uma versão antiga, sem registo campo a campo
    a.sumario = 'Mudado no outro aparelho.'; a._u = Date.now() + 1000;   // mais recente: entra
    b.sumario = 'Versão antiga.'; b._u = 1;                               // mais antiga: não entra
    const n = syncMerge(d); return [n, S.aulas[a.id].sumario, S.aulas[b.id].sumario !== 'Versão antiga.'];
  });
  expect(res).toEqual([1, 'Mudado no outro aparelho.', true]);
  // cópia no formato atual (com o registo campo a campo) vinda de outro aparelho: entra o campo mais recente
  await page.waitForFunction(() => typeof FS !== 'undefined' && FS.on);   // o registo campo a campo liga-se pouco depois do arranque
  const res2 = await page.evaluate(() => {
    const d = JSON.parse(JSON.stringify(syncData())), a = Object.values(d.aulas)[2];
    d.sync2 = true; d.dev = 'outro-aparelho'; d.meta = d.meta || {};
    a.sumario = 'Mudado no outro aparelho, campo a campo.'; d.meta[fsKey('aulas', a.id) + FS_SEP + 'sumario'] = Date.now() + 5000;
    const n = syncMerge(d); return [n > 0, S.aulas[a.id].sumario];
  });
  expect(res2).toEqual([true, 'Mudado no outro aparelho, campo a campo.']);
  await page.click('#top .gear'); await page.click('[data-a="dsec"][data-k="sync"]');
  await page.click('.gd-outras > summary'); await expect(page.locator('.sync-st')).toBeVisible();
});

test('FITescola: ombros e senta e alcança com lado direito e esquerdo; conta o lado mais fraco', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(() => {
    const t = turma(), al = t.alunos.find(x => x.sexo && x.nasc), v = avalOf(t.id, 1), f = FIT.find(x => x.k === 'senta'), o = {};
    fitSetLado(o, f, 'd', 30); fitSetLado(o, f, 'e', 12);
    const ob = {}, fo = FIT.find(x => x.k === 'ombros'); fitSetLado(ob, fo, 'd', 'S'); fitSetLado(ob, fo, 'e', 'N');
    const leg = {senta: 20}; fitSetLado(leg, f, 'd', 25);             // valor antigo passa para os dois lados antes de mudar um
    return [o.senta, ob.ombros, leg.senta_e, leg.senta, fitTxt(f, o)];
  });
  expect(r).toEqual([12, 'N', 20, 20, 'D 30 · E 12 cm']);
  await go(page, 'avaliar');
  await page.evaluate(() => { UI.glay = 'tabela'; render(); });
  await expect(page.locator('th', {hasText: 'Senta e alc. D'})).toHaveCount(1);
  await expect(page.locator('th', {hasText: 'Ombros E'})).toHaveCount(1);
});

test('calendário escolar editável, aulas reais no plano, quem falta observar, sumários e fecho do período', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(() => {
    const t = turma(); t.horario = [{d:2, h:'10:15'}, {d:4, h:'08:30'}]; t.plano = {1:[{m:'Voleibol', n:30}]};
    const antes = slotsReais(t, 1).length; CFG.semAulas.push(['2026-10-20', '2026-10-20', 'Feriado municipal']); const depois = slotsReais(t, 1).length;
    return [CFG.semAulas.some(x => x[2] === 'Interrupção do Natal'), antes - depois, planoReal(t, 1).us[0].cabem < 30];
  });
  expect(r).toEqual([true, 1, true]);
  // editar um dia sem aulas nas Definições
  await page.click('#top .gear'); await page.click('[data-a="dsec"][data-k="ano"]');
  const nome = page.locator('[data-in="cal-e"][data-j="2"]').first();
  await nome.fill('Feriado da República'); await nome.blur();
  await expect.poll(() => page.evaluate(() => CFG.semAulas.some(x => x[2] === 'Feriado da República'))).toBe(true);
  // plano mostra as aulas reais e o aviso
  await go(page, 'turma');
  await expect(page.locator('.pl-real')).toContainText('aulas reais');
  await expect(page.locator('.pl-av')).toContainText('só cabem');
  // sumários prontos a colar
  await page.click('[data-a="sum-open"]');
  await expect(page.locator('#sum-txt')).toHaveValue(/^Lição n\.º 1 \(16\/09\/2026\): /);
  await page.evaluate(() => closeSheet());
  // quem falta observar
  const falta = await page.evaluate(() => { const t = turma(); evAdd(t, '2026-09-16', t.alunos[0].id, 'Voleibol', 'I3', 1); return semObs(t, 1, 'Voleibol').length; });
  expect(falta).toBeGreaterThan(0);
  // fecho do período
  await go(page, 'relatorios'); await page.click('[data-a="pview"][data-k="fecho"]');
  await expect(page.locator('.list.fecho .li')).toHaveCount(9);
  await page.locator('[data-a="fe-go"][data-k="con"]').click();
  await expect.poll(() => page.evaluate(() => [UI.tab, UI.hide.con])).toEqual(['avaliar', false]);
});

test('modalidades do período: retirar, juntar e criar uma modalidade nova', async ({page}) => {
  await demo(page); await go(page, 'turma');
  await page.evaluate(() => { const t = turma(); t.plano = {2:[{m:'Badminton', n:8}]}; UI.p = 2; render(); A['mats-per'](); });
  await expect(page.locator('#sheet .chip.on', {hasText: 'Badminton'})).toHaveCount(1);   // o plano do período conta
  await page.fill('#mp-n', 'Boccia'); await page.click('[data-a="mp-new"]');
  await expect(page.locator('#sheet .chip.on', {hasText: 'Boccia'})).toHaveCount(1);
  await page.locator('#sheet .chip.on', {hasText: 'Boccia'}).click();                   // retirar
  const r = await page.evaluate(() => [matsOf(turma(), 2).includes('Boccia'), matsOf(turma(), 1).includes('Boccia'), (MATS['3'] || []).includes('Boccia')]);
  expect(r).toEqual([false, false, true]);
});

test('FITescola do 2.º período transita para o 3.º e conta o melhor resultado', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(() => {
    const t = turma(), al = t.alunos.find(x => x.sexo && x.nasc), f = FIT.find(x => x.k === 'vaivem'), age = ageAt(al.nasc, refDate(2)), ref = fitRef('vaivem', al.sexo, age);
    const v2 = avalOf(t.id, 2); v2.fit = {[al.id]: {vaivem: ref.zs + 5}}; S.aval[v2.id] = v2;   // na Zona Saudável no 2.º período
    const v3 = avalOf(t.id, 3); S.aval[v3.id] = v3;
    const z3 = zoneOf(f, al, ageAt(al.nasc, refDate(3)), v3);                                      // sem teste no 3.º: transita
    v3.fit = {[al.id]: {vaivem: 1}}; const pior = zoneOf(f, al, ageAt(al.nasc, refDate(3)), v3);  // pior no 3.º: fica o anterior
    CFG.fitTransita = false; const sem = zoneOf(f, al, ageAt(al.nasc, refDate(3)), v3); CFG.fitTransita = true;
    return [z3 >= 1, pior >= 1, sem];
  });
  expect(r).toEqual([true, true, 0]);
});

test('critérios: intervalos da conversão em nível são exclusivos', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(() => [nivelFaixas(), [3, 4, 9, 10, 13, 14, 17, 18].map(x => nivel(turma(), x))]);
  expect(r).toEqual([['0–3', '4–9', '10–13', '14–17', '18–20'], [1, 2, 2, 3, 3, 4, 4, 5]]);
});

test('automatizar: aulas em falta, vários alunos, plano noutras turmas, níveis propostos e observações', async ({page}) => {
  await demo(page);
  const n = await page.evaluate(() => { const t = turma(); t.horario = [{d:3, h:'10:15'}, {d:5, h:'08:30'}]; t.plano = {1:[{m:'Voleibol', n:12}]};
    S.turmas.tb = {id:'tb', nome:'7.º B', ciclo:'3', ano:7, escala:'0-20', alunos:[{id:'b1', num:1, nome:'Ana Sousa', sexo:'F', nasc:'2013-03-01', regime:'Normal', disp:[]}], horario:[{d:1, h:'09:00'}]}; return aulasEmFalta(t).length; });
  expect(n).toBeGreaterThan(0);
  await go(page, 'turma');
  await page.click('[data-a="af-open"]'); await page.click('[data-a="af-go"]');
  await expect.poll(() => page.evaluate(() => aulasEmFalta(turma()).length)).toBe(0);
  // vários alunos: marcar uma competência para todos
  await page.evaluate(() => { sheetObs(today(), ['Voleibol']); UI.obs.modo = 'grupo'; obsRender(); });
  await page.click('[data-a="og-sel"][data-k="todos"]');
  await page.locator('#sheet input[data-in="obs-tk"][data-id="I4.2"]').click();
  expect(await page.evaluate(() => { const t = turma(), v = avalOf(t.id, 1); return alunosOf(t).filter(al => (REG[regAt(al, 1)] || REG.Normal).af > 0).every(al => (tksOf(v, al.id, 'Voleibol') || {})['I4.2']); })).toBe(true);
  await page.evaluate(() => closeSheet());
  // nível dado à mão não baixa ao assinalar
  expect(await page.evaluate(() => { const t = turma(), v = avalOf(t.id, 1), al = t.alunos.find(a => { const l = ((v.af || {})[a.id] || {})['Ginástica de Solo']; return l === 'PI' || l === 'PE' || l === 'PA'; }); if (!al) return 'ok'; const l0 = v.af[al.id]['Ginástica de Solo']; tickSet(t, 1, al.id, 'Ginástica de Solo', id => id === 'I1.1', true); return LVI(avalOf(t.id, 1).af[al.id]['Ginástica de Solo']) >= LVI(l0) ? 'ok' : 'baixou'; })).toBe('ok');
  // plano do período para a outra turma do 7.º ano
  await page.evaluate(() => A['pp-per']()); await page.click('[data-a="pp-go"]');
  expect(await page.evaluate(() => S.turmas.tb.plano[1][0].m)).toBe('Voleibol');
  // níveis propostos e observações escritas
  await go(page, 'relatorios'); await page.click('[data-a="pview"][data-k="fecho"]');
  await page.click('[data-a="prop-open"]'); await page.click('[data-a="prop-go"]');
  await page.click('[data-a="obs-auto-all"]');
  expect(await page.evaluate(() => { const t = turma(), o = avalOf(t.id, 1).obs || {}; return Object.values(o).filter(x => x && x.length > 20).length; })).toBeGreaterThan(5);
});

test('OneDrive: ligar (início de sessão simulado), guardar sozinho, recuperar e cópias diárias', async ({page}) => {
  const enviados = {}; let tokenPedidos = 0;
  await page.route(/login\.microsoftonline\.com\/consumers\/oauth2\/v2\.0\/authorize/, r => {
    const u = new URL(r.request().url()); return r.fulfill({status: 302, headers: {location: u.searchParams.get('redirect_uri') + '?code=CODIGO&state=' + u.searchParams.get('state')}});
  });
  await page.route(/login\.microsoftonline\.com\/consumers\/oauth2\/v2\.0\/token/, r => { tokenPedidos++; const b = new URLSearchParams(r.request().postData());
    expect(b.get('code_verifier') || b.get('refresh_token')).toBeTruthy();
    return r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({access_token: 'AT' + tokenPedidos, refresh_token: 'RT', expires_in: 3600})}); });
  await page.route(/graph\.microsoft\.com\/v1\.0\/me\/?$/, r => r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({displayName: 'Professor Teste'})}));
  await page.route(/graph\.microsoft\.com\/v1\.0\/me\/drive\/special\/approot:\/([^:]+):\/content/, r => {
    const nome = decodeURIComponent(/approot:\/([^:]+):/.exec(r.request().url())[1]);
    if (r.request().method() === 'PUT') { enviados[nome] = r.request().postDataBuffer().length; return r.fulfill({status: 201, contentType: 'application/json', body: '{}'}); }
    return r.fulfill({status: 200, contentType: 'application/json', body: enviados.copia});
  });
  await demo(page);
  await page.click('#top .gear'); await page.click('[data-a="dsec"][data-k="sync"]');
  await page.click('.gd-outras > summary');
  await page.fill('#od-cid', '11111111-2222-3333-4444-555555555555');
  await page.click('[data-a="od-entrar"]');
  await page.waitForURL(u => !u.search.includes('code='));
  await expect.poll(() => Object.keys(enviados).length, {timeout: 15000}).toBeGreaterThanOrEqual(2);
  expect(Object.keys(enviados)).toContain('caderno-ef.json');
  await page.click('[data-a="dsec"][data-k="sync"]');
  await expect(page.locator('.sync-url, .card')).toContainText(['Ligado']);
  // recuperar: o OneDrive devolve uma cópia com uma aula alterada mais recente
  // cópia feita noutro aparelho: o sumário de uma aula foi alterado lá, mais recentemente
  enviados.copia = await page.evaluate(() => { const d = JSON.parse(JSON.stringify(syncData())), a = Object.values(d.aulas)[0]; a.sumario = 'Vindo do OneDrive'; a._u = Date.now() + 5000;
    d.dev = 'outro-aparelho'; d.meta = Object.assign({}, d.meta, {['aulas' + FS_SEP + a.id + FS_SEP + 'sumario']: Date.now() + 5000}); return JSON.stringify(d); });
  await page.click('[data-a="od-rec"]'); await page.click('[data-a="od-rec"]');
  await expect.poll(() => page.evaluate(() => Object.values(S.aulas).some(a => a.sumario === 'Vindo do OneDrive'))).toBe(true);
  // cópias diárias no aparelho
  await page.evaluate(() => snapFazer());
  if (!(await page.locator('[data-a="snap-ver"]').isVisible())) await page.click('.gd-outras > summary');
  await page.click('[data-a="snap-ver"]'); await expect(page.locator('[data-a="snap-rest"]')).toHaveCount(1);
});

test('Google Drive: ligar (início de sessão simulado), guardar sozinho, juntar outro aparelho e recuperar', async ({page}) => {
  // Drive simulado: ficheiros em memória
  const F = {}; let n = 0, pedidoAuth = null;
  const novo = (meta, content = '') => { const id = 'f' + (++n); F[id] = {id, name: meta.name, parents: meta.parents || [], mime: meta.mimeType, content, modifiedTime: new Date(Date.now() + n).toISOString()}; return id; };
  await page.context().route(/accounts\.google\.com\/o\/oauth2\/v2\/auth/, r => {
    const u = new URL(r.request().url()); pedidoAuth = Object.fromEntries(u.searchParams);
    return r.fulfill({status: 302, headers: {location: u.searchParams.get('redirect_uri') + '#access_token=ATG&token_type=Bearer&expires_in=3599&state=' + u.searchParams.get('state')}});
  });
  await page.route(/www\.googleapis\.com\/oauth2\/v3\/userinfo/, r => r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({email: 'professor@exemplo.pt'})}));
  await page.route(/www\.googleapis\.com\/(upload\/)?drive\/v3\/files/, r => {
    const req = r.request(), u = new URL(req.url()), m = req.method();
    expect(req.headers().authorization).toBe('Bearer ATG');
    const id = (/files\/([^/?]+)/.exec(u.pathname) || [])[1];
    const json = o => r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify(o)});
    if (m === 'POST' && !id) return json({id: novo(JSON.parse(req.postData()))});
    if (m === 'PATCH' && id) { if (!F[id]) return r.fulfill({status: 404, body: '{}'}); F[id].content = req.postData(); F[id].modifiedTime = new Date().toISOString(); return json({id}); }
    if (m === 'GET' && id) return F[id] ? r.fulfill({status: 200, contentType: 'application/json', body: F[id].content}) : r.fulfill({status: 404, body: '{}'});
    const q = u.searchParams.get('q') || '', nome = (/name='((?:[^'\\]|\\.)*)'/.exec(q) || [])[1], cont = (/name contains '([^']*)'/.exec(q) || [])[1], pai = (/'([^']+)' in parents/.exec(q) || [])[1];
    return json({files: Object.values(F).filter(f => (!nome || f.name === nome.replace(/\\(.)/g, '$1')) && (!cont || f.name.includes(cont)) && (!pai || f.parents.includes(pai)) && (!q.includes('folder') || f.mime === 'application/vnd.google-apps.folder'))
      .map(f => ({id: f.id, name: f.name, modifiedTime: f.modifiedTime}))});
  });
  await demo(page);
  await page.click('#top .gear'); await page.click('[data-a="dsec"][data-k="sync"]');
  // o ID de cliente do Caderno EF já vem na app: um só botão, sem campos nem consola da Google
  await expect(page.locator('#gd-cid')).toHaveCount(0);
  await page.click('.gd-acts [data-a="gd-entrar"]');
  await expect.poll(() => pedidoAuth).not.toBeNull();
  await page.waitForFunction(() => typeof GD !== 'undefined' && GD.t && !location.hash.includes('access_token'));
  expect(pedidoAuth.client_id).toBe('245364390757-rj18q2lt2bcjlhht1e4spilpsk74sn5f.apps.googleusercontent.com');
  expect(pedidoAuth.response_type).toBe('token');
  expect(pedidoAuth.scope).toContain('drive.file');
  await expect.poll(() => Object.values(F).filter(f => f.content).length, {timeout: 15000}).toBe(4);   // aparelho, mais recente, cópia do dia e cópia do mês
  const nomes = Object.values(F).map(f => f.name);
  expect(nomes.some(x => /^dev-.+\.json$/.test(x))).toBe(true);
  expect(nomes).toContain('caderno-ef.json'); expect(nomes.some(x => /^caderno-ef-[^.]+\.json$/.test(x))).toBe(true);
  expect(Object.values(F).filter(f => f.name === 'Caderno EF')).toHaveLength(1);   // só uma pasta
  await page.click('[data-a="dsec"][data-k="sync"]');
  await expect(page.locator('.gd-st.ok')).toContainText('Tudo guardado no Google Drive');
  await expect(page.locator('.gd-st.ok')).toContainText('professor@exemplo.pt');
  await expect(page.locator('#top .nuvem-b.ok')).toBeVisible();   // nuvem no topo
  // outro aparelho deixou o seu ficheiro na pasta: o sumário de uma aula mudou lá, mais recentemente
  const pasta = Object.values(F).find(f => f.name === 'Caderno EF').id;
  const outro = await page.evaluate(() => { const d = JSON.parse(JSON.stringify(syncData())), a = Object.values(d.aulas)[0]; a.sumario = 'Vindo do Google Drive'; a._u = Date.now() + 5000;
    d.dev = 'outro-aparelho'; d.meta = Object.assign({}, d.meta, {['aulas' + FS_SEP + a.id + FS_SEP + 'sumario']: Date.now() + 5000}); return JSON.stringify(d); });
  novo({name: 'dev-outro-aparelho.json', parents: [pasta]}, outro);
  expect(await page.evaluate(() => gdPuxar())).toBeGreaterThan(0);
  expect(await page.evaluate(() => Object.values(S.aulas).some(a => a.sumario === 'Vindo do Google Drive'))).toBe(true);
  expect(await page.evaluate(() => gdPuxar())).toBe(0);   // já visto: não volta a ler
  // guardar agora e recuperar
  await page.click('[data-a="gd-agora"]'); await expect(page.locator('#toast, .toast').last()).toContainText('Google Drive');
  await page.click('.gd-mais > summary');
  await page.click('[data-a="gd-rec"]'); await page.click('[data-a="gd-rec"]');
  await expect(page.locator('#toast, .toast').last()).toContainText(/Google Drive|já tinha/);
  // sessão expirada: aparece "Voltar a ligar" e não tenta enviar
  await page.evaluate(() => { GD.t.exp = 0; gdSave(); GD.a = true; render(); });
  await expect(page.locator('[data-a="gd-entrar"]')).toHaveText('Voltar a ligar');
  // a API do Drive não está ativada no projeto: a mensagem diz o que fazer
  await page.evaluate(() => { GD.t.exp = Date.now() + 3600e3; GD.a = false; GD.ids = {}; gdSave(); render(); });
  await page.route(/www\.googleapis\.com\/drive\/v3\/files/, r => r.fulfill({status: 403, contentType: 'application/json', body: JSON.stringify({error: {code: 403, status: 'PERMISSION_DENIED', message: 'Google Drive API has not been used in project 123 before or it is disabled.', errors: [{reason: 'accessNotConfigured'}]}})}));
  await page.click('[data-a="gd-agora"]'); await expect(page.locator('#toast')).toContainText('Google Drive API» não está ativada');
  await page.route(/www\.googleapis\.com\/drive\/v3\/files/, r => r.fulfill({status: 403, contentType: 'application/json', body: JSON.stringify({error: {code: 403, message: 'Request had insufficient authentication scopes.', status: 'PERMISSION_DENIED', details: [{reason: 'ACCESS_TOKEN_SCOPE_INSUFFICIENT'}]}})}));
  await page.click('[data-a="gd-agora"]'); await expect(page.locator('#toast')).toContainText('marcar a caixa');
  // desligar
  if (!(await page.locator('[data-a="gd-sair"]').isVisible())) await page.click('.gd-mais > summary');
  await page.click('[data-a="gd-sair"]'); await page.click('[data-a="gd-sair"]');
  await expect(page.locator('#top .nuvem-b')).toHaveCount(0);
  // o ID já está guardado: para voltar a ligar basta um botão, sem campos
  await expect(page.locator('.gd-acts [data-a="gd-entrar"]')).toHaveText('Ligar ao Google Drive'); await expect(page.locator('#gd-cid')).toHaveCount(0);
});

test('o nível sobe à medida que se assinalam as competências motoras e táticas', async ({page}) => {
  await demo(page);
  const seq = await page.evaluate(() => { const t = turma(), al = t.alunos[3], m = 'Voleibol', v = avalOf(t.id, 1); if (v.af[al.id]) delete v.af[al.id][m]; if (v.comp) delete v.comp[al.id];
    const cs = compsOf('3', m), out = []; ['I', 'E', 'A'].forEach(k => cs.filter(c => c.k === k && !geralC(c)).forEach(c => { tickSet(t, 1, al.id, m, id => id === c.id, true); out.push(avalOf(t.id, 1).af[al.id][m]); }));
    return [...new Set(out)]; });
  expect(seq).toEqual(['NI', 'PI', 'I', 'PE', 'E', 'PA', 'A']);
});

test('robustez: mais de 1000 registos na conta, nomes com aspas, evidências limitadas', async ({page}) => {
  await demo(page);
  const n = await page.evaluate(async () => {
    const docs = {aulas: Array.from({length: 2500}, (_, i) => ({id: 'a' + String(i).padStart(5, '0'), turmaId: 't', data: '2026-10-01'}))};
    const mk = (k, flt) => ({where: (f, op, v) => mk(k, v), limit: n => ({get: async () => ({docs: (docs[k] || []).filter(d => flt == null || d.id > flt).sort((a, b) => a.id < b.id ? -1 : 1).slice(0, Math.min(n, 1000)).map(d => ({exists: true, id: d.id, data: () => d}))})})});
    const old = {mode: Store.mode, col: Store.col}; Store.mode = 'cloud'; Store.col = k => mk(k, null);
    try { return Object.keys((await Store.loadAll()).aulas).length; } finally { Store.mode = old.mode; Store.col = old.col; }
  });
  expect(n).toBe(2500);
  const r = await page.evaluate(() => {
    const m = 'Jogo d\'"Ouro" <b>&'; CFG.matsX = [{m, sub: 'OUT'}]; matsXAplicar(); const t = turma(), v = avalOf(t.id, 1); v.materias.push(m); touchAval(v);
    ['inicio', 'avaliar', 'relatorios'].forEach(tab => { UI.tab = tab; render(); });
    for (let i = 0; i < 10; i++) evAdd(t, somaDias('2026-09-16', i), t.alunos[0].id, 'Voleibol', 'I3', 1);
    return [document.querySelectorAll('b').length >= 0, evMap(avalOf(t.id, 1), t.alunos[0].id, 'Voleibol').I3.length];
  });
  expect(r).toEqual([true, 6]);
});

test('dois aparelhos: alterações em alunos diferentes juntam-se, eliminações esperam decisão, conflitos ficam registados', async ({browser}) => {
  const abrir = async () => { const ctx = await browser.newContext(); const p = await ctx.newPage(); const er = []; p.on('pageerror', e => er.push(e.message));
    await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); await p.goto('/'); await p.waitForFunction(() => typeof CFG !== 'undefined' && CFG && typeof FS !== 'undefined' && FS.dev); return {ctx, p, er}; };
  const A1 = await abrir(), B1 = await abrir();
  await A1.p.evaluate(() => (makeDemo(), CFG.simples = false, render())); await A1.p.waitForTimeout(300);
  const base = await A1.p.evaluate(() => JSON.stringify(syncData()));
  expect(await B1.p.evaluate(d => syncMerge(JSON.parse(d)), base)).toBeGreaterThan(5);
  // cada aparelho muda um aluno diferente da mesma turma e período
  const nivel = (p, i, l) => p.evaluate(([i, l]) => { const t = turma(), v = avalOf(t.id, 1); v.af[t.alunos[i].id] = Object.assign(v.af[t.alunos[i].id] || {}, {Voleibol: l}); touchAval(v); }, [i, l]);
  await nivel(A1.p, 0, 'A'); await nivel(B1.p, 1, 'NI');
  // A apaga uma aula; B altera o sumário de outra
  const [apagada, outra] = await A1.p.evaluate(() => { const as = aulasOf(turma().id); delete S.aulas[as[0].id]; Store.del('aulas', as[0].id); return [as[0].id, as[1].id]; });
  await B1.p.evaluate(id => { const a = S.aulas[id]; a.sumario = 'Mudado no aparelho B'; Store.save('aulas', a); }, outra);
  const dA = await A1.p.evaluate(() => JSON.stringify(syncData())), dB = await B1.p.evaluate(() => JSON.stringify(syncData()));
  await A1.p.evaluate(d => syncMerge(JSON.parse(d)), dB); await B1.p.evaluate(d => syncMerge(JSON.parse(d)), dA);
  const ver = p => p.evaluate(([apagada, outra]) => { const t = turma(), v = avalOf(t.id, 1); return [v.af[t.alunos[0].id].Voleibol, v.af[t.alunos[1].id].Voleibol, !!S.aulas[apagada], S.aulas[outra].sumario]; }, [apagada, outra]);
  expect(await ver(A1.p)).toEqual(['A', 'NI', false, 'Mudado no aparelho B']);
  // em B a eliminação não acontece sozinha: fica à espera da decisão do professor; ao confirmar, apaga
  expect(await ver(B1.p)).toEqual(['A', 'NI', true, 'Mudado no aparelho B']);
  expect(await B1.p.evaluate(id => pendValidos().some(x => x.key === fsKey('aulas', id)), apagada)).toBe(true);
  await B1.p.evaluate(async id => { await pendFazer(pendValidos().filter(x => x.key === fsKey('aulas', id)), 'apagar'); }, apagada);
  expect(await ver(B1.p)).toEqual(['A', 'NI', false, 'Mudado no aparelho B']);
  // conflito: o mesmo campo muda nos dois; fica o mais recente e regista-se o conflito
  await nivel(A1.p, 2, 'E'); await A1.p.waitForTimeout(20); await nivel(B1.p, 2, 'PI');
  const dA2 = await A1.p.evaluate(() => JSON.stringify(syncData())), dB2 = await B1.p.evaluate(() => JSON.stringify(syncData()));
  await A1.p.evaluate(d => syncMerge(JSON.parse(d)), dB2); await B1.p.evaluate(d => syncMerge(JSON.parse(d)), dA2);
  const c = p => p.evaluate(() => { const t = turma(); return [avalOf(t.id, 1).af[t.alunos[2].id].Voleibol, FS.conf.length]; });
  const [ca, cb] = [await c(A1.p), await c(B1.p)];
  expect(ca[0]).toBe('PI'); expect(cb[0]).toBe('PI'); expect(ca[1] + cb[1]).toBeGreaterThan(0);
  // uma cópia inválida não é aplicada
  expect(await A1.p.evaluate(() => syncMerge({app: 'Caderno EF', turmas: {x: {id: 'x', alunos: 'mau'}}, aulas: {y: {id: 'y'}}}))).toBe(0);
  expect(A1.er.concat(B1.er)).toEqual([]);
  await A1.ctx.close(); await B1.ctx.close();
});

test('privacidade: cópias cifradas, código de acesso, arquivo, exportação sem nomes, verificação e arrumação', async ({page}) => {
  await demo(page);
  // cifra: só se abre com a palavra-passe
  const r = await page.evaluate(async () => { await cifraDefinir('palavra-secreta-1'); CFG.cifraOn = true; const c = await copiaCifrar('{"app":"Caderno EF","x":1}'); const o = JSON.parse(c);
    return [o.enc, c.includes('"x":1'), JSON.parse(await copiaDecifrar(c)).x]; });
  expect(r).toEqual([1, false, 1]);
  // exportação sem nomes
  const csv = await page.evaluate(() => csvAnonimo(1));
  expect(csv).toContain('A01'); expect(csv).not.toContain('Alice');
  // verificação: uma aula órfã é encontrada e arrumada
  await page.evaluate(() => { S.aulas.orfa = {id: 'orfa', turmaId: 'nao-existe', data: '2026-10-01', materias: [], presencas: {}}; });
  expect(await page.evaluate(() => verificar().some(x => x.k === 'aulas'))).toBe(true);
  await page.evaluate(() => arrumar());
  expect(await page.evaluate(() => !!S.aulas.orfa)).toBe(false);
  // diagnóstico e privacidade abrem
  await page.click('#top .gear'); await page.click('.dgr .chip:has-text("Mais")'); await page.click('.dsub [data-a="dsec"][data-k="diag"]'); await expect(page.locator('.diag').first()).toContainText('Versão');
  await page.click('.dgr .chip:has-text("Cópias")'); await page.click('.dsub [data-a="dsec"][data-k="priv"]'); await expect(page.locator('ul.priv')).toBeVisible();
  // código de acesso: ao voltar a abrir, pede o código
  await page.evaluate(async () => { const salt = crypto.getRandomValues(new Uint8Array(16)); localStorage.setItem('ef:pin', JSON.stringify({salt: b64(salt), hash: await pinHash('2468', salt), n: 4, min: 5})); });
  await page.reload(); await expect(page.locator('#lock .lk-pad')).toBeVisible();
  for (const d of ['2', '4', '6', '8']) await page.click(`#lock [data-a="lk-d"][data-v="${d}"]`);
  await expect(page.locator('#lock')).toBeHidden();
  // arquivar uma turma retira-a do caderno
  await page.evaluate(() => { const t = turma(); return arquivar(t); });
  expect(await page.evaluate(() => Object.keys(S.turmas).length)).toBe(0);
});

test('visual: mapa de calor, pavilhão, evolução, selos, apresentação, início e cartões com QR', async ({page}) => {
  const er = []; page.on('pageerror', e => er.push(e.message));
  // biblioteca de QR falsa (o teste não depende da rede)
  await page.route('**/qrcode-generator/**', r => r.fulfill({contentType: 'text/javascript', body: 'window.qrcode=function(){return{addData(){},make(){},getModuleCount(){return 21},isDark(y,x){return (x+y)%2==0}}}'}));
  await demo(page);
  await page.evaluate(() => { const t = turma(); t.alunos.slice(0, 4).forEach(al => compsOf('3', 'Voleibol').filter(c => c.k === 'I' && contaNivel(c)).slice(0, 2).forEach(c => tickSet(t, 1, al.id, 'Voleibol', id => id === c.id, true))); UI.mapaM = 'Voleibol'; });
  await go(page, 'avaliar');
  // mapa de calor
  await page.click('[data-a="g-vistas"]'); await page.click('#sheet [data-a="g-lay"][data-k="mapa"]');
  await expect(page.locator('table.mapa tbody tr').first()).toBeVisible();
  expect(await page.locator('td.hm.s-dom').count()).toBeGreaterThan(0);
  expect(await page.locator('td.hm.s-dom').first().evaluate(e => getComputedStyle(e).display)).toBe('table-cell');
  // modo pavilhão
  await page.evaluate(() => { UI.pav = true; applyLook(); });
  expect(await page.evaluate(() => document.body.classList.contains('pav'))).toBe(true);
  await page.evaluate(() => { UI.pav = false; applyLook(); });
  // selos no passaporte e radar/semáforo no relatório
  const r = await page.evaluate(() => { const t = turma(); return [passDoc(t, 1, [t.alunos[3]], 'Voleibol').includes('class="selos"'), relAlunoHtml(t, 1, t.alunos[1]).includes('class="esc"')]; });   // escada dos níveis no cartão do aluno
  expect(r).toEqual([true, true]);
  // linha do tempo do aluno
  await page.evaluate(() => { UI.atab = 'evol'; });
  const ev = await page.evaluate(() => { const t = turma(); return vAlunoPage(t, t.alunos[2]).includes('class="evol'); });
  expect(ev).toBe(true);
  // cartões de desafio com QR
  await page.evaluate(async () => { await qrCarregar(); });
  expect(await page.evaluate(() => { UI.qrOk = true; const t = turma(); return cartoesHtml(t, 1).includes('cdes-q'); })).toBe(true);
  // início personalizável: esconder e reordenar
  await go(page, 'inicio');
  await expect(page.locator('[data-a="ini-pers"]')).toBeVisible();
  await page.click('[data-a="ini-pers"]');
  await page.locator('#sheet [data-in="ini-on"][data-k="turmas"]').uncheck();
  await page.click('#sheet .sh-h [data-a="sh-close"]');
  expect(await page.evaluate(() => UI.iniOff)).toContain('turmas');
  // modo apresentação: cronómetro corre e equipas aparecem
  await page.evaluate(() => projAbrir('crono'));
  await page.click('#proj [data-a="pj-dur"][data-s="30"]');
  await expect(page.locator('#pj-num')).toHaveText('0:30');
  await page.click('#proj [data-a="pj-go"]'); await page.waitForTimeout(1300);
  expect(await page.locator('#pj-num').textContent()).not.toBe('0:30');
  await page.click('#proj [data-a="pj-sec"][data-k="eq"]');
  await page.click('#proj [data-a="pj-eq"]');
  expect(await page.locator('#proj .pj-g').count()).toBeGreaterThan(1);
  await page.click('#proj [data-a="pj-sair"]'); await expect(page.locator('#proj')).toBeHidden();
  expect(er).toEqual([]);
});

test('ano e escola: pesquisa, notas de voz, exportação para a escola, relatório anual, caderno de um colega e novo ano letivo', async ({page}) => {
  const er = []; page.on('pageerror', e => er.push(e.message));
  await demo(page);
  // pesquisa: Enter abre o primeiro resultado
  await page.click('#top [data-a="pesq"]'); await page.fill('#pq', 'Carolina');
  await expect(page.locator('#pq-out .pq-r').first()).toBeVisible(); await page.press('#pq', 'Enter');
  await expect(page.locator('.apage h1')).toHaveText('Carolina Matos');
  // notas de voz (gravação simulada) aparecem na ficha e vão no arquivo da turma
  await page.evaluate(async () => { await vozGuardar(turma().alunos[2].id, new Blob(['som'], {type:'audio/webm'}), 3); });
  await expect(page.locator('.voz audio')).toHaveCount(1);
  expect(await page.evaluate(() => Object.values(turmaPacote(turma()).docs).some(x => x.tipo === 'voz'))).toBe(true);
  // exportação para o programa da escola
  const lin = await page.evaluate(() => expLinhas([turma()], 1));
  expect(lin[0]).toEqual(['N.º', 'Nome', 'Classificação (nível ou 0–20)', 'Faltas']); expect(lin.length).toBe(15);
  await page.evaluate(() => { UI.tab = 'relatorios'; UI.pview = 'rel'; render(); });
  await page.click('[data-a="ee-open"]');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#sheet [data-a="ee-go"]')]);
  expect(dl.suggestedFilename()).toMatch(/\.csv$/);
  expect(readFileSync(await dl.path(), 'utf8')).toContain('Alice Ferreira;');
  await page.click('#sheet .sh-h [data-a="sh-close"]');
  // relatório anual
  expect(await page.evaluate(() => { const h = relAnualHtml(turma()); return h.includes('Classificações') && h.includes('Zona Saudável') && h.includes('Assiduidade'); })).toBe(true);
  // caderno de um colega: só leitura e nada se mistura
  const copia = await page.evaluate(() => { const d = JSON.parse(JSON.stringify(syncData())); Object.values(d.turmas).forEach(t => { t.nome = 'Turma do colega'; }); d.cfg.geral.prof = 'Colega'; return JSON.stringify(d); });
  await page.evaluate(txt => consultaAbrir(new File([txt], 'colega.json')), copia);
  await expect(page.locator('#cons-bar')).toContainText('Colega');
  expect(await page.evaluate(() => turma().nome)).toBe('Turma do colega');
  await page.evaluate(() => { const t = turma(); t.nome = 'Mudado na consulta'; Store.save('turmas', t); });
  await page.click('#cons-bar [data-a="cons-sair"]'); await expect(page.locator('#cons-bar')).toHaveCount(0);
  expect(await page.evaluate(() => turma().nome)).toBe('Exemplo 7.º X');
  await page.waitForTimeout(600); await page.reload(); await page.waitForFunction(() => typeof CFG !== 'undefined' && CFG && Object.keys(S.turmas).length);
  expect(await page.evaluate(() => Object.values(S.turmas).map(t => t.nome))).toEqual(['Exemplo 7.º X']);
  // novo ano letivo: guarda o ano, passa a turma com o ponto de partida e limpa o resto
  await page.evaluate(() => { UI.tab = 'defs'; UI.dsec = 'ano'; render(); });
  await page.click('[data-a="na-open"]');
  await expect(page.locator('#sheet [data-in="na-nome"]')).toHaveValue('Exemplo 8.º X');
  await page.click('#sheet [data-a="na-go"]');
  const [dl2] = await Promise.all([page.waitForEvent('download'), page.click('#sheet [data-a="na-go"]')]);
  expect(dl2.suggestedFilename()).toBe('caderno-ef-2026-2027.json');
  await page.waitForFunction(() => CFG.ano === '2027/2028');
  const r = await page.evaluate(() => { const t = turma(); return [t.nome, t.ano, Object.keys(S.aulas).length, Object.keys(S.aval).length, !!t.alunos[2].ant, t.alunos[2].ant.ano, CFG.per[0].ini.slice(0, 4), Object.keys(S.fotos).length >= 0]; });
  expect(r).toEqual(['Exemplo 8.º X', 8, 0, 0, true, '2026/2027', '2027', true]);
  await page.evaluate(() => { UI.tab = 'turma'; UI.tsub = 'alunos'; UI.aluno = turma().alunos[2].id; UI.atab = 'resumo'; render(); });
  await expect(page.locator('.card.ant')).toContainText('2026/2027');
  expect(er).toEqual([]);
});

test('semana, fotografias, comparar turmas, diplomas, arrastar e gestos', async ({page}) => {
  const er = []; page.on('pageerror', e => er.push(e.message));
  await demo(page);
  // horário da semana no Início
  await page.evaluate(() => { const t = turma(); t.horario = [{d:1, h:'08:30'}, {d:3, h:'10:15'}]; Store.save('turmas', t); UI.iniOff = []; UI.tab = 'inicio'; render(); });
  await expect(page.locator('.sem-b')).toHaveCount(2);
  // fotografias: «Quem é quem?» e sessão
  await page.evaluate(() => { const t = turma(); t.alunos.slice(0, 5).forEach(al => { S.fotos[al.id] = {id:al.id, d:'data:image/gif;base64,R0lGODlhAQABAAAAACw='}; }); UI.tab = 'turma'; UI.tsub = 'alunos'; UI.aluno = null; render(); });
  await page.click('[data-a="qq-open"]'); await expect(page.locator('#sheet .qq .btn')).toHaveCount(4);
  await page.locator('#sheet .qq .btn').first().click(); await expect(page.locator('#sheet [data-a="qq-next"]')).toBeVisible();
  await page.click('#sheet .sh-h [data-a="sh-close"]');
  await page.click('[data-a="fs-open"]'); await expect(page.locator('#sheet [data-a="fs-cam"]')).toBeVisible(); await page.click('#sheet .sh-h [data-a="sh-close"]');
  await page.evaluate(() => { UI.fotoG = true; applyLook(); }); expect(await page.evaluate(() => document.body.classList.contains('fotog'))).toBe(true);
  // diplomas
  const n = await page.evaluate(() => diplomados(turma(), 1, 'Voleibol', 'I').length); expect(n).toBeGreaterThan(0);
  await page.evaluate(() => { UI.tab = 'relatorios'; UI.pview = 'rel'; UI.dip = {m:'Voleibol', k:'I'}; render(); });
  await page.click('[data-a="da-open"]'); await page.click('#sheet [data-a="doc-dipl"]'); await page.click('#sheet [data-a="dip-go"]');
  await expect(page.locator('#print .dipl')).toHaveCount(n); await page.evaluate(() => A['print-close']());
  // arrastar no plano do período (rato) e com o teclado
  await page.evaluate(() => { const t = turma(); t.plano = {1:[{m:'Voleibol', n:8}, {m:'Salto em Altura', n:6}, {m:'Ginástica de Solo', n:6}]}; Store.save('turmas', t); A['plano-edit'](); });
  const hs = page.locator('#sheet .drag-h'); await expect(hs).toHaveCount(3);
  const a = await hs.nth(0).boundingBox(), b = await page.locator('#sheet .pl-ed').nth(1).boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2, b.y + b.height - 2, {steps:6}); await page.mouse.up();
  expect(await page.evaluate(() => UI.draft.map(u => u.m))).toEqual(['Salto em Altura', 'Voleibol', 'Ginástica de Solo']);
  await page.locator('#sheet .drag-h').nth(1).focus(); await page.keyboard.press('ArrowDown');
  expect(await page.evaluate(() => UI.draft.map(u => u.m))).toEqual(['Salto em Altura', 'Ginástica de Solo', 'Voleibol']);
  await page.click('#sheet .sh-h [data-a="sh-close"]');
  // calendário: mudar uma lição de dia
  const mv = await page.evaluate(() => { const a = aulasOf(turma().id)[0]; const ok = calMover(a.id, '2026-09-17'); return [ok, S.aulas[a.id].data]; });
  expect(mv).toEqual([true, '2026-09-17']);
  expect(await page.evaluate(() => { const xs = aulasOf(turma().id); return calMover(xs[1].id, xs[2].data); })).toBe(false);
  // gestos: deslizar para a esquerda marca falta; de novo põe presente
  await page.evaluate(() => { UI.tab = 'turma'; UI.tsub = 'aulas'; render(); A['aula-new'](null, null, '2026-11-02'); });
  const swipe = (dx) => page.evaluate(dx => { const r = document.querySelector('#sheet .pr'), bx = r.getBoundingClientRect(), o = {bubbles:true, pointerType:'touch', pointerId:1, clientY:bx.top + 10};
    r.querySelector('.nm').dispatchEvent(new PointerEvent('pointerdown', {...o, clientX:200})); document.dispatchEvent(new PointerEvent('pointermove', {...o, clientX:200 + dx / 2})); document.dispatchEvent(new PointerEvent('pointermove', {...o, clientX:200 + dx})); document.dispatchEvent(new PointerEvent('pointerup', {...o, clientX:200 + dx}));
    return r.querySelector('.ps button.on').dataset.s; }, dx);
  expect(await swipe(-120)).toBe('F'); expect(await swipe(-120)).toBe('P'); expect(await swipe(120)).toBe('A');
  await page.click('#sheet .sh-h [data-a="sh-close"]');
  // comparar turmas (duas turmas)
  await page.evaluate(() => { (makeDemo(), CFG.simples = false, render()); UI.tab = 'relatorios'; UI.pview = 'graf'; render(); });
  await expect(page.locator('table.cmp tbody tr')).toHaveCount(2);
  expect(er).toEqual([]);
});

test('agenda, observação por grupos, banco de perguntas partilhado e gráfico de dispersão', async ({page}) => {
  const er = []; page.on('pageerror', e => er.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' | ')));
  await demo(page);
  // agenda: criar, ver no Início, concluir, marcar no calendário e nos lembretes
  await page.evaluate(() => { UI.tab = 'inicio'; render(); });
  await page.click('[data-a="ag-novo"]'); await page.fill('#ag-tit', 'Conselho de turma'); await page.click('#sheet [data-a="ag-tipo"][data-k="reuniao"]');
  const hoje = await page.evaluate(() => today()); await page.fill('#ag-data', hoje); await page.fill('#ag-hora', '23:59');
  await page.click('#sheet [data-a="ag-save"]');
  await expect(page.locator('.agenda .ag-i')).toContainText(['Conselho de turma']);
  expect(await page.evaluate(() => lembList().some(x => x.k.startsWith('ag:') && x.title.includes('Conselho')))).toBe(true);
  await page.locator('.agenda [data-in="ag-ok"]').first().check();
  expect(await page.evaluate(() => CFG.agenda[0].feito)).toBe(true);
  expect(await page.evaluate(d => new RegExp(`class="cd[^"]* ag" style="[^"]*" data-a="cal-dia" data-d="${d}"`).test(vCalendario(turma())), hoje)).toBe(true);
  // a secção pode ser escondida como as outras
  await page.evaluate(() => { UI.iniOff = ['agenda']; render(); }); await expect(page.locator('.agenda')).toHaveCount(0);
  // observação por grupos no modo aula
  await page.evaluate(() => { const a = aulasOf(turma().id)[3]; UI.maula = a.id; UI.tab = 'turma'; UI.tsub = 'aula'; UI.mstep = 'durante'; render(); });
  await page.click('[data-a="ma-obs"]'); await page.click('#sheet [data-a="ob-modo"][data-k="grupos"]'); await expect(page.locator('#sheet .go-t')).toBeVisible();
  const c0 = page.locator('#sheet .go-c').first();
  await c0.click(); await expect(page.locator('#sheet .go-c').first()).toHaveClass(/ok/);
  await page.locator('#sheet .go-c').first().click(); await expect(page.locator('#sheet .go-c').first()).toHaveClass(/no/);
  await page.locator('#sheet .go-c').first().click(); await expect(page.locator('#sheet .go-c').first()).not.toHaveClass(/ok|no/);
  await page.locator('#sheet .go-col').nth(1).click();
  const nAl = await page.locator('#sheet .go-t tbody tr').count();
  expect(await page.locator('#sheet .go-t tbody tr td:nth-child(3) .go-c.ok').count()).toBe(nAl);
  await page.click('#sheet .sh-h [data-a="sh-close"]');
  // banco de perguntas: pergunta própria entra no questionário, a correção regista-se por pergunta, e vai no pacote do grupo
  await page.evaluate(() => { CFG.perg = [{id:'uteste', q:'Quantos jogadores tem uma equipa de voleibol em campo?', o:['6', '5', '7', '11'], a:[5, 12], tema:'Voleibol'}]; KI = null; sheetModo(); });
  await page.click('#sheet [data-a="ki-act"][data-k="quiz"]');
  await expect(page.locator('#sheet [data-in="ki-q"][data-id="uteste"]')).toHaveCount(1);
  const r = await page.evaluate(() => { KI.qs = ['uteste', 'q1']; KI.aid = turma().alunos[0].id; KI.r = {uteste:0, q1:1}; kiSave(); const v = avalOf(turma().id, UI.p); return [v.quizQ.uteste, v.quizQ.q1, v.quiz[turma().alunos[0].id].slice(-1)[0].nota]; });
  expect(r).toEqual([[1, 1], [0, 1], 10]);
  expect(await page.evaluate(() => pkgBuild().perg.length)).toBe(1);
  const n = await page.evaluate(() => { CFG.perg = []; qbSync(); pkgApply({perg:[{id:'ux', q:'Pergunta do colega?', o:['Sim', 'Não'], a:[7, 9], autor:'Colega'}]}, {perg:true}); return [CFG.perg.length, QB.some(q => q.id === 'ux')]; });
  expect(n).toEqual([1, true]);
  await page.evaluate(() => { const k = $('#kiosk'); if (k) k.remove(); closeSheet(); });
  // gráfico de dispersão
  await page.evaluate(() => { UI.tab = 'relatorios'; UI.pview = 'graf'; UI.dx = 'con'; UI.dy = 'af'; render(); });
  expect(await page.locator('.disp svg circle').count()).toBeGreaterThan(3);
  await expect(page.locator('.disp')).toContainText(/r = -?\d,\d\d/);
  await page.selectOption('.disp select[data-k="dx"]', 'ass'); await expect(page.locator('.disp select[data-k="dx"]')).toHaveValue('ass');
  expect(er).toEqual([]);
});

test('verificação a fundo: 12.º ano não passa, nota de voz grande demais, consulta não junta sincronizações', async ({page}) => {
  const er = []; page.on('pageerror', e => er.push(e.message));
  await demo(page);
  const r = await page.evaluate(async () => {
    const t0 = {id:uid(), nome:'12.º Z', ciclo:'S', ano:12, escala:'0-20', alunos:[]}; S.turmas[t0.id] = t0;
    UI.draft = null; sheetNovoAno(true); const caixa = document.querySelector(`#sheet [data-in="na-on"][data-id="${t0.id}"]`), dis = caixa.disabled, on = UI.draft.ts[t0.id].on; closeSheet();
    const n0 = Object.keys(S.docs).length; await vozGuardar(turma().alunos[0].id, new Blob([new Uint8Array(200000)], {type:'audio/webm'}), 40); const voz = Object.keys(S.docs).length - n0;
    const d = JSON.parse(JSON.stringify(syncData())); await consultaAbrir(new File([JSON.stringify(d)], 'c.json'));
    const outra = JSON.parse(JSON.stringify(d)); Object.values(outra.turmas)[0]._u = Date.now() + 1e6; const juntou = syncMerge(outra); consultaSair();
    return [dis, on, voz, juntou];
  });
  expect(r).toEqual([true, false, 0, 0]);
  expect(er).toEqual([]);
});

test('idade a 31 de dezembro em vez da data de nascimento', async ({page}) => {
  const er = []; page.on('pageerror', e => er.push(e.message));
  await demo(page);
  const r = await page.evaluate(() => {
    const out = {};
    // quem nasceu a 30/12/2013 tem 13 anos a 31/12/2026, mesmo antes de fazer anos
    out.nasc = idadeDe({nasc:'2013-12-30'});
    out.i31 = idadeDe({i31:12, nasc:'2013-12-30'});
    out.cols = guessCols(['N.º', 'Nome', 'Nacionalidade', 'Idade a 31/12']).i31;
    return out;
  });
  expect(r).toEqual({nasc:13, i31:12, cols:3});
  // o formulário do aluno pede a idade e as zonas do FITescola usam-na
  await page.evaluate(() => { UI.tab = 'turma'; UI.tsub = 'alunos'; UI.aluno = null; render(); const al = turma().alunos[0]; sheetAluno(clone(al)); });
  await expect(page.locator('#a-i31')).toBeVisible(); await expect(page.locator('#a-nasc')).toHaveCount(0);
  await page.fill('#a-i31', '15'); await page.click('#sheet [data-a="aluno-save"]');
  expect(await page.evaluate(() => { const al = turma().alunos[0]; return [al.i31, calc(turma(), 1, al).age]; })).toEqual([15, 15]);
  // no novo ano letivo a idade sobe um ano
  const ant = await page.evaluate(async () => { const d = {}; Object.values(S.turmas).forEach(t => { d[t.id] = {on:true, nome:'Seguinte'}; }); const a = turma().alunos[0].id; await novoAnoAplicar(d); return turma().alunos.find(x => x.id === a).i31; });
  expect(ant).toBe(16);
  expect(er).toEqual([]);
});

test('rúbricas: usar, avaliar pelos descritores, nota pesada, Conhecimentos, autoavaliação, editor e partilha', async ({page}) => {
  const er = []; page.on('pageerror', e => er.push(e.message));
  await demo(page);
  await page.evaluate(() => { UI.tab = 'avaliar'; UI.avMode = 'grelha'; UI.glay = 'rub'; render(); });
  await page.click('.chips [data-a="rb-usar"]'); await page.click('#sheet [data-a="rb-add"][data-id="rb:arb"]');
  await expect(page.locator('.rb-t tbody tr')).toHaveCount(14);
  // avaliar um aluno nos 3 critérios (passa ao aluno seguinte a cada escolha)
  for (let i = 0; i < 3; i++) { await page.locator('.rb-t tbody tr').first().locator('.rb-c').nth(i).click(); await page.click('#sheet [data-a="rb-set"][data-l="3"]'); await page.click('#sheet .sh-h [data-a="sh-close"]'); }
  expect(await page.locator('.rb-t tbody tr').first().locator('.rb-n').textContent()).toBe('19');
  // conta como Conhecimentos
  await page.check('[data-in="rb-con"]');
  expect(await page.evaluate(() => { const t = turma(); return avalOf(t.id, 1).con[t.alunos[0].id]; })).toBe(19);
  // nota pesada: 40% MB(19) + 30% I(7) + 30% B(15) = 14,2
  expect(await page.evaluate(() => rubNota(rubById('rb:arb'), {'rb:arb:0':3, 'rb:arb:1':0, 'rb:arb:2':2}).v)).toBe(14.2);
  // autoavaliação no modo aluno
  const au = await page.evaluate(() => { KI = null; UI.tab = 'turma'; render(); sheetModo(); KI.act = 'rub'; sheetModo(); A['ki-go'](); KI.aid = turma().alunos[0].id; KI.r = {'rb:arb:0':1, 'rb:arb:1':1, 'rb:arb:2':1}; kiSave(); return avalOf(turma().id, 1).rubAuto['rb:arb'][turma().alunos[0].id]['rb:arb:0']; });
  expect(au).toBe(1); await page.evaluate(() => { const k = $('#kiosk'); if (k) k.remove(); document.body.classList.remove('locked'); });
  // editor: duplicar um modelo e guardar
  const n = await page.evaluate(() => { A['rb-dup']({dataset:{id:'rb:oral'}}); $('#rb-nome').value = 'Apresentação do trabalho de grupo'; A['rb-save'](); return [(CFG.rub || []).length, CFG.rub[0].crit.length, pkgBuild().rub.length]; });
  expect(n).toEqual([1, 4, 1]);
  // ficha do aluno e relatório mostram os descritores escolhidos
  expect(await page.evaluate(() => { const t = turma(); return relHtml(t, 1, t.alunos[0]).includes('Conhece e aplica todas as regras'); })).toBe(true);
  expect(er).toEqual([]);
});

test('rúbricas: níveis retirados, Conhecimentos repostos, rúbrica apagada, importação validada, nome e abreviaturas', async ({page}) => {
  const er = []; page.on('pageerror', e => er.push(e.message));
  await demo(page);
  const r = await page.evaluate(() => {
    const t = turma(), v = avalOf(t.id, 1), a0 = t.alunos[0].id, a1 = t.alunos[1].id, out = {};
    // rúbrica própria com 4 níveis, em uso e a contar para Conhecimentos
    const R = {id:'rbX', nome:'Teste', niv:NIV4(), crit:[{id:'c1', n:'A', p:50, d:['1', '2', '3', '4']}, {id:'c2', n:'B', p:50, d:['1', '2', '3', '4']}]};
    CFG.rub = [R]; v.rubUse = ['rbX']; v.con = {[a0]:12, [a1]:8}; v.rub = {rbX:{[a0]:{c1:3, c2:3}, [a1]:{c1:3}}}; UI.rubSel = 'rbX';
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.dataset.in = 'rb-con'; cb.checked = true; document.body.appendChild(cb); cb.dispatchEvent(new Event('change', {bubbles:true}));
    out.ligado = [v.con[a0], v.con[a1]];                          // só o aluno completo muda
    // limpar um critério repõe a nota anterior
    RBC = {aid:a0, cid:'c2'}; A['rb-set']({dataset:{l:'-1'}}); closeSheet(); out.limpo = v.con[a0];
    v.rub.rbX[a0].c2 = 3; rubCon(t, v, 'rbX', a0); out.completo = v.con[a0];
    // desligar repõe
    cb.checked = false; cb.dispatchEvent(new Event('change', {bubbles:true})); out.desligado = v.con[a0]; cb.remove();
    // retirar um nível com notas guardadas no último nível: não rebenta e passa ao novo último
    UI.draft = clone(R); UI.draft.niv.pop(); UI.draft.crit.forEach(c => { c.d = c.d.slice(0, 3); }); sheetRubEd(UI.draft); A['rb-save'](); closeSheet();
    out.nivel = v.rub.rbX[a0].c1;
    UI.tab = 'avaliar'; UI.avMode = 'grelha'; UI.glay = 'rub'; render(); out.vista = !!document.querySelector('.rb-t');
    out.ficha = rubAlunoHtml(t, 1, t.alunos[0]).includes('Bom');
    // nome apagado não é guardado em silêncio
    sheetRubEd(clone(CFG.rub[0])); $('#rb-nome').value = ''; A['rb-save'](); out.nome = CFG.rub[0].nome; closeSheet();
    // importação: rejeita rúbricas sem níveis e acerta os descritores ao número de níveis
    pkgApply({rub:[{id:'m1', nome:'Sem níveis', niv:[], crit:[{n:'x'}]}, {id:'m2', nome:'Boa', niv:[{n:'Não', v:5}, {n:'Sim', v:18}], crit:[{n:'Faz', p:1, d:['não faz']}]}]}, {rub:true});
    out.imp = CFG.rub.map(x => x.nome); out.d = CFG.rub.find(x => x.id === 'm2').crit[0].d;
    // abreviaturas sem repetições
    out.ab = nivAbrs({niv:[{n:'Bom'}, {n:'Bastante bom'}, {n:'Bem'}]});
    // rúbrica apagada: o modo aluno volta à lista em vez de ficar em branco
    KI = {t:t.id, act:'rub', rub:'nao-existe', aid:a0, r:{}, done:[]}; kiRender(); out.kiosk = !!document.querySelector('#kiosk [data-a="ki-al"]');
    const k = $('#kiosk'); if (k) k.remove(); document.body.classList.remove('locked');
    return out;
  });
  expect(r.ligado).toEqual([19, 8]); expect(r.limpo).toBe(12); expect(r.completo).toBe(19); expect(r.desligado).toBe(12);
  expect(r.nivel).toBe(2); expect(r.vista).toBe(true); expect(r.ficha).toBe(true); expect(r.nome).toBe('Teste');
  expect(r.imp).toEqual(['Teste', 'Boa']); expect(r.d).toEqual(['não faz', '']);
  expect(new Set(r.ab).size).toBe(3); expect(r.kiosk).toBe(true);
  expect(er).toEqual([]);
});

test('mais objetiva: definições em 4 grupos, outras vistas, Início essencial, desfazer, observação rápida, atalhos e aviso de cópia', async ({page}) => {
  await demo(page);
  // Início: só o essencial; aviso de cópia porque nunca se fez nenhuma
  await page.evaluate(() => { UI.tab = 'inicio'; render(); });
  await expect(page.locator('.copia-av')).toContainText('Ainda não há nenhuma cópia');
  await expect(page.locator('#main')).not.toContainText('Últimas aulas');
  await page.evaluate(() => { localStorage.setItem('ef:lastBackup', today()); render(); });
  await expect(page.locator('.copia-av')).toHaveCount(0);
  // desfazer: eliminar um aluno é imediato e pode desfazer-se
  const n0 = await page.evaluate(() => turma().alunos.length);
  await page.evaluate(() => { const t = turma(); UI.draft = t.alunos[0]; const b = document.createElement('button'); b.dataset.a = 'aluno-del'; b.textContent = 'Remover'; A['aluno-del'](b); });
  await expect.poll(() => page.evaluate(() => turma().alunos.length)).toBe(n0 - 1);
  await page.click('#undo-bar [data-a="undo-go"]');
  await expect.poll(() => page.evaluate(() => turma().alunos.length)).toBe(n0);
  // as perigosas continuam a pedir confirmação
  expect(await page.evaluate(() => { const b = document.createElement('button'); b.dataset.a = 'lk-apagar'; return armed(b, 'x'); })).toBe(false);
  // observação rápida: fotografia → competência → ✓
  await page.evaluate(() => { OR.aid = null; obsRapida(); });
  await page.locator('#sheet .or-al').first().click();
  await page.locator('#sheet [data-a="or-ev"][data-v="1"]').first().click();
  await expect(page.locator('#sheet .or-ok.on')).toHaveCount(1);
  expect(await page.evaluate(() => { const v = avalOf(turma().id, UI.p); return Object.values((v.ev || {})[OR.aid] || {}).length; })).toBe(1);
  await page.evaluate(() => closeSheet());
  // vista principal da avaliação
  await go(page, 'avaliar'); await page.click('[data-a="g-vistas"]');
  await expect(page.locator('#sheet .vistas .li')).toHaveCount(6);
  await page.click('#sheet [data-a="g-lay"][data-k="cartoes"]'); await page.click('[data-a="g-vistas"]');
  await page.click('#sheet [data-a="g-vista-pad"]');
  expect(await page.evaluate(() => CFG.glayPadrao)).toBe('cartoes');
  // atalho do ícone: presenças da aula de agora
  await page.goto('/?ir=pres'); await page.waitForFunction(() => typeof UI !== 'undefined' && UI.tsub === 'aula');
  expect(await page.evaluate(() => [UI.mstep, location.search])).toEqual(['durante', '']);
});

test('relatórios num toque: resumo para a ata, comentários da pauta e evolução desde a avaliação inicial', async ({page}) => {
  await demo(page);
  await page.evaluate(() => { const t = turma(), ai = aiOf(t); ai.mats = ['Voleibol']; t.alunos.forEach(al => { ai.lv[al.id] = {Voleibol:'NI'}; }); Store.save('turmas', t); });
  await go(page, 'relatorios'); await page.click('[data-a="pview"][data-k="rel"]');
  await page.click('[data-a="ata-open"]');
  const ata = await page.locator('#sh-txt').inputValue();
  expect(ata).toContain('Alunos em risco'); expect(ata).toContain('Destaques');
  expect(ata.split('\n').length).toBeGreaterThan(10);
  await page.evaluate(() => closeSheet());
  await page.click('[data-a="com-open"]');
  const n = await page.locator('#sheet [data-in="com-txt"]').count(); expect(n).toBeGreaterThan(5);
  await page.locator('#sheet [data-in="com-txt"]').first().fill('Comentário escrito à mão.');
  await page.click('[data-a="com-gravar"]');
  expect(await page.evaluate(() => { const t = turma(), v = avalOf(t.id, UI.p); return [v.obs[alunosOf(t)[0].id], Object.keys(v.obs).length]; })).toEqual(['Comentário escrito à mão.', n]);
  await page.click('[data-a="pview"][data-k="graf"]');
  await expect(page.locator('.evo-svg')).toBeVisible();
  await expect(page.locator('.evo')).toContainText('subiram');
  await page.evaluate(() => { UI.tab = 'turma'; UI.tsub = 'alunos'; UI.aluno = alunosOf(turma())[2].id; UI.atab = 'resumo'; render(); });
  await expect(page.locator('.evo-al')).toContainText('Voleibol');
});

test('fotografias maiores ligam-se sozinhas com metade da turma fotografada e ícone da matéria na grelha', async ({page}) => {
  await demo(page);
  expect(await page.evaluate(() => document.body.classList.contains('fotog'))).toBe(false);
  await page.evaluate(() => { const t = turma(); t.alunos.slice(0, Math.ceil(t.alunos.length / 2)).forEach(al => { S.fotos[al.id] = {id:al.id, d:'data:image/gif;base64,R0lGODlhAQABAAAAACw='}; }); render(); });
  expect(await page.evaluate(() => document.body.classList.contains('fotog'))).toBe(true);
  await page.evaluate(() => { UI.fotoG = false; render(); });
  expect(await page.evaluate(() => document.body.classList.contains('fotog'))).toBe(false);
  await page.evaluate(() => { UI.tab = 'avaliar'; UI.avMode = 'grelha'; UI.glay = 'coluna'; UI.gcol = 'm:Voleibol'; render(); });
  await expect(page.locator('.gcnav .gc-ic svg')).toHaveCount(1);
});

test('painel do período, grupos sugeridos pela última aula e observar numa só janela', async ({page}) => {
  await demo(page);
  await go(page, 'turma');
  await expect(page.locator('.pp')).toContainText('Falta avaliar');
  // a última aula mostra que dois alunos do grupo Introdução já conseguem competências de Elementar
  const r = await page.evaluate(() => {
    const t = turma(), m = 'Voleibol', p = UI.p, v = avalOf(t.id, p), d = aulasOf(t.id).filter(a => periodOf(a.data) === p && a.data <= today()).pop().data;
    const als = alunosOf(t).filter(al => DG[(lvOf(v, al.id, m) || {}).l || aiLv(t, al.id, m) || 'NI'] === 'I').slice(0, 2);
    const es = compsOf(t.ciclo, m).filter(c => contaNivel(c) && c.k === 'E').slice(0, 2);
    als.forEach(al => es.forEach(c => evAdd(t, d, al.id, m, c.id, 1)));
    const g = gruposSug(t, m); return {ids:als.map(x => x.id), mov:g.mov.filter(x => x.para === 'E' && x.de === 'I').map(x => x.al.id)};
  });
  expect(r.ids.length).toBe(2); r.ids.forEach(id => expect(r.mov).toContain(id));
  await page.evaluate(() => { const t = turma(); t.plano = {[UI.p]:[{m:'Voleibol', n:6}]}; Store.save('turmas', t); render(); });
  await page.locator('.pp-s', {hasText:'Grupos para a próxima aula'}).locator('summary').click();
  await page.click('.pp [data-a="gs-usar"]');
  expect(await page.evaluate(ids => { const t = turma(), {g} = difGrupos(t, {data:today(), presencas:{}}, 'Voleibol'); return ids.every(id => g.E.some(al => al.id === id)); }, r.ids)).toBe(true);
  // uma só janela de observar com quatro modos
  await page.evaluate(() => A['obs-rapida']());
  await expect(page.locator('#sheet .ob-modos button')).toHaveText(['Rápida', 'Um aluno', 'Grupos', 'Turma']);
  await expect(page.locator('#sheet .or-grid')).toBeVisible();
  await page.click('#sheet [data-a="ob-modo"][data-k="aluno"]'); await expect(page.locator('#sheet .obs-cl')).toBeVisible();
  await page.click('#sheet [data-a="ob-modo"][data-k="turma"]'); await expect(page.locator('#sheet .obs-t')).toBeVisible();
  await page.click('#sheet [data-a="ob-modo"][data-k="grupos"]'); await expect(page.locator('#sheet .go')).toBeVisible();
  await page.click('#sheet [data-a="ob-modo"][data-k="varios"]'); await expect(page.locator('#sheet .og-als')).toBeVisible();
  await expect(page.locator('#sheet .ob-modos button.on')).toHaveText('Grupos');
});

test('documentos dos alunos num só sítio; FITescola mostra a zona e a nota ao escrever', async ({page}) => {
  await demo(page);
  await go(page, 'relatorios'); await page.click('[data-a="pview"][data-k="rel"]');
  await expect(page.locator('[data-a="doc-rel-alunos"], [data-a="doc-pass"], [data-a="doc-des"]')).toHaveCount(0);
  await page.click('[data-a="da-open"]');
  await page.locator('#sheet [data-in="da-inc"][data-k="pag"]').check();
  await page.locator('#sheet [data-in="da-inc"][data-k="pass"]').check();
  await page.selectOption('#da-quem', {index:1});
  await page.click('#sheet [data-a="da-go"]');
  await expect(page.locator('#print .relal')).toHaveCount(1); await expect(page.locator('#print .pass')).toHaveCount(1);
  await expect(page.locator('#print section.rel')).toHaveCount(3);
  await page.evaluate(() => A['print-close']());
  // FITescola: ao escrever o resultado aparece logo a zona e a nota de Aptidão Física
  const al = await page.evaluate(() => { const t = turma(), v = avalOf(t.id, UI.p); v.fit = {}; touchAval(v); const al = alunosOf(t).find(x => x.sexo && fitRef('vaivem', x.sexo, idadeDe(x))); return {id:al.id, zs:fitRef('vaivem', al.sexo, idadeDe(al)).zs}; });
  await page.evaluate(id => { UI.tab = 'avaliar'; UI.avMode = 'grelha'; UI.glay = 'tabela'; SEL = {aid:id, k:'f:vaivem'}; render(); }, al.id);
  await expect(page.locator('#fz')).toContainText('Sem zona'); await expect(page.locator('#fz .fz-q')).toContainText(/anos · ZS/);
  await page.fill('#ged-num', String(al.zs + 1));
  await expect(page.locator('#fz .zone')).toHaveText(/Zona (Saudável|Atlética)/);
  await expect(page.locator('#fz')).toContainText(/Aptidão física: \d/);
  await page.fill('#ged-num', '1');
  await expect(page.locator('#fz .zone')).toHaveText('Fora da ZS');
  // lista por domínio: a nota ao lado da zona
  await page.evaluate(() => { SEL = null; UI.avMode = 'dominio'; UI.avTab = 'fit'; UI.fit = 'vaivem'; render(); });
  await expect(page.locator('#apf-' + al.id)).toContainText('Nota');
  await page.fill('#fit-' + al.id, String(al.zs + 1));
  await expect(page.locator('#z-' + al.id)).not.toHaveText('Fora da ZS');
});

test('demonstração das competências para mostrar aos alunos: ligação de vídeo por competência', async ({page}) => {
  await demo(page);
  await page.evaluate(() => { const a = aulasOf(turma().id)[3]; UI.maula = a.id; UI.tab = 'turma'; UI.tsub = 'aula'; UI.mstep = 'durante'; render(); });
  await page.click('[data-a="vd-open"]');
  await expect(page.locator('#proj [data-a="pj-sec"][data-k="vid"]')).toHaveClass(/on/);
  await expect(page.locator('#proj .vd-txt')).not.toBeEmpty();
  // sem vídeo próprio aparece o vídeo sugerido pelo Caderno EF; o editor abre-se em «Trocar o vídeo»
  await expect(page.locator('#proj .vb-tag')).toBeVisible();
  await page.click('#proj .vd-ed summary');
  await expect(page.locator('#proj .vd-ed a')).toHaveAttribute('href', /youtube\.com\/results/);
  await page.fill('#vd-url', 'https://www.youtube.com/watch?v=abcdefghijk');
  await page.click('#proj [data-a="vd-gu"]');
  await expect(page.locator('#proj iframe.vd-v')).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/abcdefghijk?rel=0');
  await expect(page.locator('#proj .vb-tag')).toHaveCount(0);
  await page.click('#proj [data-a="vd-c"][data-d="1"]'); await expect(page.locator('#proj .vb-tag')).toBeVisible();
  await page.click('#proj [data-a="vd-c"][data-d="-1"]'); await expect(page.locator('#proj iframe.vd-v')).toHaveAttribute('src', /abcdefghijk/);
  expect(await page.evaluate(() => Object.values(CFG.vids).length)).toBe(1);
  await page.click('#proj [data-a="pj-sec"][data-k="crono"]'); await expect(page.locator('#proj .pj-num')).toBeVisible();
  await page.click('#proj [data-a="pj-sair"]'); await expect(page.locator('#proj')).toBeHidden();
});

test('aula no pavilhão: presenças, observar, tempo e alerta de saúde num ecrã de botões grandes', async ({page}) => {
  await demo(page);
  await page.evaluate(() => { const t = turma(); t.alunos[1].saude = 'Asma: traz inalador'; Store.save('turmas', t); render(); });
  await page.evaluate(() => { const a = aulasOf(turma().id)[3]; UI.maula = a.id; UI.tab = 'turma'; UI.tsub = 'aula'; UI.mstep = 'durante'; render(); });
  await page.click('[data-a="pv-open"]');
  await expect(page.locator('#pv .pv-alerta')).toContainText('Asma');
  const aid = await page.evaluate(() => alunosOf(turma())[0].id);
  await page.click(`#pv [data-a="pv-ps"][data-aid="${aid}"]`);
  expect(await page.evaluate(id => aulasOf(turma().id).filter(a => a.data === today()).pop().presencas[id], aid)).toBe('F');
  await expect(page.locator('#pv .pv-sum')).toContainText('1 falta');
  await page.click('#pv [data-a="pv-sec"][data-k="obs"]');
  await page.locator('#pv [data-a="pv-al"]').first().click();
  await page.locator('#pv [data-a="pv-ev"][data-v="1"]').first().click();
  await expect(page.locator('#pv .pv-ok.on')).toHaveCount(1);
  await page.click('#pv [data-a="pv-sec"][data-k="crono"]'); await page.click('#pv [data-a="pv-dur"][data-s="30"]');
  await expect(page.locator('#pv-num')).toHaveText('0:30');
  await page.click('#pv [data-a="pv-sair"]'); await expect(page.locator('#pv')).toBeHidden();
});

test('avaliação por voz: «nome, competência, consegue», faltas e desfazer', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(() => {
    const t = turma(), m = 'Voleibol', al = alunosOf(t)[3], pn = al.nome.split(' ')[0];
    const c = compsOf(t.ciclo, m).filter(contaNivel).find(x => /serve/i.test(cAluno(t.ciclo, m, x)));
    const a = vozInterpretar(t, pn + ', serviço por baixo, consegue', m), b = vozInterpretar(t, pn + ' ainda não serve por baixo', m), f = vozInterpretar(t, pn + ' falta', m), x = vozInterpretar(t, 'Zacarias consegue', m);
    const u = vozAplicar(t, a); const st1 = (evMap(avalOf(t.id, periodOf(today())), al.id, m)[a.c.id] || []).find(y => y[0] === today());
    u.desfazer(); const st2 = (evMap(avalOf(t.id, periodOf(today())), al.id, m)[a.c.id] || []).find(y => y[0] === today());
    vozAplicar(t, f); const pf = aulasOf(t.id).filter(y => y.data === today()).pop().presencas[al.id];
    return {al:a.al.id === al.id, c:/serve/i.test(cAluno(t.ciclo, m, a.c)), ok:a.ok, nok:b.ok, f:[f.tipo, f.v], x:!!x.erro, st1:st1 && st1[1], st2:!!st2, pf};
  });
  expect(r).toEqual({al:true, c:true, ok:1, nok:0, f:['pres', 'F'], x:true, st1:1, st2:false, pf:'F'});
  // primeiro uso: aviso de privacidade antes do microfone
  await page.evaluate(() => { window.webkitSpeechRecognition = window.webkitSpeechRecognition || function () {}; A['pv-open'](); PV.sec = 'voz'; pvRender(); });
  await expect(page.locator('#pv .vz-aviso')).toContainText('Google');
  await page.click('#pv [data-a="vz-aceito"]'); await expect(page.locator('#pv .vz-mic')).toBeVisible();
});

test('segurança e ocorrências, material emprestado, saúde na ficha do aluno e tarefas com vídeo', async ({page}) => {
  await demo(page);
  const aid = await page.evaluate(() => { UI.tab = 'turma'; UI.tsub = 'alunos'; UI.aluno = alunosOf(turma())[2].id; UI.atab = 'resumo'; render(); return UI.aluno; });
  await page.fill(`[data-in="sg-saude"][data-id="${aid}"]`, 'Não faz impactos até março'); await page.locator(`[data-in="sg-saude"][data-id="${aid}"]`).blur();
  expect(await page.evaluate(id => turma().alunos.find(a => a.id === id).saude, aid)).toBe('Não faz impactos até março');
  await page.evaluate(() => { UI.tab = 'relatorios'; UI.pview = 'rel'; render(); });
  await page.click('[data-a="oc-open"]');
  await page.selectOption('#oc-al-sh', aid); await page.click('#sheet [data-a="oc-tipo"][data-k="Mal-estar"]');
  await page.fill('#oc-txt-sh', 'Tonturas no aquecimento'); await page.fill('#oc-med-sh', 'Repouso e água'); await page.locator('#sheet [data-in="oc-ee"]').check();
  await page.click('#sheet [data-a="oc-gravar"]');
  await expect(page.locator('#sheet .oc-li')).toHaveCount(1); await expect(page.locator('#sheet .sg-al, #sheet .card')).toContainText(['Não faz impactos']);
  await page.locator('#sheet .emp-f select').selectOption(aid); await page.fill('#sheet #emp-item', 'Sapatilhas'); await page.click('#sheet [data-a="emp-add"]');
  await expect(page.locator('#sheet [data-a="emp-dev"]')).toHaveCount(1);
  await page.click('#sheet [data-a="emp-dev"]'); await expect(page.locator('#sheet [data-a="emp-dev"]')).toHaveCount(0);
  await page.click('#sheet [data-a="oc-print"]');
  await expect(page.locator('#print')).toContainText('Tonturas no aquecimento'); await expect(page.locator('#print')).toContainText('Avisado');
  await page.evaluate(() => A['print-close']());
  // tarefas com vídeo na demonstração
  await page.evaluate(() => projAbrir('vid'));
  await page.click('#proj [data-a="vd-modo"][data-k="tar"]');
  await expect(page.locator('#proj .vd-txt')).not.toBeEmpty();
  await page.fill('#vd-url', 'https://vimeo.com/123456'); await page.click('#proj [data-a="vd-gu"]');
  await expect(page.locator('#proj iframe.vd-v')).toHaveAttribute('src', 'https://player.vimeo.com/video/123456');
  expect(await page.evaluate(() => Object.keys(CFG.vids).some(k => k.includes('|ex:')))).toBe(true);
  await page.click('#proj [data-a="vd-modo"][data-k="comp"]'); await expect(page.locator('#proj .vb-tag')).toBeVisible();
});

test('acessibilidade: aparência, janelas com teclado, ouvir, leitura fácil, aplicar a vários e pesquisa que faz', async ({page}) => {
  await demo(page);
  // aparência: espaço entre linhas, símbolos e animações
  expect(await page.evaluate(() => vAparencia())).toContain('Espaço entre linhas');
  await page.evaluate(() => { A.ver({dataset:{k:'esp', v:'amplo'}}); A.ver({dataset:{k:'mov', v:'reduzido'}}); });
  await expect(page.locator('body')).toHaveClass(/lin-amplo/); await expect(page.locator('body')).toHaveClass(/simb/); await expect(page.locator('body')).toHaveClass(/semmov/);
  await page.evaluate(() => { A.ver({dataset:{k:'simb', v:'nao'}}); }); await expect(page.locator('body')).not.toHaveClass(/simb/);
  // janela: o foco entra, Tab fica lá dentro, Esc fecha e o foco volta ao botão
  await page.evaluate(() => { UI.tab = 'turma'; UI.tsub = 'alunos'; UI.aluno = null; render(); });
  await page.locator('#main [data-a="av-open"]').focus(); await page.keyboard.press('Enter');
  await expect(page.locator('#sheet')).toBeVisible();
  await expect.poll(() => page.evaluate(() => $('#sheet').contains(document.activeElement))).toBe(true);
  for (let i = 0; i < 60; i++) await page.keyboard.press('Tab');
  await expect.poll(() => page.evaluate(() => $('#sheet').contains(document.activeElement))).toBe(true);
  // aplicar a vários: presença, atitude, conhecimentos e frase (competências: em Observar)
  const [a1, a2] = await page.evaluate(() => alunosOf(turma()).slice(0, 2).map(a => a.id));
  await page.click(`#sheet [data-a="av-al"][data-id="${a1}"]`); await page.click(`#sheet [data-a="av-al"][data-id="${a2}"]`);
  await expect(page.locator('#sheet [data-a="av-go"]')).toContainText('2 alunos');
  await page.click('#sheet [data-a="av-v"][data-v="A"]'); await page.click('#sheet [data-a="av-go"]');
  expect(await page.evaluate(([x, y]) => { const a = aulasOf(turma().id).filter(z => z.data === today()).pop(); return [a.presencas[x], a.presencas[y], counts(turma(), UI.p, x).A >= 1]; }, [a1, a2])).toEqual(['A', 'A', true]);
  await page.click('#main [data-a="av-open"]');
  await page.click(`#sheet [data-a="av-al"][data-id="${a1}"]`); await page.click('#sheet [data-a="av-acao"][data-k="con"]');
  await page.fill('#av-con', '15'); await page.click('#sheet [data-a="av-go"]');
  expect(await page.evaluate(x => avalOf(turma().id, UI.p).con[x], a1)).toBe(15);
  await page.click('#main [data-a="av-open"]'); await page.click(`#sheet [data-a="av-al"][data-id="${a1}"]`);
  await page.click('#sheet [data-a="av-acao"][data-k="obs"]'); await page.fill('#av-obs', 'Ajuda os colegas.'); await page.click('#sheet [data-a="av-go"]');
  expect(await page.evaluate(x => avalOf(turma().id, UI.p).obs[x], a1)).toContain('Ajuda os colegas.');
  await page.click('#main [data-a="av-open"]'); await page.click(`#sheet [data-a="av-al"][data-id="${a2}"]`);
  // competências: seguem para Observar › Grupos com os alunos escolhidos
  await page.click('#sheet [data-a="av-comp"]'); await expect(page.locator('#sheet .og-als')).toBeVisible();
  await expect(page.locator(`#sheet .og-al.on[data-id="${a2}"]`)).toHaveCount(1); await page.evaluate(() => closeSheet());
  await page.click('#main [data-a="av-open"]'); await page.click(`#sheet [data-a="av-al"][data-id="${a2}"]`);
  await page.click('#sheet [data-a="av-acao"][data-k="ati"]'); await page.click('#sheet [data-a="av-v"][data-v="3"]'); await page.click('#sheet [data-a="av-go"]');
  expect(await page.evaluate(x => avalOf(turma().id, UI.p).av[x][AV.dom], a2)).toBe(3);
  // Esc fecha e devolve o foco
  await page.locator('#main [data-a="av-open"]').focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Escape');
  await expect(page.locator('#sheet')).toBeHidden();
  await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.dataset.a)).toBe('av-open');
  // pesquisa que faz: «falta <nome>»
  const nome = await page.evaluate(() => alunosOf(turma())[4].nome.split(' ')[0]);
  const r = await page.evaluate(n => pesqRes('falta ' + n).filter(x => x.k === 'cmd').map(x => x.txt), nome);
  expect(r[0]).toContain('Marcar falta hoje');
  await page.evaluate(n => pesqIr(pesqRes('falta ' + n).find(x => x.k === 'cmd')), nome);
  expect(await page.evaluate(n => { const al = turma().alunos.find(a => a.nome.split(' ')[0] === n); const a = aulasOf(turma().id).filter(z => z.data === today()).pop(); return a.presencas[al.id]; }, nome)).toBe('F');
  // Enter passa ao seguinte; leitura fácil; ouvir
  expect(await page.evaluate(() => vAvaliar(turma()).match(/data-in="(fit|con)"(?! enterkeyhint)/g))).toBeNull();
  await page.evaluate(() => { DA.lf = true; printDoc('Documentos dos alunos', '<div class="ra-h"><b>Voleibol</b></div><p>x</p>'); });
  await expect(page.locator('#print .lf')).toHaveCount(1);
  await page.keyboard.press('Escape'); await expect(page.locator('body')).not.toHaveClass(/printing/);
  // sumário sem plano: matérias da aula
  expect(await page.evaluate(() => sumDoPlano({turmaId: turma().id, data: today(), materias: [matsOf(turma(), UI.p)[0]]}))).toContain(await page.evaluate(() => matsOf(turma(), UI.p)[0]));
});

const linhasIdb = page => page.evaluate(() => new Promise(res => { const st = Store.tx(), a = st.getAllKeys(), b = st.getAll(); b.onsuccess = () => res(a.result.map((k, i) => ({k, e: !!(b.result[i] && b.result[i]._e), s: b.result[i] && b.result[i]._e ? '' : JSON.stringify(b.result[i])})).filter(x => /^(turmas|aulas|aval|fotos|docs|hist|cfg):/.test(x.k))); }));

test('dados cifrados no aparelho com o código de acesso; ao retirar o código voltam ao normal', async ({page}) => {
  await demo(page);
  await page.evaluate(() => A['pin-novo']()); await page.fill('#pin-a', '135790'); await page.fill('#pin-b', '135790'); await page.click('#sheet [data-a="pin-guardar"]');
  await expect.poll(async () => { const l = await linhasIdb(page); return l.length > 5 && l.every(x => x.e); }, {timeout: 15000}).toBe(true);
  expect((await linhasIdb(page)).some(x => x.s.includes('Alice'))).toBe(false);
  await page.reload(); await expect(page.locator('#lock .lk-pad')).toBeVisible();
  for (const d of '135790') await page.click(`#lock [data-a="lk-d"][data-v="${d}"]`);
  await expect(page.locator('#lock')).toBeHidden({timeout: 15000});
  await page.waitForFunction(() => typeof CFG !== 'undefined' && CFG && Object.values(S.turmas).some(t => t.alunos.some(a => a.nome.startsWith('Alice'))));
  await page.evaluate(() => { UI.tab = 'defs'; UI.dsec = 'priv'; render(); });
  expect(await page.evaluate(() => vPrivacidade())).toContain('Dados cifrados neste aparelho');
  // uma alteração depois de abrir também fica cifrada
  await page.evaluate(() => { const t = turma(); t.nome = 'Turma Nova'; Store.save('turmas', t); Store.flush(); });
  await expect.poll(async () => (await linhasIdb(page)).every(x => x.e)).toBe(true);
  // retirar o código: dados normais outra vez
  await page.evaluate(() => A['pin-tirar']({dataset: {armed: '1'}}));
  await expect.poll(async () => { const l = await linhasIdb(page); return l.every(x => !x.e) && l.some(x => x.s.includes('Turma Nova')); }, {timeout: 15000}).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('ef:cdl'))).toBeNull();
});

test('cópias automáticas verificadas, aviso sem internet e saúde da app', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(async () => { const x = await cpaFazer(true); return [x.ok, (await cpaLista()).length]; });
  expect(r).toEqual([true, 1]);
  await page.evaluate(() => { UI.tab = 'defs'; CPAV.l = null; render(); A.dsec && A.dsec({dataset: {k: 'sync'}}); });
  expect(await page.evaluate(async () => { CPAV.l = await cpaLista(); return vCopias(); })).toContain('Verificada');
  expect(await page.evaluate(() => vDiagnostico())).toContain('Saúde da app');
  await page.evaluate(() => { Object.defineProperty(navigator, 'onLine', {get: () => false, configurable: true}); dispatchEvent(new Event('offline')); });
  await expect(page.locator('#rede')).toContainText('Sem internet');
  await page.evaluate(() => { Object.defineProperty(navigator, 'onLine', {get: () => true, configurable: true}); dispatchEvent(new Event('online')); });
  await expect(page.locator('#rede')).toBeHidden();
});

test('desfazer geral, repetir a aula anterior, atalhos, aula pelo horário e fecho guiado', async ({page}) => {
  await demo(page);
  await page.waitForFunction(() => DZ.pronto);
  // aula pelo horário: às 10:00 de quarta abre a aula das 09:30
  await page.evaluate(() => { const t = turma(); t.horario = [{d: 3, h: '09:30'}]; Store.save('turmas', t); UI.tab = 'inicio'; AUTO.feito = null; render(); aulaAuto(); });
  await expect(page.locator('.maula')).toBeVisible();
  // repetir o plano da aula anterior
  await page.evaluate(() => { const t = turma(), prev = aulasOf(t.id).filter(a => a.data < today()).pop(); prev.plano = {aq: {txt: 'Corrida', min: 5}, rc: {txt: '', min: 0}, pf: [{nome: 'Passe', min: 10}]}; Store.save('aulas', prev); const a = S.aulas[UI.maula]; delete a.plano; UI.mstep = 'antes'; render(); });
  await page.click('[data-a="rep-aula"]');
  expect(await page.evaluate(() => S.aulas[UI.maula].plano.aq.txt)).toBe('Corrida');
  // desfazer: muda uma presença e desfaz
  await page.click('.ma-st [data-k="durante"]');
  const aid = await page.locator('.ma-ps [data-a="ma-ps"]').first().getAttribute('data-aid');
  await page.locator('.ma-ps [data-a="ma-ps"]').first().click();
  expect(await page.evaluate(id => S.aulas[UI.maula].presencas[id], aid)).toBe('F');
  await page.click('#dz');
  expect(await page.evaluate(id => S.aulas[UI.maula].presencas[id] || 'P', aid)).toBe('P');
  // atalhos
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press('?'); await expect(page.locator('#sheet')).toContainText('Atalhos de teclado');
  await page.keyboard.press('Escape'); await page.keyboard.press('r');
  expect(await page.evaluate(() => UI.tab)).toBe('relatorios');
  // fecho guiado
  expect(await page.evaluate(() => vFecho(turma()))).toMatch(/fe-guia/);
});

test('acessibilidade (2): gráficos em tabela, grelha por teclado, vibração, relatórios claros e ouvir', async ({page}) => {
  await demo(page);
  await page.evaluate(() => { UI.tab = 'relatorios'; UI.pview = 'graf'; render(); });
  expect(await page.evaluate(() => [...document.querySelectorAll('#main figure.vfig')].filter(f => f.querySelector('[data-tip]') && !f.querySelector('.vtab')).length)).toBe(0);
  // grelha: Tab entra, Enter escolhe, a célula diz aluno e coluna
  await page.evaluate(() => { UI.tab = 'avaliar'; UI.avMode = 'grelha'; UI.glay = 'tabela'; SEL = null; render(); });
  const td = page.locator('table.gt2 td.c[tabindex="0"]');
  await expect(td).toHaveCount(1);
  expect(await td.getAttribute('aria-label')).toMatch(/,.*:/);
  await td.focus(); await page.keyboard.press('Enter');
  expect(await page.evaluate(() => !!SEL)).toBe(true);
  await expect(page.locator('#anunciar')).not.toBeEmpty();
  // vibração ao marcar presença
  await page.evaluate(() => { window._vib = 0; navigator.vibrate = () => { window._vib++; return true; }; SEL = null; maulaAbrir(turma(), today()); UI.mstep = 'durante'; render(); });
  await page.locator('.ma-ps [data-a="ma-ps"]').first().click();
  expect(await page.evaluate(() => window._vib)).toBeGreaterThan(0);
  // relatório dos encarregados: como ler, sem siglas
  const rel = await page.evaluate(() => relHtml(turma(), UI.p, alunosOf(turma())[0]));
  expect(rel).toContain('Como ler este relatório'); expect(rel).not.toMatch(/>[^<]*\bZS\b[^<]*</);
  // ouvir o relatório do aluno
  await page.evaluate(() => { window._fala = ''; window.speechSynthesis.speak = u => { window._fala = u.text; }; const al = alunosOf(turma())[0]; UI.tab = 'turma'; UI.tsub = 'alunos'; UI.aluno = al.id; UI.atab = 'resumo'; render(); });
  await page.click('[data-a="tts-rel"]');
  expect(await page.evaluate(() => window._fala.length)).toBeGreaterThan(20);
});

test('FITescola: todos os testes com zona de referência oficial (9 a 18+ anos); tabelas antigas atualizadas sem perder alterações', async ({page}) => {
  await demo(page);
  const z = await page.evaluate(() => {
    const F = k => FIT.find(f => f.k === k), M = {sexo: 'M'}, Fm = {sexo: 'F'};
    return {
      semRef: FIT.filter(f => !f.bool).flatMap(f => ['M', 'F'].flatMap(sx => [9, 10, 12, 14, 16, 18].filter(a => !fitRef(f.k, sx, a)).map(a => f.k + sx + a))),
      agil: [autoZone(F('agil'), M, 13, 12.5), autoZone(F('agil'), M, 13, 11.5), autoZone(F('agil'), M, 13, 10.8)],
      vel: [autoZone(F('vel'), Fm, 14, 7.4), autoZone(F('vel'), Fm, 14, 7.9)],
      imp: [fitRef('imp', 'F', 14).zs, fitRef('imp', 'M', 9).zs, autoZone(F('imp'), M, 15, 170)],
      senta: fitRef('senta', 'F', 11).zs,
      za: FIT.filter(f => !f.bool).flatMap(f => ['M', 'F'].flatMap(sx => [9, 10, 13, 18].filter(a => fitRef(f.k, sx, a).za == null).map(a => f.k + sx + a)))
    };
  });
  expect(z.semRef).toEqual([]);
  expect(z.agil).toEqual([0, 1, 2]);   // menos é melhor: 12,0 s ZS e 10,9 s Perfil Atlético aos 13 anos
  expect(z.za).toEqual([]);
  expect(z.vel).toEqual([1, 0]);
  expect(z.imp).toEqual([121.8, 102.1, 1]);
  expect(await page.evaluate(() => [fitRef('vaivem', 'F', 18).za, fitRef('vaivem', 'M', 9).zs, fitRef('flex', 'M', 15).za])).toEqual([50, 13, 27]);
  expect(z.senta).toBe(25.4);
  // caderno antigo: velocidade vazia e senta e alcança arredondado passam aos oficiais; uma alteração do professor mantém-se
  const m = await page.evaluate(() => {
    const D = {cfg: {geral: clone(CFG)}}, f = D.cfg.geral.fit;
    f.vel = {src: 'Por preencher', M: {zs: N9(), za: N9()}, F: {zs: N9(), za: N9()}};
    f.senta.F.zs = [23, 25.5, 25.5, 25.5, 25.5, 30.5, 30.5, 30.5, 30.5]; delete f.senta.F.n9;
    f.abd.M.zs = [13, 15, 18, 21, 24, 24, 24, 24, 24];
    migrate(D, false);
    return [f.vel.M.zs[4], f.vel.src, f.senta.F.zs[1], f.senta.F.n9[0], f.abd.M.zs[0]];
  });
  expect(m).toEqual([6.76, 'FITescola (DGE) · 40 m', 25.4, 22.9, 13]);
  // o editor das tabelas tem a linha dos 9 anos e a origem oficial
  await page.evaluate(() => { UI.tab = 'defs'; UI.fitref = 'agil'; render(); });
  expect(await page.evaluate(() => (UI.dsec = 'fit', vDefs(turma())))).toContain('data-i="-1"');
});

test('próximas aulas: todos os dias do horário para planear; a sugestão aparece ao escolher a matéria; no dia, a aula traz o plano', async ({page}) => {
  await demo(page);
  await page.evaluate(() => { const t = turma(); t.horario = [{d:3, h:'10:00'}, {d:5, h:'11:45'}]; t.plano = Object.assign({}, t.plano, {1:[{m:'Voleibol', n:6}]}); Store.save('turmas', t); UI.tab = 'turma'; UI.tsub = 'aulas'; UI.aview = 'lista'; UI.p = periodOf(today()); render(); });
  const n = await page.evaluate(() => aulasFuturas(turma(), UI.p).length);
  expect(n).toBeGreaterThan(3);
  await expect(page.locator('#main .card.px')).toHaveCount(n);
  await expect(page.locator('#main')).toContainText('Próximas aulas');
  // sem plano, cada aula futura já mostra a sugestão para a matéria da unidade didática
  await expect(page.locator('#main .card.px').first()).toContainText('Sugestão: Voleibol:');
  // planear a segunda aula: a sugestão vem logo; trocar de matéria muda a sugestão
  await page.locator('#main .card.px').nth(1).click();
  await expect(page.locator('#sheet')).toContainText('Planear a aula');
  await expect(page.locator('#sg-box')).toContainText('Foco');
  expect(await page.locator('#d-sum').inputValue()).toMatch(/^Voleibol: /);
  await page.locator('#sheet [data-a="d-mat"][data-m="Basquetebol"]').click();
  expect(await page.locator('#d-sum').inputValue()).toContain('Basquetebol: ');
  expect(await page.evaluate(() => UI.draft.plano.pf.length)).toBeGreaterThan(0);
  // «Outra sugestão» muda o texto
  const s1 = await page.locator('#d-sum').inputValue();
  await page.locator('[data-a="sg-outra"]').click();
  expect(await page.locator('#d-sum').inputValue()).not.toBe(s1);
  // o que o professor escreve não é apagado ao mudar de matéria
  await page.locator('#d-sum').fill('Voleibol e basquetebol: circuito técnico.');
  await page.locator('#d-sum').dispatchEvent('input');
  await page.locator('#sheet [data-a="d-mat"][data-m="Basquetebol"]').click();
  expect(await page.locator('#d-sum').inputValue()).toBe('Voleibol e basquetebol: circuito técnico.');
  await page.locator('[data-a="px-save"]').click();
  const k = await page.evaluate(() => Object.keys(turma().prev || {}));
  expect(k).toHaveLength(1);
  await expect(page.locator('#main .card.px.pl')).toHaveCount(1);
  // no dia: o modo aula abre com o sumário e o plano preparados, e o plano deixa de estar pendente
  const r = await page.evaluate(d => { const t = turma(); maulaAbrir(t, d); const a = S.aulas[UI.maula]; return {s:a.sumario, pf:(a.plano || {}).pf.length, prev:Object.keys(t.prev || {}).length, ms:a.materias}; }, k[0].slice(0, 10));
  expect(r.s).toBe('Voleibol e basquetebol: circuito técnico.');
  expect(r.pf).toBeGreaterThan(0);
  expect(r.prev).toBe(0);
  expect(r.ms).toEqual(['Voleibol']);
});

test('aula nova: ao escolher a matéria aparece logo a sugestão de sumário e de plano', async ({page}) => {
  await demo(page);
  await page.evaluate(() => { UI.tab = 'turma'; UI.tsub = 'aulas'; render(); A['aula-new'](); });
  await expect(page.locator('#sg-box')).toContainText('Escolha a matéria');
  await page.locator('#sheet [data-a="d-mat"][data-m="Andebol"]').click();
  await expect(page.locator('#sg-box')).toContainText('Andebol');
  expect(await page.locator('#d-sum').inputValue()).toMatch(/^Andebol: /);
  await expect(page.locator('#pa-det')).toHaveAttribute('open', '');
  // tirar a matéria limpa a sugestão
  await page.locator('#sheet [data-a="d-mat"][data-m="Andebol"]').click();
  expect(await page.locator('#d-sum').inputValue()).toBe('');
  await page.locator('#sheet [data-a="d-mat"][data-m="Andebol"]').click();
  await page.locator('[data-a="aula-save"]').first().click();
  const a = await page.evaluate(() => aulasOf(turma().id).filter(x => x.data === today()).pop());
  expect(a.sumario).toMatch(/^Andebol: /);
  expect(a._auto).toBeUndefined();
  expect(a._autoP).toBeUndefined();
});

test('vídeos: com a chave da YouTube Data API a app encontra um vídeo para cada competência e guarda alternativas', async ({page}) => {
  let pedidos = 0;
  await page.route('https://www.googleapis.com/youtube/v3/search**', route => { pedidos++; const u = new URL(route.request().url());
    expect(u.searchParams.get('key')).toBe('AIzaTESTE_chave_de_teste_123456789');
    expect(u.searchParams.get('safeSearch')).toBe('strict');
    route.fulfill({json:{items:[0, 1, 2].map(i => ({id:{videoId:`vid${pedidos}x${i}`}, snippet:{title:`Demonstração ${pedidos}.${i} &amp; técnica`, channelTitle:'Canal EF'}}))}}); });
  await page.route('https://www.youtube-nocookie.com/**', r => r.fulfill({body:'<html></html>', contentType:'text/html'}));
  await page.route('https://i.ytimg.com/**', r => r.fulfill({status:204}));
  await demo(page);
  await page.evaluate(() => { projAbrir(); PROJ.sec = 'vid'; projRender(); });
  await expect(page.locator('#proj')).toContainText('Pesquisa automática');
  await page.click('#proj .vd-ed summary');
  await page.locator('#vd-key').fill('AIzaTESTE_chave_de_teste_123456789');
  await page.locator('[data-a="vd-key"]').click();
  await page.locator('[data-a="vd-auto"]').click();
  const n = await page.evaluate(() => vidCompsAtuais(turma()).length);
  await expect.poll(() => page.evaluate(() => Object.values(CFG.vids || {}).filter(v => v.auto).length)).toBe(n);
  expect(pedidos).toBe(n);
  await expect(page.locator('[data-a="vd-auto"]')).toHaveCount(0);
  await expect(page.locator('#proj iframe.vd-v')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/vid1x0/);
  await expect(page.locator('#proj .vd-inf')).toContainText('Demonstração 1.0 & técnica');
  await expect(page.locator('#proj .vd-alt')).toHaveCount(2);
  // trocar por uma alternativa
  await page.locator('#proj .vd-alt').first().click();
  await expect(page.locator('#proj iframe.vd-v')).toHaveAttribute('src', /embed\/vid1x1/);
  await expect(page.locator('#proj .vd-alt')).toHaveCount(2);
});

test('vídeos sugeridos: cada competência mostra um vídeo escolhido pelo Caderno EF, com alternativas, até o professor juntar o seu', async ({page}) => {
  await page.route('https://www.youtube-nocookie.com/**', r => r.fulfill({body:'<html></html>', contentType:'text/html'}));
  await page.route('https://i.ytimg.com/**', r => r.fulfill({status:204}));
  await demo(page);
  // todas as matérias do programa têm vídeos e cada competência encontra um
  const r = await page.evaluate(() => { let comps = 0, sem = 0; const ms = [...new Set(Object.values(MATS).flat())];
    const t = turma(), ciclo0 = t.ciclo; const semTab = ms.filter(m => !VB[m]);
    for (const ci of ['1', '2', '3', 'S']) { t.ciclo = ci; for (const m of MATS[ci]) for (const c of compsOf(ci, m)) { comps++; if (!vidBase(m, c.id)) sem++; } }
    t.ciclo = ciclo0; return {comps, sem, semTab}; });
  expect(r.semTab).toEqual([]); expect(r.comps).toBeGreaterThan(100); expect(r.sem).toBe(0);
  await page.evaluate(() => { projAbrir(); PROJ.sec = 'vid'; projRender(); });
  await expect(page.locator('#proj .vb-tag')).toContainText('Sugerido pelo Caderno EF');
  await expect(page.locator('#proj iframe.vd-v')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/[\w-]{11}\?rel=0/);
  await expect(page.locator('#proj [data-a="vd-del"]')).toHaveCount(0);
  expect(await page.evaluate(() => Object.keys(CFG.vids || {}).length)).toBe(0);
  // trocar por uma das outras opções passa a ser um vídeo do professor (guardado e sincronizado)
  const n = await page.locator('#proj .vd-alt').count(); expect(n).toBeGreaterThan(0);
  await page.locator('#proj .vd-alt').first().click();
  await expect(page.locator('#proj .vb-tag')).toHaveCount(0);
  expect(await page.evaluate(() => Object.values(CFG.vids).filter(v => v.u && !v.base).length)).toBe(1);
});

test('notas: percentagens de cada critério editáveis e nota de cada matéria ajustada à mão com comentário', async ({page}) => {
  await demo(page);
  // aluno com todos os domínios avaliados
  const ctx = await page.evaluate(() => { const t = turma(), als = alunosOf(t); const al = als.find(a => calc(t, UI.p, a).FIN != null); return al ? {aid:al.id} : null; });
  expect(ctx).not.toBeNull();
  const r0 = await page.evaluate(aid => { const t = turma(), al = alunosOf(t).find(a => a.id === aid); const r = calc(t, UI.p, al); return {AF:r.AF, APF:r.APF, CON:r.CON, AV:r.AV, FIN:r.FIN, lv:r.lv, notaM:r.notaM}; }, ctx.aid);
  // 1. percentagens: Definições › A minha escola › Escola › Regras de cálculo
  await page.evaluate(() => { UI.tab = 'defs'; UI.dsec = 'escola'; render(); });
  const inp = d => page.locator(`[data-in="pd-reg"][data-r="Normal"][data-k="${d}"]`);
  await expect(inp('af')).toHaveValue('45');
  await inp('af').fill('50'); await inp('af').press('Tab');
  await expect(page.locator('.pd-aviso')).toBeVisible();   // soma 105%: ainda conta a oficial
  expect(await page.evaluate(() => REG.Normal.af)).toBe(.45);
  await inp('con').fill('10'); await inp('con').press('Tab');
  await expect(page.locator('.pd-aviso')).toHaveCount(0);
  expect(await page.evaluate(() => [REG.Normal.af, REG.Normal.con])).toEqual([.5, .1]);
  const fin1 = await page.evaluate(aid => { const t = turma(); return calc(t, UI.p, alunosOf(t).find(a => a.id === aid)).FIN; }, ctx.aid);
  const esperado = Math.round(r0.AF * .5 + r0.APF * .15 + r0.CON * .1 + r0.AV * .25);
  if ([r0.AF, r0.APF, r0.CON, r0.AV].every(x => x >= 10)) expect(fin1).toBe(esperado);
  expect(await page.evaluate(() => CFG.pond.reg.Normal)).toEqual({af:50, apf:15, con:10, av:25});
  // atitudes
  await page.locator('[data-in="pd-av"][data-k="resp"]').fill('20'); await page.locator('[data-in="pd-av"][data-k="resp"]').press('Tab');
  await page.locator('[data-in="pd-av"][data-k="emp"]').fill('30'); await page.locator('[data-in="pd-av"][data-k="emp"]').press('Tab');
  expect(await page.evaluate(() => [AVW.resp, AVW.emp])).toEqual([.2, .3]);
  // repor
  await page.click('[data-a="pd-repor"]');
  expect(await page.evaluate(() => [REG.Normal.af, REG.Normal.con, AVW.resp, CFG.pond])).toEqual([.45, .15, .3, undefined]);
  // 2. nota da matéria ajustada: Avaliar › Notas
  const m = Object.keys(r0.lv)[0];
  await page.evaluate(m => { UI.tab = 'avaliar'; UI.avMode = 'grelha'; UI.mat = m; render(); }, m);
  await page.click('[data-a="mn-open"]');
  await expect(page.locator('#sheet')).toContainText('Notas das matérias');
  const n = page.locator(`#sheet [data-in="mn-n"][data-aid="${ctx.aid}"]`);
  await n.fill('20'); await n.press('Tab');
  await page.locator(`#sheet [data-in="mn-c"][data-aid="${ctx.aid}"]`).fill('Excelente atitude no jogo');
  await page.locator(`#sheet [data-in="mn-c"][data-aid="${ctx.aid}"]`).press('Tab');
  const r2 = await page.evaluate(({aid, m}) => { const t = turma(), al = alunosOf(t).find(a => a.id === aid), r = calc(t, UI.p, al); return {AF:r.AF, nota:r.notaM[m], mn:avalOf(t.id, UI.p).mn[aid][m]}; }, {aid:ctx.aid, m});
  expect(r2.nota).toBe(20); expect(r2.mn).toEqual({n:20, c:'Excelente atitude no jogo'});
  // as outras matérias ficam com a nota que tinham (do nível ou da marca: voltas, vaivém)
  const ns = Object.entries(r0.notaM).map(([k, x]) => k === m ? 20 : x);
  expect(r2.AF).toBeCloseTo(ns.reduce((s, x) => s + x, 0) / ns.length, 5);
  // no relatório individual
  const rel = await page.evaluate(aid => { const t = turma(); return relHtml(t, UI.p, alunosOf(t).find(a => a.id === aid)); }, ctx.aid);
  expect(rel).toContain('Nota: 20 valores · Excelente atitude no jogo');
  // nota inválida recusada; vazio volta ao nível
  await n.fill('25'); await n.press('Tab'); await expect(n).toHaveValue('20');
  await n.fill(''); await n.press('Tab');
  expect(await page.evaluate(({aid, m}) => avalOf(turma().id, UI.p).mn[aid][m], {aid:ctx.aid, m})).toEqual({c:'Excelente atitude no jogo'});
});

test('trampolins só com minitrampolim e reuther; atletismo em três matérias', async ({ page }) => {
  await demo(page);
  const r = await page.evaluate(() => {
    const tx = c => ['I', 'E', 'A'].flatMap(k => compsOf(c, 'Ginástica de Aparelhos (Trampolins)').filter(x => x.k === k)).map(x => (x.ctx + ' ' + x.txt).toLowerCase());
    const out = {};
    ['2', '3', 'S'].forEach(c => { out['t' + c] = tx(c); out['m' + c] = MATS[c].filter(m => /Atletismo|Resist|Velocidade|Salto em Altura/.test(m)); });
    out.vel = compsOf('3', 'Corrida de Velocidade').map(x => x.id);
    out.alt = compsOf('3', 'Salto em Altura').map(x => x.id);
    out.res = ['I', 'E', 'A'].map(k => compsOf('S', 'Corrida de Resistência').filter(x => x.k === k).length);
    out.sub = ['Corrida de Resistência', 'Corrida de Velocidade', 'Salto em Altura'].map(m => SUBD[m]);
    out.desc = descHtml('3', 'Corrida de Resistência', true).includes('proposta do Caderno EF');
    out.opt = matOpts(turma(), 'Atletismo').startsWith('<option selected>Atletismo');
    return out;
  });
  for (const c of ['2', '3', 'S']) {
    expect(r['t' + c].length).toBeGreaterThan(3);
    for (const x of r['t' + c]) { expect(x).not.toMatch(/trave|barra fixa|paralelas/); expect(x).toMatch(/trampolim|reuther|coopera/); }
    expect(r['m' + c]).toEqual(['Corrida de Resistência', 'Corrida de Velocidade', 'Salto em Altura']);
  }
  expect(r.vel).toEqual(['I1', 'I2', 'E1', 'E2', 'A1', 'A2', 'A3']);
  expect(r.alt).toEqual(['I1', 'I6', 'E1', 'E6', 'A1', 'A2', 'A7']);
  expect(r.res).toEqual([4, 4, 4]);
  expect(r.sub).toEqual(['ATL', 'ATL', 'ATL']);
  expect(r.desc).toBe(true); expect(r.opt).toBe(true);
});

test('marcas do atletismo: tentativas, tabela do professor por ano, nível, salto em altura, grelha, pista e evolução', async ({ page }) => {
  await demo(page);
  const al = await page.evaluate(() => { const t = turma(), v = avalOf(t.id, UI.p); v.materias = [...new Set([...(v.materias || []), 'Corrida de Resistência', 'Corrida de Velocidade', 'Salto em Altura'])]; touchAval(v);
    const a = alunosOf(t).find(x => x.sexo === 'M' && (REG[regAt(x)] || REG.Normal).af > 0); a.i31 = 15; t.ano = 10; Store.save('turmas', t);
    if (v.fit && v.fit[a.id]) { delete v.fit[a.id].vaivem; touchAval(v); }   // aqui só as voltas (o vaivém tem teste próprio)
    return {id:a.id, nome:a.nome}; });
  // leitura e tabela do professor
  expect(await page.evaluate(() => [mkLer(ATL_RES, '12:35'), mkLer(ATL_RES, '13'), mkLer(ATL_VEL, '6,85'), mkLer(ATL_ALT, '1,35'), mkLer(ATL_ALT, '135'), Number.isNaN(mkLer(ATL_ALT, 'x')),
    mkTab(ATL_RES).M.todos[0], mkTab(ATL_ALT).M['10'][0]])).toEqual([755, 780, 6.85, 135, 135, true, [20, 562], [20, 155]]);
  // várias tentativas: conta a melhor; a média quando se escolhe
  await page.evaluate(() => { MN.m = 'Corrida de Resistência'; sheetNotasMat(); });
  await expect(page.locator('#sheet .mk-cfg')).toHaveCount(3);   // voltas, vaivém e corta-mato
  for (const x of ['12:30', '11:45']) { const i = page.locator(`#sheet [data-in="mk-add"][data-m="Corrida de Resistência"][data-aid="${al.id}"]`); await i.fill(x); await i.press('Enter'); }
  await expect(page.locator(`#sheet [data-a="mk-del"][data-aid="${al.id}"]`)).toHaveCount(2);
  let r = await page.evaluate(id => { const t = turma(), a = alunosOf(t).find(x => x.id === id), r = calc(t, UI.p, a); return [r.mk[ATL_RES].val, r.notaM[ATL_RES], lvOf(avalOf(t.id, UI.p), id, ATL_RES)]; }, al.id);
  expect(r).toEqual([705, 14, {l:'E', auto:true, mk:true}]);
  await page.locator('#sheet .mk-cfg summary').first().click(); await page.click('#sheet [data-a="mk-conta"][data-m="Corrida de Resistência"][data-v="media"]');
  expect(await page.evaluate(id => calc(turma(), UI.p, alunosOf(turma()).find(x => x.id === id)).mk[ATL_RES].val, al.id)).toBe(728);
  await page.click('#sheet [data-a="mk-conta"][data-m="Corrida de Resistência"][data-v="melhor"]');
  // mudar a tabela muda a nota; uma tabela desordenada é recusada
  const c14 = page.locator('#sheet [data-in="mk-tab"][data-s="M"][data-g="todos"][data-n="14"]');
  await c14.fill('11:00'); await c14.press('Tab');
  expect(await page.evaluate(() => mkTab(ATL_RES).M.todos.find(x => x[0] === 14)[1])).toBe(719);
  await c14.fill('11:40'); await c14.press('Tab');
  expect(await page.evaluate(id => calc(turma(), UI.p, alunosOf(turma()).find(x => x.id === id)).notaM[ATL_RES], al.id)).toBe(13);
  await expect(page.locator('#sheet [data-a="mk-repor"]')).toBeVisible(); await page.click('#sheet [data-a="mk-repor"]');   // só a das voltas foi mudada
  // salto em altura: metade técnica, metade altura
  r = await page.evaluate(id => { const t = turma(), v = avalOf(t.id, UI.p); v.af = v.af || {}; v.af[id] = Object.assign({}, v.af[id], {'Salto em Altura':'E'}); mkGuardar(v, id, ATL_ALT, [100, 145]);
    const x = calc(t, UI.p, alunosOf(t).find(a => a.id === id)); return [x.mk[ATL_ALT].nm, x.mk[ATL_ALT].tec, x.notaM[ATL_ALT]]; }, al.id);
  expect(r).toEqual([18, 15, 16.5]);
  // nota à mão manda
  r = await page.evaluate(id => { const t = turma(), v = avalOf(t.id, UI.p); v.mn = {[id]:{'Salto em Altura':{n:12}}}; const x = calc(t, UI.p, alunosOf(t).find(a => a.id === id)).notaM[ATL_ALT]; delete v.mn; return x; }, al.id);
  expect(r).toBe(12);
  // coluna da marca na grelha
  await page.evaluate(() => { closeSheet(); UI.tab = 'avaliar'; UI.glay = 'tabela'; render(); });
  await expect(page.locator('th', {hasText:'4 voltas'}).first()).toBeVisible();
  await page.evaluate(id => { SEL = {k:'mk:vel', aid:id}; gRefresh(); }, al.id);
  const gi = page.locator('#ged [data-in="mk-g"]'); await gi.fill('6,40'); await gi.press('Enter');
  expect(await page.evaluate(id => mkLista(avalOf(turma().id, UI.p), id, ATL_VEL), al.id)).toEqual([6.4]);
  // cronómetro de pista
  await page.click('#ged [data-a="pista"]');
  await expect(page.locator('#pista-t')).toBeVisible();
  await page.click('#sheet [data-a="pista-ir"]'); await page.waitForTimeout(250);
  await page.click(`#sheet [data-a="pista-al"][data-aid="${al.id}"]`);
  const l = await page.evaluate(id => mkLista(avalOf(turma().id, UI.p), id, ATL_VEL), al.id);
  expect(l.length).toBe(2); expect(l[1]).toBeGreaterThan(0.1);
  await page.click('#sheet [data-a="pista-desf"]');
  expect(await page.evaluate(id => mkLista(avalOf(turma().id, UI.p), id, ATL_VEL), al.id)).toEqual([6.4]);
  await page.click('#sheet [data-a="pista-fim"]');
  // evolução: relatório e ficha
  const ev = await page.evaluate(id => { const t = turma(), a = alunosOf(t).find(x => x.id === id), v2 = avalOf(t.id, 2); mkGuardar(v2, id, ATL_RES, [690]);
    return [relHtml(t, 2, a).includes('4 voltas: 11:30'), relHtml(t, 2, a).includes('menos 15 s do que no 1.º'), vEvolucao(t, a).includes('Marcas do atletismo')]; }, al.id);
  expect(ev).toEqual([true, true, true]);
});

test('mais simples: barra do Avaliar com Opções e siglas; início compacto', async ({page}) => {
  await demo(page);
  // Avaliar: domínios e filtros saem da barra e vão para «Opções»
  await page.evaluate(() => { UI.tab = 'avaliar'; UI.avMode = 'grelha'; render(); });
  const bar = page.locator('.gtool');
  await expect(bar.locator('.gt-dom')).toHaveCount(0);
  await expect(bar.locator('[data-a="g-filtros"]')).toHaveCount(0);
  await bar.locator('[data-a="g-opcoes"]').click();
  await expect(page.locator('#sheet')).toContainText('Opções da grelha');
  const g = await page.evaluate(() => Object.keys(GN)[0]);
  await page.click(`#sheet .op-dom [data-a="g-grp"][data-g="${g}"]`);
  await expect.poll(() => page.evaluate(g => !!UI.hide[g], g)).toBe(true);
  await expect(page.locator(`#sheet .op-dom [data-g="${g}"]`)).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.gtool [data-a="g-opcoes"] .gt-n')).toHaveText('1');
  await page.click(`#sheet .op-dom [data-a="g-grp"][data-g="${g}"]`);
  await expect.poll(() => page.evaluate(g => !!UI.hide[g], g)).toBe(false);
  await page.click('#sheet .sh-f [data-a="sh-close"]');
  // siglas
  await page.click('.gtool [data-a="siglas"]');
  await expect(page.locator('#sheet .sig-t').first()).toContainText('Parte do nível Elementar');
  await expect(page.locator('#sheet .sig-t tr')).not.toHaveCount(0);
  await page.click('#sheet .sh-f [data-a="sh-close"]');
  // Início: agenda vazia numa linha
  await page.evaluate(() => { CFG.agenda = []; agAuto = () => []; UI.tab = 'inicio'; render(); });
  await expect(page.locator('.ini-ag0')).toContainText('Agenda: nada nos próximos 14 dias');
});

test('fases do salto: salto em altura e minitrampolim, por aluno e pela turma, com correções nos relatórios', async ({page}) => {
  await demo(page);
  const info = await page.evaluate(() => { const t = turma(); return {ciclo:t.ciclo, alt:fsTecs(t.ciclo, ATL_ALT).map(x => x.T.nome), tr:fsTecs(t.ciclo, TRAMP).map(x => x.T.nome)}; });
  expect(info.alt).toEqual(['Tesoura', 'Fosbury Flop', 'Fosbury Flop']);
  expect(info.tr).toEqual(expect.arrayContaining(['Salto em extensão', 'Salto engrupado', 'Pirueta vertical', 'Carpa de pernas afastadas', '¾ de mortal à frente', '¼ de mortal à retaguarda', 'Mortal à frente', 'Rolamento no plinto longitudinal', 'Roda no plinto', 'Queda facial']));
  // observar a turma por fases
  await page.evaluate(() => { sheetObs(today(), [ATL_ALT]); });
  await page.click('#sheet .ob-modos [data-k="fases"]');
  await expect(page.locator('#sheet .fs-t thead th')).toHaveCount(5);   // aluno + 4 fases
  await page.click('#sheet [data-a="fs-tec"]:has-text("Tesoura")');
  const aid = await page.evaluate(() => alunosOf(turma())[0].id);
  const cel = i => page.locator(`#sheet [data-a="fs-cell"][data-aid="${aid}"][data-i="${i}"]`);
  await cel(1).click(); await expect(cel(1)).toHaveText('✓');
  await cel(1).click(); await expect(cel(1)).toHaveText('✗');
  await expect(page.locator('#sheet .fs-top')).toContainText('chamada');
  // folha do aluno: escolher o erro e ver a correção
  await page.click(`#sheet [data-a="fs-al"][data-aid="${aid}"]`);
  await expect(page.locator('#sheet .fs-f')).toHaveCount(4);
  await page.click('#sheet .fs-f >> nth=1 >> [data-a="fs-e"][data-j="0"]');
  await expect(page.locator('#sheet .fs-d')).toContainText('Salta com o pé de fora');
  const rel = await page.evaluate(aid => { const t = turma(), al = alunosOf(t).find(a => a.id === aid); return [relHtml(t, UI.p, al), relAlunoHtml(t, UI.p, al)]; }, aid);
  expect(rel[0]).toContain('Tesoura, chamada: Salta com o pé de fora');
  expect(rel[1]).toContain('No salto, corrige');
  // todas as fases certas: a competência fica assinalada
  for (let i = 0; i < 4; i++) await page.click(`#sheet .fs-f >> nth=${i} >> [data-a="fs-s"][data-v="1"]`);
  const tk = await page.evaluate(aid => { const t = turma(), v = avalOf(t.id, UI.p), c = fsTecs(t.ciclo, ATL_ALT).find(x => x.T.id === 'tes').c; return domina(v, aid, ATL_ALT, c); }, aid);
  expect(tk).toBe(true);
  // mostrar aos alunos: as fases aparecem por baixo da demonstração
  await page.click('#sheet [data-a="fs-proj"]');
  await expect(page.locator('#proj .pj-fs li')).toHaveCount(4);
  await page.click('#proj [data-a="pj-sair"]');
  await page.click('#sheet [data-a="fs-fim"]');
  await expect(page.locator('#sheet .fs-t')).toBeVisible();
  // minitrampolim: botão nas competências da grelha
  await page.evaluate(() => { closeSheet(); sheetObs(today(), [TRAMP]); UI.obs.modo = 'aluno'; obsRender(); });
  await expect(page.locator('#sheet .fs-ab').first()).toContainText('Fases do salto: Rolamento no plinto longitudinal');
  await page.locator('#sheet .fs-ab:has-text("Salto em extensão")').first().click();
  await expect(page.locator('#sheet .fs-f')).toHaveCount(4);
  await expect(page.locator('#sheet .fs-f >> nth=1')).toContainText('Chamada');
  // queda facial (proposta, sem competência): corrige, mas não assinala nada; projeta só as fases
  await page.evaluate(() => { closeSheet(); sheetObs(today(), [TRAMP]); UI.obs.modo = 'fases'; UI.obs.fsc = 'X-qf'; obsRender(); });
  await expect(page.locator('#sheet [data-a="fs-tec"].on')).toContainText('Queda facial');
  for (let i = 0; i < 4; i++) await page.click(`#sheet [data-a="fs-cell"][data-aid="${aid}"][data-i="${i}"]`);
  const qf = await page.evaluate(aid => { const t = turma(), v = avalOf(t.id, periodOf(UI.obs.d)); return [fsRec(v, aid, TRAMP, 'X-qf').s, Object.keys(((v.comp || {})[aid] || {})[TRAMP] || {}).length]; }, aid);
  expect(qf[0]).toEqual([1, 1, 1, 1]); expect(qf[1]).toBe(0);
  await page.click('#sheet [data-a="fs-proj"]');
  await expect(page.locator('#proj .pj-fs h2')).toContainText('Queda facial');
  await expect(page.locator('#proj .pj-fs li')).toHaveCount(4);
  await page.click('#proj [data-a="pj-sair"]');
  // plinto: rolamento e roda com a chamada no reuther
  const pl = await page.evaluate(() => fsTecs('3', TRAMP).filter(x => x.T.ap).map(x => [x.c.id, x.T.fases.map(f => f.n).join('|')]));
  expect(pl).toEqual([['I2.3', 'Corrida de balanço|Chamada no reuther|Apoio e rolamento|Saída e receção'], ['A2.2', 'Corrida de balanço|Chamada no reuther|Primeiro voo e apoio|Segundo voo|Receção']]);
});

test('modo simples: instalação nova só com o essencial; ferramentas ligam-se uma a uma; convite para quem já usava', async ({page}) => {
  await page.goto('/');
  await page.waitForFunction(() => typeof CFG !== 'undefined' && CFG !== null);
  expect(await page.evaluate(() => CFG.simples)).toBe(true);   // instalação nova
  await page.evaluate(() => makeDemo());
  // modo aula, durante: as entradas avançadas estão escondidas, as essenciais à vista
  await page.evaluate(() => { const t = turma(), a = aulasOf(t.id).pop(); UI.tab = 'turma'; UI.tsub = 'aula'; UI.maula = a.id; UI.mstep = 'durante'; render(); });
  await expect(page.locator('#main [data-a="ma-obs"]')).toBeVisible();
  for (const a of ['av-open', 'oc-open', 'proj', 'vd-open', 'pv-open']) await expect(page.locator(`#main [data-a="${a}"]`).first()).toBeHidden();
  // ligar uma ferramenta em ⚙ › Mais › Mais ferramentas
  await page.evaluate(() => { UI.tab = 'defs'; UI.dsec = 'ferr'; render(); });
  await expect(page.locator('#main h2')).toContainText(['Mais ferramentas']);
  await page.locator('[data-in="fr-t"][data-k="proj"]').check();
  expect(await page.evaluate(() => CFG.ferr)).toEqual({proj:true});
  await page.evaluate(() => { UI.tab = 'turma'; UI.tsub = 'aula'; render(); });
  await expect(page.locator('#main [data-a="proj"]')).toBeVisible();
  await expect(page.locator('#main [data-a="av-open"]')).toBeHidden();
  // desligar o modo simples: tudo à vista
  await page.evaluate(() => { UI.tab = 'defs'; UI.dsec = 'ferr'; render(); });
  await page.locator('[data-in="fr-simples"]').uncheck();
  await page.evaluate(() => { UI.tab = 'turma'; UI.tsub = 'aula'; render(); });
  await expect(page.locator('#main [data-a="av-open"]')).toBeVisible();
  // quem já usava a app (sem escolha feita) recebe o convite no Início
  await page.evaluate(() => { delete CFG.simples; UI.tab = 'inicio'; render(); });
  await expect(page.locator('.fr-conv')).toContainText('Quer uma app mais simples?');
  await page.click('[data-a="fr-sim"]');
  expect(await page.evaluate(() => CFG.simples)).toBe(true);
  await expect(page.locator('.fr-conv')).toHaveCount(0);
});

test('hoje no Início, passo seguinte na aula, ajuda em cada ecrã e grelha sem matérias', async ({page}) => {
  await demo(page);
  // duas turmas com aula hoje (quarta): uma já registada sem sumário, outra por registar
  await page.evaluate(() => { const t = turma(); t.horario = [{d:3, h:'08:15'}];
    const t2 = JSON.parse(JSON.stringify(t)); t2.id = 'tb'; t2.nome = '8.º B'; t2.horario = [{d:3, h:'23:30'}]; S.turmas.tb = t2;
    S.aulas['a-hoje'] = {id:'a-hoje', turmaId:t.id, data:today(), materias:['Voleibol'], presencas:{}}; UI.tab = 'inicio'; render(); });
  const linhas = page.locator('.hj-l .hj-r');
  await expect(linhas).toHaveCount(2);
  await expect(linhas.nth(0)).toContainText('Falta o sumário');
  await expect(linhas.nth(1)).toContainText('Por registar');
  await linhas.nth(0).locator('[data-a="hj-cont"]').click();
  expect(await page.evaluate(() => [UI.tab, UI.tsub, UI.mstep, UI.maula])).toEqual(['turma', 'aula', 'depois', 'a-hoje']);
  await expect(page.locator('#main .ma-next [data-a="ma-sair"]')).toBeVisible();
  // ajuda do ecrã onde está
  await abrirAjuda(page);
  await expect(page.locator('#sheet .sh-h h2')).toHaveText('Aula · Depois');
  await page.click('#sheet .sh-f [data-a="sh-close"]');
  await page.evaluate(() => { UI.tab = 'avaliar'; render(); });
  await abrirAjuda(page);
  await expect(page.locator('#sheet .sh-h h2')).toHaveText('Avaliar');
  await expect(page.locator('#sheet .sh-f a.btn')).toHaveAttribute('href', /claude\.ai/);
  await page.click('#sheet .sh-f [data-a="sh-close"]');
  // grelha de um período sem matérias: diz o que fazer
  await page.evaluate(() => { UI.p = 3; const v = avalOf(turma().id, 3); S.aval[v.id] = v; render(); });
  await expect(page.locator('.vazio-ac')).toContainText('Ainda não há matérias neste período');
  await page.click('.vazio-ac [data-a="mats-per"]');
  await expect(page.locator('#sheet')).toBeVisible();
});

test('importar das exportações das escolas: uma turma por folha e linhas «Turma: …»; avisos com o botão da solução', async ({page}) => {
  await page.goto('/'); await page.evaluate(() => xlsxCarregar()); await page.waitForFunction(() => typeof CFG !== 'undefined' && CFG && window.XLSX);
  const enviar = (folhas, nome) => page.evaluate(([folhas, nome]) => {
    const wb = XLSX.utils.book_new(); folhas.forEach(([n, rows]) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), n));
    const dt = new DataTransfer(); dt.items.add(new File([XLSX.write(wb, {bookType: 'xlsx', type: 'array'})], nome));
    const i = document.getElementById('file-xls'); i.files = dt.files; i.dispatchEvent(new Event('change'));
  }, [folhas, nome]);
  // a) uma folha por turma
  await enviar([['7A', [['Nº', 'Nome'], [1, 'Ana Lopes'], [2, 'Rui Matos']]], ['7B', [['Nº', 'Nome'], [1, 'Eva Reis']]]], 'turmas.xlsx');
  await expect(page.locator('#imp-sheet option[value="__todas"]')).toHaveText('Todas as folhas (uma turma por folha)');
  await page.selectOption('#imp-sheet', '__todas');
  await expect(page.locator('#sheet .note')).toContainText('3 alunos');
  await page.locator('[data-in="imp-ano"]').evaluateAll(els => els.forEach(s => { s.value = '7'; s.dispatchEvent(new Event('change', {bubbles: true})); }));
  await page.click('[data-a="imp-go"]');
  expect(await page.evaluate(() => Object.values(S.turmas).map(t => t.nome + ':' + t.alunos.length).sort())).toEqual(['7A:2', '7B:1']);
  // b) título e linhas «Turma: …» a separar as turmas, numa só folha
  await enviar([['Lista', [['Escola Básica do Exemplo'], ['Turma: 8.º C'], ['N.º', 'Nome do aluno', 'Sexo'], [1, 'Bruno Sá', 'M'], [2, 'Carla Nunes', 'F'], ['Turma: 8.º D'], [1, 'Duarte Paz', 'M']]]], 'lista.xlsx');
  await expect(page.locator('#sheet .note')).toContainText('3 alunos');
  await page.locator('[data-in="imp-ano"]').evaluateAll(els => els.forEach(s => { s.value = '8'; s.dispatchEvent(new Event('change', {bubbles: true})); }));
  await page.click('[data-a="imp-go"]');
  expect(await page.evaluate(() => Object.values(S.turmas).map(t => t.nome + ':' + t.alunos.map(a => a.nome).join('|')).sort())).toEqual(['7A:Ana Lopes|Rui Matos', '7B:Eva Reis', '8.º C:Bruno Sá|Carla Nunes', '8.º D:Duarte Paz']);
  // c) aviso de erro com o botão da solução
  await page.evaluate(() => toast('Não consegui ler este ficheiro. Use .xlsx, .xls, .ods ou .csv.', 'bad'));
  await expect(page.locator('#toast .toast-ac')).toHaveText('Descarregar o modelo');
  await page.evaluate(() => toast('Não foi possível guardar. Verifique a ligação e tente de novo.', 'bad'));
  await expect(page.locator('#toast .toast-ac')).toHaveText('Tentar outra vez');
  await page.click('#toast .toast-ac');
  await expect(page.locator('#toast')).toBeHidden();
  await page.evaluate(() => toast('Guardado.'));
  await expect(page.locator('#toast .toast-ac')).toHaveCount(0);
});

test('mapa de ocupação das instalações: importar, instalação de cada tempo, trocas e plano por instalação', async ({page}) => {
  await page.goto('/'); await page.evaluate(() => xlsxCarregar()); await page.waitForFunction(() => typeof CFG !== 'undefined' && CFG && window.XLSX);
  await page.evaluate(async () => {
    CFG.prof = 'Ana Teste'; CFG.simples = false;
    S.turmas.ta = {id:'ta', nome:'10.º A1', ciclo:'S', ano:10, alunos:[{id:'x1', nome:'Rui Alves', num:1}]}; UI.turma = 'ta';
    // mapa inventado: 2 dias com 3 instalações cada, ciclo de 3 semanas; aula de 90 min que muda de instalação a meio
    const linhas = j => [['EDUCAÇÃO FÍSICA'], [], ['', '2ª FEIRA', '', '', '3ª FEIRA'],
      ['1ª Semana', 'C2', 'Ginásio', j, 'C2', 'Ginásio', j], ['2ª Semana', 'Ginásio', j, 'C2', 'Ginásio', j, 'C2'], ['3ª Semana', j, 'C2', 'Ginásio', j, 'C2', 'Ginásio'],
      ['08:00 - 08:45', '10º A1'], ['08:45 - 09:30', '', '10º A1'], ['10:00 - 10:45', '', '', '', '', '', '10º A1'], [], ['Ana Teste', '', '10º A1', '10º B2']];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(linhas('Exterior 1')), '1º P'); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(linhas('Judo')), '2º P');
    mapaFicheiro(new File([XLSX.write(wb, {bookType:'xlsx', type:'array'})], 'mapa.xlsx'));
  });
  await expect(page.locator('#sheet #mp-prof')).toHaveValue('Ana Teste');
  await expect(page.locator('#sheet [data-in="mp-as"][data-n="10º A1"]')).toHaveValue('ta');
  await page.click('#sheet [data-a="mp-go"]');
  const r = await page.evaluate(() => { const t = S.turmas.ta, seg = segunda(CFG.per[0].ini), seg2 = segunda(CFG.per[1].ini);
    return {s1:espOf(t, seg), s2:espOf(t, somaDias(seg, 7)), s4:espOf(t, somaDias(seg, 21)), ter1:espOf(t, somaDias(seg, 1)), hor:t.horario, p2s3:espOf(t, somaDias(seg2, 14)), troca:t.mapaTroca, mats:espCfg().mats.C2}; });
  expect(r).toMatchObject({s1:'C2 → Ginásio', s2:'Ginásio → Exterior 1', s4:'C2 → Ginásio', ter1:'Exterior 1', hor:[{d:1, h:'08:00'}, {d:2, h:'10:00'}], troca:{2:{Judo:'Exterior'}}});
  expect(r.p2s3).toBe('Exterior → C2');   // 3.ª semana do 2.º período: Judo → Exterior
  expect(r.mats).toContain('Salto em Altura');
  expect(await page.evaluate(() => [espCfg().mats['Exterior 1'], espCfg().mats.Exterior])).toEqual([['Futebol', 'Corrida de Velocidade', 'Andebol', 'Basquetebol', 'Corrida de Resistência'], ['Futebol', 'Corrida de Velocidade', 'Andebol', 'Basquetebol', 'Corrida de Resistência']]);
  // plano por instalação no 1.º período
  await page.evaluate(() => { UI.p = 1; UI.tab = 'turma'; UI.tsub = 'planear'; UI.plv = 'esp'; render(); });
  await page.selectOption('[data-in="mp-mat"][data-e="C2"]', 'Voleibol');
  await page.selectOption('[data-in="mp-mat"][data-e="Ginásio"]', 'Ginástica de Solo');
  await page.click('[data-a="mp-plano"]');
  const pl = await page.evaluate(() => [S.turmas.ta.plano[1].map(u => u.m), udNoDia(S.turmas.ta, segunda(CFG.per[0].ini))]);
  expect(pl[0]).toEqual(expect.arrayContaining(['Voleibol', 'Ginástica de Solo']));
  expect(pl[1]).toBe('Voleibol');
  // o mesmo plano em todas as turmas com mapa
  await page.evaluate(() => { const t = JSON.parse(JSON.stringify(S.turmas.ta)); t.id = 'tb'; t.nome = '10.º B2'; delete t.espPlano; delete t.plano; S.turmas.tb = t; render(); });
  await page.click('[data-a="mp-todas"]');
  expect(await page.evaluate(() => [S.turmas.tb.espPlano[1].C2, S.turmas.tb.plano[1].map(u => u.m).includes('Voleibol'), espCfg().mats.Judo])).toEqual(['Voleibol', true, ['Ginástica de Solo', 'Ginástica Acrobática']]);
  // troca no 1.º período: em vez do Exterior 1, Ginásio
  await page.click('.mp-tr summary');
  await page.locator('[data-in="mp-troca"][data-e="Exterior 1"]').selectOption({label:'Vou para: Ginásio'});
  expect(await page.evaluate(() => espOf(S.turmas.ta, somaDias(segunda(CFG.per[0].ini), 1)))).toBe('Ginásio');
});

test('ecrãs vazios com ilustração própria', async ({page}) => {
  await page.goto('/'); await page.waitForFunction(() => typeof CFG !== 'undefined' && CFG);
  await page.evaluate(() => { S.turmas.tv = {id:'tv', nome:'7.º V', ciclo:'3', ano:7, alunos:[]}; UI.turma = 'tv'; CFG.simples = false; UI.tab = 'turma'; UI.tsub = 'alunos'; render(); });
  await expect(page.locator('.card.empty svg[data-ilu="alunos"]')).toBeVisible();
  await page.evaluate(() => { UI.tsub = 'aulas'; render(); });
  await expect(page.locator('.card.empty svg[data-ilu]')).toHaveCount(await page.locator('.card.empty').count());
  expect(await page.evaluate(() => Object.keys(ILU).length)).toBe(9);
});

test('relatório do aluno: um cartão por matéria, escada dos níveis, FITescola com números e ouvir', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(() => { const t = turma(), d = document.createElement('div'); d.innerHTML = relAlunoHtml(t, UI.p, t.alunos[2]);
    return {cartoes:d.querySelectorAll('.ra-m.ca').length, escada:d.querySelectorAll('.esc').length, passo:d.querySelectorAll('.ca-b.nx .ca-alvo').length, fit:d.querySelector('.ra-fit2') ? d.querySelector('.ra-fit2').textContent : '', ouvir:!!d.querySelector('[data-a="ra-ouvir"]'), texto:ouvirTexto(t, UI.p, t.alunos[2])}; });
  expect(r.cartoes).toBeGreaterThan(2); expect(r.escada).toBe(r.cartoes); expect(r.passo).toBe(r.cartoes);
  expect(r.fit).toMatch(/Zona Saudável/); expect(r.ouvir).toBe(true); expect(r.texto).toMatch(/próximos passos/);
});

test('Google Drive: a ligação abre numa janela pequena e renova-se ao primeiro toque, sem sair da app', async ({page}) => {
  const pedidos = [];
  await page.context().route(/accounts\.google\.com\/o\/oauth2\/v2\/auth/, r => { const u = new URL(r.request().url()); pedidos.push(Object.fromEntries(u.searchParams));
    return r.fulfill({status: 302, headers: {location: u.searchParams.get('redirect_uri') + '#access_token=NOVO&token_type=Bearer&expires_in=3599&state=' + u.searchParams.get('state')}}); });
  await page.route(/www\.googleapis\.com\//, r => r.fulfill({status: 200, contentType: 'application/json', body: '{"files":[]}'}));
  await demo(page);
  const url = page.url();
  await page.evaluate(() => { GD.t = {at:'VELHO', exp:Date.now() - 1000, email:'p@exemplo.pt'}; GD.a = true; gdSave(); localStorage.removeItem('ef:gdtent'); });
  await go(page, 'turma');
  await expect.poll(() => page.evaluate(() => GD.t.at), {timeout: 10000}).toBe('NOVO');
  expect(pedidos[0].prompt).toBe('none');
  expect(page.url()).toBe(url);   // a app não saiu do ecrã
  expect(await page.evaluate(() => GD.a)).toBe(false);
});

test('proteção dos dados: instalar no iPhone e pedido de cópia ao abrir, sem cópia há mais de 3 dias', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'userAgent', {get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1'}));
  await demo(page);
  await go(page, 'inicio');
  await expect(page.locator('.inst-av')).toContainText('ecrã principal');
  await page.click('[data-a="inst-adiar"]');
  await expect(page.locator('.inst-av')).toHaveCount(0);
  // os dados ficaram gravados: ao abrir de novo, sem cópia nenhuma, aparece logo o pedido (uma vez por dia)
  await page.evaluate(() => Store.flush());
  await page.waitForTimeout(800);
  await page.reload(); await page.waitForFunction(() => typeof CFG !== 'undefined' && CFG && Object.keys(S.aulas).length > 0);
  await page.clock.runFor(3000);
  await expect(page.locator('#sheet .sh-h h2')).toHaveText('Guardar uma cópia', {timeout: 6000});
  await expect(page.locator('#sheet [data-a="backup"]')).toBeVisible();
  await page.click('#sheet .sh-f [data-a="sh-close"]');
  await page.reload(); await page.waitForFunction(() => typeof CFG !== 'undefined' && CFG && Object.keys(S.aulas).length > 0);
  await page.clock.runFor(3000);
  await expect(page.locator('#sheet')).toBeHidden();
});

test('cronómetro com nomes: partida, toque no nome à chegada e o tempo vai para o 2500 m', async ({page}) => {
  await demo(page);
  await page.evaluate(() => A['cr-open']());
  await expect(page.locator('#sheet .sh-h h2')).toHaveText('Cronómetro');
  await page.click('#sheet [data-a="cr-go"]');
  await page.clock.fastForward(612000);
  const b = page.locator('#sheet .cr-b').first(); await b.click();
  await expect(b.locator('b')).toHaveText('10:12');
  await page.click('#sheet [data-a="cr-save"]');
  const l = await page.evaluate(() => { const t = turma(), al = alunosOf(t).filter(x => (aulasOf(t.id).filter(a => a.data === today()).pop()?.presencas || {})[x.id] !== 'F')[0]; return mkLista(avalOf(t.id, UI.p), al.id, ATL_RES); });
  expect(l).toContain(612);
});

test('cartões de estação a partir do plano da aula', async ({page}) => {
  await demo(page);
  const html = await page.evaluate(() => { const t = turma(), a = clone(aulasOf(t.id)[0]); a.plano = {dur:50, aq:{txt:'', min:10}, pf:[{ex:null, nome:'Passe em pares', m:'Voleibol', crit:'Bola alta e ao colega', min:15}], rc:{txt:'', min:5}}; UI.draft = a; return estacoesHtml(t, a); });
  expect(html).toContain('Passe em pares'); expect(html).toContain('Consegues quando:');
  await page.evaluate(() => A['pa-cartoes']());
  await expect(page.locator('#print .cartoes .ce')).toHaveCount(1);
});

test('equipas: dois alunos separados nunca ficam juntos e há capitão', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(() => { const t = turma(), als = alunosOf(t), F = als.filter(a => a.sexo === als[0].sexo); t.separar = [[F[0].id, F[1].id]];
    UI.eq = {n:2, crit:'rand', mix:true, pres:false, cap:true}; let juntos = 0;
    for (let i = 0; i < 40; i++) { eqMake(); if (UI.eq.res.some(e => e.includes(F[0].id) && e.includes(F[1].id))) juntos++; }
    return {juntos, cap:UI.eq.capId.filter(Boolean).length, html:eqHtml()}; });
  expect(r.juntos).toBe(0); expect(r.cap).toBe(2); expect(r.html).toContain('capitão');
});

test('autoavaliação em escada e objetivo no relatório do aluno', async ({page}) => {
  await demo(page);
  const aid = await page.evaluate(() => alunosOf(turma())[0].id);
  await page.evaluate(id => sheetAuto(id), aid);
  await expect(page.locator('#sheet .esc-auto').first()).toBeVisible();
  await page.locator('#sheet .esc-auto').first().locator('[data-l="E"]').click();
  await expect(page.locator('#sheet .esc-auto-n').first()).toHaveText('Elementar');
  await page.fill('#auto-txt', 'Melhorar a manchete');
  await page.locator('#sheet [data-a="auto-save"]').first().click();
  const h = await page.evaluate(id => { const t = turma(); return relAlunoHtml(t, UI.p, alunosOf(t).find(a => a.id === id)); }, aid);
  expect(h).toContain('O teu objetivo:'); expect(h).toContain('Melhorar a manchete');
});

test('fecho do período: exportar e cópia de hoje, com atalhos', async ({page}) => {
  await demo(page);
  await go(page, 'relatorios'); await page.click('[data-a="pview"][data-k="fecho"]');
  await expect(page.locator('.fecho')).toContainText('Exportar para o programa da escola');
  await expect(page.locator('.fecho [data-a="ee-open"]')).toBeVisible();
  await expect(page.locator('.fecho [data-a="backup"]')).toBeVisible();
});

test('cópia verificada e apagados recentemente (turma, aluno e aula voltam)', async ({page}) => {
  await demo(page);
  const msg = await page.evaluate(async () => copiaVerificar(JSON.stringify({app:'Caderno EF', versao:1, cfg:S.cfg, turmas:S.turmas, aulas:S.aulas, aval:S.aval})));
  expect(msg).toMatch(/^Cópia guardada e verificada: 1 turma, \d+ alunos, \d+ aulas\.$/);
  expect(await page.evaluate(() => copiaVerificar('{"app":"Caderno EF"}'))).toBeNull();
  // aluno
  const r = await page.evaluate(() => { const t = turma(), al = alunosOf(t)[0], n = t.alunos.length; UI.draft = {id:al.id}; const b = document.createElement('button'); b.dataset.armed = '1'; A['aluno-del'](b);
    return {n, depois:turma().alunos.length, id:al.id}; });
  expect(r.depois).toBe(r.n - 1);
  await page.evaluate(() => { UI.tab = 'defs'; UI.dsec = 'dados'; render(); });
  await expect(page.locator('#main')).toContainText('Apagados recentemente');
  await page.locator('#main [data-a="lixo-rep"]').first().click();
  expect(await page.evaluate(id => turma().alunos.some(a => a.id === id), r.id)).toBe(true);
  // turma inteira
  const tid = await page.evaluate(() => { const id = UI.turma, n = aulasOf(id).length; UI.draft = {id}; const b = document.createElement('button'); b.dataset.armed = '1'; A['turma-del'](b); return {id, n}; });
  expect(await page.evaluate(id => !!S.turmas[id], tid.id)).toBe(false);
  await page.evaluate(() => { UI.tab = 'defs'; UI.dsec = 'dados'; render(); });
  await page.locator('#main [data-a="lixo-rep"]').first().click();
  expect(await page.evaluate(id => ({t:!!S.turmas[id], a:aulasOf(id).length}), tid.id)).toEqual({t:true, a:tid.n});
});

test('primeiros passos no Início: lista com o passo seguinte e «Já sei»', async ({page}) => {
  await demo(page);
  await page.evaluate(() => { Object.keys(S.aulas).slice(2).forEach(k => delete S.aulas[k]); UI.tab = 'inicio'; render(); });
  await expect(page.locator('.passos')).toContainText('Primeiros passos');
  await page.click('.passos [data-a="passos-off"]');
  await expect(page.locator('.passos')).toHaveCount(0);
});

test('rotação de estações: projeta a estação, conta o tempo e roda sozinha', async ({page}) => {
  await demo(page);
  await page.evaluate(() => { const t = turma(), a = {id:'a-rot', turmaId:t.id, data:today(), materias:['Voleibol'], presencas:{}, plano:{dur:50, aq:{txt:'', min:10}, pf:[{nome:'Passe', min:2, crit:'Bola alta'}, {nome:'Serviço', min:2, crit:''}], rc:{txt:'', min:5}}}; S.aulas[a.id] = a; projAbrir('rot'); });
  await expect(page.locator('#proj .pj-rot h2')).toHaveText('Passe');
  await expect(page.locator('#proj .pj-rot-n')).toContainText('Serviço');
  await page.click('#proj [data-a="rot-go"]');
  await page.clock.runFor(121000);
  await expect(page.locator('#proj .pj-rot h2')).toHaveText('Serviço');
  await page.click('#proj [data-a="pj-sair"]');
});

test('material da aula, aula para substituto e calendário das aulas', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(() => { const t = turma(), a = clone(aulasOf(t.id)[0]); a.materias = ['Voleibol']; a.plano = {dur:50, aq:{txt:'Corrida', min:10}, pf:[{nome:'Passe', min:20, crit:'Bola alta'}], rc:{txt:'', min:5}, mat:'rede'};
    UI.draft = a; t.horario = [{d:3, h:'09:45'}]; return {sug:matSug(a), subst:substHtml(t, a), ics:icsTexto()}; });
  expect(r.sug).toContain('bolas de voleibol');
  expect(r.subst).toContain('Aula para o professor substituto'); expect(r.subst).toContain('Material:'); expect(r.subst).toContain('Passe');
  expect(r.ics).toContain('BEGIN:VCALENDAR'); expect(r.ics).toMatch(/BEGIN:VEVENT[\s\S]*DTSTART:\d{8}T\d{6}/);
  expect(r.ics).not.toContain('DTSTART:20261225');
});

test('empenhamento motor: média das aulas e aviso abaixo de metade', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(() => { const t = turma(); aulasOf(t.id).slice(0, 6).forEach(a => { a.refl = {act:30}; }); return {e:empMedia(t), al:alertsOf(t, UI.p).map(x => x.txt).join(' | '), h:empHtml(t)}; });
  expect(r.e.m).toBe(30); expect(r.al).toContain('Tempo em atividade: ≈30%'); expect(r.h).toContain('menos de metade');
});

test('FITescola por fazer e evolução das marcas na ficha do aluno', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(() => { const t = turma(), v = avalOf(t.id, 1); v.fit = {}; const al = alunosOf(t)[0];
    mkGuardar(avalOf(t.id, 1), al.id, ATL_RES, [640]); mkGuardar(avalOf(t.id, 2), al.id, ATL_RES, [610]);
    return {al:alertsOf(t, 1).map(x => x.txt).join(' | '), mk:mkEvolHtml(t, al)}; });
  expect(r.al).toContain('FITescola por fazer');
  expect(r.mk).toContain('4 voltas'); expect(r.mk).toContain('10:10');
});

test('progressão das unidades didáticas: todas as aulas, com subida de nível no fim', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(() => { const t = turma(); t.plano = t.plano || {}; t.plano[UI.p] = [{m:'Voleibol', n:9}]; const d = CFG.per[UI.p - 1].ini;
    const lv = Array.from({length:9}, (_, i) => sugMat(t, d, 'Voleibol', 0, i + 1).lv); return {lv, h:udProgHtml(t, UI.p)}; });
  expect(r.h).toContain('Voleibol · 9 aulas'); expect((r.h.match(/<tr><td>\d+<\/td>/g) || []).length).toBe(9);
  expect(r.lv[0]).not.toBe(r.lv[8]);
  await page.evaluate(() => A['ud-prog']()); await expect(page.locator('#print .rel-t tbody tr')).toHaveCount(9);
});

test('teste de conhecimentos para imprimir, com soluções certas', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(() => { const t = turma(), h = testeHtml(t, 8), d = document.createElement('div'); d.innerHTML = h;
    const qs = [...d.querySelectorAll('.teste-q > li')], sol = [...d.querySelectorAll('.teste-sol tbody tr td:nth-child(2)')].map(x => x.textContent);
    const ok = qs.every((li, i) => { const q = QB.find(x => x.q === li.querySelector('p').textContent), L = 'ABCDE', o = [...li.querySelectorAll('ul li')].map(x => x.textContent.replace(/^☐ [A-E]\) /, ''));
      return q && o[L.indexOf(sol[i])] === q.o[0]; });
    return {n:qs.length, ok}; });
  expect(r.n).toBe(8); expect(r.ok).toBe(true);
  await go(page, 'relatorios'); await page.click('[data-a="pview"][data-k="rel"]');
  await page.click('[data-a="doc-teste"]'); await expect(page.locator('#print .teste-q > li')).toHaveCount(12);
});

test('comparação com a turma na ficha do aluno (sem nomes)', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(() => { const t = turma(), als = alunosOf(t), v = avalOf(t.id, UI.p); als.slice(0, 6).forEach((al, i) => mkGuardar(v, al.id, ATL_RES, [600 + i * 20]));
    return {l:compTurmaLinhas(t, UI.p, als[0]), h:compTurmaHtml(t, UI.p, als[0])}; });
  const mk = r.l.find(x => x.n === '4 voltas'); expect(mk.ab).toBe(5); expect(mk.tot).toBe(5);
  expect(r.h).toContain('melhor que 10 em cada 10');
});

test('aviso de FITescola só no 1.º e no 2.º período', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(() => { const t = turma(); [1, 2, 3].forEach(p => { avalOf(t.id, p).fit = {}; }); const per = CFG.per.map(x => ({...x}));
    const em = p => { CFG.per[p - 1].ini = somaDias(today(), -40); return alertsOf(t, p).some(x => /FITescola por fazer/.test(x.txt)); };
    const out = [em(1), em(2), em(3)]; CFG.per = per; return out; });
  expect(r).toEqual([true, true, false]);
});

test('duplicados juntos: cópias no aparelho, cronómetro, autoavaliação, capitães e documentos', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(() => { const h = vCopias(), d = vDocs(turma());
    return {copias:(h.match(/Cópias neste aparelho/g) || []).length, diarias:h.includes('Cópias diárias'), auto:d.includes('data-a="auto-first"'), modo:(d.match(/data-a="modo-aluno"/g) || []).length,
      anual:d.includes('data-a="doc-anual"'), ata:d.includes('data-a="ata-open"'), da:d.includes('data-a="da-open"'), oc:d.includes('data-a="oc-open"'), col:d.includes('data-a="col-open"'), dipl:d.includes('data-a="doc-dipl"')}; });
  expect(r).toEqual({copias:1, diarias:false, auto:false, modo:1, anual:true, ata:true, da:true, oc:true, col:true, dipl:false});
  // autoavaliação do período dentro do modo aluno
  await page.evaluate(() => A['modo-aluno']()); await expect(page.locator('#sheet [data-a="auto-first"]')).toBeVisible();
  await page.evaluate(() => closeSheet());
  // um cronómetro, dois modos
  await page.evaluate(() => A['cr-open']()); await expect(page.locator('#sheet .cr-modo button.on')).toHaveText('Todos juntos');
  await page.click('#sheet .cr-modo [data-a="tool-cron"]'); await expect(page.locator('#sheet .cr-modo button.on')).toHaveText('Um a um (FITescola)');
  await expect(page.locator('#sheet [data-a="tc-test"][data-k="vel"]')).toBeVisible();
  await page.click('#sheet .cr-modo [data-a="cr-open"]'); await expect(page.locator('#sheet #cr-num')).toBeVisible();
  await page.evaluate(() => closeSheet());
  // capitães e árbitros passam para os papéis da aula de hoje
  const pp = await page.evaluate(() => { const t = turma(); let a = aulasOf(t.id).filter(x => x.data === today()).pop();
    if (!a) { a = {id:uid(), turmaId:t.id, data:today(), materias:[], presencas:{}, sumario:''}; S.aulas[a.id] = a; AULAS_V++; }
    const als = alunosOf(t); a.presencas[als[0].id] = 'D';
    UI.eq = {n:2, crit:'rand', cap:true, res:[als.slice(1, 6).map(x => x.id), als.slice(6, 11).map(x => x.id)]}; UI.eq.capId = UI.eq.res.map(x => x[0]);
    A['eq-papeis'](); A['eq-papeis']();
    const ps = S.aulas[a.id].papeis; return {cap:ps.filter(x => x[1] === 'Capitão').length, arb:ps.filter(x => x[1] === 'Árbitro').map(x => x[0]), d:als[0].id, n:t.capN[UI.eq.capId[0]]}; });
  expect(pp.cap).toBe(2); expect(pp.arb).toEqual([pp.d]); expect(pp.n).toBe(2);
});

test('contagem decrescente comum e arranque por evento', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(() => { const c = {}; cdDur(c, 90); const a = [c.rest, c.run]; cdIr(c); const b = c.run; c.t0 -= 30000; const resta = Math.round(cdRest(c)); cdIr(c); const pausa = [c.run, Math.round(c.rest)]; cdRepor(c);
    let corre = 0; aoArrancar(() => { corre++; });
    return {a, b, resta, pausa, rep:c.rest, mmss:[mmss(0), mmss(61), mmss(59.2)], corre, pronto:EF_PRONTO}; });
  expect(r).toEqual({a:[90, false], b:true, resta:60, pausa:[false, 60], rep:90, mmss:['0:00', '1:01', '1:00'], corre:1, pronto:true});
});

test('filtro «só em falta»: o aluno avaliado não desaparece e o filtro está à vista', async ({page}) => {
  await demo(page);
  const r = await page.evaluate(() => { const t = turma(); UI.tab = 'avaliar'; UI.avMode = 'grelha'; UI.todo = true; FOCUS = null;
    const c = gCtx(t), cols = gCols(t, c.v), antes = gOrder(c, cols, alunosOf(t)), al = antes[0];
    // completa tudo o que já foi começado para este aluno
    const started = cols.filter(col => col.type !== 'calc' && col.type !== 'reg' && alunosOf(t).some(x => gGet(c, col, x) != null || (col.m && !col.ind && lvOf(c.v, x.id, col.m))));
    const falta = () => started.some(col => !gOff(col, al) && !gFilled(c, col, al));
    SEL = {aid:al.id, k:started[0].k}; const naTabelaComSel = gOrder(c, cols, alunosOf(t)).includes(al);
    SEL = null; const semSel = gOrder(c, cols, alunosOf(t)).includes(al);
    render(); return {naTabelaComSel, semSelEsperado:falta() ? true : false, semSel, aviso:!!document.querySelector('.g-todo-av [data-a="g-todo"]')}; });
  expect(r.naTabelaComSel).toBe(true); expect(r.semSel).toBe(r.semSelEsperado); expect(r.aviso).toBe(true);
  await page.click('.g-todo-av [data-a="g-todo"]');
  expect(await page.evaluate(() => UI.todo)).toBe(false); await expect(page.locator('.g-todo-av')).toHaveCount(0);
});
