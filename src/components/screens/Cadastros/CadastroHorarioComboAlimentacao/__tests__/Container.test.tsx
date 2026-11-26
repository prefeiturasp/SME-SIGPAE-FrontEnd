import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import * as configuracao from "src/constants/config";
import { meusDados } from "src/services/perfil.service";
import {
  getHorariosCombosPorEscola,
  getVinculosTipoAlimentacaoPorEscola,
} from "src/services/cadastroTipoAlimentacao.service";
import { getQuantidaDeAlunosPorPeriodoEEscola } from "src/services/escola.service";
import { getPermissoesLancamentosEspeciaisMesAnoPorPeriodo } from "src/services/medicaoInicial/permissaoLancamentosEspeciais.service";
import { getAlimentacoesLancamentosEspeciais } from "src/services/medicaoInicial/periodoLancamentoMedicao.service";
import Container from "../Container";

jest.mock("src/constants/config", () => ({
  __esModule: true,
  ENVIRONMENT: "development",
}));

jest.mock("src/services/perfil.service", () => ({
  meusDados: jest.fn(),
}));

jest.mock("src/services/cadastroTipoAlimentacao.service", () => ({
  getHorariosCombosPorEscola: jest.fn(),
  getVinculosTipoAlimentacaoPorEscola: jest.fn(),
}));

jest.mock("src/services/escola.service", () => ({
  getQuantidaDeAlunosPorPeriodoEEscola: jest.fn(),
}));

jest.mock(
  "src/services/medicaoInicial/permissaoLancamentosEspeciais.service",
  () => ({
    getPermissoesLancamentosEspeciaisMesAnoPorPeriodo: jest.fn(),
  }),
);

jest.mock(
  "src/services/medicaoInicial/periodoLancamentoMedicao.service",
  () => ({
    getAlimentacoesLancamentosEspeciais: jest.fn(),
  }),
);

jest.mock("..", () => ({
  __esModule: true,
  default: function TelaAntiga({ vinculosDeHorarios }) {
    return (
      <div
        data-testid="tela-antiga"
        data-carregada={vinculosDeHorarios !== null}
      />
    );
  },
}));

jest.mock("../index_development", () => ({
  __esModule: true,
  default: function TelaNova({ vinculosDeHorarios }) {
    return (
      <div
        data-testid="tela-nova"
        data-carregada={vinculosDeHorarios !== null}
      />
    );
  },
}));

const UUID_ESCOLA = "2b6d919f-976d-47e3-a269-a0eafbb89224";
const UUID_PERIODO = "709b828e-5f65-4e34-ad88-6ebdfe060d88";
const UUID_ALIMENTACAO = "5436c645-1f7e-42f5-a543-31cb006f6137";
const UUID_VINCULO = "abfc1df0-cb49-41f2-a015-644f33dbb181";
const UUID_QUANTIDADE = "6930dbba-eb54-40c4-a6e2-13a7b9313550";

describe("Container de horários de alimentação - feature flag", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(meusDados).mockResolvedValue({
      vinculo_atual: {
        instituicao: {
          uuid: UUID_ESCOLA,
          tipo_unidade_escolar: "ESCOLA MUNICIPAL DE ENSINO FUNDAMENTAL",
          tipo_unidade_escolar_iniciais: "EMEF",
        },
      },
    });
    jest.mocked(getHorariosCombosPorEscola).mockResolvedValue({ results: [] });
    jest.mocked(getAlimentacoesLancamentosEspeciais).mockResolvedValue({
      status: 200,
      data: [],
    });
    jest.mocked(getVinculosTipoAlimentacaoPorEscola).mockResolvedValue({
      status: 200,
      data: {
        results: [
          {
            uuid: UUID_VINCULO,
            periodo_escolar: { uuid: UUID_PERIODO, nome: "MANHA" },
            tipos_alimentacao: [{ uuid: UUID_ALIMENTACAO, nome: "Lanche" }],
          },
        ],
      },
    });
    jest.mocked(getQuantidaDeAlunosPorPeriodoEEscola).mockResolvedValue({
      status: 200,
      data: {
        results: [
          {
            uuid: UUID_QUANTIDADE,
            escola: { uuid: UUID_ESCOLA },
            periodo_escolar: { uuid: UUID_PERIODO, nome: "MANHA" },
            quantidade_alunos: 180,
          },
        ],
      },
    });
    jest
      .mocked(getPermissoesLancamentosEspeciaisMesAnoPorPeriodo)
      .mockResolvedValue({
        status: 200,
        data: {
          results: {
            alimentacoes_lancamentos_especiais: [],
            permissoes_por_dia: [],
          },
        },
      });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("mantém a tela antiga em produção sem consultar permissões especiais", async () => {
    jest.replaceProperty(configuracao, "ENVIRONMENT", "production");

    render(<Container />);

    await waitFor(() => {
      expect(screen.getByTestId("tela-antiga")).toHaveAttribute(
        "data-carregada",
        "true",
      );
    });

    expect(screen.queryByTestId("tela-nova")).not.toBeInTheDocument();
    expect(getHorariosCombosPorEscola).toHaveBeenCalledWith(UUID_ESCOLA, false);
    expect(getAlimentacoesLancamentosEspeciais).not.toHaveBeenCalled();
    expect(getVinculosTipoAlimentacaoPorEscola).toHaveBeenCalledWith(
      UUID_ESCOLA,
      null,
    );
    expect(
      getPermissoesLancamentosEspeciaisMesAnoPorPeriodo,
    ).not.toHaveBeenCalled();
  });

  it.each(["development", "homolog", "test"])(
    "habilita a tela nova e as consultas de períodos atuais e permissões em %s",
    async (ambiente) => {
      jest.replaceProperty(configuracao, "ENVIRONMENT", ambiente);

      render(<Container />);

      await waitFor(() => {
        expect(screen.getByTestId("tela-nova")).toHaveAttribute(
          "data-carregada",
          "true",
        );
      });

      expect(screen.queryByTestId("tela-antiga")).not.toBeInTheDocument();
      expect(getHorariosCombosPorEscola).toHaveBeenCalledWith(
        UUID_ESCOLA,
        true,
      );
      expect(getAlimentacoesLancamentosEspeciais).toHaveBeenCalledTimes(1);
      expect(getVinculosTipoAlimentacaoPorEscola).toHaveBeenCalledWith(
        UUID_ESCOLA,
        { pega_atualmente: true },
      );
      expect(
        getPermissoesLancamentosEspeciaisMesAnoPorPeriodo,
      ).toHaveBeenCalledTimes(1);
      expect(
        getPermissoesLancamentosEspeciaisMesAnoPorPeriodo,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          escola_uuid: UUID_ESCOLA,
          nome_periodo_escolar: "MANHA",
        }),
      );
    },
  );
});
