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
import { mockAlteracaoCardapioCEMEIValidada } from "src/mocks/services/alteracaoCardapio.service/CEMEI/alteracaoCardapioCEMEIValidada";
import { mockQuantidadeAlunoCEMEIporCEIEMEI } from "src/mocks/services/aluno.service/CEMEI/quantidadeAlunoCEMEIporCEIEMEI";
import { mockMotivosDRENaoValida } from "src/mocks/services/relatorios.service/mockMotivosDRENaoValida";
import * as RelatoriosAlteracaoDoTipoDeAlimentacaoCEMEI from "src/pages/AlteracaoDeCardapioCEMEIRelatorios";
import { MemoryRouter } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import mock from "src/services/_mock";

jest.mock("react-final-form", () => {
  const actual = jest.requireActual("react-final-form");

  return {
    ...actual,
    Form: ({ onSubmit, children }) =>
      children({
        handleSubmit: (event) => {
          event?.preventDefault?.();
          return onSubmit({});
        },
        submitting: false,
        values: {},
      }),
  };
});

describe("Teste Relatório Alteração de Cardápio CEMEI - Envio concorrente na visão DRE", () => {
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

  it("ignora nova submissão enquanto já existe uma validação em andamento", async () => {
    let resolverPatch;
    const promisePatch = new Promise((resolve) => {
      resolverPatch = resolve;
    });
    mock
      .onPatch(
        `/alteracoes-cardapio-cemei/${mockAlteracaoCardapioCEMEIAValidar.uuid}/diretoria-regional-valida-pedido/`,
      )
      .reply(() => promisePatch);

    const form = document.querySelector("form");
    const patchesAntes = mock.history.patch.length;

    fireEvent.submit(form);
    fireEvent.submit(form);

    await waitFor(() => {
      expect(mock.history.patch.slice(patchesAntes)).toHaveLength(1);
    });

    await act(async () => {
      resolverPatch([200, mockAlteracaoCardapioCEMEIValidada]);
      await promisePatch;
    });

    await waitFor(() => {
      expect(screen.getByText("Validar").closest("button")).not.toBeDisabled();
    });
  });
});
