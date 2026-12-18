/* ---------- fotografias por defeito, ícone da matéria na grelha ---------- */
// 13. Fotografias maiores na grelha ligam-se sozinhas quando pelo menos metade da turma tem fotografia (a opção em Aparência continua a mandar).
function fotoGAuto() { const t = turma(); if (!t) return false; const als = alunosOf(t); return als.length > 0 && als.filter(al => S.fotos[al.id] && S.fotos[al.id].d).length >= als.length / 2; }
{ const _al = applyLook; applyLook = function () { _al(); document.body.classList.toggle('fotog', UI.fotoG != null ? !!UI.fotoG : fotoGAuto()); }; }
// 15. Ícone e cor da matéria ao lado do seletor de coluna da grelha e nas matérias da observação rápida
function gcolIcone() {
  document.querySelectorAll('.gcnav').forEach(nav => { const s = nav.querySelector('select[data-in="gcol"]'); if (!s) return; nav.querySelector('.gc-ic') && nav.querySelector('.gc-ic').remove();
    const k = s.value || ''; if (!k.startsWith('m:')) return; const t = turma(); const i = document.createElement('span'); i.className = 'gc-ic'; i.setAttribute('aria-hidden', 'true'); i.innerHTML = subIcon(k.slice(2), t ? anoOf(t) : 7); s.before(i); });
}
{ const _r = render; render = function () { _r(); gcolIcone(); }; }
{ const _or = obsRapida; obsRapida = function () { _or(); const t = turma(); document.querySelectorAll('#sheet [data-a="or-m"]').forEach(b => { if (!b.querySelector('.si')) b.insertAdjacentHTML('afterbegin', subIcon(b.dataset.k, t ? anoOf(t) : 7)); }); }; }
