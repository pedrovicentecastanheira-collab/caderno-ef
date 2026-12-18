/* ---------- mais objetiva: Definições em 4 grupos, uma vista principal no Avaliar, Início com o essencial ---------- */

/* 1. Definições: 4 grupos; dentro de cada um, as secções em separadores pequenos */
const DGRUPOS = [['escola', 'A minha escola', ['turmas', 'ano', 'escola']], ['aval', 'Avaliação', ['fit', 'grupo']], ['copias', 'Cópias e dados', ['sync', 'dados', 'priv']], ['mais', 'Mais', ['lemb', 'ver', 'diag']]];
const dGrupoDe = k => DGRUPOS.find(g => g[2].includes(k)) || DGRUPOS[0];
{ const _vd = vDefs; vDefs = function (t) {
  const h = _vd(t), g = dGrupoDe(UI.dsec || 'turmas'), nome = Object.fromEntries(DSECS.map(x => [x[0], x[1]]));
  const chips = `<div class="chips dgr" role="tablist">${DGRUPOS.map(([k, n, ks]) => `<button class="chip ${g[0] === k ? 'on' : ''}" role="tab" aria-selected="${g[0] === k}" data-a="dsec" data-k="${ks.includes(UI.dsec) ? UI.dsec : (UI.dsecG || {})[k] || ks[0]}">${n}</button>`).join('')}</div>`
    + (g[2].length > 1 ? `<div class="seg dsub" role="group" aria-label="${esc(g[1])}">${g[2].map(k => `<button data-a="dsec" data-k="${k}" class="${(UI.dsec || 'turmas') === k ? 'on' : ''}">${esc(k === 'escola' ? 'Escola' : nome[k])}</button>`).join('')}</div>` : '');
  return h.replace(/<div class="chips">[\s\S]*?<\/div>/, chips);
}; }
{ const _ds = A['dsec']; A['dsec'] = el => { const g = dGrupoDe(el.dataset.k); UI.dsecG = Object.assign({}, UI.dsecG, {[g[0]]:el.dataset.k}); _ds(el); }; }

/* 2. Avaliar: uma vista principal; as outras em «Outras vistas» */
const GVISTAS = [['tabela', 'Tabela', 'Todos os alunos e domínios numa tabela.'], ['coluna', 'Uma coluna', 'Uma coluna de cada vez, boa no telemóvel.'], ['cartoes', 'Cartões', 'Arrastar alunos entre níveis.'], ['mapa', 'Mapa', 'O que a turma domina, competência a competência.'], ['rub', 'Rúbricas', 'Trabalhos e apresentações por critérios.'], ['dominio', 'Aluno a aluno', 'Um aluno de cada vez, com tudo.']];
{ const _gl = gLayout; gLayout = function () { return UI.glay || CFG.glayPadrao || _gl(); }; }
{ const _gt = gToolbar; gToolbar = function (doms) {
  const h = _gt(doms), lay = UI.avMode === 'dominio' ? 'dominio' : gLayout(), v = GVISTAS.find(x => x[0] === lay) || GVISTAS[0];
  return h.replace(/<div class="seg gt-lay"[\s\S]*?<\/div>/, `<button class="btn gt-vista" data-a="g-vistas" aria-haspopup="dialog" title="Mudar de vista">${GICO[v[0]] || ''}<span>${esc(v[1])}</span><span class="gt-v" aria-hidden="true">▾</span></button>`);
}; }
function sheetVistas() {
  const lay = UI.avMode === 'dominio' ? 'dominio' : gLayout(), pad = CFG.glayPadrao;
  openSheet('Vistas da avaliação', `<div class="list vistas">${GVISTAS.map(([k, n, d]) => `<button class="li${lay === k ? ' on' : ''}" data-a="g-lay" data-k="${k}"><span class="vi" aria-hidden="true">${GICO[k] || ''}</span><span class="who"><b>${esc(n)}${pad === k ? ' <span class="tag">principal</span>' : ''}</b><span class="meta">${esc(d)}</span></span></button>`).join('')}</div>
    ${lay !== 'dominio' && pad !== lay ? `<button class="btn" data-a="g-vista-pad" data-k="${lay}">Usar sempre «${esc((GVISTAS.find(x => x[0] === lay) || [])[1] || '')}» ao abrir</button>` : ''}`);
}
Object.assign(A, {
  'g-vistas': () => sheetVistas(),
  'g-vista-pad': el => { CFG.glayPadrao = el.dataset.k; Store.save('cfg', CFG); closeSheet(); toast('Vista principal guardada.'); render(); }
});
{ const _gl = A['g-lay']; A['g-lay'] = el => { if (!$('#sheet').hidden) closeSheet(); _gl(el); }; }

/* 3. Início com o essencial: agora, atenção, agenda e turmas. O resto liga-se em «Personalizar o Início». */
const INI_OFF_PAD = ['semana', 'dispensas', 'ultimas'], INI_ORD_PAD = ['agora', 'alertas', 'agenda', 'turmas'];
{ const _vi = vInicio; vInicio = function () {
  if (UI.iniOff != null || UI.iniOrd != null) return _vi();
  UI.iniOff = INI_OFF_PAD; UI.iniOrd = INI_ORD_PAD; try { return _vi(); } finally { delete UI.iniOff; delete UI.iniOrd; }
}; }
{ const _sp = sheetIniPers; sheetIniPers = function () { if (UI.iniOff == null && UI.iniOrd == null) { UI.iniOff = INI_OFF_PAD.slice(); UI.iniOrd = INI_ORD_PAD.slice(); } return _sp(); }; }
