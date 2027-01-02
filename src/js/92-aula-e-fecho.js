/* ---------- Na aula e no fecho: cronómetro com nomes, cartões de estação, cópia verificada, apagados recentemente e primeiros passos ---------- */

/* 1. Cronómetro com nomes: um arranque, toca-se no nome de cada aluno à chegada; o tempo vai para as marcas do atletismo. */
const CR = {t0:0, run:false, m:ATL_RES, reg:{}, tm:null, parc:0};
const crAlunos = () => { const t = turma(), a = aulasOf(t.id).filter(x => x.data === today()).pop();
  return alunosOf(t).filter(al => !a || ((a.presencas || {})[al.id] || 'P') !== 'F'); };
const crSeg = () => CR.run ? (performance.now() - CR.t0) / 1000 : CR.parc;
const crFmt = s => MK[CR.m].tipo === 't' ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : s.toFixed(2).replace('.', ',');
// Um só cronómetro com dois modos: todos juntos (aqui) e um a um (FITescola, sheetCron em 17-ferramentas-da-aula.js).
const crModoHtml = k => `<div class="seg block cr-modo" role="group" aria-label="Modo do cronómetro">${[['cr-open', 'juntos', 'Todos juntos'], ['tool-cron', 'um', 'Um a um (FITescola)']].map(([a, m, n]) => `<button data-a="${a}" class="${k === m ? 'on' : ''}" aria-pressed="${k === m}">${n}</button>`).join('')}</div>`;
function crHtml() {
  const als = crAlunos(), n = Object.keys(CR.reg).length;
  return `${crModoHtml('juntos')}<div class="cr"><div class="seg block" role="group" aria-label="Prova">${mkProvasCrono().map(m => `<button data-a="cr-m" data-m="${esc(m)}" class="${CR.m === m ? 'on' : ''}" aria-pressed="${CR.m === m}">${esc(MK[m].nome)}</button>`).join('')}</div>
    <div class="cr-num num-t" id="cr-num" aria-live="off">${crFmt(crSeg())}</div>
    <div class="btn-row cr-ctl"><button class="btn primary big" data-a="cr-go">${CR.run ? 'Parar' : CR.parc ? 'Continuar' : 'Partida'}</button><button class="btn big" data-a="cr-zero">Nova partida</button></div>
    <p class="hint" style="margin:0">Toque no nome de cada aluno quando cortar a meta. Na velocidade, faça uma «Nova partida» para cada série. Faltosos de hoje não aparecem.</p>
    <div class="cr-al">${als.map(al => { const x = CR.reg[al.id]; return `<button class="cr-b${x != null ? ' on' : ''}" data-a="cr-al" data-aid="${esc(al.id)}">${avatar(al, 'sm')}<span>${esc(al.nome.split(' ')[0])} ${esc((al.nome.split(' ').slice(-1)[0] || '').slice(0, 1))}.</span>${x != null ? `<b class="num-t">${crFmt(x)}</b>` : ''}</button>`; }).join('')}</div>
    <p class="small muted" style="margin:6px 0 0">${n ? `${n} ${n === 1 ? 'tempo registado' : 'tempos registados'}. Tocar de novo num nome apaga o tempo.` : 'Ainda sem tempos.'}</p></div>`;
}
function sheetCrono() { openSheet('Cronómetro', crHtml(), `<button class="btn" data-a="sh-close">Fechar sem guardar</button><button class="btn primary" data-a="cr-save">Guardar os tempos</button>`); }
function crTick() { clearInterval(CR.tm); if (!CR.run) return; CR.tm = setInterval(() => { const e = $('#cr-num'); if (!e) { clearInterval(CR.tm); return; } e.textContent = crFmt(crSeg()); }, 100); }
const crRefaz = () => { if ($('#sheet .cr')) updSheet(crHtml(), $('#sheet .sh-f').innerHTML); };
Object.assign(A, {
  'cr-open': el => { if (!turma()) return; const m = el && el.dataset && el.dataset.m; if (mkProvasCrono().includes(m)) CR.m = m; else if (!mkProvasCrono().includes(CR.m)) CR.m = ATL_RES; if (typeof stopTool === 'function') stopTool(); CR.reg = {}; CR.run = false; CR.parc = 0; sheetCrono(); },
  'cr-m': el => { if (Object.keys(CR.reg).length && !armed(el, 'Muda a prova: tocar de novo')) return; CR.m = el.dataset.m; CR.reg = {}; crRefaz(); },
  'cr-go': () => { if (CR.run) { CR.parc = crSeg(); CR.run = false; } else { CR.t0 = performance.now() - CR.parc * 1000; CR.run = true; } crRefaz(); crTick(); },
  'cr-zero': () => { CR.run = false; CR.parc = 0; clearInterval(CR.tm); crRefaz(); },
  'cr-al': el => { const id = el.dataset.aid;
    if (CR.reg[id] != null) delete CR.reg[id]; else { if (!CR.run && !CR.parc) { toast('Primeiro, «Partida».', 'bad'); return; } CR.reg[id] = MK[CR.m].tipo === 't' ? Math.round(crSeg()) : Math.round(crSeg() * 100) / 100; }
    crRefaz(); crTick(); },
  'cr-save': () => { const t = turma(), ids = Object.keys(CR.reg); if (!ids.length) { closeSheet(); return; }
    ids.forEach(aid => mkJuntar(t, aid, CR.m, CR.reg[aid])); touchAval(avalOf(t.id, UI.p));
    CR.run = false; clearInterval(CR.tm); closeSheet(); render(); toast(`${ids.length} ${ids.length === 1 ? 'tempo guardado' : 'tempos guardados'} em ${MK[CR.m].nome} (${perLabel(UI.p, true)}).`); }
});

/* 2. Cartões de estação: uma folha por exercício do plano, com passos, critério de êxito e QR do vídeo. */
function estacoesHtml(t, a) {
  const P = a.plano || {}, xs = (P.pf || []).filter(x => (x.nome || '').trim());
  return `<section class="rel cartoes">${xs.map((x, i) => { const ex = x.ex ? exById(x.ex) : null, desc = (ex && ex.desc) || '', m = x.m || (a.materias || [])[0] || '';
    const passos = desc.split(/(?<=[.;])\s+/).map(s => s.trim()).filter(s => s.length > 3).slice(0, 4), q = typeof qrSvg === 'function' && window.qrcode ? qrSvg(exLink(ex || {nome:x.nome}, m), 110) : '';
    return `<article class="ce"><div class="ce-n">${i + 1}</div><div class="ce-c"><div class="ce-k">${esc(m)}${x.min ? ' · ' + esc(x.min) + ' min' : ''}</div><h2>${esc(x.nome)}</h2>
      ${passos.length ? `<ol>${passos.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
      ${x.crit ? `<p class="ce-ok"><b>Consegues quando:</b> ${esc(x.crit)}</p>` : ''}</div>${q ? `<div class="ce-q">${q}<span>Ver como se faz</span></div>` : ''}</article>`; }).join('')}</section>`;
}
A['pa-cartoes'] = async () => { const t = turma(), a = UI.draft; if (!a || !((a.plano || {}).pf || []).some(x => (x.nome || '').trim())) { toast('Junte primeiro exercícios à parte fundamental.', 'bad'); return; }
  if (!window.qrcode && typeof qrCarregar === 'function') await qrCarregar();
  printDoc('Cartões de estação · ' + t.nome + ' · ' + fmtDate(a.data, {day:'numeric', month:'short'}), estacoesHtml(t, a)); };

/* 3. Equipas: capitão em cada equipa e alunos que não ficam juntos (ver eqMake e eqHtml em 18-equipas.js). */
const eqSep = t => (t.separar = (t.separar || []).filter(p => p.every(id => (t.alunos || []).some(x => x.id === id))));
function eqSepHtml(t) {
  const als = alunosOf(t), nm = id => esc(((als.find(x => x.id === id) || {}).nome || '?').split(' ')[0]), opt = als.map(al => `<option value="${esc(al.id)}">${esc(al.nome)}</option>`).join('');
  return `<details class="eq-sep"${UI.eqSep ? ' open' : ''}><summary>Não juntar na mesma equipa${eqSep(t).length ? ` (${t.separar.length})` : ''}</summary>
    ${t.separar.map((p, i) => `<span class="chip on">${nm(p[0])} ✕ ${nm(p[1])}<button class="link" data-a="eq-sep-rm" data-i="${i}" aria-label="Tirar">×</button></span>`).join(' ')}
    <div class="grid2" style="margin-top:6px"><select id="eq-s1" aria-label="Primeiro aluno">${opt}</select><select id="eq-s2" aria-label="Segundo aluno">${opt}</select></div>
    <button class="btn sm" data-a="eq-sep-add">Separar estes dois</button></details>`;
}
// Depois de formar as equipas: desfaz pares que não devem ficar juntos, trocando com alguém do mesmo sexo noutra equipa.
function eqSepararAplicar(t, teams) {
  const sx = id => ((t.alunos || []).find(x => x.id === id) || {}).sexo, P = eqSep(t), mau = (eq, id) => P.some(p => p.includes(id) && eq.includes(p[0] === id ? p[1] : p[0]));
  P.forEach(([a, b]) => { const ti = teams.findIndex(e => e.includes(a) && e.includes(b)); if (ti < 0) return;
    for (let tj = 0; tj < teams.length; tj++) { if (tj === ti) continue; const j = teams[tj].findIndex(y => sx(y) === sx(b) && !mau(teams[ti].filter(z => z !== b), y) && !mau(teams[tj], b));
      if (j >= 0) { const i = teams[ti].indexOf(b), y = teams[tj][j]; teams[ti][i] = y; teams[tj][j] = b; return; } } });
}
Object.assign(A, {
  'eq-sep-add': () => { const t = turma(), a = $('#eq-s1').value, b = $('#eq-s2').value; if (!a || a === b) { toast('Escolha dois alunos diferentes.', 'bad'); return; }
    eqSep(t); if (!t.separar.some(p => p.includes(a) && p.includes(b))) t.separar.push([a, b]); Store.save('turmas', t); UI.eqSep = true; eqMake(); $('#eq-out').innerHTML = eqHtml(); },
  'eq-sep-rm': el => { const t = turma(); eqSep(t).splice(+el.dataset.i, 1); Store.save('turmas', t); UI.eqSep = true; eqMake(); $('#eq-out').innerHTML = eqHtml(); }
});

/* 8. Cópia verificada: depois de criar o ficheiro, volta a lê-lo e conta o que lá está. */
async function copiaVerificar(txt) {
  try { const d = JSON.parse(typeof copiaDecifrar === 'function' ? await copiaDecifrar(txt) : txt), ts = Object.values(d.turmas || {});
    if (d.app !== 'Caderno EF' || !d.cfg) throw new Error('formato');
    const n = {t:ts.length, a:ts.reduce((s, t) => s + (t.alunos || []).length, 0), u:Object.keys(d.aulas || {}).length};
    if (n.t !== Object.keys(S.turmas).length || n.u !== Object.keys(S.aulas).length) throw new Error('incompleta');
    try { localStorage.setItem('ef:copiaOk', today()); } catch (e) {}
    return `Cópia guardada e verificada: ${n.t} ${n.t === 1 ? 'turma' : 'turmas'}, ${n.a} alunos, ${n.u} aulas.`;
  } catch (e) { return null; }
}

/* 9. Apagados recentemente: turmas, alunos e aulas ficam 30 dias em Definições › Dados e podem voltar. */
const LIXO_DIAS = 30;
const lixoItens = () => Object.values(S.docs).filter(x => x.tipo === 'lixo').sort((a, b) => (b.at || '').localeCompare(a.at || ''));
function lixoGuardar(o, nome, dados) { const id = uid(); S.docs[id] = {id, tipo:'lixo', o, nome, dados:clone(dados), at:new Date().toISOString()}; Store.save('docs', S.docs[id]); }
function lixoLimpar() { const lim = Date.now() - LIXO_DIAS * 864e5; lixoItens().filter(x => new Date(x.at).getTime() < lim).forEach(x => { delete S.docs[x.id]; Store.del('docs', x.id); }); }
function vLixo() {
  const xs = lixoItens(), tipo = {turma:'Turma', aluno:'Aluno', aula:'Aula', aval:'Avaliação'};
  return `<div class="sec-h"><h2>Apagados recentemente</h2></div><div class="card">${xs.length ? `<p class="small muted" style="margin:0 0 6px">Ficam aqui ${LIXO_DIAS} dias e depois desaparecem.</p><div class="list">${xs.map(x => `<div class="li"><span class="who col"><b>${esc(tipo[x.o] || '')} · ${esc(x.nome)}</b><span class="small muted">apagado a ${esc(fmtDate(x.at.slice(0, 10), {day:'numeric', month:'short'}))}</span></span><button class="btn sm" data-a="lixo-rep" data-id="${esc(x.id)}">Recuperar</button></div>`).join('')}</div>` : '<p class="small muted" style="margin:0">Nada apagado nos últimos 30 dias. Se apagar uma turma, um aluno ou uma aula por engano, pode recuperá-los aqui.</p>'}</div>`;
}
A['lixo-rep'] = el => { const x = S.docs[el.dataset.id]; if (!x) return; const D = x.dados;
  if (x.o === 'turma') { if (S.turmas[D.turma.id]) { toast('Essa turma já existe.', 'bad'); return; }
    S.turmas[D.turma.id] = D.turma; Store.save('turmas', D.turma); (D.aulas || []).forEach(a => { S.aulas[a.id] = a; Store.save('aulas', a); });
    (D.aval || []).forEach(v => { S.aval[v.id] = v; Store.save('aval', v); }); Object.entries(D.fotos || {}).forEach(([k, f]) => { S.fotos[k] = f; Store.save('fotos', f); }); UI.turma = D.turma.id; }
  else if (x.o === 'aluno') { const t = S.turmas[D.tid]; if (!t) { toast('A turma deste aluno já não existe.', 'bad'); return; }
    if (!(t.alunos || []).some(a => a.id === D.al.id)) { t.alunos = t.alunos || []; t.alunos.push(D.al); t.alunos.sort((a, b) => (+a.num || 999) - (+b.num || 999)); Store.save('turmas', t); }
    if (D.foto) { S.fotos[D.al.id] = D.foto; Store.save('fotos', D.foto); } }
  else if (x.o === 'aval') { if (!S.turmas[D.turmaId]) { toast('A turma desta avaliação já não existe.', 'bad'); return; } if (S.aval[D.id]) { if (typeof snapJunta === 'function') { S.aval[D.id] = snapJunta(S.aval[D.id], D); } } else S.aval[D.id] = D; touchAval(S.aval[D.id]); }
  else if (x.o === 'aula') { if (!S.turmas[D.turmaId]) { toast('A turma desta aula já não existe.', 'bad'); return; } S.aulas[D.id] = D; Store.save('aulas', D); }
  delete S.docs[x.id]; Store.del('docs', x.id); render(); toast(x.nome + ' recuperado.'); };
aoArrancar(lixoLimpar);

/* 10. Primeiros passos: uma lista no Início até o caderno estar a funcionar (desaparece sozinha ou com «Já sei»). */
function passosHtml() {
  if (CFG.passosOff || Object.keys(S.aulas).length >= 10) return '';
  const ts = Object.values(S.turmas), aval = Object.values(S.aval).some(v => Object.keys(v.af || {}).length), copia = (typeof gdOn === 'function' && gdOn()) || !!localStorage.getItem('ef:lastBackup');
  const P = [['Criar a primeira turma', ts.length, 'turma-new'], ['Juntar os alunos (colar a lista)', ts.some(t => (t.alunos || []).length), 'go-alunos'],
    ['Dizer quando tem aulas (horário)', ts.some(t => (t.horario || []).length), 'go-horario'], ['Registar a primeira aula', Object.keys(S.aulas).length, 'aula-new'],
    ['Avaliar uma matéria', aval, 'go-avaliar'], ['Guardar o caderno no Google Drive ou numa cópia', copia, 'go-sync']];
  const ok = P.filter(x => x[1]).length; if (ok === P.length) return '';
  const prox = P.find(x => !x[1]);
  return `<div class="card passos"><div class="sec-h" style="margin:0"><b>Primeiros passos · ${ok} de ${P.length}</b><button class="link" data-a="passos-off">Já sei</button></div>
    <ol>${P.map(([n, f, a]) => `<li class="${f ? 'ok' : ''}">${f ? '✓ ' : ''}${f || !A[a] ? esc(n) : `<button class="link" data-a="${a}">${esc(n)}</button>`}</li>`).join('')}</ol>
    <button class="btn primary" data-a="${prox[2]}">${esc(prox[0])}</button></div>`;
}
Object.assign(A, {
  'passos-off': () => { CFG.passosOff = true; Store.save('cfg', CFG); render(); },
  'go-alunos': () => { UI.tab = 'turma'; UI.tsub = 'alunos'; render(); },
  'go-avaliar': () => { UI.tab = 'avaliar'; render(); },
  'go-sync': () => { UI.tab = 'defs'; UI.dsec = 'sync'; render(); },
  'go-horario': () => { UI.tab = 'defs'; UI.dsec = 'ano'; render(); }
});
