import type {
  DadosHorarioAlimentacaoInterface,
  VinculoHorariosAlimentacaoEnvioInterface,
} from "src/interfaces/cardapio.interface";

export const montarDadosHorarios = (
  vinculos: VinculoHorariosAlimentacaoEnvioInterface[],
): DadosHorarioAlimentacaoInterface[] =>
  vinculos.flatMap((vinculo) =>
    vinculo.horarios_alimentacao
      .filter((horario) => !horario.uuid || vinculo.em_edicao)
      .map((horario) => ({
        periodo_escolar: horario.periodo_escolar,
        tipo_alimentacao: horario.tipo_alimentacao,
        alimentacao_lancamento_especial:
          horario.alimentacao_lancamento_especial ?? null,
        hora_inicial: horario.hora_inicial,
        hora_final: horario.hora_final,
      })),
  );
