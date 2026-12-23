import "@testing-library/jest-dom";
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { PERFIL, TIPO_PERFIL, TIPO_SERVICO } from "src/constants/shared";
import { localStorageMock } from "src/mocks/localStorageMock";
import { mockStateConferenciaLancamentosSemLancamentosEMEFJunho2025 } from "src/mocks/medicaoInicial/ConferenciaDeLancamentos/states/stateConferenciaLancamentosSemLancamentosEMEFJunho2025";
import { mockDiasCalendarioEMEFMaio2025 } from "src/mocks/medicaoInicial/PeriodoLancamentoMedicaoInicial/EMEF/Maio2025/diasCalendario";
import { mockMeusDadosCogestor } from "src/mocks/meusDados/cogestor";
import { mockVinculosTipoAlimentacaoPeriodoEscolarEMEF } from "src/mocks/services/cadastroTipoAlimentacao.service/EMEF/vinculosTipoAlimentacaoPeriodoEscolar";
import { mockPeriodosGruposMedicaoSemLancamentoEMEFJunho2025 } from "src/mocks/services/medicaoInicial/solicitacaoMedicaoinicial.service/EMEF/Junho2025/periodosGruposMedicaoSemLancamento";
import { mockSolicitacaoMedicaoInicialSemLancamentoEMEFJunho2025 } from "src/mocks/services/medicaoInicial/solicitacaoMedicaoinicial.service/EMEF/Junho2025/solicitacaoMedicaoInicialSemLancamento";
import { ConferenciaDosLancamentosPage } from "src/pages/LancamentoMedicaoInicial/ConferenciaDosLancamentosPage";
import mock from "src/services/_mock";

const USUARIO_DRE = {
  tipo_perfil: TIPO_PERFIL.DIRETORIA_REGIONAL,
  perfil: PERFIL.COGESTOR_DRE,
  tipo_servico: "",
};

const renderizaConferencia = async (solicitacao, usuario = USUARIO_DRE) => {
  mock.onGet("/usuarios/meus-dados/").reply(200, mockMeusDadosCogestor);
  mock
    .onGet(
      "/medicao-inicial/solicitacao-medicao-inicial/periodos-grupos-medicao/",
    )
    .reply(200, mockPeriodosGruposMedicaoSemLancamentoEMEFJunho2025);
  mock
    .onGet(`/medicao-inicial/solicitacao-medicao-inicial/${solicitacao.uuid}/`)
    .reply(200, solicitacao);
  mock.onGet("/medicao-inicial/medicao/feriados-no-mes-com-nome/").reply(200, {
    results: [
      {
        dia: "19",
        feriado: "Corpus Christi",
      },
    ],
  });
  mock.onGet("/dias-calendario/").reply(200, mockDiasCalendarioEMEFMaio2025);
  mock.onGet("/medicao-inicial/dias-sobremesa-doce/lista-dias/").reply(200, []);
  mock
    .onGet(
      `/vinculos-tipo-alimentacao-u-e-periodo-escolar/escola/${solicitacao.escola_uuid}/`,
    )
    .reply(200, mockVinculosTipoAlimentacaoPeriodoEscolarEMEF);
  mock
    .onGet(
      "/vinculos-tipo-alimentacao-u-e-periodo-escolar/vinculos-inclusoes-evento-especifico-autorizadas/",
    )
    .reply(200, []);

  Object.defineProperty(global, "localStorage", { value: localStorageMock });
  Object.entries(usuario).forEach(([chave, valor]) =>
    localStorage.setItem(chave, valor),
  );

  window.history.pushState({}, "", `?uuid=${solicitacao.uuid}`);

  await act(async () => {
    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: "/",
            state: mockStateConferenciaLancamentosSemLancamentosEMEFJunho2025,
          },
        ]}
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <ConferenciaDosLancamentosPage />
      </MemoryRouter>,
    );
  });
};

describe("Teste Conferência de Lançamentos - Usuário DRE - Solicitação sem lançamentos", () => {
  beforeEach(async () => {
    await renderizaConferencia(
      mockSolicitacaoMedicaoInicialSemLancamentoEMEFJunho2025,
    );
  });

  it("Renderiza título da página `Conferência dos Lançamentos`", () => {
    expect(screen.getAllByText("Conferência dos Lançamentos").length).toBe(2);
  });

  it("Renderiza label `Mês do Lançamento`", () => {
    expect(screen.getByText("Mês do Lançamento")).toBeInTheDocument();
  });

  it("Renderiza bloco da justificativa sem lançamentos", () => {
    expect(
      screen.getByText("Unidade sem lançamentos no mês"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Justificativa do envio da medição sem lançamentos:"),
    ).toBeInTheDocument();
    expect(screen.getByText("teste")).toBeInTheDocument();
  });

  it("Renderiza períodos sem lançamentos", () => {
    expect(
      screen.getByText("Acompanhamento do lançamento"),
    ).toBeInTheDocument();

    expect(screen.getByText("MANHA")).toBeInTheDocument();
    expect(screen.getByText("TARDE")).toBeInTheDocument();
    expect(screen.getByText("INTEGRAL")).toBeInTheDocument();

    expect(screen.getAllByText("Sem Lançamentos")).toHaveLength(3);
  });
});

describe("Teste Conferência de Lançamentos - Aviso de contrato da medição dividida", () => {
  const medicaoDividida = (nomeFantasia, inicio, fim) => ({
    ...mockSolicitacaoMedicaoInicialSemLancamentoEMEFJunho2025,
    eh_medicao_dividida: true,
    terceirizada_responsavel: {
      uuid: `t-${nomeFantasia}`,
      nome_fantasia: nomeFantasia,
      numero_contrato: "ABCD1234/2025",
    },
    data_inicio_apontamento: inicio,
    data_fim_apontamento: fim,
  });

  it("exibe o início do contrato na medição da empresa que assumiu o lote", async () => {
    await renderizaConferencia(
      medicaoDividida("EMPRESA Y", "18/06/2025", "30/06/2025"),
    );

    expect(screen.getByTestId("input-mes-lancamento")).toHaveValue(
      "Junho / 2025 (EMPRESA Y)",
    );
    expect(
      screen.getByTestId("aviso-contrato-medicao-dividida"),
    ).toHaveTextContent(
      "Contrato ABCD1234/2025 com a empresa EMPRESA Y foi iniciado dia 18/06/2025.",
    );
  });

  it("exibe o encerramento do contrato na medição da empresa que saiu do lote", async () => {
    await renderizaConferencia(
      medicaoDividida("EMPRESA X", "01/06/2025", "17/06/2025"),
    );

    expect(
      screen.getByTestId("aviso-contrato-medicao-dividida"),
    ).toHaveTextContent(
      "Contrato ABCD1234/2025 com a empresa EMPRESA X foi encerrado dia 17/06/2025.",
    );
  });

  it.each([PERFIL.ADMINISTRADOR_EMPRESA, PERFIL.USUARIO_EMPRESA])(
    "não exibe o aviso nem o nome da empresa para a Terceirizada (%s)",
    async (perfil) => {
      await renderizaConferencia(
        medicaoDividida("EMPRESA Y", "18/06/2025", "30/06/2025"),
        {
          tipo_perfil: TIPO_PERFIL.TERCEIRIZADA,
          perfil,
          tipo_servico: TIPO_SERVICO.TERCEIRIZADA,
        },
      );

      expect(screen.getByTestId("input-mes-lancamento")).toHaveValue(
        "Junho / 2025",
      );
      expect(
        screen.queryByTestId("aviso-contrato-medicao-dividida"),
      ).not.toBeInTheDocument();
    },
  );

  it("não exibe o aviso em medição normal", async () => {
    await renderizaConferencia(
      mockSolicitacaoMedicaoInicialSemLancamentoEMEFJunho2025,
    );

    expect(
      screen.queryByTestId("aviso-contrato-medicao-dividida"),
    ).not.toBeInTheDocument();
  });
});
