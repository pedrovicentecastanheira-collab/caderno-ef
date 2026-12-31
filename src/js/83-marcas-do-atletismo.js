/* ---------- Marcas: 2500 m, velocidade (40 m), salto em altura e 100 m estilos (natação) ---------- */
// Cada aluno pode ter várias tentativas por período (v.mk[aid][k] = [valores]); conta a melhor ou a média (escolha do
// professor). A nota sai das tabelas do professor (82a), por sexo e ano de escolaridade da turma: fica com a nota mais
// alta cuja marca o aluno atingiu; abaixo da última linha, a nota mais baixa da tabela menos 1. Na Corrida de
// Resistência e na de Velocidade a marca dá também o nível na grelha (se não houver nível escolhido à mão). No Salto em
// Altura e na Natação a nota é metade técnica (o nível das competências) e metade marca. Uma nota escrita à mão em
// Avaliar › Notas manda sempre.
const MK = {
  [ATL_RES]:{k:'res', nome:'4 voltas', tipo:'t', menor:true, dec:0},
  [ATL_VEL]:{k:'vel', nome:'40 m', tipo:'s', menor:true, dec:2},
  [ATL_ALT]:{k:'alt', nome:'Altura', tipo:'cm', menor:false, dec:0, tec:.5},
};
// Natação: no secundário, 100 m estilos (tempo); no 3.º ciclo, 12' de nado contínuo (n.º de piscinas). Escolhe pela
// turma em cálculo (MK_T) ou, no ecrã, pela turma aberta.
const MK_NAT = {k:'nat', nome:'100 m estilos', tipo:'t', menor:true, dec:0, tec:.5};
const MK_N12 = {k:'n12', nome:"12' nado contínuo", tipo:'n', menor:false, dec:0, tec:.5};
let MK_T = null;
function mkCom(t, f) { const a = MK_T; MK_T = t; try { return f(); } finally { MK_T = a; } }
function mkNat12(t) { t = t || MK_T || (typeof turma === 'function' ? turma() : null); const a = t && +(t.ano || guessAno(t.nome)); return a >= 7 && a <= 9; }
Object.defineProperty(MK, 'Natação', {enumerable:true, get:() => mkNat12() ? MK_N12 : MK_NAT});
const MKM = Object.keys(MK);
// Corta-mato: uma terceira marca da Corrida de Resistência (não é matéria: fica fora de MKM e da grelha).
const CM = 'Corta-mato';
MK[CM] = {k:'cm', nome:'Corta-mato', tipo:'t', menor:true, dec:0};
// Vaivém da resistência: registo próprio (não é o do FITescola), no período em que foi feito, pela tabela de resistência.
const VV = 'Vaivém (resistência)';
MK[VV] = {k:'vv', nome:'Vaivém', tipo:'n', un:'percursos', menor:false, dec:0};
MKT0.vv = VVT0.res;
// palavras da marca: «altura», «tempo» ou «piscinas»
const mkPal = d => d.tipo === 'cm' ? 'altura' : d.tipo === 'n' ? 'piscinas' : 'tempo';
const mkPals = d => d.tipo === 'cm' ? 'as alturas' : d.tipo === 'n' ? 'as piscinas' : 'os tempos';
const mkUma = d => d.tipo === 'cm' ? 'uma altura' : d.tipo === 'n' ? 'as piscinas' : 'um tempo';
const mkPh = d => d.tipo === 't' ? '+ tempo (12:35)' : d.tipo === 's' ? '+ tempo (6,85)' : d.tipo === 'n' ? (d.un === 'percursos' ? '+ percursos (50)' : '+ piscinas (18)') : '+ altura (135)';
const mkCrono = d => d.tipo === 't' || d.tipo === 's';
// provas que se cronometram (a natação do 3.º ciclo conta piscinas: não entra)
const mkProvasCrono = () => [ATL_RES, ATL_VEL, 'Natação'].filter(m => mkCrono(MK[m]));
const mkSemUn = s => s.replace(/ (s|cm|piscinas|percursos)$/, '');
const MK_ABERTO = 3600;   // última linha aberta (qualquer tempo acima)
const mkCfg = m => ((CFG && CFG.mk) || {})[MK[m].k] || {};
const mkTab = m => mkCfg(m).deg || MKT0[MK[m].k];
// ano de escolaridade do aluno (o da sua turma)
function mkAno(al) { if (!al) return null; const t = Object.values(S.turmas || {}).find(x => (x.alunos || []).some(a => a.id === al.id));
  const a = t && (t.ano || guessAno(t.nome)); return a ? +a : null; }
// grupo da tabela para o aluno: o seu ano; sem ano, ou fora da tabela, o ano mais próximo que a tabela tiver
function mkGrupo(m, al) { const sx = mkTab(m)[al && al.sexo === 'F' ? 'F' : 'M'] || {}, ks = Object.keys(sx); if (!ks.length) return null;
  if (sx.todos) return 'todos'; const a = mkAno(al); if (a == null) return ks.includes('10') ? '10' : ks[ks.length - 1];
  return ks.reduce((b, k) => Math.abs(+k - a) < Math.abs(+b - a) ? k : b, ks[0]); }
const mkConta = m => mkCfg(m).conta || 'melhor';
function mkFmt(m, x) { if (x == null || isNaN(x)) return ''; const t = MK[m].tipo;
  if (t === 't') { const s = Math.round(x); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  if (t === 's') return x.toFixed(2).replace('.', ',') + ' s';
  if (t === 'n') return Math.round(x) + ' ' + (MK[m].un || 'piscinas');
  return Math.round(x) + ' cm'; }
// Lê o que o professor escreve: 12:35, 12.35 ou 13 (minutos) no 2500 m; 6,85 na velocidade; 135 ou 1,35 na altura.
function mkLer(m, s) {
  s = String(s ?? '').trim().toLowerCase().replace(/\s*(s|cm|m|piscinas?|percursos?)$/, ''); if (!s) return null; const t = MK[m].tipo;
  if (t === 'n') return /^\d{1,3}$/.test(s) && +s <= 200 ? +s : NaN;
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
// linhas [nota, pior marca que a dá] do aluno, da nota mais alta para a mais baixa
function mkRef(m, al) { const g = mkGrupo(m, al), r = g && (mkTab(m)[al && al.sexo === 'F' ? 'F' : 'M'] || {})[g]; return r && r.length ? r.slice().sort((a, b) => b[0] - a[0]) : null; }
function mkNota(m, x, al) {
  const r = mkRef(m, al); if (x == null || !r) return null;
  const h = r.find(([, lim]) => lim >= MK_ABERTO || (MK[m].menor ? x <= lim : x >= lim));
  return h ? h[0] : Math.max(0, r[r.length - 1][0] - 1);
}
const mkNivel = n => n == null ? null : n < 6 ? 'NI' : n < 9.5 ? 'PI' : n < 12 ? 'I' : n < 14 ? 'PE' : n < 16 ? 'E' : n < 18 ? 'PA' : 'A';
const mkAluno = (v, aid) => { const t = v && S.turmas[v.turmaId]; return t && (t.alunos || []).find(a => a.id === aid); };

// Na Corrida de Resistência e na de Velocidade, sem nível escolhido, a marca dá o nível.
{ const _lv = lvOf; lvOf = function (v, aid, m) {
  const r = _lv.apply(this, arguments); if (r || !MK[m] || MK[m].tec) return r;
  const t = v && S.turmas[v.turmaId], x = mkCom(t, () => mkMarcaNota(m, v, aid, mkAluno(v, aid), t));
  return x ? {l:mkNivel(x.nm), auto:true, mk:true} : r;
}; }
// Vaivém do FITescola (percursos, no mesmo período) na Corrida de Resistência, pela tabela de resistência do professor.
function vvNota(x, al) { return x == null || x === '' || isNaN(+x) ? null : mkNota(VV, +x, al); }
// Nota da marca de um aluno numa matéria: a das tentativas; na Corrida de Resistência, a média com a do vaivém (só
// quando a matéria é dada no período). {l, val, n4 (das tentativas), vv, nvv (do vaivém), nm (a que conta)}
function mkMarcaNota(m, v, aid, al, t) {
  const l = mkLista(v, aid, m), val = l.length ? mkValor(m, l) : null, n4 = val == null ? null : mkNota(m, val, al);
  let vv = null, nvv = null, cm = null, ncm = null;
  if (m === ATL_RES && (l.length || (t && matsOf(t, v.p).includes(m)))) {
    // corta-mato: o último feito até este período (costuma ser um só, no 1.º período)
    const ult = f => { if (!t) return f(v); for (let q = v.p; q >= 1; q--) { const x = f(q === v.p ? v : avalOf(t.id, q)); if (x != null) return x; } return null; };
    { const c = mkLista(v, aid, VV); vv = c.length ? mkValor(VV, c) : null; nvv = vvNota(vv, al); if (nvv == null) vv = null; }   // só o deste período
    cm = ult(w => { const c = mkLista(w, aid, CM); return c.length ? mkValor(CM, c) : null; }); ncm = cm == null ? null : mkNota(CM, cm, al); if (ncm == null) cm = null;
  }
  const ns = [n4, nvv, ncm].filter(x => x != null), nm = ns.length ? Math.round(ns.reduce((a, b) => a + b, 0) / ns.length * 10) / 10 : null;
  return nm == null ? null : {l, val, n4, vv, nvv, cm, ncm, nm};
}
{ const _c = calc; calc = function (t, p, al) {
  const r = _c.apply(this, arguments); if (!r.afOn) return r; const v = avalOf(t.id, p); let mud = false; r.mk = {};
  mkCom(t, () => MKM.forEach(m => { const x = mkMarcaNota(m, v, al.id, al, t); if (!x) return;
    const lv = r.lv[m], tec = MK[m].tec && lv in LVP ? LVP[lv] : null;
    const n = tec != null ? Math.round((tec * MK[m].tec + x.nm * (1 - MK[m].tec)) * 10) / 10 : x.nm;
    r.mk[m] = Object.assign(x, {n, tec});
    if (mnNota(mnOf(v, al.id, m)) != null) return;
    r.notaM[m] = n; mud = true; }));
  return mud ? mnRefaz(r, al, p) : r;
}; }
// Marca do mesmo aluno no período anterior com marcas (para mostrar a evolução).
function mkAntes(t, p, al, m) { for (let q = p - 1; q >= 1; q--) { const l = mkLista(avalOf(t.id, q), al.id, m); if (l.length) return {p:q, val:mkValor(m, l)}; } return null; }
function mkDif(m, a, b) { const d = b - a, t = MK[m].tipo, melhor = MK[m].menor ? d < 0 : d > 0;
  if (!d) return {txt:'igual', melhor:null};
  const abs = Math.abs(d), txt = t === 't' ? (abs >= 60 ? `${Math.floor(abs / 60)} min ${Math.round(abs % 60)} s` : `${Math.round(abs)} s`) : t === 's' ? abs.toFixed(2).replace('.', ',') + ' s' : t === 'n' ? Math.round(abs) + (Math.round(abs) === 1 ? ' piscina' : ' piscinas') : Math.round(abs) + ' cm';
  return {txt:(MK[m].menor ? (d < 0 ? 'menos ' : 'mais ') : (d > 0 ? 'mais ' : 'menos ')) + txt, melhor}; }
function mkResumo(t, p, al, m) { return mkCom(t, () => mkResumo0(t, p, al, m)); }
function mkResumo0(t, p, al, m) {
  const l = mkLista(avalOf(t.id, p), al.id, m); if (!l.length) return '';
  const val = mkValor(m, l), n = mkNota(m, val, al), a = mkAntes(t, p, al, m), d = a && mkDif(m, a.val, val);
  return `${MK[m].nome}: ${mkFmt(m, val)}${l.length > 1 ? ` (${mkConta(m) === 'media' ? 'média' : 'melhor'} de ${l.length})` : ''}${n != null ? ` · ${String(n).replace('.', ',')} valores` : ''}${d ? ` · ${d.txt} do que no ${perLabel(a.p, true)}` : ''}`;
}

/* tabela e tentativas na folha das notas */
let MKOPEN = false;
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('mk-cfg')) MKOPEN = e.target.open; }, true);
let MKSX = 'M';
function mkCfgHtml(m) {
  const d = MK[m], tb = mkTab(m), cn = mkConta(m), un = d.tipo === 't' ? 'mm:ss' : d.tipo === 's' ? 's' : d.tipo === 'n' ? (d.un || 'piscinas') : 'cm', sx = tb[MKSX] ? MKSX : 'M';
  const gs = Object.keys(tb[sx] || {}).sort((a, b) => (+a || 0) - (+b || 0)), ns = [...new Set(gs.flatMap(g => tb[sx][g].map(x => x[0])))].sort((a, b) => b - a);
  const cel = (g, n) => { const x = (tb[sx][g] || []).find(y => y[0] === n), lab = `${sx === 'M' ? 'Rapazes' : 'Raparigas'}, ${g === 'todos' ? 'todos os anos' : g + '.º ano'}: pior marca que dá ${n} (${un})`;
    if (x && x[1] >= MK_ABERTO) return `<td class="muted small">acima</td>`;
    return `<td><input type="text" inputmode="decimal" class="mk-ti" data-in="mk-tab" data-m="${esc(m)}" data-s="${sx}" data-g="${esc(g)}" data-n="${n}" value="${x ? esc(mkSemUn(mkFmt(m, x[1]))) : ''}" aria-label="${esc(lab)}"></td>`; };
  return `<details class="mk-cfg card"${MKOPEN ? ' open' : ''}><summary>Tabela da marca (${esc(d.nome)}) e o que conta</summary>
    <p class="hint" style="margin:4px 0">Por sexo e ano de escolaridade: em cada nota, a pior marca que ainda a dá (${un}). O aluno fica com a nota mais alta que atingiu; abaixo da última linha, com a nota mais baixa menos 1. Apague uma célula para tirar essa nota.</p>
    <div class="seg mk-sx" role="group" aria-label="Tabela de">${[['M', 'Rapazes'], ['F', 'Raparigas']].map(([k, n]) => `<button data-a="mk-sx" data-m="${esc(m)}" data-v="${k}" class="${sx === k ? 'on' : ''}" aria-pressed="${sx === k}">${n}</button>`).join('')}</div>
    <div class="pd-wrap"><table class="pd-t mk-t"><thead><tr><th scope="col">Nota</th>${gs.map(g => `<th scope="col">${g === 'todos' ? 'Todos os anos' : esc(g) + '.º'}</th>`).join('')}</tr></thead><tbody>
    ${ns.map(n => `<tr><th scope="row">${String(n).replace('.', ',')}</th>${gs.map(g => cel(g, n)).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="chips mk-cn" role="group" aria-label="Com várias tentativas, conta"><span class="small">Com várias tentativas conta:</span><button class="chip ${cn === 'melhor' ? 'on' : ''}" data-a="mk-conta" data-m="${esc(m)}" data-v="melhor" aria-pressed="${cn === 'melhor'}">a melhor</button><button class="chip ${cn === 'media' ? 'on' : ''}" data-a="mk-conta" data-m="${esc(m)}" data-v="media" aria-pressed="${cn === 'media'}">a média</button></div>
    ${mkCfg(m).deg ? `<button class="link" data-a="mk-repor" data-m="${esc(m)}">Repor a tabela da folha do professor</button>` : ''}</details>`;
}
function mkTentHtml(m, v, aid, al) {
  const l = mkLista(v, aid, m), d = MK[m];
  return `<div class="mk-at">${l.map((x, i) => `<button class="chip mk-x" data-a="mk-del" data-m="${esc(m)}" data-aid="${esc(aid)}" data-i="${i}" aria-label="Apagar ${esc(mkFmt(m, x))}">${esc(mkFmt(m, x))} <span aria-hidden="true">×</span></button>`).join('')}
    <input type="text" inputmode="decimal" class="mk-in" data-in="mk-add" data-m="${esc(m)}" data-aid="${esc(aid)}" placeholder="${mkPh(d)}" aria-label="Juntar ${mkUma(d)} de ${esc(al ? al.nome : '')}"></div>`;
}
{ const _s = sheetNotasMat; sheetNotasMat = function () {
  _s.apply(this, arguments); const m = MN.m; if (!MK[m]) return;
  const t = turma(), v = avalOf(t.id, UI.p), b = $('#sheet .sh-b'); if (!b) return; const d = MK[m];
  const hint = b.querySelector('.hint');
  if (hint) { hint.textContent = (d.tec ? `A nota é metade técnica (o nível das competências) e metade ${d.tipo === 'n' ? `marca (${d.nome}: n.º de piscinas)` : mkPal(d)}. ` : 'A nota sai da marca; o nível também, se não o escolher à mão. ') + (m === ATL_RES ? 'O vaivém da resistência (deste período; não é o do FITescola) e o corta-mato (o último feito até este período) também contam: a marca é a média das notas das voltas, do vaivém e do corta-mato (das que houver). ' : '') + `Junte ${mkPals(d)} de cada aluno (pode ter várias tentativas). Uma nota escrita à mão manda sobre a da marca.`;
    hint.insertAdjacentHTML('afterend', (mkCrono(d) ? `<button class="btn" data-a="pista" data-m="${esc(m)}">⏱ Cronómetro de pista</button>` : '') + mkCfgHtml(m) + (m === ATL_RES ? mkCfgHtml(VV) + mkCfgHtml(CM) + `<button class="btn" data-a="cm-imp">Importar o corta-mato do Excel</button>` : '')); }
  b.querySelectorAll('.mn-r').forEach(row => { const inp = row.querySelector('[data-in="mn-n"]'); if (!inp) return;
    const aid = inp.dataset.aid, al = (t.alunos || []).find(a => a.id === aid), r = calc(t, UI.p, al), x = r.mk && r.mk[m];
    if (x) { inp.placeholder = String(x.n).replace('.', ','); const lv = row.querySelector('.mn-lv');
      const ps = [x.n4, x.nvv, x.ncm].filter(y => y != null), vg = y => String(y).replace('.', ',');
      if (lv) lv.innerHTML = `${x.val != null ? `<span class="tag">${esc(mkFmt(m, x.val))}</span> ` : ''}${x.nvv != null ? `<span class="tag">vaivém ${esc(String(x.vv))}</span> ` : ''}${x.ncm != null ? `<span class="tag">corta-mato ${esc(mkFmt(CM, x.cm))}</span> ` : ''}${ps.length > 1 ? `(${ps.map(vg).join(' + ')}) ÷ ${ps.length} = ` : ''}${d.tec ? (x.tec != null ? `técn. ${x.tec} + ${mkPal(d)} ${String(x.nm).replace('.', ',')} = ` : `só ${mkPal(d)}: `) : ''}${String(x.n).replace('.', ',')} val.`; }
    const a = al && mkAntes(t, UI.p, al, m), df = a && x && mkDif(m, a.val, x.val);
    row.querySelector('.mn-f').insertAdjacentHTML('beforebegin', (m === ATL_RES ? `<p class="small mk-lab">${esc(MK[m].nome)}</p>` : '') + mkTentHtml(m, v, aid, al) + (m === ATL_RES ? `<p class="small mk-lab">Vaivém (percursos)</p>` + mkTentHtml(VV, v, aid, al) + `<p class="small mk-lab">Corta-mato</p>` + mkTentHtml(CM, v, aid, al) : '') + (a ? `<p class="small mk-ev ${df && df.melhor ? 'ok' : ''}">${perLabel(a.p, true)}: ${esc(mkFmt(m, a.val))}${df ? ` · ${esc(df.txt)}` : ''}</p>` : '')); });
}; }
function mkRefazFolha() { const b = $('#sheet .sh-b'), y = b ? b.scrollTop : 0; sheetNotasMat(); const b2 = $('#sheet .sh-b'); if (b2) b2.scrollTop = y; }
function mkJuntar(t, aid, m, val) { const v = avalOf(t.id, UI.p); mkGuardar(v, aid, m, [...mkLista(v, aid, m), val]); }
function mkEntrada(el) {
  const k = el.dataset && el.dataset.in; if (k !== 'mk-add' && k !== 'mk-tab' && k !== 'mk-g') return;
  const m = el.dataset.m || (k === 'mk-g' && SEL && (gCols(turma(), avalOf(turma().id, UI.p)).find(c => c.k === SEL.k) || {}).m); if (!MK[m]) return;
  const val = mkLer(m, el.value);
  if (Number.isNaN(val)) { toast(MK[m].tipo === 't' ? 'Escreva o tempo em minutos e segundos, por exemplo 12:35.' : MK[m].tipo === 's' ? 'Escreva o tempo em segundos, por exemplo 6,85.' : MK[m].tipo === 'n' ? `Escreva o número de ${MK[m].un || 'piscinas'}, por exemplo ${MK[m].un === 'percursos' ? 50 : 18}.` : 'Escreva a altura em centímetros, por exemplo 135.', 'bad'); return; }
  if (k === 'mk-tab') { const tb = clone(mkTab(m)), s = el.dataset.s, g = el.dataset.g, n = +el.dataset.n;
    const l = (tb[s][g] || []).filter(x => x[0] !== n); if (val != null) l.push([n, val]); l.sort((a, b) => b[0] - a[0]);
    if (!l.length) { toast('Cada ano precisa de pelo menos uma nota.', 'bad'); return; }
    if (l.some((x, i) => i && (MK[m].menor ? x[1] < l[i - 1][1] : x[1] > l[i - 1][1]))) { toast(MK[m].menor ? 'Uma nota mais alta não pode pedir um tempo maior do que uma nota mais baixa.' : (MK[m].tipo === 'n' ? `Uma nota mais alta não pode pedir menos ${MK[m].un || 'piscinas'} do que uma nota mais baixa.` : 'Uma nota mais alta não pode pedir uma altura menor do que uma nota mais baixa.'), 'bad'); return; }
    tb[s][g] = l; CFG.mk = CFG.mk || {}; CFG.mk[MK[m].k] = Object.assign({}, CFG.mk[MK[m].k], {deg:tb}); delete CFG.mk[MK[m].k].tab; Store.save('cfg', CFG); setTimeout(() => { mkRefazFolha(); render(); }); toast('Tabela guardada.'); return; }
  if (val == null) return; const t = turma(), aid = k === 'mk-g' ? SEL.aid : el.dataset.aid; mkJuntar(t, aid, m, val);
  const al = (t.alunos || []).find(a => a.id === aid), r = calc(t, UI.p, al), x = r.mk && (r.mk[m] || (m === CM || m === VV ? r.mk[ATL_RES] : null));
  toast(m === CM || m === VV ? `${MK[m].nome} ${mkFmt(m, val)} ${m === VV ? 'registados' : 'registado'}${x ? ` · Corrida de Resistência: ${String(x.n).replace('.', ',')} valores` : ''}.` : `${mkFmt(m, val)} ${MK[m].tipo === 'n' ? 'registadas' : 'registado'}${x ? ` · conta ${mkFmt(m, x.val)}: ${String(x.n).replace('.', ',')} valores` : ''}.`);
  el.value = '';
  if (k === 'mk-g') setTimeout(() => { gRefresh(); const i = $('#ged .mk-in'); if (i) i.focus(); });
  else setTimeout(() => { mkRefazFolha(); render(); const i = $(`#sheet [data-in="mk-add"][data-m="${CSS.escape(m)}"][data-aid="${CSS.escape(aid)}"]`); if (i) i.focus(); });
}
document.addEventListener('change', e => mkEntrada(e.target));
// Enter junta a marca logo e fica na mesma caixa, pronto para a tentativa seguinte.
document.addEventListener('keydown', e => { const el = e.target; if (e.key !== 'Enter' || !el.classList || !(el.classList.contains('mk-in') || el.classList.contains('mk-ti'))) return;
  e.preventDefault(); e.stopImmediatePropagation(); mkEntrada(el); }, true);
Object.assign(A, {
  'mk-del': el => { const t = turma(), v = avalOf(t.id, UI.p), m = el.dataset.m, aid = el.dataset.aid, l = mkLista(v, aid, m).slice(); l.splice(+el.dataset.i, 1); mkGuardar(v, aid, m, l);
    if (el.closest('#ged')) gRefresh(); else { mkRefazFolha(); render(); } toast('Marca apagada.'); },
  'mk-conta': el => { const m = el.dataset.m; CFG.mk = CFG.mk || {}; CFG.mk[MK[m].k] = Object.assign({}, CFG.mk[MK[m].k], {conta:el.dataset.v}); Store.save('cfg', CFG); mkRefazFolha(); render(); toast(el.dataset.v === 'media' ? 'Conta a média das tentativas.' : 'Conta a melhor tentativa.'); },
  'mk-sx': el => { MKSX = el.dataset.v; mkRefazFolha(); },
  'mk-repor': el => { const m = el.dataset.m; if (CFG.mk && CFG.mk[MK[m].k]) { delete CFG.mk[MK[m].k].tab; delete CFG.mk[MK[m].k].deg; } Store.save('cfg', CFG); mkRefazFolha(); render(); toast('Tabela sugerida reposta.'); }
});
// Tabelas antigas (marca dos 20 e dos 10 por idade) deixam de contar: passam a valer as tabelas do professor.
(function mkMigrar() { if (!CFG) { setTimeout(mkMigrar, 200); return; } let ch = !!CFG.t25; delete CFG.t25;
  Object.values(CFG.mk || {}).forEach(o => { if (o && o.tab) { delete o.tab; ch = true; } }); if (ch) Store.save('cfg', CFG); })();

/* coluna da marca na grelha de Avaliar, logo a seguir à matéria */
{ const _gc = gCols; gCols = function (t, v) {
  const cols = _gc.apply(this, arguments), out = [];
  cols.forEach(c => { out.push(c); if (c.k.startsWith('m:') && MK[c.m]) { out.push({k:'mk:' + MK[c.m].k, g:'mat', type:'mk', m:c.m, label:MK[c.m].nome, title:c.m + ' · ' + MK[c.m].nome + (mkCrono(MK[c.m]) ? ' (tempo e nota)' : ' (marca e nota)'), sub:true});
    // Corrida de Resistência: as outras duas provas que contam, cada uma com a sua nota
    if (c.m === ATL_RES) {
      out.push({k:'mk:vv', g:'mat', type:'mk', m:VV, label:'Vaivém', title:ATL_RES + ' · vaivém da resistência (percursos e nota; não é o do FITescola)', sub:true});
      out.push({k:'mk:cm', g:'mat', type:'mk', m:CM, label:'Corta-mato', title:ATL_RES + ' · corta-mato (tempo e nota)', sub:true}); } } });
  return out;
}; }

{ const _gg = gGet; gGet = function (c, col, al) { if (col.type !== 'mk') return _gg.apply(this, arguments); const l = mkLista(c.v, al.id, col.m); return l.length ? l : null; }; }
{ const _gs = gShow; gShow = function (c, col, al) {
  if (col.type !== 'mk' || gOff(col, al)) return _gs.apply(this, arguments);
  const l = mkLista(c.v, al.id, col.m); if (!l.length) return {txt:'', cls:''};
  const val = mkValor(col.m, l), n = mkNota(col.m, val, al);
  return {txt:mkSemUn(mkFmt(col.m, val)) + (n != null ? ` (${String(n).replace('.', ',')})` : ''), cls:n != null ? GLV[mkNivel(n)] : ''};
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
    <input id="ged-num" type="text" inputmode="decimal" enterkeyhint="done" class="mk-in" data-in="mk-g" placeholder="${mkPh(d)}" aria-label="Juntar ${mkUma(d)} de ${esc(al.nome)}">
    <button class="btn primary" data-a="g-move" data-d="1">Seguinte ↓</button>${mkCrono(d) ? `<button class="btn" data-a="pista" data-m="${esc(col.m)}">⏱ Pista</button>` : ''}</div>
    <p class="hint">${x ? `Conta ${esc(mkFmt(col.m, x.val))}: ${String(x.n).replace('.', ',')} valores. ` : ''}${ref ? (g => `${al.sexo === 'F' ? 'Raparigas' : 'Rapazes'}${g === 'todos' ? '' : `, ${esc(g)}.º ano`}: ${ref[0][0]} = ${esc(mkFmt(col.m, ref[0][1]))}, ${ref[ref.length - 1][0]} = ${ref[ref.length - 1][1] >= MK_ABERTO ? 'mais lento' : !d.menor && !ref[ref.length - 1][1] ? 'menos' : esc(mkFmt(col.m, ref[ref.length - 1][1]))}.`)(mkGrupo(col.m, al)) : ''}${!al.sexo ? ' Sem sexo: usa a tabela dos rapazes.' : ''}${mkAno(al) == null && mkGrupo(col.m, al) !== 'todos' ? ' A turma não tem ano: confirme-o em Turma.' : ''}</p>`;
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
  'pista': el => { const m = el.dataset.m || MN.m; if (!MK[m] || !mkCrono(MK[m])) return; Object.assign(PISTA, {m, t0:0, run:false, fim:0, reg:[]}); if (!$('#sheet').hidden) closeSheet(); sheetPista(); },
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
  mkCom(t, () => MKM.forEach(m => { const s = mkResumo(t, p, al, m); if (s) h = relMatLinha(h, m, s); }));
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
  mkCom(t, () => MKM.forEach(m => { const ps = []; for (let p = 1; p <= CFG.nper; p++) { const l = mkLista(avalOf(t.id, p), al.id, m); if (l.length) ps.push([p, mkValor(m, l)]); }
    if (!ps.length) return; const d = ps.length > 1 ? mkDif(m, ps[0][1], ps[ps.length - 1][1]) : null;
    linhas.push(`<li><b>${esc(m)} (${esc(MK[m].nome)}):</b> ${ps.map(([p, x]) => `${esc(perLabel(p, true))} ${esc(mkFmt(m, x))}`).join(' → ')}${d ? ` <span class="${d.melhor ? 'mk-up' : 'muted'}">(${esc(d.txt)})</span>` : ''}</li>`); }));
  return linhas.length ? h + `<div class="card"><b>Marcas do atletismo e da natação</b><ul class="mk-evl">${linhas.join('')}</ul></div>` : h;
}; }
