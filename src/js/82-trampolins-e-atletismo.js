/* ---------- Trampolins só com trampolins e reuther; Atletismo em três matérias ---------- */
// Ginástica de Aparelhos (Trampolins): ficam só as competências do minitrampolim e dos saltos com chamada no trampolim
// reuther (boque e plinto), e a cooperação. Saem a trave, a barra fixa e as paralelas. Os ids oficiais mantêm-se (ex.: E3.2).
// Atletismo: passa a três matérias, Corrida de Resistência, Corrida de Velocidade e Salto em Altura. A velocidade e o salto
// em altura usam as competências oficiais do Atletismo; a corrida de resistência não existe nas AE de 2026 e tem uma proposta
// do Caderno EF. Os registos antigos de Atletismo continuam a abrir; a matéria só deixa de aparecer nas escolhas.
const TRAMP = 'Ginástica de Aparelhos (Trampolins)', ATL_RES = 'Corrida de Resistência', ATL_VEL = 'Corrida de Velocidade', ATL_ALT = 'Salto em Altura';
const ATL3 = [ATL_RES, ATL_VEL, ATL_ALT];
const ae26Itens = (c, m, k) => { const d = AE26[c] && AE26[c][m]; if (!d || !d[k]) return null; return d[k] === '=3' ? AE26['3'][m][k] : d[k]; };
const topo = n => n.split('.')[0];
['2', '3'].forEach(c => { const d = AE26[c] && AE26[c][TRAMP]; if (!d) return;
  ['I', 'E', 'A'].forEach(k => { const its = ae26Itens(c, TRAMP, k); if (!its) return;
    const fica = new Set(its.filter(([n, t]) => !n.includes('.') && (/trampolim|reuther/i.test(t) || /^Coopera/i.test(t))).map(([n]) => n));
    d[k] = its.filter(([n]) => fica.has(topo(n))); });
});
const ATLN = {[ATL_VEL]:{I:['1', '2'], E:['1', '2'], A:['1', '2', '3']}, [ATL_ALT]:{I:['1', '6'], E:['1', '6'], A:['1', '2', '7']}};
const ATLRES = {
  I:[['1', 'Coopera com os companheiros, cumpre as regras de segurança e colabora na preparação, arrumação e preservação do material.'],
    ['2', 'Completa a corrida de 2500 m sem parar, em ritmo uniforme.'],
    ['3', 'Corre com uma técnica económica: tronco direito, apoios ativos sobre a parte anterior e média do pé e braços fletidos a cerca de 90°, em movimento coordenado com as pernas.'],
    ['4', 'Controla a respiração e reconhece os sinais de fadiga, ajustando a velocidade para terminar a corrida.']],
  E:[['1', 'Coopera com os companheiros, aceitando e dando sugestões que favoreçam a melhoria das suas ações, cumprindo as regras de segurança e colaborando na preparação e arrumação do material.'],
    ['2', 'Na corrida de 2500 m, mantém o ritmo escolhido antes da corrida (ex.: um tempo por volta), sem quebras acentuadas.'],
    ['3', 'Completa a corrida de 2500 m com partida de pé, distribuindo o esforço de forma equilibrada e acelerando na parte final.'],
    ['4', 'Regula a intensidade pela frequência cardíaca ou pela perceção do esforço, mantendo-se na zona de esforço indicada.']],
  A:[['1', 'Coopera com os companheiros e aplica o regulamento das corridas de meio-fundo, como praticante e como juiz ou cronometrista.'],
    ['2', 'Completa a corrida de 2500 m em ritmo uniforme e com técnica económica do início ao fim.'],
    ['3', 'Na corrida de 2500 m, escolhe e mantém um ritmo adequado às suas capacidades, ocupa uma posição vantajosa no grupo e termina com aceleração final sem quebra técnica.'],
    ['4', 'Planeia e cumpre um treino de resistência (contínuo ou intervalado), registando os tempos e a frequência cardíaca e ajustando o ritmo ao objetivo.']]
};
['2', '3', 'S'].forEach(c => { if (!AE26[c] || !AE26[c]['Atletismo']) return;
  Object.entries(ATLN).forEach(([m, ks]) => { const d = {};
    ['I', 'E', 'A'].forEach(k => { const its = ae26Itens(c, 'Atletismo', k); if (its) d[k] = its.filter(([n]) => ks[k].includes(n)); });
    AE26[c][m] = d; });
  AE26[c][ATL_RES] = clone(ATLRES);
  // nas listas de escolha, o Atletismo dá lugar às três matérias
  [AE26M[c] && AE26M[c].n, MATS[c]].forEach(l => { if (!l) return; const i = l.indexOf('Atletismo'); if (i >= 0) l.splice(i, 1, ...ATL3.filter(x => !l.includes(x))); });
});
{ const i = GR.indexOf('Atletismo'); if (i >= 0) GR.splice(i, 1, ...ATL3); }
{ const i = AISUG.indexOf('Atletismo'); if (i >= 0) AISUG.splice(i, 1, ATL_RES, ATL_VEL); }
ATL3.forEach(m => { SUBD[m] = 'ATL'; MATI[m] = MATI['Atletismo']; });
Object.keys(COMPC).forEach(k => delete COMPC[k]);

// a corrida de resistência diz de onde vêm as competências
{ const _d = descHtml; descHtml = function(ciclo, m, open) { const h = _d(ciclo, m, open);
  return m === ATL_RES ? h.replace('Competências · Aprendizagens Essenciais 2026', 'Competências · proposta do Caderno EF (as Aprendizagens Essenciais não têm corrida de resistência)') : h; }; }

// sumários e exercícios sugeridos
SUMB[ATL_RES] = ['Corrida de resistência: corrida contínua em ritmo uniforme; técnica de corrida económica.', 'Corrida de resistência: controlo do ritmo por tempos de passagem e pela frequência cardíaca.', 'Corrida de resistência: corrida de 2500 m cronometrada, com distribuição do esforço e aceleração final.'];
SUMB[ATL_VEL] = ['Corrida de velocidade: partida de pé e de tacos; aceleração e frequência de passada.', 'Corrida de velocidade: partida de tacos e saída dos blocos.', 'Corrida de velocidade: 40 a 60 m com inclinação do tronco nas últimas passadas.'];
SUMB[ATL_ALT] = ['Salto em altura: corrida de balanço e chamada; técnica de tesoura.', 'Salto em altura: corrida em curva e transposição dorsal (Fosbury Flop).', 'Salto em altura: progressões com fasquia elástica e receção em segurança.'];
EXB[ATL_RES] = [
  ['I', 'Corrida contínua em ritmo uniforme', 'Corrida de 10 minutos à volta do campo, a pares lado a lado, conversando sem ficar ofegante.', 'Ritmo que permite falar; tronco direito; braços soltos a 90°.'],
  ['I', 'Técnica de corrida', 'Skipping baixo, calcanhares aos glúteos e corrida com braços marcados, em 4 x 30 m.', 'Apoio ativo na parte da frente do pé; braços coordenados com as pernas.'],
  ['E', 'Corrida ao tempo', 'Voltas de 200 m: cada aluno escolhe e anuncia o tempo por volta e tenta cumpri-lo em 5 voltas.', 'Ritmo constante; olhar o relógio nas passagens; ajustar sem acelerações bruscas.'],
  ['E', 'Corrida de 2500 m', 'Corrida de 2500 m com tempos de passagem a cada 500 m registados por um colega.', 'Partida controlada; esforço igual nas voltas; acelerar nos últimos 200 m.'],
  ['A', 'Treino intervalado', '6 x 400 m com 1 minuto de recuperação, registando os tempos e a frequência cardíaca.', 'Tempos parecidos em todas as repetições; recuperação ativa; registo honesto.']];
EXB[ATL_VEL] = [...(EXB['Atletismo'] || []).filter(e => /velocidade/i.test(e[1])),
  ['I', 'Frequência de passada', 'Skipping alto e corrida entre arcos ou marcas próximas, em 4 x 20 m.', 'Apoios ativos na parte da frente do pé; braços rápidos a 90°; tronco direito.'],
  ['E', 'Partida de tacos', 'Saídas dos blocos às vozes «aos seus lugares», «prontos» e sinal, seguidas de 20 m em aceleração.', 'Bacia acima dos ombros no «prontos»; primeira passada curta e rápida; tronco sobe aos poucos.'],
  ['A', 'Corrida de 60 m cronometrada', 'Partida de tacos e 60 m cronometrados, com registo do tempo por um colega.', 'Aceleração até à velocidade máxima; sem desacelerar; inclinação do tronco nas duas últimas passadas.']];
EXB[ATL_ALT] = [
  ['I', 'Salto em altura: tesoura', 'Corrida de 4 a 6 passadas em diagonal e transposição de uma fasquia elástica com a técnica de tesoura.', 'Chamada com o pé de fora; perna livre sobe estendida; receção em equilíbrio.'],
  ...(EXB['Atletismo'] || []).filter(e => /altura/i.test(e[1]))];

// espaços: onde se fazia Atletismo também se fazem as três matérias
if (ESPM0.Exterior && !ESPM0.Exterior.includes(ATL_RES)) ESPM0.Exterior.push(...ATL3);
(function espAtl() { if (!CFG) { setTimeout(espAtl, 200); return; }
  const mats = CFG.esp && CFG.esp.mats; if (!mats) return; let mud = false;
  Object.values(mats).forEach(l => { if (Array.isArray(l) && l.includes('Atletismo')) ATL3.forEach(m => { if (!l.includes(m)) { l.push(m); mud = true; } }); });
  if (mud) Store.save('cfg', CFG);
})();

// vídeos sugeridos
VB[TRAMP] = [
  [/salto de eixo/, 'c7OXD-kOWtg|Salto ao eixo no boque', '8WB1HZXQ3sY|Salto ao eixo no plinto transversal'],
  [/entre maos/, 'R73IAzI_wg8|Salto entre mãos', 'Ue7drx59N-0|Ginástica de aparelhos: Plinto'],
  [/engrupado/, 'hYWwGwYF4cU|Salto engrupado no minitrampolim', '4oMBA7gI4Vs|Minitrampolim'],
  [/pirueta/, 'RglR1yOo0Ak|Salto meia pirueta no minitrampolim', 'h2dXSbDqKLE|Salto em extensão no minitrampolim'],
  [/minitrampolim|saltos de impulsao|carpa|mortal|salto em extensao/, 'h2dXSbDqKLE|Salto em extensão no minitrampolim', 'hYWwGwYF4cU|Salto engrupado', '4oMBA7gI4Vs|Minitrampolim'],
  [/plinto|boque|cambalhota|roda|pino/, 'Ue7drx59N-0|Ginástica de aparelhos: Plinto', 'prK3kCCbmGk|Rolamentos e saltos sobre o plinto'],
  [null, '8F9wMmsguWs|Ginástica de aparelhos (boque, plinto e minitrampolim)', 'szhrLBLOyeQ|Saltos básicos da ginástica']];
VB[ATL_VEL] = VB['Atletismo'].filter(r => r[0] && /velocidade/.test(r[0].source)).concat([[null, '-K3qmFkvKr8|Partida alta e partida baixa', 'TFYNgKrG0BM|Atletismo na escola: iniciação']]);
VB[ATL_ALT] = [[null, 'rnoES7B6tjk|Fases do salto em altura (Fosbury, tesoura, rolo)', 'DO_GwjYSsB8|Progressões do salto em altura', '3vob-Kp3GFw|Ensinar o salto em altura']];
VB[ATL_RES] = [
  [/tecnica economica|apoios/, 'v_RAej-YJSY|Técnica de corrida para corredores de resistência', 'ZuxzYKWB03c|Exercícios de técnica de corrida'],
  [/2500 m|meio-fundo/, 'rGkRqX5NdQk|Corridas de meio-fundo no atletismo', '6Twx9E9HEfo|Como são as provas de meio-fundo'],
  [/ritmo escolhido|frequencia cardiaca|esforco|treino/, 'sOCpzSXbpVM|Treino de ritmo de corrida', 'ir6hEdoPLDQ|Como controlar a intensidade da corrida (ritmo)'],
  [null, '_il3g9br-HY|Trabalhar a resistência fundamental', 'qZBS2LcUHvY|Como ter mais resistência na corrida', 'wip1Ah_OIQY|Corridas variadas nas aulas de EF']];

// planos antigos com Atletismo (ou outra matéria que saiu das listas) mantêm a escolha no seletor
{ const _mo = matOpts; matOpts = function(t, cur) { const h = _mo(t, cur);
  return cur && !h.includes(' selected>') ? `<option selected>${esc(cur)}</option>` + h : h; }; }
