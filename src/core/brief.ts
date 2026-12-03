import { hexValido } from './cor.ts';
import { SETORES } from './setores.ts';
import type {
  Alerta,
  AnaliseBrief,
  Brief,
  BriefEfetivo,
  ItemSecao,
  Objetivo,
  Pergunta,
  Premissa,
  Setor,
} from './tipos.ts';

export function briefVazio(): Brief {
  return {
    nome: '',
    oferta: '',
    objetivo: '',
    setor: '',
    publico: '',
    conteudo: '',
    contato: '',
    corMarca: '',
    notasMarca: '',
    tom: { serio_leve: 0, discreto_ousado: 0, classico_atual: 0 },
    referencias: [],
    restricoes: { leituraReforcada: false, semMovimento: false, paginaUnica: false, tecnicas: '' },
    metrica: '',
  };
}

export const OBJETIVOS: Record<Objetivo, string> = {
  vender: 'Vender produtos ou serviços',
  contato: 'Receber pedidos de contato',
  agendar: 'Receber agendamentos',
  informar: 'Informar e orientar',
  portfolio: 'Mostrar trabalhos',
  inscrever: 'Receber inscrições',
};

export const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const PISTAS_SETOR: [Setor, RegExp][] = [
  [
    'alimentacao',
    /\b(padaria|pao|paes|restaurante|cafe|cafeteria|confeitaria|bolos?|doces?|lanch|pizza|comida|bar|buffet|marmita)\b/,
  ],
  ['saude', /\b(clinica|saude|medic|dentist|odonto|psicolog|fisioterap|nutri|terapi|veterin|hospital)/],
  ['educacao', /\b(escola|cursos?\b|aulas?\b|professor|educa|ensino|faculdade|aprend|treinamento|idiomas)/],
  [
    'profissional',
    /\b(advocacia|advogad|contab|consultor|arquitet|engenhar|escritorio|imobili|seguros\b|reforma|eletricista|oficina)/,
  ],
  ['tecnologia', /\b(software|app\b|aplicativo|sistema|startup|tecnologia|api\b|saas|plataforma|internet|wi-?fi)/],
  ['comunidade', /\b(ong\b|associacao|comunidade|igreja|projeto social|voluntari|doac|coletivo|instituto)/],
  ['hospedagem', /\b(hotel|pousada|hosped|turismo|viage|passeio|chale|camping)/],
  ['cultura', /\b(music|banda\b|teatro|museu|galeria|fotograf|cinema|arte\b|livro|editora|festival|ilustra|designer)/],
  ['loja', /\b(loja|produtos?\b|roupa|moda\b|artesan|brecho|joia|move(l|is)\b|vend(a|e|o|emos)\b|e-commerce|cosmetic)/],
];

const PISTAS_OBJETIVO: [Objetivo, RegExp][] = [
  ['agendar', /\b(agend|marcar|consulta|reserv)/],
  ['inscrever', /\b(inscri|matricul|lista de espera|newsletter|voluntari|doac)/],
  ['portfolio', /\b(portfolio|meus trabalhos|galeria)/],
  ['vender', /\b(vend|loja|compra|encomend|pedido)/],
  ['informar', /\b(informa|orienta|noticia|documenta|explica)/],
];

const OBJETIVO_POR_SETOR: Record<Setor, Objetivo> = {
  alimentacao: 'contato',
  saude: 'agendar',
  educacao: 'inscrever',
  profissional: 'contato',
  loja: 'vender',
  cultura: 'portfolio',
  tecnologia: 'contato',
  comunidade: 'inscrever',
  hospedagem: 'agendar',
  outro: 'contato',
};

function achar<T>(texto: string, pistas: [T, RegExp][]): T | undefined {
  const t = semAcento(texto);
  return pistas.find(([, r]) => r.test(t))?.[0];
}

/** Lê uma oferta por linha: "Nome — descrição — preço". Só o nome é obrigatório. */
export function lerItens(texto: string): ItemSecao[] {
  return texto
    .split('\n')
    .map((l) => l.trim().replace(/^[-*•]\s*/, ''))
    .filter(Boolean)
    .slice(0, 12)
    .map((linha) => {
      const partes = linha.split(/\s*[—|]\s*|\s+[–-]\s+/).filter(Boolean);
      const item: ItemSecao = { titulo: partes[0] ?? linha, texto: '' };
      const resto = partes.slice(1);
      const ultimo = resto.at(-1);
      if (ultimo && /^(r\$|\$|a partir|gr[aá]tis|sob consulta)|^\d+,\d{2}$/i.test(ultimo)) {
        item.preco = ultimo;
        resto.pop();
      }
      item.texto = resto.join('. ');
      return item;
    });
}

/** Números e superlativos sem fonte não podem virar texto do site. */
export const AFIRMACAO =
  /\d+\s?(x|vezes)\s(melhor|mais|superior)|\bn[uº°o.]{1,2} ?1\b|\bnumero (1|um)\b|\bo melhor\b|\ba melhor\b|\blider (de|do) mercado|\d+ ?% d[oae]s? /;

export const temAfirmacao = (texto: string) => AFIRMACAO.test(semAcento(texto));

function acharAlertas(b: Brief): Alerta[] {
  const alertas: Alerta[] = [];
  const tudo = semAcento([b.oferta, b.publico, b.notasMarca, b.restricoes.tecnicas, b.conteudo].join(' \n '));
  const refs = semAcento(b.referencias.map((r) => `${r.nome} ${r.gosto}`).join(' \n '));
  const contradiz = (texto: string, sugestao: string) => alertas.push({ tipo: 'contradicao', texto, sugestao });
  const ousadia = b.tom.discreto_ousado >= 1 || /ousad|chamativ|impactante|exagerad/.test(tudo);

  if (/minimalist|discret|sobri[oa]/.test(tudo) && ousadia)
    contradiz(
      'O briefing pede algo discreto e também ousado.',
      'Escolha onde ousar. Uma saída: letra forte com poucas cores.',
    );
  if (/tradicional|classic|antig/.test(tudo) && (b.tom.classico_atual >= 2 || /futurist|vanguarda/.test(tudo)))
    contradiz('O briefing pede tradição e aparência futurista.', 'Decida o que o visitante deve sentir primeiro.');
  if (b.restricoes.semMovimento && /animac|animad|parallax|video de fundo/.test(tudo + refs))
    contradiz('O briefing pede animação, mas “sem movimento” está marcado.', 'O protótipo seguirá “sem movimento”.');
  if (b.restricoes.paginaUnica && lerItens(b.conteudo).length > 6)
    contradiz('São mais de 6 ofertas para uma página só.', 'Agrupe as ofertas ou desmarque “página única”.');
  if (/(letra|fonte|texto)s? (bem )?pequen/.test(tudo) && b.restricoes.leituraReforcada)
    contradiz('O briefing pede letras pequenas e leitura reforçada.', 'A leitura reforçada terá prioridade.');
  if (/barat|preco (baixo|popular)|economic/.test(tudo) && /luxo|exclusiv|alto padrao|premium/.test(tudo))
    contradiz('O briefing fala em preço baixo e em luxo.', 'Escolha um dos dois como argumento principal.');

  const copia = `${refs} ${tudo}`.replace(/\b(sem|nao|nunca) (copiar|clonar|replicar)/g, '');
  if (/\b(copi(a|ar|e)\b|identic|clon(e|ar)\b|replicar|mesmo layout|igual (ao|a|o)\b|igualzinho)/.test(copia))
    alertas.push({
      tipo: 'copia',
      texto: 'Há um pedido para copiar uma referência.',
      sugestao:
        'A referência entra só como intenção: clima, ritmo, clareza. Layout, textos, marca e imagens não são copiados.',
    });
  if (temAfirmacao(tudo))
    alertas.push({
      tipo: 'afirmacao',
      texto: 'Há uma afirmação de superioridade ou um número sem fonte.',
      sugestao:
        'O trecho não entra no protótipo. Traga a medição (método, data, amostra) ou troque por um fato que dê para conferir.',
    });
  if (
    /supabase|firebase|login real|banco de dados|google analytics|api key|chave d[ae] api|\bcpfs?\b|cartao de credito|prontuario|dados reais/.test(
      tudo,
    )
  )
    alertas.push({
      tipo: 'dados',
      texto: 'O briefing cita dados reais ou um serviço externo.',
      sugestao:
        'O protótipo usa dados de exemplo e não se conecta a nada. Integrações ficam para depois, com autorização.',
    });
  if (
    /(foto|imagem|imagens|icone|logo|fonte)s? (do|da|no|de) (google|pinterest|internet|concorrente)|peguei (da|na) internet/.test(
      tudo + refs,
    )
  )
    alertas.push({
      tipo: 'ativo',
      texto: 'Há um material sem licença clara.',
      sugestao: 'O protótipo usa desenhos originais no lugar. Confirme a licença ou encomende o material.',
    });
  return alertas;
}

export function analisarBrief(b: Brief): AnaliseBrief {
  const premissas: Premissa[] = [];
  const texto = `${b.nome} ${b.oferta} ${b.conteudo} ${b.publico}`;
  const efetivo = structuredClone(b) as BriefEfetivo;
  const assumir = (campo: keyof Brief, valor: string, motivo: string) => premissas.push({ campo, valor, motivo });

  if (!b.nome.trim()) {
    efetivo.nome = 'Nome do projeto';
    assumir('nome', efetivo.nome, 'Nenhum nome foi informado.');
  }
  if (!b.setor) {
    const s = achar(texto, PISTAS_SETOR);
    efetivo.setor = s ?? 'outro';
    assumir(
      'setor',
      SETORES[efetivo.setor].nome,
      s ? 'Deduzido das palavras do briefing.' : 'Não há pista suficiente.',
    );
  }
  if (!b.objetivo) {
    const o = achar(`${b.oferta} ${b.metrica}`, PISTAS_OBJETIVO);
    efetivo.objetivo = o ?? OBJETIVO_POR_SETOR[efetivo.setor];
    assumir('objetivo', OBJETIVOS[efetivo.objetivo], o ? 'Deduzido das palavras do briefing.' : 'Palpite pelo setor.');
  }
  if (!b.oferta.trim() || temAfirmacao(b.oferta)) {
    efetivo.oferta = SETORES[efetivo.setor].oferta;
    assumir(
      'oferta',
      efetivo.oferta,
      b.oferta.trim() ? 'O texto informado tem afirmação sem fonte.' : 'Texto de exemplo do setor.',
    );
  }
  if (!b.publico.trim()) {
    efetivo.publico = 'Pessoas que ainda não conhecem o projeto e chegam pelo celular';
    assumir('publico', efetivo.publico, 'Escolha segura: explica mais e prioriza a tela pequena.');
  }
  if (!lerItens(b.conteudo).length) {
    const nomes = SETORES[efetivo.setor].itens.map((x) => x.titulo).join(', ');
    assumir('conteudo', nomes, 'Conteúdo de exemplo, marcado no protótipo.');
  }
  if (b.corMarca && !hexValido(b.corMarca)) {
    efetivo.corMarca = '';
    assumir('corMarca', 'Cor sugerida pelo setor', `“${b.corMarca}” não está no formato #RRGGBB.`);
  } else if (!b.corMarca) {
    assumir('corMarca', 'Cor sugerida pelo setor', 'Nenhuma cor de marca foi informada.');
  }
  if (!b.metrica.trim())
    assumir('metrica', 'Número de pessoas que concluem a ação principal', 'Medida direta do objetivo.');

  const candidatas: (Pergunta & { falta: boolean })[] = [
    {
      campo: 'oferta',
      texto: 'O que a pessoa encontra ou contrata aqui?',
      porque: 'Define o título e o conteúdo principal.',
      falta: !b.oferta.trim(),
    },
    {
      campo: 'objetivo',
      texto: 'Qual ação o visitante precisa concluir?',
      porque: 'Define o botão principal e a ordem da página.',
      falta: !b.objetivo,
    },
    {
      campo: 'publico',
      texto: 'Quem chega ao site, e com qual dúvida?',
      porque: 'Muda a linguagem e o estilo recomendado.',
      falta: !b.publico.trim(),
    },
    {
      campo: 'conteudo',
      texto: 'Quais são as 3 a 6 ofertas principais?',
      porque: 'Troca o conteúdo de exemplo pelo verdadeiro.',
      falta: !lerItens(b.conteudo).length,
    },
  ];
  const perguntas = candidatas
    .filter((p) => p.falta)
    .slice(0, 3)
    .map(({ campo, texto: t, porque }) => ({ campo, texto: t, porque }));

  const materiais: string[] = [];
  if (!b.contato.trim()) materiais.push('Contato verdadeiro (telefone, e-mail ou endereço)');
  if (!b.corMarca) materiais.push('Cor ou manual da marca, se existir');
  if (!lerItens(b.conteudo).length) materiais.push('Lista de ofertas, com preço se for público');
  materiais.push('Fotos próprias ou com licença comprovada', 'Logotipo em SVG, com autorização de uso');
  if (efetivo.setor === 'saude') materiais.push('Registro profissional e textos revisados pelo responsável');
  materiais.push('Política de privacidade, se o formulário for usado de verdade');

  const campos = [b.nome, b.oferta, b.objetivo, b.setor, b.publico, b.conteudo, b.contato, b.metrica];
  const completo = Math.round((campos.filter((c) => c.trim()).length / campos.length) * 100);
  return { premissas, perguntas, alertas: acharAlertas(b), materiais, completo, efetivo };
}
