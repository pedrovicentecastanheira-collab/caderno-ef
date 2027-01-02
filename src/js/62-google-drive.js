/* ---------- cópia automática no Google Drive ---------- */
// Alternativa ao OneDrive para contas Gmail pessoais. O professor cria uma vez um "ID de cliente OAuth" (gratuito, sem cartão)
// em console.cloud.google.com e cola-o aqui. O caderno entra pela página da Google (fluxo de navegador, sem servidor) e
// guarda na pasta "Caderno EF" do Drive: um ficheiro por aparelho (dev-<aparelho>.json, que os outros aparelhos juntam
// campo a campo), caderno-ef.json (o mais recente) e uma cópia por dia da semana. Só vê os ficheiros que ele próprio criou
// (permissão drive.file). A Google dá sessões de 1 hora: ao abrir o caderno, renova sozinha sem pedir nada (se ainda tiver
// sessão Google no navegador); se não conseguir, aparece "Voltar a ligar".
const GD_AUTH = 'https://accounts.google.com/o/oauth2/v2/auth', GD_API = 'https://www.googleapis.com/drive/v3/', GD_UP = 'https://www.googleapis.com/upload/drive/v3/files';
const GD_SC = 'https://www.googleapis.com/auth/drive.file email', GD_PASTA = 'Caderno EF';
const GD = {t:null, a:false, ultimo:null, erro:null, tm:null, ids:{}};
// GD_CID_APP: ID de cliente do próprio Caderno EF. Preenchido, ninguém precisa de ir à consola da Google: basta um toque em cada aparelho.
const GD_CID_APP = '245364390757-rj18q2lt2bcjlhht1e4spilpsk74sn5f.apps.googleusercontent.com';
const gdCid = () => (CFG && CFG.gdCid) || GD_CID_APP;
const gdOn = () => Store.mode !== 'cloud' && !!gdCid() && !!GD.t;
function gdLoad() { try { GD.t = JSON.parse(localStorage.getItem('ef:gd') || 'null'); GD.ultimo = localStorage.getItem('ef:gdUlt'); GD.ids = JSON.parse(localStorage.getItem('ef:gdids') || '{}'); } catch (e) {} }
function gdSave() { try { if (GD.t) localStorage.setItem('ef:gd', JSON.stringify(GD.t)); else localStorage.removeItem('ef:gd'); localStorage.setItem('ef:gdids', JSON.stringify(GD.ids)); } catch (e) {} }
async function gdEntrar(silencioso) {
  const st = b64u(crypto.getRandomValues(new Uint8Array(16)));
  try { sessionStorage.setItem('ef:gdst', JSON.stringify({st, silencioso:!!silencioso})); if (silencioso) localStorage.setItem('ef:gdtent', String(Date.now())); } catch (e) {}
  Store.flush(); try { await Promise.race([Promise.all(Object.values(Store.q)), new Promise(r => setTimeout(r, 3000))]); } catch (e) {}   // só sai depois de tudo gravado (no máximo 3 s)
  const p = {client_id:gdCid(), redirect_uri:odRedirect(), response_type:'token', scope:GD_SC, include_granted_scopes:'true', state:st};
  if (silencioso) { p.prompt = 'none'; if (GD.t && GD.t.email) p.login_hint = GD.t.email; } else p.prompt = 'consent';
  const url = GD_AUTH + '?' + new URLSearchParams(p);
  // Numa janela pequena: a app não sai do ecrã e a renovação é quase invisível. Se a janela for bloqueada
  // (ou na app instalada no iPhone, onde as janelas não voltam), usa-se a página inteira como antes.
  if (!gdSoPagina()) { const w = window.open(url, 'ef-google', 'width=480,height=640'); if (w) { GD.jan = w; return; } }
  location.href = url;
}
const gdSoPagina = () => navigator.standalone === true;
// Dentro da janela pequena, de volta da Google: entrega o resultado à app que a abriu e fecha-se.
if (window.opener && window.name === 'ef-google' && /access_token=|error=/.test(location.hash)) { try { window.opener.postMessage({ef:'gd', h:location.hash}, location.origin); } catch (e) {} window.close(); }
window.addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.ef === 'gd') { GD.jan = null; gdRetorno(e.data.h); } });
// Volta da página da Google: o token vem depois do "#".
async function gdRetorno(hash) {
  const daJanela = hash != null, h = new URLSearchParams(String(daJanela ? hash : location.hash).slice(1)); if (!h.has('access_token') && !(h.has('error') && h.has('state'))) return;
  let pk = null; try { pk = JSON.parse(sessionStorage.getItem('ef:gdst') || 'null'); sessionStorage.removeItem('ef:gdst'); } catch (e) {}
  if (!pk || pk.st !== h.get('state')) return;   // não é nosso
  if (!daJanela) history.replaceState(null, '', odRedirect() + location.search);
  if (h.has('error')) { if (pk.silencioso) { GD.a = true; render(); return; } toast('O Google Drive não foi ligado: ' + (h.get('error_description') || h.get('error')).slice(0, 120), 'bad'); return; }
  if (h.get('scope') && !/drive\.file|\/auth\/drive(\s|$)/.test(h.get('scope'))) { GD.erro = gdMotivo({gd:{st:403, rz:'insufficientPermissions', msg:''}}); toast(GD.erro, 'bad'); }
  const novo = !GD.t;
  GD.t = Object.assign(GD.t || {}, {at:h.get('access_token'), exp:Date.now() + ((+h.get('expires_in') || 3600) - 60) * 1000}); GD.a = false; gdSave();
  try { if (!GD.t.email) { const r = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {headers:{Authorization:'Bearer ' + GD.t.at}}); if (r.ok) { const j = await r.json(); GD.t.email = j.email || ''; gdSave(); } } } catch (e) {}
  if (novo) toast('Google Drive ligado: a partir de agora o caderno guarda lá uma cópia sozinho.');
  await gdGuardar(); render();
}
async function gdApi(method, url, body, type) {
  if (!GD.t || !GD.t.at || GD.t.exp < Date.now()) { GD.a = true; throw new Error('sessão expirada'); }
  const r = await fetch(url, {method, headers:Object.assign({Authorization:'Bearer ' + GD.t.at}, type ? {'Content-Type':type} : {}), body});
  if (r.status === 401) { GD.t.exp = 0; GD.a = true; gdSave(); throw new Error('401'); }
  if (!r.ok) { let j = {}; try { j = (await r.json()).error || {}; } catch (e) {}
    const rz = [j.status, ...((j.errors || []).map(x => x.reason)), ...((j.details || []).map(x => x.reason))].filter(Boolean).join(' ');
    const e = new Error('drive ' + r.status + ' ' + rz); e.gd = {st:r.status, rz, msg:j.message || ''}; throw e; }
  const ct = r.headers.get('content-type') || ''; return ct.includes('json') ? r.json() : r.text();
}
const gdQ = s => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
async function gdPasta() {
  if (GD.ids._pasta) return GD.ids._pasta;
  const L = await gdApi('GET', GD_API + 'files?' + new URLSearchParams({q:`name='${gdQ(GD_PASTA)}' and mimeType='application/vnd.google-apps.folder' and trashed=false`, fields:'files(id)', spaces:'drive'}));
  let id = (L.files || [])[0] && L.files[0].id;
  if (!id) id = (await gdApi('POST', GD_API + 'files?fields=id', JSON.stringify({name:GD_PASTA, mimeType:'application/vnd.google-apps.folder'}), 'application/json')).id;
  GD.ids._pasta = id; gdSave(); return id;
}
async function gdIdDe(nome, criar) {
  if (GD.ids[nome]) return GD.ids[nome];
  const pasta = await gdPasta(), L = await gdApi('GET', GD_API + 'files?' + new URLSearchParams({q:`name='${gdQ(nome)}' and '${pasta}' in parents and trashed=false`, fields:'files(id)'}));
  let id = (L.files || [])[0] && L.files[0].id;
  if (!id && criar) id = (await gdApi('POST', GD_API + 'files?fields=id', JSON.stringify({name:nome, parents:[pasta], mimeType:'application/json'}), 'application/json')).id;
  if (id) { GD.ids[nome] = id; gdSave(); } return id;
}
async function gdEnviar(nome, txt) {
  txt = typeof copiaCifrar === 'function' ? await copiaCifrar(txt) : txt;
  const envia = async () => { const id = await gdIdDe(nome, true); return gdApi('PATCH', GD_UP + '/' + id + '?uploadType=media&fields=id', txt, 'application/json'); };
  try { return await envia(); } catch (e) { if (/drive 404/.test(e.message)) { delete GD.ids[nome]; gdSave(); return envia(); } throw e; }   // apagado no Drive: cria de novo
}
async function gdLer(id) { const x = await gdApi('GET', GD_API + 'files/' + id + '?alt=media'); const txt = typeof x === 'string' ? x : JSON.stringify(x); return JSON.parse(typeof copiaDecifrar === 'function' ? await copiaDecifrar(txt) : txt); }
// Junta os ficheiros dos outros aparelhos que mudaram desde a última vez.
async function gdPuxar() {
  if (!gdOn() || GD.a || typeof FS === 'undefined' || !FS.on) return 0; let n = 0;
  try { const pasta = await gdPasta(), L = await gdApi('GET', GD_API + 'files?' + new URLSearchParams({q:`'${pasta}' in parents and trashed=false and name contains 'dev-'`, fields:'files(id,name,modifiedTime)', pageSize:'200'}));
    const vistos = JSON.parse(localStorage.getItem('ef:gdvistos') || '{}');
    for (const f of (L.files || []).filter(f => /^dev-.+\.json$/.test(f.name) && f.name !== 'dev-' + FS.dev + '.json')) {
      if (vistos[f.name] === f.modifiedTime) continue;
      const d = await gdLer(f.id); if (d && d.app === 'Caderno EF') n += syncMerge(d); vistos[f.name] = f.modifiedTime; }
    localStorage.setItem('ef:gdvistos', JSON.stringify(vistos)); }
  catch (e) {}
  if (n) { render(); toast(`Sincronizado com o Google Drive: ${n} ${n === 1 ? 'registo atualizado' : 'registos atualizados'}.`); }
  return n;
}
// O estado (a guardar, guardado, erro) aparece logo na nuvem do topo e no ecrã Sincronizar.
const gdMostrar = () => { if (UI.tab === 'defs' && UI.dsec === 'sync') render(); else gdNuvem(); };
async function gdGuardar(manual) {
  if (!gdOn()) return; GD.erro = null; GD.busy = true; gdMostrar();
  try { await gdPuxar(); const txt = JSON.stringify(syncData());
    if (typeof FS !== 'undefined' && FS.on) await gdEnviar('dev-' + FS.dev + '.json', txt);
    await gdEnviar('caderno-ef.json', txt); await gdEnviar('caderno-ef-' + DIAS7[new Date().getDay()] + '.json', txt);
    GD.ultimo = new Date().toISOString(); try { localStorage.setItem('ef:gdUlt', GD.ultimo); localStorage.setItem('ef:lastBackup', today()); } catch (e) {}
    if (manual) toast('Cópia guardada no Google Drive.'); }
  catch (e) { GD.erro = gdMotivo(e); if (manual) toast(GD.erro, 'bad'); }
  finally { GD.busy = false; gdMostrar(); }
}
// Explica em português o que a Google respondeu (os erros mais comuns na primeira configuração).
function gdMotivo(e) {
  const g = e && e.gd, rz = g ? g.rz : '';
  if (GD.a) return 'A ligação ao Google Drive expirou: toque em "Voltar a ligar".';
  if (e && e.message === 'sem chave') return 'As cópias estão cifradas: indique a palavra-passe em Definições › Privacidade.';
  if (!g) return navigator.onLine === false ? 'Sem internet: a cópia será guardada no Google Drive quando voltar a ligação.' : 'Não foi possível contactar o Google Drive (' + String(e && e.message || e).slice(0, 80) + '). Tente de novo mais tarde.';
  if (/accessNotConfigured|SERVICE_DISABLED/.test(rz) || /has not been used|is disabled/.test(g.msg)) return 'A «Google Drive API» não está ativada no projeto do ID de cliente. Na consola da Google, com o projeto Caderno EF selecionado, pesquise «Google Drive API» e carregue em Ativar; espere 2 minutos e toque em «Guardar agora».';
  if (/insufficient|SCOPE/i.test(rz)) return 'A Google não deu acesso aos ficheiros: ao autorizar, é preciso marcar a caixa do acesso ao Google Drive. Toque em «Desligar» e volte a ligar, marcando essa caixa.';
  if (/rateLimit|userRateLimit|RESOURCE_EXHAUSTED/.test(rz)) return 'O Google Drive pediu para esperar um pouco. O caderno tenta de novo sozinho.';
  if (/storageQuota/.test(rz)) return 'O seu Google Drive está cheio.';
  return 'O Google Drive recusou a cópia (erro ' + g.st + (g.msg ? ': ' + g.msg.slice(0, 140) : '') + ').';
}
async function gdRecuperar() {
  try { const id = await gdIdDe('caderno-ef.json', false); if (!id) { toast('Ainda não há nenhuma cópia no Google Drive.', 'bad'); return; }
    const d = await gdLer(id); if (!d || d.app !== 'Caderno EF') throw new Error('ficheiro');
    const n = syncMerge(d) + await gdPuxar(); render(); if (typeof syncConfirmar === 'function') syncConfirmar(d).then(ok => { if (!ok) toast('Não consegui confirmar que ficou tudo gravado neste aparelho. Não feche a app e recupere de novo.', 'bad'); }); toast(n ? `Recuperado do Google Drive: ${n} ${n === 1 ? 'registo atualizado' : 'registos atualizados'}.` : 'Este aparelho já tinha tudo o que está no Google Drive.'); }
  catch (e) { toast(e && e.gd ? gdMotivo(e) : GD.a ? 'A ligação expirou: volte a ligar o Google Drive.' : 'Não foi possível ler a cópia do Google Drive.', 'bad'); }
}
// Guarda sozinho 2 minutos depois da última alteração e ao sair; junta os outros aparelhos ao voltar à app e de 5 em 5 minutos.
{ const _s = Store.save.bind(Store); Store.save = function (k, obj, keep) { _s(k, obj, keep); if (gdOn() && !GD.a) { clearTimeout(GD.tm); GD.tm = setTimeout(() => gdGuardar(), 120000); } }; }
document.addEventListener('visibilitychange', () => {
  if (!gdOn() || GD.a) return;
  if (document.visibilityState === 'hidden' && GD.tm) { clearTimeout(GD.tm); GD.tm = null; gdGuardar(); }
  else if (document.visibilityState === 'visible') setTimeout(gdPuxar, 1500);
});
setInterval(() => { if (document.visibilityState === 'visible' && gdOn() && !GD.a) gdPuxar(); }, 5 * 60000);

Object.assign(A, {
  'gd-entrar': () => {
    // Dentro de outra página (por exemplo, a versão no Claude) a Google não deixa entrar: tem de ser no endereço próprio do caderno.
    let dentro = false; try { dentro = window.top !== window.self; } catch (e) { dentro = true; }
    if (dentro || !/^https:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname)) { toast('Para ligar o Google Drive abra o caderno no seu endereço próprio (…github.io/caderno-ef/) no navegador, não dentro do Claude.', 'bad'); return; }
    const v = (($('#gd-cid') || {}).value || gdCid()).replace(/\s+/g, '');
    if (!v) { toast('Cole primeiro o ID de cliente que copiou da consola da Google.', 'bad'); $('#gd-cid') && $('#gd-cid').focus(); return; }
    if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(v)) { toast(/GOCSPX/.test(v) ? 'Isso é a «chave secreta» do cliente: copie antes o «ID de cliente», que termina em .apps.googleusercontent.com.' : 'O ID de cliente termina em .apps.googleusercontent.com: copie-o da consola da Google.', 'bad'); return; }
    if (v !== gdCid()) { CFG.gdCid = v; Store.save('cfg', CFG); } toast('A abrir a página da Google…'); gdEntrar(false); },
  'gd-agora': () => gdGuardar(true),
  'gd-rec': el => { if (!armed(el, 'Juntar a cópia do Google Drive?')) return; gdRecuperar(); },
  'gd-sair': el => { if (!armed(el, 'Desligar?')) return; GD.t = null; GD.a = false; GD.ids = {}; gdSave(); try { localStorage.removeItem('ef:gdvistos'); } catch (e) {} render(); toast('Google Drive desligado neste aparelho.'); }
});
// Arranque: volta da Google, ou renova a sessão sozinha (no máximo uma tentativa a cada 10 minutos) e junta/guarda.
aoArrancar(() => {
  gdLoad(); gdRetorno();
  if (!gdOn() || /access_token=/.test(location.hash)) return;
  if (GD.t.exp < Date.now()) { const ult = +(localStorage.getItem('ef:gdtent') || 0); if (gdSoPagina() && Date.now() - ult > 600000) setTimeout(() => gdEntrar(true), 2500); else GD.a = true; return; }
  setTimeout(() => { gdPuxar(); if (!GD.ultimo || Date.now() - new Date(GD.ultimo) > 12 * 3600e3) gdGuardar(); }, 4000);
});

// Renovação sem sair da app: no primeiro toque depois de a ligação expirar (ou 5 minutos antes), abre-se a janela
// pequena em silêncio. Os navegadores só deixam abrir janelas a partir de um toque, por isso espera-se por um.
document.addEventListener('click', () => {
  if (!gdOn() || gdSoPagina() || GD.jan && !GD.jan.closed) return;
  if (GD.t.exp - Date.now() > 300000 && !GD.a) return;
  const ult = +(localStorage.getItem('ef:gdtent') || 0); if (Date.now() - ult < 600000) return;
  gdEntrar(true);
}, true);

/* ---------- Google Drive mais simples (antes 63-google-drive-simples.js) ---------- */
// O ecrã Sincronizar passa a mostrar primeiro o Google Drive com um único botão e o estado em linguagem simples;
// as outras formas (ficheiro, OneDrive, cópias neste aparelho) ficam em «Outras formas». No topo aparece uma nuvem
// com o estado da cópia (guardado, a guardar, precisa de atenção), que abre este ecrã.
GD.busy = false;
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

function vGoogleDrive() {
  if (Store.mode === 'cloud') return '';
  const e = gdEstado(), cid = gdCid();
  const linha = {
    ok:[`Tudo guardado no Google Drive`, `Última cópia ${gdHa(GD.ultimo)}${GD.t && GD.t.email ? ' · ' + esc(GD.t.email) : ''}.`],
    busy:['A guardar no Google Drive…', 'Pode continuar a trabalhar.'],
    exp:['É preciso voltar a ligar', 'A Google pede confirmação de vez em quando.'],
    erro:['Não foi possível guardar', esc(GD.erro || '')]
  };
  let h = `<div class="sec-h"><h2>Google Drive</h2></div>`;
  if (e !== 'off') {
    const [t, s] = linha[e];
    h += `<div class="card gd-st ${e}"><div class="gd-ic">${GD_IC[gdIcK(e)]}</div><div><b>${t}</b><p class="small">${s}</p></div></div>
      <div class="btn-row gd-acts">${e === 'exp' ? '<button class="btn primary" data-a="gd-entrar">Voltar a ligar</button>' : `<button class="btn${e === 'erro' ? ' primary' : ''}" data-a="gd-agora"${e === 'busy' ? ' disabled' : ''}>${e === 'erro' ? 'Tentar de novo' : 'Guardar agora'}</button>`}
        ${navigator.share ? '<button class="btn" data-a="gd-outro">Ligar outro aparelho</button>' : ''}</div>
      <details class="desc gd-mais"${UI.gdMais ? ' open' : ''}><summary>Mais opções</summary><p class="hint">Pasta <b>Caderno EF</b> no seu Google Drive.</p>
        <div class="btn-row"><button class="btn" data-a="gd-copias">Ver as cópias no Google Drive</button></div><div id="gd-copias"></div><div class="btn-row"><button class="btn" data-a="gd-rec">Recuperar do Google Drive</button><button class="btn ghost" data-a="gd-sair">Desligar este aparelho</button></div></details>`;
    return h;
  }
  h += `<div class="card gd-hero"><div class="gd-ic">${GD_IC.off}</div><div><b>Guarde o caderno no seu Google Drive</b>
      <p class="small">O mesmo caderno no telemóvel e no computador, sempre com cópia.</p></div></div>`;
  if (cid) return h + `<div class="btn-row gd-acts"><button class="btn primary big" data-a="gd-entrar">Ligar ao Google Drive</button></div>
      <p class="hint">Abre a página da Google para escolher a conta e autorizar. Faça o mesmo em cada aparelho, com a mesma conta.</p>`;
  return h + `<div class="card form"><p class="small" style="margin:0"><b>Primeira vez:</b> prepare a conta Google (10 min, no computador).</p>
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
  const fich = `<div class="card copia-fich"><b>Sem Google Drive?</b><p class="small muted" style="margin:4px 0 8px">Guarde uma cópia num ficheiro (por exemplo, numa pen ou no e-mail). Faça-o pelo menos uma vez por semana.</p><button class="btn" data-a="backup">Guardar cópia num ficheiro agora</button></div>`;
  return vConflitos() + vGoogleDrive() + (GD.t ? '' : fich) + `<details class="gd-outras"${UI.gdOutras || (Store.mode === 'idb' && !GD.t && OD.t) ? ' open' : ''}><summary>Avançado: OneDrive, passar entre aparelhos e cópias neste aparelho</summary>${outras}</details>`;
};
Object.assign(A, {
  'gd-outro': () => { try { navigator.share({title:'Caderno EF', text:'Abra o Caderno EF neste aparelho e toque em Definições › Sincronizar › Ligar ao Google Drive:', url:odRedirect()}).catch(() => {}); } catch (e) {} }
});
setInterval(() => { if (document.visibilityState === 'visible') gdNuvem(); }, 60000);
// as secções abertas ficam abertas quando o ecrã se atualiza
document.addEventListener('toggle', e => { const d = e.target; if (!d.classList) return; if (d.classList.contains('gd-outras')) UI.gdOutras = d.open; else if (d.classList.contains('gd-mais')) UI.gdMais = d.open; }, true);
