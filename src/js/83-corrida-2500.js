/* ---------- Corrida de Resistência: 2500 m avaliados pelo tempo ---------- */
// O professor escreve o tempo de cada aluno (mm:ss) em Avaliar › Notas › Corrida de Resistência; a nota da matéria sai
// do tempo, por uma reta entre dois pontos por sexo: o tempo que vale 20 e o tempo que vale 10 (editáveis; limitada a 0–20).
// Fica em v.t25[aid] = segundos. Uma nota escrita à mão na mesma matéria continua a mandar.
const T25_0 = {M:[570, 840], F:[660, 990]};
const t25Cfg = () => (CFG && CFG.t25) || T25_0;
const t25Fmt = s => s == null ? '' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
function t25Ler(x) {
  const s = String(x || '').trim().replace(/[.,'’h ]+/g, ':').replace(/:+$/, ''); if (!s) return null;
  const m = s.match(/^(\d{1,2}):(\d{1,2})$/); if (m) { const ss = +m[2]; return ss < 60 ? +m[1] * 60 + ss : NaN; }
  return /^\d{1,2}$/.test(s) ? +s * 60 : NaN;
}
function t25Nota(seg, sexo) {
  if (seg == null) return null; const [a, b] = t25Cfg()[sexo === 'F' ? 'F' : 'M'];
  if (!(b > a)) return null;
  return Math.round(Math.max(0, Math.min(20, 10 + 10 * (b - seg) / (b - a))) * 10) / 10;
}
const t25Of = (v, aid) => ((v && v.t25) || {})[aid] ?? null;

{ const _c = calc; calc = function (t, p, al) {
  const r = _c.apply(this, arguments), v = avalOf(t.id, p), seg = t25Of(v, al.id);
  if (seg == null || !r.afOn || mnNota(mnOf(v, al.id, ATL_RES)) != null) return r;
  r.t25 = seg; r.notaM[ATL_RES] = t25Nota(seg, al.sexo);
  return mnRefaz(r, al, p);
}; }

// Na folha das notas, a Corrida de Resistência pede o tempo de cada aluno.
{ const _s = sheetNotasMat; sheetNotasMat = function () {
  _s.apply(this, arguments); if (MN.m !== ATL_RES) return;
  const t = turma(), v = avalOf(t.id, UI.p), c = t25Cfg(), b = $('#sheet .sh-b'); if (!b) return;
  const hint = b.querySelector('.hint');
  const cfg = `<details class="t25-cfg card"><summary>Tabela do tempo (2500 m)</summary><p class="hint" style="margin:4px 0">Tempo que vale 20 e tempo que vale 10; os outros tempos ficam entre eles (limitados a 0–20).</p>
    ${[['M', 'Rapazes'], ['F', 'Raparigas']].map(([s, n]) => `<div class="t25-l"><b>${n}</b><label>20 val. <input type="text" inputmode="numeric" data-in="t25c" data-s="${s}" data-k="0" value="${t25Fmt(c[s][0])}" aria-label="${n}: tempo que vale 20"></label><label>10 val. <input type="text" inputmode="numeric" data-in="t25c" data-s="${s}" data-k="1" value="${t25Fmt(c[s][1])}" aria-label="${n}: tempo que vale 10"></label></div>`).join('')}
    ${CFG.t25 ? '<button class="link" data-a="t25-repor">Repor a tabela sugerida</button>' : ''}</details>`;
  if (hint) { hint.textContent = 'Escreva o tempo de cada aluno nos 2500 m (ex.: 12:35). A nota sai do tempo; uma nota escrita à mão manda sobre ela.'; hint.insertAdjacentHTML('afterend', cfg); }
  b.querySelectorAll('.mn-r').forEach(row => { const inp = row.querySelector('[data-in="mn-n"]'); if (!inp) return;
    const aid = inp.dataset.aid, al = alunosOf(t).find(a => a.id === aid), seg = t25Of(v, aid), n = t25Nota(seg, al && al.sexo);
    if (n != null) { inp.placeholder = String(n).replace('.', ','); const lv = row.querySelector('.mn-lv'); if (lv) lv.innerHTML = `<span class="tag">${t25Fmt(seg)}</span> ${String(n).replace('.', ',')} val.`; }
    inp.closest('.mn-nl').insertAdjacentHTML('beforebegin', `<label class="mn-nl"><span>Tempo</span><input type="text" inputmode="decimal" class="mn-n" data-in="t25" data-aid="${esc(aid)}" value="${t25Fmt(seg)}" placeholder="mm:ss" aria-label="Tempo de ${esc(al ? al.nome : '')} nos 2500 m"></label>`); });
}; }
document.addEventListener('change', e => {
  const el = e.target, k = el.dataset && el.dataset.in; if (k !== 't25' && k !== 't25c') return;
  const raw = t25Ler(el.value);
  if (Number.isNaN(raw) || (raw != null && (raw < 60 || raw > 3600))) { toast('Escreva o tempo em minutos e segundos, por exemplo 12:35.', 'bad'); return; }
  if (k === 't25c') { if (raw == null) return; const c = clone(t25Cfg()); c[el.dataset.s][+el.dataset.k] = raw;
    if (!(c[el.dataset.s][1] > c[el.dataset.s][0])) { toast('O tempo que vale 10 tem de ser maior do que o que vale 20.', 'bad'); return; }
    CFG.t25 = c; Store.save('cfg', CFG); sheetNotasMat(); render(); toast('Tabela do tempo guardada.'); return; }
  const t = turma(), v = avalOf(t.id, UI.p), aid = el.dataset.aid; v.t25 = v.t25 || {};
  if (raw == null) delete v.t25[aid]; else v.t25[aid] = raw;
  touchAval(v); const al = alunosOf(t).find(a => a.id === aid);
  toast(raw == null ? 'Tempo apagado.' : `${t25Fmt(raw)} nos 2500 m: ${String(t25Nota(raw, al && al.sexo)).replace('.', ',')} valores.`);
  const b = $('#sheet .sh-b'), y = b ? b.scrollTop : 0; sheetNotasMat(); const b2 = $('#sheet .sh-b'); if (b2) b2.scrollTop = y; render();
});
Object.assign(A, { 't25-repor': () => { delete CFG.t25; Store.save('cfg', CFG); sheetNotasMat(); render(); toast('Tabela sugerida reposta.'); } });

// No relatório individual, o tempo aparece junto da Corrida de Resistência.
{ const _rh = relHtml; relHtml = function (t, p, al) {
  let h = _rh.apply(this, arguments); const seg = t25Of(avalOf(t.id, p), al.id); if (seg == null) return h;
  const i = h.indexOf(`<div class="rel-mh"><b>${esc(ATL_RES)}</b>`); if (i < 0) return h; const j = h.indexOf('</div>', i); if (j < 0) return h;
  return h.slice(0, j + 6) + `<p class="rel-mc">2500 m em ${t25Fmt(seg)} (${String(t25Nota(seg, al.sexo)).replace('.', ',')} valores)</p>` + h.slice(j + 6);
}; }
