/* ---------- Marcas: 2500 m, velocidade (40 m), salto em altura e 100 m estilos (natação) ---------- */
// Cada aluno pode ter várias tentativas por período (v.mk[aid][k] = [valores]); conta a melhor ou a média (escolha do
// professor). A nota sai de uma tabela por sexo e idade a 31 de dezembro: a marca que vale 20 e a que vale 10, com os
// outros valores numa reta entre elas (limitada a 0–20). Na Corrida de Resistência e na de Velocidade a marca dá também
// o nível na grelha (se não houver nível escolhido à mão). No Salto em Altura a nota é metade técnica (o nível das
// competências) e metade altura; na Natação, metade técnica e metade o tempo dos 100 m estilos. Uma nota escrita à mão
// em Avaliar › Notas manda sempre.
const MK = {
  [ATL_RES]:{k:'res', nome:'2500 m', tipo:'t', menor:true, dec:0, base:{M:[570, 840], F:[660, 990]}},
  [ATL_VEL]:{k:'vel', nome:'40 m', tipo:'s', menor:true, dec:2, base:{M:[5.6, 7.4], F:[6.2, 8.2]}},
  [ATL_ALT]:{k:'alt', nome:'Altura', tipo:'cm', menor:false, dec:0, base:{M:[145, 100], F:[130, 90]}, tec:.5},
  // valores de partida até chegarem as tabelas do professor (editáveis em Avaliar, na folha da marca)
  'Natação':{k:'nat', nome:'100 m estilos', tipo:'t', menor:true, dec:0, base:{M:[95, 150], F:[105, 165]}, tec:.5}
};
const MKM = Object.keys(MK);
const MKG = [['11', 'Até 11'], ['12', '12'], ['13', '13'], ['14', '14'], ['15', '15'], ['16', '16'], ['17', '17 ou +']];
const MKF = {t:{11:1.12, 12:1.08, 13:1.04, 14:1, 15:.97, 16:.95, 17:.93}, h:{11:.84, 12:.89, 13:.94, 14:1, 15:1.04, 16:1.07, 17:1.1}};
const mkGrupo = idade => idade == null || isNaN(idade) ? '14' : String(Math.max(11, Math.min(17, Math.floor(idade))));
function mkTab0(m) { const d = MK[m], f = d.menor ? MKF.t : MKF.h, out = {};
  ['M', 'F'].forEach(s => { out[s] = {}; MKG.forEach(([g]) => { out[s][g] = d.base[s].map(x => +(x * f[g]).toFixed(d.dec)); }); }); return out; }
const mkCfg = m => ((CFG && CFG.mk) || {})[MK[m].k] || {};
const mkTab = m => mkCfg(m).tab || mkTab0(m);
const mkConta = m => mkCfg(m).conta || 'melhor';
function mkFmt(m, x) { if (x == null || isNaN(x)) return ''; const t = MK[m].tipo;
  if (t === 't') { const s = Math.round(x); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  if (t === 's') return x.toFixed(2).replace('.', ',') + ' s';
  return Math.round(x) + ' cm'; }
// Lê o que o professor escreve: 12:35, 12.35 ou 13 (minutos) no 2500 m; 6,85 na velocidade; 135 ou 1,35 na altura.
function mkLer(m, s) {
  s = String(s ?? '').trim().toLowerCase().replace(/\s*(s|cm|m)$/, ''); if (!s) return null; const t = MK[m].tipo;
  if (t === 't') { const x = s.replace(/[.,'’h ]+/g, ':').replace(/:+$/, ''), a = x.match(/^(\d{1,2}):(\d{1,2})$/);
    const v = a ? (+a[2] < 60 ? +a[1] * 60 + +a[2] : NaN) : /^\d{1,2}$/.test(x) ? +x * 60 : NaN; return v >= 60 && v <= 3600 ? v : NaN; }
  const n = parseNum(s); if (n == null) return NaN;
  if (t === 's') return n >= 3 && n <= 30 ? Math.round(n * 100) / 100 : NaN;
  const cm = n < 3 ? Math.round(n * 100) : Math.round(n); return cm >= 40 && cm <= 250 ? cm : NaN;
}
// Tentativas de um aluno num período (o 2500 m da versão anterior guardava um só tempo em v.t25).
function mkLista(v, aid, m) { const k = MK[m].k, l = (((v && v.mk) || {})[aid] || {})[k];
  if (l && l.length) return l; const t = k === 'res' && v && v.t25 && v.t25[aid]; return t != null && t !== false ? [t] : []; }
function mkGuardar(v, aid, m, l) {
  const k = MK[m].k; v.mk = v.mk || {}; const o = v.mk[aid] = v.mk[aid] || {};
  if (l && l.length) o[k] = l; else delete o[k]; if (!Object.keys(o).length) delete v.mk[aid];
  if (k === 'res' && v.t25) { delete v.t25[aid]; if (!Object.keys(v.t25).length) delete v.t25; }
  touchAval(v);
}
function mkValor(m, l) { if (!l.length) return null;
  if (mkConta(m) === 'media') { const a = l.reduce((s, x) => s + x, 0) / l.length; return +a.toFixed(MK[m].dec); }
  return MK[m].menor ? Math.min(...l) : Math.max(...l); }
function mkRef(m, al) { const r = mkTab(m)[al && al.sexo === 'F' ? 'F' : 'M'] || {}; return r[mkGrupo(idadeDe(al))] || null; }
function mkNota(m, x, al) {
  const r = mkRef(m, al); if (x == null || !r) return null; const [p20, p10] = r;
  if (p20 === p10 || (MK[m].menor ? p20 > p10 : p20 < p10)) return null;
  return Math.round(Math.max(0, Math.min(20, 10 + 10 * (x - p10) / (p20 - p10))) * 10) / 10;
}
const mkNivel = n => n == null ? null : n < 6 ? 'NI' : n < 9.5 ? 'PI' : n < 12 ? 'I' : n < 14 ? 'PE' : n < 16 ? 'E' : n < 18 ? 'PA' : 'A';
const mkAluno = (v, aid) => { const t = v && S.turmas[v.turmaId]; return t && (t.alunos || []).find(a => a.id === aid); };

// Na Corrida de Resistência e na de Velocidade, sem nível escolhido, a marca dá o nível.
{ const _lv = lvOf; lvOf = function (v, aid, m) {
  const r = _lv.apply(this, arguments); if (r || !MK[m] || MK[m].tec) return r;
  const l = mkLista(v, aid, m); if (!l.length) return r;
  const n = mkNota(m, mkValor(m, l), mkAluno(v, aid)); return n == null ? r : {l:mkNivel(n), auto:true, mk:true};
}; }
{ const _c = calc; calc = function (t, p, al) {
  const r = _c.apply(this, arguments); if (!r.afOn) return r; const v = avalOf(t.id, p); let mud = false; r.mk = {};
  MKM.forEach(m => { const l = mkLista(v, al.id, m); if (!l.length) return;
    const val = mkValor(m, l), nm = mkNota(m, val, al); if (nm == null) return;
    const lv = r.lv[m], tec = MK[m].tec && lv in LVP ? LVP[lv] : null;
    const n = tec != null ? Math.round((tec * MK[m].tec + nm * (1 - MK[m].tec)) * 10) / 10 : nm;
    r.mk[m] = {val, nm, n, l, tec};
    if (mnNota(mnOf(v, al.id, m)) != null) return;
    r.notaM[m] = n; mud = true; });
  return mud ? mnRefaz(r, al, p) : r;
}; }
// Marca do mesmo aluno no período anterior com marcas (para mostrar a evolução).
function mkAntes(t, p, al, m) { for (let q = p - 1; q >= 1; q--) { const l = mkLista(avalOf(t.id, q), al.id, m); if (l.length) return {p:q, val:mkValor(m, l)}; } return null; }
function mkDif(m, a, b) { const d = b - a, t = MK[m].tipo, melhor = MK[m].menor ? d < 0 : d > 0;
  if (!d) return {txt:'igual', melhor:null};
  const abs = Math.abs(d), txt = t === 't' ? (abs >= 60 ? `${Math.floor(abs / 60)} min ${Math.round(abs % 60)} s` : `${Math.round(abs)} s`) : t === 's' ? abs.toFixed(2).replace('.', ',') + ' s' : Math.round(abs) + ' cm';
  return {txt:(MK[m].menor ? (d < 0 ? 'menos ' : 'mais ') : (d > 0 ? 'mais ' : 'menos ')) + txt, melhor}; }
function mkResumo(t, p, al, m) {
  const l = mkLista(avalOf(t.id, p), al.id, m); if (!l.length) return '';
  const val = mkValor(m, l), n = mkNota(m, val, al), a = mkAntes(t, p, al, m), d = a && mkDif(m, a.val, val);
  return `${MK[m].nome}: ${mkFmt(m, val)}${l.length > 1 ? ` (${mkConta(m) === 'media' ? 'média' : 'melhor'} de ${l.length})` : ''}${n != null ? ` · ${String(n).replace('.', ',')} valores` : ''}${d ? ` · ${d.txt} do que no ${perLabel(a.p, true)}` : ''}`;
}

/* tabela e tentativas na folha das notas */
let MKOPEN = false;
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('mk-cfg')) MKOPEN = e.target.open; }, true);
function mkCfgHtml(m) {
  const d = MK[m], tb = mkTab(m), cn = mkConta(m), un = d.tipo === 't' ? 'mm:ss' : d.tipo === 's' ? 's' : 'cm';
  const inp = (s, g, i) => `<input type="text" inputmode="decimal" class="mk-ti" data-in="mk-tab" data-m="${esc(m)}" data-s="${s}" data-g="${g}" data-i="${i}" value="${esc(mkFmt(m, tb[s][g][i]).replace(/ (s|cm)$/, ''))}" aria-label="${s === 'M' ? 'Rapazes' : 'Raparigas'}, ${g} anos: marca que vale ${i ? 10 : 20} (${un})">`;
  return `<details class="mk-cfg card"${MKOPEN ? ' open' : ''}><summary>Tabela da marca (${esc(d.nome)}) e o que conta</summary>
    <p class="hint" style="margin:4px 0">Por sexo e idade a 31 de dezembro: a marca que vale 20 e a que vale 10 (${un}). As outras ficam numa reta entre elas, de 0 a 20. Os valores sugeridos são um ponto de partida: ajuste-os à sua escola.</p>
    <div class="pd-wrap"><table class="pd-t mk-t"><thead><tr><th scope="col">Idade</th><th scope="col">Rapazes 20</th><th scope="col">Rapazes 10</th><th scope="col">Raparigas 20</th><th scope="col">Raparigas 10</th></tr></thead><tbody>
    ${MKG.map(([g, n]) => `<tr><th scope="row">${n}</th><td>${inp('M', g, 0)}</td><td>${inp('M', g, 1)}</td><td>${inp('F', g, 0)}</td><td>${inp('F', g, 1)}</td></tr>`).join('')}</tbody></table></div>
    <div class="chips mk-cn" role="group" aria-label="Com várias tentativas, conta"><span class="small">Com várias tentativas conta:</span><button class="chip ${cn === 'melhor' ? 'on' : ''}" data-a="mk-conta" data-m="${esc(m)}" data-v="melhor" aria-pressed="${cn === 'melhor'}">a melhor</button><button class="chip ${cn === 'media' ? 'on' : ''}" data-a="mk-conta" data-m="${esc(m)}" data-v="media" aria-pressed="${cn === 'media'}">a média</button></div>
    ${mkCfg(m).tab ? `<button class="link" data-a="mk-repor" data-m="${esc(m)}">Repor a tabela sugerida</button>` : ''}</details>`;
}
function mkTentHtml(m, v, aid, al) {
  const l = mkLista(v, aid, m), d = MK[m];
  return `<div class="mk-at">${l.map((x, i) => `<button class="chip mk-x" data-a="mk-del" data-m="${esc(m)}" data-aid="${esc(aid)}" data-i="${i}" aria-label="Apagar ${esc(mkFmt(m, x))}">${esc(mkFmt(m, x))} <span aria-hidden="true">×</span></button>`).join('')}
    <input type="text" inputmode="decimal" class="mk-in" data-in="mk-add" data-m="${esc(m)}" data-aid="${esc(aid)}" placeholder="${d.tipo === 't' ? '+ tempo (12:35)' : d.tipo === 's' ? '+ tempo (6,85)' : '+ altura (135)'}" aria-label="Juntar ${d.tipo === 'cm' ? 'uma altura' : 'um tempo'} de ${esc(al ? al.nome : '')}"></div>`;
}
{ const _s = sheetNotasMat; sheetNotasMat = function () {
  _s.apply(this, arguments); const m = MN.m; if (!MK[m]) return;
  const t = turma(), v = avalOf(t.id, UI.p), b = $('#sheet .sh-b'); if (!b) return; const d = MK[m];
  const hint = b.querySelector('.hint');
  if (hint) { hint.textContent = (d.tec ? `A nota é metade técnica (o nível das competências) e metade ${d.tipo === 'cm' ? 'altura' : 'tempo'}. ` : 'A nota sai da marca; o nível também, se não o escolher à mão. ') + `Junte ${d.tipo === 'cm' ? 'as alturas' : 'os tempos'} de cada aluno (pode ter várias tentativas). Uma nota escrita à mão manda sobre a da marca.`;
    hint.insertAdjacentHTML('afterend', (d.tipo !== 'cm' ? `<button class="btn" data-a="pista" data-m="${esc(m)}">⏱ Cronómetro de pista</button>` : '') + mkCfgHtml(m)); }
  b.querySelectorAll('.mn-r').forEach(row => { const inp = row.querySelector('[data-in="mn-n"]'); if (!inp) return;
    const aid = inp.dataset.aid, al = (t.alunos || []).find(a => a.id === aid), r = calc(t, UI.p, al), x = r.mk && r.mk[m];
    if (x) { inp.placeholder = String(x.n).replace('.', ','); const lv = row.querySelector('.mn-lv');
      if (lv) lv.innerHTML = `<span class="tag">${esc(mkFmt(m, x.val))}</span> ${d.tec ? (x.tec != null ? `técn. ${x.tec} + ${d.tipo === 'cm' ? 'altura' : 'tempo'} ${String(x.nm).replace('.', ',')} = ` : `só ${d.tipo === 'cm' ? 'altura' : 'tempo'}: `) : ''}${String(x.n).replace('.', ',')} val.`; }
    const a = al && mkAntes(t, UI.p, al, m), df = a && x && mkDif(m, a.val, x.val);
    row.querySelector('.mn-f').insertAdjacentHTML('beforebegin', mkTentHtml(m, v, aid, al) + (a ? `<p class="small mk-ev ${df && df.melhor ? 'ok' : ''}">${perLabel(a.p, true)}: ${esc(mkFmt(m, a.val))}${df ? ` · ${esc(df.txt)}` : ''}</p>` : '')); });
}; }
function mkRefazFolha() { const b = $('#sheet .sh-b'), y = b ? b.scrollTop : 0; sheetNotasMat(); const b2 = $('#sheet .sh-b'); if (b2) b2.scrollTop = y; }
function mkJuntar(t, aid, m, val) { const v = avalOf(t.id, UI.p); mkGuardar(v, aid, m, [...mkLista(v, aid, m), val]); }
function mkEntrada(el) {
  const k = el.dataset && el.dataset.in; if (k !== 'mk-add' && k !== 'mk-tab' && k !== 'mk-g') return;
  const m = el.dataset.m || (k === 'mk-g' && SEL && (gCols(turma(), avalOf(turma().id, UI.p)).find(c => c.k === SEL.k) || {}).m); if (!MK[m]) return;
  const val = mkLer(m, el.value);
  if (Number.isNaN(val)) { toast(MK[m].tipo === 't' ? 'Escreva o tempo em minutos e segundos, por exemplo 12:35.' : MK[m].tipo === 's' ? 'Escreva o tempo em segundos, por exemplo 6,85.' : 'Escreva a altura em centímetros, por exemplo 135.', 'bad'); return; }
  if (k === 'mk-tab') { if (val == null) return; const tb = clone(mkTab(m)), s = el.dataset.s, g = el.dataset.g; tb[s][g][+el.dataset.i] = val;
    const [p20, p10] = tb[s][g]; if (p20 === p10 || (MK[m].menor ? p20 > p10 : p20 < p10)) { toast(MK[m].menor ? 'O tempo que vale 20 tem de ser menor do que o que vale 10.' : 'A altura que vale 20 tem de ser maior do que a que vale 10.', 'bad'); return; }
    CFG.mk = CFG.mk || {}; CFG.mk[MK[m].k] = Object.assign({}, CFG.mk[MK[m].k], {tab:tb}); Store.save('cfg', CFG); setTimeout(() => { mkRefazFolha(); render(); }); toast('Tabela guardada.'); return; }
  if (val == null) return; const t = turma(), aid = k === 'mk-g' ? SEL.aid : el.dataset.aid; mkJuntar(t, aid, m, val);
  const al = (t.alunos || []).find(a => a.id === aid), r = calc(t, UI.p, al), x = r.mk && r.mk[m];
  toast(`${mkFmt(m, val)} registado${x ? ` · conta ${mkFmt(m, x.val)}: ${String(x.n).replace('.', ',')} valores` : ''}.`);
  el.value = '';
  if (k === 'mk-g') setTimeout(() => { gRefresh(); const i = $('#ged .mk-in'); if (i) i.focus(); });
  else setTimeout(() => { mkRefazFolha(); render(); const i = $(`#sheet [data-in="mk-add"][data-aid="${CSS.escape(aid)}"]`); if (i) i.focus(); });
}
document.addEventListener('change', e => mkEntrada(e.target));
// Enter junta a marca logo e fica na mesma caixa, pronto para a tentativa seguinte.
document.addEventListener('keydown', e => { const el = e.target; if (e.key !== 'Enter' || !el.classList || !(el.classList.contains('mk-in') || el.classList.contains('mk-ti'))) return;
  e.preventDefault(); e.stopImmediatePropagation(); mkEntrada(el); }, true);
Object.assign(A, {
  'mk-del': el => { const t = turma(), v = avalOf(t.id, UI.p), m = el.dataset.m, aid = el.dataset.aid, l = mkLista(v, aid, m).slice(); l.splice(+el.dataset.i, 1); mkGuardar(v, aid, m, l);
    if (el.closest('#ged')) gRefresh(); else { mkRefazFolha(); render(); } toast('Marca apagada.'); },
  'mk-conta': el => { const m = el.dataset.m; CFG.mk = CFG.mk || {}; CFG.mk[MK[m].k] = Object.assign({}, CFG.mk[MK[m].k], {conta:el.dataset.v}); Store.save('cfg', CFG); mkRefazFolha(); render(); toast(el.dataset.v === 'media' ? 'Conta a média das tentativas.' : 'Conta a melhor tentativa.'); },
  'mk-repor': el => { const m = el.dataset.m; if (CFG.mk && CFG.mk[MK[m].k]) delete CFG.mk[MK[m].k].tab; Store.save('cfg', CFG); mkRefazFolha(); render(); toast('Tabela sugerida reposta.'); }
});
// Tabela do 2500 m da versão anterior (um só par de tempos para todas as idades).
(function mkMigrar() { if (!CFG) { setTimeout(mkMigrar, 200); return; }
  if (!CFG.t25) return; const tb = {}; ['M', 'F'].forEach(s => { tb[s] = {}; MKG.forEach(([g]) => { tb[s][g] = CFG.t25[s].slice(); }); });
  CFG.mk = CFG.mk || {}; if (!(CFG.mk.res && CFG.mk.res.tab)) CFG.mk.res = Object.assign({}, CFG.mk.res, {tab:tb}); delete CFG.t25; Store.save('cfg', CFG); })();

/* coluna da marca na grelha de Avaliar, logo a seguir à matéria */
{ const _gc = gCols; gCols = function (t, v) {
  const cols = _gc.apply(this, arguments), out = [];
  cols.forEach(c => { out.push(c); if (c.k.startsWith('m:') && MK[c.m]) out.push({k:'mk:' + MK[c.m].k, g:'mat', type:'mk', m:c.m, label:MK[c.m].nome, title:c.m + ' · ' + MK[c.m].nome + (MK[c.m].tipo === 'cm' ? '' : ' (tempo)'), sub:true}); });
  return out;
}; }
{ const _gg = gGet; gGet = function (c, col, al) { if (col.type !== 'mk') return _gg.apply(this, arguments); const l = mkLista(c.v, al.id, col.m); return l.length ? l : null; }; }
{ const _gs = gShow; gShow = function (c, col, al) {
  if (col.type !== 'mk' || gOff(col, al)) return _gs.apply(this, arguments);
  const l = mkLista(c.v, al.id, col.m); if (!l.length) return {txt:'', cls:''};
  const val = mkValor(col.m, l), n = mkNota(col.m, val, al);
  return {txt:mkFmt(col.m, val).replace(/ (s|cm)$/, '') + (l.length > 1 ? '·' + l.length : ''), cls:n != null ? GLV[mkNivel(n)] : ''};
}; }
{ const _gset = gSet; gSet = function (c, col, al, val) {
  if (col.type !== 'mk') return _gset.apply(this, arguments);
  mkGuardar(c.v, al.id, col.m, val == null || isNaN(val) ? [] : [col.m === ATL_RES && val < 60 ? val * 60 : val]);
}; }
{ const _ge = gEditor; gEditor = function () {
  _ge.apply(this, arguments); if (!SEL || !SEL.k.startsWith('mk:')) return;
  const t = turma(), c = gCtx(t), col = gCols(t, c.v).find(x => x.k === SEL.k), al = (t.alunos || []).find(x => x.id === SEL.aid), box = $('#ged .ged-num'); if (!col || !al || !box) return;
  const l = mkLista(c.v, al.id, col.m), r = gCalc(c, al), x = r.mk && r.mk[col.m], ref = mkRef(col.m, al), d = MK[col.m];
  box.outerHTML = `<div class="mk-g">${l.map((y, i) => `<button class="chip mk-x" data-a="mk-del" data-m="${esc(col.m)}" data-aid="${esc(al.id)}" data-i="${i}" aria-label="Apagar ${esc(mkFmt(col.m, y))}">${esc(mkFmt(col.m, y))} <span aria-hidden="true">×</span></button>`).join('')}
    <input id="ged-num" type="text" inputmode="decimal" enterkeyhint="done" class="mk-in" data-in="mk-g" placeholder="${d.tipo === 't' ? '+ tempo (12:35)' : d.tipo === 's' ? '+ tempo (6,85)' : '+ altura (135)'}" aria-label="Juntar ${d.tipo === 'cm' ? 'uma altura' : 'um tempo'} de ${esc(al.nome)}">
    <button class="btn primary" data-a="g-move" data-d="1">Seguinte ↓</button>${d.tipo !== 'cm' ? `<button class="btn" data-a="pista" data-m="${esc(col.m)}">⏱ Pista</button>` : ''}</div>
    <p class="hint">${x ? `Conta ${esc(mkFmt(col.m, x.val))}: ${String(x.n).replace('.', ',')} valores. ` : ''}${ref ? `${al.sexo === 'F' ? 'Raparigas' : 'Rapazes'}, ${esc(mkGrupo(idadeDe(al)))} anos: 20 = ${esc(mkFmt(col.m, ref[0]))}, 10 = ${esc(mkFmt(col.m, ref[1]))}.` : ''}${!al.sexo || !temIdade(al) ? ' Sem sexo ou idade: usa a tabela dos rapazes de 14 anos.' : ''}</p>`;
  document.documentElement.style.setProperty('--ged-h', $('#ged').offsetHeight + 'px');
}; }

/* cronómetro de pista: todos partem juntos; toca-se em cada aluno quando cruza a meta */
const PISTA = {m:null, t0:0, run:false, fim:0, reg:[], tm:null};
function pistaT() { return PISTA.run ? (performance.now() - PISTA.t0) / 1000 : PISTA.fim; }
function pistaFmt(s) { return MK[PISTA.m].tipo === 't' ? `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}` : s.toFixed(2).replace('.', ','); }
function sheetPista() {
  const t = turma(), m = PISTA.m, als = alunosOf(t).filter(al => (REG[regAt(al)] || REG.Normal).af > 0), feitos = Object.fromEntries(PISTA.reg.map(x => [x.aid, x.val]));
  const body = `<p class="hint">Toque em <b>Partida</b> e, quando cada aluno cruzar a meta, toque no nome dele. O tempo junta-se às tentativas do ${esc(perLabel(UI.p, true))}.</p>
    <div class="pista-h"><span id="pista-t" class="pista-t num-t" role="timer" aria-live="off">${pistaFmt(pistaT())}</span>
    ${PISTA.run ? '<button class="btn danger" data-a="pista-parar">Parar</button>' : `<button class="btn primary" data-a="pista-ir">${PISTA.reg.length || PISTA.fim ? 'Nova partida' : 'Partida'}</button>`}
    ${PISTA.reg.length ? '<button class="btn" data-a="pista-desf">Desfazer a última</button>' : ''}</div>
    <div class="pista-l">${als.map(al => `<button class="pista-a${feitos[al.id] != null ? ' on' : ''}" data-a="pista-al" data-aid="${esc(al.id)}"${PISTA.run && feitos[al.id] == null ? '' : ' aria-disabled="true"'}>${avatar(al, 'sm')}<span class="nm">${esc(al.nome)}</span><span class="pt num-t">${feitos[al.id] != null ? esc(mkFmt(m, feitos[al.id])) : ''}</span></button>`).join('')}</div>`;
  const foot = `<button class="btn primary" data-a="pista-fim">Concluído</button>`;
  if ($('#sheet').hidden || !$('#pista-t')) openSheet('Cronómetro de pista · ' + MK[m].nome, body, foot); else updSheet(body, foot);
  clearInterval(PISTA.tm); if (PISTA.run) PISTA.tm = setInterval(() => { const e = $('#pista-t'); if (!e) { clearInterval(PISTA.tm); return; } e.textContent = pistaFmt(pistaT()); }, 100);
}
Object.assign(A, {
  'pista': el => { const m = el.dataset.m || MN.m; if (!MK[m]) return; Object.assign(PISTA, {m, t0:0, run:false, fim:0, reg:[]}); if (!$('#sheet').hidden) closeSheet(); sheetPista(); },
  'pista-ir': () => { Object.assign(PISTA, {t0:performance.now(), run:true, fim:0, reg:[]}); sheetPista(); },
  'pista-parar': () => { PISTA.fim = pistaT(); PISTA.run = false; clearInterval(PISTA.tm); sheetPista(); },
  'pista-al': el => { if (!PISTA.run) { toast('Toque primeiro em Partida.'); return; } const aid = el.dataset.aid; if (PISTA.reg.some(x => x.aid === aid)) return;
    const s = pistaT(), val = MK[PISTA.m].tipo === 't' ? Math.round(s) : Math.round(s * 100) / 100, t = turma();
    PISTA.reg.push({aid, val}); mkJuntar(t, aid, PISTA.m, val); if (navigator.vibrate && CFG.vib !== false) navigator.vibrate(15);
    const pt = el.querySelector('.pt'); el.classList.add('on'); el.setAttribute('aria-disabled', 'true'); if (pt) pt.textContent = mkFmt(PISTA.m, val);
    const als = alunosOf(t).filter(al => (REG[regAt(al)] || REG.Normal).af > 0); if (PISTA.reg.length >= als.length) A['pista-parar'](); else if (PISTA.reg.length === 1) sheetPista(); },
  'pista-desf': () => { const x = PISTA.reg.pop(); if (!x) return; const v = avalOf(turma().id, UI.p), l = mkLista(v, x.aid, PISTA.m).slice(), i = l.lastIndexOf(x.val); if (i >= 0) l.splice(i, 1); mkGuardar(v, x.aid, PISTA.m, l); sheetPista(); toast('Último tempo desfeito.'); },
  'pista-fim': () => { clearInterval(PISTA.tm); PISTA.run = false; closeSheet(); render(); }
});

/* evolução: relatório individual e ficha do aluno */
// relatório individual: a marca e a evolução (passo de relHtml, em 16)
function relLinhasMarcas(h, t, p, al) {
  MKM.forEach(m => { const s = mkResumo(t, p, al, m); if (s) h = relMatLinha(h, m, s); });
  return h;
}
// Junta uma linha à matéria m no relatório individual; se a matéria não tiver nível neste período, cria-a logo a seguir ao título das matérias.
function relMatLinha(h, m, s) {
  const i = h.indexOf(`<div class="rel-mh"><b>${esc(m)}</b>`), j = i < 0 ? -1 : h.indexOf('</div>', i);
  if (j >= 0) return h.slice(0, j + 6) + `<p class="rel-mc">${esc(s)}</p>` + h.slice(j + 6);
  const H = '<h2>Matérias: o que domina e onde melhorar</h2>', k = h.indexOf(H); if (k < 0) return h;
  return h.slice(0, k + H.length) + `<div class="rel-m"><div class="rel-mh"><b>${esc(m)}</b></div><p class="rel-mc">${esc(s)}</p></div>` + h.slice(k + H.length);
}
{ const _ve = vEvolucao; vEvolucao = function (t, al) {
  const h = _ve.apply(this, arguments), linhas = [];
  MKM.forEach(m => { const ps = []; for (let p = 1; p <= CFG.nper; p++) { const l = mkLista(avalOf(t.id, p), al.id, m); if (l.length) ps.push([p, mkValor(m, l)]); }
    if (!ps.length) return; const d = ps.length > 1 ? mkDif(m, ps[0][1], ps[ps.length - 1][1]) : null;
    linhas.push(`<li><b>${esc(m)} (${esc(MK[m].nome)}):</b> ${ps.map(([p, x]) => `${esc(perLabel(p, true))} ${esc(mkFmt(m, x))}`).join(' → ')}${d ? ` <span class="${d.melhor ? 'mk-up' : 'muted'}">(${esc(d.txt)})</span>` : ''}</li>`); });
  return linhas.length ? h + `<div class="card"><b>Marcas do atletismo</b><ul class="mk-evl">${linhas.join('')}</ul></div>` : h;
}; }
