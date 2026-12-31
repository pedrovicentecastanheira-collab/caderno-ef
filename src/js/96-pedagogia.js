/* ---------- Pedagogia e trabalho do professor: critérios de sucesso, feedback, Educação Desportiva, planos de melhoria,
   portefólio, balanço do período e metas, ponto de situação para os encarregados, calendário de avaliação e
   observação de aulas entre colegas ---------- */

const pgIso = n => { const d = new Date(today() + 'T12:00:00'); d.setDate(d.getDate() + n); return isoOf(d); };
const pgPct = (a, b) => b ? Math.round(a / b * 100) : null;
const pgFrase = s => { s = String(s || '').replace(/\s+/g, ' ').trim(); const i = s.search(/[;.](\s|$)/); if (i > 20) s = s.slice(0, i); return s.length > 110 ? s.slice(0, 108) + '…' : s; };
// alertas do Início que abrem uma ação desta parte (a:'act:<ação>')
{ const _ag = A['alert-go']; A['alert-go'] = el => { const k = el.dataset.k || ''; if (k.startsWith('act:') && A[k.slice(4)]) { A[k.slice(4)](el); return; } _ag(el); }; }

/* =====================================================================
   1. Critérios de sucesso da aula (a.crit = [frases]); sugeridos pelas competências do nível a trabalhar
   ===================================================================== */
function critNivelAlvo(t, m) {
  const p = periodOf(today()) || UI.p, v = avalOf(t.id, p), ls = alunosOf(t).map(al => lvOf(v, al.id, m)).filter(Boolean).map(x => x.l).filter(l => l in LVP);
  if (!ls.length) return 'I';
  const md = ls.map(l => LVP[l]).sort((a, b) => a - b)[Math.floor(ls.length / 2)];
  return md < LVP.I ? 'I' : md < LVP.E ? 'E' : 'A';
}
function critSugerir(t, a) {
  const out = [];
  (a.materias || []).forEach(m => { const cs = compsOf(t.ciclo, m); if (!cs || !cs.length) return; const k = critNivelAlvo(t, m);
    compsNivel(cs, k).filter(contaNivel).slice(0, (a.materias.length > 1 ? 2 : 3)).forEach(c => out.push(pgFrase(c.txt))); });
  return out.slice(0, 5);
}
function critHtml(t, a) {
  const cs = a.crit || [];
  return `<div class="card crit-c"><div class="sec-h" style="margin:0"><b>Critérios de sucesso</b><span class="small muted">o que vai observar hoje</span></div>
    ${cs.length ? `<ol class="crit-l">${cs.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : '<p class="hint" style="margin:6px 0">Diga aos alunos, no início, o que se espera deles. A app sugere-os a partir das competências do nível que a turma está a trabalhar.</p>'}
    <div class="btn-row">${cs.length ? `<button class="btn" data-a="crit-ed">Editar</button><button class="btn" data-a="crit-proj">Projetar</button>` : `<button class="btn primary" data-a="crit-sug"${(a.materias || []).length ? '' : ' disabled'}>Sugerir critérios</button><button class="btn" data-a="crit-ed">Escrever</button>`}</div></div>`;
}
const critAula = () => S.aulas[UI.maula];
Object.assign(A, {
  'crit-sug': () => { const a = critAula(), t = turma(); if (!a || !t) return; const xs = critSugerir(t, a);
    if (!xs.length) { toast('Escolha primeiro as matérias da aula.'); return; } a.crit = xs; Store.save('aulas', a); render(); toast('Critérios sugeridos: pode editá-los.'); },
  'crit-ed': () => { const a = critAula(); if (!a) return;
    openSheet('Critérios de sucesso', `<div class="form"><p class="hint" style="margin:0">Um critério por linha, em linguagem que os alunos percebam (3 a 5 chegam).</p>
      <textarea id="crit-txt" rows="7" aria-label="Critérios de sucesso">${esc((a.crit || []).join('\n'))}</textarea>
      <button class="link" data-a="crit-sug2">Sugerir a partir das competências</button></div>`, `<button class="btn primary" data-a="crit-ok">Guardar</button>`); },
  'crit-sug2': () => { const a = critAula(), t = turma(), el = $('#crit-txt'); if (a && t && el) el.value = critSugerir(t, a).join('\n'); },
  'crit-ok': () => { const a = critAula(), el = $('#crit-txt'); if (!a || !el) return; const xs = el.value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 8);
    if (xs.length) a.crit = xs; else delete a.crit; Store.save('aulas', a); closeSheet(); render(); },
  'crit-proj': () => { const a = critAula(), t = turma(); if (!a || !t) return;
    printDoc('Critérios de sucesso', `<div class="crit-p"><p class="crit-pt">${esc(t.nome)} · ${esc((a.materias || []).join(', '))}</p><h1>Hoje, tens sucesso se…</h1><ol>${(a.crit || []).map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>`); }
});

/* =====================================================================
   2. Feedback individual (a.fb[aid] = n.º de feedbacks nessa aula); quem ficou sem feedback nas últimas semanas
   ===================================================================== */
function fbRecente(t, aid, dias) { const de = pgIso(-(dias || 28)); return aulasOf(t.id).filter(a => a.data >= de && a.data <= today()).reduce((s, a) => s + (((a.fb || {})[aid]) || 0), 0); }
function fbAulaDeHoje(t) { return UI.maula && S.aulas[UI.maula] && S.aulas[UI.maula].turmaId === t.id ? S.aulas[UI.maula] : aulasOf(t.id).find(a => a.data === today()); }
function fbCardHtml(t, a) {
  const als = alunosOf(t), dados = Object.values(a.fb || {}).reduce((s, n) => s + n, 0), sem = als.filter(al => !fbRecente(t, al.id, 28));
  return `<div class="card fb-c"><div class="sec-h" style="margin:0"><b>Feedback individual</b><span class="small muted">${dados} hoje · ${als.filter(al => (a.fb || {})[al.id]).length}/${als.length} alunos</span></div>
    ${sem.length ? `<p class="small" style="margin:6px 0">Sem feedback nas últimas 4 semanas: ${esc(listaPT(sem.slice(0, 6).map(al => nome2(al.nome))))}${sem.length > 6 ? ` e mais ${sem.length - 6}` : ''}.</p>` : '<p class="small muted" style="margin:6px 0">Todos os alunos receberam feedback nas últimas 4 semanas.</p>'}
    <button class="btn" data-a="fb-open">Registar feedback</button></div>`;
}
function sheetFeedback() {
  const t = turma(); if (!t) return; const a = fbAulaDeHoje(t);
  if (!a) { toast('Abra ou registe a aula de hoje para registar o feedback.'); return; }
  const als = alunosOf(t).map(al => ({al, h:(a.fb || {})[al.id] || 0, r:fbRecente(t, al.id, 28)}));
  openSheet('Feedback individual · ' + fmtDate(a.data, {day:'numeric', month:'short'}), `<p class="hint" style="margin-top:0">Toque no aluno sempre que lhe der um feedback individual. Os que estão sem feedback há 4 semanas têm o contorno laranja.</p>
    <div class="fb-l">${als.map(({al, h, r}) => `<div class="fb-r${r ? '' : ' fb-0'}"><button class="fb-b" data-a="fb-mais" data-aid="${esc(al.id)}" aria-label="Feedback a ${esc(al.nome)}">${avatar(al, 'sm')}<span class="nm">${esc(nome2(al.nome))}</span><span class="tag">${h} hoje</span><span class="small muted">${r} em 4 sem.</span></button>${h ? `<button class="btn fb-m" data-a="fb-menos" data-aid="${esc(al.id)}" aria-label="Tirar um feedback a ${esc(al.nome)}">−</button>` : ''}</div>`).join('')}</div>`,
    `<button class="btn primary" data-a="sh-close">Concluído</button>`);
}
function fbMudar(aid, d) { const t = turma(), a = t && fbAulaDeHoje(t); if (!a) return; a.fb = a.fb || {}; const n = Math.max(0, (a.fb[aid] || 0) + d);
  if (n) a.fb[aid] = n; else delete a.fb[aid]; if (!Object.keys(a.fb).length) delete a.fb; Store.save('aulas', a); sheetFeedback(); }
Object.assign(A, { 'fb-open': () => sheetFeedback(), 'fb-mais': el => fbMudar(el.dataset.aid, 1), 'fb-menos': el => fbMudar(el.dataset.aid, -1) });

/* =====================================================================
   3. Educação Desportiva: época com equipas fixas, papéis rotativos, jogos e classificação com fair-play
   t.ed = {nome, ini, eq:[{id, nome, al:[aid]}], jogos:[{id, data, a, b, ga, gb, fa, fb}]}
   ===================================================================== */
const ED_PAPEIS = ['Capitão', 'Árbitro', 'Estatístico', 'Preparador físico'];
function edCriar(t, n, nome) {
  const r = alunosOf(t).map(al => ({al, x:calc(t, UI.p, al)})), f = o => o.x.AF ?? o.x.FIN ?? 10;
  const ord = ['F', 'M', ''].flatMap(sx => r.filter(o => (o.al.sexo || '') === sx).sort((a, b) => f(b) - f(a)));
  const eq = Array.from({length:n}, (_, i) => ({id:uid(), nome:['Azuis', 'Vermelhos', 'Verdes', 'Amarelos', 'Laranjas', 'Roxos'][i], al:[]}));
  ord.forEach((o, i) => { const ronda = Math.floor(i / n), j = ronda % 2 ? n - 1 - (i % n) : i % n; eq[j].al.push(o.al.id); });
  t.ed = {nome:nome || 'Época de ' + (matsOf(t, UI.p)[0] || 'jogos'), ini:today(), eq, jogos:[]}; Store.save('turmas', t);
}
function edTabela(ed) {
  const L = {}; ed.eq.forEach(e => L[e.id] = {e, J:0, V:0, E:0, D:0, gm:0, gs:0, fp:0});
  ed.jogos.forEach(j => { const A_ = L[j.a], B = L[j.b]; if (!A_ || !B) return; A_.J++; B.J++; A_.gm += j.ga; A_.gs += j.gb; B.gm += j.gb; B.gs += j.ga; A_.fp += j.fa || 0; B.fp += j.fb || 0;
    if (j.ga > j.gb) { A_.V++; B.D++; } else if (j.ga < j.gb) { B.V++; A_.D++; } else { A_.E++; B.E++; } });
  return Object.values(L).map(o => Object.assign(o, {P:o.V * 3 + o.E * 2 + o.D + o.fp})).sort((a, b) => b.P - a.P || (b.gm - b.gs) - (a.gm - a.gs) || b.fp - a.fp);
}
// papéis: rodam a cada jogo da equipa
function edPapeis(ed, e) { const n = ed.jogos.filter(j => j.a === e.id || j.b === e.id).length; return e.al.map((aid, i) => ({aid, p:ED_PAPEIS[((i - n) % e.al.length + e.al.length) % e.al.length] || ''})); }
function edTabelaHtml(ed) {
  return `<table class="rel-t ed-t"><thead><tr><th class="l">Equipa</th><th>J</th><th>V</th><th>E</th><th>D</th><th title="Golos ou pontos marcados e sofridos">M–S</th><th title="Fair-play">FP</th><th>Pts</th></tr></thead><tbody>${edTabela(ed).map((o, i) => `<tr><td class="l"><b>${i + 1}.</b> ${esc(o.e.nome)}</td><td>${o.J}</td><td>${o.V}</td><td>${o.E}</td><td>${o.D}</td><td>${o.gm}–${o.gs}</td><td>${o.fp}</td><td><b>${o.P}</b></td></tr>`).join('')}</tbody></table>
    <p class="hint">Vitória 3, empate 2, derrota 1, mais os pontos de fair-play (0 a 3 por jogo).</p>`;
}
function sheetEpoca() {
  const t = turma(); if (!t) return; const ed = t.ed;
  if (!ed) { openSheet('Época desportiva', `<div class="form"><p class="hint" style="margin:0">Equipas fixas durante a unidade, equilibradas pelo nível e pelo sexo, com papéis que rodam a cada jogo (capitão, árbitro, estatístico, preparador físico) e uma classificação com fair-play.</p>
      <label class="field"><span class="lbl">Nome da época</span><input id="ed-nome" type="text" maxlength="60" value="${esc('Época de ' + (matsOf(t, UI.p)[0] || 'jogos'))}"></label>
      <div class="field"><span class="lbl">Número de equipas</span><div class="seg">${[2, 3, 4, 5, 6].map(n => `<button data-a="ed-criar" data-n="${n}">${n}</button>`).join('')}</div></div></div>`, `<button class="btn" data-a="sh-close">Cancelar</button>`); return; }
  const nomeDe = id => { const al = (t.alunos || []).find(x => x.id === id); return al ? nome2(al.nome) : '—'; };
  const opts = sel => ed.eq.map(e => `<option value="${esc(e.id)}"${e.id === sel ? ' selected' : ''}>${esc(e.nome)}</option>`).join('');
  openSheet(ed.nome, `${edTabelaHtml(ed)}
    <div class="sec-h"><h2>Registar um jogo</h2></div>
    <div class="ed-j"><select id="ed-a" aria-label="Equipa A">${opts(ed.eq[0].id)}</select><input id="ed-ga" type="number" min="0" max="999" inputmode="numeric" aria-label="Resultado da equipa A" placeholder="0"><span>–</span><input id="ed-gb" type="number" min="0" max="999" inputmode="numeric" aria-label="Resultado da equipa B" placeholder="0"><select id="ed-b" aria-label="Equipa B">${opts((ed.eq[1] || ed.eq[0]).id)}</select></div>
    <div class="ed-j"><label>Fair-play A <select id="ed-fa">${[0, 1, 2, 3].map(n => `<option${n === 2 ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label>Fair-play B <select id="ed-fb">${[0, 1, 2, 3].map(n => `<option${n === 2 ? ' selected' : ''}>${n}</option>`).join('')}</select></label><button class="btn primary" data-a="ed-jogo">Juntar o jogo</button></div>
    ${ed.jogos.length ? `<details><summary>Jogos (${ed.jogos.length})</summary><div class="list">${ed.jogos.slice().reverse().map(j => { const ea = ed.eq.find(e => e.id === j.a), eb = ed.eq.find(e => e.id === j.b);
      return `<div class="li"><span class="who">${esc(fmtDate(j.data, {day:'numeric', month:'short'}))} · ${esc(ea ? ea.nome : '?')} ${j.ga}–${j.gb} ${esc(eb ? eb.nome : '?')} <span class="small muted">FP ${j.fa}/${j.fb}</span></span><button class="btn" data-a="ed-jdel" data-id="${esc(j.id)}" aria-label="Apagar este jogo">Apagar</button></div>`; }).join('')}</div></details>` : ''}
    <div class="sec-h"><h2>Equipas e papéis do próximo jogo</h2></div>
    <div class="ed-eqs">${ed.eq.map(e => `<div class="card ed-eq"><b>${esc(e.nome)}</b><ul>${edPapeis(ed, e).map(o => `<li>${esc(nomeDe(o.aid))}${o.p ? ` <span class="tag">${esc(o.p)}</span>` : ''}</li>`).join('')}</ul></div>`).join('')}</div>`,
    `<button class="btn" data-a="ed-fim">Terminar a época</button><button class="btn" data-a="ed-proj">Projetar</button><button class="btn primary" data-a="sh-close">Concluído</button>`);
}
Object.assign(A, {
  'ed-open': () => sheetEpoca(),
  'ed-criar': el => { const t = turma(); if (!t) return; if (alunosOf(t).length < +el.dataset.n * 2) { toast('Poucos alunos para tantas equipas.'); return; } edCriar(t, +el.dataset.n, ($('#ed-nome') || {}).value); sheetEpoca(); toast('Época criada.'); },
  'ed-jogo': () => { const t = turma(), ed = t && t.ed; if (!ed) return; const a = $('#ed-a').value, b = $('#ed-b').value;
    if (a === b) { toast('Escolha duas equipas diferentes.', 'bad'); return; }
    const ga = Math.max(0, +$('#ed-ga').value || 0), gb = Math.max(0, +$('#ed-gb').value || 0);
    ed.jogos.push({id:uid(), data:today(), a, b, ga, gb, fa:+$('#ed-fa').value, fb:+$('#ed-fb').value}); Store.save('turmas', t); sheetEpoca(); toast('Jogo registado.'); },
  'ed-jdel': el => { if (!armed(el, 'Apagar?')) return; const t = turma(); t.ed.jogos = t.ed.jogos.filter(j => j.id !== el.dataset.id); Store.save('turmas', t); sheetEpoca(); },
  'ed-fim': el => { if (!armed(el, 'Terminar e apagar a época?')) return; const t = turma(); delete t.ed; Store.save('turmas', t); closeSheet(); toast('Época terminada.'); },
  'ed-proj': () => { const t = turma(); if (!t || !t.ed) return; printDoc(t.ed.nome, `<div class="crit-p"><p class="crit-pt">${esc(t.nome)}</p><h1>${esc(t.ed.nome)}</h1>${edTabelaHtml(t.ed)}</div>`); }
});

/* =====================================================================
   4. Planos de melhoria por matéria: v.pm[aid][m] = {meta, tar, rev} para alunos Não apto ou em NI/PI
   ===================================================================== */
function pmCandidatos(t, p) {
  const v = avalOf(t.id, p), out = [];
  alunosOf(t).forEach(al => { const r = calc(t, p, al), ms = matsOf(t, p).filter(m => { const x = lvOf(v, al.id, m); return x && (x.l === 'NI' || x.l === 'PI'); });
    if (ms.length || r.EST === 'Não apto') out.push({al, r, ms}); });
  return out;
}
const pmOf = (v, aid) => ((v && v.pm) || {})[aid] || {};
function sheetPlanos() {
  const t = turma(); if (!t) return; const v = avalOf(t.id, UI.p), cs = pmCandidatos(t, UI.p);
  const com = Object.keys(v.pm || {}).filter(aid => !cs.some(c => c.al.id === aid)).map(aid => ({al:(t.alunos || []).find(a => a.id === aid), ms:[]})).filter(o => o.al);
  const linha = ({al, ms}) => { const pm = pmOf(v, al.id), todas = [...new Set([...ms, ...Object.keys(pm)])];
    return `<div class="card pm-a"><div class="mn-h">${avatar(al, 'sm')}<b class="nm">${esc(al.nome)}</b></div><div class="chips">${(todas.length ? todas : matsOf(t, UI.p).slice(0, 3)).map(m => { const x = pm[m], atr = x && x.rev && x.rev <= today();
      return `<button class="chip${x ? ' on' : ''}" data-a="pm-ed" data-aid="${esc(al.id)}" data-m="${esc(m)}">${esc(m)}${x ? (atr ? ' · rever' : ' · plano') : ' · criar'}</button>`; }).join('')}</div></div>`; };
  openSheet('Planos de melhoria · ' + perLabel(UI.p), `<p class="hint" style="margin-top:0">Alunos em Não apto ou com NI/PI numa matéria. Cada plano tem uma meta, duas ou três tarefas e uma data para rever; no dia, aparece um aviso no Início.</p>
    ${cs.length || com.length ? [...cs, ...com].map(linha).join('') : '<p class="muted">Nenhum aluno precisa de plano de melhoria neste período.</p>'}`, `<button class="btn primary" data-a="sh-close">Concluído</button>`);
}
function sheetPlanoEd(aid, m) {
  const t = turma(), v = avalOf(t.id, UI.p), al = (t.alunos || []).find(a => a.id === aid); if (!al) return; const x = pmOf(v, aid)[m] || {};
  const lv = lvOf(v, aid, m), sp = lv && compSplit(t.ciclo, m, lv.l, tksOf(v, aid, m)), sug = sp && sp.mel && sp.mel[0] ? pgFrase(sp.mel[0].txt) : '';
  openSheet(`${nome2(al.nome)} · ${m}`, `<div class="form">${lv ? `<p class="small muted" style="margin:0">Nível atual: <b>${esc(lv.l)}</b></p>` : ''}
    <label class="field"><span class="lbl">Meta</span><input id="pm-meta" type="text" maxlength="160" value="${esc(x.meta || sug)}" placeholder="O que o aluno deve conseguir"></label>
    <label class="field"><span class="lbl">Tarefas (uma por linha)</span><textarea id="pm-tar" rows="4" maxlength="500">${esc(x.tar || '')}</textarea></label>
    <label class="field"><span class="lbl">Rever em</span><input id="pm-rev" type="date" value="${esc(x.rev || pgIso(21))}"></label></div>`,
    `${x.meta ? `<button class="btn" data-a="pm-del" data-aid="${esc(aid)}" data-m="${esc(m)}">Apagar</button>` : ''}<button class="btn primary" data-a="pm-ok" data-aid="${esc(aid)}" data-m="${esc(m)}">Guardar</button>`);
}
function pmGravar(aid, m, x) { const t = turma(), v = avalOf(t.id, UI.p); v.pm = v.pm || {}; const o = v.pm[aid] = Object.assign({}, v.pm[aid]);
  if (x) o[m] = x; else delete o[m]; if (!Object.keys(o).length) delete v.pm[aid]; if (!Object.keys(v.pm).length) delete v.pm; touchAval(v); }
Object.assign(A, {
  'pm-open': el => { if (el && el.dataset && el.dataset.id) UI.turma = el.dataset.id; sheetPlanos(); },
  'pm-ed': el => sheetPlanoEd(el.dataset.aid, el.dataset.m),
  'pm-ok': el => { const meta = $('#pm-meta').value.trim(); if (!meta) { toast('Escreva a meta.', 'bad'); return; }
    pmGravar(el.dataset.aid, el.dataset.m, {meta:meta.slice(0, 160), tar:$('#pm-tar').value.trim().slice(0, 500), rev:$('#pm-rev').value || pgIso(21)}); sheetPlanos(); toast('Plano guardado.'); },
  'pm-del': el => { if (!armed(el, 'Apagar o plano?')) return; pmGravar(el.dataset.aid, el.dataset.m, null); sheetPlanos(); }
});

/* =====================================================================
   5. Portefólio do aluno: fotografia ou vídeo do início e do fim, por matéria, lado a lado (só neste aparelho)
   ===================================================================== */
let _pfDb = null;
function pfDb() { return _pfDb || (_pfDb = new Promise((ok, ko) => { const r = indexedDB.open('caderno-ef-portefolio', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); })); }
const pfOp = (modo, f) => pfDb().then(db => new Promise((ok, ko) => { const tx = db.transaction('p', modo), q = f(tx.objectStore('p')); tx.oncomplete = () => ok(q && q.result); tx.onerror = () => ko(tx.error); }));
const pfKey = (aid, m, k) => aid + '|' + m + '|' + k;
const PF = {m:null};
function pfHtml(t, al) {
  const ms = [...new Set([...matsOf(t, UI.p), ...Object.keys(((avalOf(t.id, UI.p).af || {})[al.id]) || {})])];
  if (!ms.length) return '';
  if (!ms.includes(PF.m)) PF.m = ms[0];
  const slot = k => `<div class="pf-s" data-pf="${esc(pfKey(al.id, PF.m, k))}"><span class="eyebrow">${k === 'ini' ? 'Início da unidade' : 'Fim da unidade'}</span><div class="pf-v"><span class="muted small">A carregar…</span></div>
    <div class="btn-row"><button class="btn" data-a="pf-add" data-aid="${esc(al.id)}" data-k="${k}">Juntar fotografia ou vídeo</button></div></div>`;
  return `<div class="card pf-c"><div class="sec-h" style="margin:0"><b>Portefólio</b><span class="small muted">fica só neste aparelho</span></div>
    <div class="chips">${ms.map(m => `<button class="chip${m === PF.m ? ' on' : ''}" data-a="pf-m" data-m="${esc(m)}" data-aid="${esc(al.id)}">${esc(m)}</button>`).join('')}</div>
    <div class="pf-g">${slot('ini')}${slot('fim')}</div></div>`;
}
function pfPreencher() {
  document.querySelectorAll('[data-pf]').forEach(el => { const k = el.dataset.pf, alvo = el.querySelector('.pf-v');
    pfOp('readonly', s => s.get(k)).then(b => { if (!alvo) return;
      if (!b) { alvo.innerHTML = '<span class="muted small">Ainda nada.</span>'; return; }
      const u = URL.createObjectURL(b); alvo.innerHTML = b.type.startsWith('video') ? `<video src="${u}" controls playsinline aria-label="Vídeo do portefólio"></video>` : `<img src="${u}" alt="Fotografia do portefólio">`;
      if (!el.querySelector('[data-a="pf-del"]')) el.querySelector('.btn-row').insertAdjacentHTML('beforeend', `<button class="btn" data-a="pf-del" data-k="${esc(k)}">Apagar</button>`);
    }).catch(() => { if (alvo) alvo.innerHTML = '<span class="muted small">Este aparelho não guarda o portefólio.</span>'; }); });
}
function pfReduzir(file) {
  if (!file.type.startsWith('image')) return Promise.resolve(file);
  return new Promise(ok => { const img = new Image(), u = URL.createObjectURL(file); img.onload = () => { const s = Math.min(1, 1000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => ok(b || file), 'image/jpeg', .82); };
    img.onerror = () => ok(file); img.src = u; });
}
{ const _ev = vEvolucao; vEvolucao = function (t, al) { setTimeout(pfPreencher, 30); return _ev.apply(this, arguments) + pfHtml(t, al); }; }
Object.assign(A, {
  'pf-m': el => { PF.m = el.dataset.m; render(); },
  'pf-add': el => { const aid = el.dataset.aid, k = el.dataset.k, m = PF.m, i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*,video/*';
    i.onchange = async () => { const f = i.files && i.files[0]; if (!f) return; if (f.size > 60e6) { toast('O vídeo é grande demais (máximo 60 MB). Grave um excerto mais curto.', 'bad'); return; }
      try { const b = await pfReduzir(f); await pfOp('readwrite', s => s.put(b, pfKey(aid, m, k))); render(); toast('Guardado no portefólio deste aparelho.'); } catch (e) { toast('Não foi possível guardar neste aparelho.', 'bad'); } };
    i.click(); },
  'pf-del': el => { if (!armed(el, 'Apagar?')) return; pfOp('readwrite', s => s.delete(el.dataset.k)).then(() => render()); }
});

/* =====================================================================
   6 e 7. Balanço do período para o departamento, com metas de sucesso (CFG.metas = {geral, anos:{ano:%}})
   ===================================================================== */
const metaDe = t => { const M = CFG.metas || {}; return (M.anos || {})[anoOf(t)] ?? M.geral ?? 90; };
function balTurma(t, p) {
  const rows = alunosOf(t).map(al => ({al, r:calc(t, p, al)})), fe = rows.filter(x => x.r.FIN != null), ap = fe.filter(x => x.r.EST === 'Apto');
  const sx = s => { const f = fe.filter(x => x.al.sexo === s); return {n:f.length, ap:f.filter(x => x.r.EST === 'Apto').length}; };
  const med = fe.length ? fe.reduce((s, x) => s + x.r.FIN, 0) / fe.length : null;
  return {t, n:rows.length, fe:fe.length, ap:ap.length, suc:pgPct(ap.length, fe.length), med, F:sx('F'), M:sx('M'), meta:metaDe(t)};
}
function balMaterias(p) {
  const M = {};
  Object.values(S.turmas).forEach(t => { const v = avalOf(t.id, p); alunosOf(t).forEach(al => matsOf(t, p).forEach(m => { const x = lvOf(v, al.id, m); if (!x || !(x.l in LVP)) return;
    const o = M[m] = M[m] || {n:0, ok:0}; o.n++; if (LVP[x.l] >= LVP.I) o.ok++; })); });
  return Object.entries(M).map(([m, o]) => ({m, n:o.n, suc:pgPct(o.ok, o.n)})).sort((a, b) => a.suc - b.suc);
}
function balTexto(p) {
  const ts = Object.values(S.turmas).map(t => ({b:balTurma(t, p), a:p > 1 ? balTurma(t, p - 1) : null})), ms = balMaterias(p), med = (CFG.bal || {})[p] || '';
  const L = [`Balanço de Educação Física · ${perLabel(p, true)} · ${CFG.ano || ''}`.trim(), ''];
  ts.forEach(({b, a}) => L.push(`${b.t.nome}: ${b.suc != null ? b.suc + '% de sucesso' : 'sem classificações'} (${b.ap}/${b.fe} aptos${b.fe < b.n ? `, ${b.n - b.fe} por avaliar` : ''}); meta ${b.meta}%${b.suc != null ? (b.suc >= b.meta ? ' — atingida' : ' — não atingida') : ''}; média ${b.med != null ? b.med.toFixed(1).replace('.', ',') : '—'}${a && a.suc != null && b.suc != null ? `; ${b.suc >= a.suc ? '+' : ''}${b.suc - a.suc} pontos face ao ${perLabel(p - 1)}` : ''}${b.F.n && b.M.n ? `; raparigas ${pgPct(b.F.ap, b.F.n)}%, rapazes ${pgPct(b.M.ap, b.M.n)}%` : ''}.`));
  if (ms.length) { L.push('', 'Sucesso por matéria (alunos com nível Introdução ou acima): ' + ms.map(o => `${o.m} ${o.suc}%`).join('; ') + '.');
    const fr = ms.filter(o => o.suc < 70); if (fr.length) L.push('Matérias com mais dificuldade: ' + listaPT(fr.map(o => o.m)) + '.'); }
  L.push('', 'Medidas para o período seguinte: ' + (med || '(escrever)'));
  return L.join('\n');
}
function sheetBalanco() {
  const p = UI.p, ts = Object.values(S.turmas).map(t => balTurma(t, p)), ms = balMaterias(p), M = CFG.metas || {};
  openSheet('Balanço do período · ' + perLabel(p), `<table class="rel-t"><thead><tr><th class="l">Turma</th><th>Sucesso</th><th>Meta</th><th>Média</th><th>Raparigas</th><th>Rapazes</th></tr></thead><tbody>${ts.map(b => `<tr><td class="l">${esc(b.t.nome)}</td><td class="${b.suc != null && b.suc < b.meta ? 'low' : ''}"><b>${b.suc ?? '—'}${b.suc != null ? '%' : ''}</b></td><td>${b.meta}%</td><td>${b.med != null ? f1(b.med) : '—'}</td><td>${b.F.n ? pgPct(b.F.ap, b.F.n) + '%' : '—'}</td><td>${b.M.n ? pgPct(b.M.ap, b.M.n) + '%' : '—'}</td></tr>`).join('')}</tbody></table>
    ${ms.length ? `<div class="sec-h"><h2>Por matéria</h2><span class="small muted">nível I ou acima</span></div><div class="bal-m">${ms.map(o => `<div class="bal-r"><span>${esc(o.m)}</span><span class="bal-b"><i style="width:${o.suc}%"></i></span><b>${o.suc}%</b></div>`).join('')}</div>` : ''}
    <div class="sec-h"><h2>Metas de sucesso</h2></div>
    <div class="form"><label class="field"><span class="lbl">Meta geral (% de alunos aptos)</span><input type="number" min="0" max="100" data-in="meta-g" value="${M.geral ?? 90}"></label>
    <div class="bal-anos">${[...new Set(Object.values(S.turmas).map(t => anoOf(t)).filter(Boolean))].sort((a, b) => a - b).map(a => `<label class="field"><span class="lbl">${a}.º ano</span><input type="number" min="0" max="100" data-in="meta-a" data-ano="${a}" value="${(M.anos || {})[a] ?? ''}" placeholder="${M.geral ?? 90}"></label>`).join('')}</div>
    <label class="field"><span class="lbl">Medidas para o período seguinte</span><textarea data-in="bal-med" rows="3" maxlength="800">${esc((CFG.bal || {})[p] || '')}</textarea></label></div>`,
    `<button class="btn" data-a="bal-print">Imprimir</button><button class="btn primary" data-a="bal-copy">Copiar o texto</button>`);
}
document.addEventListener('change', e => { const el = e.target, k = el.dataset && el.dataset.in; if (!['meta-g', 'meta-a', 'bal-med'].includes(k)) return;
  CFG.metas = CFG.metas || {};
  if (k === 'meta-g') { const n = Math.round(+el.value); if (el.value !== '' && n >= 0 && n <= 100) CFG.metas.geral = n; else delete CFG.metas.geral; }
  if (k === 'meta-a') { CFG.metas.anos = CFG.metas.anos || {}; const n = Math.round(+el.value); if (el.value !== '' && n >= 0 && n <= 100) CFG.metas.anos[el.dataset.ano] = n; else delete CFG.metas.anos[el.dataset.ano]; }
  if (k === 'bal-med') { CFG.bal = CFG.bal || {}; const s = el.value.trim().slice(0, 800); if (s) CFG.bal[UI.p] = s; else delete CFG.bal[UI.p]; }
  Store.save('cfg', CFG); if (k !== 'bal-med') sheetBalanco();
});
Object.assign(A, {
  'bal-open': () => sheetBalanco(),
  'bal-copy': () => copiarTxt(balTexto(UI.p), 'Balanço copiado.'),
  'bal-print': () => printDoc('Balanço do período', `<div class="rel"><pre class="bal-pre">${esc(balTexto(UI.p))}</pre></div>`)
});

/* =====================================================================
   8. Ponto de situação a meio do período, para os encarregados de educação
   ===================================================================== */
function psTexto(t, p, al) {
  const v = avalOf(t.id, p), r = calc(t, p, al), ls = matsOf(t, p).map(m => ({m, x:lvOf(v, al.id, m)})).filter(o => o.x && o.x.l in LVP).sort((a, b) => LVP[b.x.l] - LVP[a.x.l]);
  const bem = ls.filter(o => LVP[o.x.l] >= LVP.E).slice(0, 2).map(o => o.m), mal = ls.filter(o => LVP[o.x.l] < LVP.I).map(o => o.m);
  const pior = ls.length ? ls[ls.length - 1] : null, sp = pior && compSplit(t.ciclo, pior.m, pior.x.l, tksOf(v, al.id, pior.m));
  const zs = Object.values(r.zones || {}).filter(z => z != null), saud = zs.filter(z => z >= 1).length;
  const L = [`Ponto de situação de Educação Física — ${nome2(al.nome)} (${t.nome}, ${perLabel(p, true)})`];
  L.push(bem.length ? `Está a fazer um bom trabalho em ${listaPT(bem)}.` : ls.length ? `Tem participado nas atividades de ${listaPT(ls.slice(0, 2).map(o => o.m))}.` : 'Ainda não há avaliações registadas neste período.');
  if (mal.length) L.push(`Precisa de melhorar em ${listaPT(mal)}${sp && sp.mel && sp.mel[0] ? `, sobretudo: ${pgFrase(sp.mel[0].txt).toLowerCase()}` : ''}.`);
  else if (sp && sp.mel && sp.mel[0] && pior) L.push(`Próximo passo em ${pior.m}: ${pgFrase(sp.mel[0].txt).toLowerCase()}.`);
  if (zs.length) L.push(`Aptidão física: ${saud} de ${zs.length} testes na Zona Saudável.`);
  const F = r.c.F || 0, M = r.c.M || 0; L.push(F || M ? `Assiduidade: ${F ? F + (F === 1 ? ' falta' : ' faltas') : 'sem faltas'}${M ? `, ${M} ${M === 1 ? 'aula' : 'aulas'} sem material` : ''}.` : 'Assiduidade: sem faltas nem falta de material.');
  L.push(r.EST === 'Não apto' ? 'Neste momento a avaliação ainda não é positiva; conto com o empenho do aluno nas próximas semanas.' : 'Continue assim.');
  return L.join('\n');
}
function sheetPontoSituacao() {
  const t = turma(); if (!t) return;
  openSheet('Ponto de situação para os encarregados', `<p class="hint" style="margin-top:0">Uma mensagem curta por aluno, para colar no email ou no programa da escola. Pode editar antes de copiar; não fica guardada.</p>
    <div class="list com-l">${alunosOf(t).map(al => `<div class="com-r"><div class="com-h">${avatar(al, 'sm')}<b>${esc(al.nome)}</b><span class="sp"></span><button class="btn" data-a="ps-copy" data-id="${esc(al.id)}">Copiar</button></div><textarea data-ps="${esc(al.id)}" rows="5" aria-label="Mensagem para o encarregado de ${esc(al.nome)}">${esc(psTexto(t, UI.p, al))}</textarea></div>`).join('')}</div>`,
    `<button class="btn primary" data-a="ps-all">Copiar todas</button>`);
}
Object.assign(A, {
  'ps-open': () => sheetPontoSituacao(),
  'ps-copy': el => { const ta = $(`#sheet [data-ps="${CSS.escape(el.dataset.id)}"]`); if (ta) copiarTxt(ta.value, 'Mensagem copiada.'); },
  'ps-all': () => copiarTxt([...document.querySelectorAll('#sheet [data-ps]')].map(x => x.value).join('\n\n———\n\n'), 'Mensagens copiadas.')
});

/* =====================================================================
   9. Calendário de avaliação da turma: t.cal = [{id, data, tit}]; aviso no Início na semana anterior
   ===================================================================== */
const CAL_SUG = ['Vaivém', 'Corta-mato', '4 voltas', 'Teste de conhecimentos', 'Avaliação prática', 'Natação'];
function calLista(t) { return (t.cal || []).slice().sort((a, b) => a.data.localeCompare(b.data)); }
function sheetCalAv() {
  const t = turma(); if (!t) return; const xs = calLista(t);
  openSheet('Calendário de avaliação · ' + t.nome, `<div class="list">${xs.length ? xs.map(x => `<div class="li${x.data < today() ? ' muted' : ''}"><span class="who"><b>${esc(fmtDate(x.data, {weekday:'short', day:'numeric', month:'short'}))}</b> · ${esc(x.tit)}</span><button class="btn" data-a="cav-del" data-id="${esc(x.id)}" aria-label="Apagar ${esc(x.tit)}">Apagar</button></div>`).join('') : '<p class="muted">Ainda sem datas.</p>'}</div>
    <div class="sec-h"><h2>Juntar uma data</h2></div>
    <div class="form"><div class="ed-j"><input id="cal-d" type="date" value="${esc(pgIso(7))}" aria-label="Data"><input id="cal-t" type="text" maxlength="80" placeholder="O que vai ser avaliado" aria-label="O que vai ser avaliado"></div>
    <div class="chips">${CAL_SUG.map(s => `<button class="chip" data-a="cav-sug" data-t="${esc(s)}">${esc(s)}</button>`).join('')}</div><button class="btn primary" data-a="cav-add">Juntar</button></div>`,
    `<button class="btn" data-a="cav-print">Projetar ou imprimir</button><button class="btn primary" data-a="sh-close">Concluído</button>`);
}
Object.assign(A, {
  'cav-open': el => { if (el && el.dataset && el.dataset.id) UI.turma = el.dataset.id; sheetCalAv(); },
  'cav-sug': el => { const i = $('#cal-t'); if (i) i.value = el.dataset.t; },
  'cav-add': () => { const t = turma(), d = $('#cal-d').value, s = $('#cal-t').value.trim(); if (!d || !s) { toast('Escolha a data e escreva o que vai ser avaliado.', 'bad'); return; }
    (t.cal = t.cal || []).push({id:uid(), data:d, tit:s.slice(0, 80)}); Store.save('turmas', t); sheetCalAv(); },
  'cav-del': el => { const t = turma(); t.cal = (t.cal || []).filter(x => x.id !== el.dataset.id); if (!t.cal.length) delete t.cal; Store.save('turmas', t); sheetCalAv(); },
  'cav-print': () => { const t = turma(); printDoc('Calendário de avaliação', `<div class="crit-p"><p class="crit-pt">${esc(t.nome)} · Educação Física</p><h1>Calendário de avaliação</h1><table class="rel-t"><tbody>${calLista(t).filter(x => x.data >= today()).map(x => `<tr><td class="l"><b>${esc(fmtDate(x.data, {weekday:'long', day:'numeric', month:'long'}))}</b></td><td class="l">${esc(x.tit)}</td></tr>`).join('') || '<tr><td>Sem datas marcadas.</td></tr>'}</tbody></table></div>`); }
});

/* Alertas do Início: datas de avaliação na próxima semana, planos de melhoria a rever, meta de sucesso em risco */
{ const _al = alertsOf; alertsOf = function (t, p) {
  const out = _al.apply(this, arguments);
  calLista(t).filter(x => { const d = diasAte(x.data); return d >= 0 && d <= 7; }).forEach(x => { const d = diasAte(x.data);
    out.push({k:'info', txt:`${x.tit} ${d === 0 ? 'hoje' : d === 1 ? 'amanhã' : `daqui a ${d} dias`} (${fmtDate(x.data, {weekday:'short', day:'numeric', month:'short'})}). Lembre os alunos.`, a:'act:cav-open'}); });
  const v = avalOf(t.id, p), rv = [];
  Object.entries(v.pm || {}).forEach(([aid, o]) => Object.entries(o).forEach(([m, x]) => { if (x.rev && x.rev <= today()) { const al = (t.alunos || []).find(a => a.id === aid); if (al) rv.push(nome2(al.nome) + ' (' + m + ')'); } }));
  if (rv.length) out.push({k:'warn', txt:`Rever ${rv.length === 1 ? 'o plano de melhoria' : 'os planos de melhoria'}: ${rv.join(', ')}.`, a:'act:pm-open'});
  const b = balTurma(t, p); if (b.fe >= Math.max(3, b.n / 2) && b.suc != null && b.suc < b.meta) out.push({k:'warn', txt:`Sucesso previsto de ${b.suc}%, abaixo da meta de ${b.meta}%. Veja os planos de melhoria.`, a:'act:pm-open'});
  return out;
}; }

/* =====================================================================
   10. Observação de aulas entre colegas: CFG.oa = [{id, data, papel, quem, turma, it:{k:1–4}, fortes, sug}]
   ===================================================================== */
const OA_IT = [['obj', 'Objetivos claros e partilhados com os alunos'], ['org', 'Organização, transições e uso do espaço'], ['tam', 'Tempo de atividade motora'], ['fb', 'Feedback aos alunos'],
  ['dif', 'Diferenciação por níveis'], ['cli', 'Clima, regras e relação pedagógica'], ['seg', 'Segurança'], ['fec', 'Fecho da aula e reflexão com os alunos']];
const OA_ESC = ['', 'A melhorar', 'Suficiente', 'Bom', 'Muito bom'];
let OA = null;
function sheetObsAulas() {
  const xs = (CFG.oa || []).slice().sort((a, b) => b.data.localeCompare(a.data));
  openSheet('Observação de aulas entre colegas', `<p class="hint" style="margin-top:0">Para a supervisão pedagógica: uma grelha simples com os pontos fortes, as sugestões e um resumo para o relatório.</p>
    <div class="list">${xs.length ? xs.map(x => `<button class="li" data-a="oa-ed" data-id="${esc(x.id)}"><span class="who"><b>${esc(fmtDate(x.data, {day:'numeric', month:'short', year:'numeric'}))}</b> · ${x.papel === 'fui' ? 'Fui observado' : 'Observei'}${x.quem ? ' · ' + esc(x.quem) : ''}${x.turma ? ' · ' + esc(x.turma) : ''}</span><span class="end muted">›</span></button>`).join('') : '<p class="muted">Ainda sem observações.</p>'}</div>`,
    `<button class="btn primary" data-a="oa-novo">Nova observação</button>`);
}
function sheetObsAula() {
  const x = OA;
  openSheet('Observação de aula', `<div class="form"><div class="seg block">${[['observei', 'Observei a aula de um colega'], ['fui', 'Fui observado']].map(([k, n]) => `<button class="${x.papel === k ? 'on' : ''}" data-a="oa-papel" data-k="${k}">${n}</button>`).join('')}</div>
    <div class="ed-j"><input type="date" data-oa="data" value="${esc(x.data)}" aria-label="Data"><input type="text" data-oa="quem" maxlength="60" value="${esc(x.quem || '')}" placeholder="${x.papel === 'fui' ? 'Observador' : 'Colega'}" aria-label="Colega"><input type="text" data-oa="turma" maxlength="30" value="${esc(x.turma || '')}" placeholder="Turma" aria-label="Turma"></div>
    ${OA_IT.map(([k, n]) => `<div class="field"><span class="lbl">${n}</span><div class="seg">${[1, 2, 3, 4].map(v => `<button class="${x.it[k] === v ? 'on' : ''}" data-a="oa-it" data-k="${k}" data-v="${v}" aria-pressed="${x.it[k] === v}">${OA_ESC[v]}</button>`).join('')}</div></div>`).join('')}
    <label class="field"><span class="lbl">Pontos fortes</span><textarea data-oa="fortes" rows="3" maxlength="600">${esc(x.fortes || '')}</textarea></label>
    <label class="field"><span class="lbl">Sugestões</span><textarea data-oa="sug" rows="3" maxlength="600">${esc(x.sug || '')}</textarea></label></div>`,
    `${(CFG.oa || []).some(o => o.id === x.id) ? '<button class="btn" data-a="oa-del">Apagar</button>' : ''}<button class="btn" data-a="oa-copy">Copiar o resumo</button><button class="btn primary" data-a="oa-ok">Guardar</button>`);
}
function oaLer() { document.querySelectorAll('#sheet [data-oa]').forEach(el => { const v = el.value.trim(); if (v) OA[el.dataset.oa] = v; else delete OA[el.dataset.oa]; }); if (!OA.data) OA.data = today(); }
function oaResumo(x) {
  const ok = OA_IT.filter(([k]) => x.it[k] >= 3).map(([, n]) => n.toLowerCase()), mel = OA_IT.filter(([k]) => x.it[k] === 1).map(([, n]) => n.toLowerCase());
  return [`Observação de aula de Educação Física — ${fmtDate(x.data, {day:'numeric', month:'long', year:'numeric'})}${x.turma ? ', ' + x.turma : ''} (${x.papel === 'fui' ? 'aula observada' + (x.quem ? ' por ' + x.quem : '') : 'aula de ' + (x.quem || 'um colega')}).`,
    ...OA_IT.filter(([k]) => x.it[k]).map(([k, n]) => `- ${n}: ${OA_ESC[x.it[k]]}`),
    ok.length ? `Destaques: ${listaPT(ok)}.` : '', mel.length ? `A melhorar: ${listaPT(mel)}.` : '',
    x.fortes ? `Pontos fortes: ${x.fortes}` : '', x.sug ? `Sugestões: ${x.sug}` : ''].filter(Boolean).join('\n');
}
Object.assign(A, {
  'oa-open': () => sheetObsAulas(),
  'oa-novo': () => { OA = {id:uid(), data:today(), papel:'observei', it:{}}; sheetObsAula(); },
  'oa-ed': el => { const x = (CFG.oa || []).find(o => o.id === el.dataset.id); if (!x) return; OA = clone(x); OA.it = OA.it || {}; sheetObsAula(); },
  'oa-papel': el => { oaLer(); OA.papel = el.dataset.k; sheetObsAula(); },
  'oa-it': el => { oaLer(); const k = el.dataset.k, v = +el.dataset.v; if (OA.it[k] === v) delete OA.it[k]; else OA.it[k] = v; sheetObsAula(); },
  'oa-copy': () => { oaLer(); copiarTxt(oaResumo(OA), 'Resumo copiado.'); },
  'oa-ok': () => { oaLer(); CFG.oa = (CFG.oa || []).filter(o => o.id !== OA.id).concat(OA); Store.save('cfg', CFG); sheetObsAulas(); toast('Observação guardada.'); },
  'oa-del': el => { if (!armed(el, 'Apagar?')) return; CFG.oa = (CFG.oa || []).filter(o => o.id !== OA.id); if (!CFG.oa.length) delete CFG.oa; Store.save('cfg', CFG); sheetObsAulas(); }
});
