import "@testing-library/jest-dom";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import { MODULO_GESTAO, PERFIL, TIPO_PERFIL } from "src/constants/shared";
import { MeusDadosContext } from "src/context/MeusDadosContext";
import { localStorageMock } from "src/mocks/localStorageMock";
import { mockDiasCalendarioEMEFDezembro2025 } from "src/mocks/medicaoInicial/PeriodoLancamentoMedicaoInicial/EMEF/Dezembro2025/diasCalendario";
import { mockMeusDadosEscolaEMEFPericles } from "src/mocks/meusDados/escolaEMEFPericles";
import { mockVinculosTipoAlimentacaoPeriodoEscolarEMEF } from "src/mocks/services/cadastroTipoAlimentacao.service/EMEF/vinculosTipoAlimentacaoPeriodoEscolar";
import { mockEscolaSimplesEMEF } from "src/mocks/services/escola.service/EMEF/escolaSimples";
import { quantidadesAlimentacaoesLancadasPeriodoGrupoEMEFMaio2025 } from "src/mocks/services/medicaoInicial/solicitacaoMedicaoinicial.service/EMEF/Maio2025/quantidadesAlimentacaoesLancadasPeriodoGrupo";
import { mockSolicitacaoMedicaoInicialEMEFMaio2025 } from "src/mocks/services/solicitacaoMedicaoInicial.service/EMEF/solicitacaoMedicaoInicialMaio2025";
import { mockGetTiposDeContagemAlimentacao } from "src/mocks/services/solicitacaoMedicaoInicial.service/getTiposDeContagemAlimentacao";
import { LancamentoMedicaoInicialPage } from "src/pages/LancamentoMedicaoInicial/LancamentoMedicaoInicialPage";
import mock from "src/services/_mock";

const UUID_EMPRESA_X = "aaaaaaaa-0000-0000-0000-000000000001";
const UUID_EMPRESA_Y = "bbbbbbbb-0000-0000-0000-000000000002";

const montarMedicaoDividida = (uuid, nomeFantasia, inicio, fim) => ({
  ...mockSolicitacaoMedicaoInicialEMEFMaio2025[0],
  uuid,
  mes: "12",
  ano: "2025",
  status: "MEDICAO_EM_ABERTO_PARA_PREENCHIMENTO_UE",
  recreio_nas_ferias: null,
  eh_medicao_dividida: true,
  terceirizada_responsavel: { uuid: `t-${uuid}`, nome_fantasia: nomeFantasia },
  data_inicio_apontamento: inicio,
  data_fim_apontamento: fim,
});

const medicaoEmpresaX = montarMedicaoDividida(
  UUID_EMPRESA_X,
  "EMPRESA X",
  "01/12/2025",
  "10/12/2025",
);
const medicaoEmpresaY = montarMedicaoDividida(
  UUID_EMPRESA_Y,
  "EMPRESA Y",
  "11/12/2025",
  "31/12/2025",
);

const itemLancado = (medicao) => ({
  uuid: medicao.uuid,
  mes: medicao.mes,
  ano: medicao.ano,
  status: medicao.status,
  escola: "EMEF PERICLES EUGENIO DA SILVA RAMOS",
  escola_uuid: medicao.escola_uuid,
  escola_cei_com_inclusao_parcial_autorizada: false,
  recreio_nas_ferias: null,
  eh_medicao_dividida: true,
  terceirizada_responsavel: medicao.terceirizada_responsavel,
  data_inicio_apontamento: medicao.data_inicio_apontamento,
  data_fim_apontamento: medicao.data_fim_apontamento,
});

describe("Teste <LancamentoMedicaoInicial> - EMEF - Medição dividida por transferência de lote", () => {
  const escolaUuid =
    mockMeusDadosEscolaEMEFPericles.vinculo_atual.instituicao.uuid;

  beforeEach(() => {
    mock.resetHistory();
    mock
      .onGet("/usuarios/meus-dados/")
      .reply(200, mockMeusDadosEscolaEMEFPericles);
    mock
      .onGet(`/escolas-simples/${escolaUuid}/`)
      .reply(200, mockEscolaSimplesEMEF);
    mock
      .onGet(
        "/medicao-inicial/solicitacao-medicao-inicial/solicitacoes-lancadas/",
      )
      .reply(200, [itemLancado(medicaoEmpresaY), itemLancado(medicaoEmpresaX)]);
    mock
      .onGet(`/medicao-inicial/solicitacao-medicao-inicial/${UUID_EMPRESA_X}/`)
      .reply(200, medicaoEmpresaX);
    mock
      .onGet(`/medicao-inicial/solicitacao-medicao-inicial/${UUID_EMPRESA_Y}/`)
      .reply(200, medicaoEmpresaY);
    mock
      .onGet(
        `/vinculos-tipo-alimentacao-u-e-periodo-escolar/escola/${escolaUuid}/`,
      )
      .reply(200, mockVinculosTipoAlimentacaoPeriodoEscolarEMEF);
    mock
      .onGet(
        "/medicao-inicial/permissao-lancamentos-especiais/periodos-permissoes-lancamentos-especiais-mes-ano/",
      )
      .reply(200, { results: [] });
    mock
      .onGet("/dias-calendario/")
      .reply(200, mockDiasCalendarioEMEFDezembro2025);
    mock
      .onGet("/medicao-inicial/tipo-contagem-alimentacao/")
      .reply(200, mockGetTiposDeContagemAlimentacao);
    mock.onGet("/periodos-escolares/inclusao-continua-por-mes/").reply(200, {
      periodos: { MANHA: "5067e137-e5f3-4876-a63f-7f58cce93f33" },
    });
    mock
      .onGet("/escola-solicitacoes/kit-lanches-autorizadas/")
      .reply(200, { results: [] });
    mock
      .onGet("/escola-solicitacoes/alteracoes-alimentacao-autorizadas/")
      .reply(200, { results: [] });
    mock
      .onGet("/escola-solicitacoes/inclusoes-etec-autorizadas/")
      .reply(200, { results: [] });
    mock
      .onGet(
        "/vinculos-tipo-alimentacao-u-e-periodo-escolar/vinculos-inclusoes-evento-especifico-autorizadas/",
      )
      .reply(200, []);
    mock.onGet(/ceu-gestao-frequencias-dietas\/$/).reply(200, []);
    mock
      .onGet(
        "/medicao-inicial/solicitacao-medicao-inicial/quantidades-alimentacoes-lancadas-periodo-grupo/",
      )
      .reply(200, quantidadesAlimentacaoesLancadasPeriodoGrupoEMEFMaio2025);
    mock
      .onGet(
        "/escola-solicitacoes/ultimo-dia-com-solicitacao-autorizada-no-mes/",
      )
      .reply(200, { ultima_data: null });
    mock
      .onGet("/escola-aberta/por-escola/")
      .reply(200, { possui_cadastro: false });
    mock
      .onGet("/medicao-inicial/recreio-nas-ferias/")
      .reply(200, { results: [] });

    Object.defineProperty(global, "localStorage", { value: localStorageMock });
    localStorage.setItem(
      "nome_instituicao",
      `"EMEF PERICLES EUGENIO DA SILVA RAMOS"`,
    );
    localStorage.setItem("tipo_perfil", TIPO_PERFIL.ESCOLA);
    localStorage.setItem("perfil", PERFIL.DIRETOR_UE);
    localStorage.setItem("modulo_gestao", MODULO_GESTAO.TERCEIRIZADA);

    jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate"] });
    jest.setSystemTime(new Date("2025-12-15T10:00:00"));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const renderizar = async (solicitacaoUuid) => {
    await act(async () => {
      render(
        <MemoryRouter
          initialEntries={[
            `/lancamento-inicial/lancamento-medicao-inicial?mes=12&ano=2025&solicitacao=${solicitacaoUuid}`,
          ]}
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
            <LancamentoMedicaoInicialPage />
            <ToastContainer />
          </MeusDadosContext.Provider>
        </MemoryRouter>,
      );
    });
  };

  it("exibe o mês com o nome da empresa e carrega a medição pelo uuid", async () => {
    await renderizar(UUID_EMPRESA_X);

    await waitFor(() =>
      expect(
        screen.getByText("Dezembro / 2025 (EMPRESA X)"),
      ).toBeInTheDocument(),
    );
    expect(
      mock.history.get.some((req) =>
        req.url.endsWith(`solicitacao-medicao-inicial/${UUID_EMPRESA_X}/`),
      ),
    ).toBe(true);
    expect(
      mock.history.get.find((req) => req.url.includes("solicitacoes-lancadas"))
        .params,
    ).toEqual(expect.objectContaining({ incluir_divididas: true }));
  });

  it("oferece uma opção por empresa, em ordem de período, sem a opção genérica do mês", async () => {
    await renderizar(UUID_EMPRESA_X);

    await act(async () => {
      fireEvent.click(screen.getByTestId("select-periodo-lancamento"));
      fireEvent.mouseDown(
        screen
          .getByTestId("select-periodo-lancamento")
          .querySelector(".ant-select-selection-search-input"),
      );
    });

    const opcoes = await waitFor(() => {
      const itens = Array.from(
        document.querySelectorAll(".ant-select-item-option"),
      ).map((el) => el.textContent);
      expect(itens.length).toBeGreaterThan(0);
      return itens;
    });

    const opcoesDezembro = opcoes.filter((texto) =>
      texto.startsWith("Dezembro / 2025"),
    );
    expect(opcoesDezembro).toEqual([
      "Dezembro / 2025 (EMPRESA Y)",
      "Dezembro / 2025 (EMPRESA X)",
    ]);
  });

  it("habilita Finalizar para a Empresa X após o fim do seu período", async () => {
    await renderizar(UUID_EMPRESA_X);

    await waitFor(() =>
      expect(screen.getByText("Finalizar").closest("button")).toBeEnabled(),
    );
  });

  it("mantém Finalizar bloqueado para a Empresa Y antes do fim do seu período", async () => {
    await renderizar(UUID_EMPRESA_Y);

    await waitFor(() =>
      expect(
        screen.getByText("Dezembro / 2025 (EMPRESA Y)"),
      ).toBeInTheDocument(),
    );
    expect(screen.getByText("Finalizar").closest("button")).toBeDisabled();
  });
});
