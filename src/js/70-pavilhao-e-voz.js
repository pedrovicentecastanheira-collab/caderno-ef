/* ---------- aula no pavilhão (ecrã inteiro, uma mão) e avaliação por voz ---------- */

/* 1. Aula no pavilhão: presenças, observar, voz, cronómetro e ocorrência, com botões grandes em baixo */
const PV_PL = {P:['presente', 'presentes'], F:['falta', 'faltas'], A:['atraso', 'atrasos'], M:['sem material', 'sem material'], D:['dispensado', 'dispensados']};
const PV = {sec:'pres', aid:null, m:null, cr:{dur:60, rest:60, run:false, t0:0, tm:null}};
function pvAula(t) {
  let a = aulasOf(t.id).filter(x => x.data === today()).pop();
  if (!a) { const pres = {}; (t.alunos || []).forEach(al => { const x = dispOn(al, today()); pres[al.id] = x && x.tipo !== 'Apenas registo' ? 'D' : 'P'; });
    const u = udAtual(t, periodOf(today())); a = {id:uid(), turmaId:t.id, data:today(), c:Date.now(), materias:u ? [u] : [], sumario:'', presencas:pres}; prevAplicar(t, a); maSave(a); }
  a.presencas = a.presencas || {}; return a;
}
function pvMats(t, a) { const ms = (a.materias || []).length ? a.materias : matsOf(t, UI.p); return ms.filter(m => compsOf(t.ciclo, m).length); }
const pvSaude = t => alunosOf(t).filter(al => (al.saude || '').trim());
function pvRender() {
  const el = $('#pv'), t = turma(); if (!el || !t) return; const a = pvAula(t), als = alunosOf(t);
  const ms = pvMats(t, a); if (!ms.includes(PV.m)) PV.m = ms[0] || null;
  const sg = pvSaude(t).filter(al => !['F'].includes(a.presencas[al.id]));
  let corpo = '';
  if (PV.sec === 'pres') {
    const c = {}; PSCY.forEach(k => c[k] = 0); als.forEach(al => c[a.presencas[al.id] || 'P']++);
    corpo = `<p class="pv-sum">${PSCY.filter(k => c[k]).map(k => `<span class="ps-${k}">${c[k]} ${PV_PL[k][c[k] === 1 ? 0 : 1]}</span>`).join(' · ')}</p><p class="pv-dica">Toque para mudar: presente → falta → atraso → sem material → dispensado.</p>
      <div class="pv-grid">${als.map(al => { const s = a.presencas[al.id] || 'P'; return `<button class="pv-al ps-${s}" data-a="pv-ps" data-aid="${esc(al.id)}" aria-label="${esc(al.nome)}: ${esc(PSN[s])}">${avatar(al, 'lg')}<span>${esc(nome2(al.nome))}</span>${(al.saude || '').trim() ? '<i class="pv-sg" aria-label="Atenção à saúde">!</i>' : ''}<b>${s === 'P' ? '✓' : s}</b></button>`; }).join('')}</div>`;
  } else if (PV.sec === 'obs') {
    if (!PV.m) corpo = '<p class="pv-vazio">Escolha a matéria da aula em Turma › Aula.</p>';
    else if (!PV.aid) corpo = `${ms.length > 1 ? `<div class="chips pv-ms">${ms.map(m => `<button class="chip ${m === PV.m ? 'on' : ''}" data-a="pv-m" data-m="${esc(m)}">${esc(m)}</button>`).join('')}</div>` : ''}<p class="pv-dica">${esc(PV.m)}: escolha o aluno.</p>
      <div class="pv-grid">${als.filter(al => !['F', 'D'].includes(a.presencas[al.id])).map(al => `<button class="pv-al" data-a="pv-al" data-aid="${esc(al.id)}">${avatar(al, 'lg')}<span>${esc(nome2(al.nome))}</span></button>`).join('')}</div>`;
    else { const al = als.find(x => x.id === PV.aid), cs = orComps(t, PV.aid, PV.m), ev = evMap(avalOf(t.id, UI.p), PV.aid, PV.m);
      corpo = `<div class="pv-who">${avatar(al, 'lg')}<b>${esc(al.nome)}</b><span>${esc(PV.m)}</span></div>${cs.length ? `<div class="pv-cs">${cs.map(c => { const h = (ev[c.id] || []).find(x => x[0] === today()); return `<div class="pv-c"><p>${esc(cAluno(t.ciclo, PV.m, c))}</p><div class="pv-okno"><button class="pv-ok${h && h[1] ? ' on' : ''}" data-a="pv-ev" data-c="${esc(c.id)}" data-v="1" aria-label="Conseguiu">✓</button><button class="pv-no${h && !h[1] ? ' on' : ''}" data-a="pv-ev" data-c="${esc(c.id)}" data-v="0" aria-label="Ainda não">✗</button></div></div>`; }).join('')}</div>` : '<p class="pv-vazio">Já tem todas as competências desta matéria.</p>'}
        <button class="pv-big" data-a="pv-al" data-aid="">‹ Outro aluno</button>`; }
  } else if (PV.sec === 'voz') corpo = vozPainel(t);
  else if (PV.sec === 'crono') { const r = pvRest(), mm = Math.floor(Math.ceil(r) / 60), ss = Math.ceil(r) % 60;
    corpo = `<div class="pv-crono${r === 0 ? ' fim' : ''}"><div class="pv-num num-t" id="pv-num">${mm}:${String(ss).padStart(2, '0')}</div>
      <div class="pv-pres">${[30, 60, 120, 300].map(s => `<button class="pv-big" data-a="pv-dur" data-s="${s}">${s < 60 ? s + ' s' : s / 60 + ' min'}</button>`).join('')}</div>
      <div class="pv-pres"><button class="pv-big pv-go" data-a="pv-go">${PV.cr.run ? 'Pausa' : 'Começar'}</button><button class="pv-big" data-a="pv-reset">Recomeçar</button></div></div>`; }
  else corpo = typeof ocRapido === 'function' ? ocRapido(t) : '';
  el.innerHTML = `<header class="pv-h"><div><b>${esc(t.nome)}</b><span>${esc(fmtDate(today(), {weekday:'long', day:'numeric', month:'short'}))}</span></div><button class="pv-sair" data-a="pv-sair">Sair</button></header>
    ${sg.length ? `<div class="pv-alerta" role="note"><b>Atenção à saúde:</b> ${sg.map(al => `${esc(nome2(al.nome))} (${esc(encurta(al.saude, 60))})`).join(' · ')}</div>` : ''}
    <main class="pv-b">${corpo}</main>
    <nav class="pv-nav">${[['pres', 'Presenças', '✓'], ['obs', 'Observar', '◎'], ['voz', 'Voz', '🎙'], ['crono', 'Tempo', '⏱'], ['oc', 'Ocorrência', '!']].map(([k, n, i]) => `<button data-a="pv-sec" data-k="${k}" class="${PV.sec === k ? 'on' : ''}" aria-current="${PV.sec === k}"><i aria-hidden="true">${i}</i>${n}</button>`).join('')}</nav>`;
}
function pvRest() { return PV.cr.run ? Math.max(0, PV.cr.rest - (Date.now() - PV.cr.t0) / 1000) : PV.cr.rest; }
function pvTick() {
  clearInterval(PV.cr.tm); if (!PV.cr.run) return;
  PV.cr.tm = setInterval(() => { const r = pvRest(), n = $('#pv-num'); if (!$('#pv') || $('#pv').hidden) { clearInterval(PV.cr.tm); return; }
    if (n) n.textContent = Math.floor(Math.ceil(r) / 60) + ':' + String(Math.ceil(r) % 60).padStart(2, '0');
    if (r <= 0) { PV.cr.run = false; PV.cr.rest = 0; clearInterval(PV.cr.tm); apito(); if (navigator.vibrate) navigator.vibrate([300, 150, 300]); if (PV.sec === 'crono') pvRender(); } }, 250);
}
function pvAbrir() {
  const t = turma(); if (!t || !(t.alunos || []).length) { toast('Escolha primeiro uma turma com alunos.'); return; }
  let el = $('#pv'); if (!el) { el = document.createElement('div'); el.id = 'pv'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Aula no pavilhão'); document.body.appendChild(el); }
  el.hidden = false; document.body.classList.add('locked'); PV.aid = null; pvRender();
  try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(w => { PV.wl = w; }).catch(() => {}); } catch (e) {}
}
Object.assign(A, {
  'pv-open': () => pvAbrir(),
  'pv-sair': () => { const el = $('#pv'); if (el) { el.hidden = true; el.innerHTML = ''; } document.body.classList.remove('locked'); vozParar(); try { PV.wl && PV.wl.release(); } catch (e) {} PV.wl = null; render(); },
  'pv-sec': el => { PV.sec = el.dataset.k; if (PV.sec !== 'voz') vozParar(); pvRender(); $('#pv .pv-b').scrollTop = 0; },
  'pv-ps': el => { const a = pvAula(turma()), k = el.dataset.aid, s = a.presencas[k] || 'P'; a.presencas[k] = PSCY[(PSCY.indexOf(s) + 1) % PSCY.length]; maSave(a); pvRender(); },
  'pv-m': el => { PV.m = el.dataset.m; pvRender(); },
  'pv-al': el => { PV.aid = el.dataset.aid || null; pvRender(); $('#pv .pv-b').scrollTop = 0; },
  'pv-ev': el => { evAdd(turma(), today(), PV.aid, PV.m, el.dataset.c, +el.dataset.v); pvRender(); },
  'pv-dur': el => { PV.cr.dur = PV.cr.rest = +el.dataset.s; PV.cr.run = false; clearInterval(PV.cr.tm); pvRender(); },
  'pv-go': () => { const c = PV.cr; if (c.run) { c.rest = pvRest(); c.run = false; } else { if (c.rest <= 0) c.rest = c.dur; c.t0 = Date.now(); c.run = true; } pvRender(); pvTick(); },
  'pv-reset': () => { PV.cr.run = false; PV.cr.rest = PV.cr.dur; clearInterval(PV.cr.tm); pvRender(); }
});
// entradas: na aula e no Início (aula de agora)
{ const _vma = vModoAula; vModoAula = function (t) { return _vma(t).replace('<div class="btn-row ma-ac">', '<button class="btn primary big pv-entrar" data-a="pv-open">Aula no pavilhão (ecrã inteiro)</button><div class="btn-row ma-ac">'); }; }
{ const _vi = vInicio; vInicio = function () { const h = _vi(); return turma() && (turma().alunos || []).length ? h.replace(/(<div class="card nowc">[\s\S]*?<div class="btn-row">)/, '$1<button class="btn primary" data-a="pv-open">Pavilhão</button>') : h; }; }

/* 2. Avaliação por voz: «Ana, receção, consegue» */
// Usa o reconhecimento de voz do navegador; no Chrome, o áudio é tratado pelo serviço de voz da Google.
const VZ = {rec:null, on:false, txt:'', res:null, hist:[]};
const VZ_NAO = /\b(nao consegue|nao conseguiu|ainda nao|falhou|falha|nao fez|nao|mal|errado)\b/, VZ_SIM = /\b(consegue|conseguiu|sim|bem|certo|fez|domina|boa|ok)\b/;
const VZ_PRES = [['F', /\b(falta|faltou|nao veio)\b/], ['A', /\b(atraso|atrasado|atrasada|chegou tarde)\b/], ['M', /\b(sem material|nao trouxe)\b/], ['P', /\b(presente|chegou)\b/]];
const VZ_STOP = new Set('a o as os e de da do das dos em no na nos nas um uma com por para que se ao aos ja muito mais the passe faz fazer consegue conseguiu nao sim bem mal ainda falhou certo errado'.split(' '));
const vzRaiz = w => w.slice(0, 4);
function vozAluno(t, txt) {
  const als = alunosOf(t), w = ' ' + txt + ' '; let best = null, sc = 0;
  const num = /\b(numero|n) (\d{1,2})\b/.exec(txt); if (num) { const al = als.find(x => +x.num === +num[2]); if (al) return {al, usados:[num[0]]}; }
  als.forEach(al => { const p = norm(al.nome).split(' '), pr = p[0], ul = p[p.length - 1];
    let s = 0; if (w.includes(' ' + pr + ' ')) s += 2; if (p.length > 1 && w.includes(' ' + ul + ' ')) s += 1.5; p.slice(1, -1).forEach(x => { if (x.length > 2 && w.includes(' ' + x + ' ')) s += .5; });
    if (s > sc) { sc = s; best = al; } else if (s === sc && s > 0) best = best && norm(best.nome).split(' ')[0] === pr ? (w.includes(' ' + ul + ' ') ? al : best) : best; });
  if (!best || sc < 1.5) return null;
  return {al:best, usados:norm(best.nome).split(' ')};
}
function vozInterpretar(t, frase, m) {
  const txt = norm(frase).replace(/[.,;:!?]/g, ' ').replace(/\s+/g, ' ').trim(); if (!txt) return {erro:'Não ouvi nada.'};
  const q = vozAluno(t, txt); if (!q) return {erro:'Não reconheci o nome do aluno.', txt};
  for (const [k, re] of VZ_PRES) if (re.test(txt) && !/compet|consegu/.test(txt)) return {tipo:'pres', al:q.al, v:k, txt};
  const ms = matsOf(t, UI.p).filter(x => compsOf(t.ciclo, x).length); const mm = ms.find(x => txt.includes(norm(x))) || m || ms[0]; if (!mm) return {erro:'A turma não tem matérias com competências.', txt};
  const ok = VZ_NAO.test(txt) ? 0 : VZ_SIM.test(txt) ? 1 : null; if (ok == null) return {erro:'Diga «consegue» ou «ainda não».', txt, al:q.al};
  const usados = new Set([...q.usados, ...norm(mm).split(' ')]);
  const pal = txt.split(' ').filter(x => x.length > 2 && !VZ_STOP.has(x) && !usados.has(x)).map(vzRaiz); if (!pal.length) return {erro:'Diga também a competência (ex.: «receção», «serviço»).', txt, al:q.al};
  let best = null, sc = 0;
  compsOf(t.ciclo, mm).filter(contaNivel).forEach(c => { const ws = new Set(norm(cAluno(t.ciclo, mm, c) + ' ' + c.txt).replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(x => x.length > 2).map(vzRaiz)); let s = 0; pal.forEach(p => { if (ws.has(p)) s++; }); if (s > sc) { sc = s; best = c; } });
  if (!best) return {erro:'Não encontrei essa competência em ' + mm + '.', txt, al:q.al};
  return {tipo:'ev', al:q.al, m:mm, c:best, ok, txt};
}
function vozAplicar(t, r) {
  if (r.tipo === 'pres') { const a = pvAula(t), antes = a.presencas[r.al.id] || 'P'; a.presencas[r.al.id] = r.v; maSave(a); return {desfazer:() => { a.presencas[r.al.id] = antes; maSave(a); }}; }
  const ja = (evMap(avalOf(t.id, periodOf(today())), r.al.id, r.m)[r.c.id] || []).find(x => x[0] === today());
  if (ja && ja[1] === r.ok) return {desfazer:() => {}};   // já estava: não muda
  evAdd(t, today(), r.al.id, r.m, r.c.id, r.ok); return {desfazer:() => evAdd(t, today(), r.al.id, r.m, r.c.id, ja ? ja[1] : r.ok)};
}
const vozSuportada = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);
function vozPainel(t) {
  if (!vozSuportada()) return `<p class="pv-vazio">Este navegador não reconhece voz. Use o Chrome no Android ou no computador, ou o Safari no iPhone.</p>`;
  if (!CFG.vozOk) return `<div class="vz-aviso"><p><b>Antes de usar a voz</b></p><p>O reconhecimento de voz é feito pelo serviço do navegador (no Chrome, pela Google). O que disser é enviado para esse serviço para ser transcrito. Diga só o primeiro nome, a competência e «consegue» ou «ainda não»; não diga dados de saúde.</p><button class="pv-big pv-go" data-a="vz-aceito">Compreendo, usar a voz</button></div>`;
  const r = VZ.res;
  return `<div class="vz"><button class="vz-mic${VZ.on ? ' on' : ''}" data-a="vz-mic" aria-label="${VZ.on ? 'A ouvir: toque para parar' : 'Falar'}" aria-pressed="${VZ.on}">🎙</button>
    <p class="vz-est" aria-live="polite">${VZ.on ? 'A ouvir…' : 'Toque e diga, por exemplo: «Ana, receção, consegue» ou «Rui, falta».'}</p>
    ${VZ.txt ? `<p class="vz-txt">«${esc(VZ.txt)}»</p>` : ''}
    ${r ? (r.erro ? `<p class="vz-res bad">${esc(r.erro)}</p>` : `<div class="vz-res ${r.tipo === 'ev' ? (r.ok ? 'ok' : 'no') : 'ok'}"><b>${esc(nome2(r.al.nome))}</b> · ${r.tipo === 'pres' ? esc(PSN[r.v]) : `${esc(r.m)}: ${esc(encurta(cAluno(turma().ciclo, r.m, r.c), 90))} · ${r.ok ? '✓ consegue' : '✗ ainda não'}`}<button class="pv-big" data-a="vz-undo">Desfazer</button></div>`) : ''}
    ${VZ.hist.length ? `<ol class="vz-hist">${VZ.hist.slice(-6).reverse().map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}</div>`;
}
function vozParar() { VZ.on = false; try { VZ.rec && VZ.rec.stop(); } catch (e) {} VZ.rec = null; }
function vozOuvir() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return;
  const rec = new SR(); rec.lang = 'pt-PT'; rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = false;
  VZ.rec = rec; VZ.on = true; VZ.txt = ''; VZ.res = null; pvRender();
  rec.onresult = e => { const x = e.results[e.results.length - 1]; VZ.txt = x[0].transcript; const el = $('#pv .vz-est'); if (el) el.textContent = '«' + VZ.txt + '»';
    if (x.isFinal) { const t = turma(), r = vozInterpretar(t, VZ.txt, PV.m); VZ.res = r; if (!r.erro) { r.u = vozAplicar(t, r); VZ.hist.push(VZ.txt); if (navigator.vibrate) navigator.vibrate(60); } } };
  rec.onerror = e => { VZ.res = {erro:e.error === 'not-allowed' ? 'Sem autorização para usar o microfone.' : e.error === 'network' ? 'Sem internet: a voz precisa de ligação.' : 'Não percebi. Tente outra vez.'}; };
  rec.onend = () => { VZ.on = false; VZ.rec = null; if (PV.sec === 'voz' && $('#pv') && !$('#pv').hidden) pvRender(); };
  try { rec.start(); } catch (e) { VZ.on = false; }
}
Object.assign(A, {
  'vz-aceito': () => { CFG.vozOk = true; Store.save('cfg', CFG); pvRender(); },
  'vz-mic': () => { if (VZ.on) vozParar(); else vozOuvir(); pvRender(); },
  'vz-undo': () => { const r = VZ.res; if (r && r.u) { r.u.desfazer(); VZ.hist.pop(); } VZ.res = null; VZ.txt = ''; pvRender(); toast('Desfeito.'); }
});
