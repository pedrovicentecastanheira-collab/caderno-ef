/* ---------- Notas alteradas pelo professor: nota final do período com motivo, sinal na grelha e na pauta,
   aviso de diferenças grandes, comentário da aptidão física no relatório, e importar o corta-mato do Excel ---------- */

/* Nota final do período alterada à mão: v.finN[aid] = {n (0–20), lv (nível 1–5 no básico), c (motivo)}.
   Aplica-se depois de todos os cálculos (as matérias e a aptidão física ajustadas já entram na calculada). */
const FIN_M = 'Nota final';
const finOf = (v, aid) => ((v && v.finN) || {})[aid] || null;
const finBasico = t => !!t && t.ciclo !== 'S';
// nível do básico → uma nota que cai no meio desse nível (para o resto da app continuar coerente)
function finNotaDoNivel(lv) { const L = nivLim(), lim = [0, ...L, 21]; return Math.min(20, Math.round((lim[lv - 1] + lim[lv] - 1) / 2)); }
{ const _c = calc; calc = function (t, p, al) {
  const r = _c.apply(this, arguments), x = finOf(avalOf(t.id, p), al.id), n = mnNota(x);
  if (n == null) return r;
  r.FINc = r.FIN; r.ESTc = r.EST; r.FIN = Math.round(n); r.FIN1 = Math.round(n * 10) / 10; r.finAj = true; r.EST = r.FIN < 10 ? 'Não apto' : 'Apto';
  return r;
}; }
// que notas deste aluno foram alteradas
const ajMats = r => Object.entries(r.mn || {}).filter(([, x]) => mnNota(x) != null).map(([m]) => m);
const ajTem = r => !!(r && (r.finAj || r.apfAj || ajMats(r).length));
function ajMarca(r, k) {
  const on = k === 'FIN' ? r.finAj : k === 'APF' ? r.apfAj : ajMats(r).length > 0;
  if (!on) return '';
  const tit = k === 'FIN' ? `Alterada pelo professor (calculada: ${r.FINc ?? '—'})` : k === 'APF' ? `Alterada pelo professor (FITescola: ${f1(r.APFc)})` : 'Alterada pelo professor em ' + listaPT(ajMats(r));
  return `<sup class="aj-m" title="${esc(tit)}" aria-label="${esc(tit)}">*</sup>`;
}

/* 1. Grelha: sinal nas células alteradas; tocar em Nota mat., Apt. ou Final abre a folha Notas nesse aluno */
{ const _gs = gShow; gShow = function (c, col, al) {
  const s = _gs.apply(this, arguments);
  if (col.type !== 'calc' || !['t:AF', 't:APF', 't:FIN'].includes(col.k) || s.cls === 'off') return s;
  const r = gCalc(c, al), k = col.k.slice(2), m = ajMarca(r, k);
  return m ? Object.assign({}, s, {txt:String(s.txt) + '*', cls:s.cls + ' aj'}) : s;
}; }
const NT = {aid:null};
{ const _cell = A.cell; A.cell = function (el) {
  const k = el.dataset.k;
  if (['t:AF', 't:APF', 't:FIN'].includes(k)) {
    const t = turma(), al = t && (t.alunos || []).find(x => x.id === el.dataset.aid); if (!al) return _cell.apply(this, arguments);
    const r = calc(t, UI.p, al);
    MN.m = k === 't:FIN' ? FIN_M : k === 't:APF' ? APF_M : (ajMats(r)[0] || (matsOf(t, UI.p).includes(UI.mat) ? UI.mat : null));
    NT.aid = al.id; sheetNotasMat(); return;
  }
  return _cell.apply(this, arguments);
}; }
// ao abrir a folha Notas a partir de uma célula, leva ao aluno
{ const _s = sheetNotasMat; sheetNotasMat = function () {
  const t = turma(); if (t && MN.m === FIN_M) sheetNotasFin(t); else _s.apply(this, arguments);
  if (t && !$('#sheet [data-a="mn-m"][data-m="' + FIN_M + '"]')) { const ch = $('#sheet .chips'); if (ch) ch.insertAdjacentHTML('beforeend', `<button class="chip" data-a="mn-m" data-m="${esc(FIN_M)}">${esc(FIN_M)}</button>`); }
  if (NT.aid) { const aid = NT.aid; NT.aid = null; setTimeout(() => { const i = $(`#sheet [data-in="mn-n"][data-aid="${CSS.escape(aid)}"], #sheet [data-in="fin-n"][data-aid="${CSS.escape(aid)}"]`);
    if (i) { const row = i.closest('.mn-r'); row && row.scrollIntoView({block:'center'}); row && row.classList.add('flash'); } }, 60); }
}; }

/* 2. Folha «Nota final»: a calculada, a nota (ou o nível no básico) e o motivo, que vai para a ata */
function sheetNotasFin(t) {
  const v = avalOf(t.id, UI.p), ms = matsOf(t, UI.p).concat(APF_M, FIN_M), bas = finBasico(t);
  const rows = alunosOf(t).map(al => { const r = calc(t, UI.p, al), x = finOf(v, al.id), base = r.finAj ? r.FINc : r.FIN, nb = bas ? nivel(t, base) : null;
    const campo = bas
      ? `<div class="seg fin-lv" role="group" aria-label="Nível de ${esc(al.nome)}">${[1, 2, 3, 4, 5].map(l => `<button class="${x && x.lv === l ? 'on' : ''}" data-a="fin-lv" data-aid="${esc(al.id)}" data-v="${l}" aria-pressed="${!!(x && x.lv === l)}">${l}</button>`).join('')}${x ? `<button data-a="fin-lv" data-aid="${esc(al.id)}" data-v="" title="Voltar à calculada">↺</button>` : ''}</div>`
      : `<label class="mn-nl"><span>Nota</span><input type="text" inputmode="numeric" class="mn-n" data-in="fin-n" data-aid="${esc(al.id)}" value="${x && x.n != null ? x.n : ''}" placeholder="${base ?? '0-20'}" aria-label="Nota final de ${esc(al.nome)} (vazio = a calculada)"></label>`;
    return `<div class="mn-r${x ? ' mn-aj' : ''}"><div class="mn-h"><span class="n">${esc(al.num ?? '')}</span>${avatar(al, 'sm')}<span class="nm">${esc(al.nome)}</span><span class="mn-lv">calculada ${base ?? '—'}${nb != null ? ` · nível ${nb}` : ''}</span></div>
      <div class="mn-f">${campo}<input type="text" class="mn-c" data-in="fin-c" data-aid="${esc(al.id)}" maxlength="200" value="${esc((x && x.c) || '')}" placeholder="Motivo (vai para a ata)" aria-label="Motivo da alteração da nota de ${esc(al.nome)}"></div></div>`; }).join('');
  openSheet('Notas das matérias · ' + perLabel(UI.p), mnChips(ms) + `<p class="hint">A nota final vem das ponderações. ${bas ? 'Escolha outro nível' : 'Escreva outra nota'} para a alterar e diga o motivo: aparece no resumo para a ata e fica assinalada na pauta. ${bas ? '↺' : 'Vazio'} volta à calculada.</p>
    <div class="mn-l">${rows || '<p class="muted">Sem alunos.</p>'}</div>`, `<button class="btn primary" data-a="sh-close">Concluído</button>`);
}
function finGuardar(t, aid, mud) {
  const v = avalOf(t.id, UI.p); v.finN = v.finN || {}; const x = Object.assign({}, v.finN[aid]); mud(x);
  if (x.n == null) { delete x.n; delete x.lv; }
  if (x.n == null && !x.c) delete v.finN[aid]; else v.finN[aid] = x;
  if (!Object.keys(v.finN).length) delete v.finN;
  touchAval(v); return x;
}
document.addEventListener('change', e => {
  const el = e.target, k = el.dataset && el.dataset.in; if (k !== 'fin-n' && k !== 'fin-c') return;
  const t = turma(); if (!t) return; const aid = el.dataset.aid;
  if (k === 'fin-c') { finGuardar(t, aid, x => { const c = el.value.trim().slice(0, 200); if (c) x.c = c; else delete x.c; }); return; }
  const raw = String(el.value).replace(',', '.').trim(), n = +raw;
  if (raw !== '' && (isNaN(n) || n < 0 || n > 20)) { toast('A nota vai de 0 a 20.', 'bad'); el.value = (finOf(avalOf(t.id, UI.p), aid) || {}).n ?? ''; return; }
  const x = finGuardar(t, aid, x => { if (raw === '') delete x.n; else x.n = Math.round(n); });
  el.closest('.mn-r') && el.closest('.mn-r').classList.toggle('mn-aj', x.n != null);
  toast(x.n != null ? `Nota final alterada para ${x.n}.${x.c ? '' : ' Escreva o motivo ao lado.'}` : 'Volta a contar a nota calculada.');
});
Object.assign(A, {
  'fin-lv': el => { const t = turma(); if (!t) return; const aid = el.dataset.aid, lv = el.dataset.v ? +el.dataset.v : null;
    const x = finGuardar(t, aid, x => { if (lv == null) { delete x.n; delete x.lv; } else { x.lv = lv; x.n = finNotaDoNivel(lv); } });
    NT.aid = aid; sheetNotasMat();
    toast(lv != null ? `Nível ${lv} no final do período.${x.c ? '' : ' Escreva o motivo ao lado.'}` : 'Volta a contar o nível calculado.'); }
});

/* 2b. Resumo para a ata: as notas finais alteradas e o motivo */
{ const _a = ataTexto; ataTexto = function (t, p) {
  const txt = _a.apply(this, arguments), bas = finBasico(t);
  const alt = alunosOf(t).map(al => ({al, r:calc(t, p, al), x:finOf(avalOf(t.id, p), al.id)})).filter(o => o.r.finAj);
  if (!alt.length) return txt;
  const L = alt.map(({al, r, x}) => { const de = bas ? `nível ${nivel(t, r.FINc) ?? '—'}` : String(r.FINc ?? '—'), pa = bas ? `nível ${nivel(t, r.FIN)}` : String(r.FIN);
    return `${al.nome}: de ${de} para ${pa}${x && x.c ? ' — ' + x.c : ' — (sem motivo escrito)'}.`; });
  const ls = txt.split('\n'), i = ls.indexOf('', 3);
  ls.splice(i < 0 ? ls.length : i, 0, 'Classificações alteradas pelo professor: ' + L.join(' '));
  return ls.join('\n');
}; }

/* 3. Verificação de consistência: notas alteradas muito longe da calculada (3 valores ou mais) */
{ const _k = consist; consist = function (t, p) {
  const out = _k.apply(this, arguments), v = avalOf(t.id, p), longe = (a, b) => a != null && b != null && Math.abs(a - b) >= 3, vg = x => String(Math.round(x * 10) / 10).replace('.', ',');
  alunosOf(t).forEach(al => { const r = calc(t, p, al), nm = nome2(al.nome);
    Object.entries((v.mn || {})[al.id] || {}).forEach(([m, x]) => { const n = mnNota(x), lv = lvOf(v, al.id, m), b = lv && lv.l in LVP ? LVP[lv.l] : null;
      if (longe(n, b)) out.push({al, m, k:'warn', txt:`${nm}: nota de ${m} alterada para ${vg(n)}, longe da do nível (${b}).`}); });
    if (r.apfAj && longe(r.APF, r.APFc)) out.push({al, k:'warn', txt:`${nm}: aptidão física alterada para ${vg(r.APF)}, longe da do FITescola (${vg(r.APFc)}).`});
    if (r.finAj && longe(r.FIN, r.FINc)) out.push({al, k:'warn', txt:`${nm}: nota final alterada para ${r.FIN}, longe da calculada (${r.FINc}).`});
    if (r.finAj && !(finOf(v, al.id) || {}).c) out.push({al, k:'info', txt:`${nm}: nota final alterada sem motivo escrito (vai para a ata).`});
  });
  return out;
}; }

/* 4. Relatório individual: comentário (e nota alterada) da aptidão física */
{ const _r = relHtml; relHtml = function (t, p, al) {
  let h = _r.apply(this, arguments); const x = apfOf(avalOf(t.id, p), al.id); if (!x || !x.c) return h;
  const i = h.indexOf('<h2>Classificação por domínio</h2>'); if (i < 0) return h; const j = h.indexOf('</table>', i); if (j < 0) return h;
  return h.slice(0, j + 8) + `<p class="rel-mc"><b>Aptidão física:</b> ${esc(x.c)}</p>` + h.slice(j + 8);
}; }

/* 6. Importar os tempos do corta-mato de um Excel (folhas com colunas Nome, Turma e Tempo, como a da escola).
   Junta pelo nome (e pela turma, quando há) às turmas deste caderno; os nomes do ficheiro não ficam guardados. */
const cmNorm = s => norm(String(s || '')).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const cmTurma = s => cmNorm(s).replace(/\bo\b|ano|\s/g, '');
function cmTempo(c) {
  if (c == null || c === '') return null;
  if (typeof c === 'number') return c > 0 && c < 1 ? Math.round(c * 86400 * 100) / 100 : c >= 60 && c < 3600 ? c : null;
  if (c instanceof Date) return c.getHours() * 3600 + c.getMinutes() * 60 + c.getSeconds() + c.getMilliseconds() / 1000;
  const x = String(c).trim().match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.,](\d+))?$/);   // 08:30.20, 0:08:30
  if (x) { const v = (+(x[1] || 0)) * 3600 + +x[2] * 60 + +x[3] + (x[4] ? +('0.' + x[4]) : 0); return v >= 60 && v < 3600 ? Math.round(v * 100) / 100 : null; }
  const v = mkLer(CM, String(c).trim()); return v == null || isNaN(v) ? null : v;
}
function cmLinhas(wb) {
  const out = [];
  wb.SheetNames.forEach(n => { const L = XLSX.utils.sheet_to_json(wb.Sheets[n], {header:1, defval:'', raw:true});
    const hi = L.findIndex(r => r.some(c => /^nome/i.test(String(c).trim())) && r.some(c => /^tempo/i.test(String(c).trim()))); if (hi < 0) return;
    const H = L[hi].map(c => String(c).trim().toLowerCase()), iN = H.findIndex(c => c.startsWith('nome')), iT = H.findIndex(c => c.startsWith('tempo')), iU = H.findIndex(c => c.startsWith('turma'));
    L.slice(hi + 1).forEach(r => { const s = cmTempo(r[iT]), nm = cmNorm(r[iN]); if (nm && s != null) out.push({nm, tu:iU >= 0 ? cmTurma(r[iU]) : '', s}); }); });
  return out;
}
function cmJuntar(linhas, p, gravar) {
  const res = {ok:0, turmas:{}, sem:0, dup:0};
  const porNome = new Map(); linhas.forEach(l => { const a = porNome.get(l.nm) || []; a.push(l); porNome.set(l.nm, a); });
  const usadas = new Set();
  Object.values(S.turmas).forEach(t => { const tt = cmTurma(t.nome), v = avalOf(t.id, p); let n = 0;
    alunosOf(t).forEach(al => { let c = porNome.get(cmNorm(al.nome)) || []; if (c.length > 1) c = c.filter(l => !l.tu || !tt || l.tu === tt || tt.endsWith(l.tu) || l.tu.endsWith(tt));
      if (c.length !== 1) { if (c.length > 1) res.dup++; return; }
      usadas.add(c[0]); n++; if (gravar) { const l = mkLista(v, al.id, CM); if (!l.includes(c[0].s)) mkGuardar(v, al.id, CM, l.concat(c[0].s)); } });
    if (n) { res.turmas[t.nome] = n; res.ok += n; if (gravar) touchAval(v); } });
  res.sem = linhas.length - usadas.size;
  return res;
}
const CMI = {linhas:null, file:''};
function sheetCmImport() {
  const r = CMI.linhas ? cmJuntar(CMI.linhas, UI.p, false) : null;
  const corpo = !r ? `<p class="hint">Escolha o Excel dos resultados do corta-mato. Cada folha deve ter as colunas <b>Nome</b> e <b>Tempo</b> (e, se houver, <b>Turma</b>). Os tempos juntam-se aos alunos das suas turmas pelo nome; os nomes do ficheiro não ficam guardados.</p>
      <button class="btn primary block" data-a="cm-imp-file">Escolher o ficheiro</button>`
    : `<p><b>${esc(CMI.file)}</b>: ${CMI.linhas.length} tempos no ficheiro.</p>
      ${r.ok ? `<table class="rel-t"><thead><tr><th class="l">Turma</th><th>Alunos encontrados</th></tr></thead><tbody>${Object.entries(r.turmas).map(([n, k]) => `<tr><td class="l">${esc(n)}</td><td>${k}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Nenhum aluno das suas turmas foi encontrado no ficheiro.</p>'}
      <p class="hint">${r.dup ? `${r.dup} ${r.dup === 1 ? 'nome aparece' : 'nomes aparecem'} mais de uma vez e não se ${r.dup === 1 ? 'junta' : 'juntam'}. ` : ''}Os tempos entram no Corta-mato do ${perLabel(UI.p)} (contam na Corrida de Resistência a partir deste período).</p>`;
  openSheet('Importar o corta-mato', corpo, r && r.ok ? `<button class="btn" data-a="cm-imp-file">Outro ficheiro</button><button class="btn primary" data-a="cm-imp-ok">Juntar ${r.ok} tempos</button>` : `<button class="btn" data-a="sh-close">Fechar</button>`);
}
Object.assign(A, {
  'cm-imp': () => { CMI.linhas = null; sheetCmImport(); },
  'cm-imp-file': () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.xlsx,.xls,.csv';
    i.onchange = async () => { const f = i.files && i.files[0]; if (!f) return;
      try { const wb = XLSX.read(await f.arrayBuffer(), {type:'array'}); CMI.linhas = cmLinhas(wb); CMI.file = f.name;
        if (!CMI.linhas.length) { toast('Não encontrei colunas Nome e Tempo neste ficheiro.', 'bad'); CMI.linhas = null; }
        sheetCmImport(); } catch (er) { toast('Não foi possível ler o ficheiro.', 'bad'); } };
    i.click(); },
  'cm-imp-ok': () => { if (!CMI.linhas) return; const r = cmJuntar(CMI.linhas, UI.p, true); CMI.linhas = null; closeSheet(); render(); toast(`${r.ok} tempos do corta-mato juntados.`); }
});
A['cm-imp-file'] = comExcel(A['cm-imp-file']);
