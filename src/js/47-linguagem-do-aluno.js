/* ---------- linguagem do aluno, desafio com treino, passaporte e relatório de uma página ---------- */
// Cada competência oficial ganha uma frase curta para o aluno (até ~15 palavras). A frase automática corta o texto
// oficial na primeira ideia; o professor pode reescrevê-la (CFG.cal, partilhada com o grupo).
const calKey = (ciclo, m, c) => ciclo + '|' + m + '|' + c.id;
const CTXI = /^(em|na|no|nas|nos|após|durante|quando|numa?|perante|a partir|sem|depois)\b/i;
const FIMX = /\s+(ou|e|de|da|do|das|dos|a|o|os|as|com|em|para|por|ao|aos|na|no|nas|nos|num|numa|que|se|um|uma|lhe|à|às|pela|pelo)$/i;
function autoShort(s) {
  s = String(s || '').replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  let parts = splitTop(s.replace(/[.;,:]\s*$/, ''), ', ').flatMap(x => x.split(/;\s*|:\s+/)).map(x => x.trim()).filter(Boolean);
  while (parts.length > 1 && CTXI.test(parts[0])) parts.shift();          // o contexto não é o que o aluno faz
  parts[0] = parts[0].replace(/^e\s+/i, '');
  const wc = x => x.split(' ').length; let out = '';
  for (const p of parts) { if (out && wc(out) >= 7) break; out = out ? out + ', ' + p : p; }
  if (wc(out) > 16) { out = out.split(' ').slice(0, 16).join(' '); const c = out.lastIndexOf(', '); if (c > 0 && wc(out.slice(0, c)) >= 6) out = out.slice(0, c); }
  out = out.replace(/\s+-\s*$/, ''); while (FIMX.test(out)) out = out.replace(FIMX, '');
  out = paraAluno(out).trim().replace(/\s*,\s*\.\s*/g, '. ').replace(/[,;:\-]$/, ''); return out.charAt(0).toUpperCase() + out.slice(1) + '.';
}
// Frases de lista («Realiza com correção…, no jogo e em exercícios critério, as ações: a) passe, b) remate…»): diz-se o que se faz.
function listaAluno(s) {
  s = String(s).replace(/\s*\([^)]*\)/g, ''); const i = s.search(/(^|[\s,;:])a\)\s*/);
  if (i < 0 || !/^(em [^,]*,\s*)?(realiza|executa|efetua|aplica)\b/i.test(s)) return null;
  const its = s.slice(i).split(/(?:^|[\s,;:])[a-z]\)\s*/).map(x => x.replace(/[,;.:]+\s*$/, '').replace(/,?\s+(e,?\s+)?(em situação de exercício|em exercício critério|no ataque|na defesa)$/i, '').replace(/\s+(e|ou|o|a|os|as)$/i, '').replace(/,?\s+(e,?\s+)?(em situação de exercício|em exercício critério|no ataque|na defesa)$/i, '').replace(/^(e|o|a|os|as)\s+/i, '').trim()).filter(x => x && x.split(' ').length <= 6);
  if (!its.length) return null;
  const ver = /refer|anterior/i.test(s.slice(0, i)) ? 'Além do que já fazias, faz bem' : 'Faz bem';
  return `${ver} no jogo: ${its.slice(0, 3).map(x => x.charAt(0).toLowerCase() + x.slice(1)).join(', ')}${its.length > 3 ? '…' : ''}.`.replace(/\s+/g, ' ');
}
// Depois de «se», «quando»… o verbo passa à 2.ª pessoa (o aluno lê «se tens espaço», não «se tem espaço»).
const VB2 = {tem:'tens', 'está':'estás', estiver:'estiveres', tiver:'tiveres', recebe:'recebes', receber:'receberes', pode:'podes', puder:'puderes', consegue:'consegues', conseguir:'conseguires', vai:'vais', for:'fores', 'é':'és', dispõe:'dispões', possui:'possuis', ganha:'ganhas', perde:'perdes', vê:'vês', fica:'ficas', ficar:'ficares', recupera:'recuperas', recuperar:'recuperares', dribla:'driblas', conquista:'conquistas', ganhar:'ganhares', perder:'perderes'};
// Palavras difíceis para um aluno de 10 a 15 anos, trocadas por palavras do dia a dia.
const GLOS = [[/,?\s*(no jogo e |em jogo e |em situação de jogo e )?em exercícios[- ]critério,?/gi, ''], [/\s*(,|\be\b|\bou\b)?\s*em exercícios?[- ]critério/gi, ''], [/\bcorreta e oportunamente\b/gi, 'bem e a tempo'], [/\boportunamente\b/gi, 'no momento certo'], [/\bcom oportunidade\b/gi, 'no momento certo'], [/\bconsoante\b/gi, 'conforme'],
  [/\brepulsão dos braços\b/gi, 'empurrão dos braços'], [/\bem extensão\b/gi, 'esticados'], [/\bnum plano vertical\b/gi, 'na parede'], [/\benquadra-te ofensivamente\b/gi, 'vira-te para a baliza'], [/\benquadra-te\b/gi, 'vira-te de frente para o jogo'],
  [/\badequadamente\b/gi, 'bem'], [/\bcorreção global\b/gi, 'boa técnica'], [/\bo respetivo\b/gi, 'o seu'], [/\ba respetiva\b/gi, 'a sua'], [/,?\s*(em|no) jogo e (em )?exercícios?[- ]critério/gi, ''], [/\bexercícios?[- ]critério\b/gi, 'exercícios'],
  [/^realiza com (correção|boa técnica)( técnica)?( e (oportunidade|no momento certo))?:\s*/i, 'No jogo, faz bem: ']];
function simplesAluno(s) {
  GLOS.forEach(([r, x]) => { s = s.replace(r, x); });
  s = s.replace(/(^|\s)(se|quando|sempre que|caso|enquanto)\s+([^\s,.;:]+)/gi, (w, i, a, v) => VB2[v.toLowerCase()] ? i + a + ' ' + VB2[v.toLowerCase()] : w);
  s = paraAluno(s).trim(); s = s.charAt(0).toUpperCase() + s.slice(1);
  return s.replace(/\s{2,}/g, ' ').replace(/\s+([,.])/g, '$1').replace(/,\s*\./g, '.');
}
// Subitens que só fazem sentido com a frase-mãe («Para finalizar.», «Logo que perde a bola.»): junta-se a ação da frase-mãe.
const FRAG = /^(para|se|ao|à|aos|às|logo que|nos|nas|face|na sequência|com o base|com os dois|com o volante|o base|o volante|dois bases|base em|batendo|executando|controlando|realizando|desmarcações|[“"«])/i;
// Infinitivo do programa (Natação) para o imperativo do aluno: «Nadar 50 m» → «Nada 50 m».
const INF = {fazer:'Faz', ter:'Tem', ver:'Vê', manter:'Mantém', propor:'Propõe'};
const INFS = /^(coordenar|flutuar|associar|deslocar|saltar|realizar|nadar|iniciar|utilizar|combinar|manter|executar|efetuar|aplicar|mergulhar|respirar|propor|conhecer|cooperar|participar|apresentar|elaborar|identificar|analisar|interpretar|fazer|ter|ver)(-se|-te)?\b/i;
function imperativo(s) { if (!INFS.test(s)) return s; s = s.replace(/\be (combinar|realizar|manter|executar|coordenar)\b/gi, (w, v) => 'e ' + v.slice(0, -1)); return s.replace(/^([A-Za-zçãõáéíóúâêô]+)(r)(-te|-se)?\b/, (w, b, r, cl) => { const k = (b + r).toLowerCase(); const v = INF[k] || (/ar$|er$/.test(k) ? b : /ir$/.test(k) ? b.slice(0, -1) + 'e' : null); return v ? v.charAt(0).toUpperCase() + v.slice(1).toLowerCase() + (cl ? '-te' : '') : w; }); }
// Restos sem sentido no fim de uma frase cortada: uma frase de até 3 palavras depois do ponto, ou um verbo sem complemento.
function limpaFim(s) { s = s.replace(/\.\s+[^.]{1,25}\.$/, '.').replace(/\s+(realiza|realizar|mantém|executa|efetua|favoreçam|diferentes|este|esta|em diferentes)\.$/i, '.').replace(/\.{2,}$/, '.'); return s.replace(/[,;:]\.$/, '.'); }
function curtoAluno(c) {
  let t = c.txt; const ctxU = String(c.ctx || '').split(' — ').pop();
  if (FRAG.test(t.trim()) && ctxU) { const pai = autoShort(ctxU).replace(/[.:]$/, ''), fr = autoShort(t), j = pai + ': ' + fr.replace(/^./, x => x.toLowerCase()); return j.split(' ').length > 16 && fr.split(' ').length >= 5 ? fr : j; }
  const r = autoShort(t);
  // Ficou só um bocado da frase («Para finalizar.»): junta-se a ação da frase-mãe.
  if ((r.split(' ').length < 4 || /^(Para|Se|Ao|À|Logo que)\b/.test(r) && !/,/.test(r)) && ctxU) return autoShort(ctxU).replace(/[.:]$/, '') + ': ' + r.replace(/^./, x => x.toLowerCase());
  return r;
}
function cAluno(ciclo, m, c) { const own = ((CFG && CFG.cal) || {})[calKey(ciclo, m, c)]; if (own) return own; const k = calT(c.txt), cur = CALT[k] || Object.keys(CALT).find(x => k.startsWith(x)); if (cur) return CALT[cur] || CALT[k]; return limpaFim(simplesAluno(imperativo(listaAluno(c.txt) || curtoAluno(c)))); }
// Exercício do banco que melhor treina uma competência: mesmo nível e mais palavras em comum.
const palavras = s => new Set(String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter(w => w.length >= 5));
function exPara(m, c) {
  const xs = exAll().filter(x => x.m === m); if (!xs.length) return null; const cw = palavras(c.txt + ' ' + (c.ctx || ''));
  return xs.map(x => { let n = x.lv === c.k ? 2 : 0; palavras(x.nome + ' ' + x.desc + ' ' + x.crit).forEach(w => { if (cw.has(w)) n++; }); return {x, n}; }).sort((a, b) => b.n - a.n)[0].x;
}
// Desafio completo: o que tens de conseguir, como treinar e como sabes que já consegues.
function desafioPlus(t, p, al, m) {
  const d = desafioDe(t, p, al, m); if (!d) return null;
  if (d.own || !d.c) return {alvo:d.txt, own:true};
  const ex = exPara(m, d.c);
  return {alvo:cAluno(t.ciclo, m, d.c), c:d.c, ev:d.ev, ex, crit:ex && ex.crit ? ex.crit : null};
}
function desafioBloco(d, compact) {
  return `<p class="dp-a">${esc(d.alvo)}</p>${d.ex ? `<p class="dp-l"><b>Como treinar:</b> ${esc(d.ex.nome)}${compact ? '' : (d.ex.desc ? ` — ${esc(encurta(d.ex.desc, 140))}` : '')}</p>` : ''}${d.crit ? `<p class="dp-l"><b>Já consegues quando:</b> ${esc(d.crit)}</p>` : ''}`;
}
// Substitui o bloco do próximo desafio na ficha do aluno.
desafioHtml = function (t, p, al, m, edit) {
  const d = desafioPlus(t, p, al, m); if (!d) return '';
  return `<div class="desf"><span class="desf-k">Próximo desafio</span>${desafioBloco(d)}${d.c ? `<details class="dp-of"><summary>Competência oficial ${esc(d.c.id)}</summary><p class="small">${d.c.ctx ? esc(d.c.ctx) + ': ' : ''}${esc(d.c.txt)}</p></details>` : ''}${d.ev ? `<span class="small muted">Evidências: ${evDots(d.ev)}</span>` : ''}${edit ? `<button class="link" data-a="des-edit" data-aid="${esc(al.id)}" data-m="${esc(m)}">${d.own ? 'Editar o desafio' : 'Escrever outro desafio'}</button>` : ''}</div>`;
};
cartoesHtml = function (t, p) {
  const ms = matsOf(t, p);
  return `<section class="rel">${docHead('Cartões de desafio · ' + t.nome, perLabel(p, true))}<div class="cards-des">${alunosOf(t).map(al => { const ls = ms.map(m => ({m, l:(lvOf(avalOf(t.id, p), al.id, m) || {}).l, d:desafioPlus(t, p, al, m)})).filter(x => x.d);
    return `<div class="cdes"><b>${esc(al.nome)}</b>${ls.length ? ls.map(x => `<div class="cdes-m"><span>${esc(x.m)}${x.l ? ' · ' + esc(LVN[x.l]) : ''}</span>${desafioBloco(x.d, true)}</div>`).join('') : '<p class="small">Sem desafios: faltam níveis ou competências.</p>'}</div>`; }).join('')}</div></section>`;
};

/* passaporte: o caminho todo da matéria, em linguagem do aluno, com o que já consegue assinalado */
// Domina: assinalada, ou dominada pelas evidências; sem nada assinalado, conta o nível atribuído (níveis completos).
function domina(v, aid, m, c) {
  const tk = tksOf(v, aid, m) || {}, ev = evMap(v, aid, m);
  if (tk[c.id] || evState(ev[c.id]) === 'dom') return true;
  if (Object.values(tk).some(Boolean) || Object.keys(ev).length) return false;
  const l = (lvOf(v, aid, m) || {}).l; return !!l && ({NI:[], PI:[], I:['I'], PE:['I'], E:['I', 'E'], PA:['I', 'E'], A:['I', 'E', 'A']}[l] || []).includes(c.k);
}
function passHtml(t, p, al, m, ecra) {
  const v = avalOf(t.id, p), cs = compsOf(t.ciclo, m); if (!cs.length) return '';
  const lv = ['I', 'E', 'A'].filter(k => cs.some(c => c.k === k)), aqui = lv.find(k => cs.some(c => c.k === k && !domina(v, al.id, m, c))) || null;
  const tot = cs.length, ok = cs.filter(c => domina(v, al.id, m, c)).length;
  return `<div class="pass${ecra ? ' ecra' : ''}"><div class="pass-h"><div><span class="pass-k">Passaporte · ${esc(m)}</span><b>${esc(al.nome)}</b></div><span class="pass-n"><b>${ok}</b>/${tot}</span></div>
    <div class="pass-bar"><i style="width:${tot ? ok / tot * 100 : 0}%"></i></div>
    ${lv.map(k => { const xs = cs.filter(c => c.k === k), n = xs.filter(c => domina(v, al.id, m, c)).length;
      return `<div class="pass-l${k === aqui ? ' aqui' : ''}"><div class="pass-lh"><b>${LVN[k]}</b><span>${n}/${xs.length}</span>${k === aqui ? '<em>Estás aqui</em>' : n === xs.length ? '<em class="ok">Conseguido</em>' : ''}</div>
        <ul>${xs.map(c => { const d = domina(v, al.id, m, c); return `<li class="${d ? 'ok' : ''}"><span class="bx">${d ? '✓' : ''}</span>${esc(cAluno(t.ciclo, m, c))}</li>`; }).join('')}</ul></div>`; }).join('')}</div>`;
}
const passDoc = (t, p, als, m) => `<section class="rel">${docHead('Passaportes · ' + m, t.nome + ' · ' + perLabel(p, true))}<div class="pass-g">${als.map(al => passHtml(t, p, al, m)).join('')}</div></section>`;

/* relatório de uma página para o aluno: um cartão por matéria, com perguntas que o aluno entende */
// Escada dos níveis: o aluno vê em que degrau está e qual é o seguinte.
function escadaHtml(l) {
  const i = l ? LVI(l) : -1, ks = ['I', 'E', 'A'];
  return `<div class="esc" role="img" aria-label="${esc(l ? 'Estás em ' + LVN[l] : 'Ainda sem nível')}">${ks.map((k, j) => `<span class="esc-d${LVI(k) <= i ? ' on' : ''}${ks.findIndex(x => LVI(x) > i) === j ? ' prox' : ''}" style="--h:${(j + 1) * 6 + 6}px">${LVI(k) <= i && (j === 2 || LVI(ks[j + 1]) > i) ? '<i class="esc-eu" aria-hidden="true"></i>' : ''}<b>${LVN[k]}</b></span>`).join('')}</div>`;
}
// Os passos do treino: frases curtas da descrição do exercício (no máximo 3).
const passosDe = s => String(s || '').split(/(?<=[.;])\s+|\s*;\s*/).map(x => x.replace(/[.;]\s*$/, '').trim()).filter(x => x && x.split(' ').length <= 18).slice(0, 3);
const critDe = s => String(s || '').split(/\s*;\s*/).map(x => x.replace(/\.$/, '').trim()).filter(Boolean).slice(0, 3);
function cartaoMateria(t, p, al, m, r, v) {
  const l = r.lv[m], cs = compsOf(t.ciclo, m), feitos = cs.filter(c => domina(v, al.id, m, c)), d = desafioPlus(t, p, al, m);
  const ult = feitos.slice(-2).map(c => cAluno(t.ciclo, m, c)), ex = d && d.ex, ps = ex ? passosDe(ex.desc) : [], cr = d && d.crit ? critDe(d.crit) : [];
  const lk = ex && ex.link ? ex.link : '';
  return `<div class="ra-m ca" data-m="${esc(m)}"><div class="ra-h"><b>${typeof subIcon === 'function' ? subIcon(m) : ''}${esc(m)}</b>${escadaHtml(l)}</div>
    <div class="ca-g">
      <div class="ca-b ok"><span class="ca-k"><i aria-hidden="true">✅</i>O que já consegues</span>${ult.length ? `<ul>${ult.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p>Ainda estamos a observar.</p>'}</div>
      <div class="ca-b nx"><span class="ca-k"><i aria-hidden="true">🎯</i>O teu próximo passo</span><p class="ca-alvo">${d ? esc(d.alvo) : 'Mantém o que já consegues e ajuda os colegas.'}</p></div>
      ${ex ? `<div class="ca-b tr"><span class="ca-k"><i aria-hidden="true">🏃</i>Como treinar: ${esc(ex.nome)}</span>${ps.length ? `<ol>${ps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}${lk ? `<span class="ca-qr" data-qr="${esc(lk)}">${window.qrcode ? qrSvg(lk, 64) : ''}</span><span class="ca-qrt">Vê o vídeo: aponta a câmara</span>` : ''}</div>` : ''}
      ${cr.length ? `<div class="ca-b sei"><span class="ca-k"><i aria-hidden="true">👀</i>Sabes que consegues quando…</span><ul>${cr.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    </div></div>`;
}
// FITescola com números: o resultado, onde começa a Zona Saudável e quanto falta.
function fitAluno(t, p, al, r, v) {
  const fv = (v.fit || {})[al.id] || {}, num = x => String(Math.round(x * 10) / 10).replace('.', ',');
  const ls = FIT.filter(f => r.zones[f.k] != null).map(f => {
    const z = r.zones[f.k], ref = f.bool ? null : fitRef(f.k, al.sexo, r.age), val = parseFloat(String(fv[f.k] ?? '').replace(',', '.')), u = f.u ? ' ' + f.u : '';
    let txt = '';
    if (ref && !isNaN(val)) { const falta = f.dir > 0 ? ref.zs - val : val - ref.zs;
      txt = `${num(val)}${u}${z ? ' — estás na Zona Saudável.' : ` — a Zona Saudável começa em ${num(ref.zs)}${u}. ${falta > 0 ? (f.dir > 0 ? 'Faltam ' : 'Tens de baixar ') + num(falta) + u + '.' : ''}`}`; }
    else txt = z ? 'Estás na Zona Saudável.' : 'Ainda fora da Zona Saudável.';
    return `<li class="${z ? 'ok' : 'nx'}"><b>${z ? '✓' : '↑'} ${esc(f.n)}:</b> ${esc(txt)}</li>`; });
  return ls.length ? `<h2>A tua aptidão física</h2><ul class="ra-fit2">${ls.join('')}</ul>${pfitOf(t, al) ? '<p class="rel-s">Tens um plano para melhorar: pede-o ao teu professor.</p>' : ''}` : '';
}
function relAlunoHtml(t, p, al) {
  const r = calc(t, p, al), v = avalOf(t.id, p), ms = [...new Set([...Object.keys(r.lv), ...matsOf(t, p)])].filter(m => compsOf(t.ciclo, m).length || r.lv[m]);
  const ph = S.fotos[al.id] ? `<img src="${esc(S.fotos[al.id].d)}" alt="">` : `<span class="rph">${esc((al.nome || '?')[0])}</span>`;
  let h = `<section class="rel relal">${docHead('O meu percurso em Educação Física', perLabel(p, true))}<div class="rel-id">${ph}<div><h1>${esc(al.nome)}</h1><div class="rel-s">Turma ${esc(t.nome)}</div></div><button class="btn sm noprint ra-ouvir" data-a="ra-ouvir" data-aid="${esc(al.id)}" aria-label="Ouvir os próximos passos">🔊 Ouvir</button></div>`;
  h += ms.map(m => cartaoMateria(t, p, al, m, r, v)).join('');
  if (r.apfOn) h += fitAluno(t, p, al, r, v);
  if (!window.qrcode && h.includes('data-qr=') && typeof qrCarregar === 'function') qrCarregar().then(ok => { if (ok) document.querySelectorAll('.ca-qr[data-qr]').forEach(e => { if (!e.firstChild) e.innerHTML = qrSvg(e.dataset.qr, 64); }); });
  { const obj = q => (((avalOf(t.id, q).auto || {})[al.id] || {}).txt || '').trim(), ag = obj(p), ant = p > 1 ? obj(p - 1) : '';
    if (ag || ant) h += `<div class="ra-obj">${ant ? `<p><b>No ${esc(perLabel(p - 1, true))} propuseste-te:</b> «${esc(ant)}»</p>` : ''}${ag ? `<p><b>O teu objetivo:</b> «${esc(ag)}»</p>` : ''}</div>`; }
  const pp = papeisDe(t, p, al.id); if (Object.keys(pp).length) h += `<h2>Papéis que desempenhaste</h2><p class="rel-p">${esc(papeisTxt(pp))}.</p>`;
  return h + `<p class="rel-s" style="margin-top:14px">Em cada matéria: o que já consegues, um próximo passo e como o treinar. Fala com o teu professor se tiveres dúvidas.</p></section>`;
}
// «Ouvir»: lê os próximos passos com a voz do próprio aparelho (nada sai do aparelho).
function ouvirTexto(t, p, al) {
  const r = calc(t, p, al); return [`${nome2 ? nome2(al.nome) : al.nome}, estes são os teus próximos passos.`, ...[...new Set([...Object.keys(r.lv), ...matsOf(t, p)])].map(m => { const d = desafioPlus(t, p, al, m); return d ? `${m}: ${d.alvo}${d.ex ? ' Treina com: ' + d.ex.nome + '.' : ''}` : ''; }).filter(Boolean)].join(' ');
}
A['ra-ouvir'] = el => { const t = turma(), al = alunosOf(t).find(a => a.id === el.dataset.aid); if (!al || !window.speechSynthesis) return toast('Este aparelho não consegue ler em voz alta.', 'bad');
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(ouvirTexto(t, UI.p, al)); u.lang = 'pt-PT'; const vz = speechSynthesis.getVoices().find(x => /^pt-PT/i.test(x.lang)); if (vz) u.voice = vz; speechSynthesis.speak(u); };

/* conselho de turma: síntese extra */
function conselhoExtra(t, p) {
  const als = alunosOf(t), med = als.filter(temMed), pf = als.filter(al => pfitOf(t, al)), eq = equidade(t, p).filter(x => Math.abs(x.d) >= 3), cs = consist(t, p).filter(x => x.k === 'warn');
  let h = '';
  if (med.length) h += `<h2>Medidas de suporte em vigor</h2><table class="rel-t"><tbody>${med.map(al => { const M = medOf(al); return `<tr><td class="l" style="width:30%"><b>${esc(al.nome)}</b></td><td class="l">${esc([...M.u, ...M.s, ...M.a].join('; '))}${M.obs ? ' · ' + esc(M.obs) : ''}</td></tr>`; }).join('')}</tbody></table>`;
  if (pf.length) h += `<h2>Planos individuais de aptidão física</h2><p class="rel-p">${esc(pf.map(al => nome2(al.nome)).join(', '))}.</p>`;
  if (eq.length) h += `<h2>Equidade</h2><p class="rel-p">${eq.map(x => `${esc(x.m)}: raparigas ${lvNear(x.mf)}, rapazes ${lvNear(x.mm)}`).join(' · ')}.</p>`;
  if (cs.length) h += `<h2>Situações a confirmar antes da pauta</h2><ul class="rel-p">${cs.map(x => `<li>${esc(x.txt)}</li>`).join('')}</ul>`;
  return h;
}

/* editor da linguagem do aluno */
function sheetCal(m) {
  const t = turma(), cs = compsOf(t.ciclo, m); UI.draft = {m};
  const body = `<div class="form"><p class="hint">Uma frase curta para o aluno. Em branco: frase automática.</p>
    ${['I', 'E', 'A'].map(k => { const xs = cs.filter(c => c.k === k); return xs.length ? `<div class="field"><span class="lbl">${LVN[k]}</span>${xs.map(c => `<div class="cal-r"><span class="small muted">${cidOf(c)}${esc(encurta(c.txt, 140))}</span><input type="text" data-cal="${c.id}" value="${esc(((CFG.cal || {})[calKey(t.ciclo, m, c)]) || '')}" placeholder="${esc(autoShort(c.txt))}"></div>`).join('')}</div>` : ''; }).join('')}</div>`;
  openSheet('Linguagem do aluno · ' + m, body, `<button class="btn primary" data-a="cal-save">Guardar</button>`);
}
function sheetPassEsc() {
  const t = turma(), ms = matsOf(t, UI.p).filter(m => compsOf(t.ciclo, m).length);
  openSheet('Passaportes', `<p class="hint">Uma folha por aluno com o que já consegue.</p><div class="chips">${ms.map(m => `<button class="chip" data-a="pass-go" data-m="${esc(m)}">${subIcon(m, anoOf(t))}${esc(m)}</button>`).join('') || '<p class="hint">Sem matérias com competências neste período.</p>'}</div>`);
}
function sheetRelEsc(aid) {
  const t = turma(), al = alunosOf(t).find(x => x.id === aid), ms = [...new Set([...Object.keys(calc(t, UI.p, al).lv), ...matsOf(t, UI.p)])].filter(m => compsOf(t.ciclo, m).length);
  openSheet('Relatório · ' + nome2(al.nome), `<div class="docs">
    <button class="card doc" data-a="rel-al" data-id="${esc(aid)}"><b>Para o aluno</b><span class="hint">O que já consegue e o próximo passo.</span></button>
    <button class="card doc" data-a="rel-one" data-id="${esc(aid)}"><b>Para o encarregado de educação</b><span class="hint">Relatório completo.</span></button></div>
    ${ms.length ? `<p class="lbl" style="margin-top:12px">Passaporte de uma matéria</p><div class="chips">${ms.map(m => `<button class="chip" data-a="pass-one" data-id="${esc(aid)}" data-m="${esc(m)}">${esc(m)}</button>`).join('')}</div>` : ''}`);
}
Object.assign(A, {
  'cal-ed': el => sheetCal(el.dataset.m),
  'cal-save': () => { const t = turma(), m = UI.draft.m; CFG.cal = CFG.cal || {};
    document.querySelectorAll('#sheet [data-cal]').forEach(i => { const c = compsOf(t.ciclo, m).find(x => x.id === i.dataset.cal), k = calKey(t.ciclo, m, c), x = i.value.trim(); if (x) CFG.cal[k] = x; else delete CFG.cal[k]; });
    Store.save('cfg', CFG); closeSheet(); render(); toast('Linguagem do aluno guardada.'); },
  'doc-pass': () => sheetPassEsc(),
  'pass-go': el => { const t = turma(); closeSheet(); printDoc('Passaportes · ' + el.dataset.m, passDoc(t, UI.p, alunosOf(t), el.dataset.m)); },
  'pass-one': el => { const t = turma(), al = alunosOf(t).find(x => x.id === el.dataset.id); closeSheet(); printDoc('Passaporte · ' + el.dataset.m, passDoc(t, UI.p, [al], el.dataset.m)); },
  'rel-esc': el => sheetRelEsc(el.dataset.id),
  'rel-al': el => { const t = turma(), al = alunosOf(t).find(x => x.id === el.dataset.id); closeSheet(); printDoc('Relatório para o aluno', relAlunoHtml(t, UI.p, al)); },
  'doc-rel-alunos': () => { const t = turma(); printDoc('Relatórios para os alunos', alunosOf(t).map(al => relAlunoHtml(t, UI.p, al)).join('')); }
});
