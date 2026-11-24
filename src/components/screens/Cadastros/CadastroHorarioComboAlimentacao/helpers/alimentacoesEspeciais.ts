interface PermissoesDoPeriodo {
  alimentacoes_lancamentos_especiais: {
    nome: string;
    name: string;
  }[];
  permissoes_por_dia: {
    dia: string;
    alimentacoes: string[];
  }[];
}

const ALIMENTACOES_ESPECIAIS: Record<
  string,
  { nome: string; alimentacao_base: string }
> = {
  "2_refeicao_1_oferta": {
    nome: "2ª Refeição",
    alimentacao_base: "Refeição",
  },
  "2_sobremesa_1_oferta": {
    nome: "2ª Sobremesa",
    alimentacao_base: "Sobremesa",
  },
};

export const montarHorariosEspeciais = (
  permissoes: PermissoesDoPeriodo,
  uuidEscola: string,
  uuidPeriodo: string,
  dataReferencia: Date,
  alimentacoesCadastradas?: { uuid: string; nome: string }[],
) => {
  const dia = String(dataReferencia.getDate()).padStart(2, "0");
  const alimentacoesHabilitadas = permissoes.permissoes_por_dia
    .filter((permissao) => permissao.dia === dia)
    .flatMap((permissao) => permissao.alimentacoes);

  return permissoes.alimentacoes_lancamentos_especiais
    .filter(
      (alimentacao) =>
        ALIMENTACOES_ESPECIAIS[alimentacao.name] &&
        alimentacoesHabilitadas.includes(alimentacao.name),
    )
    .map((alimentacao) => {
      const configuracao = ALIMENTACOES_ESPECIAIS[alimentacao.name];
      const alimentacaoCadastrada = alimentacoesCadastradas?.find(
        (cadastrada) => cadastrada.nome === alimentacao.nome,
      );
      if (alimentacoesCadastradas && !alimentacaoCadastrada) {
        throw new Error("Alimentação especial não encontrada no cadastro.");
      }

      return {
        uuid: null,
        tipo_alimentacao: null,
        alimentacao_lancamento_especial: alimentacaoCadastrada?.uuid ?? null,
        identificador: alimentacao.name,
        eh_lancamento_especial: true,
        alimentacao_base: configuracao.alimentacao_base,
        escola: uuidEscola,
        periodo_escolar: uuidPeriodo,
        hora_inicial: "00:00",
        hora_final: "00:00",
        label: configuracao.nome,
      };
    });
};
