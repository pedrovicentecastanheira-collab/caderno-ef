/* ---------- Google Drive mais simples ---------- */
// O ecrã Sincronizar passa a mostrar primeiro o Google Drive com um único botão e o estado em linguagem simples;
// as outras formas (ficheiro, OneDrive, cópias neste aparelho) ficam em «Outras formas». No topo aparece uma nuvem
// com o estado da cópia (guardado, a guardar, precisa de atenção), que abre este ecrã.
GD.busy = false;
{ const _g = gdGuardar; gdGuardar = async function (manual) { if (!gdOn()) return; GD.busy = true; if (UI.tab === 'defs' && UI.dsec === 'sync') render(); else gdNuvem(); try { return await _g(manual); } finally { GD.busy = false; if (UI.tab === 'defs' && UI.dsec === 'sync') render(); else gdNuvem(); } }; }
function gdHa(iso) {
  if (!iso) return 'ainda não';
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  if (m < 1) return 'agora mesmo'; if (m < 60) return `há ${m} min`;
  const h = Math.round(m / 60); if (h < 24) return `há ${h} ${h === 1 ? 'hora' : 'horas'}`;
  return fmtDate(iso.slice(0, 10), {day:'numeric', month:'long'});
}
const gdEstado = () => !GD.t ? 'off' : GD.a ? 'exp' : GD.busy ? 'busy' : GD.erro ? 'erro' : 'ok';
const GD_IC = {
  ok:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 8.5a4.5 4.5 0 0 1-.5 9.5Z"/><path d="m9 13 2 2 4-4"/></svg>',
  busy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 8.5a4.5 4.5 0 0 1-.5 9.5Z"/><path d="M12 16v-5m-2 2 2-2 2 2"/></svg>',
  bad:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 8.5a4.5 4.5 0 0 1-.5 9.5Z"/><path d="M12 10v3m0 2.5v.01"/></svg>',
  off:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 8.5a4.5 4.5 0 0 1-.5 9.5Z"/></svg>'
};
const gdIcK = e => e === 'ok' ? 'ok' : e === 'busy' ? 'busy' : e === 'off' ? 'off' : 'bad';
// Nuvem no topo (só quando o Google Drive está ligado neste aparelho)
function gdNuvem() {
  const top = $('#top .top-in'); if (!top) return; let b = top.querySelector('.nuvem-b'); const e = gdEstado();
  if (e === 'off' || Store.mode === 'cloud') { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('button'); b.className = 'icon-btn nuvem-b'; b.dataset.a = 'dsec-go'; b.dataset.k = 'sync'; top.insertBefore(b, top.querySelector('.pesq-b') || top.querySelector('.gear')); }
  const t = {ok:'Google Drive: tudo guardado ' + gdHa(GD.ultimo), busy:'Google Drive: a guardar…', exp:'Google Drive: toque para voltar a ligar', erro:'Google Drive: não foi possível guardar'}[e];
  b.className = 'icon-btn nuvem-b ' + e; b.title = t; b.setAttribute('aria-label', t); b.innerHTML = GD_IC[gdIcK(e)];
}
{ const _r = render; render = function () { _r(); gdNuvem(); }; }

function vGoogleDrive() {
  if (Store.mode === 'cloud') return '';
  const e = gdEstado(), cid = gdCid();
  const linha = {
    ok:[`Tudo guardado no Google Drive`, `Última cópia ${gdHa(GD.ultimo)}${GD.t && GD.t.email ? ' · ' + esc(GD.t.email) : ''}. Não precisa de fazer nada: o caderno guarda sozinho.`],
    busy:['A guardar no Google Drive…', 'Pode continuar a trabalhar.'],
    exp:['É preciso voltar a ligar', 'Por segurança, a Google pede para confirmar de vez em quando. Um toque e fica resolvido.'],
    erro:['Não foi possível guardar', esc(GD.erro || '')]
  };
  let h = `<div class="sec-h"><h2>Google Drive</h2></div>`;
  if (e !== 'off') {
    const [t, s] = linha[e];
    h += `<div class="card gd-st ${e}"><div class="gd-ic">${GD_IC[gdIcK(e)]}</div><div><b>${t}</b><p class="small">${s}</p></div></div>
      <div class="btn-row gd-acts">${e === 'exp' ? '<button class="btn primary" data-a="gd-entrar">Voltar a ligar</button>' : `<button class="btn${e === 'erro' ? ' primary' : ''}" data-a="gd-agora"${e === 'busy' ? ' disabled' : ''}>${e === 'erro' ? 'Tentar de novo' : 'Guardar agora'}</button>`}
        ${navigator.share ? '<button class="btn" data-a="gd-outro">Ligar outro aparelho</button>' : ''}</div>
      <details class="desc gd-mais"${UI.gdMais ? ' open' : ''}><summary>Mais opções</summary><p class="hint">As cópias ficam na pasta <b>Caderno EF</b> do seu Google Drive: uma por aparelho, a mais recente e uma por cada dia da semana. Os outros aparelhos ligados à mesma conta juntam sozinhos as alterações deste.</p>
        <div class="btn-row"><button class="btn" data-a="gd-rec">Recuperar do Google Drive</button><button class="btn ghost" data-a="gd-sair">Desligar este aparelho</button></div></details>`;
    return h;
  }
  h += `<div class="card gd-hero"><div class="gd-ic">${GD_IC.off}</div><div><b>Guarde o caderno no seu Google Drive</b>
      <p class="small">Fica igual no telemóvel e no computador e nunca perde os registos, mesmo que perca o aparelho. Depois de ligar, não precisa de fazer mais nada.</p></div></div>`;
  if (cid) return h + `<div class="btn-row gd-acts"><button class="btn primary big" data-a="gd-entrar">Ligar ao Google Drive</button></div>
      <p class="hint">Abre a página da Google para escolher a conta e autorizar. Faça o mesmo em cada aparelho, com a mesma conta.</p>`;
  return h + `<div class="card form"><p class="small" style="margin:0"><b>Primeira vez:</b> é preciso preparar a sua conta Google uma única vez (cerca de 10 minutos, no computador). Depois disso, em cada aparelho basta um toque.</p>
      <details class="desc"><summary>Preparar a conta Google (passo a passo)</summary><ol class="small sync-ol">
        <li>No computador, abra <b>console.cloud.google.com</b> com a sua conta Gmail e aceite os termos.</li>
        <li><b>Selecionar projeto › Novo projeto</b>, nome <b>Caderno EF</b>, <b>Criar</b>, e selecione-o.</li>
        <li>Pesquise <b>Google Drive API</b> e carregue em <b>Ativar</b>.</li>
        <li>Pesquise <b>Google Auth Platform</b> e carregue em <b>Começar</b>: nome <b>Caderno EF</b>, o seu email, público <b>Externo</b>, <b>Criar</b>.</li>
        <li>Em <b>Público</b>, carregue em <b>Publicar app</b> (assim não precisa de utilizadores de teste).</li>
        <li>Em <b>Clientes › Criar cliente</b>: <b>Aplicação Web</b>. Origem JavaScript: <code>${esc(location.origin)}</code>. URI de redirecionamento: <code>${esc(odRedirect())}</code>. <b>Criar</b>.</li>
        <li>Copie o <b>ID de cliente</b> (termina em <i>.apps.googleusercontent.com</i>) e cole-o abaixo.</li>
      </ol><p class="hint">Na página da Google aparece «app não verificada»: toque em <b>Avançadas › Continuar</b> (a app é sua) e marque a caixa de acesso ao Google Drive.</p></details>
      <div class="sync-url"><input type="text" id="gd-cid" data-in="gd-cid" placeholder="Cole aqui o ID de cliente" value="${esc(CFG.gdCid || '')}" aria-label="ID de cliente Google"><button class="btn primary" data-a="gd-entrar">Ligar</button></div></div>`;
}
// O ecrã Sincronizar: Google Drive primeiro; o resto em «Outras formas»
DEXTRA.sync = () => {
  if (Store.mode === 'cloud') return vConflitos() + vSync() + vCopias();
  const outras = (vSync() + vCopias()).replace('<div class="sec-h"><h2>Sincronizar</h2></div>', '');
  return vConflitos() + vGoogleDrive() + `<details class="gd-outras"${UI.gdOutras || (Store.mode === 'idb' && !GD.t && OD.t) ? ' open' : ''}><summary>Outras formas de sincronizar e cópias</summary>${outras}</details>`;
};
Object.assign(A, {
  'gd-outro': () => { try { navigator.share({title:'Caderno EF', text:'Abra o Caderno EF neste aparelho e toque em Definições › Sincronizar › Ligar ao Google Drive:', url:odRedirect()}).catch(() => {}); } catch (e) {} }
});
setInterval(() => { if (document.visibilityState === 'visible') gdNuvem(); }, 60000);
// as secções abertas ficam abertas quando o ecrã se atualiza
document.addEventListener('toggle', e => { const d = e.target; if (!d.classList) return; if (d.classList.contains('gd-outras')) UI.gdOutras = d.open; else if (d.classList.contains('gd-mais')) UI.gdMais = d.open; }, true);
