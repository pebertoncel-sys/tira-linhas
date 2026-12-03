import type { ItemSecao, Motivo, Objetivo, Partido, Setor } from './tipos.ts';

interface DadosSetor {
  nome: string;
  oferta: string;
  matizes: number[];
  motivos: Motivo[];
  partidos: Partido[];
  ofertasTitulo: string;
  itens: ItemSecao[];
  processo: ItemSecao[];
  perguntas: ItemSecao[];
}

const i = (titulo: string, texto: string): ItemSecao => ({ titulo, texto });

/** Conteúdo original de exemplo. O protótipo avisa quando ele é usado. */
export const SETORES: Record<Setor, DadosSetor> = {
  alimentacao: {
    nome: 'Alimentação',
    oferta: 'Comida feita no dia, para comer aqui ou levar',
    matizes: [38, 95, 145, 18],
    motivos: ['arcos', 'colinas', 'folhas'],
    partidos: ['cartaz', 'vitrine', 'indice'],
    ofertasTitulo: 'No balcão hoje',
    itens: [
      i('Pão de fermentação natural', 'Casca firme e miolo úmido. Sai do forno de manhã e no fim da tarde.'),
      i('Café coado', 'Grão de produtor da região, moído na hora do pedido.'),
      i('Bolo da semana', 'Uma receita por semana, vendida inteira ou em fatia.'),
      i('Encomenda para festa', 'Pedido com três dias de antecedência e retirada no balcão.'),
    ],
    processo: [
      i('Escolha', 'Veja o que sai hoje e separe o que você quer.'),
      i('Combine', 'Informe a quantidade e o horário de retirada.'),
      i('Retire', 'O pedido espera por você, embalado e com nome.'),
    ],
    perguntas: [
      i('Posso encomendar para o mesmo dia?', 'Depende do que houver disponível. Pergunte antes de sair de casa.'),
      i('Há opções sem leite ou sem glúten?', 'A cozinha é a mesma para tudo. Fale com a equipe sobre alergias.'),
    ],
  },
  saude: {
    nome: 'Saúde e bem-estar',
    oferta: 'Atendimento com hora marcada e explicação clara em cada etapa',
    matizes: [195, 165, 250, 340],
    motivos: ['colinas', 'arcos', 'folhas'],
    partidos: ['balcao', 'coluna', 'mapa'],
    ofertasTitulo: 'Como podemos atender você',
    itens: [
      i('Primeira consulta', 'Conversa sobre o que você sente e o que espera do atendimento.'),
      i('Acompanhamento', 'Retornos em intervalos combinados com o profissional.'),
      i('Atendimento à distância', 'Consulta por vídeo quando o caso permite.'),
      i('Orientação à família', 'Encontro para tirar dúvidas de quem cuida.'),
    ],
    processo: [
      i('Peça um horário', 'Diga o dia e o período que funcionam para você.'),
      i('Receba a confirmação', 'A equipe responde com o horário e o que levar.'),
      i('Venha à consulta', 'Chegue dez minutos antes para o cadastro.'),
    ],
    perguntas: [
      i('Preciso de encaminhamento?', 'Para a primeira conversa, em geral não. A equipe confirma no agendamento.'),
      i('O site serve para emergências?', 'Não. Em caso de emergência, ligue para o SAMU, no 192.'),
    ],
  },
  educacao: {
    nome: 'Educação',
    oferta: 'Aulas práticas, em turmas pequenas, com acompanhamento',
    matizes: [265, 80, 150, 25],
    motivos: ['blocos', 'reticula', 'arcos'],
    partidos: ['faixa', 'mapa', 'indice'],
    ofertasTitulo: 'Cursos e turmas',
    itens: [
      i('Turma inicial', 'Para quem nunca estudou o assunto. Começa do zero e avança com prática.'),
      i('Turma intermediária', 'Para quem já domina o básico e quer fazer um projeto.'),
      i('Oficina de sábado', 'Um tema por encontro, com material incluído.'),
      i('Tutoria individual', 'Plano de estudo montado a partir da sua dificuldade.'),
    ],
    processo: [
      i('Conte seu nível', 'Um formulário curto mostra por onde começar.'),
      i('Faça uma aula', 'Experimente antes de decidir.'),
      i('Comece a turma', 'Receba o calendário e o material.'),
    ],
    perguntas: [
      i('Preciso saber algo antes?', 'Para a turma inicial, não. As outras indicam o que é esperado.'),
      i('E se eu perder uma aula?', 'O material fica disponível e a dúvida pode ser tirada na tutoria.'),
    ],
  },
  profissional: {
    nome: 'Serviços profissionais',
    oferta: 'Serviço técnico com escopo, prazo e preço combinados por escrito',
    matizes: [235, 60, 160, 15],
    motivos: ['fios', 'reticula', 'blocos'],
    partidos: ['indice', 'faixa', 'balcao'],
    ofertasTitulo: 'O que fazemos',
    itens: [
      i('Diagnóstico', 'Visita e relatório com o que precisa ser feito e por quê.'),
      i('Projeto', 'Desenho da solução, com alternativas e custos.'),
      i('Execução', 'Trabalho acompanhado do início à entrega.'),
      i('Manutenção', 'Revisões programadas para evitar urgências.'),
    ],
    processo: [
      i('Conversa', 'Você explica o problema e o prazo.'),
      i('Proposta', 'Recebe escopo, etapas e valor por escrito.'),
      i('Trabalho', 'Acompanha cada etapa até a entrega.'),
    ],
    perguntas: [
      i('A primeira conversa é paga?', 'Combine antes do encontro. O valor, se houver, é informado na resposta.'),
      i('Vocês atendem fora da cidade?', 'Alguns serviços, sim. Informe o endereço no pedido.'),
    ],
  },
  loja: {
    nome: 'Loja e produtos',
    oferta: 'Produtos escolhidos um a um, com medidas e materiais à vista',
    matizes: [350, 70, 190, 130],
    motivos: ['blocos', 'arcos', 'reticula'],
    partidos: ['vitrine', 'cartaz', 'indice'],
    ofertasTitulo: 'Na loja',
    itens: [
      i('Bolsa de lona', 'Algodão grosso, alça reforçada e forro lavável.'),
      i('Caneca de cerâmica', 'Queimada em forno alto. Cada peça varia um pouco.'),
      i('Caderno costurado', 'Papel sem pauta, 96 folhas, capa de tecido.'),
      i('Manta de tear', 'Algodão cru e fio tingido, 1,40 por 2 metros.'),
    ],
    processo: [
      i('Escolha', 'Compare medidas, materiais e cuidados.'),
      i('Peça', 'Envie o pedido e confirme a disponibilidade.'),
      i('Receba', 'Combine retirada ou entrega.'),
    ],
    perguntas: [
      i('Posso trocar?', 'Informe aqui a regra verdadeira de troca e o prazo.'),
      i('Como cuido da peça?', 'Cada produto traz instruções de limpeza e uso.'),
    ],
  },
  cultura: {
    nome: 'Cultura e portfólio',
    oferta: 'Trabalhos autorais, do esboço à peça final',
    matizes: [300, 30, 110, 220],
    motivos: ['fios', 'reticula', 'blocos'],
    partidos: ['cartaz', 'coluna', 'vitrine'],
    ofertasTitulo: 'Trabalhos',
    itens: [
      i('Série da margem', 'Doze imagens feitas ao longo de um rio, em duas estações.'),
      i('Livro de rua', 'Edição pequena sobre placas pintadas à mão.'),
      i('Identidade de mostra', 'Cartazes, sinalização e programa impresso.'),
      i('Estudo de luz', 'Experimentos curtos com papel, sombra e tempo.'),
    ],
    processo: [
      i('Conversa', 'O tema, o lugar e as pessoas envolvidas.'),
      i('Esboço', 'Caminhos diferentes, mostrados cedo.'),
      i('Obra', 'Produção, revisão e entrega.'),
    ],
    perguntas: [
      i('Aceita encomenda?', 'Sim, conforme a agenda. Conte o tema e a data.'),
      i('Posso usar uma imagem?', 'Peça autorização e informe onde ela será usada.'),
    ],
  },
  tecnologia: {
    nome: 'Tecnologia',
    oferta: 'Um sistema simples para uma tarefa que hoje toma tempo demais',
    matizes: [255, 155, 330, 45],
    motivos: ['reticula', 'fios', 'blocos'],
    partidos: ['mapa', 'balcao', 'faixa'],
    ofertasTitulo: 'O que dá para fazer',
    itens: [
      i('Cadastro em um lugar', 'Pessoas, pedidos e prazos na mesma tela.'),
      i('Avisos do que venceu', 'Uma lista curta do que precisa de ação hoje.'),
      i('Relatório do mês', 'Resumo pronto para imprimir ou compartilhar.'),
      i('Acesso por função', 'Cada pessoa vê apenas o que precisa.'),
    ],
    processo: [
      i('Mostre a tarefa', 'Vemos juntos como ela é feita hoje.'),
      i('Teste uma versão', 'Use com dados de exemplo e diga o que falta.'),
      i('Coloque em uso', 'Mude aos poucos, com treinamento.'),
    ],
    perguntas: [
      i('Funciona no celular?', 'O protótipo mostra as duas telas. Confirme no produto final.'),
      i('Onde ficam os dados?', 'Responda com o local e as regras verdadeiras antes de publicar.'),
    ],
  },
  comunidade: {
    nome: 'Comunidade e causa',
    oferta: 'Um grupo de vizinhos que cuida do bairro e recebe quem chega',
    matizes: [55, 140, 285, 10],
    motivos: ['folhas', 'colinas', 'arcos'],
    partidos: ['faixa', 'cartaz', 'coluna'],
    ofertasTitulo: 'O que acontece aqui',
    itens: [
      i('Mutirão mensal', 'Um sábado por mês para cuidar de um espaço do bairro.'),
      i('Apoio escolar', 'Reforço gratuito em grupos pequenos.'),
      i('Horta coletiva', 'Canteiros abertos e colheita dividida.'),
      i('Banco de ferramentas', 'Empréstimo entre moradores.'),
    ],
    processo: [
      i('Apareça', 'O primeiro encontro é aberto.'),
      i('Escolha uma frente', 'Veja onde seu tempo ajuda mais.'),
      i('Participe', 'Combine dias e tarefas possíveis.'),
    ],
    perguntas: [
      i('Preciso morar no bairro?', 'Não. Moradores têm prioridade em algumas atividades.'),
      i('Quanto tempo devo dedicar?', 'O que couber na sua semana.'),
    ],
  },
  hospedagem: {
    nome: 'Hospedagem e turismo',
    oferta: 'Quartos tranquilos e passeios com quem conhece o caminho',
    matizes: [215, 120, 50, 175],
    motivos: ['colinas', 'folhas', 'arcos'],
    partidos: ['vitrine', 'coluna', 'cartaz'],
    ofertasTitulo: 'Onde ficar e o que ver',
    itens: [
      i('Quarto do jardim', 'Duas pessoas, porta para o quintal e rede na varanda.'),
      i('Chalé da encosta', 'Quatro pessoas, cozinha pequena e vista para o vale.'),
      i('Caminhada da manhã', 'Trilha leve com guia local, três horas.'),
      i('Mesa do café', 'Frutas, pão e queijo da vizinhança.'),
    ],
    processo: [
      i('Escolha as datas', 'Diga quantas pessoas e quantas noites.'),
      i('Confirme', 'Receba disponibilidade e regras.'),
      i('Chegue', 'Instruções de caminho na véspera.'),
    ],
    perguntas: [
      i('Há acesso sem escadas?', 'Informe aqui, com precisão, quais espaços são acessíveis.'),
      i('Aceitam animais?', 'Responda com a regra verdadeira da casa.'),
    ],
  },
  outro: {
    nome: 'Outro',
    oferta: 'Uma solução clara para quem precisa resolver isto hoje',
    matizes: [205, 35, 150, 290],
    motivos: ['fios', 'blocos', 'arcos'],
    partidos: ['faixa', 'indice', 'balcao'],
    ofertasTitulo: 'O que oferecemos',
    itens: [
      i('Primeira oferta', 'Explique em uma frase o que a pessoa recebe.'),
      i('Segunda oferta', 'Diga para quem ela serve e quando usar.'),
      i('Terceira oferta', 'Mostre a diferença em relação às anteriores.'),
    ],
    processo: [
      i('Conte o que precisa', 'Uma mensagem curta basta.'),
      i('Receba a resposta', 'Com prazo e próximos passos.'),
      i('Siga em frente', 'Confirme quando fizer sentido.'),
    ],
    perguntas: [
      i('Como começo?', 'Use o formulário de contato e descreva sua necessidade.'),
      i('Quanto tempo leva?', 'Responda com um prazo verdadeiro.'),
    ],
  },
};

interface TextosAcao {
  botao: string;
  titulo: string;
  texto: string;
  envio: string;
}

export const ACAO: Record<Objetivo, TextosAcao> = {
  vender: {
    botao: 'Fazer um pedido',
    titulo: 'Faça seu pedido',
    texto: 'Diga o que você quer e como prefere receber.',
    envio: 'Enviar pedido',
  },
  contato: {
    botao: 'Entrar em contato',
    titulo: 'Fale com a gente',
    texto: 'Conte o que você precisa em poucas linhas.',
    envio: 'Enviar mensagem',
  },
  agendar: {
    botao: 'Pedir um horário',
    titulo: 'Peça um horário',
    texto: 'Informe o melhor dia e período para você.',
    envio: 'Pedir horário',
  },
  informar: {
    botao: 'Tirar uma dúvida',
    titulo: 'Ficou com dúvida?',
    texto: 'Escreva sua pergunta com as suas palavras.',
    envio: 'Enviar pergunta',
  },
  portfolio: {
    botao: 'Propor um trabalho',
    titulo: 'Vamos conversar',
    texto: 'Conte a ideia, o lugar e a data.',
    envio: 'Enviar mensagem',
  },
  inscrever: {
    botao: 'Quero participar',
    titulo: 'Faça sua inscrição',
    texto: 'Deixe seu nome e diga o que interessa a você.',
    envio: 'Enviar inscrição',
  },
};
