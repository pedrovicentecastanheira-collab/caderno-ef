/* ---------- Fases do salto: salto em altura e saltos de minitrampolim ---------- */
// Cada técnica (tesoura, Fosbury, saltos de minitrampolim) divide-se em fases: o que se vê quando está certo, os erros
// mais comuns e a correção a dizer ao aluno. O professor marca cada fase como certa ou a corrigir, aluno a aluno ou para
// a turma toda; com todas as fases certas, a competência fica assinalada. As correções aparecem nos relatórios, e as
// fases podem ser projetadas na Demonstração. Guardado por período em v.fs[aid][m][id da competência] = {s:[], e:[]}.
const FS_CORR = {n:'Corrida de balanço', c:'Corrida curta e acelerada (5 a 7 passadas), decidida até ao aparelho, sem travar.', e:[
  ['Corrida lenta ou com hesitação antes do aparelho', 'Corre decidido até ao fim. Se tens receio, começa com menos passadas.'],
  ['Corrida demasiado rápida e descontrolada', 'Corre a uma velocidade que consigas controlar na chamada.']]};
const FS_CHAM = {n:'Chamada', c:'Pré-chamada (pequeno salto a um pé) para chegar a pés juntos ao centro da tela; os braços, atrás, sobem rápido acima da cabeça.', e:[
  ['Chama a um pé ou com os pés afastados', 'Faz um pequeno salto antes e chega com os dois pés juntos.'],
  ['Pés no bordo da tela e não no centro', 'Acerta os dois pés no meio da tela, na cruz.'],
  ['Braços não sobem, ou sobem tarde', 'Braços atrás e, quando tocas na tela, lança-os rápido para cima.'],
  ['Inclina o tronco à frente na chamada', 'Tronco direito na chamada: o salto é para cima, não para a frente.']]};
const FS_REC = {n:'Receção', c:'Cai a pés juntos no colchão, flete os joelhos para amortecer e fica em equilíbrio, em posição de sentido.', e:[
  ['Cai desequilibrado e dá passos', 'Olha em frente e amortece fletindo os joelhos; fica parado dois segundos.'],
  ['Cai com as pernas esticadas, sem amortecer', 'Dobra tornozelos, joelhos e anca ao tocar no colchão.'],
  ['Abre o corpo tarde e cai sentado ou de joelhos', 'Abre o corpo antes de cair, com as pernas por baixo de ti.']]};
const FS_QDOR = {n:'Queda', c:'Cai de costas no colchão colocado num plano elevado, com o corpo estendido e o queixo junto ao peito.', e:[
  ['Cai sentado ou dobrado', 'Abre o corpo todo antes de cair: cai de costas, esticado.'],
  ['Atira a cabeça para trás na queda', 'Queixo junto ao peito até tocares no colchão.']]};
const FS_IMP = {n:'Saltos de impulsão', c:'2 ou 3 saltos no centro da tela, com o corpo direito e os braços a acompanhar, a ganhar altura.', e:[
  ['Sai do centro da tela', 'Olha para um ponto fixo à frente e salta sempre no meio da tela.'],
  ['Corpo dobrado nos saltos', 'Corpo esticado e barriga contraída em todos os saltos.']]};
const FS_TEC = [
  {id:'tes', nome:'Tesoura', alt:true, re:/tesoura/i, fases:[
    {n:'Corrida de balanço', c:'4 a 6 passadas em diagonal à fasquia (30 a 45°), a acelerar até à chamada.', e:[
      ['Corrida lenta ou com travagem antes da chamada', 'Acelera nas últimas passadas; não pares antes de saltar.'],
      ['Entra de frente para a fasquia', 'Começa a corrida de lado, em diagonal à fasquia.'],
      ['Passadas irregulares: não acerta a chamada', 'Marca o ponto de partida e faz sempre o mesmo número de passadas.']]},
    {n:'Chamada', c:'Com o pé mais afastado da fasquia: apoio ativo e extensão completa da perna de impulsão, com os braços e a perna livre a subirem ao mesmo tempo, com energia.', e:[
      ['Chama com o pé mais próximo da fasquia', 'Salta com o pé de fora, o que está mais longe da fasquia.'],
      ['Chamada muito perto da fasquia', 'Chama a um braço de distância da fasquia.'],
      ['Não estende a perna de impulsão', 'Empurra o chão até a perna ficar toda esticada.'],
      ['Braços e perna livre não sobem', 'Lança o joelho e os braços para cima ao mesmo tempo.']]},
    {n:'Transposição', c:'A perna livre sobe estendida e passa primeiro; a de impulsão segue logo a seguir, em tesoura, com o tronco direito.', e:[
      ['Pernas fletidas: toca na fasquia com a perna de trás', 'Pernas esticadas; a segunda perna sobe depressa a seguir à primeira.'],
      ['Passa as duas pernas ao mesmo tempo (senta-se na fasquia)', 'Uma perna de cada vez, como uma tesoura.'],
      ['Tronco inclinado para trás', 'Tronco direito, a olhar em frente.']]},
    {n:'Receção', c:'Cai de pé no colchão, sobre a perna que passou primeiro, em equilíbrio.', e:[
      ['Cai desequilibrado ou sentado', 'Cai sobre a perna que passou primeiro e flete o joelho para amortecer.']]}]},
  {id:'fos', nome:'Fosbury Flop', alt:true, re:/fosbury/i, fases:[
    {n:'Corrida em curva', c:'5 a 8 passadas: primeiro em linha reta e as últimas 3 ou 4 em curva, a acelerar, com o corpo inclinado para dentro da curva.', e:[
      ['Corre a direito até à fasquia, sem curva', 'Faz a corrida em J: reta e depois curva nas últimas 3 ou 4 passadas.'],
      ['Não inclina o corpo para dentro da curva', 'Na curva, inclina o corpo todo para dentro, como numa bicicleta.'],
      ['Abranda antes da chamada', 'Acelera na curva até ao último apoio.']]},
    {n:'Chamada', c:'Pé de fora (o mais afastado da fasquia) apoiado com força no sentido da corrida; a coxa da perna livre sobe e o joelho vai para dentro, fazendo rodar a bacia; ombros e braços sobem.', e:[
      ['Pé de chamada virado para a fasquia', 'O pé de chamada aponta para onde corres, não para a fasquia.'],
      ['Chamada muito perto ou debaixo da fasquia', 'Chama a um braço da fasquia; se bates nela a subir, afasta a chamada.'],
      ['Joelho da perna livre não sobe nem roda', 'Sobe o joelho com força e leva-o para dentro: é ele que te põe de costas.'],
      ['Salta para a frente, para o colchão, em vez de para cima', 'Salta para cima; é a curva que te leva por cima da fasquia.']]},
    {n:'Transposição', c:'De costas para a fasquia, a cabeça e os ombros passam primeiro e o corpo fica ligeiramente arqueado, com a bacia em cima.', e:[
      ['Bacia baixa: toca na fasquia com as nádegas', 'Quando os ombros passarem, empurra a barriga para cima.'],
      ['Passa de lado e não de costas', 'Na chamada, leva o joelho livre para dentro para ficares de costas.'],
      ['As pernas tocam na fasquia na descida', 'Quando a bacia passar, encosta o queixo ao peito e levanta as pernas.']]},
    {n:'Queda', c:'Na descida, flete as coxas e estende as pernas (corpo em «L») e cai de costas, sobre os ombros, com os braços afastados para os lados.', e:[
      ['Cai sobre a cabeça ou o pescoço', 'Queixo ao peito; cai sobre os ombros e as costas.'],
      ['Braços junto ao corpo ou a apoiar as mãos', 'Abre os braços para os lados ao cair.'],
      ['Pernas fletidas: os joelhos batem na cara', 'Estica as pernas na descida, em forma de «L».']]}]},
  {id:'mfe', nome:'Mortal à frente', re:/mortal à frente engrupado e encarpado/i, fases:[FS_CORR,
    {n:'Chamada', c:'Chegada a pés juntos ao centro da tela, com elevação enérgica dos braços; sobe primeiro e só depois roda.', e:[
      ['Mergulha para a frente na tela (roda cedo)', 'Primeiro sobe, com os braços em cima; só depois rodas.'],
      ['Braços não sobem', 'Lança os braços para cima com força no momento em que tocas na tela.']]},
    {n:'Rotação', c:'Inicia a rotação um pouco antes da altura máxima, engrupado (joelhos ao peito) ou encarpado (pernas esticadas), com o queixo junto ao peito.', e:[
      ['Rotação insuficiente', 'Fecha bem o grupo: joelhos ao peito e queixo ao peito.'],
      ['Abre a cabeça para trás durante a rotação', 'Queixo junto ao peito até começares a abrir.'],
      ['No encarpado, dobra os joelhos', 'Pernas esticadas e juntas; as mãos vão aos tornozelos.']]},
    {n:'Abertura e receção', c:'Abre com energia pela extensão completa das pernas e cai a pés juntos no colchão, em equilíbrio.', e:[
      ['Não abre, ou abre tarde, e cai sentado', 'Abre o corpo quando vires o colchão à tua frente.'],
      ['Cai desequilibrado e dá passos', 'Amortece fletindo os joelhos e olha em frente.']]}]},
  {id:'m34', nome:'¾ de mortal à frente', re:/¾ de mortal/i, fases:[FS_CORR,
    {n:'Chamada', c:'Chegada a pés juntos ao centro da tela, com elevação rápida dos braços; sobe primeiro.', e:[
      ['Mergulha para a frente na tela (roda cedo)', 'Primeiro sobe, com os braços em cima; só depois rodas.'],
      ['Braços não sobem', 'Lança os braços para cima no momento em que tocas na tela.']]},
    {n:'Rotação', c:'Inicia a rotação engrupado um pouco antes da altura máxima e abre com energia ao passar pela vertical.', e:[
      ['Rotação insuficiente', 'Fecha bem o grupo: joelhos ao peito e queixo ao peito.'],
      ['Não abre ao passar pela vertical', 'Quando estiveres de cabeça para baixo, estica as pernas.']]},
    FS_QDOR]},
  {id:'m14', nome:'¼ de mortal à retaguarda', re:/¼ de mortal/i, fases:[FS_IMP,
    {n:'Saída e rotação', c:'Desequilíbrio atrás, aproximando as pernas do tronco, com a bacia a subir e a cabeça neutra.', e:[
      ['Atira a cabeça para trás', 'Cabeça neutra, a olhar para os joelhos; é a bacia que sobe.'],
      ['Não aproxima as pernas do tronco', 'Puxa as pernas para cima e para a frente.']]},
    {n:'Abertura e queda', c:'Abre com energia e cai de costas no colchão colocado num plano elevado.', e:FS_QDOR.e}]},
  {id:'ext', nome:'Salto em extensão', re:/salto em extens/i, fases:[FS_CORR, FS_CHAM,
    {n:'Voo', c:'Corpo esticado e alinhado, braços em cima, pernas juntas e bacia em ligeira retroversão.', e:[
      ['Corpo arqueado (costas em arco)', 'Contrai a barriga e os glúteos: corpo direito como um lápis.'],
      ['Pernas fletidas ou afastadas', 'Pernas juntas e esticadas, com as pontas dos pés.'],
      ['Baixa os braços cedo', 'Mantém os braços em cima até começares a descer.']]}, FS_REC]},
  {id:'eng', nome:'Salto engrupado', re:/salto engrupado/i, fases:[FS_CORR, FS_CHAM,
    {n:'Voo', c:'No ponto mais alto, leva os joelhos ao peito e agarra as pernas; abre logo a seguir.', e:[
      ['Engrupa tarde, já a descer', 'Fecha logo que chegas ao ponto mais alto.'],
      ['Baixa o peito aos joelhos em vez de subir os joelhos', 'Tronco direito; são os joelhos que sobem ao peito.'],
      ['Não abre antes da receção', 'Abre depressa e estica o corpo antes de cair.']]}, FS_REC]},
  {id:'pir', nome:'Pirueta vertical', re:/pirueta/i, fases:[FS_CORR, FS_CHAM,
    {n:'Voo', c:'Volta completa sobre o eixo do corpo, esticado e alinhado, com os braços junto ao corpo, mantendo o controlo do salto.', e:[
      ['Roda antes de sair da tela (torce na chamada)', 'Primeiro sobe, depois roda.'],
      ['Perde o alinhamento do corpo', 'Corpo esticado e braços junto ao corpo para rodar no eixo.'],
      ['Não completa a volta', 'Vira a cabeça e olha por cima do ombro para o lado da rotação.']]}, FS_REC]},
  {id:'car', nome:'Carpa de pernas afastadas', re:/carpa/i, fases:[FS_CORR, FS_CHAM,
    {n:'Voo', c:'Pernas esticadas e afastadas sobem até à horizontal, um pouco antes do ponto mais alto; as mãos vão aos pés; abre logo a seguir.', e:[
      ['Pernas fletidas', 'Pernas esticadas, com os joelhos em extensão.'],
      ['Baixa o tronco às pernas em vez de subir as pernas', 'Sobe as pernas até às mãos, com o tronco quase direito.'],
      ['Fecha tarde, ou não abre', 'Fecha antes do ponto mais alto e abre logo a seguir.']]}, FS_REC]}];
// plinto com reuther: rolamento no plinto longitudinal e roda
const FS_RCH = {n:'Chamada no reuther', c:'Pré-chamada para chegar a pés juntos à parte mais alta do reuther, perto do plinto, e sair logo, com os braços a subir à frente.', e:[
  ['Chama a um pé ou com os pés afastados', 'Faz um pequeno salto antes e chega ao reuther com os dois pés juntos.'],
  ['Pés no início do reuther, longe do plinto', 'Acerta os pés na parte mais alta do reuther, perto do plinto.'],
  ['Para no reuther, sem impulsão', 'Toca e sai logo: o reuther é para saltar, não para parar.']]};
const FS_REC2 = {n:'Receção', c:'Chega ao colchão a pés juntos, flete os joelhos para amortecer e fica em equilíbrio, em posição de sentido.', e:[
  ['Cai desequilibrado e dá passos', 'Amortece fletindo os joelhos e olha em frente.'],
  ['Cai com as pernas esticadas, sem amortecer', 'Dobra os joelhos ao tocar no colchão.']]};
FS_TEC.push(
  {id:'rol', nome:'Rolamento no plinto longitudinal', ap:true, re:/cambalhota à frente no plinto/i, fases:[FS_CORR, FS_RCH,
    {n:'Apoio e rolamento', c:'Mãos à largura dos ombros no início do plinto; a bacia sobe bem acima dos ombros; queixo ao peito e rola sobre a nuca e as costas, enrolado e a direito.', e:[
      ['Bacia baixa: não consegue rolar', 'Empurra o reuther com força para a bacia subir acima dos ombros.'],
      ['Apoia a cabeça (a testa) no plinto', 'Queixo ao peito: rolas sobre a nuca, nunca sobre a cabeça.'],
      ['Mãos longe ou muito afastadas', 'Mãos à largura dos ombros, logo no início do plinto.'],
      ['Desenrola a meio e sai da direção', 'Fica enrolado, com os joelhos junto ao peito, em linha reta.']]},
    {n:'Saída e receção', c:'No fim do plinto, desce a pés juntos para o colchão, sem parar, em equilíbrio e em posição de sentido.', e:[
      ['Para sentado no plinto (perde a fluidez)', 'Continua o rolamento até ao fim e desce logo, sem parar.'],
      ['Cai sentado ou de costas', 'Leva os calcanhares às nádegas e os braços à frente para te pores de pé.'],
      ['Cai desequilibrado e dá passos', 'Amortece fletindo os joelhos e olha em frente.']]}]},
  {id:'rod', nome:'Roda no plinto', ap:true, re:/^Roda\b/i, fases:[FS_CORR, FS_RCH,
    {n:'Primeiro voo e apoio', c:'Voo curto com o corpo em extensão; apoio alternado das mãos no plinto (uma e depois a outra), com o corpo a rodar de lado e as pernas afastadas por cima da cabeça.', e:[
      ['Apoia as duas mãos ao mesmo tempo', 'Primeiro uma mão, depois a outra, como na roda no solo.'],
      ['Corpo dobrado pela anca: as pernas não passam por cima', 'Pernas esticadas e afastadas a passar por cima da cabeça.'],
      ['Braços fletidos no apoio', 'Braços esticados e firmes no plinto.']]},
    {n:'Segundo voo', c:'Impulsão dos braços no plinto para um segundo voo, com o corpo em extensão e na mesma linha.', e:[
      ['Sai sem impulsão dos braços: escorrega do plinto', 'Empurra o plinto com as mãos para voar.'],
      ['Sai da linha da roda', 'Mãos e pés no mesmo plano, como se rodasses numa parede.']]},
    FS_REC2]},
  {id:'qfa', nome:'Queda facial', extra:true, fases:[FS_CORR, FS_CHAM,
    {n:'Voo', c:'Voo com o corpo estendido e alinhado, a inclinar-se devagar para a frente até ficar na horizontal.', e:[
      ['Corpo dobrado pela anca', 'Contrai a barriga e os glúteos: corpo direito como uma tábua.'],
      ['Roda demais e vai cair de cabeça', 'Salta mais para cima e menos para a frente; olha para o colchão.'],
      ['Não chega à horizontal e cai de joelhos', 'Inclina o corpo à frente logo depois da chamada, sempre esticado.']]},
    {n:'Queda facial', c:'Chega de frente ao colchão alto (fofo), com o corpo estendido; as mãos e os antebraços tocam primeiro e amortecem, com a cabeça levantada.', e:[
      ['Cai com os braços esticados e bloqueados', 'Braços dobrados, a amortecer como numa flexão.'],
      ['Bate com a cara ou o peito primeiro', 'Cabeça levantada e mãos à frente da cara.'],
      ['Cai com o corpo dobrado (joelhos primeiro)', 'Corpo esticado: toca no colchão todo ao mesmo tempo.']]}]});
const FS_MATS = [ATL_ALT, 'Atletismo', TRAMP];
const FSD = {};
// técnica de uma competência: as do salto em altura pelo texto; as do minitrampolim só se forem do minitrampolim
// (as do plinto, só nos saltos com reuther; a queda facial é uma proposta do Caderno EF, sem competência própria)
function fsTecOf(m, c) {
  if (!c || !FS_MATS.includes(m)) return null; if (c.extra) return FS_TEC.find(T => T.id === c.extra) || null;
  const tx = c.txt || '', mini = /minitrampolim/i.test((c.ctx || '') + ' ' + tx), tipo = mini ? 'mini' : m === TRAMP ? 'ap' : 'alt';
  return FS_TEC.find(T => !T.extra && (T.alt ? 'alt' : T.ap ? 'ap' : 'mini') === tipo && T.re.test(tx)) || null;
}
const FS_QF = {id:'X-qf', k:'', n:'', extra:'qfa', txt:'Salto com queda facial no minitrampolim (proposta do Caderno EF).'};
function fsTecs(ciclo, m) {
  if (!FS_MATS.includes(m)) return []; const xs = compsOf(ciclo, m).map(c => ({c, T:fsTecOf(m, c)})).filter(x => x.T);
  if (m === TRAMP && xs.some(x => !x.T.alt && !x.T.ap)) xs.push({c:FS_QF, T:fsTecOf(m, FS_QF)});
  return xs;
}
const fsComp = (ciclo, m, id) => { const x = fsTecs(ciclo, m).find(y => y.c.id === id); return x ? x.c : compsOf(ciclo, m).find(c => c.id === id); };
const fsRec = (v, aid, m, id) => ((((v.fs || {})[aid] || {})[m] || {})[id]) || null;
function fsSet(t, p, aid, m, c, i, s, e) {
  const v = avalOf(t.id, p), T = fsTecOf(m, c); if (!T) return;
  v.fs = v.fs || {}; const a = v.fs[aid] = v.fs[aid] || {}, b = a[m] = a[m] || {}, r = b[c.id] = b[c.id] || {s:[], e:[]};
  if (s === undefined) { r.e[i] = e; r.s[i] = 0; } else { r.s[i] = s; r.e[i] = null; }
  if (!r.s.some(x => x === 0 || x === 1)) delete b[c.id];
  if (!Object.keys(b).length) delete a[m]; if (!Object.keys(a).length) delete v.fs[aid];
  touchAval(v);
  // todas as fases certas: a competência fica assinalada (os erros não a retiram: isso decide o professor)
  if (!c.extra && T.fases.every((f, j) => r.s[j] === 1) && !domina(v, aid, m, c)) { tickSet(t, p, aid, m, id => id === c.id, true); toast(`${T.nome}: todas as fases certas, competência assinalada.`); }
}
// o que corrigir: uma linha por fase marcada a corrigir, com a correção do erro escolhido ou, sem erro, o critério
function fsCorrige(t, p, al, m) {
  const v = avalOf(t.id, p), out = [];
  fsTecs(t.ciclo, m).forEach(({c, T}) => { const r = fsRec(v, al.id, m, c.id); if (!r) return;
    T.fases.forEach((f, i) => { if (r.s[i] !== 0) return; const er = r.e[i] != null ? f.e[r.e[i]] : null;
      out.push({T, f, erro:er ? er[0] : '', dica:er ? er[1] : f.c}); }); });
  return out;
}
const fsN = (r, T) => ({ok:T.fases.filter((f, i) => r && r.s[i] === 1).length, x:T.fases.filter((f, i) => r && r.s[i] === 0).length});

/* folha de um aluno: fase a fase, certo ou a corrigir, com o erro e a correção */
function sheetFases() {
  const t = turma(), al = (t.alunos || []).find(x => x.id === FSD.aid), c = fsComp(t.ciclo, FSD.m, FSD.id), T = fsTecOf(FSD.m, c); if (!al || !T) return;
  const r = fsRec(avalOf(t.id, FSD.p), al.id, FSD.m, c.id) || {s:[], e:[]};
  const body = `<div class="fs-sh"><p class="hint" style="margin:0">Marque cada fase. Em «A corrigir», escolha o erro que viu: aparece a correção para dizer a ${esc(al.nome.split(' ')[0])}. ${c.extra ? 'Esta técnica é uma proposta do Caderno EF: serve para corrigir e não conta para o nível.' : `Com todas as fases certas, a competência ${esc(c.k + c.n)} fica assinalada.`}</p>
    ${T.fases.map((f, i) => { const s = r.s[i];
      return `<div class="fs-f${s === 1 ? ' ok' : s === 0 ? ' no' : ''}"><div class="fs-h"><span class="fs-i" aria-hidden="true">${i + 1}</span><b>${esc(f.n)}</b></div>
        <p class="fs-c">${esc(f.c)}</p>
        <div class="seg fs-s" role="group" aria-label="${esc(f.n)}"><button data-a="fs-s" data-i="${i}" data-v="1" class="${s === 1 ? 'on' : ''}" aria-pressed="${s === 1}">✓ Certo</button><button data-a="fs-s" data-i="${i}" data-v="0" class="${s === 0 ? 'on' : ''}" aria-pressed="${s === 0}">✗ A corrigir</button></div>
        ${s === 0 ? `<div class="fs-e">${f.e.map(([e], j) => `<button class="chip${r.e[i] === j ? ' on' : ''}" data-a="fs-e" data-i="${i}" data-j="${j}" aria-pressed="${r.e[i] === j}">${esc(e)}</button>`).join('')}</div>
          ${r.e[i] != null ? `<p class="fs-d"><b>Diga ao aluno:</b> «${esc(f.e[r.e[i]][1])}»</p>` : ''}` : ''}</div>`; }).join('')}</div>`;
  const foot = `<button class="btn" data-a="fs-proj">Projetar as fases</button><button class="btn primary" data-a="fs-fim">Feito</button>`;
  const tit = `${T.nome} · ${nome2(al.nome)}`;
  if ($('#sheet').hidden || !$('#sheet .fs-sh')) openSheet(tit, body, foot); else { const el = $('#sheet .sh-b'), y = el ? el.scrollTop : 0; updSheet(body, foot); if (el) el.scrollTop = y; }
}
function fsAbrir(m, id, aid, p, back) { Object.assign(FSD, {m, id, aid, p, back}); sheetFases(); }

/* botão «Fases» junto de cada técnica, na lista de competências da grelha e da observação por aluno */
{ const _cl = checkList; checkList = function (ciclo, m, ticks, ev, inp) {
  const h = _cl.apply(this, arguments), xs = fsTecs(ciclo, m); if (!xs.length) return h;
  const t = turma(); let aid = null, p = UI.p;
  if (inp === 'comp') { const g = gHere(); aid = g.al && g.al.id; }
  else if (inp === 'obs-tk' && UI.obs && UI.obs.modo === 'aluno') { aid = UI.obs.aid; p = periodOf(UI.obs.d); }
  if (!aid || !t) return h;
  const v = avalOf(t.id, p); let out = h;
  xs.forEach(({c, T}) => { const k = out.indexOf(`data-id="${c.id}"`); if (k < 0) return; const j = out.indexOf('</label>', k); if (j < 0) return;
    const n = fsN(fsRec(v, aid, m, c.id), T);
    const b = `<button class="link fs-ab" data-a="fs-al" data-m="${esc(m)}" data-id="${c.id}" data-aid="${esc(aid)}" data-src="${inp}">Fases do salto: ${esc(T.nome)}${n.x ? ` · ${n.x} a corrigir` : n.ok ? ` · ${n.ok}/${T.fases.length} certas` : ''}</button>`;
    out = out.slice(0, j + 8) + b + out.slice(j + 8); });
  return out;
}; }

/* observar a turma por fases: alunos × fases de uma técnica */
{ const _or = obsRender; obsRender = function (open) {
  const t = turma(), O = UI.obs, tem = t && O && fsTecs(t.ciclo, O.m).length;
  if (O && O.modo === 'fases' && !tem) O.modo = 'aluno';
  if (!O || O.modo !== 'fases') { _or.apply(this, arguments);
    fsModoBtn(tem, false); return; }
  const p = periodOf(O.d), v = avalOf(t.id, p), xs = fsTecs(t.ciclo, O.m), als = alunosOf(t).filter(al => (REG[regAt(al, p)] || REG.Normal).af > 0);
  if (!xs.some(x => x.c.id === O.fsc)) { const nk = nivelTurma(t, O.m), y = xs.find(x => x.c.k === nk) || xs[0]; O.fsc = y.c.id; }
  const {c, T} = xs.find(x => x.c.id === O.fsc);
  const nx = T.fases.map((f, i) => als.filter(al => { const r = fsRec(v, al.id, O.m, c.id); return r && r.s[i] === 0; }).length), mx = Math.max(...nx);
  let b = `<div class="form obs"><div class="chips">${O.ms.map(m => `<button class="chip ${m === O.m ? 'on' : ''}" data-a="obs-m" data-m="${esc(m)}">${subIcon(m, anoOf(t))}${esc(m)}</button>`).join('')}</div>
    <div class="chips">${xs.map(x => `<button class="chip ${x.c.id === O.fsc ? 'on' : ''}" data-a="fs-tec" data-id="${x.c.id}">${esc(x.T.nome)} <span class="muted small">${x.c.extra ? 'proposta' : x.c.k + x.c.n}</span></button>`).join('')}</div>
    <p class="hint" style="margin:0">Toque: ✓ certo → ✗ a corrigir → vazio. Toque no nome do aluno para escolher o erro e ver a correção.</p>
    <div class="tbl-wrap"><table class="obs-t fs-t"><thead><tr><th class="l">Aluno</th>${T.fases.map((f, i) => `<th title="${esc(f.c)}">${i + 1}<span>${esc(f.n)}</span>${nx[i] ? `<em class="fs-nx${nx[i] === mx ? ' top' : ''}">✗ ${nx[i]}</em>` : ''}</th>`).join('')}</tr></thead><tbody>${als.map(al => { const r = fsRec(v, al.id, O.m, c.id) || {s:[]};
      return `<tr><td class="l nm"><button class="link" data-a="fs-al" data-m="${esc(O.m)}" data-id="${c.id}" data-aid="${esc(al.id)}" data-src="obs">${esc(nome2(al.nome))}</button></td>${T.fases.map((f, i) => { const s = r.s[i], st = s === 1 ? 'ok' : s === 0 ? 'no' : '';
        return `<td><button class="ob ${st} on" data-a="fs-cell" data-aid="${esc(al.id)}" data-i="${i}" aria-label="${esc(al.nome)}, ${esc(f.n)}: ${st === 'ok' ? 'certo' : st === 'no' ? 'a corrigir' : 'por observar'}">${st === 'ok' ? '✓' : st === 'no' ? '✗' : ''}</button></td>`; }).join('')}</tr>`; }).join('')}</tbody></table></div>
    <ol class="obs-leg small">${T.fases.map(f => `<li><b>${esc(f.n)}</b> ${esc(f.c)}</li>`).join('')}</ol>
    ${mx ? `<p class="fs-top small"><b>A fase com mais erros é a ${esc(T.fases[nx.indexOf(mx)].n.toLowerCase())}</b> (${mx} ${mx === 1 ? 'aluno' : 'alunos'}). Pode trabalhá-la com a turma toda.</p>` : ''}</div>`;
  const foot = `<button class="btn" data-a="fs-proj" data-m="${esc(O.m)}" data-id="${c.id}">Projetar as fases</button><button class="btn primary" data-a="obs-done">Feito</button>`;
  if (open) openSheet('Observar · ' + fmtDate(O.d, {day:'numeric', month:'short'}), b, foot); else { const el = $('#sheet .sh-b'), y = el ? el.scrollTop : 0; updSheet(b, foot); if (el) el.scrollTop = y; }
  if (typeof obBarra === 'function') obBarra('fases'); fsModoBtn(true, true);
}; }
// «Fases» na barra de modos do Observar, só nas matérias com fases do salto
function fsModoBtn(tem, on) {
  const bar = $('#sheet .ob-modos'); if (!bar || !tem || bar.querySelector('[data-k="fases"]')) return;
  bar.insertAdjacentHTML('beforeend', `<button data-a="ob-modo" data-k="fases" class="${on ? 'on' : ''}">Fases</button>`);
}

/* projetar: as fases da técnica, por baixo do vídeo da Demonstração */
const fsPjHtml = T => `<section class="pj-fs" aria-label="Fases do salto"><h2>${esc(T.nome)}: as fases do salto</h2><ol>${T.fases.map(f => `<li><b>${esc(f.n)}</b><span>${esc(f.c)}</span></li>`).join('')}</ol></section>`;
{ const _pr = projRender; projRender = function () {
  if (PROJ.sec === 'fs') { const el = $('#proj'), t = turma(), c = t && fsComp(t.ciclo, FSD.pm, FSD.pid), T = fsTecOf(FSD.pm, c); if (!el) return; if (!T) { PROJ.sec = 'crono'; _pr.apply(this, arguments); return; }
    el.innerHTML = `<header class="pj-h"><div class="seg">${[['crono', 'Cronómetro'], ['est', 'Estações'], ['eq', 'Equipas'], ['vid', 'Demonstração']].map(([k, n]) => `<button data-a="pj-sec" data-k="${k}">${n}</button>`).join('')}</div><span class="sp"></span><button class="btn" data-a="pj-full">Ecrã inteiro</button><button class="btn" data-a="pj-sair">Sair</button></header><div class="pj-b pj-col">${fsPjHtml(T)}</div>`;
    return; }
  _pr.apply(this, arguments); if (PROJ.sec !== 'vid' || !VID.m || !VID.c) return;
  const t = turma(), c = t && compsOf(t.ciclo, VID.m).find(x => x.id === VID.c), T = fsTecOf(VID.m, c), b = $('#proj .pj-b'); if (!T || !b || b.querySelector('.pj-fs')) return; b.classList.add('pj-col');
  b.insertAdjacentHTML('beforeend', fsPjHtml(T));
}; }

Object.assign(A, {
  'fs-al': el => { const src = el.dataset.src, t = turma();
    const p = src === 'comp' ? UI.p : periodOf(UI.obs.d);
    fsAbrir(el.dataset.m, el.dataset.id, el.dataset.aid, p, src === 'comp' ? 'grelha' : src === 'obs' ? 'obs-fases' : 'obs'); },
  'fs-s': el => { const t = turma(), c = fsComp(t.ciclo, FSD.m, FSD.id), i = +el.dataset.i, v = +el.dataset.v, r = fsRec(avalOf(t.id, FSD.p), FSD.aid, FSD.m, FSD.id);
    fsSet(t, FSD.p, FSD.aid, FSD.m, c, i, r && r.s[i] === v ? null : v); sheetFases(); },
  'fs-e': el => { const t = turma(), c = fsComp(t.ciclo, FSD.m, FSD.id), i = +el.dataset.i, j = +el.dataset.j, r = fsRec(avalOf(t.id, FSD.p), FSD.aid, FSD.m, FSD.id);
    fsSet(t, FSD.p, FSD.aid, FSD.m, c, i, undefined, r && r.e[i] === j ? null : j); sheetFases(); },
  'fs-fim': () => { if (FSD.back === 'grelha') { closeSheet(); gRefresh(); }
    else { if (FSD.back === 'obs-fases') UI.obs.modo = 'fases'; obsRender(true); } },
  'fs-tec': el => { UI.obs.fsc = el.dataset.id; obsRender(); },
  'fs-cell': el => { const t = turma(), O = UI.obs, p = periodOf(O.d), c = fsComp(t.ciclo, O.m, O.fsc), i = +el.dataset.i, r = fsRec(avalOf(t.id, p), el.dataset.aid, O.m, O.fsc), s = r ? r.s[i] : null;
    fsSet(t, p, el.dataset.aid, O.m, c, i, s === 1 ? 0 : s === 0 ? null : 1); obsRender(); },
  'fs-proj': el => { const m = el.dataset.m || FSD.m, id = el.dataset.id || FSD.id, t = turma(), c = fsComp(t.ciclo, m, id); if (!c) return;
    if (c.extra) { FSD.pm = m; FSD.pid = id; projAbrir('fs'); return; }
    VID.m = m; VID.k = c.k; VID.c = c.id; projAbrir('vid'); }
});

/* relatórios: o que corrigir, fase a fase */
// relatório individual: o que corrigir em cada fase do salto (passo de relHtml, em 16)
function relLinhasFases(h, t, p, al) {
  FS_MATS.forEach(m => { const xs = fsCorrige(t, p, al, m); if (!xs.length) return;
    const s = 'A corrigir: ' + xs.map(x => `${x.T.nome}, ${x.f.n.toLowerCase()}: ${x.dica.replace(/\.$/, '')}`).join('; ') + '.';
    const i = h.indexOf(`<div class="rel-mh"><b>${esc(m)}</b>`), j = i < 0 ? -1 : h.indexOf('</div>', i);
    if (j >= 0) { h = h.slice(0, j + 6) + `<p class="rel-mc">${esc(s)}</p>` + h.slice(j + 6); return; }
    const H = '<h2>Matérias: o que domina e onde melhorar</h2>', k = h.indexOf(H); if (k < 0) return;
    h = h.slice(0, k + H.length) + `<div class="rel-m"><div class="rel-mh"><b>${esc(m)}</b></div><p class="rel-mc">${esc(s)}</p></div>` + h.slice(k + H.length); });
  return h;
}
{ const _ra = relAlunoHtml; relAlunoHtml = function (t, p, al) {
  let h = _ra.apply(this, arguments);
  FS_MATS.forEach(m => { const xs = fsCorrige(t, p, al, m); if (!xs.length) return;
    const i = h.indexOf(`<div class="ra-m ca" data-m="${esc(m)}">`), j = i < 0 ? -1 : h.indexOf('<div class="ca-g">', i);
    const bl = `<div class="ra-fs"><span class="ca-k"><i aria-hidden="true">🪜</i>No salto, corrige</span><ul>${xs.map(x => `<li><b>${esc(x.T.nome)} · ${esc(x.f.n)}:</b> ${esc(x.dica)}</li>`).join('')}</ul></div>`;
    if (j >= 0) { h = h.slice(0, j) + bl + h.slice(j); return; }
    // matéria sem secção neste período: entra logo a seguir à identificação do aluno
    const k = h.indexOf('<div class="rel-id">'), e = k < 0 ? -1 : h.indexOf('</div></div>', k); if (e < 0) return;
    h = h.slice(0, e + 12) + `<div class="ra-m ca" data-m="${esc(m)}"><div class="ra-h"><b>${esc(m)}</b></div>${bl}</div>` + h.slice(e + 12); });
  return h;
}; }
