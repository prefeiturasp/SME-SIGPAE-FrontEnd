import "@testing-library/jest-dom";
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { MeusDadosContext } from "src/context/MeusDadosContext";
import { mockGetTipoAlimentacao } from "src/mocks/cadastroTipoAlimentacao.service/mockGetTipoAlimentacao";
import { mockCategoriasMedicao } from "src/mocks/medicaoInicial/PeriodoLancamentoMedicaoInicial/categoriasMedicao";
import { mockDiasCalendarioEMEFJaneiro2026 } from "src/mocks/medicaoInicial/PeriodoLancamentoMedicaoInicial/EMEF/Janeiro2026/diasCalendario";
import { mockLogQuantidadeDietasAutorizadasEMEFJaneiro2026 } from "src/mocks/medicaoInicial/PeriodoLancamentoMedicaoInicial/EMEF/Janeiro2026/logQuantidadeDietasAutorizadas";
import { mockMatriculadosNoMesEMEFJaneiro2026 } from "src/mocks/medicaoInicial/PeriodoLancamentoMedicaoInicial/EMEF/Janeiro2026/matriculadosNoMes";
import { mockPermissaoLancamentosEspeciaisEMEFJaneiro2026 } from "src/mocks/medicaoInicial/PeriodoLancamentoMedicaoInicial/EMEF/Janeiro2026/permissaoLancamentosEspeciais";
import { mockStateMANHAEMEFJaneiro2026 } from "src/mocks/medicaoInicial/PeriodoLancamentoMedicaoInicial/EMEF/Janeiro2026/stateMANHA";
import { mockValoresMedicaoEMEFJaneiro2026 } from "src/mocks/medicaoInicial/PeriodoLancamentoMedicaoInicial/EMEF/Janeiro2026/valoresMedicao";
import { mockMeusDadosEscolaEMEFPericles } from "src/mocks/meusDados/escolaEMEFPericles";
import { mockVinculosTipoAlimentacaoPeriodoEscolarEMEF } from "src/mocks/services/cadastroTipoAlimentacao.service/EMEF/vinculosTipoAlimentacaoPeriodoEscolar";
import { PeriodoLancamentoMedicaoInicialPage } from "src/pages/LancamentoMedicaoInicial/PeriodoLancamentoMedicaoInicialPage";
import mock from "src/services/_mock";

const montarStateMedicaoDividida = (nomeFantasia, inicio, fim) => ({
  ...mockStateMANHAEMEFJaneiro2026,
  solicitacaoMedicaoInicial: {
    ...mockStateMANHAEMEFJaneiro2026.solicitacaoMedicaoInicial,
    mes: "01",
    ano: "2026",
    eh_medicao_dividida: true,
    terceirizada_responsavel: { uuid: "t-1", nome_fantasia: nomeFantasia },
    data_inicio_apontamento: inicio,
    data_fim_apontamento: fim,
  },
});

describe("Lançamento EMEF - Medição dividida por transferência de lote - bloqueio de dias", () => {
  const escolaUuid =
    mockMeusDadosEscolaEMEFPericles.vinculo_atual.instituicao.uuid;

  beforeEach(() => {
    mock.onGet("/dias-letivos/calendario/").reply(200, []);
    mock.onGet("/dias-suspensao-atividades/lista-dias/").reply(200, []);
    mock
      .onGet("/usuarios/meus-dados/")
      .reply(200, mockMeusDadosEscolaEMEFPericles);
    mock
      .onGet(
        `/vinculos-tipo-alimentacao-u-e-periodo-escolar/escola/${escolaUuid}/`,
      )
      .reply(200, mockVinculosTipoAlimentacaoPeriodoEscolarEMEF);
    mock
      .onGet("/medicao-inicial/dias-sobremesa-doce/lista-dias/")
      .reply(200, []);
    mock.onGet("/tipos-alimentacao/").reply(200, mockGetTipoAlimentacao);
    mock
      .onGet("/escola-solicitacoes/inclusoes-autorizadas/")
      .reply(200, { results: [] });
    mock
      .onGet("/medicao-inicial/categorias-medicao/")
      .reply(200, mockCategoriasMedicao);
    mock
      .onGet("/log-quantidade-dietas-autorizadas/")
      .reply(200, mockLogQuantidadeDietasAutorizadasEMEFJaneiro2026);
    mock
      .onGet("/medicao-inicial/valores-medicao/")
      .reply(200, mockValoresMedicaoEMEFJaneiro2026);
    mock.onGet("/medicao-inicial/dias-para-corrigir/").reply(200, []);
    mock
      .onGet("/dias-calendario/")
      .reply(200, mockDiasCalendarioEMEFJaneiro2026);
    mock
      .onGet("/matriculados-no-mes/")
      .reply(200, mockMatriculadosNoMesEMEFJaneiro2026);
    mock
      .onGet("/escola-solicitacoes/suspensoes-autorizadas/")
      .reply(200, { results: [] });
    mock
      .onGet("/escola-solicitacoes/alteracoes-alimentacao-autorizadas/")
      .reply(200, { results: [] });
    mock
      .onGet(
        "/medicao-inicial/permissao-lancamentos-especiais/permissoes-lancamentos-especiais-mes-ano-por-periodo/",
      )
      .reply(200, mockPermissaoLancamentosEspeciaisEMEFJaneiro2026);
    mock
      .onGet("/medicao-inicial/medicao/feriados-no-mes/")
      .reply(200, { results: ["01", "25"] });

    window.history.pushState(
      {},
      "",
      `?uuid=a2eed560-2255-4067-a803-4ad6b9f1d26a&ehGrupoSolicitacoesDeAlimentacao=false&ehGrupoETEC=false&ehPeriodoEspecifico=false`,
    );
  });

  const renderizar = async (state) => {
    await act(async () => {
      render(
        <MemoryRouter
          initialEntries={[{ pathname: "/", state }]}
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <MeusDadosContext.Provider
            value={{
              meusDados: mockMeusDadosEscolaEMEFPericles,
              setMeusDados: jest.fn(),
            }}
          >
            <PeriodoLancamentoMedicaoInicialPage />
          </MeusDadosContext.Provider>
        </MemoryRouter>,
      );
    });
  };

  it("controle: em medição normal o dia 02 fica liberado", async () => {
    await renderizar(mockStateMANHAEMEFJaneiro2026);

    expect(screen.getByTestId("frequencia__dia_02__categoria_3")).toBeEnabled();
  });

  it("Empresa Y (a partir de 03/01): bloqueia o dia 02, anterior ao início do atendimento", async () => {
    await renderizar(
      montarStateMedicaoDividida("EMPRESA Y", "03/01/2026", "31/01/2026"),
    );

    expect(screen.getByTestId("input-mes-lancamento")).toHaveAttribute(
      "value",
      "Janeiro / 2026 (EMPRESA Y)",
    );
    expect(
      screen.getByTestId("frequencia__dia_02__categoria_1"),
    ).toBeDisabled();
    expect(
      screen.getByTestId("frequencia__dia_02__categoria_3"),
    ).toBeDisabled();
  });

  it("Empresa X (até 02/01): mantém o dia 02 liberado", async () => {
    await renderizar(
      montarStateMedicaoDividida("EMPRESA X", "01/01/2026", "02/01/2026"),
    );

    expect(screen.getByTestId("frequencia__dia_02__categoria_3")).toBeEnabled();
  });
});
