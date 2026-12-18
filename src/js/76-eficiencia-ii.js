/* ---------- eficiência (2): aula automática, repetir a aula, atalhos, desfazer geral, fecho guiado ---------- */

/* 8. Aula automática pelo horário: ao abrir a app (ou voltar a ela) durante uma aula do horário, abre essa aula pronta */
const AUTO = {feito:null, saiu:0};
function aulaAuto() {
  if (!CFG || CFG.aulaAuto === false || UI.tab !== 'inicio' || !$('#sheet').hidden || (typeof LOCK !== 'undefined' && LOCK.bloq)) return;
  const {cur} = slotsAgora(); if (!cur) return;
  const k = today() + '|' + cur.t.id + '|' + cur.h; if (AUTO.feito === k) return; AUTO.feito = k;
  UI.turma = cur.t.id; maulaAbrir(cur.t, today()); toast(`Aula de ${cur.t.nome} (${cur.h}) aberta pelo horário.`);
}
{ let _1 = false; aposRender(() => { if (!_1 && CFG && S) { _1 = true; setTimeout(aulaAuto, 300); } }); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') AUTO.saiu = Date.now(); else if (Date.now() - AUTO.saiu > 20 * 60000) setTimeout(aulaAuto, 300); });
APAR_OPC.push({k:'aauto', n:'Abrir a aula pelo horário', ops:[['1', 'Sim'], ['0', 'Não']], dica:'Ao abrir a app durante uma aula do horário, essa aula aparece pronta.', on:() => CFG.aulaAuto === false ? '0' : '1', set:v => { CFG.aulaAuto = v === '1'; Store.save('cfg', CFG); }});

/* 9. Repetir a aula anterior desta turma: plano, matérias e papéis com um toque */
function aulaAnteriorCom(t, a) { return aulasOf(t.id).filter(x => x.id !== a.id && x.data < a.data && (x.plano || (x.materias || []).length)).pop(); }
{ const _vma = vModoAula; vModoAula = function (t) {
  const h = _vma(t), a = S.aulas[UI.maula]; if (!a || (UI.mstep || 'antes') !== 'antes' || a.plano) return h;
  const ant = aulaAnteriorCom(t, a); if (!ant || !ant.plano) return h;
  const b = `<div class="card rep-a"><b>Repetir a aula anterior?</b><p class="small muted" style="margin:2px 0 8px">${esc(fmtDate(ant.data, {weekday:'long', day:'numeric', month:'short'}))} · ${esc((ant.materias || []).join(' · ') || 'sem matéria')}</p><button class="btn primary" data-a="rep-aula" data-id="${esc(ant.id)}">Usar o mesmo plano</button></div>`;
  return h.replace('<div class="card empty"><h3>Ainda sem plano</h3>', b + '<div class="card empty"><h3>Ainda sem plano</h3>'); }; }
A['rep-aula'] = el => {
  const a = S.aulas[UI.maula], ant = S.aulas[el.dataset.id]; if (!a || !ant) return;
  a.plano = clone(ant.plano); if (!(a.materias || []).length) a.materias = (ant.materias || []).slice(); if (ant.papeis && !a.papeis) a.papeis = clone(ant.papeis);
  maSave(a); render(); toast('Plano da aula anterior copiado: pode ajustar.');
};

/* 11. Desfazer geral: qualquer alteração feita à mão pode ser desfeita (botão que aparece uns segundos, Ctrl+Z ou «desfazer» na pesquisa) */
const DZ = {ult:{}, pilha:[], toque:0, aplicar:false, pronto:false, tm:null};
const DZ_K = ['turmas', 'aulas', 'aval'];
['click', 'input', 'change', 'keydown'].forEach(ev => document.addEventListener(ev, e => { if (e.isTrusted) DZ.toque = Date.now(); }, true));
function dzIniciar() { if (DZ.pronto || !S) return; DZ_K.forEach(k => Object.values(S[k] || {}).forEach(o => { if (o && o.id) DZ.ult[k + ':' + o.id] = JSON.stringify(o); })); DZ.pronto = true; }
setTimeout(() => (window.requestIdleCallback || setTimeout)(dzIniciar), 1500);
{ const _sv = Store.save.bind(Store); Store.save = function (k, obj, keep) {
  const r = _sv(k, obj, keep);
  if (DZ_K.includes(k) && DZ.pronto && obj && obj.id) {
    const key = k + ':' + obj.id, antes = DZ.ult[key] ?? null, agora = JSON.stringify(obj); DZ.ult[key] = agora;
    if (!DZ.aplicar && antes !== agora && Date.now() - DZ.toque < 1500) {
      const topo = DZ.pilha[DZ.pilha.length - 1], agoraT = Date.now();
      if (topo && agoraT - topo.at < 700) { if (!topo.it.some(x => x.key === key)) topo.it.push({key, k, id:obj.id, antes}); topo.at = agoraT; }
      else DZ.pilha.push({at:agoraT, it:[{key, k, id:obj.id, antes}]});
      if (DZ.pilha.length > 30) DZ.pilha.shift();
      dzMostrar();
    }
  }
  return r; }; }
{ const _dl = Store.del.bind(Store); Store.del = function (k, id) {
  const key = k + ':' + id;
  if (DZ_K.includes(k) && DZ.pronto && !DZ.aplicar && DZ.ult[key] && Date.now() - DZ.toque < 1500) { DZ.pilha.push({at:Date.now(), it:[{key, k, id, antes:DZ.ult[key]}]}); dzMostrar(); }
  delete DZ.ult[key]; return _dl(k, id); }; }
function dzMostrar() {
  let el = $('#dz'); if (!el) { el = document.createElement('button'); el.id = 'dz'; el.type = 'button'; el.dataset.a = 'desfazer'; document.body.appendChild(el); }
  el.textContent = '↶ Desfazer'; el.setAttribute('aria-label', 'Desfazer a última alteração'); el.hidden = false;
  clearTimeout(DZ.tm); DZ.tm = setTimeout(() => { el.hidden = true; }, 6000);
}
function desfazer() {
  const p = DZ.pilha.pop(); if (!p) { toast('Não há nada para desfazer.'); return; }
  DZ.aplicar = true;
  try {
    p.it.slice().reverse().forEach(({key, k, id, antes}) => {
      if (antes == null) { delete S[k][id]; Store.del(k, id); delete DZ.ult[key]; }
      else { const o = JSON.parse(antes); S[k][id] = o; if (k === 'aval' && typeof SHADOW !== 'undefined' && !SHADOW[id]) SHADOW[id] = clone(o); Store.save(k, o); DZ.ult[key] = antes; }
    });
  } finally { DZ.aplicar = false; }
  const el = $('#dz'); if (el) el.hidden = true;
  render(); toast(DZ.pilha.length ? `Desfeito. Ainda pode desfazer mais ${DZ.pilha.length}.` : 'Desfeito.');
}
A['desfazer'] = () => desfazer();

/* 10. Atalhos de teclado (computador) e a lista com «?» */
const ATALHOS = [['i', 'Início', () => A.tab({dataset:{t:'inicio'}})], ['t', 'Turma', () => A.tab({dataset:{t:'turma'}})], ['a', 'Avaliar', () => A.tab({dataset:{t:'avaliar'}})], ['r', 'Relatórios', () => A.tab({dataset:{t:'relatorios'}})],
  ['p', 'Presenças da aula de hoje', () => { const t = turma(); if (!t) return; maulaAbrir(t, today()); UI.mstep = 'durante'; render(); }],
  ['o', 'Observar', () => { if (turma()) sheetObs(today()); }], ['v', 'Aplicar a vários', () => { if (turma()) A['av-open'](); }],
  ['/', 'Pesquisar', null], ['z', 'Desfazer (com Ctrl ou ⌘)', null], ['?', 'Esta lista', () => atalhosLista()]];
function atalhosLista() { openSheet('Atalhos de teclado', `<div class="form"><div class="diag atalhos">${ATALHOS.map(([k, n]) => `<span><kbd>${esc(k === 'z' ? 'Ctrl + Z' : k)}</kbd></span><b>${esc(n)}</b>`).join('')}<span><kbd>Esc</kbd></span><b>Fechar a janela</b></div><p class="hint" style="margin:0">Os atalhos não funcionam enquanto escreve num campo.</p></div>`); }
document.addEventListener('keydown', e => {
  const tg = e.target, aEscrever = tg && (/^(INPUT|SELECT|TEXTAREA)$/.test(tg.tagName) || tg.isContentEditable);
  if (!CFG || (typeof LOCK !== 'undefined' && LOCK.bloq) || aEscrever) return;
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key || '').toLowerCase() === 'z') { if (SEL && UI.tab === 'avaliar') return; e.preventDefault(); desfazer(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || !$('#sheet').hidden || document.body.classList.contains('printing') || ($('#pv') && !$('#pv').hidden) || ($('#kiosk') && $('#kiosk').innerHTML && !$('#kiosk').hidden)) return;
  if (SEL && UI.tab === 'avaliar') return;   // a grelha usa as teclas
  const a = ATALHOS.find(x => x[0] === e.key && x[2]); if (!a) return; e.preventDefault(); a[2]();
});
// «desfazer» também na pesquisa
{ const _pr = pesqRes; pesqRes = function (q) { const out = _pr(q); if (/^desfaz/.test(norm(q).trim()) && DZ.pilha.length) out.unshift({k:'cmd', txt:'Desfazer a última alteração', sub:'', f:() => desfazer()}); return out; }; }

/* 13. Fecho do período guiado: o próximo passo, por ordem, e o tempo que falta (estimativa) */
const FE_MIN = {mat:.3, fit:1, con:.3, av:.5, cons:1, sum:.5, obs:1};
{ const _vf = vFecho; vFecho = function (t) {
  const h = _vf(t), its = fechoItens(t, UI.p).filter(x => x.n && !x.opc); if (!its.length) return h.replace('<div class="list fecho">', '<div class="card fe-guia ok"><b>✓ Tudo pronto para o fecho.</b><p class="small muted" style="margin:2px 0 0">Gere os documentos abaixo.</p></div><div class="list fecho">');
  const min = Math.max(1, Math.round(its.reduce((s, x) => s + x.n * (FE_MIN[x.k] || .5), 0))), x = its[0];
  const g = `<div class="card fe-guia"><span class="eyebrow">Próximo passo · ${its.length} por fazer · cerca de ${min} min no total</span><b>${esc(x.t)}</b><p class="small muted" style="margin:2px 0 8px">${x.k === 'mat' ? esc(x.d) : x.n + ' ' + esc(x.d)}</p><button class="btn primary" data-a="fe-go" data-k="${esc(x.k)}">Fazer agora</button></div>`;
  return h.replace('<div class="list fecho">', g + '<div class="list fecho">'); }; }
