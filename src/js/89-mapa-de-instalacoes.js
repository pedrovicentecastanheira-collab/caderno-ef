/* ---------- mapa de ocupação das instalações (Excel da escola) e plano por instalação ---------- */
// O mapa da escola diz, para cada tempo de 45 minutos, em que instalação está cada turma em cada semana de um ciclo
// (ex.: 7 semanas). Uma aula de 90 minutos pode mudar de instalação a meio. O ciclo recomeça em cada período e só
// conta as semanas com aulas. Guardado na turma: t.mapa = {período: [{d, h, f, e:[instalação na semana 1, 2…]}]},
// t.mapaCiclo, t.mapaFonte. O plano por instalação fica em t.espPlano = {período: {instalação: matéria}}.

/* leitura do Excel */
const mapaEsp = s => { s = String(s || '').replace(/\s+/g, ' ').trim(); return /^pisc\b/i.test(s) ? s.replace(/^pisc\b\.?/i, 'Piscina') : s; };
const mapaChave = s => norm(String(s || '')).replace(/[^a-z0-9]/g, '');
const mapaHora = (h, m) => String(h).padStart(2, '0') + ':' + m;
function mapaLer(wb) {
  const out = {periodos:{}, profs:{}, ciclo:0};
  wb.SheetNames.forEach(sn => {
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], {header:1, raw:false, defval:''}), cel = (r, c) => String((rows[r] || [])[c] ?? '').trim();
    // dias: os cabeçalhos «2ª FEIRA» … «6ª FEIRA»
    let dias = [];
    rows.slice(0, 15).forEach(r => r.forEach((v, c) => { const m = /^([2-6])\s*ª?\s*feira/i.exec(String(v).trim()); if (m) dias.push({d:+m[1] - 1, c}); }));
    dias = dias.sort((a, b) => a.c - b.c); if (!dias.length) return;
    const diaDe = c => { let d = null; dias.forEach(x => { if (c >= x.c) d = x.d; }); return d; };
    const rot = {}, slots = []; let ciclo = 0;
    rows.forEach((r, i) => {
      const a = cel(i, 0), w = /^(\d+)\s*ª?\s*semana/i.exec(a), hr = /^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/.exec(a);
      if (w) { const n = +w[1]; ciclo = Math.max(ciclo, n); r.forEach((v, c) => { if (c && String(v).trim()) (rot[c] = rot[c] || [])[n - 1] = mapaEsp(v); }); return; }
      if (hr) { r.forEach((v, c) => { const nome = String(v).replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim(); if (!c || !nome || diaDe(c) == null) return;
        slots.push({nome, d:diaDe(c), h:mapaHora(hr[1], hr[2]), f:mapaHora(hr[3], hr[4]), col:c}); }); return; }
      // professores: um nome seguido das turmas
      const ts = r.slice(1).map(v => String(v).trim()).filter(v => /^\d{1,2}\s*º?\s*\.?\s*º?\s*[A-Za-z]/.test(v));
      if (a && !/[0-9]/.test(a) && ts.length >= 1 && a.split(/\s+/).length >= 2) out.profs[a.replace(/\s+/g, ' ')] = [...new Set([...(out.profs[a.replace(/\s+/g, ' ')] || []), ...ts])];
    });
    if (!ciclo || !slots.length) return;
    // colunas fixas (ex.: piscinas): só têm a 1.ª semana, valem para todas
    Object.values(rot).forEach(l => { for (let k = 0; k < ciclo; k++) if (!l[k]) l[k] = l.find(Boolean) || ''; });
    const pm = /(\d)\s*º?\s*p/i.exec(sn), p = pm ? +pm[1] : Object.keys(out.periodos).length + 1;
    out.periodos[p] = {rot, slots}; out.ciclo = Math.max(out.ciclo, ciclo);
  });
  return out;
}

/* instalação de cada tempo, num dia */
function mapaSemana(d, p) {
  const P = CFG.per[p - 1]; if (!P || !P.ini) return 0; let n = 0;
  for (let m = segunda(P.ini); m < segunda(d); m = somaDias(m, 7)) { let todaSem = true; for (let i = 0; i < 5; i++) if (!semAulas(somaDias(m, i))) { todaSem = false; break; } if (!todaSem) n++; }
  return n;
}
function mapaDia(t, d) {
  const p = periodOf(d), M = ((t && t.mapa) || {})[p]; if (!M || !M.length) return null;
  const wd = new Date(d + 'T12:00:00').getDay(), w = mapaSemana(d, p) % (t.mapaCiclo || 7);
  const tr = ((t.mapaTroca || {})[p]) || {};   // trocas do período (ex.: no Judo, vou para o Exterior)
  return M.filter(s => s.d === wd).sort((a, b) => a.h.localeCompare(b.h)).map(s => { const e = s.e[w % s.e.length] || ''; return {h:s.h, f:s.f, e:tr[e] || e, orig:e}; });
}
// tempos seguidos (o fim de um é o início do outro) formam uma aula
function mapaAulas(xs) { const out = []; (xs || []).forEach(s => { const u = out[out.length - 1]; if (u && u.f === s.h) { u.f = s.f; u.es.push(s.e); } else out.push({h:s.h, f:s.f, es:[s.e]}); }); return out; }
{ const _eo = espOf; espOf = function (t, d) {
  if (!t || !t.mapa || !t.mapa[periodOf(d)]) return _eo.apply(this, arguments);
  const x = mapaDia(t, d); if (x && x.length) return [...new Set(x.map(s => s.e))].join(' → ');
  const mon = segunda(d), xs = []; for (let i = 0; i < 5; i++) (mapaDia(t, somaDias(mon, i)) || []).forEach(s => xs.push(s.e));
  return xs.length ? [...new Set(xs)].join(' · ') : null;
}; }

/* matérias: a do plano por instalação */
const mapaMat = (t, p, e) => (((t.espPlano || {})[p]) || {})[e] || '';
function mapaMatsDia(t, d) { const p = periodOf(d); return [...new Set((mapaDia(t, d) || []).map(s => mapaMat(t, p, s.e)).filter(Boolean))]; }
{ const _ud = udNoDia; udNoDia = function (t, d) { const ms = t && t.mapa ? mapaMatsDia(t, d) : []; return ms[0] || _ud.apply(this, arguments); }; }
{ const _ma = maulaAbrir; maulaAbrir = function (t, d) {
  const nova = !aulasOf(t.id).some(a => a.data === d); _ma.apply(this, arguments);
  const a = S.aulas[UI.maula], ms = t.mapa ? mapaMatsDia(t, d) : [];
  if (nova && a && ms.length && !(a.sumario || '').trim()) { a.materias = ms; maSave(a); render(); }
}; }

/* contas do período: semanas, aulas e tempos por instalação */
function mapaPeriodo(t, p) {
  const P = CFG.per[p - 1] || {}, fim = typeof fimPer === 'function' ? fimPer(t, p) : P.fim, sem = [];
  if (!P.ini || !fim || !t.mapa || !t.mapa[p]) return {sem, tempos:{}};
  const tempos = {};
  for (let mon = segunda(P.ini); mon <= fim; mon = somaDias(mon, 7)) {
    const dias = [];
    for (let i = 0; i < 5; i++) { const d = somaDias(mon, i); if (d < P.ini || d > fim || semAulas(d)) continue; const xs = mapaDia(t, d) || []; if (!xs.length) continue;
      xs.forEach(s => { tempos[s.e] = (tempos[s.e] || 0) + 1; }); dias.push({d, aulas:mapaAulas(xs)}); }
    if (dias.length) sem.push({mon, n:mapaSemana(mon, p) % (t.mapaCiclo || 7) + 1, dias});
  }
  return {sem, tempos};
}
const DIAB = ['dom.', '2.ª', '3.ª', '4.ª', '5.ª', '6.ª', 'sáb.'];
function vMapaInst(t) {
  const p = UI.p, {sem, tempos} = mapaPeriodo(t, p), es = Object.keys(tempos).sort((a, b) => tempos[b] - tempos[a]), mats = MATS[t.ciclo] || GR;
  const semM = es.filter(e => !mapaMat(t, p, e)).length;
  let h = `<div class="card mp-c"><b>Mapa de ocupação das instalações</b><p class="hint" style="margin:4px 0 8px">De «${esc(t.mapaFonte || 'mapa da escola')}» · ciclo de ${t.mapaCiclo || 7} semanas, que recomeça em cada período e só conta as semanas com aulas. Nas aulas de 90 minutos a instalação pode mudar a meio.</p>
    <div class="btn-row"><button class="btn" data-a="mp-imp">Importar de novo</button><button class="link" data-a="mp-tirar">Deixar de usar o mapa</button></div></div>`;
  if (!sem.length) return h + `<p class="note warn">Indique as datas do ${perLabel(p, true)} em Definições › Ano letivo, ou importe o mapa deste período.</p>`;
  h += `<div class="sec-h"><h2>Plano por instalação · ${perLabel(p, true)}</h2></div>
    <p class="hint" style="margin-top:-4px">Escolha a matéria a dar em cada instalação. As aulas registadas e as próximas aulas usam-na sozinhas.</p>
    <div class="card form mp-pl">${es.map(e => { const ok = mats.filter(m => espPode(e, m)), cur = mapaMat(t, p, e);
      return `<div class="mp-r"><span class="mp-e"><b>${esc(e)}</b><span class="small muted">${tempos[e]} tempos de 45 min</span></span><select data-in="mp-mat" data-e="${esc(e)}" aria-label="Matéria em ${esc(e)}"><option value="">Escolher…</option>${ok.map(m => `<option${m === cur ? ' selected' : ''}>${esc(m)}</option>`).join('')}${cur && !ok.includes(cur) ? `<option selected>${esc(cur)}</option>` : ''}</select></div>`; }).join('')}
      <div class="btn-row"><button class="btn primary" data-a="mp-plano"${semM === es.length ? ' disabled' : ''}>Passar para o plano do período</button>${Object.values(S.turmas).filter(x => x !== t && x.mapa && x.mapa[p]).length && semM < es.length ? `<button class="btn" data-a="mp-todas">Usar este plano em todas as turmas com mapa</button>` : ''}</div>
      ${semM && semM < es.length ? `<p class="hint" style="margin:0">${semM} ${semM === 1 ? 'instalação ainda sem matéria' : 'instalações ainda sem matéria'}.</p>` : ''}</div>`;
  // trocas: quando o mapa diz uma instalação e a aula é dada noutra (ex.: Judo → Exterior)
  const origs = [...new Set((t.mapa[p] || []).flatMap(s => s.e))].filter(Boolean).sort(), tr = ((t.mapaTroca || {})[p]) || {}, lista = espCfg().lista;
  h += `<details class="desc mp-tr"${Object.keys(tr).length ? ' open' : ''}><summary>Trocas de instalação neste período${Object.keys(tr).length ? ' · ' + Object.keys(tr).length : ''}</summary><p class="hint">Quando o mapa indica uma instalação e a aula é dada noutra.</p>
    ${origs.map(e => `<div class="mp-r"><span class="mp-e"><b>${esc(e)}</b></span><select data-in="mp-troca" data-e="${esc(e)}" aria-label="Em vez de ${esc(e)}"><option value="">Fico no ${esc(e)}</option>${lista.filter(x => x !== e).map(x => `<option${tr[e] === x ? ' selected' : ''}>Vou para: ${esc(x)}</option>`).join('')}</select></div>`).join('')}</details>`;
  const hoje = segunda(today());
  h += `<div class="sec-h"><h2>Semanas · ${perLabel(p, true)}</h2></div><div class="card mp-sem">${sem.map(s => `<div class="mp-w${s.mon === hoje ? ' cur' : ''}"><span class="mp-wd"><b class="num-t">${esc(fmtDate(s.mon, {day:'numeric', month:'short'}))}</b><span class="small muted">semana ${s.n}</span></span><div class="mp-ds">${s.dias.map(x => x.aulas.map(a => `<div class="mp-a"><span class="num-t small">${DIAB[new Date(x.d + 'T12:00:00').getDay()]} ${a.h}</span><span>${a.es.map(e => `${esc(e)}${mapaMat(t, p, e) ? ` <span class="muted">(${esc(mapaMat(t, p, e))})</span>` : ''}`).join(' → ')}</span></div>`).join('')).join('')}</div></div>`).join('')}</div>`;
  return h;
}
{ const _ve = vEspacos; vEspacos = function (t) {
  const h = _ve.apply(this, arguments);
  if (!t.mapa || !t.mapa[UI.p]) return `<div class="card mp-c"><b>Tem o mapa de ocupação das instalações da escola?</b><p class="hint" style="margin:4px 0 8px">Importe o Excel do grupo de EF: a app passa a saber a instalação de cada aula, semana a semana, e sugere as matérias que cabem em cada uma.</p><button class="btn" data-a="mp-imp">Importar o mapa (Excel)</button></div>` + h;
  const i = h.indexOf('<details class="desc"><summary>Espaços da escola');
  return vMapaInst(t) + (i >= 0 ? h.slice(i) : '');
}; }

// o plano por instalação passa a unidades didáticas do período: uma por matéria, pela ordem em que aparecem
function mapaPlanoPeriodo(t, p) { const {sem} = mapaPeriodo(t, p), c = new Map();
  sem.forEach(s => s.dias.forEach(x => x.aulas.forEach(a => [...new Set(a.es.map(e => mapaMat(t, p, e)).filter(Boolean))].forEach(m => c.set(m, (c.get(m) || 0) + 1)))));
  if (c.size) { t.plano = t.plano || {}; t.plano[p] = [...c].map(([m, n]) => ({m, n})); } return c.size; }
/* importar: escolher o professor e associar as turmas */
let MPI = null;
// matérias dos exteriores, indicadas pelo professor; a lista anterior (provisória) é substituída onde ainda não foi mexida
const MAPA_EXT = ['Futebol', 'Corrida de Velocidade', 'Andebol', 'Basquetebol', 'Corrida de Resistência'];
const MAPA_EXT_ANTES = ['Futebol', 'Andebol', 'Basquetebol', 'Voleibol', 'Corrida de Resistência', 'Corrida de Velocidade', 'Orientação', 'Ultimate Frisbee', 'Rugby T1'];
const MAPA_JUDO = ['Ginástica de Solo', 'Ginástica Acrobática'], MAPA_JUDO_ANTES = ['Luta', 'Judo', 'Ginástica de Solo', 'Ginástica Acrobática', 'Dança'];
const mesma = (a, b) => JSON.stringify(a || []) === JSON.stringify(b || []);
function mapaMatsPorOmissao(e, l) { return !l || !l.length || mesma(l, MAPA_EXT_ANTES) || mesma(l, MAPA_JUDO_ANTES) || mesma(l, ESPM0[e]); }
function mapaMatsPadrao(e) {
  const G = ['Ginástica de Solo', 'Ginástica de Aparelhos (Trampolins)', 'Ginástica Acrobática'];
  if (/^gin[aá]sio$/i.test(e)) return G.slice();
  if (/^c\s*2$/i.test(e)) return ['Voleibol', 'Salto em Altura', ...G];
  if (/^c\s*34$/i.test(e)) return ['Voleibol', 'Salto em Altura', 'Badminton'];
  if (/^exterior/i.test(e)) return MAPA_EXT.slice();
  if (/^judo/i.test(e)) return MAPA_JUDO.slice();
  if (/^piscina/i.test(e)) return ['Natação'];
  if (/^c\s*\d+/i.test(e)) return ESPM0['Pavilhão'].slice();
  return [];
}
function sheetMapa() {
  const I = MPI, profs = Object.keys(I.dados.profs), ts = Object.values(S.turmas).sort(byNome);
  const pr = I.prof, turmasMapa = pr ? I.dados.profs[pr] : [...new Set(Object.values(I.dados.periodos).flatMap(x => x.slots.map(s => s.nome)))].sort();
  if (!I.assoc || I.assocDe !== pr) { I.assoc = {}; I.assocDe = pr; turmasMapa.forEach(n => { const t = ts.find(x => mapaChave(x.nome) === mapaChave(n)); I.assoc[n] = t ? t.id : ''; }); }
  const per = Object.keys(I.dados.periodos).sort(), esps = [...new Set(Object.values(I.dados.periodos).flatMap(x => Object.values(x.rot).flat()))].filter(Boolean);
  const nOk = Object.values(I.assoc).filter(Boolean).length;
  const body = `<div class="form"><p class="hint" style="margin:0">«${esc(I.file)}»: ${per.length} ${per.length === 1 ? 'período' : 'períodos'} (${per.map(x => x + '.º').join(', ')}), ciclo de ${I.dados.ciclo} semanas, ${esps.length} instalações.</p>
    ${profs.length ? `<div class="field"><label for="mp-prof">Professor</label><select id="mp-prof" data-in="mp-prof">${profs.map(n => `<option${n === pr ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div>` : ''}
    <div class="field"><span class="lbl">Turmas do mapa e do caderno</span><div class="list mp-as">${turmasMapa.map(n => `<label class="li"><span class="who"><b>${esc(n)}</b></span><select data-in="mp-as" data-n="${esc(n)}" aria-label="Turma do caderno para ${esc(n)}"><option value="">Não importar</option>${ts.map(t => `<option value="${esc(t.id)}"${I.assoc[n] === t.id ? ' selected' : ''}>${esc(t.nome)}</option>`).join('')}</select></label>`).join('')}</div></div>
    ${!ts.length ? '<p class="note warn">Ainda não há turmas no caderno: importe primeiro os alunos (Turma › Alunos › Importar Excel).</p>' : ''}</div>`;
  const foot = `<button class="btn" data-a="sh-close">Cancelar</button><button class="btn primary" data-a="mp-go"${nOk ? '' : ' disabled'}>Aplicar a ${nOk} ${nOk === 1 ? 'turma' : 'turmas'}</button>`;
  if ($('#sheet').hidden || !$('#sheet .mp-as')) openSheet('Mapa de ocupação das instalações', body, foot); else updSheet(body, foot);
}
function mapaAplicar() {
  const I = MPI, D = I.dados, E = espCfg(); let n = 0;
  Object.entries(I.assoc).forEach(([nome, tid]) => { const t = S.turmas[tid]; if (!t) return; const mapa = {};
    Object.entries(D.periodos).forEach(([p, P]) => { const xs = P.slots.filter(s => mapaChave(s.nome) === mapaChave(nome)).map(s => ({d:s.d, h:s.h, f:s.f, e:(P.rot[s.col] || []).slice(0, D.ciclo)})).filter(s => s.e.some(Boolean)); if (xs.length) mapa[p] = xs; });
    if (!Object.keys(mapa).length) return;
    t.mapa = mapa; t.mapaCiclo = D.ciclo; t.mapaFonte = I.file;
    // no 2.º período, as aulas marcadas no Judo passam para o Exterior (pode mudar-se em Planear › Espaços)
    if (mapa[2] && mapa[2].some(s => s.e.includes('Judo')) && !((t.mapaTroca || {})[2] || {}).Judo) { t.mapaTroca = t.mapaTroca || {}; t.mapaTroca[2] = Object.assign(t.mapaTroca[2] || {}, {Judo:'Exterior'}); }
    if (!(t.horario || []).some(h => h.h)) { const p0 = Object.keys(mapa).sort()[0], hs = [];
      [1, 2, 3, 4, 5].forEach(d => mapaAulas(mapa[p0].filter(s => s.d === d).sort((a, b) => a.h.localeCompare(b.h)).map(s => ({h:s.h, f:s.f, e:''}))).forEach(a => hs.push({d, h:a.h}))); t.horario = hs; }
    Store.save('turmas', t); n++; });
  // instalações novas entram na lista da escola, com as matérias habituais (o Ginásio só muda se ainda tiver a lista de origem)
  const esps = [...new Set(Object.values(D.periodos).flatMap(x => Object.values(x.rot).flat()))].filter(Boolean);
  if (Object.values(S.turmas).some(t => ((t.mapaTroca || {})[2] || {}).Judo === 'Exterior') && !esps.includes('Exterior')) esps.push('Exterior');
  esps.forEach(e => { if (!E.lista.includes(e)) E.lista.push(e); const pad = mapaMatsPadrao(e);
    if (pad.length && mapaMatsPorOmissao(e, E.mats[e])) E.mats[e] = pad; });
  Store.save('cfg', CFG); closeSheet(); render(); toast(`Mapa aplicado a ${n} ${n === 1 ? 'turma' : 'turmas'}.`);
}
function mapaFicheiro(file) {
  file.arrayBuffer().then(buf => { const wb = XLSX.read(buf, {type:'array'}), dados = mapaLer(wb);
    if (!Object.keys(dados.periodos).length) { toast('Não encontrei o mapa neste ficheiro: são precisas as linhas «1ª Semana»… e as horas («08:00 - 08:45»).', 'bad'); return; }
    const profs = Object.keys(dados.profs), eu = norm(CFG.prof || ''), meu = profs.find(n => eu && (norm(n).includes(eu) || eu.includes(norm(n)))) || profs.find(n => eu && eu.split(' ').filter(w => w.length > 2).every(w => norm(n).includes(w)));
    MPI = {file:file.name, dados, prof:meu || profs[0] || null}; sheetMapa();
  }).catch(() => toast('Não consegui ler este ficheiro. Use o Excel do mapa (.xlsx).', 'bad'));
}
Object.assign(A, {
  'mp-imp': () => xlsxCarregar().then(() => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.xlsx,.xls,.ods'; i.onchange = () => i.files[0] && mapaFicheiro(i.files[0]); i.click(); }).catch(() => toast('Não foi possível carregar o Excel. Verifique a internet e tente de novo.', 'bad')),
  'mp-go': () => mapaAplicar(),
  'mp-tirar': el => { if (!armed(el, 'Confirmar')) return; const t = turma(); delete t.mapa; delete t.mapaCiclo; delete t.mapaFonte; Store.save('turmas', t); render(); },
  'mp-todas': () => { const t = turma(), p = UI.p, pl = ((t.espPlano || {})[p]) || {}; let n = 0;
    Object.values(S.turmas).forEach(x => { if (x === t || !x.mapa || !x.mapa[p]) return; x.espPlano = x.espPlano || {}; x.espPlano[p] = Object.assign({}, pl); mapaPlanoPeriodo(x, p); Store.save('turmas', x); n++; });
    mapaPlanoPeriodo(t, p); Store.save('turmas', t); render(); toast(`Plano por instalação do ${perLabel(p, true)} usado em ${n + 1} turmas e passado para o plano do período de cada uma.`); },
  'mp-plano': () => { const t = turma(), p = UI.p, {sem} = mapaPeriodo(t, p), c = new Map();
    sem.forEach(s => s.dias.forEach(x => x.aulas.forEach(a => [...new Set(a.es.map(e => mapaMat(t, p, e)).filter(Boolean))].forEach(m => c.set(m, (c.get(m) || 0) + 1)))));
    if (!c.size) return; t.plano = t.plano || {}; t.plano[p] = [...c].map(([m, n]) => ({m, n})); Store.save('turmas', t); render(); toast(`Plano do ${perLabel(p, true)}: ${c.size} ${c.size === 1 ? 'matéria' : 'matérias'}, pela ordem das instalações.`); }
});
document.addEventListener('change', e => { const el = e.target, k = el.dataset && el.dataset.in; if (!k || !k.startsWith('mp-')) return;
  if (k === 'mp-prof') { MPI.prof = el.value; sheetMapa(); }
  else if (k === 'mp-as') { MPI.assoc[el.dataset.n] = el.value; sheetMapa(); }
  else if (k === 'mp-troca') { const t = turma(), p = UI.p, v = el.value.replace(/^Vou para: /, ''); t.mapaTroca = t.mapaTroca || {}; t.mapaTroca[p] = t.mapaTroca[p] || {}; if (v) t.mapaTroca[p][el.dataset.e] = v; else delete t.mapaTroca[p][el.dataset.e]; Store.save('turmas', t); render(); }
  else if (k === 'mp-mat') { const t = turma(), p = UI.p; t.espPlano = t.espPlano || {}; t.espPlano[p] = t.espPlano[p] || {}; if (el.value) t.espPlano[p][el.dataset.e] = el.value; else delete t.espPlano[p][el.dataset.e]; Store.save('turmas', t); render(); }
});

// quem já importou o mapa com a lista provisória dos exteriores passa a ter a lista nova (só se não a tiver mudado)
(function mapaExtAtualizar() { if (!CFG || !S || !S.turmas) { setTimeout(mapaExtAtualizar, 400); return; }
  if (!Object.values(S.turmas).some(t => t.mapa) || !CFG.esp) return; const E = CFG.esp; let mud = false;
  E.lista.filter(e => /^(exterior|judo)/i.test(e)).forEach(e => { const nova = /^judo/i.test(e) ? MAPA_JUDO : MAPA_EXT; if (mapaMatsPorOmissao(e, E.mats[e]) && !mesma(E.mats[e], nova)) { E.mats[e] = nova.slice(); mud = true; } });
  if (mud) Store.save('cfg', CFG);
})();
