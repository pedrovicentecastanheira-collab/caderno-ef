/* ---------- fecho em 3 passos (casos a rever) e juntar turmas com pré-visualização ---------- */

/* Fecho: 1. O que falta · 2. Casos a rever · 3. Pauta, documentos e cópia */
function casosRever(t, p) {
  const v = avalOf(t.id, p), out = [];
  alunosOf(t).forEach(al => {
    const r = calc(t, p, al), m = [];
    if (r.EST === 'Não apto') m.push('Não apto');
    if (p > 1 && r.FIN != null) { const q = calc(t, p - 1, al).FIN; if (q != null && Math.abs(r.FIN - q) >= 4) m.push(`${r.FIN > q ? 'subiu' : 'desceu'} ${Math.abs(r.FIN - q)} valores (${q} → ${r.FIN})`); }
    if (r.finAj || r.apfAj || Object.keys(r.mn || {}).some(k => mnNota((r.mn || {})[k]) != null)) m.push('nota alterada à mão');
    const fr = Object.keys(r.lv || {}).filter(x => poucoSust(v, al.id, x)); if (fr.length) m.push('nível pouco sustentado: ' + fr.join(', '));
    if (r.FIN1 != null && r.FIN != null) { const g = proxDegrau(t, r.FIN1); if (g && g.alvo - r.FIN1 <= 0.2) m.push(`a ${nf1(g.alvo - r.FIN1)} de ${g.txt}`); }
    if (m.length) out.push({al, r, m});
  });
  return out;
}
function casosHtml(t, p) {
  const xs = casosRever(t, p);
  return `<div class="sec-h"><h2>2. Casos a rever</h2><span class="small muted">${xs.length ? xs.length + (xs.length === 1 ? ' aluno' : ' alunos') : ''}</span></div>` + (xs.length ? `<div class="list">${xs.map(x => `<div class="li"><span class="who col"><b>${esc(x.al.num ?? '')} · ${esc(x.al.nome)} · ${finDec(x.r)}</b><span class="small muted">${esc(x.m.join(' · '))}</span></span><button class="btn sm" data-a="porque" data-aid="${esc(x.al.id)}">Porquê esta nota?</button></div>`).join('')}</div>`
    : '<div class="card"><p class="small muted" style="margin:0">Nenhum caso a rever: sem Não apto, sem mudanças grandes e sem notas alteradas à mão.</p></div>');
}
{ const _vf = vFecho; vFecho = function (t) {
  let h = _vf.apply(this, arguments);
  const i = h.indexOf('<div class="sec-h"><h2>Documentos do fecho</h2>');
  if (i > 0) h = h.slice(0, i) + casosHtml(t, UI.p) + h.slice(i).replace('<h2>Documentos do fecho</h2>', '<h2>3. Pauta, documentos e cópia</h2>').replace('<div class="docs">', '<div class="docs"><button class="card doc" data-a="backup"><b>Guardar uma cópia agora</b></button>');
  return h.replace('<div class="list fecho">', '<div class="sec-h"><h2>1. O que falta</h2></div><div class="list fecho">');
}; }

/* Juntar turmas: mostrar antes o que cada uma tem e o que fica; cópia antes; confirmar depois que nada se perdeu */
function turmaConta(id) {
  const t = S.turmas[id] || {}, vs = Object.values(S.aval).filter(v => v.turmaId === id);
  return {nome:t.nome || '', alunos:(t.alunos || []).length, aulas:Object.values(S.aulas).filter(a => a.turmaId === id).length,
    fit:vs.reduce((s, v) => s + syncFitAlunos(v), 0), niv:vs.reduce((s, v) => s + Object.values(v.af || {}).reduce((a, o) => a + Object.keys(o || {}).length, 0), 0)};
}
const tcTxt = c => `${c.alunos} alunos · ${c.aulas} aulas · ${c.fit} testes de aptidão física · ${c.niv} níveis`;
A['sync-juntar-ver'] = el => {
  const de = el.dataset.de, para = el.dataset.para; if (!S.turmas[de] || !S.turmas[para]) return;
  const a = turmaConta(para), b = turmaConta(de);
  openSheet('Juntar numa só', `<p>As duas turmas «${esc(a.nome)}» passam a ser uma só. Nada se apaga: o que só uma tem passa para a outra; no mesmo aluno e no mesmo campo fica o mais recente.</p>
    <div class="card"><p class="small" style="margin:0"><b>Esta:</b> ${esc(tcTxt(a))}</p><p class="small" style="margin:4px 0 0"><b>A outra:</b> ${esc(tcTxt(b))}</p></div>
    <p class="small muted">Antes de juntar fica uma cópia no aparelho; depois, o caderno confere que nenhum teste ou nível se perdeu.</p>`,
    `<button class="btn" data-a="sh-close">Cancelar</button><button class="btn primary" data-a="sync-juntar-go" data-de="${esc(de)}" data-para="${esc(para)}">Juntar</button>`);
};
A['sync-juntar-go'] = async el => {
  const de = el.dataset.de, para = el.dataset.para, t = S.turmas[para]; if (!t || !S.turmas[de]) return;
  const a = turmaConta(para), b = turmaConta(de); await snapAntes('antes-de-juntar-turmas');
  syncJuntarTurmas(de, para); closeSheet(); render();
  const c = turmaConta(para);
  if (c.fit < Math.max(a.fit, b.fit) || c.niv < Math.max(a.niv, b.niv)) { logErro(`juntar turmas: ${tcTxt(a)} + ${tcTxt(b)} → ${tcTxt(c)}`, 'juntar');
    toast('Atenção: depois de juntar há menos testes ou níveis do que antes. Recupere o que falta da cópia «antes de juntar turmas» (Cópias neste aparelho).', 'bad'); return; }
  toast(`Turma «${t.nome}» junta numa só: ${tcTxt(c)}. Nada se perdeu.`);
};
