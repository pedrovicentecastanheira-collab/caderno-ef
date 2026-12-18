/* ---------- relatórios num toque: resumo para a ata, evolução inicial → atual, comentários da pauta ---------- */
const listaPT = xs => xs.length > 1 ? xs.slice(0, -1).join(', ') + ' e ' + xs[xs.length - 1] : (xs[0] || '');
async function copiarTxt(txt, ok) { try { await navigator.clipboard.writeText(txt); toast(ok); } catch (e) { const ta = $('#sh-txt'); if (ta) { ta.select(); toast('Selecionado: copie com Ctrl+C ou «Copiar».'); } } }

/* 10. Resumo para o conselho de turma (texto para colar na ata) */
function ataTexto(t, p) {
  const rows = alunosOf(t).map(al => ({al, r:calc(t, p, al)})), fins = rows.map(x => x.r.FIN).filter(x => x != null);
  const med = fins.length ? (fins.reduce((a, b) => a + b, 0) / fins.length).toFixed(1).replace('.', ',') : '—';
  const risco = rows.filter(x => x.r.EST === 'Não apto' || x.r.c.F >= 3), dest = rows.filter(x => x.r.FIN != null && x.r.FIN >= 17);
  const L = [`${t.nome} · Educação Física · ${perLabel(p)}`, `${rows.length} alunos · ${rows.filter(x => x.r.EST === 'Apto').length} aptos · ${rows.filter(x => x.r.EST === 'Não apto').length} não aptos · média ${med}`, ''];
  L.push('Alunos em risco: ' + (risco.length ? risco.map(x => `${x.al.nome} (${[x.r.EST === 'Não apto' ? 'não apto' : '', x.r.c.F >= 3 ? x.r.c.F + ' faltas' : ''].filter(Boolean).join(', ')})`).join('; ') : 'nenhum') + '.');
  L.push('Destaques: ' + (dest.length ? listaPT(dest.map(x => x.al.nome)) : 'nenhum') + '.', '');
  rows.forEach(({al, r}) => { const v = avalOf(t.id, p), obs = ((v.obs || {})[al.id] || '').trim() || obsAuto(t, p, al), n = nivel(t, r.FIN);
    L.push(`${al.num || ''}${al.num ? '. ' : ''}${al.nome} — ${n != null ? n : r.FIN != null ? Math.round(r.FIN) : 'por avaliar'}. ${obs}`); });
  return L.join('\n');
}
function sheetAta() {
  const t = turma(), txt = ataTexto(t, UI.p);
  openSheet('Resumo para a ata', `<div class="form"><textarea id="sh-txt" class="ata-txt" rows="14" aria-label="Resumo">${esc(txt)}</textarea></div>`, `<button class="btn primary" data-a="ata-copy">Copiar</button>`);
}

/* 12. Comentários da pauta: uma frase por aluno, sugerida e editável */
function sheetComentarios() {
  const t = turma(), v = avalOf(t.id, UI.p);
  const body = `<div class="form"><p class="hint" style="margin:0">Sugeridos a partir dos níveis, faltas e atitudes. Pode editar; fica guardado no relatório do aluno.</p>
    <div class="list com-l">${alunosOf(t).map(al => { const own = ((v.obs || {})[al.id] || '').trim(); return `<div class="com-r"><div class="com-h">${avatar(al, 'sm')}<b>${esc(al.nome)}</b>${own ? '' : '<span class="tag">sugerido</span>'}</div>
      <textarea data-in="com-txt" data-id="${esc(al.id)}" rows="3" aria-label="Comentário de ${esc(al.nome)}">${esc(own || obsAuto(t, UI.p, al))}</textarea></div>`; }).join('')}</div></div>`;
  openSheet('Comentários da pauta', body, `<button class="btn" data-a="com-copy">Copiar todos</button><button class="btn primary" data-a="com-gravar">Guardar todos</button>`);
}
function comGravar(soEditados) {
  const t = turma(), v = avalOf(t.id, UI.p); v.obs = v.obs || {}; let n = 0;
  document.querySelectorAll('[data-in="com-txt"]').forEach(ta => { if (soEditados && !ta.dataset.mexeu) return; const x = ta.value.trim(); if (x) { if (v.obs[ta.dataset.id] !== x) { v.obs[ta.dataset.id] = x; n++; } } else if (v.obs[ta.dataset.id]) { delete v.obs[ta.dataset.id]; n++; } });
  if (n) touchAval(v); return n;
}
document.addEventListener('input', e => { const el = e.target; if (el.dataset && el.dataset.in === 'com-txt') el.dataset.mexeu = '1'; });
document.addEventListener('change', e => { const el = e.target; if (el.dataset && el.dataset.in === 'com-txt') comGravar(true); });

/* 11. Evolução: avaliação inicial → nível atual, por matéria (turma) e por aluno */
function evolDados(t) {
  const ai = aiOf(t), als = alunosOf(t), ps = []; for (let p = 1; p <= CFG.nper; p++) ps.push(p);
  const atual = (aid, m) => { for (const p of ps.slice().reverse()) { const x = lvOf(avalOf(t.id, p), aid, m); if (x && x.l) return x.l; } return null; };
  const mats = (ai.mats || []).map(m => { const pares = als.map(al => ({al, a:aiLv(t, al.id, m), b:atual(al.id, m)})).filter(x => x.a && x.b && LVI(x.a) >= 0 && LVI(x.b) >= 0);
    const avg = k => pares.length ? pares.reduce((s, x) => s + LVI(x[k]), 0) / pares.length : null;
    return {m, n:pares.length, a:avg('a'), b:avg('b'), sub:pares.filter(x => LVI(x.b) > LVI(x.a)).length, pares}; }).filter(x => x.n);
  return mats;
}
function vEvolTurma(t) {
  const ds = evolDados(t); if (!ds.length) return '';
  const W = 320, lh = 30, H = ds.length * lh + 28, x = i => 96 + (i / 6) * (W - 110);
  const svg = `<svg class="evo-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Nível médio na avaliação inicial e agora, por matéria">
    ${LV.map((l, i) => `<text x="${x(i)}" y="12" text-anchor="middle" class="evo-ax">${l}</text><line x1="${x(i)}" x2="${x(i)}" y1="18" y2="${H - 4}" class="evo-g"/>`).join('')}
    ${ds.map((d, j) => { const y = 34 + j * lh; return `<text x="0" y="${y + 4}" class="evo-m">${esc(d.m.length > 14 ? d.m.slice(0, 13) + '…' : d.m)}</text>
      <line x1="${x(d.a)}" x2="${x(d.b)}" y1="${y}" y2="${y}" class="evo-l${d.b >= d.a ? ' up' : ' down'}"/><circle cx="${x(d.a)}" cy="${y}" r="5" class="evo-a"/><circle cx="${x(d.b)}" cy="${y}" r="6" class="evo-b"/>`; }).join('')}</svg>`;
  return `<div class="sec-h"><h2>Evolução desde a avaliação inicial</h2></div><div class="card evo">
    <div class="evo-leg small"><span><i class="evo-a"></i>Inicial</span><span><i class="evo-b"></i>Agora</span></div>${svg}
    <p class="small muted" style="margin:6px 0 0">${ds.map(d => `${esc(d.m)}: ${d.sub} de ${d.n} subiram`).join(' · ')}</p></div>`;
}
function vEvolAluno(t, al) {
  const ds = evolDados(t).map(d => ({m:d.m, x:d.pares.find(p => p.al.id === al.id)})).filter(d => d.x); if (!ds.length) return '';
  return `<div class="card evo-al"><b>Desde a avaliação inicial</b><div class="evo-chips">${ds.map(({m, x}) => { const s = LVI(x.b) - LVI(x.a); return `<span class="evo-c ${s > 0 ? 'up' : s < 0 ? 'down' : 'eq'}"><b>${esc(m)}</b> ${x.a} → ${x.b}${s > 0 ? ' ↑' : s < 0 ? ' ↓' : ''}</span>`; }).join('')}</div></div>`;
}
{ const _g = vGraficos; vGraficos = function (t) { return vEvolTurma(t) + _g(t); }; }
{ const _ap = vAlunoPage; vAlunoPage = function (t, al, split) { const h = _ap(t, al, split); if ((UI.atab || 'resumo') !== 'resumo') return h; const e = vEvolAluno(t, al); if (!e) return h; const i = h.lastIndexOf('</div>'); return h.slice(0, i) + e + h.slice(i); }; }

/* entradas: Documentos e barra da pauta */
{ const _vd = vDocs; vDocs = function (t) { return _vd(t).replace('<div class="docs">', `<div class="docs"><button class="card doc" data-a="ata-open"><b>Resumo para a ata</b><span class="hint">Alunos em risco, destaques e uma frase por aluno, pronto a colar.</span></button><button class="card doc" data-a="com-open"><b>Comentários da pauta</b><span class="hint">Uma frase por aluno, sugerida e editável.</span></button>`); }; }
Object.assign(A, {
  'ata-open': () => sheetAta(),
  'ata-copy': () => copiarTxt($('#sh-txt').value, 'Resumo copiado: cole na ata.'),
  'com-open': () => sheetComentarios(),
  'com-gravar': () => { const n = comGravar(false); closeSheet(); render(); toast(n ? `Comentários guardados (${n}).` : 'Nada para guardar.'); },
  'com-copy': () => { const t = turma(); copiarTxt([...document.querySelectorAll('[data-in="com-txt"]')].map(ta => { const al = alunosOf(t).find(x => x.id === ta.dataset.id); return `${al ? al.nome : ''}: ${ta.value.trim()}`; }).join('\n'), 'Comentários copiados.'); }
});
