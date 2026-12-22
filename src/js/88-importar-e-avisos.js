/* ---------- importar a partir dos programas da escola, e avisos de erro com o botão da solução ---------- */

/* 1. Importação: formatos típicos das exportações das escolas */
// a) Um ficheiro com uma folha por turma: escolher «Todas as folhas» junta-as, com o nome da folha como turma.
// b) Listas com linhas «Turma: 7.º A» a separar as turmas (ou um título com a turma por cima do cabeçalho):
//    essas linhas dão a turma aos alunos que vêm a seguir e não entram como alunos.
const IMP_TODAS = '__todas';
const turmaDaLinha = r => { const cs = r.map(c => impStr(c)).filter(Boolean); if (!cs.length || cs.length > 3) return null;
  for (let i = 0; i < cs.length; i++) { const m = /^turma\s*[:\-–]?\s*(\S.{0,20})$/i.exec(cs[i]); if (m) return m[1].trim();
    if (/^turma\s*:?$/i.test(cs[i]) && cs[i + 1] && cs[i + 1].length <= 20) return cs[i + 1]; }
  return null; };
function impSeccoes(rows) {
  // linhas «Turma: …» antes do cabeçalho (título) e no meio dos dados (secções)
  const I = IMP; if (I.cols.turma >= 0 || !I.data) return;
  const hr = rows.length - I.data.length - 1; let cur = null;
  for (let i = 0; i < Math.max(0, hr); i++) { const t = turmaDaLinha(rows[i]); if (t) cur = t; }
  let n = 0; const extra = I.data.map(r => { const t = turmaDaLinha(r); if (t) { cur = t; n++; return null; } return cur; });
  if (!extra.some(Boolean)) return;
  I.data = I.data.map((r, i) => extra[i] === null && turmaDaLinha(r) ? [] : r.concat(Array(Math.max(0, I.head.length - r.length)).fill(''), [extra[i] || '']));
  I.head = I.head.concat(['Turma (das linhas «Turma:»)']); I.cols.turma = I.head.length - 1;
}
{ const _ls = impLoadSheet; impLoadSheet = function (name) {
  const I = IMP;
  if (name !== IMP_TODAS) { _ls.apply(this, arguments); try { impSeccoes(XLSX.utils.sheet_to_json(I.wb.Sheets[name], {header:1, raw:true, defval:'', blankrows:false})); } catch (e) {} return; }
  // todas as folhas: cada uma lida como de costume, juntas numa tabela com as mesmas colunas
  const campos = IMPF.map(x => x[0]), dados = [];
  I.wb.SheetNames.forEach(sn => { _ls.call(this, sn); try { impSeccoes(XLSX.utils.sheet_to_json(I.wb.Sheets[sn], {header:1, raw:true, defval:'', blankrows:false})); } catch (e) {}
    const c = I.cols; if (c.nome < 0) return;
    I.data.forEach(r => dados.push(campos.map(f => f === 'turma' ? (c.turma >= 0 && impStr(r[c.turma]) ? r[c.turma] : sn) : c[f] >= 0 ? r[c[f]] : ''))); });
  I.sheet = IMP_TODAS; I.head = IMPF.map(x => x[1].replace(' *', '')); I.data = dados; I.cols = Object.fromEntries(campos.map((f, i) => [f, i]));
}; }
{ const _si = sheetImport; sheetImport = function (update) {
  _si.apply(this, arguments);
  // opção «Todas as folhas» na escolha da folha
  const s = $('#imp-sheet'); if (s && IMP.wb.SheetNames.length > 1 && !s.querySelector(`option[value="${IMP_TODAS}"]`))
    s.insertAdjacentHTML('beforeend', `<option value="${IMP_TODAS}"${IMP.sheet === IMP_TODAS ? ' selected' : ''}>Todas as folhas (uma turma por folha)</option>`);
}; }

/* 2. Avisos de erro com o botão da solução */
// Cada aviso conhecido ganha o botão que resolve o problema. A tabela fica num só sítio: um aviso novo acrescenta uma linha.
const AVISO_ACOES = [
  [/^Não foi possível guardar\. Verifique a ligação/, 'Tentar outra vez', 'st-retry'],
  [/espaço disponível está cheio|demasiado grande para a conta/, 'Cópias e dados', 'dsec-go', 'dados'],
  [/biblioteca do Excel ainda está a carregar|Não foi possível carregar o Excel/, 'Tentar outra vez', 'xls-import'],
  [/^Não consegui ler este ficheiro/, 'Descarregar o modelo', 'xls-model'],
  [/^A turma não tem alunos|^Importe primeiro os alunos/, 'Importar alunos', 'xls-import'],
  [/^Não foi possível ler os dados guardados/, 'Recarregar', 'upd-go'],
  [/cópia automática não passou na verificação/, 'Fazer uma cópia', 'backup'],
  [/^Cópias cifradas: indique a palavra-passe/, 'Abrir Privacidade', 'dsec-go', 'priv'],
  [/ficheiro de sincronização/, 'Abrir Sincronizar', 'dsec-go', 'sync'],
  [/^Ainda não há nenhuma cópia no Google Drive/, 'Guardar agora', 'gd-agora']
];
{ const _t = toast; toast = function (msg, kind) {
  const r = _t.apply(this, arguments), x = kind === 'bad' && AVISO_ACOES.find(([re]) => re.test(String(msg || ''))), el = $('#toast');
  if (x && el) { el.insertAdjacentHTML('beforeend', ` <button class="toast-ac" data-a="${x[2]}"${x[3] ? ` data-k="${x[3]}"` : ''}>${esc(x[1])}</button>`);
    clearTimeout(toast._t); toast._t = setTimeout(() => el.hidden = true, 8000); }
  return r;
}; }
// tentar outra vez: volta a guardar tudo o que está aberto (as gravações que falharam incluídas)
A['st-retry'] = () => { ['turmas', 'aulas', 'aval'].forEach(k => Object.values(S[k] || {}).forEach(o => Store.save(k, o, true))); Store.save('cfg', CFG, true); Store.flush(); const el = $('#toast'); if (el) el.hidden = true; };
