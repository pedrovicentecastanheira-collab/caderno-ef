/* ---------- acessibilidade (2): gráficos em tabela e com padrões, grelha por teclado, vibração, relatórios claros e ouvidos ---------- */

// zona de anúncios para o leitor de ecrã
function anunciar(txt) { let el = $('#anunciar'); if (!el) { el = document.createElement('div'); el.id = 'anunciar'; el.className = 'sr-only'; el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); } el.textContent = ''; setTimeout(() => { el.textContent = txt; }, 30); }

/* 1. Todos os gráficos com «Ver em tabela» (os que ainda não tinham), a partir dos valores de cada barra ou ponto */
function grTabelas(raiz) {
  raiz.querySelectorAll('figure.vfig').forEach(f => {
    if (f.querySelector('.vtab, .gr-tab')) return;
    const tips = [...new Set([...f.querySelectorAll('[data-tip]')].map(x => x.getAttribute('data-tip')).filter(Boolean))];
    const lbl = [...f.querySelectorAll('svg[aria-label]')].map(x => x.getAttribute('aria-label')).filter(Boolean);
    if (!tips.length) { if (lbl.length && !f.querySelector('.gr-desc')) f.insertAdjacentHTML('beforeend', `<p class="sr-only gr-desc">${esc(lbl.join('. '))}</p>`); return; }
    const linhas = tips.map(t => { const i = t.indexOf(':'); return i > 0 ? [t.slice(0, i), t.slice(i + 1).trim()] : [t, '']; });
    f.insertAdjacentHTML('beforeend', `<details class="vtab gr-tab"><summary>Ver em tabela</summary><div class="tbl-wrap"><table><thead><tr><th class="l">Item</th><th>Valor</th></tr></thead><tbody>${linhas.map(([a, b]) => `<tr><td class="l">${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table></div></details>`);
  });
}

/* 3. Gráficos legíveis sem distinguir cores: riscas no vermelho, pontos no cinzento (com «Símbolos além da cor») */
const GR_PAD = {'var(--st-crit)':'gp-ris', 'var(--v-none)':'gp-pts'};
function grPadroes(raiz) {
  if (!document.body.classList.contains('simb')) return;
  if (!$('#gr-defs')) document.body.insertAdjacentHTML('beforeend', `<svg id="gr-defs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <pattern id="gp-ris" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="transparent"/><line x1="0" y1="0" x2="0" y2="6" stroke="rgba(255,255,255,.75)" stroke-width="2.4"/></pattern>
    <pattern id="gp-pts" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.3" fill="rgba(0,0,0,.45)"/></pattern></defs></svg>`);
  raiz.querySelectorAll('svg.viz, svg.evol').forEach(s => {
    if (s.dataset.pad) return; s.dataset.pad = '1';
    s.querySelectorAll('[fill]').forEach(el => { const p = GR_PAD[el.getAttribute('fill')]; if (!p) return; const c = el.cloneNode(false); c.setAttribute('fill', `url(#${p})`); c.removeAttribute('data-tip'); c.setAttribute('pointer-events', 'none'); el.after(c); });
  });
  raiz.querySelectorAll('.vleg i').forEach(i => { const st = i.getAttribute('style') || ''; Object.entries(GR_PAD).forEach(([cor, p]) => { if (st.includes(cor)) i.classList.add(p); }); });
}

/* 2. Grelha de avaliação por teclado e leitor de ecrã: Tab entra na grelha, setas mudam de célula, Enter escolhe; cada célula diz aluno, coluna e valor */
function grelhaAcessivel(raiz) {
  const tb = raiz.querySelector('table.gt2'); if (!tb) return;
  const ths = [...tb.querySelectorAll('thead tr.cols th')], cols = ths.map(th => th.getAttribute('title') || th.textContent.trim());
  let primeiro = null, sel = null;
  tb.querySelectorAll('tbody tr').forEach(tr => {
    const nome = (tr.querySelector('th.rh') || {}).title || ''; let i = 0;
    tr.querySelectorAll('td.c').forEach(td => { const v = td.textContent.trim(); td.setAttribute('aria-label', `${nome}, ${cols[i] || ''}: ${v || 'vazio'}`); td.tabIndex = -1; if (!primeiro) primeiro = td; if (td.classList.contains('sel')) sel = td; i++; });
  });
  const alvo = sel || primeiro; if (alvo) alvo.tabIndex = 0;
  if (sel) { const ae = document.activeElement; if (!ae || ae === document.body) sel.focus({preventScroll:true}); }
}
document.addEventListener('keydown', e => {
  const td = e.target; if (!td || !td.matches || !td.matches('table.gt2 td.c') || (e.key !== 'Enter' && e.key !== ' ')) return;
  if (SEL && SEL.aid === td.dataset.aid && SEL.k === td.dataset.k) return;   // já escolhida: o teclado da grelha trata
  e.preventDefault(); e.stopPropagation(); td.click();
}, true);
let _grSel = '';
function grelhaAnunciar() {
  if (!SEL || UI.tab !== 'avaliar') { _grSel = ''; return; }
  const td = document.querySelector('table.gt2 td.c.sel'); if (!td) return;
  const k = SEL.aid + '|' + SEL.k + '|' + td.textContent.trim(); if (k === _grSel) return; _grSel = k; anunciar(td.getAttribute('aria-label') || '');
}

aposRender(() => { const m = $('#main'); if (!m) return; grTabelas(m); grPadroes(m); grelhaAcessivel(m); grelhaAnunciar(); });
{ const _pd = printDoc; printDoc = function (l, h) { _pd(l, h); const p = $('#print'); if (p) { grTabelas(p); grPadroes(p); } }; }

/* 5. Vibração curta a confirmar cada registo (presença, nível, competência), para não ter de olhar */
const vibrar = (ms = 12) => { if (UI.vib === 'nao') return; try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
['ma-ps', 'pv-ps', 'lv', 'ma-allp', 'av-go'].forEach(k => { const f = A[k]; if (f) A[k] = (...a) => { const r = f(...a); vibrar(); return r; }; });
{ const _ea = evAdd; evAdd = function (...a) { const r = _ea(...a); vibrar(a[5] ? 12 : [8, 40, 8]); return r; }; }
APAR_OPC.push({k:'vib', n:'Vibrar ao registar', ops:[['sim', 'Sim'], ['nao', 'Não']], pad:'sim', dica:'Uma vibração curta confirma cada presença ou nível, sem olhar para o ecrã.'});

/* 6. Relatório para os encarregados de educação: «Como ler este relatório», sem siglas */
function eeLer(t) {
  const e5 = t.escala === '1-5';
  return `<div class="ee-ler"><b>Como ler este relatório</b><ul>
    <li><b>Classificação</b>: ${e5 ? 'de 1 a 5; a partir de 3 é positiva' : 'de 0 a 20; a partir de 10 é positiva'}.</li>
    <li><b>Níveis nas matérias</b>: Introdutório (está a aprender o básico), Elementar (já faz bem o essencial) e Avançado (domina e aplica em jogo).</li>
    <li><b>Aptidão física (FITescola)</b>: a Zona Saudável é o valor recomendado para a idade e o sexo; «fora da zona» quer dizer que vale a pena treinar esse aspeto.</li>
    <li><b>Atitudes</b>: pontualidade, material, respeito, empenho e entreajuda nas aulas.</li>
    <li>Para qualquer dúvida, fale com ${CFG.prof ? 'o professor ' + esc(CFG.prof) : 'o professor de Educação Física'}.</li></ul></div>`;
}
const EE_SIGLAS = [[/\bAF\b/g, 'Atividades Físicas'], [/\bZS\b/g, 'Zona Saudável'], [/\bZA\b/g, 'Zona Atlética'], [/\bAE\b/g, 'Aprendizagens Essenciais'], [/\bEE\b/g, 'Encarregado de Educação']];
function semSiglas(html) { return html.replace(/>([^<]+)</g, (m, txt) => '>' + EE_SIGLAS.reduce((s, [re, n]) => s.replace(re, n), txt) + '<'); }
// relatório individual: siglas por extenso e a caixa «Como ler este relatório» (passo de relHtml, em 16)
function relParaPais(h, t) { return semSiglas(h).replace(/<\/section>\s*$/, eeLer(t) + '</section>'); }

/* 7. Ouvir o relatório do aluno (na ficha e no modo aluno), com a voz do aparelho */
function relAlunoTexto(t, p, al) { const d = document.createElement('div'); d.innerHTML = relAlunoHtml(t, p, al); d.querySelectorAll('img, svg, script, style').forEach(x => x.remove()); return d.textContent.replace(/\s+/g, ' ').trim(); }
A['tts-rel'] = el => { const t = turma(), al = t && (t.alunos || []).find(x => x.id === el.dataset.id); if (al) falar(relAlunoTexto(t, UI.p, al)); };
A['tts-parar'] = () => { try { speechSynthesis.cancel(); } catch (e) {} };
const ttsRelBtn = al => ttsOk() ? `<div class="btn-row tts-rel"><button class="btn" data-a="tts-rel" data-id="${esc(al.id)}">🔊 Ouvir o relatório do aluno</button><button class="btn ghost" data-a="tts-parar">Parar</button></div>` : '';
{ const _ap = vAlunoPage; vAlunoPage = function (t, al, split) { const h = _ap(t, al, split); if ((UI.atab || 'resumo') !== 'resumo' || !ttsOk()) return h; const i = h.indexOf('<div class="card form sg-card"'); return i < 0 ? h : h.slice(0, i) + ttsRelBtn(al) + h.slice(i); }; }
{ const _kr = kiRender; kiRender = function () { _kr(); const el = typeof kiEl === 'function' ? kiEl() : null; if (!el || el.querySelector('[data-a="tts-rel"]') || !ttsOk() || typeof KI === 'undefined' || !KI.aid) return; const t = turma(), al = t && (t.alunos || []).find(x => x.id === KI.aid); const h = el.querySelector('.ki-t'); if (al && h) h.insertAdjacentHTML('afterend', ttsRelBtn(al)); }; }
