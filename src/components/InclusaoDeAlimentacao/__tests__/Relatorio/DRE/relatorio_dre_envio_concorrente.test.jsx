import "@testing-library/jest-dom";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { PERFIL, TIPO_PERFIL } from "src/constants/shared";
import { mockInclusaoAlimentacaoRegular } from "src/mocks/InclusaoAlimentacao/mockInclusaoAlimentacaoRegular";
import { localStorageMock } from "src/mocks/localStorageMock";
import { mockMeusDadosCogestor } from "src/mocks/meusDados/cogestor";
import { mockMotivosDRENaoValida } from "src/mocks/services/relatorios.service/mockMotivosDRENaoValida";
import * as RelatoriosInclusaoDeAlimentacao from "src/pages/InclusaoDeAlimentacao/RelatorioPage";
import { MemoryRouter } from "react-router-dom";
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

describe("Relatório Inclusão de Alimentação - Envio concorrente na visão DRE", () => {
  const uuid = mockInclusaoAlimentacaoRegular.uuid;

  beforeEach(async () => {
    mock.onGet("/usuarios/meus-dados/").reply(200, mockMeusDadosCogestor);
    mock.onGet("/motivos-dre-nao-valida/").reply(200, mockMotivosDRENaoValida);
    mock
      .onGet(`/grupos-inclusao-alimentacao-normal/${uuid}/`)
      .reply(200, mockInclusaoAlimentacaoRegular);

    Object.defineProperty(global, "localStorage", { value: localStorageMock });
    localStorage.setItem("tipo_perfil", TIPO_PERFIL.DIRETORIA_REGIONAL);
    localStorage.setItem("perfil", PERFIL.COGESTOR_DRE);

    const search = `?uuid=${uuid}&ehInclusaoContinua=false&tipoSolicitacao=solicitacao-normal`;
    window.history.pushState({}, "", search);

    await act(async () => {
      render(
        <MemoryRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <RelatoriosInclusaoDeAlimentacao.RelatorioDRE />
        </MemoryRouter>,
      );
    });
  });

  it("ignora nova submissão enquanto já existe uma aprovação em andamento", async () => {
    let resolverPatch;
    const promisePatch = new Promise((resolve) => {
      resolverPatch = resolve;
    });
    mock
      .onPatch(
        `/grupos-inclusao-alimentacao-normal/${uuid}/diretoria-regional-valida-pedido/`,
      )
      .reply(() => promisePatch);

    const botaoValidar = screen.getByText("Validar").closest("button");
    const form = document.querySelector("form");
    const patchesAntes = mock.history.patch.length;

    fireEvent.submit(form);
    fireEvent.submit(form);

    await waitFor(() => {
      expect(mock.history.patch.slice(patchesAntes)).toHaveLength(1);
    });

    await act(async () => {
      resolverPatch([400, {}]);
      await promisePatch;
    });

    await waitFor(() => {
      expect(botaoValidar).not.toBeDisabled();
    });

    expect(mock.history.patch.slice(patchesAntes)).toHaveLength(1);
  });
});
