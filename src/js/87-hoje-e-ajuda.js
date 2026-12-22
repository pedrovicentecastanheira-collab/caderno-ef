/* ---------- «Hoje» no Início, passo seguinte sempre à mão na aula, e ajuda «?» em cada ecrã ---------- */

/* 1. Hoje: as aulas do dia, o que falta em cada uma e um botão para continuar */
// Uma linha por turma com aula hoje no horário: «Por registar», «Falta o sumário» ou «Feita».
function vHojeLista(all) {
  const vistas = new Set(), xs = all.filter(x => !vistas.has(x.t.id) && vistas.add(x.t.id)); if (!xs.length) return '';
  return `<div class="hj-l" role="list" aria-label="Aulas de hoje"><span class="eyebrow">Hoje</span>${xs.map(x => { const a = aulasOf(x.t.id).find(y => y.data === today());
    const [st, cls, bt] = !a ? ['Por registar', 'nx', `<button class="btn sm" data-a="hoje-go" data-id="${esc(x.t.id)}">Registar</button>`]
      : !(a.sumario || '').trim() ? ['Falta o sumário', 'nx', `<button class="btn sm" data-a="hj-cont" data-id="${esc(x.t.id)}">Continuar</button>`]
      : ['Feita', 'ok', `<button class="link" data-a="hoje-go" data-id="${esc(x.t.id)}">Abrir</button>`];
    return `<div class="hj-r" role="listitem"><b class="num-t">${esc(x.h)}</b><span class="hj-t">${esc(x.t.nome)}</span><span class="hj-s ${cls}">${cls === 'ok' ? '✓ ' : ''}${st}</span>${bt}</div>`; }).join('')}</div>`;
}
A['hj-cont'] = el => { A['hoje-go'](el); UI.mstep = 'depois'; render(); window.scrollTo(0, 0); };

/* 3. Ajuda: «?» no topo explica o ecrã onde está, em duas ou três frases, e abre o guia */
const GUIA_URL = 'https://claude.ai/artifact/FudQuJqUmQvAfqrskYesgR';
const AJUDA = {
  inicio:['Início', 'O que é para hoje e para esta semana, de todas as turmas.', ['Toque na aula de agora para a abrir; a lista «Hoje» diz o que falta em cada aula.', 'Os avisos em «Atenção» levam ao sítio onde se resolve cada coisa.', '«Personalizar o Início», no fundo, escolhe as secções.'], '5. Organizar o dia'],
  aulas:['Aulas da turma', 'Registar e planear as aulas desta turma.', ['«+ Registar aula» abre a aula de hoje; com o horário definido, as próximas aulas já aparecem com a matéria.', '«Planear o período» define a ordem das matérias e o número de aulas.'], '2. Cada aula'],
  'aula-antes':['Aula · Antes', 'O plano da aula: aquecimento, exercícios (ou estações por nível) e retorno à calma.', ['Prepare ou reveja o plano e toque em «Começar a aula».'], '2. Cada aula'],
  'aula-durante':['Aula · Durante', 'Presenças e observação, com o telemóvel na mão.', ['Todos começam presentes: toque num aluno para marcar falta, atraso, sem material ou dispensado.', '«Observar» regista ✓ ou ✗ nas competências; o nível sobe sozinho.', 'No fim, «Terminar a aula».'], '2. Cada aula'],
  'aula-depois':['Aula · Depois', 'Sumário e reflexão de 30 segundos.', ['O sumário vem do plano e pode ser editado.', '«Concluir» guarda tudo e volta às aulas.'], '2. Cada aula'],
  alunos:['Alunos', 'A lista da turma: importar, acrescentar e abrir a ficha de cada aluno.', ['«Importar Excel» aceita o ficheiro exportado pelo programa da escola.', 'Toque num aluno para ver a ficha.'], '1. Começar'],
  aluno:['Ficha do aluno', 'Tudo sobre um aluno: resumo, competências, evolução, FITescola, assiduidade e histórico.', ['«Relatório» faz o relatório individual para o encarregado de educação.'], '3. Avaliar'],
  planear:['Planear', 'Avaliação inicial, exercícios, aptidão física e espaços.', ['A avaliação inicial forma os grupos de nível das estações.'], '1. Começar'],
  avaliar:['Avaliar', 'A turma toda numa grelha: matérias, aptidão física, conhecimentos e atitudes.', ['Toque numa célula para lançar; a nota final calcula-se sozinha.', '«Opções» escolhe o que aparece e os filtros; «?» explica as siglas (NI, PI, I…).', '«Notas» ajusta a nota de uma matéria, com comentário.'], '3. Avaliar'],
  relatorios:['Relatórios', 'Tudo o que se entrega: pauta, relatórios individuais, documentos e gráficos.', ['«Fecho» diz o que falta antes do fim do período, por ordem.', 'Os documentos saem em PDF (Imprimir / Guardar PDF) ou Excel.'], '4. Relatórios e documentos'],
  defs:['Definições', 'Escola, turmas, ano letivo, cópias e aparência.', ['«Cópias e dados» liga o Google Drive: faça-o em cada aparelho, com a mesma conta.', '«Mais › Ferramentas» liga ou desliga as ferramentas do modo simples.'], '6. Guardar e proteger os dados']
};
function ajudaChave() {
  if (UI.tab === 'defs') return 'defs'; if (UI.tab === 'avaliar') return 'avaliar'; if (UI.tab === 'relatorios') return 'relatorios';
  if (UI.tab === 'turma') { const s = UI.tsub || 'aulas'; if (s === 'aula') return 'aula-' + (UI.mstep || 'antes'); if (s === 'alunos') return typeof pageAluno === 'function' && pageAluno() && !WIDE() ? 'aluno' : 'alunos'; return s === 'planear' ? 'planear' : 'aulas'; }
  return 'inicio';
}
function sheetAjuda() {
  const [tit, o, dicas, sec] = AJUDA[ajudaChave()] || AJUDA.inicio;
  openSheet(tit, `<div class="aj"><p class="aj-o">${esc(o)}</p><ul>${dicas.map(d => `<li>${esc(d)}</li>`).join('')}</ul>
    <p class="small muted">No guia: secção «${esc(sec)}».</p></div>`,
    `<a class="btn" href="${GUIA_URL}" target="_blank" rel="noopener">Abrir o guia</a><button class="btn primary" data-a="sh-close">Percebi</button>`);
}
A['ajuda'] = () => sheetAjuda();
