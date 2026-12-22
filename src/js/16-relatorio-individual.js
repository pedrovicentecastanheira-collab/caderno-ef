/* ---------- relatório individual (imprimir / PDF) ---------- */
// Relatório individual: o corpo (relCorpo) e depois os passos, por esta ordem. A ordem conta: as siglas passam a palavras
// antes de entrarem as linhas das notas ajustadas, das marcas e das fases (que já vêm escritas por extenso).
function relHtml(t, p, al) {
  let h = relRubricas(relCorpo(t, p, al), t, p, al);
  h = relParaPais(h, t);
  return relLinhasFases(relLinhasMarcas(relLinhasNotas(h, t, p, al), t, p, al), t, p, al);
}
function relCorpo(t, p, al) {
  const r = calc(t, p, al), v = avalOf(t.id, p), R = REG[regAt(al, p)] || REG.Normal, nv = nivel(t, r.FIN);
  const aul = aulasOf(t.id).filter(a => periodOf(a.data) === p).length;
  const ph = S.fotos[al.id] ? `<img src="${esc(S.fotos[al.id].d)}" alt="">` : `<span class="rph">${esc((al.nome || '?')[0])}</span>`;
  let h = `<section class="rel"><header class="rel-h"><div><div class="rel-k">Educação Física · Relatório de avaliação</div><div class="rel-s">${esc(CFG.escola || 'Escola')} · Ano letivo ${esc(CFG.ano)} · ${esc(perLabel(p, true))}</div></div><div class="rel-s">${esc(fmtDate(today(), {day:'numeric', month:'long', year:'numeric'}))}</div></header>
    <div class="rel-id">${ph}<div><h1>${esc(al.nome)}</h1><div class="rel-s">N.º ${esc(al.num ?? '—')} · Turma ${esc(t.nome)} · ${esc(CICLOS[t.ciclo])}${regAt(al, p) !== 'Normal' ? ' · ' + esc(regAt(al, p)) : ''}</div></div>
    <div class="rel-fin ${r.EST === 'Apto' ? 'ok' : r.EST === 'Não apto' ? 'bad' : ''}"><b>${r.FIN ?? '—'}</b><span>${nv != null ? esc(nivelLbl(t) + ' ' + nv) : 'Classificação'}</span><span>${esc(r.EST)}</span></div></div>`;
  h += `<h2>Classificação por domínio</h2><table class="rel-t"><thead><tr><th class="l">Domínio</th><th>Peso</th><th>Classificação (0–20)</th><th>Perfil dos Alunos</th></tr></thead><tbody>${[['Atividades físicas (matérias)', R.af, r.AF, r.afOn, 'af'], ['Aptidão física', R.apf, r.APF, r.apfOn, 'apf'], ['Conhecimentos', R.con, r.CON, true, 'con'], ['Atitudes e valores', R.av, r.AV, true, 'resp']].map(([n, w, x, on, k]) => `<tr><td class="l">${n}</td><td>${Math.round(w * 100)} %</td><td>${on ? (x == null ? '—' : nf(x)) : 'Não aplicável'}</td><td>${k === 'resp' ? paTags('resp') + paTags('emp') : paTags(k)}</td></tr>`).join('')}</tbody></table>`;
  { const keep = CHW; CHW = 640; h += `<h2>Retrato</h2>` + retrato(t, p, al) + `<h2>Comparação com a turma</h2>` + chCompare(compareRows(t, p, al)); CHW = keep; }
  const ae = aeOf(t, al, p);
  if (ae) h += `<h2>Aprendizagens Essenciais · ${ae.ano}.º ano</h2><table class="rel-t"><thead><tr><th class="l">Domínio</th><th class="l">Proficiente</th><th class="l">${esc(aeTop(ae.A))}</th><th>Situação</th></tr></thead><tbody><tr><td class="l"><b>Atividades físicas</b></td><td class="l">${esc(afTxt(ae.A.af.p))}</td><td class="l">${esc(afTxt(ae.A.af.e))}</td><td><b>${esc(aeLbl(ae, ae.af))}</b></td></tr><tr><td class="l"><b>Aptidão física</b></td><td class="l">ZS em 1 teste aeróbio e 2 neuromusculares</td><td class="l">ZS em 1 teste aeróbio e 4 neuromusculares</td><td><b>${esc(aeLbl(ae, ae.apf))}</b></td></tr><tr><td class="l"><b>Conhecimentos</b></td><td class="l">${AE_CON_P}</td><td class="l">${AE_CON_E}</td><td><b>${esc(aeLbl(ae, ae.con))}</b></td></tr></tbody></table><p class="rel-s">Matérias consideradas (melhores níveis do ano): ${ae.sel.length ? ae.sel.map(c => esc(c.m) + ' ' + c.l).join(' · ') : '—'}. Aptidão física: ${ae.aero ? 'vaivém na Zona Saudável' : 'vaivém fora da Zona Saudável ou sem registo'}; ${ae.neuro} ${ae.neuro === 1 ? 'teste neuromuscular' : 'testes neuromusculares'} na Zona Saudável. Fonte: Aprendizagens Essenciais de Educação Física (DGE, março de 2026).</p>`;
  const lv = Object.entries(r.lv);
  if (r.afOn) h += `<h2>Matérias: o que domina e onde melhorar</h2>` + (lv.length ? lv.map(([m, l]) => `<div class="rel-m"><div class="rel-mh"><b>${esc(m)}</b><span class="rel-sc">${LV.map(x => `<i class="${x === l ? 'on' : ''}">${x}</i>`).join('')}</span><span>${esc(LVN[l])}</span></div><div class="dom">${lvSummary(t.ciclo, m, l, tksOf(v, al.id, m)) || 'Sem descritivo neste ciclo.'}</div></div>`).join('') : '<p class="rel-s">Sem matérias avaliadas neste período.</p>');
  if (r.apfOn) { const fv = (v.fit || {})[al.id] || {}; h += `<h2>Aptidão física (FITescola)</h2><table class="rel-t"><thead><tr><th class="l">Teste</th><th>Resultado</th><th>Zona</th><th>Zona Saudável</th></tr></thead><tbody>${FIT.map(f => { const z = r.zones[f.k], ref = f.bool ? null : fitRef(f.k, al.sexo, r.age), val = fv[f.k]; if (z == null && (val == null || val === '')) return ''; return `<tr><td class="l">${esc(f.n)}</td><td>${esc(fitTxt(f, fv))}</td><td>${z != null ? esc(ZN[z]) : '—'}</td><td>${ref ? (f.dir > 0 ? '≥ ' : '≤ ') + String(ref.zs).replace('.', ',') : f.bool ? 'Sim' : '—'}</td></tr>`; }).join('') || '<tr><td class="l" colspan="4">Sem testes registados.</td></tr>'}</tbody></table>`; }
  h += `<h2>Atitudes e valores</h2><table class="rel-t"><tbody>${Object.keys(AVW).map(k => `<tr><td class="l" style="width:28%"><b>${esc(AVN[k])}</b></td><td class="l">${r.ix[k] != null ? esc(AVD[k][r.ix[k]]) : '—'}</td></tr>`).join('')}</tbody></table>`;
  if (r.apfOn) { const fe = chFitEvo(t, al, 300); if (fe && CFG.per.slice(0, CFG.nper).some((_, i) => i + 1 < p)) h += `<h2>Aptidão física ao longo do ano</h2>` + fe; }
  h += `<h2>Assiduidade</h2><div class="rel-as">${[['Aulas', aul], ['Faltas', r.c.F], ['Atrasos', r.c.A], ['Sem material', r.c.M], ['Dispensas da prática', r.c.D]].map(([n, x]) => `<div><b>${x}</b><span>${n}</span></div>`).join('')}</div>`;
  const ps = CFG.per.slice(0, CFG.nper).map((_, i) => i + 1).filter(i => i <= p);
  if (ps.length > 1) { const cs = ps.map(i => calc(t, i, al)); CHW = 640; h += `<h2>Evolução</h2>` + chLine(ps.map(i => perLabel(i)), [{name:'Final', color:'var(--v1)', vals:cs.map(c => c.FIN)}, {name:'Matérias', color:'var(--v2)', vals:cs.map(c => c.AF)}, {name:'Apt. física', color:'var(--v3)', vals:cs.map(c => c.APF)}, {name:'Atitudes', color:'var(--v7)', vals:cs.map(c => c.AV)}], {h:170, label:'Evolução por período'}); CHW = null; }
  { const ac = autoCompare(t, p, al); if (ac) h += `<h2>Autoavaliação</h2>` + ac; }
  { const ds = Object.keys(r.lv).map(m => ({m, d:desafioPlus(t, p, al, m)})).filter(x => x.d);
    if (ds.length) h += `<h2>Próximos passos</h2><table class="rel-t"><tbody>${ds.map(x => `<tr><td class="l" style="width:24%"><b>${esc(x.m)}</b></td><td class="l">${desafioBloco(x.d, true)}</td></tr>`).join('')}</tbody></table>`;
    const pp = papeisDe(t, p, al.id); if (Object.keys(pp).length) h += `<h2>Papéis desempenhados nas aulas</h2><p class="rel-p">${esc(papeisTxt(pp))}.</p>`;
    const pf = pfitHtml(t, al, true); if (pf) h += `<h2>Aptidão física: plano individual</h2>` + pf;
    const M = medOf(al), ms = [...M.u, ...M.s, ...M.a]; if (ms.length || M.obs) h += `<h2>Medidas de suporte à aprendizagem</h2><p class="rel-p">${esc(ms.join('; '))}${M.obs ? (ms.length ? '. ' : '') + esc(M.obs) : ''}.</p>`; }
  h += `<h2>Observações</h2><div class="rel-obs">${(v.obs || {})[al.id] ? esc(v.obs[al.id]).replace(/\n/g, '<br>') : '&nbsp;'}</div>
    <div class="rel-sig"><div><span>O professor${CFG.prof ? ': ' + esc(CFG.prof) : ''}</span></div><div><span>Tomei conhecimento (Encarregado de Educação)</span></div></div></section>`;
  return h;
}
function printRel(t, p, list) {
  $('#print').innerHTML = `<div class="pbar noprint"><b>${list.length === 1 ? esc(list[0].nome) : list.length + ' relatórios'}</b><span class="sp"></span><button class="btn primary" data-a="print-go">${Store.mode === 'cloud' ? 'Descarregar para imprimir' : 'Imprimir / Guardar PDF'}</button><button class="btn" data-a="print-close">Fechar</button></div>` + list.map(al => relHtml(t, p, al)).join('');
  document.body.classList.add('printing'); window.scrollTo(0, 0);
}

