interface TipoAlimentacao {
  uuid: string;
  nome: string;
}

export interface PeriodoAlteracaoCardapio {
  uuid: string;
  nome: string;
  maximo_alunos?: number;
  tipos_alimentacao?: Array<TipoAlimentacao>;
}

interface SubstituicaoAlteracaoCardapio extends PeriodoAlteracaoCardapio {
  check?: boolean;
  tipos_alimentacao_de?: string | Array<string>;
  tipos_alimentacao_para?: string;
  qtd_alunos?: string | number;
}

export interface ValoresAlteracaoCardapio {
  uuid?: string;
  id_externo?: string;
  status?: string;
  motivo?: string;
  alterar_dia?: string;
  data_inicial?: string;
  data_final?: string;
  substituicoes?: Array<SubstituicaoAlteracaoCardapio>;
}
