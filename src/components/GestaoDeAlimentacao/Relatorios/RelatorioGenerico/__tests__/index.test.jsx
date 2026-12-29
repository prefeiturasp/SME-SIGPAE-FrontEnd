import "@testing-library/jest-dom";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { ToastContainer } from "react-toastify";
import { DRE } from "src/configs/constants";
import { PERFIL, statusEnum, TIPO_PERFIL } from "src/constants/shared";
import { localStorageMock } from "src/mocks/localStorageMock";
import { RelatorioGenerico } from "../index";

jest.mock("react-final-form", () => {
  const actual = jest.requireActual("react-final-form");

  return {
    ...actual,
    Form: ({ onSubmit, children }) =>
      children({
        handleSubmit: (event) => {
          event?.preventDefault?.();
          return onSubmit({ justificativa: "justificativa de teste" });
        },
        submitting: false,
        values: { justificativa: "justificativa de teste" },
      }),
  };
});

describe("RelatorioGenerico", () => {
  const uuid = "uuid-solicitacao";
  const tipoSolicitacao = "solicitacao-normal";

  const solicitacao = {
    id_externo: "SOL001",
    uuid,
    prioridade: "REGULAR",
    status: statusEnum.DRE_A_VALIDAR,
    tipo: "SOLICITACAO_NORMAL",
    logs: [],
    escolas_quantidades: [],
  };

  beforeEach(() => {
    window.history.pushState(
      {},
      "",
      `?uuid=${uuid}&tipoSolicitacao=${tipoSolicitacao}`,
    );
    Object.defineProperty(global, "localStorage", { value: localStorageMock });
    localStorage.setItem("tipo_perfil", TIPO_PERFIL.DIRETORIA_REGIONAL);
    localStorage.setItem("perfil", PERFIL.COGESTOR_DRE);
  });

  it("ignora nova submissão enquanto já existe uma aprovação em andamento", async () => {
    let resolverAprovacao;
    const promessaAprovacao = new Promise((resolve) => {
      resolverAprovacao = resolve;
    });
    const endpointAprovaSolicitacao = jest
      .fn()
      .mockReturnValue(promessaAprovacao);
    const getSolicitacao = jest.fn().mockResolvedValue({
      status: 200,
      data: solicitacao,
    });
    const endpointMarcarConferencia = jest.fn().mockReturnValue("endpoint");

    await act(async () => {
      render(
        <>
          <RelatorioGenerico
            visao={DRE}
            endpointAprovaSolicitacao={endpointAprovaSolicitacao}
            endpointMarcarConferencia={endpointMarcarConferencia}
            getSolicitacao={getSolicitacao}
            nomeSolicitacao="Inversão de dia de Cardápio"
            textoBotaoAprova="Validar"
            textoBotaoNaoAprova="Não Validar"
            toastAprovaMensagem="Solicitação aprovada com sucesso!"
            toastAprovaMensagemErro="Houve um erro ao aprovar a solicitação."
            CorpoRelatorio={() => <div>Corpo do relatório</div>}
          />
          <ToastContainer />
        </>,
      );
    });

    const form = document.querySelector("form");

    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(endpointAprovaSolicitacao).toHaveBeenCalledTimes(1);
    expect(endpointAprovaSolicitacao).toHaveBeenCalledWith(
      uuid,
      "justificativa de teste",
      tipoSolicitacao,
    );

    await act(async () => {
      resolverAprovacao({ status: 400, data: {} });
      await promessaAprovacao;
    });

    await waitFor(() => {
      expect(
        screen.getByText("Houve um erro ao aprovar a solicitação."),
      ).toBeInTheDocument();
    });

    expect(endpointAprovaSolicitacao).toHaveBeenCalledTimes(1);
  });
});
