/* ---------- proteção dos dados no aparelho ----------
   1) No iPhone e no iPad, fora da app instalada, o Safari pode apagar os dados de um site ao fim de 7 dias sem o
      abrir. Pede-se, no Início, que o caderno seja instalado no ecrã principal (aí isso não acontece).
   2) Sem Google Drive nem OneDrive ligados e sem cópia há mais de 3 dias, ao abrir a app aparece logo o pedido de
      cópia (no máximo uma vez por dia). */
const ehIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
const instalada = () => navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
function iniInstalarAv() {
  if (!ehIOS() || instalada() || Store.mode === 'cloud') return '';
  const ad = +(localStorage.getItem('ef:instAdiar') || 0); if (Date.now() < ad) return '';
  return `<div class="copia-av inst-av" role="status"><span class="cp-t"><b>Instale o caderno no ecrã principal</b> No Safari, toque em Partilhar <span aria-hidden="true">⬆︎</span> e em «Adicionar ao ecrã principal». Assim o iPhone não apaga os dados quando não abre o caderno durante uns dias.</span>
    <span class="cp-b"><button class="link" data-a="inst-adiar">Mais tarde</button></span></div>`;
}
A['inst-adiar'] = () => { try { localStorage.setItem('ef:instAdiar', String(Date.now() + 7 * 864e5)); } catch (e) {} render(); };
function pedirCopia(d) {
  openSheet('Guardar uma cópia', `<div class="form"><p>${d === null ? 'Ainda não há nenhuma cópia do caderno fora deste aparelho.' : `A última cópia foi há ${d} dias.`} Se o aparelho se perder ou avariar, perdem-se as notas.</p>
    <p class="muted small">O mais simples é ligar o Google Drive: depois o caderno guarda uma cópia sozinho.</p></div>`,
    `<button class="btn" data-a="sh-close">Mais tarde</button><button class="btn" data-a="dsec-go" data-k="sync">Ligar o Google Drive</button><button class="btn primary" data-a="backup">Guardar cópia agora</button>`);
}
// Decide-se uma só vez, com os dados que havia ao abrir a app.
document.addEventListener('ef-pronto', () => {
  if (Store.mode === 'cloud' || Object.keys(S.aulas).length < 3) return;
  if ((typeof gdOn === 'function' && gdOn()) || (typeof odOn === 'function' && odOn())) return;
  const d = diasSemCopia(); if (d !== null && d <= 3) return;
  const hoje = today(); if (localStorage.getItem('ef:copiaPedida') === hoje) return;
  try { localStorage.setItem('ef:copiaPedida', hoje); } catch (e) {}
  setTimeout(() => { if ($('#sheet') && $('#sheet').hidden) pedirCopia(d); }, 1500);
}, {once:true});
