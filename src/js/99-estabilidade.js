/* ---------- estabilidade: dados protegidos nas atualizações, ecrãs que não se apagam e avisos de versão nova ---------- */
// Este módulo fica em último lugar de propósito: protege as versões finais das funções, já com todas as alterações.

/* 1. dados: registos estragados ficam de parte e as conversões de versão correm primeiro numa cópia */
// Um registo sem identificação (ou uma avaliação sem turma) não abre bem e pode impedir a app de arrancar: sai da
// memória e fica registado no diagnóstico. Continua guardado no aparelho, por isso nada se perde.
function sanear(D) {
  const isO = x => x && typeof x === 'object' && !Array.isArray(x); let n = 0;
  ['turmas', 'aulas', 'aval', 'fotos', 'docs', 'hist'].forEach(k => { if (!isO(D[k])) { if (D[k] != null) n++; D[k] = {}; } });
  if (!isO(D.cfg)) D.cfg = {};
  const ok = {turmas:t => isO(t) && t.id, aulas:a => isO(a) && a.id && a.turmaId && typeof a.data === 'string', aval:v => isO(v) && v.id && v.turmaId};
  Object.entries(ok).forEach(([k, f]) => Object.keys(D[k]).forEach(id => { if (!f(D[k][id])) { delete D[k][id]; n++; } }));
  Object.values(D.turmas).forEach(t => { if (!Array.isArray(t.alunos)) { t.alunos = []; n++; } else { const a = t.alunos.filter(x => isO(x) && x.id); if (a.length !== t.alunos.length) { n += t.alunos.length - a.length; t.alunos = a; } } });
  return n;
}
{ const _mg = migrate; migrate = function (D, persist) {
  if (!persist) return _mg(D, persist);
  // só no arranque (os dados do próprio aparelho)
  const n = sanear(D);
  if (n) { logErro(n + ' registos estragados postos de parte ao abrir', 'arranque'); setTimeout(() => toast(`${n} ${n === 1 ? 'registo estragado ficou' : 'registos estragados ficaram'} de parte; o resto abriu normalmente.`, 'bad'), 1500); }
  const from = ((D.cfg || {}).geral || {}).schema || 1;
  if (from >= SCHEMA) return _mg(D, persist);
  // antes de converter dados antigos: uma cópia no aparelho (aparece nas cópias automáticas, pode ser reposta)
  try { if (Store.mode === 'idb' && Object.keys(D.turmas).length)
    Store.tx(true).put(JSON.parse(JSON.stringify({app:'Caderno EF', versao:1, sync:true, exportado:new Date().toISOString(), cfg:D.cfg, turmas:D.turmas, aulas:D.aulas, aval:D.aval, fotos:D.fotos, docs:D.docs, hist:D.hist})), 'snap:' + today() + '-antes-de-atualizar');
  } catch (e) { logErro('cópia antes da atualização: ' + e.message, 'migrar'); }
  // a conversão corre primeiro numa cópia: se falhar, os dados ficam exatamente como estavam
  try { _mg(JSON.parse(JSON.stringify(D)), false); }
  catch (e) { logErro('a atualização dos dados falhou: ' + e.message, 'migrar'); setTimeout(() => toast('Não foi possível atualizar o formato dos dados. Ficaram como estavam; envie o diagnóstico a quem mantém a app.', 'bad'), 1500); return from; }
  return _mg(D, persist);
}; }

/* 2. ecrãs: um erro numa parte mostra um aviso nessa parte e o resto continua a funcionar */
function secErro(nome) {
  return `<div class="card sec-erro" role="alert"><b>Esta parte não abriu.</b><p class="small muted">O erro ficou registado em ⚙ › Mais › Diagnóstico. O resto da app continua a funcionar; experimente voltar a abrir daqui a pouco.</p></div>`;
}
// o erro já ficou registado com o nome da parte: o registo geral não o repete
window.addEventListener('error', e => { if (e.error && e.error.__ef) e.stopImmediatePropagation(); }, true);
function protege(nome, fn, falha) {
  return function () {
    try { return fn.apply(this, arguments); }
    catch (e) {
      logErro(e && e.message, nome);
      // volta a comunicar o erro fora do desenho, para aparecer na consola (e para os testes darem por ele)
      try { if (e && typeof e === 'object') e.__ef = 1; (window.reportError || (x => queueMicrotask(() => { throw x; })))(e); } catch (x) {}
      return falha !== undefined ? falha : secErro(nome);
    }
  };
}
vInicio = protege('Início', vInicio); vTurma = protege('Turma', vTurma); vAvaliar = protege('Avaliar', vAvaliar);
vPauta = protege('Relatórios', vPauta); vDefs = protege('Definições', vDefs); vModoAula = protege('Modo aula', vModoAula);
vAlunoPage = protege('Ficha do aluno', vAlunoPage); vAulas = protege('Aulas', vAulas); vAlunos = protege('Alunos', vAlunos);
vPlanear = protege('Planear', vPlanear); vEvolucao = protege('Evolução', vEvolucao);
vAgendaIni = protege('Agenda', vAgendaIni, ''); vSemanaIni = protege('Esta semana', vSemanaIni, ''); vPainelPer = protege('Painel do período', vPainelPer, '');
alertsOf = protege('Atenção', alertsOf, []);
// o editor da grelha desenha-se depois do ecrã: se falhar, o ecrã já está desenhado
gEditor = protege('Editor da grelha', gEditor, null);

/* 3. versão nova: aviso com botão para atualizar, e procura de atualizações quando a app volta a primeiro plano */
function avisoVersao() {
  if ($('#upd')) return; const d = document.createElement('div'); d.id = 'upd'; d.setAttribute('role', 'status');
  d.innerHTML = '<span>Há uma versão nova do Caderno EF.</span><button class="btn primary sm" data-a="upd-go">Atualizar</button><button class="icon-btn" data-a="upd-x" aria-label="Agora não">×</button>';
  document.body.appendChild(d);
}
Object.assign(A, {
  'upd-go': async () => { try { await Store.gravarTudo(); if (typeof FS !== 'undefined' && FS.on) await fsGuardar(true); if (typeof contasGuardar === 'function') contasGuardar(); if (typeof snapAntes === 'function') await snapAntes('antes-de-atualizar'); } catch (e) {} location.reload(); },
  'upd-x': () => { const d = $('#upd'); if (d) d.remove(); }
});
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // com uma app já aberta (o caso normal no telemóvel), a versão nova instala-se em segundo plano: avisa quando estiver pronta
  const tinha = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha) avisoVersao(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !navigator.onLine) return;
    navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {});
  });
}
