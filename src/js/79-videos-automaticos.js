/* ---------- Vídeos de demonstração encontrados pela app ---------- */
// Com uma chave da YouTube Data API (gratuita), a app procura no YouTube um vídeo para cada competência,
// escolhe o primeiro e guarda mais quatro alternativas para trocar com um toque. A chave fica nas definições e sincroniza.
const YT_API = 'https://www.googleapis.com/youtube/v3/search';
const ytChave = () => ((CFG && CFG.ytKey) || '').trim();
const ytDec = s => { const e = document.createElement('textarea'); e.innerHTML = s || ''; return e.value; };
const ytUrl = id => 'https://www.youtube.com/watch?v=' + id;
const ytErro = r => ({keyInvalid:'A chave não é válida. Confirme-a em Juntar um vídeo › Pesquisa automática.', quotaExceeded:'Chegou ao limite diário de pesquisas do YouTube. Tente amanhã.', accessNotConfigured:'Falta ativar a YouTube Data API no projeto Google Cloud.', forbidden:'A chave não permite pesquisar a partir deste endereço. Confirme as restrições da chave.'}[r] || 'Não foi possível pesquisar no YouTube.');
async function ytProcurar(q) {
  const u = YT_API + '?' + new URLSearchParams({part:'snippet', type:'video', videoEmbeddable:'true', safeSearch:'strict', relevanceLanguage:'pt', regionCode:'PT', maxResults:'5', q, key:ytChave()});
  const r = await fetch(u);
  if (!r.ok) { const e = await r.json().catch(() => ({})), why = (((e.error || {}).errors || [])[0] || {}).reason || ''; throw new Error(why || 'http'); }
  const j = await r.json();
  return (j.items || []).map(x => ({id:(x.id || {}).videoId, t:ytDec((x.snippet || {}).title), ch:ytDec((x.snippet || {}).channelTitle)})).filter(x => x.id);
}
// Pesquisa: matéria + as primeiras palavras da competência em linguagem do aluno.
const ytQuery = (t, m, c) => `${m} ${cAluno(t.ciclo, m, c).replace(/[.;:()]/g, ' ').split(/\s+/).slice(0, 9).join(' ')} educação física`;
async function ytParaComp(t, m, c) {
  const xs = await ytProcurar(ytQuery(t, m, c)); if (!xs.length) return false;
  const old = (CFG.vids || {})[vidKey(m, c.id)]; if (old && old.f) vidIdb('del', vidKey(m, c.id)).catch(() => {});
  CFG.vids = CFG.vids || {}; CFG.vids[vidKey(m, c.id)] = {u:ytUrl(xs[0].id), t:xs[0].t, ch:xs[0].ch, auto:1, alt:xs.slice(1)};
  return true;
}
const vidCompsAtuais = t => compsOf(t.ciclo, VID.m).filter(contaNivel).filter(c => c.k === VID.k);

{ const _o = vidCorpo; vidCorpo = function () {
  let h = _o.apply(this, arguments); const t = turma(); if (!t || !VID.m || !VID.c) return h;
  const vd = vidOf(VID.m, VID.c), key = ytChave(), xs = vidCompsAtuais(t), falta = xs.filter(c => !vidMeu(VID.m, c.id)).length;
  const info = vd && vd.t ? `<p class="small vd-inf">${esc(vd.t)}${vd.ch ? ` · <span class="muted">${esc(vd.ch)}</span>` : ''}</p>` : '';
  const alts = vd && (vd.alt || []).length ? `<div class="vd-alts" role="group" aria-label="Outros vídeos encontrados"><span class="small muted">Outras opções:</span>${vd.alt.map((x, i) => `<button class="vd-alt" data-a="vd-alt" data-i="${i}" title="${esc(x.t)}" aria-label="Usar o vídeo: ${esc(x.t)}"><img src="https://i.ytimg.com/vi/${esc(x.id)}/mqdefault.jpg" alt="" loading="lazy"><span>${esc(x.t)}</span></button>`).join('')}</div>` : '';
  const auto = key ? `<div class="btn-row vd-autob">${falta ? `<button class="btn primary" data-a="vd-auto">Encontrar vídeos para ${esc(LVN[VID.k] || VID.k)} (${falta} sem vídeo)</button>` : ''}<button class="btn" data-a="vd-auto1">${vd ? 'Procurar outro para esta competência' : 'Procurar para esta competência'}</button></div>` : '';
  const cfgKey = `<div class="vd-key"><b>Pesquisa automática</b><p class="small" style="margin:0">${key ? 'Ligada: a app procura os vídeos no YouTube por si.' : 'A app pode procurar os vídeos por si. Precisa de uma chave da YouTube Data API (gratuita), criada no mesmo projeto Google Cloud do Caderno EF:'}</p>
    ${key ? '' : `<ol class="small" style="margin:0;padding-left:18px"><li>Em console.cloud.google.com, abra o projeto do Caderno EF e ative a <b>YouTube Data API v3</b> (APIs e serviços › Biblioteca).</li><li>Em APIs e serviços › Credenciais › <b>Criar credenciais › Chave de API</b>.</li><li>Na chave, restrinja a <b>Websites</b> (pedrovicentecastanheira-collab.github.io/*) e à YouTube Data API v3.</li><li>Copie a chave e cole-a aqui.</li></ol>`}
    <div class="vd-url"><input type="text" id="vd-key" placeholder="Chave da API (AIza…)" aria-label="Chave da YouTube Data API" value="${esc(key)}" autocomplete="off"><button class="btn" data-a="vd-key">${key ? 'Atualizar' : 'Guardar'}</button></div></div>`;
  h = h.replace('<details class="vd-ed"', info + alts + auto + '<details class="vd-ed"');
  return h.replace('<button class="btn" data-a="vd-f">', cfgKey + '<button class="btn" data-a="vd-f">');
}; }

Object.assign(A, {
  'vd-key': () => { const v = (($('#vd-key') || {}).value || '').trim(); if (v && !/^[\w-]{20,60}$/.test(v)) { toast('A chave tem um formato estranho: confirme que copiou só a chave.', 'bad'); return; }
    CFG.ytKey = v; Store.save('cfg', CFG); toast(v ? 'Pesquisa automática ligada.' : 'Pesquisa automática desligada.'); projRender(); },
  'vd-auto': async el => {
    const t = turma(); if (!t || !ytChave()) return; const xs = vidCompsAtuais(t).filter(c => !vidMeu(VID.m, c.id)); if (!xs.length) return;
    if (el) { el.disabled = true; el.textContent = 'A procurar…'; }
    let n = 0, erro = false;
    try { for (const c of xs) { if (await ytParaComp(t, VID.m, c)) n++; if (el && el.isConnected) el.textContent = `A procurar… ${n} de ${xs.length}`; } }
    catch (e) { erro = true; toast(ytErro(e.message), 'bad'); }
    if (n) { Store.save('cfg', CFG); toast(`${n} ${n === 1 ? 'vídeo encontrado' : 'vídeos encontrados'}. Veja cada um antes de mostrar aos alunos.`); }
    else if (!erro) toast('Não foram encontrados vídeos.');
    projRender();
  },
  'vd-auto1': async el => {
    const t = turma(), c = compsOf(t.ciclo, VID.m).find(x => x.id === VID.c); if (!t || !c || !ytChave()) return;
    if (el) { el.disabled = true; el.textContent = 'A procurar…'; }
    try { if (await ytParaComp(t, VID.m, c)) { Store.save('cfg', CFG); toast('Vídeo encontrado.'); } else toast('Não foram encontrados vídeos para esta competência.'); }
    catch (e) { toast(ytErro(e.message), 'bad'); }
    projRender();
  },
  'vd-alt': el => {
    const vd = vidOf(VID.m, VID.c); if (!vd || !vd.alt) return; const i = +el.dataset.i, x = vd.alt[i]; if (!x) return;
    const atual = vd.u && /[?&]v=([\w-]+)/.exec(vd.u); vd.alt.splice(i, 1); if (atual) vd.alt.unshift({id:atual[1], t:vd.t || '', ch:vd.ch || ''});
    Object.assign(vd, {u:ytUrl(x.id), t:x.t, ch:x.ch}); Store.save('cfg', CFG); projRender();
  }
});
