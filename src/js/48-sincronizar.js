/* ---------- sincronizar entre aparelhos ---------- */
// Três caminhos, do mais simples ao mais manual:
// 1) a versão na conta Claude, que já guarda tudo na conta e é igual em qualquer aparelho;
// 2) enviar e receber um ficheiro de sincronização: junta registo a registo e fica a versão mais recente de cada um;
// 3) no computador (Chrome ou Edge), ligar o caderno a um ficheiro numa pasta do Google Drive ou do OneDrive:
//    grava-o sozinho a cada alteração e, ao abrir, junta o que lá estiver de mais recente.
const SYNC = {h:null, ok:false, t:null, quando:null};
let syncData = () => { Store.flush(); return {app:'Caderno EF', versao:1, sync:true, exportado:new Date().toISOString(), cfg:S.cfg, turmas:S.turmas, aulas:S.aulas, aval:S.aval, fotos:S.fotos, docs:S.docs, hist:S.hist}; };
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
// Junta duas versões do mesmo registo sem perder o que só uma delas tem: nos valores que as duas têm, fica o da mais
// recente; nas listas de alunos (objetos com id), junta aluno a aluno.
const ehObj = x => x && typeof x === 'object' && !Array.isArray(x);
function juntarFundo(novo, velho) {
  if (ehObj(novo) && ehObj(velho)) { const out = clone(velho); Object.keys(novo).forEach(k => { out[k] = k in velho ? juntarFundo(novo[k], velho[k]) : clone(novo[k]); }); return out; }
  if (Array.isArray(novo) && Array.isArray(velho) && novo.length && velho.length && novo.concat(velho).every(x => ehObj(x) && x.id != null)) {
    const ids = new Set(novo.map(x => x.id)); return novo.map(x => { const y = velho.find(z => z.id === x.id); return y ? juntarFundo(x, y) : clone(x); }).concat(clone(velho.filter(x => !ids.has(x.id)))); }
  return clone(novo);
}
// Junta uma cópia sem o registo campo a campo (cópias de segurança, versões antigas, conta Claude): turmas, aulas e
// avaliações juntam-se valor a valor (o que só existe de um lado nunca se perde); fotografias, documentos e histórico,
// fica a versão mais recente.
function syncMerge(d) {
  migrate(d); let n = 0;
  for (const k of ['turmas', 'aulas', 'aval', 'fotos', 'docs', 'hist']) Object.values(d[k] || {}).forEach(o => { if (!o || !o.id) return; const cur = S[k][o.id];
    let novo = null;
    if (!cur) novo = o;
    else if (['turmas', 'aulas', 'aval'].includes(k)) { const rec = (o._u || 0) > (cur._u || 0), j = rec ? juntarFundo(o, cur) : juntarFundo(cur, o); j._u = Math.max(o._u || 0, cur._u || 0); if (JSON.stringify(j) !== JSON.stringify(cur)) novo = j; }
    else if ((o._u || 0) > (cur._u || 0)) novo = o;
    if (novo) { S[k][o.id] = novo; if (k === 'aval') SHADOW[novo.id] = clone(novo); Store.save(k, novo, true); n++; } });
  const g = d.cfg && d.cfg.geral; if (g && (g._u || 0) > (CFG._u || 0)) { S.cfg.geral = g; CFG = g; CFG.fit = Object.assign(clone(FITREF), CFG.fit || {}); while (CFG.per.length < 3) CFG.per.push({ini:'', fim:''}); Store.save('cfg', CFG, true); n++; }
  if (!S.turmas[UI.turma]) UI.turma = Object.keys(S.turmas)[0] || null;
  return n;
}
const syncAgora = () => { SYNC.quando = new Date().toISOString(); lsSet('ef:lastSync', SYNC.quando); lsSet('ef:lastBackup', today()); };
async function syncReceber(file) {
  const d = await lerCopia(file); if (!d) return;
  const n = syncMerge(d); syncAgora(); render(); toast(n ? `Sincronizado: ${n} ${n === 1 ? 'registo atualizado' : 'registos atualizados'}.` : 'Já estava tudo igual.');
}
/* ficheiro ligado (File System Access API) */
const fsOk = () => typeof window.showSaveFilePicker === 'function' && Store.mode === 'idb';
async function syncHandleGet() { try { return await idbReq(Store.tx().get('sync:handle')); } catch (e) { return null; } }
async function syncHandleSet(h) { try { await idbReq(h ? Store.tx(true).put(h, 'sync:handle') : Store.tx(true).delete('sync:handle')); } catch (e) {} }
async function syncPerm(ask) { if (!SYNC.h) return false; try { const o = {mode:'readwrite'}; let p = await SYNC.h.queryPermission(o); if (p !== 'granted' && ask) p = await SYNC.h.requestPermission(o); SYNC.ok = p === 'granted'; } catch (e) { SYNC.ok = false; } return SYNC.ok; }
async function syncLer() {
  try { const f = await SYNC.h.getFile(); if (!f.size) return 0; const d = JSON.parse(await f.text()); return d && d.app === 'Caderno EF' ? syncMerge(d) : 0; } catch (e) { return 0; }
}
async function syncEscrever() {
  if (!SYNC.h || !SYNC.ok) return; try { const w = await SYNC.h.createWritable(); await w.write(JSON.stringify(syncData())); await w.close(); syncAgora(); } catch (e) { SYNC.ok = false; toast('Não foi possível gravar o ficheiro de sincronização. Volte a ligá-lo em Definições › Sincronizar.', 'bad'); }
}
async function syncLigado(ask) {
  if (!await syncPerm(ask)) { render(); return; }
  const n = await syncLer(); await syncEscrever(); render(); if (n) toast(`Sincronizado com o ficheiro: ${n} ${n === 1 ? 'registo atualizado' : 'registos atualizados'}.`);
}
// Depois de cada alteração, grava o ficheiro ligado (no máximo de 8 em 8 segundos).
const _save = Store.save.bind(Store);
Store.save = function (k, obj, keep) { _save(k, obj, keep); if (SYNC.h && SYNC.ok) { clearTimeout(SYNC.t); SYNC.t = setTimeout(syncEscrever, 8000); } };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && SYNC.h && SYNC.ok) { clearTimeout(SYNC.t); syncEscrever(); } else if (document.visibilityState === 'visible' && SYNC.h && SYNC.ok) syncLigado(false); });
aoArrancar(() => {
  SYNC.quando = lsGet('ef:lastSync');
  if (fsOk()) syncHandleGet().then(h => { if (h) { SYNC.h = h; syncLigado(false); } });
});

function vSync() {
  const cloud = Store.mode === 'cloud', q = SYNC.quando ? fmtDate(SYNC.quando.slice(0, 10), {day:'numeric', month:'long'}) + ' às ' + SYNC.quando.slice(11, 16) : 'nunca';
  let h = `<div class="sec-h"><h2>Sincronizar</h2></div>
    <div class="card sync-st ${cloud ? 'ok' : 'warn'}"><b>${cloud ? 'Este caderno sincroniza sozinho' : 'Este caderno só existe neste aparelho'}</b><p class="small" style="margin:4px 0 0">${cloud ? 'Está guardado na sua conta Claude: é o mesmo no telemóvel e no computador, sempre que o abrir com a sua conta.' : 'O que registar aqui não aparece noutro aparelho até sincronizar. O mais simples é ligar o Google Drive (acima); também pode usar as formas abaixo.'}</p></div>`;
  h += `<div class="card form"><b>${cloud ? '' : '1. '}Enviar e receber entre aparelhos</b><p class="small" style="margin:0">Envie um ficheiro (email, WhatsApp…). Ao receber, fica o mais recente de cada registo.</p>
    <div class="btn-row"><button class="btn primary" data-a="sync-env">Enviar para o outro aparelho</button><button class="btn" data-a="sync-rec">Receber de outro aparelho</button></div>
    <p class="hint" style="margin:0">Última sincronização neste aparelho: ${esc(q)}.</p></div>`;
  if (fsOk()) h += `<div class="card form"><b>2. Ficheiro ligado (computador)</b><p class="small" style="margin:0">O caderno grava sozinho um ficheiro numa pasta do Drive deste computador.</p>
    ${SYNC.h ? `<p class="small" style="margin:0"><b>Ligado a:</b> ${esc(SYNC.h.name)} · ${SYNC.ok ? '<span class="ok-t">a sincronizar</span>' : '<span class="bad-t">precisa de autorização</span>'}</p><div class="btn-row">${SYNC.ok ? '<button class="btn" data-a="sync-fs-go">Sincronizar agora</button>' : '<button class="btn primary" data-a="sync-fs-auth">Autorizar e sincronizar</button>'}<button class="btn ghost" data-a="sync-fs-off">Desligar</button></div>` : '<button class="btn" data-a="sync-fs">Ligar a um ficheiro</button>'}</div>`;
  return h;
}
Object.assign(A, {
  'sync-env': () => { saveFile('caderno-ef-sincronizar-' + today() + '.json', new Blob([JSON.stringify(syncData())], {type:'application/json'})); syncAgora(); render(); },
  'sync-rec': () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = () => { if (i.files[0]) syncReceber(i.files[0]); }; i.click(); },
  'sync-fs': async () => { try { const h = await window.showSaveFilePicker({suggestedName:'caderno-ef-sincronizar.json', types:[{description:'Caderno EF', accept:{'application/json':['.json']}}]}); SYNC.h = h; await syncHandleSet(h); await syncLigado(true); toast('Ficheiro ligado: o caderno passa a gravá-lo sozinho.'); } catch (e) { if (e && e.name !== 'AbortError') toast('Não foi possível ligar o ficheiro.', 'bad'); } },
  'sync-fs-auth': () => syncLigado(true),
  'sync-fs-go': () => syncLigado(false),
  'sync-fs-off': async () => { SYNC.h = null; SYNC.ok = false; await syncHandleSet(null); render(); toast('Ficheiro desligado.'); }
});
document.addEventListener('change', e => { const el = e.target; if (el.dataset && el.dataset.in === 'sync-url') { const v = el.value.trim(); CFG.syncUrl = /^https:\/\//.test(v) ? v : ''; Store.save('cfg', CFG); render(); } });
