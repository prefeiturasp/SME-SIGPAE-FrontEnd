import "@testing-library/jest-dom";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { PERFIL, TIPO_PERFIL } from "src/constants/shared";
import { MeusDadosContext } from "src/context/MeusDadosContext";
import { localStorageMock } from "src/mocks/localStorageMock";
import { mockMeusDadosCogestor } from "src/mocks/meusDados/cogestor";
import { mockAlteracaoCardapioCEMEIAValidar } from "src/mocks/services/alteracaoCardapio.service/CEMEI/alteracaoCardapioCEMEIAValidar";
import { mockAlteracaoCardapioCEMEINaoValidada } from "src/mocks/services/alteracaoCardapio.service/CEMEI/alteracaoCardapioCEMEINaoValidada";
import { mockAlteracaoCardapioCEMEIValidada } from "src/mocks/services/alteracaoCardapio.service/CEMEI/alteracaoCardapioCEMEIValidada";
import { mockQuantidadeAlunoCEMEIporCEIEMEI } from "src/mocks/services/aluno.service/CEMEI/quantidadeAlunoCEMEIporCEIEMEI";
import { mockMotivosDRENaoValida } from "src/mocks/services/relatorios.service/mockMotivosDRENaoValida";
import * as RelatoriosAlteracaoDoTipoDeAlimentacaoCEMEI from "src/pages/AlteracaoDeCardapioCEMEIRelatorios";
import { MemoryRouter } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import mock from "src/services/_mock";

describe("Teste Relatório Alteração de Cardápio CEMEI - Visão DRE", () => {
  beforeEach(async () => {
    mock.onGet("/usuarios/meus-dados/").reply(200, mockMeusDadosCogestor);
    mock.onGet("/motivos-dre-nao-valida/").reply(200, mockMotivosDRENaoValida);
    mock
      .onGet(
        `/alteracoes-cardapio-cemei/${mockAlteracaoCardapioCEMEIAValidar.uuid}/`,
      )
      .reply(200, mockAlteracaoCardapioCEMEIAValidar);
    mock
      .onGet("/alunos/quantidade-cemei-por-cei-emei/")
      .reply(200, mockQuantidadeAlunoCEMEIporCEIEMEI);
    mock
      .onPatch(
        `/alteracoes-cardapio-cemei/${mockAlteracaoCardapioCEMEIAValidar.uuid}/diretoria-regional-nao-valida-pedido/`,
      )
      .reply(200, mockAlteracaoCardapioCEMEINaoValidada);
    mock
      .onPatch(
        `/alteracoes-cardapio-cemei/${mockAlteracaoCardapioCEMEIAValidar.uuid}/diretoria-regional-valida-pedido/`,
      )
      .reply(200, mockAlteracaoCardapioCEMEIValidada);

    const search = `?uuid=${mockAlteracaoCardapioCEMEIAValidar.uuid}&ehInclusaoContinua=false&tipoSolicitacao=solicitacao-cemei&card=undefined`;
    window.history.pushState({}, "", search);

    Object.defineProperty(global, "localStorage", { value: localStorageMock });
    localStorage.setItem("tipo_perfil", TIPO_PERFIL.DIRETORIA_REGIONAL);
    localStorage.setItem("perfil", PERFIL.COGESTOR_DRE);

    await act(async () => {
      render(
        <MemoryRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <MeusDadosContext.Provider
            value={{
              meusDados: mockMeusDadosCogestor,
              setMeusDados: jest.fn(),
            }}
          >
            <RelatoriosAlteracaoDoTipoDeAlimentacaoCEMEI.RelatorioDRE />
            <ToastContainer />
          </MeusDadosContext.Provider>
        </MemoryRouter>,
      );
    });
  });

  it("renderiza título da página `Alteração do Tipo de Alimentação - Solicitação # 8AA0A`", async () => {
    expect(
      screen.getByText(
        "Alteração do Tipo de Alimentação - Solicitação # 8AA0A",
      ),
    ).toBeInTheDocument();
  });

  it("exibe modal não validar", async () => {
    const botaoNaoValidar = screen.getByText("Não Validar").closest("button");
    fireEvent.click(botaoNaoValidar);

    await waitFor(() => {
      expect(
        screen.getByText("Deseja não validar solicitação?"),
      ).toBeInTheDocument();
    });
  });

  it("fecha modal não validar", async () => {
    const botaoNaoValidar = screen.getByText("Não Validar").closest("button");
    fireEvent.click(botaoNaoValidar);

    await waitFor(() => {
      expect(
        screen.getByText("Deseja não validar solicitação?"),
      ).toBeInTheDocument();
    });

    const botaoNao = screen.getByText("Não").closest("button");
    fireEvent.click(botaoNao);

    await waitFor(() => {
      expect(
        screen.queryByText("Deseja não validar solicitação?"),
      ).not.toBeInTheDocument();
    });
  });

  it("não valida solicitação", async () => {
    const botaoNaoValidar = screen.getByText("Não Validar").closest("button");
    fireEvent.click(botaoNaoValidar);

    await waitFor(() => {
      expect(
        screen.getByText("Deseja não validar solicitação?"),
      ).toBeInTheDocument();
    });

    const uuidMotivoEmDesacordoComContrato =
      mockMotivosDRENaoValida.results.find(
        (motivo) => motivo.nome === "Em desacordo com o contrato",
      ).uuid;

    const selectMotivo = screen.getByTestId("select-motivo-cancelamento");
    const selectMotivoCancelamento = selectMotivo.querySelector("select");
    fireEvent.change(selectMotivoCancelamento, {
      target: { value: uuidMotivoEmDesacordoComContrato },
    });

    const textarea = screen.getByTestId("textarea-justificativa");
    fireEvent.change(textarea, {
      target: { value: "não valido." },
    });

    mock
      .onGet(
        `/alteracoes-cardapio-cemei/${mockAlteracaoCardapioCEMEIAValidar.uuid}/`,
      )
      .reply(200, mockAlteracaoCardapioCEMEINaoValidada);

    const botaoSim = screen.getByText("Sim").closest("button");
    fireEvent.click(botaoSim);

    await waitFor(() => {
      expect(
        screen.getByText(
          "Alteração do Tipo de Alimentação não validada com sucesso!",
        ),
      ).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(
        screen.queryByText("Deseja não validar solicitação?"),
      ).not.toBeInTheDocument();
      expect(screen.queryByText("Não validar")).not.toBeInTheDocument();
      expect(screen.queryByText("Validar")).not.toBeInTheDocument();

      expect(screen.getByText("DRE não validou")).toBeInTheDocument();
    });
  });

  it("erro ao não validar solicitação", async () => {
    mock
      .onPatch(
        `/alteracoes-cardapio-cemei/${mockAlteracaoCardapioCEMEIAValidar.uuid}/diretoria-regional-nao-valida-pedido/`,
      )
      .reply(400, { detail: "erro ao não validar solicitação" });

    const botaoNaoValidar = screen.getByText("Não Validar").closest("button");
    fireEvent.click(botaoNaoValidar);

    await waitFor(() => {
      expect(
        screen.getByText("Deseja não validar solicitação?"),
      ).toBeInTheDocument();
    });

    const uuidMotivoEmDesacordoComContrato =
      mockMotivosDRENaoValida.results.find(
        (motivo) => motivo.nome === "Em desacordo com o contrato",
      ).uuid;

    const selectMotivo = screen.getByTestId("select-motivo-cancelamento");
    const selectMotivoCancelamento = selectMotivo.querySelector("select");
    fireEvent.change(selectMotivoCancelamento, {
      target: { value: uuidMotivoEmDesacordoComContrato },
    });

    const textarea = screen.getByTestId("textarea-justificativa");
    fireEvent.change(textarea, {
      target: { value: "não valido." },
    });

    const botaoSim = screen.getByText("Sim").closest("button");
    fireEvent.click(botaoSim);

    await waitFor(() => {
      expect(
        screen.getByText(
          "Houve um erro ao não validar a Alteração do Tipo de Alimentação. Tente novamente mais tarde.",
        ),
      ).toBeInTheDocument();
    });
  });

  it("valida solicitação", async () => {
    const botaoValidar = screen.getByText("Validar").closest("button");
    fireEvent.click(botaoValidar);

    await waitFor(() => {
      expect(
        screen.getByText(
          "Alteração do Tipo de Alimentação validada com sucesso!",
        ),
      ).toBeInTheDocument();
    });

    mock
      .onGet(
        `/alteracoes-cardapio-cemei/${mockAlteracaoCardapioCEMEIAValidar.uuid}/`,
      )
      .replyOnce(200, mockAlteracaoCardapioCEMEIValidada);

    await waitFor(() => {
      expect(screen.queryByText("DRE validou")).not.toBeInTheDocument();
    });

    expect(screen.queryByText("Não validar")).not.toBeInTheDocument();
  });

  it("erro ao validar solicitação", async () => {
    mock
      .onPatch(
        `/alteracoes-cardapio-cemei/${mockAlteracaoCardapioCEMEIAValidar.uuid}/diretoria-regional-valida-pedido/`,
      )
      .reply(400, { detail: "erro ao validar solicitação" });

    const botaoValidar = screen.getByText("Validar").closest("button");
    fireEvent.click(botaoValidar);

    await waitFor(() => {
      expect(
        screen.getByText(
          "Houve um erro ao validar a Alteração do Tipo de Alimentação. Tente novamente mais tarde.",
        ),
      ).toBeInTheDocument();
    });
  });

  it("bloqueia cliques consecutivos no botão Validar em AlteracaoDeCardapioCEMEI e reabilita em erro", async () => {
    let resolverPatch;
    const promisePatch = new Promise((resolve) => {
      resolverPatch = resolve;
    });
    mock
      .onPatch(
        `/alteracoes-cardapio-cemei/${mockAlteracaoCardapioCEMEIAValidar.uuid}/diretoria-regional-valida-pedido/`,
      )
      .reply(() => promisePatch);

    const botaoValidar = screen.getByText("Validar").closest("button");
    const patchesAntes = mock.history.patch.length;

    fireEvent.click(botaoValidar);
    fireEvent.click(botaoValidar);
    fireEvent.click(botaoValidar);

    expect(botaoValidar).toBeDisabled();
    await waitFor(() => {
      expect(mock.history.patch.slice(patchesAntes)).toHaveLength(1);
    });

    await act(async () => {
      resolverPatch([400, { detail: "erro" }]);
      await promisePatch;
    });

    await waitFor(() => {
      expect(
        screen.getByText(
          "Houve um erro ao validar a Alteração do Tipo de Alimentação. Tente novamente mais tarde.",
        ),
      ).toBeInTheDocument();
    });

    expect(botaoValidar).not.toBeDisabled();
  });

  it("bloqueia cliques consecutivos no botão Sim de ModalNaoValidarFinalForm enquanto envia", async () => {
    fireEvent.click(screen.getByText("Não Validar").closest("button"));

    await waitFor(() => {
      expect(
        screen.getByText("Deseja não validar solicitação?"),
      ).toBeInTheDocument();
    });

    const uuidMotivoEmDesacordoComContrato =
      mockMotivosDRENaoValida.results.find(
        (motivo) => motivo.nome === "Em desacordo com o contrato",
      ).uuid;

    const selectMotivoCancelamento = screen
      .getByTestId("select-motivo-cancelamento")
      .querySelector("select");
    fireEvent.change(selectMotivoCancelamento, {
      target: { value: uuidMotivoEmDesacordoComContrato },
    });

    const textarea = screen.getByTestId("textarea-justificativa");
    fireEvent.change(textarea, {
      target: { value: "não valido." },
    });

    let resolverPatch;
    const promisePatch = new Promise((resolve) => {
      resolverPatch = resolve;
    });
    mock
      .onPatch(
        `/alteracoes-cardapio-cemei/${mockAlteracaoCardapioCEMEIAValidar.uuid}/diretoria-regional-nao-valida-pedido/`,
      )
      .reply(() => promisePatch);

    const botaoSim = screen.getByText("Sim").closest("button");
    const botaoNao = screen.getByText("Não").closest("button");
    const patchesAntes = mock.history.patch.length;

    fireEvent.click(botaoSim);
    fireEvent.click(botaoSim);
    fireEvent.click(botaoSim);

    expect(botaoSim).toBeDisabled();
    expect(botaoNao).toBeDisabled();
    await waitFor(() => {
      expect(mock.history.patch.slice(patchesAntes)).toHaveLength(1);
    });

    await act(async () => {
      resolverPatch([200, mockAlteracaoCardapioCEMEINaoValidada]);
      await promisePatch;
    });

    await waitFor(() => {
      expect(
        screen.queryByText("Deseja não validar solicitação?"),
      ).not.toBeInTheDocument();
    });
  });
});
