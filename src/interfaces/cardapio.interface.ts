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
  horarios_alimentacao: DadosHorarioAlimentacaoInterface[];
}

export interface ConfiguracaoAlimentacaoEspecialInterface {
  nome: string;
  alimentacao_base: string;
}
