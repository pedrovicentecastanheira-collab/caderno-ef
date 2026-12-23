/* ---------- No pavilhão e na agenda: rotação de estações, material, aula para substituto, calendário, empenhamento e marcas ---------- */

/* 1. Rotação de estações (Projetar › Rotação): muda sozinha de estação, com apito, ao fim do tempo de cada uma. */
const ROT = {i:0, rest:null, run:false, t0:0, tm:null, cada:0};
function rotEstacoes() { const t = turma(), a = t && aulasOf(t.id).filter(x => x.data === today()).pop(); return ((a && a.plano && a.plano.pf) || []).filter(x => (x.nome || '').trim()); }
const rotDur = x => (ROT.cada || +x.min || 5) * 60;
const rotRest = () => ROT.run ? Math.max(0, ROT.rest - (Date.now() - ROT.t0) / 1000) : ROT.rest;
function rotHtml() {
  const xs = rotEstacoes(); if (!xs.length) return `<p class="pj-vazio">A aula de hoje ainda não tem exercícios no plano. Prepare-o em Turma › Aulas.</p>`;
  if (ROT.i >= xs.length) ROT.i = 0; const x = xs[ROT.i], nx = xs[(ROT.i + 1) % xs.length]; if (ROT.rest == null) ROT.rest = rotDur(x);
  const r = Math.ceil(rotRest());
  return `<div class="pj-rot"><div class="pj-rot-k">Estação ${ROT.i + 1} de ${xs.length}</div><h2>${esc(x.nome)}</h2>${x.crit ? `<p class="pj-rot-c">${esc(x.crit)}</p>` : ''}
    <div class="pj-num num-t" id="rot-num">${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}</div>
    <p class="pj-rot-n">A seguir: <b>${esc(nx.nome)}</b></p>
    <div class="btn-row pj-ctl">${[[0, 'Tempo do plano'], [3, '3 min'], [5, '5 min'], [8, '8 min']].map(([m, n]) => `<button class="btn${ROT.cada === m ? ' primary' : ''}" data-a="rot-cada" data-m="${m}">${n}</button>`).join('')}</div>
    <div class="btn-row pj-ctl"><button class="btn primary big" data-a="rot-go">${ROT.run ? 'Pausa' : 'Começar'}</button><button class="btn big" data-a="rot-salta">Rodar já</button></div></div>`;
}
function rotTick() { clearInterval(ROT.tm); if (!ROT.run) return;
  ROT.tm = setInterval(() => { const n = $('#rot-num'); if (!n || PROJ.sec !== 'rot') { clearInterval(ROT.tm); ROT.run = false; return; } const r = rotRest();
    if (r <= 0) { apito(); rotRodar(); return; } const s = Math.ceil(r); n.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, 250); }
function rotRodar() { const xs = rotEstacoes(); if (!xs.length) return; ROT.i = (ROT.i + 1) % xs.length; ROT.rest = rotDur(xs[ROT.i]); ROT.t0 = Date.now(); projRender(); if (ROT.run) rotTick(); }
Object.assign(A, {
  'rot-go': () => { if (ROT.run) { ROT.rest = rotRest(); ROT.run = false; } else { ROT.t0 = Date.now(); ROT.run = true; } projRender(); rotTick(); },
  'rot-salta': () => rotRodar(),
  'rot-cada': el => { ROT.cada = +el.dataset.m; const xs = rotEstacoes(); if (xs.length) ROT.rest = rotDur(xs[ROT.i % xs.length]); ROT.t0 = Date.now(); projRender(); }
});

/* 3. Material da aula: sugestões pelas matérias; aparece no modo aula e na página do substituto. */
const MATSUG = {
  'Voleibol':['bolas de voleibol', 'rede e postes', 'cones'], 'Basquetebol':['bolas de basquetebol', 'coletes', 'cones'], 'Andebol':['bolas de andebol', 'coletes', 'balizas'],
  'Futebol':['bolas de futebol', 'coletes', 'balizas pequenas', 'cones'], 'Badminton':['raquetes', 'volantes', 'rede'], 'Ginástica de Solo':['colchões', 'plano inclinado'],
  'Ginástica de Aparelhos':['colchões', 'minitrampolim', 'plinto', 'reuther'], 'Ginástica Acrobática':['colchões'], 'Atletismo':['cones', 'cronómetro', 'fita métrica'],
  [ATL_RES]:['cones', 'cronómetro', 'apito'], [ATL_VEL]:['cones', 'cronómetro', 'blocos de partida'], [ATL_ALT]:['fasquia', 'postes de salto', 'colchão de quedas'],
  'Corfebol':['bolas de corfebol', 'cestos', 'coletes'], 'Ténis de Mesa':['mesas', 'raquetes', 'bolas'], 'Judo':['tatami']
};
function matSug(a) { const ja = (a.plano && a.plano.mat || '').toLowerCase(); return [...new Set((a.materias || []).flatMap(m => MATSUG[m] || []))].filter(x => !ja.includes(x)); }
A['pa-mat'] = el => { const P = paOf(UI.draft); P.mat = ((P.mat || '').trim() ? P.mat.trim().replace(/[,;.]?$/, ', ') : '') + el.dataset.t; paRefresh(); };

/* 4. Aula para um substituto: plano, material, turma com espaço para presenças, saúde e dispensas. */
function substHtml(t, a) {
  const P = a.plano || {}, als = alunosOf(t), sg = als.filter(al => (al.saude || '').trim()), dp = als.map(al => ({al, d:dispOn(al, a.data)})).filter(x => x.d && x.d.tipo !== 'Apenas registo');
  const hora = ((t.horario || []).find(h => +h.d === new Date(a.data + 'T12:00:00').getDay()) || {}).h, es = espOf(t, a.data);
  return `<section class="rel subst">${docHead('Aula para o professor substituto', `Turma ${t.nome} · ${fmtDate(a.data, {weekday:'long', day:'numeric', month:'long'})}${hora ? ' · ' + hora : ''}`)}
    ${es ? `<p><b>Espaço:</b> ${esc(es)}</p>` : ''}<p><b>Matérias:</b> ${esc((a.materias || []).join(', ') || '—')}</p>
    ${P.mat ? `<p><b>Material:</b> ${esc(P.mat)}</p>` : ''}
    ${sg.length || dp.length ? `<h2>Atenção</h2><ul>${sg.map(al => `<li><b>${esc(al.nome)}:</b> ${esc(al.saude)}</li>`).join('')}${dp.map(x => `<li><b>${esc(x.al.nome)}:</b> ${esc(x.d.tipo)}${x.d.motivo ? ' (' + esc(x.d.motivo) + ')' : ''}</li>`).join('')}</ul>` : ''}
    <h2>Plano</h2>${P.aq && P.aq.txt ? `<p><b>Aquecimento (${P.aq.min} min):</b> ${esc(P.aq.txt)}</p>` : ''}
    ${(P.pf || []).length ? `<ol>${P.pf.map(x => `<li><b>${esc(x.nome)}</b> (${x.min} min)${x.crit ? ' — ' + esc(x.crit) : ''}</li>`).join('')}</ol>` : '<p>Sem plano registado: aula de prática livre da matéria, com aquecimento e jogo.</p>'}
    ${P.rc && P.rc.txt ? `<p><b>Retorno à calma (${P.rc.min} min):</b> ${esc(P.rc.txt)}</p>` : ''}
    <h2>Turma (marque as faltas)</h2><table class="rel-t"><thead><tr><th>N.º</th><th class="l">Nome</th><th>Falta</th><th class="l">Observações</th></tr></thead><tbody>${als.map(al => `<tr><td>${esc(al.num ?? '')}</td><td class="l">${esc(al.nome)}</td><td>☐</td><td></td></tr>`).join('')}</tbody></table>
    <p class="rel-s" style="margin-top:12px">Professor da turma: ${esc(CFG.prof || '—')}. Deixe esta folha na sala de EF no fim da aula.</p></section>`;
}
A['ma-subst'] = () => { const t = turma(), a = S.aulas[UI.maula]; if (!t || !a) return; printDoc('Aula para o substituto · ' + t.nome, substHtml(t, a)); };

/* 6. Aulas no calendário do telemóvel: ficheiro .ics com todas as aulas do ano (já sem feriados e interrupções). */
function icsTexto() {
  const ts = Object.values(S.turmas).filter(t => (t.horario || []).length), pad2 = n => String(n).padStart(2, '0'), agora = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const lin = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Caderno EF//PT', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Educação Física'];
  const fx = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  ts.forEach(t => { for (let p = 1; p <= CFG.nper; p++) slotsReais(t, p).forEach(s => {
    const [hh, mm] = s.h.split(':').map(Number), fim = hh * 60 + mm + (+t.dur || 50), d = s.d.replace(/-/g, ''), es = espOf(t, s.d);
    lin.push('BEGIN:VEVENT', `UID:${t.id}-${d}-${s.h.replace(':', '')}@caderno-ef`, `DTSTAMP:${agora}`, `DTSTART:${d}T${pad2(hh)}${pad2(mm)}00`, `DTEND:${d}T${pad2(Math.floor(fim / 60))}${pad2(fim % 60)}00`,
      `SUMMARY:${fx('EF · ' + t.nome)}`, ...(es ? [`LOCATION:${fx(es)}`] : []), 'END:VEVENT'); }); });
  lin.push('END:VCALENDAR'); return lin.join('\r\n');
}
const icsCard = () => `<div class="sec-h"><h2>Aulas no calendário</h2></div><div class="card"><p class="small" style="margin:0 0 8px">Junta todas as aulas de Educação Física do ano ao calendário do telemóvel (Google, Outlook ou iPhone), já sem feriados nem interrupções letivas. Volte a fazê-lo se mudar o horário.</p><button class="btn" data-a="ics">Descarregar o calendário das aulas</button></div>`;
A.ics = () => { const txt = icsTexto(), n = (txt.match(/BEGIN:VEVENT/g) || []).length; if (!n) { toast('Defina primeiro o horário das turmas e as datas dos períodos.', 'bad'); return; }
  saveFile('aulas-educacao-fisica.ics', new Blob([txt], {type:'text/calendar'})); toast(`${n} aulas no ficheiro: abra-o para as juntar ao calendário.`); };

/* 2. Empenhamento motor: média do «tempo em atividade motora» registado no fim das aulas. */
function empMedia(t, n) { const xs = aulasOf(t.id).filter(a => a.refl && a.refl.act).slice(-(n || 10)).map(a => a.refl.act); return xs.length ? {m:Math.round(xs.reduce((s, x) => s + x, 0) / xs.length), n:xs.length} : null; }
function empHtml(t) { const e = empMedia(t); if (!e) return ''; return `<p class="small muted emp-m" style="margin:6px 0 0">Média ${e.n < 10 ? 'das ' + e.n : 'das últimas 10'} ${e.n === 1 ? 'aula' : 'aulas'}: ≈${e.m}% do tempo em atividade${e.m < 50 ? ' — menos de metade: menos filas e explicações mais curtas ajudam.' : '.'}</p>`; }

/* 8. Marcas do atletismo ao longo do ano: nota de cada marca por período (0–20), com a linha do 10. */
function mkEvolHtml(t, al) {
  return MKM.map(m => { const ps = CFG.per.slice(0, CFG.nper).map((_, i) => { const l = mkLista(avalOf(t.id, i + 1), al.id, m); return l.length ? mkValor(m, l) : null; });
    if (ps.filter(x => x != null).length < 1) return '';
    const ser = [{name:MK[m].nome, color:'var(--v1)', vals:ps.map(x => x == null ? null : Math.max(0, Math.min(20, mkNota(m, x, al))))}];
    return fig(`${m} · ${MK[m].nome}`, ps.map((x, i) => x == null ? null : `${perLabel(i + 1)}: ${mkFmt(m, x)}`).filter(Boolean).join(' · ') + ' (nota 0–20)', chLine(CFG.per.slice(0, CFG.nper).map((_, i) => perLabel(i + 1)), ser, {h:160, label:'Marcas de ' + MK[m].nome}));
  }).join('');
}
