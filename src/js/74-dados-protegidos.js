/* ---------- dados protegidos: cifra no aparelho, cópias automáticas verificadas, saúde da app ---------- */

/* 14. Com código de acesso, os dados guardados neste aparelho ficam cifrados (AES-GCM).
   Uma chave aleatória cifra os dados; essa chave fica guardada cifrada com o código (PBKDF2).
   Sem o código, o que está no IndexedDB é ilegível. */
const CDL = {dk:null, esp:null, erro:false};
function cdlCfg() { try { return JSON.parse(localStorage.getItem('ef:cdl') || 'null'); } catch (e) { return null; } }
async function cdlKek(pin, salt) {
  const base = await crypto.subtle.importKey('raw', te.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2', salt, iterations:310000, hash:'SHA-256'}, base, {name:'AES-GCM', length:256}, false, ['encrypt', 'decrypt']);
}
async function cdlGuardarChave(pin) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), kek = await cdlKek(pin, salt);
  const raw = await crypto.subtle.exportKey('raw', CDL.dk), wk = await crypto.subtle.encrypt({name:'AES-GCM', iv}, kek, raw);
  localStorage.setItem('ef:cdl', JSON.stringify({salt:b64(salt), iv:b64(iv), wk:b64(wk), v:1}));
}
async function cdlAbrirChave(pin) {
  const c = cdlCfg(); if (!c) return false;
  try { const kek = await cdlKek(pin, unb64(c.salt)), raw = await crypto.subtle.decrypt({name:'AES-GCM', iv:unb64(c.iv)}, kek, unb64(c.wk));
    CDL.dk = await crypto.subtle.importKey('raw', raw, 'AES-GCM', true, ['encrypt', 'decrypt']); return true; } catch (e) { return false; }
}
async function cdlCifrar(obj) { const iv = crypto.getRandomValues(new Uint8Array(12)); return {_e:1, iv, d:await crypto.subtle.encrypt({name:'AES-GCM', iv}, CDL.dk, te.encode(JSON.stringify(obj)))}; }
async function cdlDecifrar(x) { return JSON.parse(tdec.decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:x.iv}, CDL.dk, x.d))); }
const cdlOn = () => Store.mode === 'idb' && !!CDL.dk;
// regrava tudo o que está em memória (cifrado se houver chave, normal se não)
async function cdlRegravar() { const ps = []; KINDS.forEach(k => Object.values(S[k] || {}).forEach(o => { if (o && o.id) ps.push(Store._write(k, o.id, () => clone(o))); })); await Promise.all(ps); }

{ const _la = Store.loadAll.bind(Store); Store.loadAll = async function () {
  if (this.mode === 'idb' && cdlCfg() && !CDL.dk) {
    if (pinCfg()) await new Promise(res => { CDL.esp = res; });
    else CDL.erro = true;   // não devia acontecer: cifra sem código
  }
  const out = await _la(); if (this.mode !== 'idb') return out;
  let falhou = 0;
  for (const k of KINDS) for (const [id, x] of Object.entries(out[k])) if (x && x._e) {
    if (!CDL.dk) { delete out[k][id]; falhou++; continue; }
    try { out[k][id] = await cdlDecifrar(x); } catch (e) { delete out[k][id]; falhou++; }
  }
  if (falhou) setTimeout(() => toast(`${falhou} ${falhou === 1 ? 'registo cifrado não abriu' : 'registos cifrados não abriram'}. Reponha de uma cópia se faltar alguma coisa.`, 'bad'), 800);
  return out; }; }
{ const _w = Store._write.bind(Store); Store._write = function (k, id, get) {
  if (!cdlOn()) return _w(k, id, get);
  const key = k + ':' + id, prev = this.q[key] || Promise.resolve();
  const p = prev.then(async () => { const body = get ? get() : null; await idbReq(body ? this.tx(true).put(await cdlCifrar(body), key) : this.tx(true).delete(key)); })
    .catch(e => { const c = e && (e.code || e.name); toast(c === 'QuotaExceededError' ? 'Não foi possível guardar: o espaço disponível está cheio.' : 'Não foi possível guardar. Tente de novo.', 'bad'); });
  this.q[key] = p; return p; }; }
// o desbloqueio no arranque abre a chave com o código que acabou de ser aceite
{ const _db = desbloquear; desbloquear = function () {
  if (CDL.esp && !CDL.dk && LOCK.dig) {
    const pin = LOCK.dig, el = $('#lock .lk p'); LOCK.dig = ''; if (el) el.textContent = 'A abrir o caderno…';
    cdlAbrirChave(pin).then(ok => { if (!ok) toast('A chave dos dados não abriu: reponha de uma cópia.', 'bad'); const r = CDL.esp; CDL.esp = null; _db(); r(); });
    return;
  }
  _db(); }; }
// definir ou mudar o código: cifra os dados (ou volta a cifrar a chave com o novo código)
{ const _pg = A['pin-guardar']; A['pin-guardar'] = async el => {
  const pin = ($('#pin-a') || {}).value || '', antes = JSON.stringify(pinCfg()); await _pg(el);
  if (JSON.stringify(pinCfg()) === antes || Store.mode !== 'idb' || !crypto.subtle) return;
  try {
    if (CDL.dk) { await cdlGuardarChave(pin); return; }
    CDL.dk = await crypto.subtle.generateKey({name:'AES-GCM', length:256}, true, ['encrypt', 'decrypt']);
    await cdlGuardarChave(pin); Store.flush(); await cdlRegravar(); render(); toast('Código definido. Os dados deste aparelho ficaram cifrados.');
  } catch (e) { toast('Não foi possível cifrar os dados.', 'bad'); }
}; }
{ const _pt = A['pin-tirar']; A['pin-tirar'] = async el => {
  _pt(el); if (pinCfg() || !CDL.dk) return;
  const dk = CDL.dk; CDL.dk = null; Store.flush();
  try { await cdlRegravar(); localStorage.removeItem('ef:cdl'); toast('Código retirado. Os dados deste aparelho deixaram de estar cifrados.'); render(); }
  catch (e) { CDL.dk = dk; toast('Não foi possível decifrar os dados.', 'bad'); }
}; }
{ const _vp = vPrivacidade; vPrivacidade = function () {
  const h = _vp(), on = cdlOn(), txt = Store.mode !== 'idb' ? '' : on
    ? '<p class="small cdl-st" style="margin:0"><b class="ok-t">🔒 Dados cifrados neste aparelho.</b> Sem o código, o que está guardado é ilegível. Um código de 6 algarismos protege mais do que um de 4.</p>'
    : pinCfg() ? '<p class="small cdl-st" style="margin:0">Para cifrar os dados deste aparelho, mude o código (Mudar o código).</p>' : '<p class="small cdl-st" style="margin:0">Ao definir um código, os dados deste aparelho passam a ficar cifrados.</p>';
  return txt ? h.replace(/<\/div>(\s*<div class="sec-h"><h2>Cópias cifradas<\/h2>)/, txt + '</div>$1') : h; }; }

{ const _la = A['lk-apagar']; A['lk-apagar'] = el => { if (el.dataset.armed) try { indexedDB.deleteDatabase('caderno-ef-copias'); } catch (e) {} return _la(el); }; }

/* 16. Cópia automática semanal guardada no aparelho (até 4), verificada depois de gravada */
const CPA = {db:null};
function cpaDb() { return CPA.db ? Promise.resolve(CPA.db) : new Promise((ok, f) => { const r = indexedDB.open('caderno-ef-copias', 1); r.onupgradeneeded = () => r.result.createObjectStore('c'); r.onsuccess = () => { CPA.db = r.result; ok(CPA.db); }; r.onerror = () => f(r.error); }); }
const cpaSt = async rw => (await cpaDb()).transaction('c', rw ? 'readwrite' : 'readonly').objectStore('c');
const cpaDados = () => ({app:'Caderno EF', versao:1, exportado:new Date().toISOString(), cfg:S.cfg, turmas:S.turmas, aulas:S.aulas, aval:S.aval, fotos:S.fotos, docs:S.docs, hist:S.hist});
const cpaConta = d => ['turmas', 'aulas', 'aval'].map(k => Object.keys(d[k] || {}).length).join('/');
async function cpaLista() { try { const st = await cpaSt(); const [ks, vs] = await Promise.all([idbReq(st.getAllKeys()), idbReq(st.getAll())]); return ks.map((k, i) => ({k, at:vs[i].at, n:vs[i].n, ok:vs[i].ok, z:vs[i].z})).sort((a, b) => b.k.localeCompare(a.k)); } catch (e) { return []; } }
async function cpaFazer(forcar) {
  if (!Store.local || !window.indexedDB || !S || !Object.keys(S.turmas).length) return null;
  const lst = await cpaLista(), dia = today();
  if (!forcar && lst[0] && (new Date(dia) - new Date(lst[0].k.slice(0, 10))) / 864e5 < 7) return null;
  Store.flush(); const dados = cpaDados(), txt = JSON.stringify(dados), n = cpaConta(dados);
  const reg = {at:new Date().toISOString(), n, z:txt.length, ok:false, d:CDL.dk ? await cdlCifrar(dados) : txt};
  const k = dia + '-' + Date.now();
  await idbReq((await cpaSt(true)).put(reg, k));
  // verificação: volta a ler, abre e confere as contagens
  try { const r = await idbReq((await cpaSt()).get(k)); const d = typeof r.d === 'string' ? JSON.parse(r.d) : await cdlDecifrar(r.d); reg.ok = cpaConta(d) === n; } catch (e) { reg.ok = false; }
  await idbReq((await cpaSt(true)).put(reg, k));
  const velhas = (await cpaLista()).slice(4); for (const x of velhas) await idbReq((await cpaSt(true)).delete(x.k));
  if (!reg.ok) toast('A cópia automática não passou na verificação. Faça uma cópia manual (Definições › Cópias).', 'bad');
  return reg;
}
async function cpaRepor(k) {
  const r = await idbReq((await cpaSt()).get(k)); if (!r) return;
  const d = typeof r.d === 'string' ? JSON.parse(r.d) : await cdlDecifrar(r.d);
  saveFile('caderno-ef-copia-automatica-' + k.slice(0, 10) + '.json', new Blob([JSON.stringify(d)], {type:'application/json'}));
  toast('Cópia guardada como ficheiro: abra-a em Definições › Cópias › Repor.');
}
const CPAV = {l:null};
{ const _vc = vCopias; vCopias = function () {
  const h = _vc(); if (Store.mode === 'cloud') return h;
  if (CPAV.l === null) { CPAV.l = []; cpaLista().then(l => { CPAV.l = l; if (UI.tab === 'defs') render(); }); }
  const l = CPAV.l || [];
  return h + `<div class="sec-h"><h2>Cópias neste aparelho</h2></div><div class="card form cpa">
    <p class="small" style="margin:0">O caderno guarda sozinho uma cópia por dia (os últimos 7 dias) e uma por semana, verificada (as últimas 4). Protege contra apagar por engano; não substitui uma cópia fora do aparelho.</p>
    ${Store.mode === 'idb' ? '<div id="snap-box"><button class="btn sm" data-a="snap-ver">Voltar a um dos últimos 7 dias</button></div>' : ''}
    <b class="small">Cópias semanais</b>
    ${l.length ? `<div class="list">${l.map(x => `<div class="li"><span class="fe-i ${x.ok ? 'ok' : 'nx'}">${x.ok ? '✓' : '!'}</span><span class="who col"><b>${esc(fmtDate(x.k.slice(0, 10), {day:'numeric', month:'long'}))}</b><span class="small muted">${x.ok ? 'Verificada' : 'Não passou na verificação'} · ${esc(x.n.replace(/\//g, ' · '))} (turmas · aulas · avaliações)</span></span><button class="btn sm" data-a="cpa-get" data-k="${esc(x.k)}">Guardar como ficheiro</button></div>`).join('')}</div>` : '<p class="hint" style="margin:0">Ainda sem cópias automáticas.</p>'}
    <button class="btn" data-a="cpa-agora">Fazer uma cópia agora</button></div>`; }; }
Object.assign(A, {
  'cpa-agora': async () => { const r = await cpaFazer(true); CPAV.l = await cpaLista(); render(); if (r && r.ok) toast('Cópia feita e verificada.'); },
  'cpa-get': el => cpaRepor(el.dataset.k).catch(() => toast('Não foi possível abrir essa cópia.', 'bad'))
});
setTimeout(() => { const ir = () => cpaFazer(false).catch(() => {}); (window.requestIdleCallback || setTimeout)(ir); }, 9000);

/* 12. Sem rede: o que está guardado e há quanto tempo não há cópia fora do aparelho */
function semCopiaDias() {
  const datas = [lastBackup()]; try { datas.push((localStorage.getItem('ef:lastSync') || '').slice(0, 10)); } catch (e) {}
  if (typeof OD !== 'undefined' && OD.ultimo) datas.push(OD.ultimo.slice(0, 10));
  const d = datas.filter(Boolean).sort().pop(); return d ? Math.floor((new Date(today()) - new Date(d)) / 864e5) : null;
}
function redeEstado() {
  const m = $('#main'); if (!m) return; let el = $('#rede');
  if (navigator.onLine !== false || !CFG || Store.mode === 'cloud') { if (el) el.hidden = true; return; }
  if (!el || el.parentNode !== m) { if (el) el.remove(); el = document.createElement('p'); el.id = 'rede'; el.setAttribute('role', 'status'); m.prepend(el); }
  const d = semCopiaDias();
  el.textContent = 'Sem internet · tudo fica guardado neste aparelho' + (d == null ? ' · ainda sem cópia fora do aparelho' : d > 0 ? ` · última cópia fora há ${d} ${d === 1 ? 'dia' : 'dias'}` : ' · cópia de hoje feita');
  el.hidden = false;
}
addEventListener('online', redeEstado); addEventListener('offline', redeEstado);
aposRender(redeEstado);

/* 17. Saúde da app: erros recentes, cifra, cópias e rapidez, nas Definições › Diagnóstico */
const SAU = {erros:[]};
try { SAU.erros = JSON.parse(localStorage.getItem('ef:erros') || '[]'); } catch (e) {}
function sauErro(msg) { SAU.erros.unshift({at:new Date().toISOString(), m:String(msg).slice(0, 160)}); SAU.erros = SAU.erros.slice(0, 10); try { localStorage.setItem('ef:erros', JSON.stringify(SAU.erros)); } catch (e) {} }
addEventListener('error', e => sauErro(e.message || 'erro'));
addEventListener('unhandledrejection', e => sauErro((e.reason && e.reason.message) || 'promessa rejeitada'));
{ const _vd = vDiagnostico; vDiagnostico = function () {
  const d = semCopiaDias(), l = CPAV.l || [];
  const linhas = [
    ['Cifra dos dados', Store.mode === 'cloud' ? 'Conta Claude (área privada)' : cdlOn() ? '🔒 Ativa' : 'Desligada (defina um código de acesso)'],
    ['Cópia fora do aparelho', d == null ? 'Nunca' : d === 0 ? 'Hoje' : `Há ${d} ${d === 1 ? 'dia' : 'dias'}${d > 7 ? ' ⚠' : ''}`],
    ['Cópias automáticas', Store.mode === 'cloud' ? '—' : l.length ? `${l.length} · ${l[0].ok ? 'a última foi verificada' : 'a última falhou ⚠'}` : 'Ainda nenhuma'],
    ['Rapidez do último ecrã', RENDER_MS + ' ms'],
    ['Erros recentes', SAU.erros.length ? String(SAU.erros.length) : 'Nenhum']
  ];
  const sau = `<div class="sec-h"><h2>Saúde da app</h2></div><div class="card"><div class="diag">${linhas.map(([a, b]) => `<span>${esc(a)}</span><b>${esc(b)}</b>`).join('')}</div>
    ${SAU.erros.length ? `<details class="sau-e"><summary>Ver os erros</summary><ul class="small">${SAU.erros.map(x => `<li>${esc(fmtDate(x.at.slice(0, 10), {day:'numeric', month:'short'}))} ${esc(x.at.slice(11, 16))} · ${esc(x.m)}</li>`).join('')}</ul><button class="btn sm" data-a="sau-limpar">Limpar a lista</button></details>` : ''}</div>`;
  if (CPAV.l === null) { CPAV.l = []; cpaLista().then(x => { CPAV.l = x; if (UI.tab === 'defs') render(); }); }
  const h = _vd(), i = h.indexOf('<div class="sec-h"><h2>Verificação dos dados</h2>'); return i < 0 ? h + sau : h.slice(0, i) + sau + h.slice(i); }; }
A['sau-limpar'] = () => { SAU.erros = []; try { localStorage.removeItem('ef:erros'); } catch (e) {} render(); };
