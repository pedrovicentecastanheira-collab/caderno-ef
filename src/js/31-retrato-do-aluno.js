/* ---------- retrato do aluno ---------- */
// Retrato por domínio (ou por matéria): uma barra por eixo (aluno, de 0 a 20) com a média da turma marcada por um traço.
// Mais fácil de ler do que o radar, sobretudo com poucos valores; o nome ficou chRadar porque é usado noutros sítios.
function chRadar(axes, o = {}) {
  const f = x => x == null ? '—' : String(Math.round(x * 10) / 10).replace('.', ',');
  return `<div class="rb" role="img" aria-label="${esc(o.label || 'Retrato do aluno por domínio')}">${axes.map(x => { const v = x.v == null ? 0 : Math.max(0, Math.min(20, x.v)), m = x.m == null ? null : Math.max(0, Math.min(20, x.m));
    return `<div class="rb-r" data-tip="${esc(`${x.label}: aluno ${f(x.v)}, turma ${f(x.m)}`)}"><span class="rb-l">${esc(x.label)}</span><span class="rb-t"><i class="rb-v${x.v != null && x.v < 10 ? ' low' : ''}" style="width:${v / 20 * 100}%"></i>${m != null ? `<i class="rb-m" style="left:${m / 20 * 100}%"></i>` : ''}<i class="rb-10"></i></span><b class="rb-n num-t">${f(x.v)}</b></div>`; }).join('')}</div>
    <div class="vleg"><span><i style="background:var(--accent)"></i>Aluno (0 a 20)</span><span><i class="rb-mk"></i>Média da turma</span><span><i class="rb-mk dz"></i>10</span></div>`;
}
// Barras de competências dominadas por matéria.
function compBars(t, p, al) {
  const v = avalOf(t.id, p), r = calc(t, p, al), ms = Object.keys(r.lv);
  const rows = ms.map(m => { const x = compSplit(t.ciclo, m, r.lv[m], tksOf(v, al.id, m)), tot = compsOf(t.ciclo, m).length; return {m, l:r.lv[m], d:x ? x.dom.length : null, tot}; });
  if (!rows.length) return '<p class="hint">Sem matérias avaliadas neste período.</p>';
  return `<div class="cbars">${rows.map(x => { const b = LVB.findIndex(z => z.ls.includes(x.l)) + 1, pc = x.tot ? Math.round(x.d / x.tot * 100) : 0; return `<div class="cbar"><div class="cb-h"><b>${esc(x.m)}</b><span class="muted small">${esc(x.l)} · ${x.tot ? `${x.d} de ${x.tot} competências` : 'sem descritivo'}</span></div><span class="cb-b" role="img" aria-label="${esc(x.m)}: ${x.d ?? 0} de ${x.tot} competências"><i style="width:${pc}%;background:var(--lv${b || 1})"></i></span></div>`; }).join('')}</div>`;
}
function retrato(t, p, al) {
  const rows = compareRows(t, p, al).filter(x => x.label !== 'Final');
  return `<div class="retrato"><div>${chRadar(rows.map(x => ({label:x.label, v:x.v, m:x.m})), {w:330})}</div><div><div class="small" style="font-weight:600;margin-bottom:6px">Competências dominadas por matéria</div>${compBars(t, p, al)}</div></div>`;
}

