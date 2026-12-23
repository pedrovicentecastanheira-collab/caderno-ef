/* ---------- Próximas aulas e sugestão por matéria ---------- */
// Com o calendário e o horário, a lista de aulas mostra já todos os dias de aula do período, para planear com antecedência.
// O plano de uma aula futura fica na turma (t.prev['AAAA-MM-DD|hh:mm']) até essa aula ser registada.
// Ao escolher a matéria de uma aula aparece logo uma sugestão de sumário e de plano, a partir do nível da turma,
// das competências que menos alunos dominam e do banco de exercícios.

const prevOf = t => t.prev || (t.prev = {});
const prevKeys = (t, d) => Object.keys(t.prev || {}).filter(k => k.slice(0, 10) === d).sort();
const planoVazio = P => !P || (!(P.pf || []).length && !((P.aq || {}).txt || '').trim() && !((P.rc || {}).txt || '').trim());

// A aula registada num dia planeado traz as matérias, o sumário e o plano preparados.
function prevAplicar(t, a, adiar) {
  if (!t || !a || (a.sumario || '').trim() || !planoVazio(a.plano)) return a;
  const k = prevKeys(t, a.data)[0]; if (!k) return a;
  const p = t.prev[k];
  if ((p.materias || []).length) a.materias = p.materias.slice();
  if (p.sumario) a.sumario = p.sumario;
  if (p.plano) a.plano = clone(p.plano);
  if (adiar) a._pk = k; else { delete t.prev[k]; Store.save('turmas', t); }
  return a;
}

// Tempos de aula do período, de hoje em diante, que ainda não têm aula registada.
function aulasFuturas(t, p) {
  const hoje = today(), sl = slotsReais(t, p); if (!sl.length) return [];
  const reg = {}, vistos = {}, out = [];
  aulasOf(t.id).forEach(a => { reg[a.data] = (reg[a.data] || 0) + 1; });
  sl.forEach(s => { if (s.d < hoje) return; const i = vistos[s.d] = (vistos[s.d] || 0) + 1; if (i <= (reg[s.d] || 0)) return; out.push({d:s.d, h:s.h, k:s.d + '|' + s.h}); });
  return out;
}
const matsPrev = (t, x) => { const pv = (t.prev || {})[x.k]; return pv && (pv.materias || []).length ? pv.materias : [udNoDia(t, x.d)].filter(Boolean); };

// Número da aula da matéria dentro da unidade didática, contando as aulas dadas e as previstas antes deste dia.
function udPos(t, d, m) {
  const p = periodOf(d), dadas = aulasOf(t.id).filter(a => periodOf(a.data) === p && a.data < d && (a.materias || []).includes(m)).length;
  const prev = aulasFuturas(t, p).filter(x => x.d < d && matsPrev(t, x).includes(m)).length;
  return dadas + prev + 1;
}

const minusc = s => { s = String(s || '').trim().replace(/\.\s*$/, ''); return s.charAt(0).toLowerCase() + s.slice(1); };
// k0: número da aula na unidade (para o documento da progressão); sem ele, conta pelas aulas dadas e previstas.
function sugMat(t, d, m, desl, k0) {
  const p = periodOf(d), v = avalOf(t.id, p), als = alunosOf(t), cs = compsOf(t.ciclo, m).filter(contaNivel);
  const u = planOf(t, p).find(x => x.m === m), n = u ? u.n : 0, k = k0 || udPos(t, d, m), lv0 = nivelTurma(t, m);
  // progressão: no último terço de uma unidade com 4 ou mais aulas, o foco passa para o nível seguinte (I → E → A)
  const lv = n >= 4 && k > Math.ceil(n * 2 / 3) && cs.some(c => c.k === ({I:'E', E:'A'}[lv0])) ? {I:'E', E:'A'}[lv0] : lv0;
  let alvo = cs.filter(c => c.k === lv); if (!alvo.length) alvo = cs;
  alvo = alvo.map((c, i) => ({c, i, n:als.filter(al => domina(v, al.id, m, c)).length})).sort((x, y) => x.n - y.n || x.i - y.i).map(x => x.c);
  const o = ((k - 1) + (desl || 0)) * 2, foco = alvo.length ? [...new Set([alvo[o % alvo.length], alvo[(o + 1) % alvo.length]])] : [];
  const exs = [...new Set(foco.map(c => exPara(m, c)).filter(Boolean))];
  const pre = k === 1 && n > 1 ? 'apresentação da unidade e avaliação diagnóstica; ' : '', pos = n > 1 && k === n ? '; avaliação final da unidade' : '';
  const corpo = exs.length ? exs.map(x => minusc(x.nome)).join('; ') : foco.map(c => minusc(cAluno(t.ciclo, m, c))).join('; ');
  const sb = SUMB[m] || [];
  const sumario = corpo ? `${m}: ${pre}${corpo}${pos}.` : (sb.length ? sb[(k - 1 + (desl || 0)) % sb.length] : `${m}.`);
  return {m, k, n, lv, foco, exs, sumario};
}
// Sugestão para a aula inteira (uma ou mais matérias): sumário e plano (aquecimento, exercícios, retorno à calma).
function sugAula(t, d, ms, desl) {
  const its = (ms || []).map(m => sugMat(t, d, m, desl)), exs = its.flatMap(x => x.exs.map(e => ({e, m:x.m})));
  const k = its.length ? its[0].k : 1, min = exs.length ? Math.max(5, Math.floor(35 / exs.length / 5) * 5) : 0;
  const plano = exs.length ? {dur:50, aq:{txt:EXAQ[(k - 1 + (desl || 0)) % EXAQ.length], min:10}, pf:exs.map(({e, m}) => ({ex:e.id, nome:e.nome, m, lv:e.lv, crit:e.crit || '', min})), rc:{txt:EXRC[0] + ' ' + EXRC[2], min:5}} : null;
  return {its, sumario:its.map(x => x.sumario).join(' '), plano};
}
// Põe a sugestão no rascunho, sem apagar o que o professor escreveu (só substitui texto que já era sugestão).
function sugAplicar(a, t, force) {
  const s = (a.materias || []).length ? sugAula(t, a.data, a.materias, UI.sgDesl || 0) : null;
  if (force || !(a.sumario || '').trim() || a.sumario === a._auto) { a.sumario = s ? s.sumario : ''; a._auto = a.sumario; }
  if (s && s.plano && (force || planoVazio(a.plano) || a._autoP)) { const dur = a.plano && a.plano.dur; a.plano = s.plano; if (dur) a.plano.dur = dur; a._autoP = true; }
  else if (!s && a._autoP) { delete a.plano; a._autoP = false; }
  return s;
}
function sugBox(t, a) {
  if (!(a.materias || []).length) return `<p class="hint sg-h">Escolha a matéria: aparece logo uma sugestão de sumário e de plano.</p>`;
  const s = sugAula(t, a.data, a.materias, UI.sgDesl || 0);
  return `<div class="sg-mat" role="status"><b>Sugestão</b>${s.its.map(x => `<p class="small" style="margin:4px 0 0">${subIcon(x.m, anoOf(t))}<b>${esc(x.m)}</b> · aula ${x.k}${x.n && x.k <= x.n ? ` de ${x.n}` : ''} · nível ${esc(LVN[x.lv] || x.lv)}${x.foco.length ? `<br><span class="muted">Foco:</span> ${esc(x.foco.map(c => cAluno(t.ciclo, x.m, c)).join(' · '))}` : ''}</p>`).join('')}
    <div class="btn-row"><button class="btn sm" data-a="sg-outra">Outra sugestão</button>${(a.sumario || '').trim() !== s.sumario ? '<button class="btn sm ghost" data-a="sg-usar">Usar esta sugestão</button>' : ''}</div></div>`;
}
function sugRefresh(a, t) {
  const ta = $('#d-sum'); if (ta && ta.value !== a.sumario) ta.value = a.sumario || '';
  const b = $('#sg-box'); if (b) b.innerHTML = sugBox(t, a);
  if ($('#pa-box')) { paRefresh(); const det = $('#pa-det'); if (det && !planoVazio(a.plano)) det.open = true; }
}

// Lista das próximas aulas, por cima das aulas já dadas.
function vProximas(t) {
  const xs = aulasFuturas(t, UI.p);
  if (!xs.length) return !(t.horario || []).some(h => h.h) && UI.p === periodOf(today()) ? `<p class="hint">Defina o horário da turma (⚙ Definições › Turmas › a turma) para ver aqui todas as aulas do período e planeá-las com antecedência.</p>` : '';
  const n0 = aulasOf(t.id).length, nPl = xs.filter(x => (t.prev || {})[x.k]).length;
  return `<div class="sec-h"><h2>Próximas aulas · ${perLabel(UI.p, true)}</h2><span class="muted small num-t">${xs.length} ${xs.length === 1 ? 'aula' : 'aulas'} · ${nPl} ${nPl === 1 ? 'planeada' : 'planeadas'}</span></div>
    <div class="px-l">${xs.map((x, i) => { const pv = (t.prev || {})[x.k], ms = matsPrev(t, x), sg = !pv && ms.length ? sugAula(t, x.d, ms).sumario : '';
      return `<button class="card px${pv ? ' pl' : ''}" data-a="px-open" data-k="${esc(x.k)}">
        <div class="aula-h"><span class="licao">Lição <span class="num-t">${n0 + i + 1}</span></span><span class="date">${esc(fmtDate(x.d))} · ${esc(x.h)}</span></div>
        ${ms.length ? `<div class="chips">${ms.map(m => `<span class="chip">${subIcon(m, anoOf(t))}${esc(m)}</span>`).join('')}</div>` : ''}
        <p class="sum">${pv && pv.sumario ? esc(pv.sumario) : sg ? `<span class="muted">Sugestão: ${esc(sg)}</span>` : '<span class="muted">Por planear</span>'}</p>
        <span class="small ${pv ? 'ok-t' : 'muted'}">${pv ? '✓ Planeada' : 'Toque para planear'}</span></button>`; }).join('')}</div>`;
}
{ const _o = vAulas; vAulas = function (t) {
  const h = _o.apply(this, arguments); if (UI.aview === 'cal') return h;
  const i = h.indexOf('<div class="sec-h"><h2>Aulas · '); if (i < 0) return h;
  return h.slice(0, i) + vProximas(t) + h.slice(i);
}; }

// Nas aulas planeadas com antecedência, o número da aula na unidade conta também as aulas previstas antes desse dia.
{ const _o = udInfo; udInfo = function (t, a) {
  if (!a || !a._px) return _o.apply(this, arguments);
  return (a.materias || []).map(m => { const u = planOf(t, periodOf(a.data)).find(x => x.m === m); if (!u) return null; const k = udPos(t, a.data, m); return `${esc(m)}: aula ${k}${k <= u.n ? ` de ${u.n}` : ''}`; }).filter(Boolean);
}; }
function sheetPrev(k) {
  const t = turma(); if (!t) return;
  const d = k.slice(0, 10), hh = k.slice(11), pv = (t.prev || {})[k];
  const a = {id:'px:' + k, turmaId:t.id, data:d, materias:pv ? (pv.materias || []).slice() : matsPrev(t, {d, k}), sumario:pv ? pv.sumario || '' : '', presencas:{}, _px:k};
  if (pv && pv.plano) a.plano = clone(pv.plano);
  UI.draft = a; UI.paPick = false; UI.sgDesl = 0;
  if (!pv) sugAplicar(a, t);
  const body = `<div class="form px-f"><p class="small muted" style="margin:0">${esc(fmtDate(d, {weekday:'long', day:'numeric', month:'long'}))}${hh ? ' · ' + esc(hh) : ''} · ${perLabel(periodOf(d), true)}</p>
    <div class="field"><span class="lbl">Matérias da aula</span>${matChips(t, m => `<button class="chip ${a.materias.includes(m) ? 'on' : ''}" data-a="d-mat" data-m="${esc(m)}">${subIcon(m, anoOf(t))}${esc(m)}</button>`, a.materias)}</div>
    <div id="sg-box">${sugBox(t, a)}</div>
    <div class="field"><label for="d-sum">Sumário previsto</label><textarea id="d-sum" data-in="d-sum" rows="3" placeholder="Ex.: Voleibol: passe e manchete em 2x2.">${esc(a.sumario)}</textarea></div>
    ${paBox(a)}
    <p class="hint" style="margin:0">No dia, ao registar a aula, o sumário e o plano já lá estão.</p></div>`;
  openSheet('Planear a aula', body, `<button class="btn primary" data-a="px-save">Guardar o plano</button>${pv ? '<button class="btn" data-a="px-del">Limpar</button>' : ''}`);
}

Object.assign(A, {
  'px-open': el => sheetPrev(el.dataset.k),
  'px-save': () => {
    const a = UI.draft, t = turma(); if (!a || !a._px || !t) return;
    a.sumario = ($('#d-sum') || {}).value != null ? $('#d-sum').value.trim() : a.sumario;
    prevOf(t)[a._px] = {materias:a.materias.slice(), sumario:a.sumario, plano:planoVazio(a.plano) ? null : clone(a.plano)};
    Store.save('turmas', t); closeSheet(); render(); toast('Aula planeada.');
  },
  'px-del': el => { const a = UI.draft, t = turma(); if (!a || !a._px || !t || !armed(el, 'Toque de novo para limpar')) return; delete prevOf(t)[a._px]; Store.save('turmas', t); closeSheet(); render(); toast('Plano retirado.'); },
  'sg-outra': () => { const a = UI.draft, t = turma(); if (!a || !t) return; UI.sgDesl = (UI.sgDesl || 0) + 1; sugAplicar(a, t, true); sugRefresh(a, t); },
  'sg-usar': () => { const a = UI.draft, t = turma(); if (!a || !t) return; sugAplicar(a, t, true); sugRefresh(a, t); }
});

// Escolher (ou tirar) uma matéria dá logo a sugestão.
{ const _o = A['d-mat']; A['d-mat'] = el => {
  _o(el); const a = UI.draft, t = turma(), ta = $('#d-sum'); if (!a || !t || !ta) return;
  a.sumario = ta.value; UI.sgDesl = 0; sugAplicar(a, t); sugRefresh(a, t);
}; }
// Aula nova: traz o que foi planeado para esse dia ou, sem plano, a sugestão para a matéria da unidade didática.
{ const _o = sheetAula; sheetAula = function (a) {
  const t = turma(), novo = a && !S.aulas[a.id];
  if (novo && t) { prevAplicar(t, a, true); UI.sgDesl = 0; if (!(a.sumario || '').trim() && planoVazio(a.plano) && (a.materias || []).length) sugAplicar(a, t); }
  const r = _o.apply(this, arguments);
  const f = $('#sheet [data-a="d-mat"]'), fld = f && f.closest('.field');
  if (t && fld && !$('#sg-box')) fld.insertAdjacentHTML('afterend', `<div id="sg-box">${sugBox(t, a)}</div>`);
  return r;
}; }
// Os campos de trabalho do rascunho não ficam guardados; o plano do dia passa para a aula.
{ const _o = A['aula-save']; A['aula-save'] = quiet => {
  const d = UI.draft, pk = d && d._pk; if (d) { delete d._auto; delete d._autoP; delete d._pk; }
  const r = _o(quiet), t = d && S.turmas[d.turmaId];
  if (pk && t && t.prev && t.prev[pk]) { delete t.prev[pk]; Store.save('turmas', t); }
  return r;
}; }
// Modo aula: a aula de hoje abre com o plano preparado ou com a sugestão; juntar uma matéria também sugere.
{ const _o = maulaAbrir; maulaAbrir = function (t, d) {
  const havia = !t || aulasOf(t.id).some(x => x.data === d); _o.apply(this, arguments); if (havia) return;
  const a = S.aulas[UI.maula]; if (!a) return;
  prevAplicar(t, a);
  if (!(a.sumario || '').trim() && planoVazio(a.plano) && (a.materias || []).length) { const s = sugAula(t, d, a.materias); a.sumario = s.sumario; if (s.plano) a.plano = s.plano; }
  maSave(a); render();
}; }
{ const _o = A['ma-mat']; A['ma-mat'] = el => {
  _o(el); const a = S.aulas[UI.maula], t = turma(); if (!a || !t || (a.sumario || '').trim() || !planoVazio(a.plano)) return;
  const s = sugAula(t, a.data, a.materias); a.sumario = s.sumario; if (s.plano) a.plano = s.plano; maSave(a); render();
}; }
