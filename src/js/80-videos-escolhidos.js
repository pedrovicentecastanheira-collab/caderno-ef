/* ---------- Vídeos de demonstração já escolhidos (sem chave, sem pesquisa) ---------- */
// Para cada matéria, uma lista de gestos: a expressão procura palavras no texto da competência (sem acentos)
// e o primeiro vídeo é o mostrado; os restantes ficam como «Outras opções». A última linha (null) serve
// para as competências de jogo ou gerais. Escolhidos pelo título, canal e descrição: o professor deve vê-los
// antes de os mostrar aos alunos. O vídeo que o professor juntar ou encontrar tem sempre prioridade.
const VB = {
  'Voleibol': [
    [/\bserve\b|servir/, '-aYSo9mYqcA|Serviço por baixo com exercícios educativos', 'r6fsF2pw91E|Serviço - técnica'],
    [/remat|amorti|bloco|ataque/, 'jwmBBo7aILs|Técnica de remate - Voleibol', 'T__3tIKSLlU|Remate - exercícios'],
    [/manchete|rece/, 'ZrNZlfD_qoM|Ensinando a manchete do voleibol', 'jjrxrBYtUls|Manchete - exercícios', 'yQzC6nSMs84|Manchete - técnica'],
    [/toque|por cima|passe|levantament|manter a bola/, 'OZBIwWunDTQ|Toque de dedos - Voleibol', 'JEXQeatT8Ms|Toque por cima, amortecido - introdução', 'Rbu05iGTjKg|Toque de dedos (exercícios)'],
    [null, '-pUNIvzxlFM|Mini voleibol: jogos 1x1, 2x2, 3x3 e 4x4', '4UBf5tLCPh0|Toque, manchete e serviço por baixo']],
  'Basquetebol': [
    [/passada/, 'Q06USozXPAM|Lançamento na passada', 'ACR64X1rzzo|Lançamentos e posição defensiva'],
    [/lanc|cesto|arremess/, 'ACR64X1rzzo|Lançamentos e posição básica defensiva', '1qzpStqp2kY|Lançamento em suspensão', 'jD8ZJT2OGUs|Lançamento - exercícios'],
    [/drib|progride|progressao/, 'mnruxDOt-sY|Drible - dicas de iniciação', 'x2uBAfKrLBA|Drible - exercícios'],
    [/passe|passa/, 'XYAV0H1gElk|Passe de peito e passe picado', 'igRdMUV0RsA|Passe - exercícios', 'APPjfdavhgk|Passe e receção'],
    [/defens|defesa|marca|pression|ajuda|dificulta/, 'VFts-q7K0e8|Marcação individual', 'YmfwINy8-xY|Defesa - exercícios'],
    [null, '4JlWpiRQ5VM|Desmarcação e um contra um', 'P_-t4AX6OAg|Três contra três', '6VLDj4Fj-Gk|Jogo reduzido']],
  'Andebol': [
    [/remat|arremess|finaliz/, 'k3exoeTkPfk|Remates no andebol: 5 tipos', 'pt8uhBdaCd8|Remates do andebol'],
    [/passe|passa|rece/, 'TazURDoFVl8|Treino técnico de passe e receção', 'fLW2ZTL_dWA|Passe - exercícios'],
    [/contra-ataque|contra ataque/, 'WElQL4CtNrY|Contra-ataque direto e apoiado no andebol', 'NuDykf88-eQ|Contra-ataque - exercícios'],
    [/drib|finta|progride/, 'zLyJzNBrMQ0|Drible e fintas no andebol', '5YqNjrumdRk|Drible - exercícios'],
    [/defens|defesa|marca|dificulta|intercet/, 'ekL6Rl98TXA|O básico do andebol', 'F_i4OkX0vx4|Ataque e defesa no andebol', 'nZ9MqKdu5J8|Andebol - marcação à zona'],
    [null, '2pY4PFUy-pI|Construção e finalização do ataque (7.º ao 12.º ano)', 'cTdiJHsO8Ms|5 exercícios de iniciação ao andebol']],
  'Futebol': [
    [/guarda-redes|guarda redes/, 'N1y2RVoVwuU|Guarda-redes - posição base', 'z-21Bh_PQ1A|O guarda-redes'],
    [/rece|control|domin/, '4v0BqBa8vXY|Treino de domínio orientado', 'LgWVfJpbW0Y|Receção - exercícios'],
    [/remat|chut|finaliz/, 'UNHhOU5-keg|Remate com o peito do pé (iniciação)', 'iANCCAb1SxE|Remate - exercícios'],
    [/conduz|conducao|drib|progride/, 'ThdQ9ykS3Z4|5 exercícios de condução de bola', '-WGxT71TNS8|Condução - exercícios'],
    [/passe|passa/, 'VD-xComxWGg|Passe com a parte interna do pé', 'jA6pBdaTa0E|Passe - exercícios'],
    [null, 'Bs1u3zIUdpk|Futebol na escola: 2 atividades para a aula', 'WrFVlCyswoA|Jogos de futebol para Educação Física']],
  'Futsal': [
    [/conduz|conducao|drib/, 'vZn6VmlAO2A|Futsal - condução de bola (iniciação)'],
    [/remat|chut|baliza/, '3oOjvuN2YL4|Futsal - condução e remate', '4ccKUaF_OZQ|Circuito de fundamentos'],
    [null, '4ccKUaF_OZQ|Futsal - circuito de fundamentos (6 estações)', 'HaRNsqATU1U|Educação Física - Futsal', 'Zyb2k7u_yJY|Iniciação ao futsal: conceitos e regras']],
  'Ginástica de Solo': [
    [/flic/, 'FgG0oxKCYcY|Como fazer o flic-flac', 'r5iQQMWmh7g|Flic (back handspring)'],
    [/salto de maos/, 'NjQfaX5tbnw|Salto de mãos à frente', 'R73IAzI_wg8|Salto entre mãos'],
    [/rodada/, 'cixjx4-zb6Y|Rodada, paloma e flic-flac (ginástica básica)', 'z4jJtlUyC94|Roda no Manual das Ajudas'],
    [/retaguarda/, 'bFvcjv0Mmqw|Rolamento à frente e à retaguarda engrupado', 'wL_oapVDJ-0|Cambalhota para trás'],
    [/afastad/, '_8yQg6c95po|Rolamento à frente de pernas afastadas', 'bFvcjv0Mmqw|Rolamento à frente e à retaguarda'],
    [/saltada/, 'ywsDgbEvXq8|Cambalhota à frente saltada', 'bFvcjv0Mmqw|Rolamento à frente'],
    [/cambalhota|rolamento/, 'bFvcjv0Mmqw|Rolamento à frente e à retaguarda engrupado', 'T7GAUWzazpk|Cambalhota à frente - passo a passo', 'mdj_u2o85mA|Ensino do rolamento para a frente'],
    [/pino/, 'd5Z48_XsGI0|Ginástica de Solo - Pino de braços', 'kaplN8bj7Cc|Ginástica de Solo - Pino de cabeça'],
    [/roda/, 'z4jJtlUyC94|Roda no Manual das Ajudas', 'CTfjXKy4BNQ|Como fazer a roda', '9oUJIzz1fJc|Começar a aprender a roda'],
    [/aviao|equilibr/, 'dIahvwyY_cY|Avião e Y', '0sPOu_aOkBI|Avião'],
    [/flexibil|ponte/, 'Ettt0nxNIdY|Ponte em 4 passos', 'UI7r2j3nwUk|Ponte'],
    [null, 'bFvcjv0Mmqw|Ginástica de Solo - rolamentos', 'gfRgQGqXBQc|Movimentos básicos da ginástica', 'iUC7g2ddg28|Ginástica de solo']],
  'Ginástica de Aparelhos (Trampolins)': [
    [/salto de eixo|entrada de eixo/, 'c7OXD-kOWtg|Salto ao eixo no boque', '8WB1HZXQ3sY|Salto ao eixo no plinto transversal'],
    [/entre maos/, 'R73IAzI_wg8|Salto entre mãos', 'Ue7drx59N-0|Ginástica de aparelhos: Plinto'],
    [/engrupado/, 'hYWwGwYF4cU|Salto engrupado no minitrampolim', '4oMBA7gI4Vs|Minitrampolim'],
    [/pirueta/, 'RglR1yOo0Ak|Salto meia pirueta no minitrampolim', 'h2dXSbDqKLE|Salto em extensão no minitrampolim'],
    [/corrida de balanco|saltos de impulsao|carpa|mortal|salto em extensao/, 'h2dXSbDqKLE|Salto em extensão no minitrampolim', 'hYWwGwYF4cU|Salto engrupado', '4oMBA7gI4Vs|Minitrampolim'],
    [/marcha|meia-volta|meia volta|trave|aviao|saltos com rece|roda/, 'GM7KWK386gU|Trave de equilíbrio', 'aSUU0Y_U06M|Trave - elementos básicos'],
    [/barra|subida|bascula|banzos|balanc|volta de barriga/, '3vAu_EhDFZk|Barra - exercícios de progressão', 'o-8i4UYEuxI|Barra fixa - educativos'],
    [/plinto|cambalhota/, 'Ue7drx59N-0|Ginástica de aparelhos: Plinto', 'prK3kCCbmGk|Rolamentos e saltos sobre o plinto'],
    [null, '8F9wMmsguWs|Ginástica de aparelhos (boque, plinto e minitrampolim)', 'szhrLBLOyeQ|Saltos básicos da ginástica']],
  'Atletismo': [
    [/barreira|obstacul/, '09kowPo6gOQ|Corridas com barreiras - técnica', 'OPhYsqAhJ7A|Iniciação à corrida com barreiras', '_prOjZepo10|Barreiras para crianças'],
    [/estafeta|testemunho/, '6s2cR_8xd3k|Estafetas: técnicas de passagem do testemunho', 'bi5afO8LW7g|A estafeta', 'gKsqW77TcoQ|Passagem do testemunho'],
    [/velocidade|tacos|partida/, '-K3qmFkvKr8|Partida alta e partida baixa', 'C6Qo8xRRhNo|Técnicas de partida e blocos', 'Jy6lKDK6zCA|Corrida de velocidade (partida baixa)'],
    [/triplo/, 'N9nLtoiaJsw|Técnicas de atletismo - saltos horizontais'],
    [/comprimento/, 'N9nLtoiaJsw|Técnicas de atletismo - Salto em comprimento', 'ZYP0GTeFry0|Salto em comprimento na escola'],
    [/altura|tesoura|fosbury/, 'rnoES7B6tjk|Fases do salto em altura (Fosbury, tesoura, rolo)', 'DO_GwjYSsB8|Progressões do salto em altura', '3vob-Kp3GFw|Ensinar o salto em altura'],
    [/peso/, '8zH0MUd0YVo|Lançamento do dardo e do peso', 'UeisQP369n8|Progressão do lançamento do peso'],
    [/bola|dardo/, '8zH0MUd0YVo|Lançamento do dardo e do peso', 'aIxM329ctEg|Lançamentos no atletismo'],
    [null, '3P3XwA6NiTI|Atletismo na escola - 4 sugestões', 'TFYNgKrG0BM|Atletismo na escola: iniciação']],
  'Badminton': [
    [/remat|smash/, 'aZRFkwzN7Co|Clear (lob) - o batimento básico', 'H_fs2dZdiT4|Clear por cima da cabeça - passo a passo'],
    [/junto a rede|amorti/, '8vZ4yGmbToI|Badminton - o amorti', 'isVLa4OSW_A|Amorti de direita'],
    [/clear|cima da cabeca|lob/, 'aZRFkwzN7Co|Clear (lob) - o batimento básico', 'H_fs2dZdiT4|Clear por cima da cabeça', 'U4XNZ79WNBc|Melhore os drops e os clears'],
    [null, 'hFf6P-mXEG4|Badminton - exercício do movimento básico', '52d3YQz2BQw|Badminton - batimentos básicos']],
  'Ténis de Mesa': [
    [/servic|inicia o jogo/, 'P_vdSaZizNc|Ténis de mesa - como servir', 'M9IElAJxqnY|Serviço de direita e de esquerda'],
    [null, 'xhrMfMgcxQA|Combinação direita-esquerda no ténis de mesa', 'Ny_7VXLEGwE|Deslocamento direita-esquerda']],
  'Ténis': [[null, 'uBHWJUujJes|Ténis na escola (aula completa)', 'bDiTCb4vrVs|Esquerda a duas mãos', '-7z9fYixbJU|Batimento de direita passo a passo']],
  'Padel': [[null, '3zUvxaQ8ILo|Golpes básicos: direita, revés e voleios', 'nRoc5uSf4N4|Serviço e primeiro vólei', 'mUvfI_qz4l0|Saída de parede']],
  'Pickleball': [[null, 'CFPaPGXjvZc|Aprenda a jogar pickleball em 5 minutos', '3ZaqNWyKdHw|Regras básicas de pickleball']],
  'Ginástica Rítmica': [
    [/fita/, 'T9Ed7d_f-oo|Fita para iniciantes', 'TrERLR3KXqg|Manejos com a fita'],
    [/arco/, 'EjVAXXk5Hyc|Rotações do arco', 'VYWUYHEtPak|Coreografia com arco para iniciantes'],
    [/bola/, 'aYkiUQTSOcw|Manejos básicos de bola'],
    [null, 'xggN4ocFuE0|Os aparelhos da ginástica rítmica', '5ns3LDqa3q0|Coreografia de ginástica rítmica na escola']],
  'Ginástica Acrobática': [[null, '5jvt0FkwU-M|Ginástica Acrobática - Educação Física', 'rKVORCPw2XI|Pega entrelaçada', 'nLp-HSCQuc4|7.º ano - Ginástica Acrobática', 'QIRjb9RPREE|Trio de ginástica acrobática (escola)']],
  'Danças Sociais': [
    [/merengue/, '8PzVVYvWRqk|Merengue - passo básico', '9zvy8HORqEo|Merengue para alunos'],
    [/cha/, 'XRopHbUH-YE|Cha-cha-cha - passos básicos (Educação Física)', 'qUk16uGATvM|Cha-cha-cha - passo básico'],
    [/salsa/, 'o4YiUbXaSeE|Salsa e cha-cha-cha - iniciação'],
    [null, 'o4YiUbXaSeE|Introdução às danças de salão', 'XRopHbUH-YE|Cha-cha-cha - passos básicos', '8PzVVYvWRqk|Merengue - passo básico']],
  'Danças Tradicionais': [[null, 'tNctXQn8I1g|Danças tradicionais portuguesas (12.º ano)', '3h-H9KuC-aE|Malhão de palmas e vira de cruz', 'MzjHdszCokA|Dança do vira']],
  'Dança': [[null, 'fnhkhNW6IYI|Dança na Educação Física escolar', 'TTeDbkcSXsk|Composição coreográfica', '9tAoJk0seu0|Coreografia na Educação Física']],
  'Aeróbica': [[null, 'QgeUzwM4DoA|Os 13 passos básicos da aeróbica', 'S_9JtrdmACY|Passos de aeróbica de 4 tempos', 'P--BJJSqkhY|Montar uma coreografia passo a passo']],
  'Atividades Rítmicas Expressivas': [[null, 'hG-8eAGYsFY|5 brincadeiras com música', 'F8Ew4HQodio|Atividade rítmica e expressiva']],
  'Orientação': [[null, 'NSM0yk5pOOI|Orientação para iniciantes: mapas e rotas', 'Cu1FvDCO_Ec|Orientação com mapa e bússola', '3741LKR029M|Seguir um percurso de orientação']],
  'Natação': [[null, 'ThWX2QQJfPE|Primeiros passos para aprender o crol', '0TtYyIwFL-M|4 exercícios de crol para iniciantes']],
  'Judo': [[null, 'ET2KNQXeajA|Ukemi-waza - técnicas de queda do judo', 'UKox9rgjsFo|Ushiro-ukemi', 'pPYT1QZCH4w|Yoko-ukemi']],
  'Luta': [[null, 'qbxM3yi6Qow|Circuito de lutas - 6 jogos de oposição', 'zNlEhaF0KVE|Jogos de oposição na escola', 'Qq3yQ5Zzewo|5 jogos de oposição']],
  'Karaté': [[null, 'MMcNlTHqcOM|Kihon: primeira aula para iniciantes', '1s7Hc-HpL9A|Kihon para iniciantes']],
  'Jogo do Pau Português': [[null, 'CFucsRevxCw|O Jogo do Pau', 'WLuduv3-Ewk|Segunda forma da cruz do meio']],
  'Corfebol': [[null, 'OgpuNMkh9r4|Corfebol - conhece?', 't1elEir6cc4|Regras do corfebol', 'zgGT6VrHO4E|Corfebol para crianças']],
  'Ultimate Frisbee': [[null, 'PT462oRs0AA|Ultimate - lançamento de backhand', '_McC7i0ypwI|Forehand e backhand']],
  'Rugby T1': [[null, 'LVPCJxic3Mo|Sessão de tag rugby', 'td9WAqfYr1w|Jogos de iniciação ao rugby', '6tLsFXHdntk|Tag rugby na escola']],
  'Softbol': [[null, '-730Xq_6_8s|Passo a passo do basebol na escola', 'jZ81Kh_ujNY|Jogos de iniciação ao softbol']],
  'Beisebol': [[null, '-730Xq_6_8s|Passo a passo do basebol na escola', 'rbJP3QmyLUY|Fundamentos do basebol']],
  'Hóquei em Campo': [[null, 'mYYCfWJZySo|Hóquei em campo para principiantes', 'IcQq2igAMhg|Passe e receção', 'CKztoeEEhRk|A pega do stick']],
  'Kin-Ball': [[null, 'Ql56lcf2fmc|Kin-Ball: regras básicas', 'b4usw2DtlW0|Descobre o Kin-Ball']],
  'Patinagem': [[null, 'ToMZCHsXpY0|Iniciação à patinagem - 6 formas de travar', 'CBxw8HPrzCM|5 dicas para conseguir patinar']],
  'Corrida de Patins': [[null, 'ToMZCHsXpY0|Iniciação à patinagem - 6 formas de travar', 'oYC4wshxVQ0|Estações de exercícios de patinagem']],
  'Patinagem Artística': [[null, 'IfRX7fGj0Iw|4 fundamentos da patinagem artística', 'RrrVvhuzu-M|Figuras em equilíbrio']],
  'Hóquei em Patins': [[null, 'XcsmBMqiP64|Hóquei em patins: 10 jogos de iniciação', 'oYC4wshxVQ0|Estações de exercícios de patinagem']],
  'Skateboarding': [[null, '64YsVouheQ0|Subir no skate e remar', 'nVneQmHXaws|Descobre a tua base no skate']],
  'Ciclismo': [[null, 'AMcMa0wlFB0|Aprender na escola a pedalar com segurança', 'QJjAnYSLrI4|5 exercícios técnicos de ciclismo']],
  'Canoagem': [[null, 'w8JqtUwQnJs|Remadas básicas de canoagem', 'TWXEvov3nXw|Dicas de remada']],
  'Vela': [[null, 'XzWeTU91HJY|Posição da vela', '2EVvn-QN82c|Virar e desvirar o barco']],
  'Prancha à Vela': [[null, 'XtFx8VnFIJE|Primeira aula de windsurf', 'M0epJ5ghPbs|Windsurf: primeiros passos']],
  'Surfing': [[null, '5zak-kfcpIs|Levantar-se na prancha (take-off)', 'C1Y1tZEPRiI|O take-off']],
  'Montanhismo/Escalada': [[null, 'sqS_6-zzgVE|Escalada desportiva na escola', 'wAfkCy-9beI|Aprender a escalar - boulder']],
  'Tiro com Arco': [[null, 'TNCidP8t9wU|Arco e flecha para iniciantes', 'aqM9uiMpje8|Tiro com arco - iniciação']],
  'Golfe': [[null, 'og40f2TyCwU|Iniciação ao golfe com SNAG', 'nrTbM-Lz8eg|Swing para jovens']],
  'Campismo/Pioneirismo': [[null, 'RLAmSEyfIQ4|Guia de nós, amarras e pioneiria', 'GKoGBX508fk|Montar a tenda corretamente', 'nC6dOP19k4k|Mesa de pioneiria']],
  'Perícias e Manipulações': [[null, 'nHVhAZNycGg|Perícias e manipulações com bola', 'n7aaO9UEek4|Jogo de precisão com cone e bola']],
  'Deslocamentos e Equilíbrios': [[null, 'zyuakp97XZo|Deslocamentos e equilíbrios (1.º e 2.º anos)', 'EJhs4aoyZNo|Deslocamentos e equilíbrios - corda e saltos']],
  'Ginástica': [[null, 'gfRgQGqXBQc|Movimentos básicos da ginástica', 'bFvcjv0Mmqw|Rolamentos à frente e à retaguarda']],
  'Jogos Tradicionais Populares': [[null, 'GhMfZWNBfUk|Jogos tradicionais portugueses', 'lIzLi3xk7tY|Jogos tradicionais portugueses 1', 'rVJCnSj5Kak|Jogos tradicionais na Educação Física']],
  'Jogos': [[null, 'GFQD8Vcbjc0|Expressão físico-motora - jogos', 'RT1-juiJ2nc|Crianças em movimento (1.º ciclo)']]
};
const vbItem = s => { const i = s.indexOf('|'); return {id:s.slice(0, i), t:s.slice(i + 1), ch:''}; };
const VBC = {};
// Devolve o vídeo escolhido para a competência (ou null). Só para competências, não para exercícios ('ex:').
function vidBase(m, cid) {
  const tab = VB[m], t = typeof turma === 'function' && turma(); if (!tab || !t || !cid || String(cid).startsWith('ex:')) return null;
  const k = t.ciclo + '|' + m + '|' + cid; if (k in VBC) return VBC[k];
  const c = compsOf(t.ciclo, m).find(x => x.id === cid); if (!c) return VBC[k] = null;
  const txt = norm((c.ctx || '') + ' ' + (c.txt || ''));
  const row = tab.find(r => r[0] && r[0].test(txt)) || tab.find(r => !r[0]); if (!row) return VBC[k] = null;
  const xs = row.slice(1).map(vbItem);
  return VBC[k] = {u:ytUrl(xs[0].id), t:xs[0].t, ch:'', base:1, alt:xs.slice(1)};
}
const vidMeu = vidOf;
// O vídeo próprio do professor vem primeiro; sem ele, o escolhido. Devolve uma cópia para não alterar a tabela.
vidOf = function (m, cid) { const v = vidMeu(m, cid); if (v) return v; const b = vidBase(m, cid); return b && {...b, alt:b.alt.slice()}; };

{ const _o = vidCorpo; vidCorpo = function () {
  const h = _o.apply(this, arguments), vd = VID.m && VID.c && vidOf(VID.m, VID.c);
  if (!vd || !vd.base) return h;
  return h.replace('<p class="small vd-inf">', '<p class="small vd-inf"><span class="vb-tag">Sugerido pelo Caderno EF</span> ')
    .replace('<button class="btn" data-a="vd-del">Retirar o vídeo</button>', '');
}; }

// Trocar por uma alternativa de um vídeo sugerido: passa a ser um vídeo próprio (guardado e sincronizado).
{ const _alt = A['vd-alt']; A['vd-alt'] = function (el) {
  if (!vidMeu(VID.m, VID.c)) { const b = vidOf(VID.m, VID.c); if (!b) return; delete b.base; CFG.vids = CFG.vids || {}; CFG.vids[vidKey(VID.m, VID.c)] = b; }
  return _alt.call(this, el);
}; }
