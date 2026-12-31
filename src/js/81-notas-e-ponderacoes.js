/* ---------- Ponderações editáveis e nota de cada matéria ajustada à mão, com comentário ---------- */

/* 1. Percentagens de cada critério (domínios por regime e atitudes). Ficam em CFG.pond e sincronizam. */
const POND_ORIG = {reg:JSON.parse(JSON.stringify(REG)), avw:{...AVW}};
const POND_DOM = [['af', 'Atividades físicas'], ['apf', 'Aptidão física'], ['con', 'Conhecimentos'], ['av', 'Atitudes']];
const POND_AV = [['pont', 'Pontualidade'], ['mat', 'Material'], ['resp', 'Respeito'], ['emp', 'Empenho'], ['lid', 'Liderança']];
const pondPct = x => Math.round(x * 1000) / 10;
const pondSoma = o => Math.round(Object.values(o).reduce((s, x) => s + (+x || 0), 0) * 10) / 10;
// O que o professor escreveu (para mostrar), ou as percentagens oficiais.
const pondReg = k => Object.assign(Object.fromEntries(POND_DOM.map(([d]) => [d, pondPct(POND_ORIG.reg[k][d])])), ((CFG && CFG.pond && CFG.pond.reg) || {})[k]);
const pondAv = () => Object.assign(Object.fromEntries(POND_AV.map(([d]) => [d, pondPct(POND_ORIG.avw[d])])), (CFG && CFG.pond && CFG.pond.avw) || {});
const pondMudou = () => !!(CFG.pond && ((CFG.pond.reg && Object.keys(CFG.pond.reg).length) || CFG.pond.avw));
// Copia para REG e AVW (usados em todo o lado). Uma linha cuja soma não dá 100% conta com as percentagens oficiais.
function pondAplicar() {
  Object.keys(POND_ORIG.reg).forEach(k => { const o = pondReg(k); Object.assign(REG[k], POND_ORIG.reg[k]); if (pondSoma(o) === 100) POND_DOM.forEach(([d]) => { REG[k][d] = o[d] / 100; }); });
  const a = pondAv(); Object.assign(AVW, POND_ORIG.avw); if (pondSoma(a) === 100) POND_AV.forEach(([d]) => { AVW[d] = a[d] / 100; });
}
function pondHtml() {
  pondAplicar(); let erro = false;
  const linha = k => { const o = pondReg(k), s = pondSoma(o); if (s !== 100) erro = true;
    return `<tr><th scope="row" class="l">${esc(k)}</th>${POND_DOM.map(([d, n]) => `<td>${POND_ORIG.reg[k][d] > 0 || o[d] > 0 ? `<input type="text" inputmode="decimal" class="pd-in" data-in="pd-reg" data-r="${esc(k)}" data-k="${d}" value="${o[d]}" aria-label="${esc(n)} (${esc(k)}), em %">` : '<span class="muted">—</span>'}</td>`).join('')}<td class="pd-s${s === 100 ? '' : ' bad'}">${s}%</td></tr>`; };
  const rows = Object.keys(POND_ORIG.reg).map(linha).join(''), a = pondAv(), sAv = pondSoma(a); if (sAv !== 100) erro = true;
  return `<div class="sec-h"><h2>Regras de cálculo</h2></div><div class="card form pd">
    <p class="small" style="margin:0">Percentagem de cada critério na nota final do período. Em cada linha a soma tem de dar 100%. Aplica-se a todas as turmas e passa para os seus outros aparelhos.</p>
    ${erro ? '<p class="small pd-aviso" role="alert">Enquanto a soma de uma linha não der 100%, essa linha conta com as percentagens oficiais.</p>' : ''}
    <div class="pd-wrap"><table class="pd-t"><thead><tr><th class="l">Regime</th>${POND_DOM.map(([d, n]) => `<th title="${n}">${({af:'Ativ. físicas', apf:'Apt. física', con:'Conhec.', av:'Atitudes'})[d]}</th>`).join('')}<th>Soma</th></tr></thead><tbody>${rows}</tbody></table></div>
    <b>Atitudes</b>
    <div class="pd-av">${POND_AV.map(([d, n]) => `<label class="pd-l"><span>${n}</span><input type="text" inputmode="decimal" class="pd-in" data-in="pd-av" data-k="${d}" value="${a[d]}" aria-label="${n}, em %"><span class="muted">%</span></label>`).join('')}<span class="pd-s${sAv === 100 ? '' : ' bad'}">Soma ${sAv}%</span></div>
    ${pondMudou() ? '<div class="btn-row"><button class="btn" data-a="pd-repor">Repor as percentagens oficiais</button></div>' : ''}
    <div class="muted small">Níveis: NI 4 · PI 8 · I 11 · PE 13 · E 15 · PA 17 · A 19 (média das matérias avaliadas no período; a nota ajustada à mão substitui a do nível). Aptidão física: soma dos pontos + 5, máx. 20.</div></div>`;
}
{ const _vm = vMais; vMais = function (t) {
  const h = _vm.apply(this, arguments), i = h.indexOf('<div class="sec-h"><h2>Regras de cálculo</h2></div>'); if (i < 0) return h;
  const j = h.indexOf('</div></div>', i); if (j < 0) return h;
  return h.slice(0, i) + pondHtml() + h.slice(j + '</div></div>'.length);
}; }
document.addEventListener('change', e => {
  const el = e.target, k = el.dataset && el.dataset.in; if (k !== 'pd-reg' && k !== 'pd-av') return;
  const raw = String(el.value).replace(',', '.').trim(), n = raw === '' ? 0 : Math.round(+raw * 10) / 10;
  if (isNaN(n) || n < 0 || n > 100) { toast('Escreva uma percentagem entre 0 e 100.', 'bad'); render(); return; }
  CFG.pond = Object.assign({}, CFG.pond);
  let nome, cur;
  if (k === 'pd-reg') { nome = el.dataset.r; cur = pondReg(nome); cur[el.dataset.k] = n; CFG.pond.reg = Object.assign({}, CFG.pond.reg, {[nome]:cur}); }
  else { nome = 'Atitudes'; cur = pondAv(); cur[el.dataset.k] = n; CFG.pond.avw = cur; }
  Store.save('cfg', CFG); pondAplicar();
  const s = pondSoma(cur); if (s !== 100) toast(`${nome}: a soma está em ${s}%. Ajuste até dar 100%.`, 'bad'); else toast('Percentagens guardadas.');
  render();
});
A['pd-repor'] = el => { if (!armed(el, 'Repor? Toque outra vez')) return; delete CFG.pond; Store.save('cfg', CFG); pondAplicar(); toast('Percentagens oficiais repostas.'); render(); };
// Aplica antes de cada desenho (também depois de sincronizar com outro aparelho).
// O texto das atitudes passa a mostrar as percentagens em uso.
{ const _va = vAvaliar; vAvaliar = function (t) {
  const h = _va.apply(this, arguments); if (UI.avTab !== 'av') return h;
  return h.replace(/Pesos: Pontualidade 10% · Material 20% · Respeito 30% · Empenho 20% · Liderança 20%\./, 'Pesos: ' + POND_AV.map(([d, n]) => `${n} ${pondPct(AVW[d])}%`).join(' · ') + '.');
}; }

/* 2. Nota de cada matéria ajustada à mão (0 a 20) e comentário, por aluno e período. Fica em v.mn[aid][m] = {n, c}. */
const mnOf = (v, aid, m) => (((v && v.mn) || {})[aid] || {})[m] || null;
const mnNota = x => x && typeof x.n === 'number' && !isNaN(x.n) ? x.n : null;
// Aptidão física ajustada à mão: v.apfN[aid] = {n, c} (n de 0 a 20 substitui a nota do FITescola).
const APF_M = 'Aptidão física';
const apfOf = (v, aid) => ((v && v.apfN) || {})[aid] || null;
{ const _c = calc; calc = function (t, p, al) {
  const r = _c.apply(this, arguments), v = avalOf(t.id, p), mine = (v.mn || {})[al.id];
  r.mn = mine || {}; r.notaM = {};
  Object.entries(r.lv).forEach(([m, l]) => { if (l in LVP) r.notaM[m] = LVP[l]; });
  const na = mnNota(apfOf(v, al.id));
  if (na != null && r.apfOn) { r.APFc = r.APF; r.APF = na; r.apfAj = true; if (!mine) return notaFinal(r, REG[regAt(al, p)] || REG.Normal); }
  if (!mine) return r;
  let mudou = false;
  Object.entries(mine).forEach(([m, x]) => { const n = mnNota(x); if (n != null) { r.notaM[m] = n; mudou = true; } });
  return mudou ? mnRefaz(r, al, p) : r.apfAj ? notaFinal(r, REG[regAt(al, p)] || REG.Normal) : r;
}; }
// Volta a fazer a média das matérias e a nota final a partir de r.notaM (mesmas regras do cálculo original).
function mnRefaz(r, al, p) {
  if (!r.afOn) return r;
  const ns = Object.values(r.notaM); r.AF = ns.length ? ns.reduce((s, x) => s + x, 0) / ns.length : null;
  return notaFinal(r, REG[regAt(al, p)] || REG.Normal);
}

const MN = {m:null};
function sheetNotasMat() {
  const t = turma(); if (!t) return; const v = avalOf(t.id, UI.p), ms = matsOf(t, UI.p).concat(APF_M);
  if (!ms.includes(MN.m)) MN.m = ms.includes(UI.mat) ? UI.mat : ms[0];
  if (MN.m === APF_M) return sheetNotasApf(t, v, ms);
  const als = alunosOf(t).filter(al => (REG[regAt(al)] || REG.Normal).af > 0);
  const rows = als.map(al => { const lv = lvOf(v, al.id, MN.m), x = mnOf(v, al.id, MN.m), n = mnNota(x), base = lv && lv.l in LVP ? LVP[lv.l] : null;
    return `<div class="mn-r${n != null ? ' mn-aj' : ''}"><div class="mn-h"><span class="n">${esc(al.num ?? '')}</span>${avatar(al, 'sm')}<span class="nm">${esc(al.nome)}</span><span class="mn-lv">${lv ? `<span class="tag">${esc(lv.l)}</span> ${base} val.` : '<span class="muted">sem nível</span>'}</span></div>
      <div class="mn-f"><label class="mn-nl"><span>Nota</span><input type="text" inputmode="decimal" class="mn-n" data-in="mn-n" data-aid="${esc(al.id)}" value="${n ?? ''}" placeholder="${base ?? '0-20'}" aria-label="Nota de ${esc(MN.m)} de ${esc(al.nome)} (vazio = a do nível)"></label>
      <input type="text" class="mn-c" data-in="mn-c" data-aid="${esc(al.id)}" maxlength="200" value="${esc((x && x.c) || '')}" placeholder="Comentário (opcional)" aria-label="Comentário sobre ${esc(al.nome)} em ${esc(MN.m)}"></div></div>`; }).join('');
  openSheet('Notas das matérias · ' + perLabel(UI.p), `<div class="chips">${ms.map(m => `<button class="chip ${m === MN.m ? 'on' : ''}" data-a="mn-m" data-m="${esc(m)}">${esc(m)}</button>`).join('')}</div>
    <p class="hint">A nota vem do nível (NI 4 … A 19). Escreva outra para a ajustar; deixe vazio para voltar à do nível. O comentário aparece no relatório individual.</p>
    <div class="mn-l">${rows || '<p class="muted">Sem alunos avaliados nesta matéria.</p>'}</div>`, `<button class="btn primary" data-a="sh-close">Concluído</button>`);
}
const mnChips = ms => `<div class="chips">${ms.map(m => `<button class="chip ${m === MN.m ? 'on' : ''}" data-a="mn-m" data-m="${esc(m)}">${esc(m)}</button>`).join('')}</div>`;
function sheetNotasApf(t, v, ms) {
  const als = alunosOf(t).filter(al => (REG[regAt(al)] || REG.Normal).apf > 0);
  const rows = als.map(al => { const r = calc(t, UI.p, al), base = r.apfAj ? r.APFc : r.APF, x = apfOf(v, al.id), n = mnNota(x);
    return `<div class="mn-r${n != null ? ' mn-aj' : ''}"><div class="mn-h"><span class="n">${esc(al.num ?? '')}</span>${avatar(al, 'sm')}<span class="nm">${esc(al.nome)}</span><span class="mn-lv">${base != null ? `FITescola ${f1(base)} val.` : '<span class="muted">sem testes</span>'}</span></div>
      <div class="mn-f"><label class="mn-nl"><span>Nota</span><input type="text" inputmode="decimal" class="mn-n" data-in="mn-n" data-aid="${esc(al.id)}" value="${n ?? ''}" placeholder="${base != null ? f1(base) : '0-20'}" aria-label="Nota de aptidão física de ${esc(al.nome)} (vazio = a do FITescola)"></label>
      <input type="text" class="mn-c" data-in="mn-c" data-aid="${esc(al.id)}" maxlength="200" value="${esc((x && x.c) || '')}" placeholder="Comentário (opcional)" aria-label="Comentário sobre ${esc(al.nome)} na aptidão física"></div></div>`; }).join('');
  openSheet('Notas das matérias · ' + perLabel(UI.p), mnChips(ms) + `<p class="hint">A nota vem dos testes do FITescola (pontos das zonas + 5). Escreva outra para a ajustar; deixe vazio para voltar à do FITescola.</p>
    <div class="mn-l">${rows || '<p class="muted">Nenhum aluno tem aptidão física neste período.</p>'}</div>`, `<button class="btn primary" data-a="sh-close">Concluído</button>`);
}
document.addEventListener('change', e => {
  const el = e.target, k = el.dataset && el.dataset.in; if (k !== 'mn-n' && k !== 'mn-c') return;
  const t = turma(); if (!t || !MN.m) return; const v = avalOf(t.id, UI.p), aid = el.dataset.aid, apf = MN.m === APF_M;
  const mapa = apf ? (v.apfN = v.apfN || {}) : (v.mn = v.mn || {});
  const me = apf ? mapa : (mapa[aid] = mapa[aid] || {}), kk = apf ? aid : MN.m, x = me[kk] = Object.assign({}, me[kk]);
  if (k === 'mn-n') { const raw = String(el.value).replace(',', '.').trim();
    if (raw === '') delete x.n; else { const n = +raw; if (isNaN(n) || n < 0 || n > 20) { toast('A nota vai de 0 a 20.', 'bad'); el.value = mnNota(x) ?? ''; return; } x.n = Math.round(n * 10) / 10; } }
  else { const c = el.value.trim().slice(0, 200); if (c) x.c = c; else delete x.c; }
  if (x.n == null && !x.c) delete me[kk]; if (!apf && !Object.keys(me).length) delete v.mn[aid];
  touchAval(v); el.closest('.mn-r') && el.closest('.mn-r').classList.toggle('mn-aj', x.n != null);
  if (k === 'mn-n') toast(x.n != null ? `Nota de ${MN.m} ajustada para ${String(x.n).replace('.', ',')}.` : apf ? 'Volta a contar a nota do FITescola.' : 'Volta a contar a nota do nível.');
});
Object.assign(A, {
  'mn-open': () => sheetNotasMat(),
  'mn-m': el => { MN.m = el.dataset.m; sheetNotasMat(); }
});
// Acesso: na barra da grelha (Avaliar) e na lista «Aluno a aluno › Matérias».
// No relatório individual: a nota ajustada e o comentário por baixo de cada matéria.
// relatório individual: nota ajustada e comentário por baixo de cada matéria (passo de relHtml, em 16)
function relLinhasNotas(h, t, p, al) {
  const v = avalOf(t.id, p), mine = (v.mn || {})[al.id]; if (!mine) return h;
  Object.entries(mine).forEach(([m, x]) => { const n = mnNota(x); if (n == null && !x.c) return;
    const i = h.indexOf(`<div class="rel-mh"><b>${esc(m)}</b>`); if (i < 0) return; const j = h.indexOf('</div>', i); if (j < 0) return;
    const txt = (n != null ? `Nota: ${String(n).replace('.', ',')} valores` : '') + (n != null && x.c ? ' · ' : '') + (x.c ? esc(x.c) : '');
    h = h.slice(0, j + 6) + `<p class="rel-mc">${txt}</p>` + h.slice(j + 6); });
  return h;
}
