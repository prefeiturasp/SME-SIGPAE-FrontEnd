export interface TipoAlimentacaoInterface {
  nome: string;
  uuid: string;
  posicao: number;
}

export interface DadosHorarioAlimentacaoInterface {
  uuid?: string | null;
  periodo_escolar: string;
  tipo_alimentacao: string | null;
  alimentacao_lancamento_especial?: string | null;
  hora_inicial: string;
  hora_final: string;
}

export interface VinculoHorariosAlimentacaoEnvioInterface {
  em_edicao?: boolean;
  horarios_alimentacao: DadosHorarioAlimentacaoInterface[];
}

export interface ConfiguracaoAlimentacaoEspecialInterface {
  nome: string;
  alimentacao_base: string;
}

export interface HorarioAlimentacaoFormularioInterface
  extends DadosHorarioAlimentacaoInterface {
  label: string;
  identificador?: string;
}

export interface VinculoHorariosPeriodoInterface {
  em_edicao?: boolean;
  periodo_escolar: {
    uuid: string;
    nome: string;
  };
  quantidade_alunos: {
    quantidade_alunos_anterior?: number | null;
    quantidade_alunos_atual?: number | null;
  };
  horarios_alimentacao: HorarioAlimentacaoFormularioInterface[];
  horarios_originais?: HorarioAlimentacaoFormularioInterface[];
}
