/* ---------- mais rápido na aula e mais fiável ---------- */

/* 4. Atalhos no ícone (manifesto: ?ir=aula | pres | obs) */
function turmaDeAgora() { const {cur, next, all} = slotsAgora(); const x = cur || next || all[0]; return x ? x.t : turma(); }
function irAtalho(k) {
  const t = turmaDeAgora(); if (!t) return; UI.turma = t.id;
  if (k === 'aula' || k === 'pres') { if (k === 'pres') UI.mstep = 'durante'; maulaAbrir(t, today()); if (k === 'pres') { UI.mstep = 'durante'; render(); } }
  else if (k === 'obs') { render(); obsRapida(); }
}
(function atalho() {
  const k = new URLSearchParams(location.search).get('ir'); if (!k) return;
  if (typeof CFG === 'undefined' || !CFG || !S || !S.cfg) { setTimeout(atalho, 300); return; }
  history.replaceState(null, '', location.pathname + location.hash); irAtalho(k);
})();

/* 5. Desfazer em vez de confirmar duas vezes (as ações perigosas continuam a pedir confirmação) */
const CONFIRMA_SEMPRE = /^(gd-|od-|lk-|wipe|reset|restore|demo|cifra|arq|na-|sync-|snap-rest|dados-|apagar-tudo|imp-|ki-exit|pin-|diag-arrumar|obs-sug|obs-auto|ao-)/;
const UNDO_K = ['turmas', 'aulas', 'aval', 'docs', 'hist'];
function undoFoto() {
  const s = {cfg:JSON.stringify(CFG), fotos:Object.assign({}, S.fotos)}; UNDO_K.forEach(k => { s[k] = {}; Object.values(S[k] || {}).forEach(o => { s[k][o.id] = JSON.stringify(o); }); }); return s;
}
function undoRepor(s) {
  let n = 0;
  UNDO_K.forEach(k => { const cur = S[k] || {};
    Object.keys(cur).forEach(id => { if (!(id in s[k])) { delete cur[id]; Store.del(k, id); n++; } });
    Object.entries(s[k]).forEach(([id, js]) => { if (!cur[id] || JSON.stringify(cur[id]) !== js) { cur[id] = JSON.parse(js); Store.save(k, cur[id]); n++; } }); });
  Object.keys(S.fotos).forEach(id => { if (!(id in s.fotos)) { delete S.fotos[id]; Store.del('fotos', id); n++; } });
  Object.entries(s.fotos).forEach(([id, f]) => { if (S.fotos[id] !== f) { S.fotos[id] = f; Store.save('fotos', f); n++; } });
  if (JSON.stringify(CFG) !== s.cfg) { Object.keys(CFG).forEach(k => delete CFG[k]); Object.assign(CFG, JSON.parse(s.cfg)); Store.save('cfg', CFG); n++; }
  return n;
}
function undoBarra(txt, s) {
  let b = $('#undo-bar'); if (!b) { b = document.createElement('div'); b.id = 'undo-bar'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
  b.innerHTML = `<span>${esc(txt)}</span><button class="btn sm" data-a="undo-go">Desfazer</button>`; b.hidden = false; b._s = s;
  clearTimeout(undoBarra.t); undoBarra.t = setTimeout(() => { b.hidden = true; b._s = null; }, 7000);
}
{ const _armed = armed; armed = function (el, label) {
  const a = (el && el.dataset && el.dataset.a) || '';
  if (CONFIRMA_SEMPRE.test(a) || el.dataset.armed) return _armed(el, label);
  const s = undoFoto(), txt = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40) || 'Feito';
  setTimeout(() => undoBarra(txt + ' · feito', s), 0); return true;
}; }
A['undo-go'] = () => { const b = $('#undo-bar'); if (!b || !b._s) return; const n = undoRepor(b._s); b._s = null; b.hidden = true; render(); toast(n ? 'Desfeito.' : 'Nada para desfazer.'); };

/* 6. Observação rápida: fotografia → competência → ✓ ou ✗ (3 toques) */
const OR = {aid:null, m:null};
function orComps(t, aid, m) {
  const v = avalOf(t.id, UI.p), tk = ((v.comp || {})[aid] || {})[m] || {}, ord = {I:0, E:1, A:2};
  return compsOf(t.ciclo, m).filter(c => contaNivel(c) && !tk[c.id]).sort((a, b) => (ord[a.k] ?? 3) - (ord[b.k] ?? 3)).slice(0, 6);
}
function obsRapida() {
  const t = turma(); if (!t) return; const ms = matsOf(t, UI.p); OR.m = OR.m && ms.includes(OR.m) ? OR.m : (udAtual(t, UI.p) || ms[0]);
  const als = alunosOf(t).filter(al => { const a = aulasOf(t.id).find(x => x.data === today()); return !a || !['F', 'D'].includes((a.presencas || {})[al.id]); });
  let body, foot = '';
  if (!OR.m) body = `<p class="hint">Escolha primeiro as matérias do período (Turma › Planear).</p>`;
  else if (!OR.aid) body = `<div class="or-mats chips">${ms.map(m => `<button class="chip ${m === OR.m ? 'on' : ''}" data-a="or-m" data-k="${esc(m)}">${esc(m)}</button>`).join('')}</div>
    <div class="or-grid">${als.map(al => `<button class="or-al" data-a="or-al" data-id="${esc(al.id)}">${avatar(al, 'lg')}<span>${esc(nome2(al.nome))}</span></button>`).join('')}</div>`;
  else { const al = alunosOf(t).find(x => x.id === OR.aid), cs = orComps(t, OR.aid, OR.m), ev = evMap(avalOf(t.id, UI.p), OR.aid, OR.m);
    body = `<div class="or-who">${avatar(al, 'lg')}<div><b>${esc(al.nome)}</b><div class="muted small">${esc(OR.m)} · ${esc(LVN[(lvOf(avalOf(t.id, UI.p), al.id, OR.m) || {}).l] || 'sem nível')}</div></div></div>
      ${cs.length ? `<div class="list or-cs">${cs.map(c => { const h = (ev[c.id] || []).find(x => x[0] === today()); return `<div class="li or-c"><span class="who">${esc(cAluno(t.ciclo, OR.m, c))}</span>
        <button class="btn or-ok${h && h[1] ? ' on' : ''}" data-a="or-ev" data-c="${esc(c.id)}" data-v="1" aria-label="Conseguiu">✓</button><button class="btn or-no${h && !h[1] ? ' on' : ''}" data-a="or-ev" data-c="${esc(c.id)}" data-v="0" aria-label="Ainda não">✗</button></div>`; }).join('')}</div>` : '<p class="hint">Já tem todas as competências desta matéria.</p>'}`;
    foot = `<button class="btn" data-a="or-volta">‹ Outro aluno</button>`; }
  const tit = 'Observação rápida';
  if ($('#sheet').hidden) openSheet(tit, `<div class="form or">${body}</div>`, foot); else updSheet(`<div class="form or">${body}</div>`, foot);
}
Object.assign(A, {
  'obs-rapida': () => { OR.aid = null; obsRapida(); },
  'or-m': el => { OR.m = el.dataset.k; obsRapida(); },
  'or-al': el => { OR.aid = el.dataset.id; obsRapida(); },
  'or-volta': () => { OR.aid = null; obsRapida(); },
  'or-ev': el => { const t = turma(); evAdd(t, today(), OR.aid, OR.m, el.dataset.c, +el.dataset.v); obsRapida(); }
});
// botão no Início (aula de agora) e na aula
{ const _vi = vInicio; vInicio = function () { const h = _vi(); return turma() && (turma().alunos || []).length ? h.replace(/(<div class="card nowc">[\s\S]*?<div class="btn-row">)/, '$1<button class="btn" data-a="obs-rapida">Observação rápida</button>') : h; }; }

/* 9. Aviso claro quando não há cópia há mais de 7 dias */
function diasSemCopia() { const lb = lastBackup(); return lb ? Math.floor((new Date(today()) - new Date(lb)) / 864e5) : null; }
{ const _vi = vInicio; vInicio = function () {
  const h = _vi(); if (Store.mode === 'cloud' || !Object.keys(S.aulas).length) return h;
  const d = diasSemCopia(); if (d !== null && d <= 7) return h;
  const liga = typeof gdOn === 'function' && gdOn();
  const aviso = `<div class="card copia-av"><b>${d === null ? 'Ainda não há nenhuma cópia fora deste aparelho' : `Sem cópia há ${d} dias`}</b><p class="small">Se perder ou trocar de aparelho, perde o que não estiver copiado.</p>
    <div class="btn-row">${liga ? '<button class="btn primary" data-a="gd-agora">Guardar agora no Google Drive</button>' : '<button class="btn primary" data-a="dsec-go" data-k="sync">Ligar o Google Drive</button><button class="btn" data-a="backup">Guardar ficheiro</button>'}</div></div>`;
  const j = h.indexOf('</h1></div>', h.indexOf('class="hello"')); if (j < 0) return h; const i = j + 11; return h.slice(0, i) + aviso + h.slice(i);
}; }
