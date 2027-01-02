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
  const antes = new Set(Object.keys(S.turmas));
  const n = syncMerge(d); syncAgora(); render(); syncResumo(d, n, antes);
  if (typeof syncConfirmar === 'function') await syncConfirmar(d);
}
// Nome do ficheiro a enviar: com a hora, para se saber qual é o mais recente quando há vários no mesmo dia.
const syncNome = () => { const x = new Date(), h = String(x.getHours()).padStart(2, '0') + 'h' + String(x.getMinutes()).padStart(2, '0'); return `caderno-ef-sincronizar-${today()}-${h}.json`; };
// Alunos com testes de aptidão física numa avaliação (v.fit), contando só os que têm algum valor.
const syncFitAlunos = v => Object.values((v && v.fit) || {}).filter(o => o && typeof o === 'object' && Object.values(o).some(x => x !== '' && x != null)).length;
// Depois de receber: de quando é o ficheiro, o que trouxe por turma (testes de aptidão física incluídos) e as turmas
// com o mesmo nome que ficaram em duplicado (criadas ou importadas à parte em cada aparelho), com a opção de as juntar.
function syncResumo(d, n, antes) {
  SYNC.ult = d; let falta = false; const nFalta = syncTrazerFalta(d, true);
  const quando = d.exportado ? new Date(d.exportado) : null, horas = quando ? (Date.now() - quando) / 36e5 : null;
  const linhas = Object.values(d.turmas || {}).filter(t => t && t.id && S.turmas[t.id]).map(t => {
    const vs = Object.values(d.aval || {}).filter(v => v && v.turmaId === t.id), fitF = vs.reduce((s, v) => s + syncFitAlunos(v), 0);
    const fitA = Object.values(S.aval).filter(v => v.turmaId === t.id).reduce((s, v) => s + syncFitAlunos(v), 0); if (fitF > fitA) falta = true;
    return `<tr><th scope="row" class="l">${esc(t.nome || '')}</th><td>${fitF}</td><td>${fitA}</td></tr>`; });
  const dups = Object.values(S.turmas).filter(t => !antes.has(t.id)).map(t => [t, Object.values(S.turmas).find(o => o.id !== t.id && antes.has(o.id) && norm(o.nome) === norm(t.nome))]).filter(([, o]) => o);
  const body = `<p>${n ? `<b>${n} ${n === 1 ? 'registo atualizado' : 'registos atualizados'}.</b>` : '<b>Já estava tudo igual.</b>'} ${quando ? `Ficheiro enviado a ${esc(fmtDate(d.exportado.slice(0, 10), {day:'numeric', month:'long'}))} às ${esc(String(quando.getHours()).padStart(2, '0') + ':' + String(quando.getMinutes()).padStart(2, '0'))}.` : ''}</p>
    ${horas != null && horas > 12 ? `<div class="note warn">Este ficheiro tem mais de ${horas >= 48 ? Math.floor(horas / 24) + ' dias' : Math.floor(horas) + ' horas'}. Se enviou outro mais recente, escolha esse (o nome tem a data e a hora).</div>` : ''}
    ${dups.map(([t, o]) => `<div class="note warn"><b>Ficou com duas turmas «${esc(o.nome)}».</b> Foram criadas ou importadas à parte em cada aparelho, por isso o caderno trata-as como turmas diferentes e os dados de uma não aparecem na outra.<div class="btn-row" style="margin-top:6px"><button class="btn primary" data-a="sync-juntar-ver" data-de="${esc(t.id)}" data-para="${esc(o.id)}">Juntar numa só</button></div></div>`).join('')}
    ${linhas.length ? `<div class="tbl-wrap"><table class="pd-t"><thead><tr><th scope="col" class="l">Turma</th><th scope="col">Alunos com testes de aptidão física no ficheiro</th><th scope="col">Neste aparelho agora</th></tr></thead><tbody>${linhas.join('')}</tbody></table></div>` : ''}
    ${nFalta ? `<div class="note warn"><b>${falta ? 'Há testes no ficheiro que não ficaram neste aparelho.' : `Há dados no ficheiro que não ficaram neste aparelho (${nFalta} ${nFalta === 1 ? 'registo' : 'registos'}: níveis, aulas, testes…).`}</b> Este aparelho tem registado que os apagou depois (pode ter sido uma sincronização antiga com erro). Se os quer aqui, traga-os: o que já existe neste aparelho não muda.<div class="btn-row" style="margin-top:6px"><button class="btn primary" data-a="sync-falta">Trazer do ficheiro o que falta aqui</button></div></div>` : ''}
    <p class="hint">Se um número estiver a 0 no ficheiro, os testes não vinham nele: no outro aparelho, envie de novo e escolha aqui esse ficheiro.</p>`;
  const grav = `<div id="sync-grav" class="note" role="status">A gravar neste aparelho…</div>` + (typeof avisoSitio === 'function' ? avisoSitio() : '');
  openSheet('Recebido de outro aparelho', grav + body, '<button class="btn primary" data-a="sh-close">Concluído</button>');
}
// Traz do ficheiro recebido tudo o que falta neste aparelho (turmas, aulas e avaliações), mesmo que aqui esteja
// registado como apagado; o que já existe aqui fica como está. Fica com a hora de agora, para seguir para os outros aparelhos.
function syncTrazerFalta(d, soContar) {
  let n = 0; const now = Date.now();
  ['turmas', 'aulas', 'aval'].forEach(k => Object.values((d && d[k]) || {}).forEach(R => { if (!R || !R.id) return; const L = S[k][R.id];
    if (!L) { if (k === 'turmas' || (R.turmaId && S.turmas[R.turmaId])) { if (soContar) { n++; return; } const o = clone(R); o._u = now; S[k][o.id] = o; if (k === 'aval') SHADOW[o.id] = clone(o); Store.save(k, o); n++; } return; }
    const j = juntarFundo(L, R); j._u = L._u || 0; if (JSON.stringify(j) === JSON.stringify(L)) return;
    if (soContar) { n++; return; }
    j._u = Math.max(L._u || 0, now); S[k][R.id] = j; if (k === 'aval') SHADOW[j.id] = clone(j); Store.save(k, j); n++; }));
  return n;
}
// Junta a turma «de» (vinda do outro aparelho) à turma «para» (deste): os alunos com o mesmo nome passam a ser o mesmo
// aluno; avaliações, aulas, fotografias e documentos mudam de turma. Em valores diferentes no mesmo campo, fica o daqui.
function syncJuntarTurmas(de, para) {
  const A1 = S.turmas[de], B = S.turmas[para]; if (!A1 || !B) return 0; const map = {[de]:para};
  (A1.alunos || []).forEach(a => { const b = (B.alunos || []).find(x => norm(x.nome) === norm(a.nome)); if (b) map[a.id] = b.id; else (B.alunos = B.alunos || []).push(clone(a)); });
  const troca = x => Array.isArray(x) ? x.map(troca) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [map[k] || k, troca(v)])) : typeof x === 'string' && map[x] ? map[x] : x;
  let n = 0;
  Object.values(S.aval).filter(v => v.turmaId === de).forEach(v => { const w = troca(v); w.id = para + '_' + v.p; w.turmaId = para;
    const cur = S.aval[w.id], j = cur ? juntarFundo(cur, w) : w; j.id = w.id; j.turmaId = para; j._u = Date.now(); S.aval[j.id] = j; SHADOW[j.id] = clone(j); Store.save('aval', j, true);
    delete S.aval[v.id]; Store.del('aval', v.id); n++; });
  Object.values(S.aulas).filter(a => a.turmaId === de).forEach(a => { const w = troca(a); w.turmaId = para; S.aulas[w.id] = w; Store.save('aulas', w); n++; });
  Object.values(S.docs || {}).filter(o => o && o.turmaId === de).forEach(o => { o.turmaId = para; Store.save('docs', o); });
  Object.keys(S.fotos || {}).forEach(id => { if (map[id] && map[id] !== id) { const f = clone(S.fotos[id]); f.id = map[id]; if (!S.fotos[f.id]) { S.fotos[f.id] = f; Store.save('fotos', f); } delete S.fotos[id]; Store.del('fotos', id); } });
  Store.save('turmas', B); delete S.turmas[de]; Store.del('turmas', de); if (UI.turma === de) UI.turma = para;
  return n;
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
  'sync-falta': () => { const d = SYNC.ult; if (!d) return; const n = syncTrazerFalta(d); render(); syncResumo(d, n, new Set(Object.keys(S.turmas)));
    toast(n ? 'Feito. Envie agora deste aparelho para o outro, para ficarem iguais.' : 'Não havia nada a trazer.'); },
  'sync-juntar': el => { const t = S.turmas[el.dataset.para]; if (!t || !S.turmas[el.dataset.de]) return; syncJuntarTurmas(el.dataset.de, el.dataset.para); closeSheet(); render();
    toast(`Turma «${t.nome}» junta numa só. Envie agora deste aparelho para o outro, para ficarem iguais.`); },
  'sync-env': () => { saveFile(syncNome(), new Blob([JSON.stringify(syncData())], {type:'application/json'})); syncAgora(); render(); },
  'sync-rec': () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = () => { if (i.files[0]) syncReceber(i.files[0]); }; i.click(); },
  'sync-fs': async () => { try { const h = await window.showSaveFilePicker({suggestedName:'caderno-ef-sincronizar.json', types:[{description:'Caderno EF', accept:{'application/json':['.json']}}]}); SYNC.h = h; await syncHandleSet(h); await syncLigado(true); toast('Ficheiro ligado: o caderno passa a gravá-lo sozinho.'); } catch (e) { if (e && e.name !== 'AbortError') toast('Não foi possível ligar o ficheiro.', 'bad'); } },
  'sync-fs-auth': () => syncLigado(true),
  'sync-fs-go': () => syncLigado(false),
  'sync-fs-off': async () => { SYNC.h = null; SYNC.ok = false; await syncHandleSet(null); render(); toast('Ficheiro desligado.'); }
});
document.addEventListener('change', e => { const el = e.target; if (el.dataset && el.dataset.in === 'sync-url') { const v = el.value.trim(); CFG.syncUrl = /^https:\/\//.test(v) ? v : ''; Store.save('cfg', CFG); render(); } });
