/* ---------- painel do período, grupos sugeridos, observar numa só janela, documentos dos alunos ---------- */

/* 1. Grupos de nível sugeridos a partir da última aula observada */
const GS_ORD = ['I', 'E', 'A'];
function gsUltimaData(t, p, m) {
  const v = avalOf(t.id, p); let d = '';
  alunosOf(t).forEach(al => Object.values(evMap(v, al.id, m)).forEach(l => l.forEach(x => { if (x[0] <= today() && x[0] > d) d = x[0]; })));
  return d;
}
// Para cada aluno: o grupo atual (do nível) e, se a última aula o justificar, o grupo sugerido.
function gruposSug(t, m) {
  const p = UI.p, v = avalOf(t.id, p), d = gsUltimaData(t, p, m), cs = compsOf(t.ciclo, m).filter(contaNivel), out = [];
  if (!d || !cs.length) return {d, mov:[]};
  alunosOf(t).forEach(al => {
    if ((REG[regAt(al, p)] || REG.Normal).af === 0) return;
    const l = (lvOf(v, al.id, m) || {}).l || aiLv(t, al.id, m), k = l ? DG[l] : 'I', i = GS_ORD.indexOf(k), ev = evMap(v, al.id, m);
    const dia = c => { const x = (ev[c.id] || []).find(y => y[0] === d); return x ? x[1] : null; };
    const prox = GS_ORD[i + 1], okProx = prox ? cs.filter(c => c.k === prox && dia(c) === 1).length : 0;
    const proprias = cs.filter(c => c.k === k), ok = proprias.filter(c => dia(c) === 1).length, no = proprias.filter(c => dia(c) === 0).length;
    if (prox && (okProx >= 2 || (ok >= 3 && !no))) out.push({al, de:k, para:prox, pq:okProx >= 2 ? `conseguiu ${okProx} competências de ${LVN[prox]}` : `conseguiu as ${ok} de ${LVN[k]} que tentou`});
    else if (no >= 2 && !ok) out.push(i > 0 ? {al, de:k, para:GS_ORD[i - 1], pq:`não conseguiu ${no} competências de ${LVN[k]}`} : {al, de:k, para:k, pq:`a reforçar: falhou ${no} competências de ${LVN[k]}`});
  });
  return {d, mov:out};
}
// A sugestão aceite fica na turma e vale para as aulas dos 14 dias seguintes.
const gsAtiva = (t, m, d) => { const g = t && t.gsug; return g && g.m === m && d >= g.d && d <= isoDe(new Date(new Date(g.d).getTime() + 14 * 864e5)) ? g : null; };
{ const _dg = difGrupos; difGrupos = function (t, a, m) {
  const r = _dg(t, a, m), g = gsAtiva(t, m, a.data || today()); if (!g) return r;
  Object.entries(g.mov || {}).forEach(([aid, k]) => {
    let al = null; GS_ORD.forEach(x => { const i = r.g[x].findIndex(y => y.id === aid); if (i >= 0) al = r.g[x].splice(i, 1)[0]; });
    if (!al) { const i = r.sem.findIndex(y => y.id === aid); if (i >= 0) al = r.sem.splice(i, 1)[0]; }
    if (al && r.g[k]) r.g[k].push(al);
  });
  return r; }; }
function gsHtml(t, m, compacto) {
  const {d, mov} = gruposSug(t, m), g = gsAtiva(t, m, today());
  if (!d) return compacto ? '' : `<p class="small muted">Ainda não há observações em ${esc(m)} neste período.</p>`;
  const muda = mov.filter(x => x.para !== x.de), ref = mov.filter(x => x.para === x.de);
  if (!mov.length) return `<p class="small muted">Na última aula observada (${esc(fmtDate(d, {day:'numeric', month:'short'}))}) ninguém precisa de mudar de grupo em ${esc(m)}.</p>`;
  const lin = x => `<li><b>${esc(nome2(x.al.nome))}</b> ${x.para === x.de ? '' : `${esc(LVN[x.de])} → <b>${esc(LVN[x.para])}</b> `}<span class="muted">· ${esc(x.pq)}</span></li>`;
  return `<div class="gs"><p class="small" style="margin:0">A partir da aula de ${esc(fmtDate(d, {day:'numeric', month:'short'}))} em <b>${esc(m)}</b>:</p>
    ${muda.length ? `<ul class="gs-l">${muda.map(lin).join('')}</ul>` : ''}${ref.length ? `<ul class="gs-l">${ref.map(lin).join('')}</ul>` : ''}
    ${muda.length ? (g && g.d === today() ? '<p class="small ok-t">✓ Aplicado às próximas aulas (estações por grupo de nível).</p>' : `<button class="btn sm" data-a="gs-usar" data-m="${esc(m)}">Usar estes grupos nas próximas aulas</button>`) : ''}</div>`;
}
// na aula: dentro das estações por grupo de nível
{ const _dh = difHtml; difHtml = function (t, a) {
  const h = _dh(t, a), P = paOf(a); if (!P.dif || !P.dif.m) return h;
  const s = gsHtml(t, P.dif.m, true); return s ? h.replace(/<div class="dif">/, `<details class="gs-d"><summary>Grupos sugeridos pela última aula</summary>${s}</details><div class="dif">`) : h; }; }

/* 2. Painel do período (Turma › Aulas) */
function ppAtrasos(t, p) {
  const pl = planOf(t, p), per = CFG.per[p - 1] || {}; if (!pl.length || !per.ini || !per.fim) return [];
  const ini = new Date(per.ini), fim = new Date(fimPer(t, p) || per.fim), f = Math.max(0, Math.min(1, (new Date(today()) - ini) / Math.max(1, fim - ini)));
  let esperado = pl.reduce((s, u) => s + u.n, 0) * f; const out = [];
  pl.forEach(u => { const e = Math.min(u.n, esperado); esperado = Math.max(0, esperado - u.n); const d = dadasOf(t, p, u.m);
    if (d < Math.floor(e) - 1) out.push({m:u.m, d, e:Math.floor(e), n:u.n}); });
  return out;
}
function vPainelPer(t) {
  const p = UI.p; if (!(t.alunos || []).length || !aulasOf(t.id).some(a => periodOf(a.data) === p)) return '';
  const falta = fechoItens(t, p).filter(x => !x.opc && x.n), ms = matsOf(t, p);
  const semO = []; ms.forEach(m => semObs(t, p, m).filter(x => x.n >= 3).forEach(x => semO.push(Object.assign({m}, x))));
  const atr = ppAtrasos(t, p), mAtual = udAtual(t, p) || ms[0], sug = mAtual ? gruposSug(t, mAtual).mov.filter(x => x.para !== x.de) : [];
  const n = (falta.length ? 1 : 0) + (semO.length ? 1 : 0) + (atr.length ? 1 : 0) + (sug.length ? 1 : 0);
  const sec = (tit, num, corpo, open) => `<details class="pp-s"${open ? ' open' : ''}><summary><span class="pp-n ${num ? 'nx' : 'ok'}">${num ? (num > 99 ? '99+' : num) : '✓'}</span><b>${esc(tit)}</b></summary><div class="pp-c">${corpo}</div></details>`;
  const porM = {}; semO.forEach(x => (porM[x.m] = porM[x.m] || []).push(x));
  return `<div class="card pp"><div class="sec-h" style="margin:0"><h2 style="font-size:18px">Painel do ${esc(perLabel(p, true))}</h2><span class="pill ${n ? 'bad' : 'ok'}">${n ? n + ' a tratar' : 'Em dia'}</span></div>
    ${sec('Falta avaliar', falta.reduce((s, x) => s + x.n, 0), falta.length ? `<ul class="pp-l">${falta.map(x => `<li>${esc(x.t)}: <b>${x.k === 'mat' ? esc(x.d) : x.n + ' ' + esc(x.d)}</b></li>`).join('')}</ul><button class="btn sm" data-a="pp-fecho">Ver o fecho do período</button>` : '<p class="small muted">Tudo avaliado até agora.</p>')}
    ${sec('Sem observação há 3 ou mais aulas', semO.length, semO.length ? Object.entries(porM).map(([m, xs]) => `<div class="pp-m"><span class="small muted">${esc(m)}</span><div class="chips">${xs.sort((a, b) => b.n - a.n).map(x => `<button class="chip" data-a="pp-obs" data-m="${esc(m)}" data-id="${esc(x.al.id)}">${esc(nome2(x.al.nome))} · ${x.n}</button>`).join('')}</div></div>`).join('') : '<p class="small muted">Todos os alunos foram observados nas últimas aulas.</p>')}
    ${sec('Matérias atrasadas face ao plano', atr.length, atr.length ? `<ul class="pp-l">${atr.map(x => `<li><b>${esc(x.m)}</b>: ${x.d} de ${x.n} aulas dadas (já deviam ser ${x.e})</li>`).join('')}</ul><button class="btn sm" data-a="pp-plano">Rever o plano</button>` : planOf(t, p).length ? '<p class="small muted">O plano está a ser cumprido.</p>' : '<p class="small muted">Sem plano do período. <button class="link" data-a="pp-plano">Planear</button></p>')}
    ${mAtual ? sec('Grupos para a próxima aula', sug.length, gsHtml(t, mAtual)) : ''}</div>`;
}
{ const _va = vAulas; vAulas = function (t) { return vPainelPer(t) + _va(t); }; }

/* 3. Observar: uma só janela com quatro modos */
const OB_MODOS = [['rapida', 'Rápida'], ['aluno', 'Um aluno'], ['grupos', 'Grupos'], ['turma', 'Turma']];
const OBX = {d:null, ms:null, k:'rapida'};
function obBarra(k) {
  OBX.k = k; const b = $('#sheet .sh-b'); if (!b) return;
  const h = $('#sheet .sh-h h2'); if (h) h.textContent = 'Observar' + (OBX.d && OBX.d !== today() ? ' · ' + fmtDate(OBX.d, {day:'numeric', month:'short'}) : '');
  document.querySelectorAll('#sheet .obs > .seg.block').forEach(s => { if (s.querySelector('[data-a="obs-modo"]')) s.remove(); });
  const old = b.querySelector('.ob-modos'); if (old) old.remove();
  b.insertAdjacentHTML('afterbegin', `<div class="seg block ob-modos" role="group" aria-label="Modo de observar">${OB_MODOS.map(([x, n]) => `<button data-a="ob-modo" data-k="${x}" class="${x === k ? 'on' : ''}">${n}</button>`).join('')}</div>`);
  if (k === 'grupos' && !b.querySelector('.ob-varios')) b.insertAdjacentHTML('beforeend', '<button class="link ob-varios" data-a="ob-modo" data-k="varios">Marcar as mesmas competências a vários alunos</button>');
}
{ const _so = sheetObs; sheetObs = function (d, ms) { OBX.d = d; OBX.ms = ms; _so(d, ms); }; }
{ const _or = obsRender; obsRender = function (open) { _or(open); const m = UI.obs && UI.obs.modo; obBarra(m === 'grupo' ? 'grupos' : m === 'turma' ? 'turma' : 'aluno'); }; }
{ const _sg = sheetGrupos; sheetGrupos = function (open) { _sg(open); if (!$('#sheet').hidden && $('#sheet .go')) obBarra('grupos'); }; }
{ const _r = obsRapida; obsRapida = function () { _r(); if (!$('#sheet').hidden && $('#sheet .or')) obBarra('rapida'); }; }
function obAulaHoje(t) { const a = S.aulas[UI.maula]; if (a && a.turmaId === t.id) return a; return aulasOf(t.id).filter(x => x.data === today()).pop() || null; }
A['ob-modo'] = el => {
  const t = turma(), k = el.dataset.k; if (!t) return; const d = OBX.d || today();
  $('#sheet').hidden = true;
  if (k === 'rapida') { OR.aid = null; obsRapida(); return; }
  if (k === 'grupos') { const a = obAulaHoje(t); if (a) UI.maula = a.id; GO.g = null; sheetGrupos(true); return; }
  if (!UI.obs || UI.obs.d !== d) sheetObs(d, OBX.ms);
  UI.obs.modo = k === 'varios' ? 'grupo' : k; obsRender(true);
};
// um só botão «Observar» em todo o lado
{ const _vma = vModoAula; vModoAula = function (t) { return _vma(t).replace('<button class="btn primary" data-a="go-open">Observar por grupos</button>', '').replace('data-a="ma-obs">Observar competências</button>', 'data-a="ma-obs">Observar</button>'); }; }
{ const _vi = vInicio; vInicio = function () { return _vi().replace('<button class="btn" data-a="obs-rapida">Observação rápida</button>', '<button class="btn" data-a="obs-rapida">Observar</button>'); }; }
{ const _r = A['obs-rapida']; A['obs-rapida'] = el => { OBX.d = today(); OBX.ms = null; _r(el); }; }

/* 4. Documentos dos alunos: um só sítio, escolhe-se o que incluir */
const DA = {inc:{rel:true, pag:false, pass:false, des:false}, m:null, quem:'todos'};
const DA_TIPOS = [['rel', 'Relatório para os encarregados de educação', 'Classificação, o que domina, FITescola, atitudes, assiduidade e observações.'],
  ['pag', 'Página para o aluno', 'O que já consegue e o próximo passo em cada matéria, em linguagem simples.'],
  ['pass', 'Passaporte de uma matéria', 'O caminho da matéria com as competências que já consegue assinaladas.'],
  ['des', 'Cartão de desafio', 'O próximo desafio em cada matéria, com o código QR.']];
function sheetDocAl() {
  const t = turma(), als = alunosOf(t), ms = matsOf(t, UI.p).filter(m => compsOf(t.ciclo, m).length);
  if (!ms.includes(DA.m)) DA.m = ms[0] || null;
  const n = Object.values(DA.inc).filter(Boolean).length;
  const body = `<div class="form da"><div class="list">${DA_TIPOS.map(([k, nm, d]) => `<label class="li da-t"><input type="checkbox" data-in="da-inc" data-k="${k}"${DA.inc[k] ? ' checked' : ''}${k === 'pass' && !ms.length ? ' disabled' : ''}><span class="who"><b>${esc(nm)}</b><span class="small muted">${esc(d)}</span></span></label>`).join('')}</div>
    ${DA.inc.pass && ms.length ? `<div class="field"><label for="da-m">Matéria do passaporte</label><select id="da-m" data-in="da-m">${ms.map(m => `<option${m === DA.m ? ' selected' : ''}>${esc(m)}</option>`).join('')}</select></div>` : ''}
    <div class="field"><label for="da-quem">Alunos</label><select id="da-quem" data-in="da-quem"><option value="todos">Todos (${als.length})</option>${als.map(al => `<option value="${esc(al.id)}"${DA.quem === al.id ? ' selected' : ''}>${esc(al.num ?? '')} · ${esc(al.nome)}</option>`).join('')}</select></div>
    <p class="small muted" style="margin:0">Fica tudo junto, aluno a aluno, pronto a imprimir ou guardar em PDF. <button class="link" data-a="doc-dipl">Diplomas de unidade ›</button></p></div>`;
  const foot = `<button class="btn primary" data-a="da-go"${n ? '' : ' disabled'}>Criar ${n > 1 ? n + ' documentos por aluno' : 'documento'}</button>`;
  if ($('#sheet').hidden) openSheet('Documentos dos alunos', body, foot); else updSheet(body, foot);
}
async function daGerar() {
  const t = turma(), p = UI.p, als = DA.quem === 'todos' ? alunosOf(t) : alunosOf(t).filter(al => al.id === DA.quem);
  if (!als.length) return;
  if (DA.inc.des && typeof qrCarregar === 'function') UI.qrOk = await qrCarregar();
  let h = als.map(al => (DA.inc.rel ? relHtml(t, p, al) : '') + (DA.inc.pag ? relAlunoHtml(t, p, al) : '') + (DA.inc.pass && DA.m ? passDoc(t, p, [al], DA.m) : '')).join('');
  if (DA.inc.des) h += cartoesHtml(Object.assign({}, t, {alunos:als}), p);
  closeSheet(); printDoc(als.length === 1 ? 'Documentos · ' + als[0].nome : 'Documentos dos alunos · ' + als.length, h);
}
Object.assign(A, {
  'da-open': () => sheetDocAl(),
  'da-go': () => daGerar(),
  'gs-usar': el => { const t = turma(), m = el.dataset.m, {mov} = gruposSug(t, m); t.gsug = {m, d:today(), mov:Object.fromEntries(mov.filter(x => x.para !== x.de).map(x => [x.al.id, x.para]))}; Store.save('turmas', t); toast('Grupos atualizados para as próximas aulas.'); render(); if (UI.draft && typeof paRefresh === 'function' && !$('#sheet').hidden) paRefresh(); },
  'pp-fecho': () => { UI.tab = 'relatorios'; UI.pview = 'fecho'; render(); window.scrollTo(0, 0); },
  'pp-plano': () => { UI.tsub = 'planear'; render(); window.scrollTo(0, 0); },
  'pp-obs': el => { OBX.d = today(); sheetObs(today(), [el.dataset.m]); UI.obs.modo = 'aluno'; UI.obs.aid = el.dataset.id; obsRender(true); }
});
document.addEventListener('change', e => { const el = e.target, k = el.dataset && el.dataset.in; if (!k || !k.startsWith('da-')) return;
  if (k === 'da-inc') DA.inc[el.dataset.k] = el.checked; else if (k === 'da-m') DA.m = el.value; else if (k === 'da-quem') DA.quem = el.value; sheetDocAl(); });
// Relatórios › Documentos: os quatro cartões dão lugar a um só
{ const _vd = vDocs; vDocs = function (t) {
  let h = _vd(t); ['doc-rel-alunos', 'doc-pass', 'doc-des', 'doc-dipl'].forEach(a => { h = h.replace(new RegExp(`<button class="card doc" data-a="${a}">[\\s\\S]*?</button>`), ''); });
  return h.replace(/<button class="card doc" data-a="doc-rel-all">[\s\S]*?<\/button>/, `<button class="card doc" data-a="da-open"><b>Documentos dos alunos</b><span class="hint">Relatório, página para o aluno, passaporte e cartão de desafio: escolha o que incluir, para a turma ou para um aluno.</span></button>`); }; }
