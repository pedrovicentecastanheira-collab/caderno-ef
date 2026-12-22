/* ---------- modo simples: só o essencial à vista; o resto liga-se em «Mais ferramentas» ---------- */
// Com o modo simples, as ferramentas abaixo ficam escondidas até o professor as ligar (⚙ › Mais › Mais ferramentas).
// Esconde-se só a entrada (o botão); os dados ficam como estão e voltam a aparecer ao ligar a ferramenta.
// Instalações novas começam em modo simples; quem já usava a app recebe um convite no Início e escolhe.
const FERR = [
  ['fases', 'Fases do salto', 'Salto em altura, minitrampolim e plinto divididos em fases, com o erro e a correção.', ['.fs-ab', '[data-a="ob-modo"][data-k="fases"]', '[data-a="fs-proj"]']],
  ['proj', 'Projetar', 'Cronómetro, estações, equipas e demonstrações em ecrã grande.', ['[data-a="proj"]', '[data-a="vd-open"]']],
  ['pav', 'Aula no pavilhão', 'A aula em ecrã inteiro, com botões grandes.', ['[data-a="pv-open"]']],
  ['varios', 'Aplicar a vários', 'O mesmo registo a vários alunos de uma vez.', ['[data-a="av-open"]']],
  ['oc', 'Ocorrências e material', 'Lesões, mal-estar, comportamento e material emprestado.', ['[data-a="oc-open"]', '[data-a="emp-add"]']],
  ['dif', 'Estações por nível', 'Exercícios diferentes para cada grupo de nível.', ['[data-a="dif-on"]']],
  ['papeis', 'Papéis na aula', 'Capitão, árbitro, responsável pelo material…', ['[data-a="pa-add"]', '[data-a="pa-pick"]']],
  ['aluno', 'Modo aluno', 'Autoavaliação, questionários e banco de perguntas no telemóvel do aluno.', ['[data-a="modo-aluno"]', '[data-a="qb-open"]']],
  ['voz', 'Avaliar por voz', '«Ana, receção, consegue» ditado ao telemóvel.', ['[data-a="vz-mic"]']],
  ['notasvoz', 'Notas de voz', 'Uma nota gravada na ficha do aluno.', ['[data-a="voz-rec"]']],
  ['rub', 'Rúbricas', 'Grelhas de critérios próprias, para avaliar e para autoavaliação.', ['[data-a="g-lay"][data-k="rub"]', '[data-a="ki-rub"]']],
  ['mapa', 'Mapa da turma', 'Mapa de calor das competências que a turma mais precisa de trabalhar.', ['[data-a="g-lay"][data-k="mapa"]']],
  ['cartoes', 'Cartões', 'Arrastar alunos entre níveis.', ['[data-a="g-lay"][data-k="cartoes"]']],
  ['pfit', 'Planos de aptidão física', 'Plano individual para quem está fora da zona saudável.', ['[data-a="pfit-new"]']],
  ['docs', 'Passaportes, desafios e diplomas', 'Documentos extra para os alunos.', ['[data-a="pass-go"]', '[data-a="doc-dipl"]', '[data-a="des-edit"]']],
  ['qq', 'Quem é quem?', 'Jogo para decorar os nomes pelas fotografias.', ['[data-a="qq-open"]']],
  ['grupo', 'Partilha com o grupo de EF', 'Partilhar planos e ver o caderno de um colega.', ['[data-a="grupo"]', '[data-a="pkg-exp"]']]
];
const simplesOn = () => !!(CFG && CFG.simples);
const ferrOn = k => !simplesOn() || !!((CFG.ferr || {})[k]);
// uma regra por ferramenta: escondida quando o corpo tem a classe f-off-<chave>
(function ferrCss() { const st = document.createElement('style'); st.id = 'ferr-css';
  st.textContent = FERR.map(([k, , , ss]) => ss.map(s => `body.f-off-${k} ${s}`).join(',') + '{display:none!important}').join('\n'); document.head.appendChild(st); })();
function ferrAplicar() { if (!CFG) return; FERR.forEach(([k]) => document.body.classList.toggle('f-off-' + k, !ferrOn(k))); document.body.classList.toggle('simples', simplesOn()); }
{ const _r = render; render = function () { ferrAplicar(); return _r.apply(this, arguments); }; }
{ const _dc = defaultCfg; defaultCfg = function () { return Object.assign(_dc.apply(this, arguments), {simples:true}); }; }

/* ⚙ › Mais › Mais ferramentas */
DSECS.push(['ferr', 'Ferramentas', []]);
DEXTRA.ferr = () => vFerramentas();
{ const g = DGRUPOS.find(x => x[0] === 'mais'); if (g && !g[2].includes('ferr')) g[2].push('ferr'); }
function vFerramentas() {
  const on = simplesOn();
  return `<div class="sec-h"><h2>Mais ferramentas</h2></div><div class="card form">
    <label class="fr-sw"><input type="checkbox" data-in="fr-simples"${on ? ' checked' : ''}> <span><b>Modo simples</b><span class="small muted">Mostra só o essencial: aulas, presenças, observar, notas e relatórios. As ferramentas abaixo aparecem quando as ligar.</span></span></label></div>
    <div class="list fr-l${on ? '' : ' fr-todas'}">${FERR.map(([k, n, d]) => `<label class="li fr-li"><input type="checkbox" data-in="fr-t" data-k="${k}"${ferrOn(k) ? ' checked' : ''}${on ? '' : ' disabled'}> <span class="who"><b>${esc(n)}</b><span class="meta">${esc(d)}</span></span></label>`).join('')}</div>
    ${on ? '' : '<p class="hint">Com o modo simples desligado, todas as ferramentas aparecem.</p>'}`;
}
// convite no Início para quem já usava a app antes do modo simples
function iniSimplesAv() {
  if (!CFG || CFG.simples !== undefined || !Object.keys(S.turmas).length) return '';
  return `<div class="card fr-conv"><b>Quer uma app mais simples?</b><p class="small" style="margin:4px 0 8px">O modo simples mostra só o essencial do dia a dia. As outras ferramentas continuam disponíveis e ligam-se uma a uma em ⚙ › Mais › Mais ferramentas.</p>
    <div class="btn-row"><button class="btn primary" data-a="fr-sim">Experimentar</button><button class="btn" data-a="fr-nao">Manter como está</button></div></div>`;
}
const frGravar = () => { Store.save('cfg', CFG); render(); };
Object.assign(A, {
  'fr-sim': () => { CFG.simples = true; frGravar(); toast('Modo simples ligado. Pode ligar ferramentas em ⚙ › Mais › Mais ferramentas.'); },
  'fr-nao': () => { CFG.simples = false; frGravar(); }
});
document.addEventListener('change', e => { const el = e.target; if (!el || !el.dataset) return;
  if (el.dataset.in === 'fr-simples') { CFG.simples = el.checked; frGravar(); }
  else if (el.dataset.in === 'fr-t') { CFG.ferr = CFG.ferr || {}; if (el.checked) CFG.ferr[el.dataset.k] = true; else delete CFG.ferr[el.dataset.k]; frGravar(); }
});
