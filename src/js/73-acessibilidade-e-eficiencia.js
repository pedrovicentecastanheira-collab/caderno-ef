/* ---------- acessibilidade e eficiência ---------- */

/* 1 e 6. Aparência: espaço entre linhas, símbolos além da cor, animações; a letra segue o tamanho escolhido no telemóvel */
function letraDoAparelho() { try { const p = document.createElement('div'); p.style.cssText = 'font-size:medium;position:absolute;visibility:hidden'; document.body.appendChild(p); const n = parseFloat(getComputedStyle(p).fontSize) || 16; p.remove(); return n / 16; } catch (e) { return 1; } }
{ const _al = applyLook; applyLook = function () {
  _al(); const b = document.body; if (!b) return;
  if (!UI.zoom) { const f = letraDoAparelho(); if (f > 1.05) b.style.zoom = String(Math.min(1.4, f)); }
  b.classList.toggle('lin-amplo', UI.esp === 'amplo'); b.classList.toggle('simb', UI.simb !== 'nao');
  b.classList.toggle('semmov', UI.mov === 'reduzido' || matchMedia('(prefers-reduced-motion: reduce)').matches); }; }
/* Ganchos partilhados (em vez de uma camada nova por módulo):
   aposRender(fn) corre depois de cada ecrã; APAR_OPC junta opções à Aparência. */
const POS_RENDER = [];
const aposRender = fn => POS_RENDER.push(fn);
let RENDER_MS = 0;
{ const _r = render; render = function () { const t0 = performance.now(); _r(); POS_RENDER.forEach(f => { try { f(); } catch (e) { console.error(e); } }); RENDER_MS = Math.round(performance.now() - t0); }; }
// cada opção: {k, n (título), ops:[[valor, nome]], pad (valor por omissão), dica, on/set (opcional, para valores fora do UI)}
const APAR_OPC = [
  {k:'esp', n:'Espaço entre linhas', ops:[['', 'Normal'], ['amplo', 'Amplo (mais fácil de ler)']]},
  {k:'simb', n:'Símbolos além da cor', ops:[['sim', 'Sim (✓ ✗ ★)'], ['nao', 'Só cor']], pad:'sim', dica:'Zonas do FITescola, notas negativas e gráficos também com símbolo ou padrão, para quem não distingue cores ou ao sol.'},
  {k:'mov', n:'Animações', ops:[['', 'Normais'], ['reduzido', 'Reduzidas']]}
];
function aparOpcHtml(o) {
  const cur = o.on ? o.on() : (UI[o.k] || o.pad || '');
  return `<div class="field"><span class="lbl">${esc(o.n)}</span><div class="seg block">${o.ops.map(([v, n]) => `<button ${o.set ? `data-a="apar-set" data-k="${o.k}"` : `data-a="ver" data-k="${o.k}"`} data-v="${v}" class="${cur === v ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>${o.dica ? `<p class="hint" style="margin:4px 0 0">${esc(o.dica)}</p>` : ''}</div>`;
}
A['apar-set'] = el => { const o = APAR_OPC.find(x => x.k === el.dataset.k); if (o && o.set) o.set(el.dataset.v); render(); };
{ const _va = vAparencia; vAparencia = function () {
  return _va().replace(/(<p class="hint" style="margin:0">Estas opções)/, () => APAR_OPC.map(aparOpcHtml).join('') + '<p class="hint" style="margin:0">Com o tamanho «Normal», o texto segue o tamanho de letra escolhido no telemóvel. Estas opções')
    .replace('Estas opções ficam guardadas só neste aparelho.', 'Estas opções ficam só neste aparelho.'); }; }

/* 3. Janelas acessíveis: o foco entra, fica lá dentro (Tab), Esc fecha e o foco volta ao botão que a abriu */
const FOC = {de:null};
const focaveis = r => [...r.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent !== null || x === document.activeElement);
function focoChave(el) { if (!el || !el.dataset) return null; const d = el.dataset; return el.id ? '#' + CSS.escape(el.id) : d.a ? `[data-a="${CSS.escape(d.a)}"]` + ['k', 'id', 'v', 'c', 'm', 'aid', 'd'].filter(x => d[x] != null).map(x => `[data-${x}="${CSS.escape(d[x])}"]`).join('') : d.in ? `[data-in="${CSS.escape(d.in)}"]` + (d.id ? `[data-id="${CSS.escape(d.id)}"]` : '') : null; }
function focoRepor(sel, raiz) { const r = $(raiz); if (!r) return; const el = sel && r.querySelector(sel); if (el) { el.focus({preventScroll:true}); return; } const h = r.querySelector('.sh-h h2'); if (h) { h.tabIndex = -1; h.focus({preventScroll:true}); } }
{ const _os = openSheet; openSheet = function (title, body, foot) {
  const sh = $('#sheet'), aberto = sh && !sh.hidden, ae = document.activeElement, chave = aberto && sh.contains(ae) ? focoChave(ae) : null;
  if (!aberto && ae && ae !== document.body) FOC.de = ae;
  _os(title, body, foot); setTimeout(() => { if (!sh.contains(document.activeElement)) focoRepor(chave, '#sheet'); }, 0); }; }
{ const _us = updSheet; updSheet = function (body, foot) {
  const sh = $('#sheet'), ae = document.activeElement, chave = sh && sh.contains(ae) ? focoChave(ae) : null;
  _us(body, foot); if (chave && !sh.contains(document.activeElement)) focoRepor(chave, '#sheet'); }; }
{ const _cs = closeSheet; closeSheet = function () {
  _cs(); const de = FOC.de, k = de && focoChave(de); FOC.de = null; if (!de) return;
  // depois do evento (um Enter que fecha a janela não pode «carregar» no botão que recebe o foco) e só se nada mais o tiver
  setTimeout(() => { const sh = $('#sheet'); if (sh && !sh.hidden) return; const ae = document.activeElement; if (ae && ae !== document.body) return;
    const n = de.isConnected ? de : k && document.querySelector('#main ' + k); if (n) try { n.focus({preventScroll:true}); } catch (e) {} }, 0); }; }
document.addEventListener('keydown', e => {
  const sh = $('#sheet'), pv = $('#pv'), pj = $('#proj'), pr = document.body.classList.contains('printing');
  const caixa = sh && !sh.hidden ? sh.querySelector('.sh') : pv && !pv.hidden ? pv : pj && !pj.hidden ? pj : null;
  if (e.key === 'Escape') {
    if (sh && !sh.hidden) { e.preventDefault(); e.stopImmediatePropagation(); closeSheet(); return; }
    if (pv && !pv.hidden) { e.preventDefault(); e.stopImmediatePropagation(); A['pv-sair'](); return; }
    if (pj && !pj.hidden) { e.preventDefault(); e.stopImmediatePropagation(); A['pj-sair'](); return; }
    if (pr && A['print-close']) { e.preventDefault(); e.stopImmediatePropagation(); A['print-close'](); return; }
  }
  if (e.key === 'Tab' && caixa) { const fs = focaveis(caixa); if (!fs.length) return; const i = fs.indexOf(document.activeElement);
    if (e.shiftKey && (i <= 0)) { e.preventDefault(); fs[fs.length - 1].focus(); } else if (!e.shiftKey && (i === fs.length - 1 || i < 0)) { e.preventDefault(); fs[0].focus(); } }
}, true);
// ecrãs inteiros (pavilhão, apresentação): o foco entra
{ const _pa = pvAbrir; pvAbrir = function () { const de = document.activeElement; _pa(); FOC.pv = de; const b = $('#pv .pv-sair'); if (b) b.focus({preventScroll:true}); }; }
{ const _ps = A['pv-sair']; A['pv-sair'] = el => { _ps(el); if (FOC.pv && FOC.pv.isConnected) FOC.pv.focus({preventScroll:true}); FOC.pv = null; }; }
{ const _pj = projAbrir; projAbrir = function (sec) { _pj(sec); const b = $('#proj [data-a="pj-sair"]'); if (b) b.focus({preventScroll:true}); }; }

/* 4. Ouvir: lê em voz alta (voz do próprio aparelho, sem internet) */
const ttsOk = () => 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
function falar(txt) {
  if (!ttsOk() || !txt) return; const s = window.speechSynthesis; s.cancel();
  const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-PT'; u.rate = .95;
  const vz = s.getVoices().find(v => v.lang === 'pt-PT') || s.getVoices().find(v => /^pt/.test(v.lang)); if (vz) u.voice = vz; s.speak(u);
}
const ttsBtn = txt => ttsOk() ? `<button class="tts" data-a="tts" data-txt="${esc(txt)}" aria-label="Ouvir: ${esc(encurta(txt, 60))}">🔊</button>` : '';
A['tts'] = el => falar(el.dataset.txt);
function ttsJuntar(raiz, sel, txtSel) { if (!ttsOk() || !raiz) return; raiz.querySelectorAll(sel).forEach(x => { if (x.querySelector(':scope > .tts')) return; const alvo = txtSel ? x.querySelector(txtSel) : x; const t = alvo && alvo.textContent.trim(); if (t) x.insertAdjacentHTML('afterbegin', ttsBtn(t)); }); }
// modo aluno: cada competência, o título e o passaporte no ecrã
{ const _kr = kiRender; kiRender = function () { _kr(); const el = typeof kiEl === 'function' ? kiEl() : null; if (!el) return; ttsJuntar(el, '.ki-c', 'p'); ttsJuntar(el, '.pass.ecra .pass-l li'); const h = el.querySelector('.ki-t'); if (h && !h.querySelector('.tts')) h.insertAdjacentHTML('beforeend', ' ' + ttsBtn(h.textContent.trim())); }; }
// demonstração e pavilhão
{ const _pr = projRender; projRender = function () { _pr(); const h = $('#proj .vd-txt'); if (h && !h.parentNode.querySelector('.tts')) h.insertAdjacentHTML('afterend', ttsBtn(h.textContent.trim() + ($('#proj .vd-crit') ? '. ' + $('#proj .vd-crit').textContent : ''))); }; }
{ const _pv = pvRender; pvRender = function () { _pv(); ttsJuntar($('#pv'), '.pv-c', 'p'); }; }

/* 5. Documentos dos alunos em leitura fácil: letra maior, mais espaço, ícone da matéria */
DA.lf = false;
{ const _sd = sheetDocAl; sheetDocAl = function () { _sd(); const q = $('#sheet .da .field:last-of-type'); if (q && !$('#sheet [data-in="da-lf"]')) q.insertAdjacentHTML('afterend', `<label class="cli da-lf"><input type="checkbox" data-in="da-lf"${DA.lf ? ' checked' : ''}> Leitura fácil para os alunos (letra maior, mais espaço, ícone da matéria)</label>`); }; }
document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.in === 'da-lf') DA.lf = e.target.checked; });
{ const _pd = printDoc; printDoc = function (label, html) {
  if (DA.lf && /Documentos/.test(label)) { const t = turma(); html = `<div class="lf">${html.replace(/<div class="ra-h"><b>([^<]+)<\/b>/g, (m0, m) => `<div class="ra-h"><b>${t ? subIcon(m.replace(/&amp;/g, '&'), anoOf(t)) : ''}${m}</b>`)}</div>`; }
  _pd(label, html); }; }

/* 7. Menos toques: Enter passa ao aluno seguinte nas listas de resultados (FITescola, conhecimentos) */
document.addEventListener('keydown', e => {
  const el = e.target; if (e.key !== 'Enter' || !el.dataset || !['fit', 'con'].includes(el.dataset.in)) return;
  e.preventDefault(); const xs = [...document.querySelectorAll(`#main input[data-in="${el.dataset.in}"]${el.dataset.side ? `[data-side="${el.dataset.side}"]` : ''}`)], i = xs.indexOf(el);
  if (xs[i + 1]) { xs[i + 1].focus(); xs[i + 1].select(); xs[i + 1].scrollIntoView({block:'center'}); } else el.blur();
});
{ const _v = vAvaliar; vAvaliar = function (t) { return _v(t).replace(/data-in="(fit|con)"/g, 'data-in="$1" enterkeyhint="next"'); }; }

/* 9. Sumário automático também sem plano: matérias e competências observadas na aula */
{ const _sp = sumDoPlano; sumDoPlano = function (a) {
  const s = _sp(a); if (s) return s; const t = S.turmas[a.turmaId]; if (!t || !(a.materias || []).length) return '';
  const v = avalOf(t.id, periodOf(a.data)), por = {};
  (a.materias || []).forEach(m => { const cs = new Set(); Object.values((v.ev || {})).forEach(x => Object.entries((x || {})[m] || {}).forEach(([cid, l]) => { if (l.some(y => y[0] === a.data)) cs.add(cid); }));
    por[m] = compsOf(t.ciclo, m).filter(c => cs.has(c.id)).slice(0, 4).map(c => encurta(cAluno(t.ciclo, m, c).replace(/\.$/, ''), 60).replace(/^./, x => x.toLowerCase())); });
  return Object.entries(por).map(([m, xs]) => xs.length ? `${m}: ${xs.join('; ')}.` : `${m}.`).join(' '); }; }

/* 10. Aplicar a vários alunos de uma vez */
const AV = {sel:[], acao:'pres', v:'M', dom:'emp', m:null, c:null, txt:''};
const AV_ACOES = [['pres', 'Presença hoje'], ['ati', 'Atitude'], ['con', 'Conhecimentos'], ['ev', 'Competência'], ['obs', 'Frase no relatório']];
function sheetVarios() {
  const t = turma(), als = alunosOf(t), a = aulasOf(t.id).filter(x => x.data === today()).pop(); AV.sel = AV.sel.filter(id => als.some(al => al.id === id));
  const ms = matsOf(t, UI.p).filter(m => compsOf(t.ciclo, m).length); if (!ms.includes(AV.m)) AV.m = ms[0] || null;
  let campo = '';
  if (AV.acao === 'pres') campo = `<div class="chips">${PSCY.map(k => `<button class="chip ${AV.v === k ? 'on' : ''}" data-a="av-v" data-v="${k}">${esc(PSN[k])}</button>`).join('')}</div>`;
  else if (AV.acao === 'ati') campo = `<div class="chips">${Object.entries(AVN).map(([k, n]) => `<button class="chip ${AV.dom === k ? 'on' : ''}" data-a="av-dom" data-k="${k}">${esc(n)}</button>`).join('')}</div><div class="seg block">${[0, 1, 2, 3].map(i => `<button data-a="av-v" data-v="${i}" class="${String(AV.v) === String(i) ? 'on' : ''}">${i + 1}</button>`).join('')}</div><p class="small muted" style="margin:0">${esc((AVD[AV.dom] || [])[+AV.v] || '')}</p>`;
  else if (AV.acao === 'con') campo = `<div class="field"><label for="av-con">Nota (${t.escala === '1-5' ? '1–5' : '0–20'})</label><input id="av-con" type="text" inputmode="decimal" data-in="av-txt" value="${esc(AV.txt)}"></div>`;
  else if (AV.acao === 'ev') campo = !AV.m ? '<p class="hint">Sem matérias com competências.</p>' : `<div class="chips">${ms.map(m => `<button class="chip ${m === AV.m ? 'on' : ''}" data-a="av-m" data-m="${esc(m)}">${esc(m)}</button>`).join('')}</div><select data-in="av-c" aria-label="Competência"><option value="">Escolher a competência…</option>${compsOf(t.ciclo, AV.m).filter(contaNivel).map(c => `<option value="${esc(c.id)}"${AV.c === c.id ? ' selected' : ''}>${esc(LVN[c.k] + ' · ' + encurta(cAluno(t.ciclo, AV.m, c), 80))}</option>`).join('')}</select><div class="seg block"><button data-a="av-v" data-v="1" class="${String(AV.v) === '1' ? 'on' : ''}">✓ Conseguiu</button><button data-a="av-v" data-v="0" class="${String(AV.v) === '0' ? 'on' : ''}">✗ Ainda não</button></div>`;
  else campo = `<div class="field"><label for="av-obs">Frase a juntar à observação do ${esc(perLabel(UI.p, true))}</label><textarea id="av-obs" data-in="av-txt" rows="2">${esc(AV.txt)}</textarea></div>`;
  const body = `<div class="form avv"><div class="chips">${[['todos', 'Todos'], ['pres', 'Presentes hoje'], ['nenhum', 'Nenhum']].map(([k, n]) => `<button class="chip" data-a="av-sel" data-k="${k}"${k === 'pres' && !a ? ' disabled' : ''}>${n}</button>`).join('')}</div>
    <div class="og-als">${als.map(al => `<button class="og-al${AV.sel.includes(al.id) ? ' on' : ''}" data-a="av-al" data-id="${esc(al.id)}" aria-pressed="${AV.sel.includes(al.id)}">${esc(nome2(al.nome))}</button>`).join('')}</div>
    <div class="seg block av-acoes">${AV_ACOES.map(([k, n]) => `<button data-a="av-acao" data-k="${k}" class="${AV.acao === k ? 'on' : ''}">${n}</button>`).join('')}</div>${campo}</div>`;
  const foot = `<button class="btn primary" data-a="av-go"${AV.sel.length ? '' : ' disabled'}>Aplicar a ${AV.sel.length} ${AV.sel.length === 1 ? 'aluno' : 'alunos'}</button>`;
  if ($('#sheet').hidden) openSheet('Aplicar a vários alunos', body, foot); else updSheet(body, foot);
}
function avAplicar() {
  const t = turma(), ids = AV.sel.slice(), v = avalOf(t.id, UI.p);
  if (AV.acao === 'pres') { const a = pvAula(t); ids.forEach(id => { a.presencas[id] = AV.v; }); maSave(a); }
  else if (AV.acao === 'ati') { v.av = v.av || {}; ids.forEach(id => { (v.av[id] = v.av[id] || {})[AV.dom] = +AV.v; }); touchAval(v); }
  else if (AV.acao === 'con') { const n = parseNum(AV.txt); if (n == null) { toast('Escreva a nota.', 'bad'); return false; } const max = t.escala === '1-5' ? 5 : 20; v.con = v.con || {}; ids.forEach(id => { v.con[id] = Math.max(0, Math.min(max, n)); }); touchAval(v); }
  else if (AV.acao === 'ev') { if (!AV.c) { toast('Escolha a competência.', 'bad'); return false; } ids.forEach(id => { const h = (evMap(avalOf(t.id, periodOf(today())), id, AV.m)[AV.c] || []).find(x => x[0] === today()); if (!h || h[1] !== +AV.v) evAdd(t, today(), id, AV.m, AV.c, +AV.v); }); }
  else { const s = AV.txt.trim(); if (!s) { toast('Escreva a frase.', 'bad'); return false; } v.obs = v.obs || {}; ids.forEach(id => { v.obs[id] = ((v.obs[id] || '').trim() + ' ' + s).trim(); }); touchAval(v); }
  return true;
}
Object.assign(A, {
  'av-open': () => { AV.sel = []; AV.txt = ''; sheetVarios(); },
  'av-al': el => { const i = AV.sel.indexOf(el.dataset.id); if (i >= 0) AV.sel.splice(i, 1); else AV.sel.push(el.dataset.id); sheetVarios(); },
  'av-sel': el => { const t = turma(), k = el.dataset.k, a = aulasOf(t.id).filter(x => x.data === today()).pop(); AV.sel = k === 'nenhum' ? [] : alunosOf(t).filter(al => k === 'todos' || (a && !['F', 'D'].includes((a.presencas || {})[al.id]))).map(al => al.id); sheetVarios(); },
  'av-acao': el => { AV.acao = el.dataset.k; AV.v = {pres:'M', ati:2, ev:1}[AV.acao] ?? AV.v; AV.txt = ''; sheetVarios(); },
  'av-v': el => { AV.v = el.dataset.v; sheetVarios(); },
  'av-dom': el => { AV.dom = el.dataset.k; sheetVarios(); },
  'av-m': el => { AV.m = el.dataset.m; AV.c = null; sheetVarios(); },
  'av-go': () => { const n = AV.sel.length; if (avAplicar() === false) return; closeSheet(); render(); toast(`Aplicado a ${n} ${n === 1 ? 'aluno' : 'alunos'}.`); }
});
document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.in === 'av-txt') AV.txt = e.target.value; });
document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.in === 'av-c') AV.c = e.target.value || null; });
{ const _va = vAlunos; vAlunos = function (t) { return _va(t).replace('<button class="btn" data-a="aluno-new">+ Aluno</button>', '<button class="btn" data-a="aluno-new">+ Aluno</button><button class="btn" data-a="av-open">Aplicar a vários</button>'); }; }
{ const _vma = vModoAula; vModoAula = function (t) { return _vma(t).replace('<div class="btn-row ma-ac">', '<div class="btn-row ma-ac"><button class="btn" data-a="av-open">Aplicar a vários</button>'); }; }

/* 11. Pesquisa que faz: «falta Rui», «relatório Ana», «observar Ana», «ocorrência Ana», «pavilhão» */
const PQ_CMD = [
  {re:/^(falta|faltou)\b/, n:'Marcar falta hoje', f:(t, al) => { const a = pvAula(t); a.presencas[al.id] = 'F'; maSave(a); toast('Falta marcada a ' + nome2(al.nome) + '.'); render(); }},
  {re:/^(atraso|atrasado|atrasada)\b/, n:'Marcar atraso hoje', f:(t, al) => { const a = pvAula(t); a.presencas[al.id] = 'A'; maSave(a); toast('Atraso marcado a ' + nome2(al.nome) + '.'); render(); }},
  {re:/^(material|sem material)\b/, n:'Marcar sem material hoje', f:(t, al) => { const a = pvAula(t); a.presencas[al.id] = 'M'; maSave(a); toast(nome2(al.nome) + ': sem material.'); render(); }},
  {re:/^(relatorio)\b/, n:'Abrir o relatório', f:(t, al) => { render(); A['rel-esc']({dataset:{id:al.id}}); }},
  {re:/^(observar|observa)\b/, n:'Observar', f:(t, al) => { render(); sheetObs(today()); UI.obs.modo = 'aluno'; UI.obs.aid = al.id; obsRender(true); }},
  {re:/^(ocorrencia|lesao)\b/, n:'Registar ocorrência', f:(t, al) => { render(); OC.aid = al.id; sheetOcorr(); }}
];
{ const _pr = pesqRes; pesqRes = function (q) {
  const out = _pr(q), n = norm(q).trim(); if (n.length < 3) return out;
  if (/^(pavilhao|aula no pavilhao)$/.test(n) && turma()) out.unshift({k:'cmd', txt:'Abrir a aula no pavilhão', sub:turma().nome, f:() => pvAbrir()});
  const c = PQ_CMD.find(x => x.re.test(n)); if (!c) return out;
  const resto = n.replace(c.re, '').replace(/^\s*(a|ao|à|da|do|de)\s+/, '').trim(); if (resto.length < 2) return out;
  const cand = []; Object.values(S.turmas).filter(t => !t.arq).forEach(t => (t.alunos || []).forEach(al => { if (norm(al.nome).includes(resto)) cand.push({t, al}); }));
  cand.sort((x, y) => (y.t.id === UI.turma) - (x.t.id === UI.turma)).slice(0, 3).reverse().forEach(({t, al}) => out.unshift({k:'cmd', al, t, txt:c.n + ': ' + al.nome, sub:t.nome, f:() => { UI.turma = t.id; c.f(t, al); }}));
  return out; }; }
PQK.cmd = 'Fazer';
{ const _pi = pesqIr; pesqIr = function (r) { if (r.k !== 'cmd') return _pi(r); closeSheet(); r.f(); }; }
{ const _pl = pesqLista; pesqLista = function (q) { const h = _pl(q); return norm(q).trim().length < 2 ? h.replace('</p>', ' Também pode escrever uma ação: «falta Rui», «atraso Ana», «relatório Ana», «observar Ana», «ocorrência Ana» ou «pavilhão».</p>') : h; }; }

/* 8. Rapidez com um ano cheio: aulasOf deixa de contar todas as aulas a cada chamada e as presenças contam-se uma vez por turma e período */
let _aulasN = null, _aulasNv = -1;
function aulasN() { if (_aulasN === null || _aulasNv !== AULAS_V) { _aulasN = Object.keys(S.aulas).length; _aulasNv = AULAS_V; queueMicrotask(() => { _aulasN = null; }); } return _aulasN; }
aulasOf = function (tid) {
  const M = AULAS_MEM, n = aulasN();
  if (M.src !== S.aulas || M.n !== n || M.v !== AULAS_V) { M.src = S.aulas; M.n = n; M.v = AULAS_V; M.m = {}; M.cnt = {}; }
  return (M.m[tid] = M.m[tid] || Object.values(S.aulas).filter(a => a.turmaId === tid).sort((a, b) => a.data.localeCompare(b.data) || (a.c || 0) - (b.c || 0))).slice();
};
counts = function (t, p, aid) {
  aulasOf(t.id); const M = AULAS_MEM, cnt = M.cnt = M.cnt || {}, k = t.id + '|' + p;
  if (!cnt[k]) { const by = {}; M.m[t.id].forEach(a => { if (periodOf(a.data) !== p) return; Object.entries(a.presencas || {}).forEach(([id, s]) => { if (!s) return; const c = by[id] = by[id] || {P:0, F:0, A:0, M:0, D:0, n:0}; c[s] = (c[s] || 0) + 1; c.n++; }); }); cnt[k] = by; }
  return Object.assign({P:0, F:0, A:0, M:0, D:0, n:0}, cnt[k][aid]);
};

/* (12) Biblioteca do Excel: deixa de ser lida no arranque. Carrega quando se usa o Excel
   (ou, com o telemóvel parado, uns segundos depois de abrir). O service worker guarda-a
   para funcionar sem internet. */
const XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
let _xlsxP = null;
function xlsxCarregar() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  if (_xlsxP) return _xlsxP;
  _xlsxP = new Promise((ok, falha) => {
    const s = document.createElement('script'); s.src = XLSX_URL; s.async = true;
    s.onload = () => window.XLSX ? ok(window.XLSX) : falha(new Error('xlsx'));
    s.onerror = () => { _xlsxP = null; s.remove(); falha(new Error('xlsx')); };
    document.head.appendChild(s);
  });
  return _xlsxP;
}
function comExcel(fn) {
  return (...a) => {
    if (window.XLSX) return fn(...a);
    toast('A preparar o Excel…');
    return xlsxCarregar().then(() => fn(...a), () => toast('Não foi possível carregar o Excel. Verifique a internet e tente de novo.', 'bad'));
  };
}
['grupo-xlsx', 'xls-model', 'xlsx', 'ee-go', 'xls-import'].forEach(k => { if (A[k]) A[k] = comExcel(A[k]); });
(window.requestIdleCallback || (f => setTimeout(f, 1)))(() => setTimeout(() => xlsxCarregar().catch(() => {}), 6000), {timeout: 8000});
