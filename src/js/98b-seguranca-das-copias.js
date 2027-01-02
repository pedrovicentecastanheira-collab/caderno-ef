/* ---------- segurança máxima das avaliações: eliminações com decisão, cópias longas e cópias no Google Drive ---------- */
// Pedido do professor: «não posso perder dados de avaliação». Regras:
// - nada vindo de outro aparelho se apaga sozinho: fica à espera de «Apagar aqui» ou «Manter» (e o apagado vai para Apagados recentemente);
// - cópias no aparelho: todos os dias dos últimos 30, uma por semana durante 6 meses, uma cópia a cada 30 minutos de trabalho
//   (as últimas 24) e as cópias antes de ações (as últimas 25), sem que umas empurrem as outras para fora;
// - antes de uma sincronização que apague ou reduza dados, fica uma cópia de como estava;
// - no Google Drive, além do dia da semana, fica uma cópia por mês; e todas se podem juntar com «Recuperar o que falta».

/* 1. eliminações vindas de outro aparelho: decide o professor */
function pendRotulo(key) { const i = key.indexOf(FS_SEP), k = key.slice(0, i), id = key.slice(i + 1); return typeof apagRotulo === 'function' ? apagRotulo(k, id) : key; }
function pendValidos() { if (typeof FS === 'undefined' || !FS.pend) return []; FS.pend = FS.pend.filter(x => { const i = x.key.indexOf(FS_SEP), k = x.key.slice(0, i), id = x.key.slice(i + 1); return S[k] && S[k][id]; }); return FS.pend; }
function pendAviso() {
  const n = pendValidos().length, el = $('#pend-apag');
  if (!n) { if (el) el.remove(); return; }
  const d = el || document.createElement('div'); d.id = 'pend-apag'; d.setAttribute('role', 'status');
  d.innerHTML = `<span>Outro aparelho apagou ${n} ${n === 1 ? 'registo' : 'registos'}. Aqui ainda ${n === 1 ? 'está' : 'estão'} guardado${n === 1 ? '' : 's'}.</span><button class="btn primary sm" data-a="pend-ver">Decidir</button>`;
  if (!el) document.body.appendChild(d);
}
function pendApagar(x) {
  const i = x.key.indexOf(FS_SEP), k = x.key.slice(0, i), id = x.key.slice(i + 1), L = S[k] && S[k][id]; if (!L) return;
  if (k === 'aval') lixoGuardar('aval', ((S.turmas[L.turmaId] || {}).nome || '') + ' · ' + perLabel(L.p || 1), L);
  else if (k === 'aulas') lixoGuardar('aula', (S.turmas[L.turmaId] || {}).nome || '', L);
  else if (k === 'turmas') lixoGuardar('turma', L.nome, {turma:L, aulas:Object.values(S.aulas).filter(a => a.turmaId === id), aval:Object.values(S.aval).filter(v => v.turmaId === id), fotos:{}});
  DEL_ORIGEM = 'apagado no outro aparelho (' + String(x.de).slice(-6) + '), confirmado aqui';
  try { FS.merging = true; delete S[k][id]; Store.del(k, id); delete FS.js[x.key]; FS.tomb[x.key] = x.ts; } finally { FS.merging = false; DEL_ORIGEM = null; }
  if (k === 'turmas' && UI.turma === id) UI.turma = Object.keys(S.turmas)[0] || null;
}
function pendManter(x) {   // grava de novo: fica mais recente do que a eliminação e volta aos outros aparelhos
  const i = x.key.indexOf(FS_SEP), k = x.key.slice(0, i), id = x.key.slice(i + 1), L = S[k] && S[k][id]; if (!L) return;
  if (k === 'aval') touchAval(L); else Store.save(k, L);
  const t = Math.max(Date.now(), x.ts + 1);   // mesmo com o relógio do outro aparelho adiantado, «Manter» fica mais recente
  Object.keys(FS.meta).filter(p => p.startsWith(x.key + FS_SEP)).forEach(p => { if (FS.meta[p] <= x.ts) FS.meta[p] = t; });
  FS.meta[x.key + FS_SEP + '_u'] = t;
}
function sheetPend() {
  const xs = pendValidos();
  if (!xs.length) { closeSheet(); toast('Não há eliminações à espera.'); return; }
  openSheet('Eliminações de outro aparelho', `<p class="small">Estes registos foram apagados noutro aparelho. Neste continuam guardados até decidir. Se não tem a certeza, escolha <b>Manter</b>: volta a aparecer nos outros aparelhos.</p>
    <div class="list">${xs.map((x, j) => `<div class="li"><span class="who col"><b>${esc(pendRotulo(x.key))}</b><span class="small muted">apagado a ${esc(fmtDate(new Date(x.ts).toISOString().slice(0, 10), {day:'numeric', month:'short'}))}</span></span>
      <span class="btn-row"><button class="btn sm" data-a="pend-um" data-i="${j}" data-v="manter">Manter</button><button class="btn sm ghost" data-a="pend-um" data-i="${j}" data-v="apagar">Apagar aqui</button></span></div>`).join('')}</div>`,
    `<button class="btn" data-a="pend-todos" data-v="apagar">Apagar todos aqui</button><button class="btn primary" data-a="pend-todos" data-v="manter">Manter todos</button>`);
}
async function pendFazer(xs, v) {
  if (v === 'apagar') await snapAntes('antes-de-apagar');
  xs.forEach(x => v === 'apagar' ? pendApagar(x) : pendManter(x));
  FS.pend = (FS.pend || []).filter(x => !xs.includes(x)); await fsGuardar(true); render(); pendAviso();
  if (pendValidos().length) sheetPend(); else closeSheet();
  toast(v === 'apagar' ? 'Apagado (fica em Apagados recentemente durante 30 dias).' : 'Mantido: segue para os outros aparelhos na próxima sincronização.');
}
Object.assign(A, {
  'pend-ver': () => sheetPend(),
  'pend-um': el => { const x = pendValidos()[+el.dataset.i]; if (x) pendFazer([x], el.dataset.v); },
  'pend-todos': el => { if (el.dataset.v === 'apagar' && !armed(el, 'Confirmar: apagar todos')) return; pendFazer(pendValidos().slice(), el.dataset.v); }
});
{ const _r = render; render = function () { const x = _r.apply(this, arguments); try { pendAviso(); } catch (e) {} return x; }; }

/* 2. cópias no aparelho: guarda longa, sem que umas empurrem as outras */
const SNAP_DIA = /^snap:\d{4}-\d{2}-\d{2}$/, SNAP_HORA = /^snap:\d{4}-\d{2}-\d{2}-às-/;
const snapDados = () => { const d = JSON.parse(JSON.stringify(syncData())); d.fotos = {}; d.semFotos = true; return d; };   // as fotografias não entram (ocupam muito e não são avaliação)
async function snapArrumar() {
  const ks = await snapLista(), apagar = [], hoje = today();
  const dias = ks.filter(k => SNAP_DIA.test(k)), horas = ks.filter(k => SNAP_HORA.test(k)), acoes = ks.filter(k => !SNAP_DIA.test(k) && !SNAP_HORA.test(k));
  const semanas = new Set();
  dias.forEach(k => { const d = k.slice(5), idade = diasAte(d) * -1;
    if (idade <= 30) return; if (idade > 183) { apagar.push(k); return; }
    const s = segunda(d); if (semanas.has(s)) apagar.push(k); else semanas.add(s); });
  apagar.push(...horas.slice(24), ...acoes.slice(25));
  for (const k of apagar) { try { await idbReq(Store.tx(true).delete(k)); } catch (e) {} }
  return apagar.length;
}
snapFazer = async function () {
  if (Store.mode !== 'idb' || !Object.keys(S.turmas || {}).length) return; const k = 'snap:' + today(), ks = await snapLista();
  try { if (!ks.includes(k)) await idbReq(Store.tx(true).put(snapDados(), k)); await snapArrumar(); } catch (e) {}
};
snapAntes = async function (motivo) { if (Store.mode !== 'idb') return; try { await idbReq(Store.tx(true).put(snapDados(), 'snap:' + today() + '-' + motivo)); } catch (e) {} };
// De 30 em 30 minutos de trabalho com alterações: uma cópia (as últimas 24).
let SNAP_MUDOU = false;
{ const _s = Store.save.bind(Store); Store.save = function (k) { if (['turmas', 'aulas', 'aval'].includes(k)) SNAP_MUDOU = true; return _s.apply(Store, arguments); }; }
setInterval(async () => { if (!SNAP_MUDOU || Store.mode !== 'idb' || typeof S === 'undefined' || !S || !S.turmas) return; SNAP_MUDOU = false;
  const h = new Date(), k = 'snap:' + today() + '-às-' + String(h.getHours()).padStart(2, '0') + 'h' + String(h.getMinutes()).padStart(2, '0');
  try { await idbReq(Store.tx(true).put(snapDados(), k)); await snapArrumar(); } catch (e) {} }, 30 * 60000);
// Voltar a um dia: as fotografias de agora ficam (a cópia não as tem).
{ const _rg = A['restore-go']; A['restore-go'] = async function () { const d = A._pending; if (d && d.semFotos) d.fotos = Object.assign({}, S.fotos); return _rg.apply(this, arguments); }; }

/* 3. antes de uma sincronização que apague ou reduza dados: cópia de como estava */
{ const _sm = syncMerge; syncMerge = function (d) {
  if (Store.mode !== 'idb') return _sm.apply(this, arguments);
  let antes = null; try { antes = snapDados(); } catch (e) {}
  const c0 = contasDe(), p0 = (FS.pend || []).length, n = _sm.apply(this, arguments);
  if (antes && (contasFalta(c0, contasDe()).length || (FS.pend || []).length > p0)) {
    const h = new Date(); idbReq(Store.tx(true).put(antes, 'snap:' + today() + '-antes-de-sincronizar-' + String(h.getHours()).padStart(2, '0') + 'h' + String(h.getMinutes()).padStart(2, '0'))).catch(() => {}); }
  return n; }; }

/* 4. Google Drive: cópia por mês e «Recuperar o que falta» de qualquer cópia */
{ const _ge = gdEnviar; gdEnviar = async function (nome, txt) { const r = await _ge.apply(this, arguments);
  if (nome === 'caderno-ef.json') { try { await _ge('caderno-ef-mes-' + today().slice(0, 7) + '.json', txt); } catch (e) {} } return r; }; }
async function gdCopias() {
  const box = $('#gd-copias'); if (!box) return; box.innerHTML = '<p class="small muted">A procurar as cópias no Google Drive…</p>';
  try { const pasta = await gdPasta(), L = await gdApi('GET', GD_API + 'files?' + new URLSearchParams({q:`'${pasta}' in parents and trashed=false and name contains 'caderno-ef'`, fields:'files(id,name,modifiedTime)', pageSize:'100'}));
    const fs = (L.files || []).filter(f => /^caderno-ef.*\.json$/.test(f.name)).sort((a, b) => b.modifiedTime.localeCompare(a.modifiedTime));
    box.innerHTML = fs.length ? `<p class="small" style="margin:0 0 6px"><b>Recuperar o que falta</b> junta ao caderno o que a cópia tem e aqui falta, sem apagar nada.</p><div class="list">${fs.map(f => `<div class="li"><span class="who col"><b>${esc(f.name.replace(/^caderno-ef-?/, '').replace('.json', '').replace('mes-', 'mês ') || 'a mais recente')}</b><span class="small muted">${esc(fmtDate(f.modifiedTime.slice(0, 10), {day:'numeric', month:'short', year:'numeric'}) + ' ' + new Date(f.modifiedTime).toTimeString().slice(0, 5))}</span></span><button class="btn sm" data-a="gd-junta" data-id="${esc(f.id)}">Recuperar o que falta</button></div>`).join('')}</div>` : '<p class="small muted">Ainda não há cópias no Google Drive.</p>';
  } catch (e) { box.innerHTML = `<p class="small bad">${esc(e && e.gd ? gdMotivo(e) : 'Não foi possível ver as cópias do Google Drive.')}</p>`; }
}
Object.assign(A, {
  'gd-copias': () => gdCopias(),
  'gd-junta': async el => { if (!armed(el, 'Confirmar')) return;
    try { const d = await gdLer(el.dataset.id); if (!d || d.app !== 'Caderno EF') throw new Error('ficheiro'); await snapAntes('antes-de-recuperar'); const n = snapRecuperar(d); render();
      const ok = await syncConfirmar(d); toast(n ? `Recuperei ${n} ${n === 1 ? 'registo' : 'registos'} da cópia do Google Drive.` + (ok ? '' : ' Não consegui confirmar a gravação: não feche a app.') : 'Esta cópia não tem nada que falte no caderno.', ok ? '' : 'bad'); }
    catch (e) { toast('Não foi possível ler essa cópia do Google Drive.', 'bad'); } }
});
