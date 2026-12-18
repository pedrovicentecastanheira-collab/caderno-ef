/* ---------- saúde e segurança, ocorrências, material emprestado; tarefas com vídeo ---------- */

/* 1. Saúde e segurança: restrição de cada aluno visível na aula; ocorrências e material emprestado por turma */
const OC_TIPOS = ['Lesão', 'Mal-estar', 'Comportamento', 'Material danificado', 'Outra'];
const OC = {aid:null, tipo:'Lesão', txt:'', med:'', ee:false};
const ocDe = t => (t.ocor || []).slice().sort((a, b) => b.d.localeCompare(a.d) || (b.c || 0) - (a.c || 0));
const empAbertos = t => (t.emp || []).filter(x => !x.dev);
function ocGravar(t, o) { t.ocor = t.ocor || []; t.ocor.push(Object.assign({id:uid(), d:today(), c:Date.now()}, o)); Store.save('turmas', t); }
function ocLinha(t, o) { const al = (t.alunos || []).find(x => x.id === o.aid); return `<div class="li oc-li"><span class="who col"><b>${esc(o.tipo)} · ${esc(al ? nome2(al.nome) : 'Aluno')}</b><span class="small muted">${esc(fmtDate(o.d, {day:'numeric', month:'short'}))}${o.ee ? ' · EE avisado' : ''}${o.txt ? ' · ' + esc(encurta(o.txt, 80)) : ''}</span></span><button class="btn sm" data-a="oc-print" data-id="${esc(o.id)}">Imprimir</button></div>`; }
// formulário curto, usado no pavilhão e na janela «Ocorrências»
function ocForm(t, onde) {
  const als = alunosOf(t);
  return `<div class="form oc-f"><div class="field"><label for="oc-al-${onde}">Aluno</label><select id="oc-al-${onde}" data-in="oc-al"><option value="">Escolher…</option>${als.map(al => `<option value="${esc(al.id)}"${OC.aid === al.id ? ' selected' : ''}>${esc(al.num ?? '')} · ${esc(al.nome)}</option>`).join('')}</select></div>
    <div class="chips">${OC_TIPOS.map(k => `<button class="chip ${OC.tipo === k ? 'on' : ''}" data-a="oc-tipo" data-k="${esc(k)}">${esc(k)}</button>`).join('')}</div>
    <div class="field"><label for="oc-txt-${onde}">O que aconteceu</label><textarea id="oc-txt-${onde}" data-in="oc-txt" rows="2">${esc(OC.txt)}</textarea></div>
    <div class="field"><label for="oc-med-${onde}">O que se fez</label><textarea id="oc-med-${onde}" data-in="oc-med" rows="2" placeholder="Ex.: gelo, repouso, enfermaria, contacto ao encarregado de educação">${esc(OC.med)}</textarea></div>
    <label class="cli"><input type="checkbox" data-in="oc-ee"${OC.ee ? ' checked' : ''}> Encarregado de educação avisado</label>
    <button class="btn primary${onde === 'pv' ? ' pv-big pv-go' : ''}" data-a="oc-gravar" data-onde="${onde}">Registar ocorrência</button></div>`;
}
function ocRapido(t) {
  const ab = empAbertos(t), oc = ocDe(t).filter(o => o.d === today());
  return `<div class="pv-oc">${ocForm(t, 'pv')}${oc.length ? `<h3>Hoje</h3><div class="list">${oc.map(o => ocLinha(t, o)).join('')}</div>` : ''}
    <h3>Material emprestado</h3>${empForm(t)}${ab.length ? `<div class="list">${ab.map(x => empLinha(t, x)).join('')}</div>` : '<p class="small muted">Nada por devolver.</p>'}</div>`;
}
function empForm(t) { return `<div class="emp-f"><select data-in="emp-al" aria-label="Aluno"><option value="">Aluno…</option>${alunosOf(t).map(al => `<option value="${esc(al.id)}">${esc(nome2(al.nome))}</option>`).join('')}</select><input type="text" id="emp-item" placeholder="O quê (ex.: sapatilhas)" aria-label="Material emprestado"><button class="btn" data-a="emp-add">Emprestar</button></div>`; }
function empLinha(t, x) { const al = (t.alunos || []).find(y => y.id === x.aid); return `<div class="li"><span class="who col"><b>${esc(x.item)}</b><span class="small muted">${esc(al ? nome2(al.nome) : '')} · desde ${esc(fmtDate(x.d, {day:'numeric', month:'short'}))}</span></span><button class="btn sm" data-a="emp-dev" data-id="${esc(x.id)}">Devolvido</button></div>`; }
function sheetOcorr() {
  const t = turma(), xs = ocDe(t), ab = empAbertos(t), sg = pvSaude(t);
  const body = `<div class="stack">${sg.length ? `<div class="card"><b>Restrições de saúde</b><ul class="pp-l">${sg.map(al => `<li><b>${esc(nome2(al.nome))}</b>: ${esc(al.saude)}</li>`).join('')}</ul></div>` : ''}
    <details class="card oc-novo"${xs.length ? '' : ' open'}><summary><b>Registar ocorrência</b></summary>${ocForm(t, 'sh')}</details>
    <div class="sec-h"><h2>Ocorrências (${xs.length})</h2>${xs.length ? '<button class="link" data-a="oc-print-all">Imprimir todas</button>' : ''}</div>${xs.length ? `<div class="list">${xs.map(o => ocLinha(t, o)).join('')}</div>` : '<p class="small muted">Nenhuma ocorrência registada.</p>'}
    <div class="sec-h"><h2>Material emprestado</h2></div>${empForm(t)}${ab.length ? `<div class="list">${ab.map(x => empLinha(t, x)).join('')}</div>` : '<p class="small muted">Nada por devolver.</p>'}</div>`;
  if ($('#sheet').hidden) openSheet('Segurança e ocorrências · ' + t.nome, body); else updSheet(body);
}
function ocDoc(t, o) {
  const al = (t.alunos || []).find(x => x.id === o.aid) || {nome:'—'};
  return `<section class="rel">${docHead('Registo de ocorrência', 'Turma ' + t.nome)}<table class="rel-t"><tbody>
    <tr><td class="l"><b>Aluno</b></td><td class="l">${esc(al.nome)}${al.num != null ? ' (n.º ' + esc(al.num) + ')' : ''}</td></tr>
    <tr><td class="l"><b>Data</b></td><td class="l">${esc(fmtDate(o.d, {day:'numeric', month:'long', year:'numeric'}))}</td></tr>
    <tr><td class="l"><b>Tipo</b></td><td class="l">${esc(o.tipo)}</td></tr>
    <tr><td class="l"><b>O que aconteceu</b></td><td class="l">${esc(o.txt || '—')}</td></tr>
    <tr><td class="l"><b>O que se fez</b></td><td class="l">${esc(o.med || '—')}</td></tr>
    <tr><td class="l"><b>Encarregado de educação</b></td><td class="l">${o.ee ? 'Avisado' : 'Não avisado'}</td></tr>
    ${(al.saude || '').trim() ? `<tr><td class="l"><b>Restrições de saúde</b></td><td class="l">${esc(al.saude)}</td></tr>` : ''}</tbody></table>
    <p class="rel-s" style="margin-top:40px">O professor: ______________________________ ${esc(CFG.prof || '')}</p></section>`;
}
Object.assign(A, {
  'oc-open': () => sheetOcorr(),
  'oc-tipo': el => { OC.tipo = el.dataset.k; ocRefresh(); },
  'oc-gravar': el => { const t = turma(); if (!OC.aid) { toast('Escolha o aluno.', 'bad'); return; }
    ocGravar(t, {aid:OC.aid, tipo:OC.tipo, txt:OC.txt.trim(), med:OC.med.trim(), ee:OC.ee}); Object.assign(OC, {aid:null, tipo:'Lesão', txt:'', med:'', ee:false}); toast('Ocorrência registada.'); ocRefresh(); },
  'oc-print': el => { const t = turma(), o = (t.ocor || []).find(x => x.id === el.dataset.id); if (!o) return; if (!$('#sheet').hidden) closeSheet(); if ($('#pv') && !$('#pv').hidden) A['pv-sair'](); printDoc('Registo de ocorrência', ocDoc(t, o)); },
  'oc-print-all': () => { const t = turma(); closeSheet(); printDoc('Ocorrências · ' + t.nome, ocDe(t).map(o => ocDoc(t, o)).join('')); },
  'emp-add': el => { const t = turma(), box = el.closest('.emp-f'), aid = box.querySelector('[data-in="emp-al"]').value, item = box.querySelector('#emp-item').value.trim();
    if (!aid || !item) { toast('Escolha o aluno e escreva o material.', 'bad'); return; } t.emp = t.emp || []; t.emp.push({id:uid(), aid, item, d:today()}); Store.save('turmas', t); ocRefresh(); },
  'emp-dev': el => { const t = turma(), x = (t.emp || []).find(y => y.id === el.dataset.id); if (!x) return; x.dev = today(); Store.save('turmas', t); ocRefresh(); }
});
function ocRefresh() { if ($('#pv') && !$('#pv').hidden) pvRender(); else if (!$('#sheet').hidden && $('#sheet .oc-f')) sheetOcorr(); }
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.in; if (k === 'oc-txt') OC.txt = e.target.value; else if (k === 'oc-med') OC.med = e.target.value; });
document.addEventListener('change', e => { const el = e.target, k = el.dataset && el.dataset.in;
  if (k === 'oc-al') OC.aid = el.value || null; else if (k === 'oc-ee') OC.ee = el.checked;
  else if (k === 'sg-saude') { const t = turma(), al = (t.alunos || []).find(x => x.id === el.dataset.id); if (al) { al.saude = el.value.trim(); Store.save('turmas', t); toast('Guardado.'); } } });
// ficha do aluno: restrições de saúde e ocorrências
{ const _ap = vAlunoPage; vAlunoPage = function (t, al, split) {
  const h = _ap(t, al, split); if ((UI.atab || 'resumo') !== 'resumo') return h;
  const xs = ocDe(t).filter(o => o.aid === al.id), emp = empAbertos(t).filter(x => x.aid === al.id);
  const card = `<div class="card form sg-card"><label for="sg-${esc(al.id)}" class="lbl">Saúde e segurança (aparece na aula)</label><textarea id="sg-${esc(al.id)}" data-in="sg-saude" data-id="${esc(al.id)}" rows="2" placeholder="Ex.: asma, traz inalador; não faz impactos até março">${esc(al.saude || '')}</textarea>
    ${xs.length ? `<p class="small" style="margin:6px 0 0"><b>Ocorrências:</b> ${xs.map(o => esc(fmtDate(o.d, {day:'numeric', month:'short'}) + ' ' + o.tipo.toLowerCase())).join(' · ')}</p>` : ''}${emp.length ? `<p class="small" style="margin:6px 0 0"><b>Material por devolver:</b> ${esc(emp.map(x => x.item).join(', '))}</p>` : ''}
    <button class="link" data-a="oc-open">Registar ocorrência</button></div>`;
  const i = h.lastIndexOf('</div>'); return h.slice(0, i) + card + h.slice(i); }; }
// na aula: alerta de saúde, botão de ocorrências e marca nos alunos com restrições
{ const _vma = vModoAula; vModoAula = function (t) {
  let h = _vma(t); const sg = pvSaude(t);
  h = h.replace('<div class="btn-row ma-ac">', `${sg.length ? `<div class="note warn sg-al"><b>Atenção à saúde:</b> ${sg.map(al => `${esc(nome2(al.nome))} (${esc(encurta(al.saude, 60))})`).join(' · ')}</div>` : ''}<div class="btn-row ma-ac"><button class="btn" data-a="oc-open">Ocorrência</button>`);
  sg.forEach(al => { h = h.replace(`data-a="ma-ps" data-aid="${esc(al.id)}">`, `data-a="ma-ps" data-aid="${esc(al.id)}"><i class="pv-sg" aria-label="Atenção à saúde">!</i>`); });
  return h; }; }
// Relatórios › Documentos: ocorrências da turma
{ const _vd = vDocs; vDocs = function (t) { return _vd(t).replace(/(<button class="card doc" data-a="da-open">[\s\S]*?<\/button>)/, `$1<button class="card doc" data-a="oc-open"><b>Segurança e ocorrências</b><span class="hint">Restrições de saúde, ocorrências (lesões, mal-estar, comportamento) e material emprestado.</span></button>`); }; }

/* 2. Banco de tarefas com vídeo: na Demonstração, as tarefas de cada nível também têm vídeo */
// O vídeo de uma tarefa guarda-se como os das competências, com a chave «matéria|ex:id».
VID.modo = 'comp';
const vidTarefas = (m, k) => exAll().filter(x => x.m === m && x.lv === k);
{ const _vc = vidCorpo; vidCorpo = function () {
  const tog = m => `<div class="seg vd-modo">${[['comp', 'Competências'], ['tar', 'Tarefas']].map(([k, n]) => `<button data-a="vd-modo" data-k="${k}" class="${VID.modo === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  if (VID.modo !== 'tar') { if (String(VID.c || '').startsWith('ex:')) VID.c = null; return _vc().replace('<div class="vd-top">', '<div class="vd-top">' + tog()); }
  const t = turma(); if (!t) return '';
  const ms = vidMats(t); if (!ms.includes(VID.m)) VID.m = ms[0]; if (!VID.m) return '<p class="pj-vazio">Sem matérias neste período.</p>';
  const ks = GS_ORD.filter(k => vidTarefas(VID.m, k).length); if (!ks.length) return `<div class="vd"><div class="vd-top">${tog()}</div><p class="pj-vazio">Ainda não há tarefas de ${esc(VID.m)} no banco de exercícios.</p></div>`;
  if (!ks.includes(VID.k)) VID.k = ks[0];
  const xs = vidTarefas(VID.m, VID.k); if (!xs.some(x => 'ex:' + x.id === VID.c)) VID.c = 'ex:' + xs[0].id;
  // reaproveita o desenho das competências e troca o texto pela tarefa
  const ex = xs.find(x => 'ex:' + x.id === VID.c), i = xs.indexOf(ex), vd = vidOf(VID.m, VID.c);
  let player = '';
  if (vd && vd.f) player = `<video class="vd-v" id="vd-v" controls playsinline loop aria-label="Demonstração"></video>`;
  else if (vd && vd.u) { const e = vidEmbed(vd.u); player = e ? `<iframe class="vd-v" src="${esc(e)}" title="Demonstração" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>` : `<a class="btn primary big" href="${esc(vd.u)}" target="_blank" rel="noopener">Abrir o vídeo ›</a>`; }
  else player = `<div class="vd-sem"><p>${esc(ex.desc || '')}</p></div>`;
  return `<div class="vd"><div class="vd-top">${tog()}<div class="chips">${ms.map(m => `<button class="chip ${m === VID.m ? 'on' : ''}" data-a="vd-m" data-m="${esc(m)}">${subIcon(m, anoOf(t))}${esc(m)}</button>`).join('')}</div>
      <div class="seg">${ks.map(k => `<button data-a="vd-k" data-k="${k}" class="${k === VID.k ? 'on' : ''}">${LVN[k]}</button>`).join('')}</div></div>
    <div class="vd-main"><div class="vd-nav"><button class="btn big" data-a="vd-c" data-d="-1" aria-label="Tarefa anterior"${i <= 0 ? ' disabled' : ''}>‹</button><h2 class="vd-txt">${esc(ex.nome)}</h2><button class="btn big" data-a="vd-c" data-d="1" aria-label="Tarefa seguinte"${i >= xs.length - 1 ? ' disabled' : ''}>›</button></div>
      <div class="vd-pl">${player}</div>${ex.crit ? `<p class="vd-crit"><b>Critérios de êxito:</b> ${esc(ex.crit)}</p>` : ''}<p class="vd-n small">${i + 1} de ${xs.length} · ${esc(VID.m)} · ${esc(LVN[VID.k])}</p></div>
    <details class="vd-ed"${vd ? '' : ' open'}><summary>${vd ? 'Trocar o vídeo' : 'Juntar um vídeo'}</summary><div class="vd-edc">
      <a class="btn" href="${esc(vidBusca(VID.m, ex.nome))}" target="_blank" rel="noopener">Procurar no YouTube</a>
      <div class="vd-url"><input type="url" id="vd-url" placeholder="Colar a ligação (YouTube, Vimeo, Google Drive…)" aria-label="Ligação do vídeo" value="${esc(vd && vd.u || '')}"><button class="btn primary" data-a="vd-gu">Guardar</button></div>
      <button class="btn" data-a="vd-f">Usar um vídeo deste aparelho</button>${vd ? '<button class="btn" data-a="vd-del">Retirar o vídeo</button>' : ''}</div></details></div>`;
}; }
{ const _c = A['vd-c']; A['vd-c'] = el => { if (VID.modo !== 'tar') return _c(el); const xs = vidTarefas(VID.m, VID.k), i = xs.findIndex(x => 'ex:' + x.id === VID.c) + +el.dataset.d; if (xs[i]) { VID.c = 'ex:' + xs[i].id; projRender(); } }; }
A['vd-modo'] = el => { VID.modo = el.dataset.k; VID.c = null; VID.k = null; projRender(); };
// Estações projetadas: a tarefa com vídeo tem um botão para a demonstração
A['vd-tar'] = el => { const ex = exById(el.dataset.id); if (!ex) return; VID.modo = 'tar'; VID.m = ex.m; VID.k = ex.lv; VID.c = 'ex:' + ex.id; PROJ.sec = 'vid'; projRender(); };
{ const _pr = projRender; projRender = function () {
  _pr(); if (PROJ.sec !== 'est') return; const t = turma(), a = t && aulasOf(t.id).filter(x => x.data === today()).pop(), P = a && a.plano; if (!P || !P.dif || !P.dif.m) return;
  document.querySelectorAll('#proj .pj-g').forEach((g, i) => { const k = ['I', 'E', 'A'].filter(x => difGrupos(t, a, P.dif.m).g[x].length)[i], ex = k && exById((P.dif.g || {})[k]);
    if (ex) g.insertAdjacentHTML('beforeend', `<button class="btn pj-vt" data-a="vd-tar" data-id="${esc(ex.id)}">▶ Ver demonstração${vidOf(ex.m, 'ex:' + ex.id) ? '' : ' (juntar vídeo)'}</button>`); }); }; }
