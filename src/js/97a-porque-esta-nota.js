/* ---------- explicar a nota e observar com equilíbrio ---------- */
// 1. «Porquê esta nota?»: de onde vem a média (domínios e pesos), que matéria puxa para baixo e o que falta para o nível
//    seguinte, com o efeito de subir cada matéria um nível (calculado numa cópia, sem mexer nos dados).
// 2. Observar hoje: em cada aula, os alunos que há mais tempo não são observados em cada matéria.
// 3. Nível pouco sustentado: um nível com menos de duas observações (em dias diferentes) fica assinalado.
// 4. Para subir: a frase do próximo desafio de cada matéria, escrita para o aluno.

const nf1 = n => n == null ? '—' : String(Math.round(n * 10) / 10).replace('.', ',');
// Próximo degrau: no secundário a nota inteira seguinte; no básico o nível seguinte (a nota arredonda: 13,5 já é 14).
function proxDegrau(t, fin1) {
  if (fin1 == null) return null;
  if (t.ciclo === 'S') { const alvo = Math.round(fin1) + 1; return alvo > 20 ? null : {alvo:alvo - 0.5, txt:'a nota ' + alvo}; }
  const lim = nivLim().find(x => x > Math.round(fin1)); if (lim == null) return null;
  return {alvo:lim - 0.5, txt:nivelLbl(t).toLowerCase() + ' ' + nivel(t, lim)};
}
// Quantos dias diferentes de observação sustentam o nível de uma matéria.
function obsDias(v, aid, m) { const ev = evMap(v, aid, m); return new Set(Object.values(ev).flat().map(x => x && x[0]).filter(Boolean)).size; }
const poucoSust = (v, aid, m) => { const x = lvOf(v, aid, m); return !!(x && !x.auto && !x.mk && obsDias(v, aid, m) < 2 && Object.keys(evMap(v, aid, m)).length); };
// Efeito na média de subir uma matéria um nível (numa cópia da avaliação; nada é gravado).
function efeitoSubir(t, p, al, m) {
  const id = t.id + '_' + p, orig = S.aval[id]; if (!orig) return null;
  const l = (lvOf(orig, al.id, m) || {}).l, i = LV.indexOf(l); if (i < 0 || i >= LV.length - 1) return null;
  const r0 = calc(t, p, al), antes = r0.FIN1, af0 = r0.AF, cp = clone(orig); cp.af = cp.af || {}; cp.af[al.id] = Object.assign({}, cp.af[al.id], {[m]:LV[i + 1]});
  if (cp.mn && cp.mn[al.id]) { cp.mn = clone(cp.mn); delete cp.mn[al.id][m]; }
  let r1 = null; S.aval[id] = cp; try { r1 = calc(t, p, al); } finally { S.aval[id] = orig; }
  if (antes != null && r1.FIN1 != null) return {de:l, para:LV[i + 1], mais:r1.FIN1 - antes, fica:r1.FIN1};
  return af0 != null && r1.AF != null ? {de:l, para:LV[i + 1], mais:r1.AF - af0, fica:r1.AF, soAF:true} : null;   // média incompleta: efeito na média das matérias
}
function sheetPorque(aid, p) {
  const t = turma(), al = (t.alunos || []).find(x => x.id === aid); if (!al) return; p = p || UI.p;
  const r = calc(t, p, al), R = REG[regAt(al, p)] || REG.Normal, v = avalOf(t.id, p);
  const dom = [[r.afOn, 'Matérias (atividades físicas)', r.AF, R.af], [r.apfOn, 'Aptidão física', r.APF, R.apf], [true, 'Conhecimentos', r.CON, R.con], [true, 'Atitudes e valores', r.AV, R.av]].filter(x => x[0] && x[3] > 0);
  let h = `<p class="small" style="margin:0">${esc(al.nome)} · ${esc(perLabel(p, true))} · ${esc(regAt(al, p))}</p>`;
  h += `<div class="card"><div class="tbl-wrap"><table class="small"><thead><tr><th class="l">Domínio</th><th>Nota</th><th>Peso</th><th>Conta</th></tr></thead><tbody>${dom.map(([, n, x, w]) => `<tr${x != null && x < 10 ? ' class="low"' : ''}><td class="l">${esc(n)}</td><td>${nf1(x)}</td><td>${Math.round(w * 100)}%</td><td>${x == null ? '<span class="muted">falta</span>' : nf1(x * w)}</td></tr>`).join('')}
    <tr><td class="l"><b>Média</b></td><td colspan="3"><b>${r.FIN == null ? 'Incompleta' : finDec(r) + ' → ' + r.FIN}</b>${nivel(t, r.FIN) != null ? ' · ' + esc(nivelLbl(t) + ' ' + nivel(t, r.FIN)) : ''}</td></tr></tbody></table></div>
    ${r.missing && r.missing.length ? `<p class="small bad" style="margin:6px 0 0">Falta: ${esc(r.missing.join(', '))}.</p>` : ''}${r.EST === 'Não apto' ? '<p class="small bad" style="margin:6px 0 0">Um domínio abaixo de 10 dá Não apto (no máximo 9).</p>' : ''}</div>`;
  const ms = Object.keys(r.notaM || {});
  if (r.afOn && ms.length) {
    const ef = ms.map(m => ({m, n:r.notaM[m], l:r.lv[m], e:efeitoSubir(t, p, al, m), fraco:poucoSust(v, al.id, m), d:desafioDe(t, p, al, m)})).sort((a, b) => a.n - b.n);
    const g = proxDegrau(t, r.FIN1);
    if (g && r.FIN1 != null) h += `<p style="margin:10px 0 4px"><b>Para chegar a ${esc(g.txt)} faltam ${nf1(Math.max(0, g.alvo - r.FIN1))} na média.</b></p>`;
    h += `<div class="list">${ef.map(x => `<div class="li"><span class="who col"><b>${esc(x.m)} · ${esc(x.l || '—')} (${nf1(x.n)})${x.fraco ? ' <span class="pill warn small">pouco sustentado</span>' : ''}</b>
      ${x.e ? `<span class="small">Subir para ${esc(x.e.para)}: ${x.e.mais >= 0 ? '+' : ''}${nf1(x.e.mais)} ${x.e.soAF ? 'na média das matérias' : 'na média'} (fica ${nf1(x.e.fica)})${g && !x.e.soAF && x.e.fica >= g.alvo ? ' · <b>chega a ' + esc(g.txt) + '</b>' : ''}</span>` : ''}
      ${x.d ? `<span class="small muted">Para subir: ${esc(encurta(x.d.txt, 180))}</span>` : ''}</span></div>`).join('')}</div>`;
    if (ef.some(x => x.fraco)) h += `<p class="hint">«Pouco sustentado»: o nível tem menos de duas observações em dias diferentes. Observe de novo antes do fecho.</p>`;
  }
  openSheet('Porquê esta nota?', h, `<button class="btn primary" data-a="sh-close">Fechar</button>`);
}
A['porque'] = el => sheetPorque(el.dataset.aid, +el.dataset.p || UI.p);

// Na grelha: a coluna Final tem o botão no editor.
{ const _ge = gEditor; gEditor = function () {
  const x = _ge.apply(this, arguments);
  try { if (SEL && SEL.k === 't:FIN' && SEL.aid) { const w = $('#ged .wrap'); if (w && !w.querySelector('[data-a="porque"]')) w.insertAdjacentHTML('beforeend', `<button class="btn sm" data-a="porque" data-aid="${esc(SEL.aid)}">Porquê esta nota?</button>`); } } catch (e) {}
  return x; }; }

// Nível pouco sustentado: um ponto na célula da grelha.
{ const _gs = gShow; gShow = function (c, col, al) {
  const s = _gs.apply(this, arguments);
  if (col.type === 'lvl' && col.m && !col.ind && s.txt && s.cls !== 'off' && poucoSust(c.v, al.id, col.m)) return Object.assign({}, s, {cls:s.cls + ' fraco'});
  return s; }; }

/* Observar hoje */
function observarHoje(t, a, n) {
  const p = periodOf(a.data), v = avalOf(t.id, p), out = [];
  (a.materias || []).forEach(m => {
    const als = alunosOf(t).filter(al => (REG[regAt(al, p)] || REG.Normal).af > 0 && !['F', 'D'].includes((a.presencas || {})[al.id]));
    const ult = al => Object.values(evMap(v, al.id, m)).flat().map(x => x && x[0]).filter(Boolean).sort().pop() || '';
    const xs = als.map(al => ({al, u:ult(al)})).sort((x, y) => x.u.localeCompare(y.u) || (+x.al.num || 99) - (+y.al.num || 99)).slice(0, n || 4);
    if (xs.length) out.push({m, xs});
  });
  return out;
}
function observarHojeHtml(t, a) {
  const L = observarHoje(t, a); if (!L.length) return '';
  return `<div class="card obs-hoje"><b>Observar hoje</b><p class="hint" style="margin:2px 0 6px">Os alunos observados há mais tempo em cada matéria.</p>${L.map(({m, xs}) => `<div class="small"><span class="muted">${esc(m)}:</span> ${xs.map(x => `<button class="chip" data-a="obs-hoje" data-aid="${esc(x.al.id)}" data-m="${esc(m)}" title="${esc(x.u ? 'Última observação: ' + fmtDate(x.u, {day:'numeric', month:'short'}) : 'Ainda sem observações')}">${esc(nome2(x.al.nome))}</button>`).join(' ')}</div>`).join('')}</div>`;
}
A['obs-hoje'] = el => { const t = turma(), a = UI.draft; if (!t || !a) return; sheetObs(a.data, a.materias); const O = UI.obs; O.m = el.dataset.m; O.modo = 'aluno'; O.aid = el.dataset.aid; obsRender(); };
