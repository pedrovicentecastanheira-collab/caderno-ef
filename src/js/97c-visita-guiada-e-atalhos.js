/* ---------- ajuda passo a passo em cada ecrã e atalhos feitos com o uso ---------- */
// Visita guiada: no «?» de cada ecrã, «Mostrar como» destaca, um a um, os botões principais com uma frase curta.
// Os passos cujo botão não está à vista são saltados, por isso a visita nunca fica presa.
// Atalhos: o caderno conta (só neste aparelho, sem enviar nada) as ações que o professor mais usa e mostra no
// Início as 4 mais usadas de uma lista segura.

const VISITAS = {
  inicio:[['[data-a="ini-turma"]', 'Toque numa turma para a abrir.'], ['[data-a^="ini-alert"]', 'Os avisos levam ao sítio onde se resolve cada coisa.'], ['[data-a="backup"]', 'Guardar uma cópia. Com o Google Drive ligado é automática.'], ['[data-a="pesq"]', 'Pesquisar alunos, turmas ou ações.'], ['[data-a="ini-pers"]', 'Escolher o que aparece no Início.']],
  aulas:[['[data-a="aula-new"]', 'Registar a aula de hoje.'], ['[data-a="pp-plano"]', 'Planear o período: matérias e número de aulas.'], ['[data-a="sum-open"]', 'Sumários prontos a colar no programa da escola.'], ['[data-a="pp-fecho"]', 'O fecho do período, passo a passo.'], ['[data-a="tsub"][data-k="alunos"]', 'A lista de alunos e a ficha de cada um.']],
  'aula-durante':[['[data-a="ma-allp"]', 'Todos presentes de uma vez; depois toque só em quem falta.'], ['[data-a="obs-hoje"]', 'Observar hoje: os alunos observados há mais tempo.'], ['[data-a="ma-obs"]', 'Observar: ✓ ou ✗ nas competências; o nível propõe-se sozinho.'], ['[data-a="pv-open"]', 'A aula no pavilhão, em ecrã inteiro.'], ['[data-a="ma-st"][data-k="depois"]', 'No fim: sumário e reflexão.']],
  avaliar:[['[data-a="cell"]', 'Toque numa célula e escolha o valor em baixo.'], ['[data-a="gcol-ir"]', 'Saltar para uma matéria.'], ['[data-a="g-opcoes"]', 'Escolher o que aparece e os filtros.'], ['[data-a="siglas"]', 'O que quer dizer cada sigla.'], ['[data-a="g-vistas"]', 'Outras vistas: cartões, uma coluna, mapa de calor.']],
  relatorios:[['[data-a="pview"][data-k="pauta"]', 'A pauta da turma.'], ['[data-a="pview"][data-k="fecho"]', 'O fecho: o que falta, casos a rever e documentos.'], ['[data-a="xlsx"]', 'Exportar para Excel.']],
  aluno:[['[data-a="porque"]', 'Porquê esta nota: de onde vem e o que falta para subir.']]
};
const VG = {i:0, passos:[]};
function visitaPassos() { return (VISITAS[ajudaChave()] || []).map(([sel, txt]) => ({el:[...document.querySelectorAll(sel)].find(e => e.offsetParent), txt})).filter(x => x.el); }
function visitaFim() { const o = $('#vg'); if (o) o.remove(); document.querySelectorAll('.vg-alvo').forEach(e => e.classList.remove('vg-alvo')); VG.passos = []; }
function visitaMostra() {
  const x = VG.passos[VG.i]; if (!x) { visitaFim(); return; }
  document.querySelectorAll('.vg-alvo').forEach(e => e.classList.remove('vg-alvo'));
  x.el.classList.add('vg-alvo'); x.el.scrollIntoView({block:'center', behavior:'smooth'});
  let o = $('#vg'); if (!o) { o = document.createElement('div'); o.id = 'vg'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Visita guiada'); document.body.appendChild(o); }
  o.innerHTML = `<span class="small muted">${VG.i + 1} de ${VG.passos.length}</span><p>${esc(x.txt)}</p><div class="btn-row"><button class="btn sm" data-a="vg-fim">Sair</button><button class="btn primary sm" data-a="vg-seg">${VG.i + 1 < VG.passos.length ? 'Seguinte' : 'Terminar'}</button></div>`;
  setTimeout(() => { const b = o.querySelector('[data-a="vg-seg"]'); if (b) b.focus(); }, 50);
}
Object.assign(A, {
  'vg-ir': () => { closeSheet(); setTimeout(() => { VG.passos = visitaPassos(); VG.i = 0; if (!VG.passos.length) { toast('Neste ecrã não há passos para mostrar.'); return; } visitaMostra(); }, 250); },
  'vg-seg': () => { VG.i++; visitaMostra(); },
  'vg-fim': () => visitaFim()
});
{ const _sa = sheetAjuda; sheetAjuda = function () { _sa.apply(this, arguments);
  if (!(VISITAS[ajudaChave()] || []).length) return; const f = $('#sheet .sh-f'); const b = `<button class="btn" data-a="vg-ir">Mostrar como</button>`;
  if (f) f.insertAdjacentHTML('afterbegin', b); else { const c = $('#sheet .aj'); if (c) c.insertAdjacentHTML('beforeend', `<div class="btn-row">${b}</div>`); } }; }
{ const _r = render; render = function () { if (VG.passos.length) visitaFim(); return _r.apply(this, arguments); }; }

/* Atalhos feitos com o uso */
const ATALHOS_USO = {'obs-rapida':'Observar', 'cr-open':'Cronómetro', 'sum-open':'Sumários', 'xlsx':'Pauta em Excel', 'backup':'Guardar cópia', 'aula-new':'Registar aula', 'siglas':'Siglas', 'pp-fecho':'Fecho do período', 'modo-aluno':'Modo aluno', 'proj':'Projetar'};
function usoConta(a) { if (!ATALHOS_USO[a]) return; try { const u = JSON.parse(localStorage.getItem('ef:uso') || '{}'); u[a] = (u[a] || 0) + 1; localStorage.setItem('ef:uso', JSON.stringify(u)); } catch (e) {} }
document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-a]'); if (el && !el.closest('.atalhos')) usoConta(el.dataset.a); }, true);
function atalhosHtml() {
  let u = {}; try { u = JSON.parse(localStorage.getItem('ef:uso') || '{}'); } catch (e) {}
  const xs = Object.entries(u).filter(([a, n]) => ATALHOS_USO[a] && A[a] && n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 4);
  if (xs.length < 2 || !turma()) return '';
  return `<div class="card atalhos"><span class="eyebrow">O que mais usa</span><div class="btn-row">${xs.map(([a]) => `<button class="btn" data-a="${esc(a)}">${esc(ATALHOS_USO[a])}</button>`).join('')}</div></div>`;
}
{ const _vi = vInicio; vInicio = function () { const h = _vi.apply(this, arguments), x = atalhosHtml(); if (!x) return h; const i = h.indexOf('<!--S:agora-->'); return i >= 0 ? h.slice(0, i) + x + h.slice(i) : x + h; }; }
