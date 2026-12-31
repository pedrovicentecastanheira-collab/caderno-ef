/* ---------- Mais simples: o Início, a barra do Avaliar e as siglas ---------- */

/* 1. Início: menos texto e menos caixas */
// Listas longas de nomes nos avisos ficam nos 2 primeiros e «mais N» (a lista toda vê-se ao tocar no aviso).
{ const _al = alertsOf; alertsOf = function () {
  return _al.apply(this, arguments).map(x => { const m = x.txt && x.txt.match(/^([\s\S]*?: )([^:]+)\.$/); if (!m) return x;
    const ns = m[2].split(', '); if (ns.length <= 3 || ns.some(n => n.split(' ').length > 3)) return x;
    return Object.assign(x, {txt:`${m[1]}${ns.slice(0, 2).join(', ')} e mais ${ns.length - 2}.`}); });
}; }
// (o aviso de cópia curto, o «sem aulas» numa linha e a agenda vazia numa linha estão no próprio Início: 30, 65 e 59)

/* 2. Avaliar: uma só linha de botões; domínios e filtros em «Opções» */
// (a barra do Avaliar, já com «Opções» e «?», está em 07-competencias.js: gToolbar)
function sheetOpcoesGrelha(doms) {
  const nf = (UI.todo ? 1 : 0) + (UI.sort ? 1 : 0);
  const body = `${doms ? `<div class="lbl">Ver na grelha</div><div class="list op-dom">${Object.keys(GN).map(g => `<button class="li${UI.hide[g] ? '' : ' on'}" data-a="g-grp" data-g="${g}" aria-pressed="${!UI.hide[g]}"><span class="op-ck" aria-hidden="true">${UI.hide[g] ? '' : '✓'}</span><span class="who"><b>${esc(GN[g] === 'FITescola' ? 'Aptidão física (FITescola)' : GN[g])}</b></span></button>`).join('')}</div>` : ''}
    <div class="list op-mais">
      <button class="li" data-a="g-filtros"><span class="who"><b>Filtros e ordem${nf ? ' · ' + nf : ''}</b><span class="meta">Só os alunos com avaliações em falta; ordenar por uma coluna.</span></span></button>
      <button class="li" data-a="mn-open"><span class="who"><b>Notas das matérias</b><span class="meta">Ajustar a nota de cada matéria e da aptidão física.</span></span></button>
      <button class="li" data-a="siglas"><span class="who"><b>O que querem dizer as siglas</b><span class="meta">NI, PI, I, PE, E, PA, A e as outras abreviaturas.</span></span></button></div>`;
  if ($('#sheet').hidden || !$('#sheet .op-mais')) openSheet('Opções da grelha', body, `<button class="btn primary" data-a="sh-close">Feito</button>`); else updSheet(body, `<button class="btn primary" data-a="sh-close">Feito</button>`);
}
{ const _gg = A['g-grp']; A['g-grp'] = el => { const naFolha = !!el.closest('#sheet'); _gg(el); if (naFolha) { sheetOpcoesGrelha(true); render(); } }; }

/* 3. Siglas: explicadas num só sítio e menos abreviaturas à vista */
Object.assign(AVL, {pont:'Pontual.', mat:'Material', resp:'Respeito', emp:'Empenho', lid:'Liderança'});
{ const _gc = gCols; gCols = function () {
  return _gc.apply(this, arguments).map(c => c.k === 't:AF' ? Object.assign(c, {label:'Nota mat.'}) : c.k === 't:AV' ? Object.assign(c, {label:'Nota atit.'}) : c);
}; }
const SIGLAS = [['AF', 'Nota das matérias (atividades físicas)'], ['Apt.', 'Aptidão física (FITescola)'], ['Con.', 'Conhecimentos'], ['Atit.', 'Atitudes'],
  ['ZS', 'Zona Saudável do FITescola'], ['ZA', 'Perfil Atlético do FITescola'], ['Fora', 'Fora da Zona Saudável'], ['n/a', 'Não se aplica (dispensa)'], ['+/−', 'Registos positivos e negativos das aulas'], ['↳', 'Indicador ou marca dentro da matéria de cima']];
function sheetSiglas() {
  openSheet('O que querem dizer as siglas', `<p class="hint" style="margin-top:0">Os níveis das matérias, do mais baixo ao mais alto, e a nota que cada um vale (0 a 20):</p>
    <table class="sig-t"><tbody>${LV.map(l => `<tr><th scope="row"><span class="c ${GLV[l]}">${l}</span></th><td>${esc(LVN[l])}</td><td class="num-t">${LVP[l]}</td></tr>`).join('')}</tbody></table>
    <p class="hint">«Parte do nível» quer dizer que o aluno já faz pelo menos metade das competências desse nível.</p>
    <div class="lbl">Outras abreviaturas</div><table class="sig-t"><tbody>${SIGLAS.map(([s, n]) => `<tr><th scope="row">${esc(s)}</th><td colspan="2">${esc(n)}</td></tr>`).join('')}</tbody></table>
    <p class="hint">Valores em itálico foram calculados pela app (por exemplo, a partir das faltas ou da marca).</p>`, `<button class="btn primary" data-a="sh-close">Percebi</button>`);
}
Object.assign(A, { 'g-opcoes': el => sheetOpcoesGrelha(el.dataset.d === '1'), 'siglas': () => sheetSiglas() });
// Na barra de baixo, o nível escolhido aparece por extenso.
{ const _ge = gEditor; gEditor = function () {
  _ge.apply(this, arguments); if (!SEL || !SEL.k.startsWith('m:')) return;
  const t = turma(), d = t && lvOf(avalOf(t.id, UI.p), SEL.aid, SEL.k.slice(2)), g = $('#ged .gbr');
  if (d && g && LVN[d.l]) { g.insertAdjacentHTML('afterend', `<p class="hint lv-ext"><b>${esc(d.l)}</b> = ${esc(LVN[d.l])}${d.auto ? ' (calculado)' : ''}</p>`); document.documentElement.style.setProperty('--ged-h', $('#ged').offsetHeight + 'px'); }
}; }
