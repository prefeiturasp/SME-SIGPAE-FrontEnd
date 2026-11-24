import {
  EscolaComLoteEDREInterface,
  DiretoriaRegionalInterface,
  PeriodoEscolarInterface,
} from "src/interfaces/escola.interface";

export interface AlimentacoesLancamentoEspecialInterface {
  nome: string;
  ativo: boolean;
  uuid: string;
}

export interface PermissaoLancamentosEspeciaisInterface {
  alimentacoes_lancamento_especial: AlimentacoesLancamentoEspecialInterface[];
  alterado_em: string;
  ativo: boolean;
  criado_em: string;
  criado_por: number;
  data_final: string | null;
  data_inicial: string | null;
  diretoria_regional: DiretoriaRegionalInterface;
  escola: EscolaComLoteEDREInterface;
  id: number;
  periodo_escolar: PeriodoEscolarInterface;
  uuid: string;
}

export interface EscolasComPermissoesLancamentosEspeciaisInterface {
  escola: string;
  uuid: string;
}

export interface PermissoesDoPeriodoInterface {
  alimentacoes_lancamentos_especiais: {
    nome: string;
    name: string;
  }[];
  permissoes_por_dia: {
    dia: string;
    alimentacoes: string[];
  }[];
}
