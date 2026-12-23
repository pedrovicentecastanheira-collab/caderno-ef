/* ---------- frases para o aluno escritas à mão ----------
   Para as competências em que a frase automática fica confusa. A chave é o início do texto oficial (sem acentos nem
   pontuação), para servir em todos os ciclos onde a mesma competência aparece. O professor pode sempre reescrever. */
const calT = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 70);
const CALT = {};
[
  ['desmarca-se oferecendo linha de passe, se entre ele e o companheiro com bola se encontra um defesa', 'Sai de trás do defesa, para o colega com bola te poder passar.'],
  ['Em concurso em grupos de quatro, num campo de dimensões reduzidas e bola afável, com dois jogadores de cada lado da rede', 'Dois de cada lado da rede: mantém a bola no ar com toques por cima e manchete.'],
  ['Efetua uma corrida de velocidade, com partida de pé', 'Parte de pé e acelera até à tua velocidade máxima.'],
].forEach(([o, a]) => { CALT[calT(o)] = a; });
[
  ['enquadra-se com a bola, sem perder a noção da sua posição relativa à baliza, procurando impedir o golo', 'Como guarda-redes, fica de frente para a bola e sabe onde está a baliza.'],
  ['enquadra-se constantemente com a bola, sem perder a noção da sua posição relativa à baliza', 'Como guarda-redes, acompanha sempre a bola sem perder a baliza.'],
  ['como guarda-redes, enquadra-se com a bola para impedir o golo. Ao recuperar a bola, passa a um jogador desmarcado', 'Como guarda-redes, defende de frente para a bola e passa a um colega livre.'],
  ['na sequência da receção do serviço, posiciona-se correta e oportunamente para passar a bola a um companheiro', 'Depois da receção, coloca-te bem para passar a um colega que possa continuar.'],
  ['Como passador, posiciona-se correta e oportunamente para passar a bola a um companheiro à sua escolha', 'Como passador, coloca-te a tempo e escolhe o colega mais bem colocado.'],
  ['desloca-se com oportunidade, para conseguir o posicionamento correto dos apoios e uma atitude corporal', 'Chega a tempo ao volante, com os pés bem colocados, para bater com equilíbrio.'],
  ['Realiza com intencionalidade os batimentos - clear, drive, lob, remate e amorti', 'Escolhe o batimento (clear, drive, lob, remate, amorti) para pôr o volante longe do adversário.'],
].forEach(([o, a]) => { CALT[calT(o)] = a; });
[
  // Andebol
  ['inicia o contra-ataque, se recupera a posse da bola, passando a um jogador desmarcado', 'Como guarda-redes, quando apanhas a bola, passa logo a um colega livre.'],
  ['fixando a ação do seu adversário direto, de modo a potenciar o espaço', 'Atrai o teu defesa para abrir espaço aos colegas.'],
  ['se recupera a bola, inicia de imediato o contra-ataque, com um passe rápido', 'Como guarda-redes, quando apanhas a bola, lança logo o contra-ataque com um passe rápido.'],
  ['se recupera a posse da bola, inicia de imediato o contra-ataque, com um passe rápido', 'Como guarda-redes, quando apanhas a bola, lança logo o contra-ataque com um passe rápido.'],
  ['se, na sequência de um cruzamento, recebe a bola em posição ofensiva e oportuna', 'Depois de um cruzamento, se recebes a bola bem colocado, remata.'],
  ['ao movimento de bloqueio de um companheiro, desloca o seu adversário direto', 'Usa o bloqueio do colega: leva o teu defesa até ao bloqueio e avança.'],
  ['na sequência dos bloqueios que realiza, desfaz o bloqueio, ganhando posição', 'Como pivô, depois de bloquear, solta-te para receber a bola e rematar.'],
  ['na sequência das movimentações ofensivas da sua equipa, colabora com os companheiros na reposição', 'No ataque, ajuda a equipa a manter os lugares equilibrados.'],
  ['face à realização de bloqueios concretizados pelos atacantes, utiliza o contra bloqueio', 'Na defesa, quando te bloqueiam, faz contra-bloqueio.'],
  // Basquetebol
  ['passa a um companheiro que lhe garante linha de passe ofensiva ou', 'A caminho do cesto, passa ao colega que está mais à frente e livre.'],
  ['se o companheiro dribla na sua direção, deixando espaço livre', 'Se o colega com bola vem na tua direção, corta para o cesto e deixa-lhe espaço.'],
  ['se na tentativa de receção não consegue abrir linha de passe', 'Se não consegues ficar livre para receber, corta para o cesto.'],
  ['apos passe que aproxime a bola do cesto penetrante, corta para o cesto', 'Depois de passar para perto do cesto, corta para receber e lançar.'],
  ['nos espacos aclarados pelas movimentacoes dos companheiros ou aproveitando', 'Sem bola, aproveita os espaços livres e os bloqueios dos colegas.'],
  ['se no seu movimento de rececao nao se consegue libertar do seu adversario direto', 'Se não te consegues soltar do defesa, corta para o cesto.'],
  ['a penetracao de um companheiro com bola, aclara saindo do lado contrario', 'Quando um colega entra com bola, abre espaço ou ajuda-o.'],
  ['na sequencia da realizacao de bloqueio direto ou indireto', 'Depois de fazeres um bloqueio, abre logo para receber a bola.'],
  ['a subida a poste alto de um companheiro do seu lado, aproveita o espaco aclarado', 'Quando um colega sobe ao poste alto, corta rápido para o cesto.'],
  ['se e ultrapassado pelo jogador em drible, recupera rapidamente o enquadramento', 'Se te passam em drible, recupera depressa a posição de defesa.'],
  ['ao aumento de pressao sobre o jogador com bola, fecha as linhas de passe', 'Quando a equipa aperta o portador da bola, fecha as linhas de passe.'],
  ['ao lancamento, coloca se entre o adversario direto e o cesto', 'No lançamento, mete-te entre o teu adversário e o cesto para ganhar o ressalto.'],
  // Futebol
  ['logo que perde a posse da bola defesa, marca o seu atacante', 'Quando perdes a bola, marca logo o teu adversário.'],
  ['logo que a sua equipa recupera a posse da bola, procura criar situacoes de superioridade', 'Quando a equipa recupera a bola, ataca depressa com mais jogadores que o adversário.'],
  ['desmarcacoes, atraves de mudancas rapidas de ritmo e direcao da corrida', 'Desmarca-te mudando de ritmo e de direção, para criar espaço.'],
  ['logo que a sua equipa perde a posse da bola, assume de imediato uma atitude defensiva', 'Quando a equipa perde a bola, passa logo a defender.'],
  // Voleibol
  ['serve por baixo, a uma distancia de 3 a 4.5 metros da rede, colocando a bola', 'Serve por baixo, a 3 ou 4 metros da rede, para o lado que te indicarem.'],
  ['serve por baixo ou por cima tipo tenis, colocando a bola numa zona de dificil rececao', 'Serve por baixo ou por cima, para onde for difícil receber.'],
  ['serve por baixo ou por cima tipo tenis, colocando a bola no meio campo oposto', 'Serve por baixo ou por cima, para onde for difícil receber.'],
  ['ao remate da sua equipa, colaborando com os companheiros, avanca no terreno', 'Quando a tua equipa remata, avança para proteger o atacante.'],
  ['ao ataque da equipa adversaria em remate, se se encontra na posicao de passador', 'Quando o adversário remata, se estás perto, defende para a frente.'],
  ['ao bloco da sua equipa, desloca se em atitude defensiva jogador da posicao 6', 'Quando a tua equipa faz bloco, fica atrás a proteger.'],
  // Badminton
  ['servico, curto e comprido na area de servico e na diagonal', 'Serve curto e comprido, para a esquerda e para a direita.'],
  // Ginástica Acrobática (figuras a par e em trio)
  ['o base em posicao de deitado dorsal com os membros superiores em elevacao, segura o volante', 'Par: o base, deitado de costas, segura o volante em cima com os braços.'],
  ['o base sentado, com pernas afastadas e estendidas, segura pelas ancas o volante', 'Par: o base sentado segura pelas ancas o volante, que faz pino.'],
  ['o base com um joelho no chao e outra perna fletida', 'Par: o base de joelho no chão; o volante sobe para a coxa dele.'],
  ['com o base de joelhos sentado sobre os pes, o volante faz a subida lateral', 'Par: o base de joelhos; o volante sobe pelo lado e equilibra-se.'],
  ['dois bases em posicao de deitado dorsal em oposicao', 'Trio: dois bases deitados de costas seguram o volante no ar.'],
  ['dois bases, frente a frente, em posicao de afundo com um dos joelhos em contacto', 'Trio: dois bases em afundo seguram o volante, que fica de pé nas coxas deles.'],
  ['dois bases, com pega de cotovelos, suportam o volante em prancha facial', 'Trio: dois bases de braços dados seguram o volante esticado como uma prancha.'],
  ['dois bases, frente a frente, de joelhos sentados sobre os pes, sustentam o volante em pino', 'Trio: dois bases de joelhos seguram o volante em pino nas coxas.'],
  ['com o base em posicao de deitado dorsal com as pernas em extensao e perpendiculares ao solo', 'Par: o base deitado com as pernas para cima sustenta o volante.'],
  ['o base de pe com joelhos fletidos ligeiro desequilibrio a retaguarda', 'Par: o base de pé, joelhos dobrados; o volante equilibra-se de pé nas coxas.'],
  ['com o base em pe, o volante realiza subida lateral simples, equilibrio de pe nos seus ombros', 'Par: o volante sobe pelo lado e fica de pé nos ombros do base (coluna).'],
  ['base em pe, suporta um volante que se equilibra de pe sobre as suas coxas', 'Trio: o base de pé segura o volante, de pé nas coxas, e é ajudado por outro.'],
  ['o base em pe, suporta um volante que se equilibra de pe sobre as suas coxas', 'Trio: o base de pé segura o volante, de pé nas coxas, e é ajudado por outro.'],
  ['com o base em posicao de deitado dorsal com os membros superiores em elevacao e perpendiculares', 'Par: o base deitado de braços esticados segura o volante em equilíbrio.'],
  ['com o base em posicao de deitado dorsal, joelhos fletidos e pes no solo', 'Par: o base deitado com os joelhos dobrados; o volante equilibra-se em cima do base.'],
  ['com o base em pe, o volante realiza, a partir de subida lateral simples', 'Par: o volante sobe pelo lado para os ombros do base e equilibra-se de pé.'],
  ['com o base com um joelho no solo e a outra perna fletida, o volante executa', 'Par: o base de joelho no chão; o volante entra por baixo e faz a figura.'],
  ['com o base de joelhos, sentado sobre os pes e de costas, o volante salta entre maos', 'Par: o volante salta por cima das costas do base, com as mãos apoiadas.'],
  ['com o base em posicao de deitado dorsal, o volante efetua um salto de maos', 'Par: o volante faz salto de mãos com apoio nos joelhos do base.'],
  ['com os dois bases, frente a frente, em posicao de afundo', 'Trio: dois bases em afundo; o volante sobe e equilibra-se sobre eles.'],
  ['com os dois bases em pe, frente a frente, com os membros inferiores afastados e fletidos', 'Trio: dois bases de pé, pernas dobradas; o volante sobe e faz a figura.'],
  ['base em pe suporta um volante que realiza um pino nas suas coxas', 'Trio: o base de pé segura pela bacia o volante, que faz pino nas coxas dele.'],
  ['dois bases, com pega de cotovelos, suportam o volante em prancha facial com segmentos alinhados', 'Trio: dois bases de braços dados seguram o volante esticado e direito.'],
].forEach(([o, a]) => { CALT[calT(o)] = a; });
[
  ['em drible ou aproveitando a regra dos apoios, para finalizar', 'Passa pelo teu defesa, em drible ou com os 3 apoios, para rematar.'],
  ['apos passe, para se desmarcar', 'Depois de passares, passa pelo teu defesa para ficares livre.'],
  ['na defesa, e se e o jogador mais proximo da zona da queda da bola', 'Na defesa, se a bola cai perto de ti, joga-a em passe alto ou manchete.'],
  ['em corte, para a bola ou para o cesto, pela frente ou nas costas do defensor', 'Sem bola, corta para a bola ou para o cesto, para receberes e lançares.'],
].forEach(([o, a]) => { CALT[calT(o)] = a; });
