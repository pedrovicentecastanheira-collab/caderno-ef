/* ---------- guarda dos dados: confirmar gravação, registo de eliminações e alarme de perda ---------- */
// Nasceu de «recebi os dados, saí da app e ao voltar tinham desaparecido». Quatro proteções:
// 1. depois de receber ou repor uma cópia, grava já e confirma, lendo do aparelho, que ficou tudo guardado;
// 2. avisa quando este navegador não guarda (modo privado, navegador dentro de outra app, Safari vs ecrã principal);
// 3. cada registo apagado fica anotado (o quê, quando e porquê) em Diagnóstico, para se saber sempre a causa;
// 4. guarda a contagem de turmas, testes de aptidão física, níveis e aulas; se ao abrir ou depois de sincronizar
//    houver menos do que antes, avisa logo e leva às cópias diárias para recuperar o que falta.

/* 1. confirmar a gravação */
// d: a cópia recebida (confirma os registos dela); sem d, confirma todos.
async function syncConfirmar(d) {
  let ok = false;
  try { await Store.gravarTudo(); if (typeof FS !== 'undefined' && FS.on) await fsGuardar(true);
    if (Store.mode === 'idb') { const ks = new Set(await idbReq(Store.tx().getAllKeys())); ok = ['turmas', 'aulas', 'aval'].every(k => Object.keys(d ? d[k] || {} : S[k]).filter(id => S[k][id]).every(id => ks.has(k + ':' + id))); }
    else ok = Store.mode !== 'memory';
  } catch (e) { ok = false; }
  contasGuardar();
  const e = $('#sync-grav'); if (e) { e.className = 'note ' + (ok ? 'ok' : 'bad'); e.textContent = ok ? 'Tudo gravado neste aparelho: pode fechar a app.' : 'Não consegui confirmar que ficou tudo gravado neste aparelho. Não feche a app e receba o ficheiro outra vez.'; }
  if (!ok) logErro('gravação não confirmada depois de receber', 'guarda');
  return ok;
}

/* 2. onde está a app aberta */
const emApp = () => navigator.standalone === true || !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches);
const emOutraApp = () => /FBAN|FBAV|Instagram|WhatsApp|Line\/|GSA\/|; wv\)/.test(navigator.userAgent);
function avisoSitio() {
  if (Store.mode === 'memory') return `<div class="note bad">Este navegador não deixa o caderno guardar nada: ao fechar, perde-se tudo. Abra o caderno no navegador normal (Chrome ou Safari), fora do modo privado.</div>`;
  if (emOutraApp()) return `<div class="note warn">O caderno está aberto dentro de outra app (WhatsApp, Instagram…). Aqui os dados ficam separados do caderno que usa normalmente. Abra o caderno pelo ícone do ecrã principal e receba lá o ficheiro.</div>`;
  if (typeof ehIOS === 'function' && ehIOS() && !emApp()) return `<div class="note warn">Abriu o caderno no Safari. No iPhone e no iPad, o caderno do ecrã principal tem os dados separados do Safari: se usa o ícone do ecrã principal, abra-o e receba lá o ficheiro.</div>`;
  return '';
}
aoArrancar(() => { if (Store.mode === 'memory') setTimeout(() => toast('Atenção: este navegador não guarda os dados do caderno. Ao fechar, perde-se tudo.', 'bad'), 1200); });

/* 3. registo das eliminações */
const APAG_K = 'ef:apagados';
function apagRotulo(k, id) {
  const o = (S[k] || {})[id]; if (!o) return id;
  if (k === 'turmas') return 'Turma ' + (o.nome || '');
  if (k === 'aval') return 'Avaliação · ' + ((S.turmas[o.turmaId] || {}).nome || '?') + ' · ' + perLabel(o.p || 1);
  if (k === 'aulas') return 'Aula · ' + ((S.turmas[o.turmaId] || {}).nome || '?') + ' · ' + (o.data ? fmtDate(o.data, {day:'numeric', month:'short'}) : '');
  return k;
}
{ const _del = Store.del.bind(Store); Store.del = function (k, id) {
  if (['turmas', 'aulas', 'aval'].includes(k)) try {
    const L = JSON.parse(localStorage.getItem(APAG_K) || '[]'); L.push({at:new Date().toISOString(), o:apagRotulo(k, id), de:DEL_ORIGEM || 'neste aparelho'});
    localStorage.setItem(APAG_K, JSON.stringify(L.slice(-150)));
  } catch (e) {}
  return _del(k, id); }; }
function vApagados() {
  let L = []; try { L = JSON.parse(localStorage.getItem(APAG_K) || '[]'); } catch (e) {}
  if (!L.length) return '';
  return `<div class="sec-h"><h2>Registos apagados (${L.length})</h2></div><div class="card"><p class="hint" style="margin:0 0 6px">O que foi apagado, quando e porquê. Se algo desapareceu sem querer, recupere em Cópias e dados › Cópias neste aparelho.</p>
    <div class="tbl-wrap"><table class="small"><thead><tr><th class="l">Quando</th><th class="l">O quê</th><th class="l">Porquê</th></tr></thead><tbody>${L.slice(-40).reverse().map(x => `<tr><td class="l">${esc(fmtDate(x.at.slice(0, 10), {day:'numeric', month:'short'}) + ' ' + new Date(x.at).toTimeString().slice(0, 5))}</td><td class="l">${esc(x.o)}</td><td class="l">${esc(x.de)}</td></tr>`).join('')}</tbody></table></div></div>`;
}
{ const _vd = vDiagnostico; vDiagnostico = function () { return _vd.apply(this, arguments) + vApagados(); }; }

/* 4. alarme de perda */
function contasDe() {
  const c = {turmas:0, fit:0, niv:0, aulas:0, por:{}};
  Object.values(S.turmas).forEach(t => { if (t.arquivada) return; c.turmas++; c.por[t.id] = {nome:t.nome, fit:0, niv:0}; });
  Object.values(S.aval).forEach(v => { const x = c.por[v.turmaId]; if (!x) return;
    const f = Object.values(v.fit || {}).filter(o => o && Object.values(o).some(y => y !== '' && y != null)).length, n = Object.values(v.af || {}).reduce((s, o) => s + Object.keys(o || {}).length, 0);
    x.fit += f; x.niv += n; c.fit += f; c.niv += n; });
  c.aulas = Object.keys(S.aulas).length; return c;
}
function contasGuardar() { if (Store.mode === 'cloud') return; try { localStorage.setItem('ef:contas', JSON.stringify(contasDe())); } catch (e) {} }
function contasFalta(a, b) {   // o que havia em a e não há em b
  const out = [];
  if (b.turmas < a.turmas) out.push(`${a.turmas - b.turmas} ${a.turmas - b.turmas === 1 ? 'turma' : 'turmas'}`);
  Object.entries(a.por || {}).forEach(([id, x]) => { const y = (b.por || {})[id]; if (!y) return;
    if (y.fit < x.fit) out.push(`${x.fit - y.fit} ${x.fit - y.fit === 1 ? 'teste' : 'testes'} de aptidão física do ${x.nome}`);
    if (y.niv < x.niv - 2) out.push(`${x.niv - y.niv} níveis do ${x.nome}`); });
  if (b.aulas < a.aulas - 2) out.push(`${a.aulas - b.aulas} aulas`);
  return out;
}
function alarmePerda(falta, quando) {
  if (!falta.length) return;
  logErro('faltam ' + falta.join(', ') + ' ' + quando, 'guarda');
  openSheet('Faltam dados', `<div class="form"><p><b>${esc(quando[0].toUpperCase() + quando.slice(1))}, faltam:</b></p><ul>${falta.slice(0, 8).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <p class="small">Pode ter sido uma eliminação sua ou de outro aparelho (veja Diagnóstico › Registos apagados). Se não foi de propósito, recupere o que falta de uma cópia diária: escolha a cópia de um dia em que estava tudo e toque em «Recuperar o que falta». Nada do que tem agora se perde.</p></div>`,
    `<button class="btn" data-a="sh-close">Foi de propósito</button><button class="btn primary" data-a="perda-rec">Recuperar o que falta</button>`);
}
A['perda-rec'] = () => { closeSheet(); UI.tab = 'defs'; UI.dsec = 'copias'; render(); setTimeout(() => { if (A['snap-ver']) A['snap-ver'](); const b = $('#snap-box'); if (b) b.scrollIntoView({block:'center'}); }, 100); };
// Ao abrir: compara com o que havia ao sair.
aoArrancar(() => { if (Store.mode === 'cloud') return;
  let a = null; try { a = JSON.parse(localStorage.getItem('ef:contas') || 'null'); } catch (e) {}
  const b = contasDe();
  if (a && a.turmas && !b.turmas) { logErro('ao abrir não havia dados; na última vez havia ' + a.turmas + ' turmas', 'guarda');
    setTimeout(() => openSheet('O caderno abriu vazio', `<div class="form"><p>Da última vez havia ${a.turmas} turmas neste navegador, mas agora os dados não estão cá.</p>
      <p class="small">Acontece quando o sistema apaga os dados do navegador (falta de espaço, limpeza do histórico) ou quando o caderno está aberto noutro sítio (outro navegador, o Safari em vez do ícone do ecrã principal). Recupere do Google Drive ou de um ficheiro de cópia.</p></div>`,
      `<button class="btn" data-a="sh-close">Fechar</button><button class="btn primary" data-a="dsec-go" data-k="sync">Recuperar</button>`), 1500); return; }
  if (a) { const f = contasFalta(a, b); if (f.length) setTimeout(() => alarmePerda(f, 'desde a última vez que usou o caderno'), 1500); }
  contasGuardar();
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && typeof S !== 'undefined' && S && S.turmas) contasGuardar(); });
window.addEventListener('pagehide', () => { if (typeof S !== 'undefined' && S && S.turmas) contasGuardar(); });
// Depois de juntar outro aparelho: compara antes e depois.
{ const _sm = syncMerge; syncMerge = function (d) {
  const a = contasDe(), n = _sm.apply(this, arguments), f = contasFalta(a, contasDe());
  if (f.length) setTimeout(() => alarmePerda(f, 'depois de sincronizar com outro aparelho'), 300);
  contasGuardar(); return n; }; }
{ const _tm = typeof touchAval === 'function' ? touchAval : null; if (_tm) touchAval = function () { const r = _tm.apply(this, arguments); clearTimeout(contasGuardar.t); contasGuardar.t = setTimeout(contasGuardar, 2000); return r; }; }
