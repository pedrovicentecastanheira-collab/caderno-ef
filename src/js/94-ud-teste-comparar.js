/* ---------- Unidade didática com progressão, teste de conhecimentos para imprimir e comparação com a turma ---------- */

/* 3. Progressão das unidades didáticas: as sugestões de cada aula (78-proximas-aulas-e-sugestoes.js), da primeira à última. */
function udProgHtml(t, p) {
  const pl = planOf(t, p), d = (CFG.per[p - 1] || {}).ini || today();
  return `<section class="rel">${docHead('Progressão das unidades didáticas', `Turma ${t.nome} · ${perLabel(p, true)}`)}${pl.map(u => `<h2>${esc(u.m)} · ${u.n} ${u.n === 1 ? 'aula' : 'aulas'}</h2>
    <table class="rel-t"><thead><tr><th>Aula</th><th>Nível</th><th class="l">Sumário e exercícios</th></tr></thead><tbody>${Array.from({length:u.n}, (_, i) => { const s = sugMat(t, d, u.m, 0, i + 1);
      return `<tr><td>${i + 1}</td><td>${esc(s.lv)}</td><td class="l">${esc(s.sumario)}</td></tr>`; }).join('')}</tbody></table>`).join('') || '<p>Ainda não há unidades didáticas neste período.</p>'}
    <p class="rel-s" style="margin-top:10px">Parte do nível atual da turma em cada matéria, foca as competências que menos alunos dominam e, no último terço das unidades com 4 ou mais aulas, passa ao nível seguinte. Ao registar cada aula, a sugestão volta a ser feita com os níveis do momento.</p></section>`;
}
A['ud-prog'] = () => { const t = turma(); if (!planOf(t, UI.p).length) { toast('Planeie primeiro as unidades didáticas do período.', 'bad'); return; } printDoc('Progressão das unidades · ' + t.nome, udProgHtml(t, UI.p)); };

/* 4. Teste de conhecimentos para imprimir: perguntas do banco para o ano da turma, opções baralhadas e folha de respostas. */
function testeHtml(t, n) {
  const ano = anoOf(t) || 7, mist = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const qs = mist(qbAno(ano)).slice(0, n || 12).map(q => { const o = mist(q.o.map((x, i) => ({x, c:i === 0}))); return {q:q.q, o, c:o.findIndex(y => y.c)}; }), L = 'ABCDE';
  if (!qs.length) return '';
  return `<section class="rel teste">${docHead('Teste de conhecimentos · Educação Física', `Turma ${t.nome} · ${ano}.º ano`)}
    <p class="teste-id">Nome: ______________________________________ N.º ____ &nbsp; Data: ___/___/______</p>
    <p class="rel-s">Assinala com um X a resposta certa. Só há uma resposta certa em cada pergunta.</p>
    <ol class="teste-q">${qs.map(x => `<li><p>${esc(x.q)}</p><ul>${x.o.map((y, i) => `<li>☐ ${L[i]}) ${esc(y.x)}</li>`).join('')}</ul></li>`).join('')}</ol></section>
    <section class="rel teste-sol">${docHead('Soluções (para o professor)', `Turma ${t.nome}`)}<table class="rel-t"><thead><tr><th>Pergunta</th><th>Resposta</th></tr></thead><tbody>${qs.map((x, i) => `<tr><td>${i + 1}</td><td>${L[x.c]}</td></tr>`).join('')}</tbody></table>
    <p class="rel-s">${qs.length} perguntas. Cada impressão baralha as perguntas e as opções: pode imprimir versões diferentes para filas diferentes.</p></section>`;
}
A['doc-teste'] = () => { const t = turma(), h = testeHtml(t, 12); if (!h) { toast('Não há perguntas para este ano no banco.', 'bad'); return; } printDoc('Teste de conhecimentos · ' + t.nome, h); };

/* 7. Comparar com a turma: em cada teste e marca, quantos colegas o aluno supera (sem nomes). */
function compTurmaLinhas(t, p, al) {
  const als = alunosOf(t), out = [], num = x => typeof x === 'number' ? x : (x != null && x !== '' && !isNaN(+x) ? +x : null);
  FIT.filter(f => !f.bool && !f.bi).forEach(f => { const vs = als.map(a => ({id:a.id, x:num(fitVal(t, p, a.id, f.k))})).filter(o => o.x != null), eu = vs.find(o => o.id === al.id);
    if (eu && vs.length >= 5) out.push({n:f.n, val:`${String(eu.x).replace('.', ',')}${f.u ? ' ' + f.u : ''}`, ab:vs.filter(o => o.id !== al.id && (f.dir < 0 ? o.x > eu.x : o.x < eu.x)).length, tot:vs.length - 1}); });
  mkCom(t, () => MKM.forEach(m => { const vs = als.map(a => { const l = mkLista(avalOf(t.id, p), a.id, m); return {id:a.id, x:l.length ? mkValor(m, l) : null}; }).filter(o => o.x != null), eu = vs.find(o => o.id === al.id);
    if (eu && vs.length >= 5) out.push({n:MK[m].nome, val:mkFmt(m, eu.x), ab:vs.filter(o => o.id !== al.id && (MK[m].menor ? o.x > eu.x : o.x < eu.x)).length, tot:vs.length - 1}); }));
  return out;
}
function compTurmaHtml(t, p, al) {
  const ls = compTurmaLinhas(t, p, al); if (!ls.length) return '';
  return `<div class="card comp-t"><b>Comparação com a turma</b><p class="small muted" style="margin:2px 0 8px">${esc(perLabel(p, true))} · sem nomes, só com os colegas que fizeram o teste</p>${ls.map(x => { const d = Math.round(x.ab / x.tot * 10);
    return `<div class="ct-r"><span class="ct-n">${esc(x.n)} <b class="num-t">${esc(x.val)}</b></span><span class="ct-b" role="img" aria-label="Melhor que ${d} em cada 10 colegas"><i style="width:${d * 10}%"></i></span><span class="small ct-t">melhor que ${d} em cada 10</span></div>`; }).join('')}</div>`;
}
