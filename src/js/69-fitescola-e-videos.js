/* ---------- FITescola: zona e nota ao escrever; vídeos de demonstração das competências ---------- */

/* 1. FITescola: ao escrever o resultado, mostra logo a zona e a nota de Aptidão Física */
function fzHtml(t, al, f) {
  const v = avalOf(t.id, UI.p), age = idadeDe(al), z = zoneOf(f, al, age, v), r = calc(t, UI.p, al);
  const nz = FIT.filter(x => r.zones[x.k] != null && r.zones[x.k] >= 1).length, nt = FIT.filter(x => r.zones[x.k] != null).length;
  const ref = f.bool ? null : fitRef(f.k, al.sexo, age), falta = !f.bool && (!al.sexo || !temIdade(al));
  const quem = falta ? 'Falta indicar o sexo e a idade a 31 de dezembro do aluno' : `${al.sexo === 'F' ? 'Rapariga' : 'Rapaz'}, ${age} anos` + (ref ? ` · ZS ${f.dir > 0 ? '≥' : '≤'} ${String(ref.zs).replace('.', ',')}${ref.za != null ? ' · ZA ' + (f.dir > 0 ? '≥ ' : '≤ ') + String(ref.za).replace('.', ',') : ''}` : f.bool ? '' : ' · sem tabela para esta idade: escolha a zona à mão');
  return `<span class="fz-q small muted">${esc(quem)}</span><span class="zone ${z != null ? 'z' + z : ''}">${z != null ? ZN[z] : 'Sem zona'}</span><span class="fz-n">Aptidão física: <b class="num-t">${r.APF == null ? '—' : f1(r.APF)}</b><span class="muted"> · ${nz} de ${nt} ${nt === 1 ? 'teste' : 'testes'} na Zona Saudável</span></span>`;
}
function fzAtualizar() {
  const el = $('#fz'), t = turma(); if (!el || !t) return;
  if (el.dataset.aid) { const al = (t.alunos || []).find(x => x.id === el.dataset.aid), f = FIT.find(x => x.k === el.dataset.f); if (al && f) el.innerHTML = fzHtml(t, al, f); }
}
// grelha do Avaliar: por baixo do campo do resultado
{ const _ge = gEditor; gEditor = function () {
  _ge(); const t = turma(); if (!t || !SEL || UI.tab !== 'avaliar') return;
  const col = gCols(t, gCtx(t).v).find(x => x.k === SEL.k), al = (t.alunos || []).find(x => x.id === SEL.aid), el = $('#ged .wrap');
  if (!col || !col.f || !al || !el || !gEditable(col, al)) return;
  const ref = el.querySelector('.ged-num, .gbr'); if (!ref) return;
  ref.insertAdjacentHTML('afterend', `<div class="fz" id="fz" data-aid="${esc(al.id)}" data-f="${col.f.k}" role="status" aria-live="polite">${fzHtml(t, al, col.f)}</div>`);
  const nx = $('#fz').nextElementSibling; if (nx && nx.matches('p.hint') && /anos|sexo|idade/.test(nx.textContent)) nx.remove();
  document.documentElement.style.setProperty('--ged-h', $('#ged').offsetHeight + 'px'); }; }
{ const _gs = gSet; gSet = function (c, col, al, val) { const r = _gs(c, col, al, val); if (col && col.f) setTimeout(fzAtualizar, 0); return r; }; }
// lista por domínio (Aptidão física): a nota ao lado da zona
{ const _fs = fitSet; fitSet = function (aid, k, val) { const r = _fs(aid, k, val); setTimeout(() => { const el = document.getElementById('apf-' + aid), t = turma(), al = t && (t.alunos || []).find(x => x.id === aid); if (el && al) { const n = calc(t, UI.p, al).APF; el.textContent = n == null ? 'Nota —' : 'Nota ' + f1(n); } }, 0); return r; }; }
{ const _va = vAvaliar; vAvaliar = function (t) {
  const h = _va(t); if (UI.avTab !== 'fit' || UI.avMode !== 'dominio') return h;
  return h.replace(/(<span class="zone [^"]*" id="z-([^"]+)">[^<]*<\/span>)/g, (m0, span, aid) => { const al = (t.alunos || []).find(x => esc(x.id) === aid); if (!al) return m0; const n = calc(t, UI.p, al).APF; return span + `<span class="fz-apf num-t" id="apf-${aid}">${n == null ? 'Nota —' : 'Nota ' + f1(n)}</span>`; }); }; }

/* 2. Vídeos de demonstração das competências, para mostrar aos alunos no modo apresentação */
// A ligação (YouTube, Vimeo, Google Drive…) fica nas definições e sincroniza; um ficheiro de vídeo fica só neste aparelho.
const VID = {m:null, k:null, c:null, url:null};
const vidKey = (m, cid) => m + '|' + cid;
function vidOf(m, cid) { return (CFG.vids || {})[vidKey(m, cid)] || null; }
let _vidDb = null;
function vidDb() { return _vidDb || (_vidDb = new Promise((ok, ko) => { const r = indexedDB.open('caderno-ef-videos', 1); r.onupgradeneeded = () => r.result.createObjectStore('v'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); })); }
async function vidIdb(op, k, val) { const db = await vidDb(); return new Promise((ok, ko) => { const tx = db.transaction('v', op === 'get' ? 'readonly' : 'readwrite'), st = tx.objectStore('v'), r = op === 'get' ? st.get(k) : op === 'put' ? st.put(val, k) : st.delete(k); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }); }
function vidEmbed(u) {
  let m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/.exec(u); if (m) return 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0';
  m = /vimeo\.com\/(?:video\/)?(\d+)/.exec(u); if (m) return 'https://player.vimeo.com/video/' + m[1];
  m = /drive\.google\.com\/file\/d\/([\w-]+)/.exec(u); if (m) return 'https://drive.google.com/file/d/' + m[1] + '/preview';
  return null;
}
const vidBusca = (m, txt) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(m + ' ' + txt + ' educação física');
function vidMats(t) { const a = t && aulasOf(t.id).filter(x => x.data === today()).pop(), ms = (a && (a.materias || []).length ? a.materias : matsOf(t, UI.p)); return ms.filter(m => compsOf(t.ciclo, m).some(contaNivel)); }
function vidCorpo() {
  const t = turma(); if (!t) return '<p class="pj-vazio">Escolha primeiro uma turma.</p>';
  const ms = vidMats(t); if (!ms.length) return '<p class="pj-vazio">A turma ainda não tem matérias com competências neste período.</p>';
  if (!ms.includes(VID.m)) { VID.m = ms[0]; VID.k = null; VID.c = null; }
  const cs = compsOf(t.ciclo, VID.m).filter(contaNivel), ks = GS_ORD.filter(k => cs.some(c => c.k === k));
  if (!ks.includes(VID.k)) VID.k = ks.includes(nivelTurma(t, VID.m)) ? nivelTurma(t, VID.m) : ks[0];
  const xs = cs.filter(c => c.k === VID.k); if (!xs.some(c => c.id === VID.c)) VID.c = xs[0] && xs[0].id;
  const c = xs.find(x => x.id === VID.c), vd = c && vidOf(VID.m, c.id), txt = c ? cAluno(t.ciclo, VID.m, c) : '';
  let player = '';
  if (vd && vd.f) player = `<video class="vd-v" id="vd-v" controls playsinline loop aria-label="Demonstração"></video>`;
  else if (vd && vd.u) { const e = vidEmbed(vd.u); player = e ? `<iframe class="vd-v" src="${esc(e)}" title="Demonstração" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>` : `<a class="btn primary big" href="${esc(vd.u)}" target="_blank" rel="noopener">Abrir o vídeo ›</a>`; }
  else player = `<div class="vd-sem"><p>Ainda sem vídeo para esta competência.</p></div>`;
  const i = xs.findIndex(x => x.id === VID.c);
  return `<div class="vd"><div class="vd-top"><div class="chips">${ms.map(m => `<button class="chip ${m === VID.m ? 'on' : ''}" data-a="vd-m" data-m="${esc(m)}">${subIcon(m, anoOf(t))}${esc(m)}</button>`).join('')}</div>
      <div class="seg">${ks.map(k => `<button data-a="vd-k" data-k="${k}" class="${k === VID.k ? 'on' : ''}">${LVN[k]}</button>`).join('')}</div></div>
    <div class="vd-main"><div class="vd-nav"><button class="btn big" data-a="vd-c" data-d="-1" aria-label="Competência anterior"${i <= 0 ? ' disabled' : ''}>‹</button><h2 class="vd-txt">${esc(txt)}</h2><button class="btn big" data-a="vd-c" data-d="1" aria-label="Competência seguinte"${i >= xs.length - 1 ? ' disabled' : ''}>›</button></div>
      <div class="vd-pl">${player}</div><p class="vd-n small">${i + 1} de ${xs.length} · ${esc(VID.m)} · ${esc(LVN[VID.k])}</p></div>
    <details class="vd-ed"${vd ? '' : ' open'}><summary>${vd ? 'Trocar o vídeo' : 'Juntar um vídeo'}</summary><div class="vd-edc">
      <a class="btn" href="${esc(vidBusca(VID.m, txt))}" target="_blank" rel="noopener">Procurar no YouTube</a>
      <div class="vd-url"><input type="url" id="vd-url" placeholder="Colar a ligação (YouTube, Vimeo, Google Drive…)" aria-label="Ligação do vídeo" value="${esc(vd && vd.u || '')}"><button class="btn primary" data-a="vd-gu">Guardar</button></div>
      <button class="btn" data-a="vd-f">Usar um vídeo deste aparelho</button>${vd ? '<button class="btn" data-a="vd-del">Retirar o vídeo</button>' : ''}
      <p class="small muted" style="margin:0">A ligação passa para os seus outros aparelhos. Um vídeo do aparelho fica só aqui.</p></div></details></div>`;
}
async function vidCarregar() {
  const el = $('#vd-v'), t = turma(); if (!el || !t) return; if (VID.url) { URL.revokeObjectURL(VID.url); VID.url = null; }
  try { const b = await vidIdb('get', vidKey(VID.m, VID.c)); if (b && $('#vd-v') === el) { VID.url = URL.createObjectURL(b); el.src = VID.url; } else if (!b) el.outerHTML = '<div class="vd-sem"><p>O vídeo foi guardado noutro aparelho.</p></div>'; } catch (e) {}
}
{ const _pr = projRender; projRender = function () {
  if (PROJ.sec !== 'vid') { _pr(); } else {
    const el = $('#proj'); if (!el) return;
    el.innerHTML = `<header class="pj-h"><div class="seg">${[['crono', 'Cronómetro'], ['est', 'Estações'], ['eq', 'Equipas']].map(([k, n]) => `<button data-a="pj-sec" data-k="${k}">${n}</button>`).join('')}</div><span class="sp"></span><button class="btn" data-a="pj-full">Ecrã inteiro</button><button class="btn" data-a="pj-sair">Sair</button></header><div class="pj-b">${vidCorpo()}</div>`;
    vidCarregar();
  }
  const s = $('#proj .pj-h .seg'); if (s && !s.querySelector('[data-k="vid"]')) s.insertAdjacentHTML('beforeend', `<button data-a="pj-sec" data-k="vid" class="${PROJ.sec === 'vid' ? 'on' : ''}">Demonstração</button>`);
}; }
Object.assign(A, {
  'vd-open': () => projAbrir('vid'),
  'vd-m': el => { VID.m = el.dataset.m; VID.k = null; VID.c = null; projRender(); },
  'vd-k': el => { VID.k = el.dataset.k; VID.c = null; projRender(); },
  'vd-c': el => { const t = turma(), xs = compsOf(t.ciclo, VID.m).filter(c => contaNivel(c) && c.k === VID.k), i = xs.findIndex(c => c.id === VID.c) + +el.dataset.d; if (xs[i]) { VID.c = xs[i].id; projRender(); } },
  'vd-gu': () => { const u = ($('#vd-url') || {}).value || ''; if (!/^https?:\/\/\S+$/i.test(u.trim())) { toast('Cole uma ligação que comece por https://', 'bad'); return; }
    CFG.vids = CFG.vids || {}; const old = CFG.vids[vidKey(VID.m, VID.c)]; if (old && old.f) vidIdb('del', vidKey(VID.m, VID.c)).catch(() => {});
    CFG.vids[vidKey(VID.m, VID.c)] = {u:u.trim()}; Store.save('cfg', CFG); toast('Vídeo guardado.'); projRender(); },
  'vd-f': () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'video/*';
    i.onchange = async () => { const f = i.files && i.files[0]; if (!f) return; if (f.size > 80 * 1024 * 1024) { toast('Vídeo demasiado grande: use um com menos de 80 MB ou uma ligação.', 'bad'); return; }
      try { await vidIdb('put', vidKey(VID.m, VID.c), f); CFG.vids = CFG.vids || {}; CFG.vids[vidKey(VID.m, VID.c)] = {f:1, n:f.name.slice(0, 60)}; Store.save('cfg', CFG); toast('Vídeo guardado neste aparelho.'); projRender(); }
      catch (e) { toast('Não foi possível guardar o vídeo neste aparelho.', 'bad'); } };
    i.click(); },
  'vd-del': el => { if (!armed(el, 'Retirar?')) return; delete (CFG.vids || {})[vidKey(VID.m, VID.c)]; Store.save('cfg', CFG); projRender(); }
});
// entrada na aula: «Mostrar aos alunos»
{ const _vma = vModoAula; vModoAula = function (t) { return _vma(t).replace('<button class="btn" data-a="proj">Projetar no quadro</button>', '<button class="btn" data-a="proj">Projetar no quadro</button><button class="btn" data-a="vd-open">Mostrar aos alunos</button>'); }; }
// ao sair da apresentação, larga o vídeo da memória
{ const _ps = A['pj-sair']; A['pj-sair'] = el => { if (VID.url) { URL.revokeObjectURL(VID.url); VID.url = null; } _ps(el); }; }
