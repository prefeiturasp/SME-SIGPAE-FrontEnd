import React from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import "@testing-library/jest-dom";
import HTTP_STATUS from "http-status-codes";

import { Relatorio } from "src/components/SolicitacaoKitLancheCEMEI/Relatorio";
import { SolicitacaoAlimentacaoContextProvider } from "src/context/SolicitacaoAlimentacao";
import { getSolicitacaoKitLancheCEMEI } from "src/services/kitLanche";

const mockNavigate = jest.fn();
const mockCorpoRelatorio = jest.fn();

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

jest.mock("src/services/kitLanche", () => ({
  getSolicitacaoKitLancheCEMEI: jest.fn(),
}));

jest.mock(
  "src/components/SolicitacaoKitLancheCEMEI/Relatorio/components/CorpoRelatorio",
  () => {
    const React = require("react");
    return {
      CorpoRelatorio: (props) => {
        mockCorpoRelatorio(props);
        return React.createElement(
          "div",
          { "data-testid": "corpo-relatorio" },
          `similares: ${props.solicitacoesSimilares.length}`,
        );
      },
    };
  },
);

const UUID = "abc-123";

const solicitacaoMock = {
  uuid: UUID,
  id_externo: "9F2A1",
  solicitacoes_similares: [
    { uuid: "s1", id_externo: "AAA01" },
    { uuid: "s2", id_externo: "BBB02" },
  ],
};

const setUrl = (search) => {
  window.history.pushState({}, "", `/relatorio${search}`);
};

const renderRelatorio = (props = {}) =>
  render(
    <SolicitacaoAlimentacaoContextProvider>
      <Relatorio {...props} />
    </SolicitacaoAlimentacaoContextProvider>,
  );

describe("Relatorio (SolicitacaoKitLancheCEMEI)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("carrega a solicitação e renderiza título, botão voltar e corpo do relatório", async () => {
    setUrl(`?uuid=${UUID}`);
    getSolicitacaoKitLancheCEMEI.mockResolvedValue({
      status: HTTP_STATUS.OK,
      data: solicitacaoMock,
    });

    renderRelatorio({ visao: "CODAE" });

    expect(
      await screen.findByText("Kit Lanche Passeio - Solicitação # 9F2A1"),
    ).toBeInTheDocument();
    expect(getSolicitacaoKitLancheCEMEI).toHaveBeenCalledWith(UUID);
    expect(screen.getByTestId("corpo-relatorio")).toHaveTextContent(
      "similares: 2",
    );
    expect(screen.getByText("Voltar")).toBeInTheDocument();
  });

  it("repassa as props esperadas ao CorpoRelatorio, marcando similares como collapsed sem alterar a resposta original", async () => {
    setUrl(`?uuid=${UUID}`);
    getSolicitacaoKitLancheCEMEI.mockResolvedValue({
      status: HTTP_STATUS.OK,
      data: solicitacaoMock,
    });

    renderRelatorio({ visao: "CODAE", textoBotaoAprova: "Autorizar" });

    await screen.findByTestId("corpo-relatorio");

    const props = mockCorpoRelatorio.mock.calls.at(-1)[0];
    expect(props.solicitacaoKitLancheCEMEI).toEqual(solicitacaoMock);
    expect(props.solicitacoesSimilares).toEqual([
      { uuid: "s1", id_externo: "AAA01", collapsed: true },
      { uuid: "s2", id_externo: "BBB02", collapsed: true },
    ]);
    expect(typeof props.setSolicitacoesSimilares).toBe("function");
    expect(typeof props.fetchData).toBe("function");
    expect(props.visao).toBe("CODAE");
    expect(props.textoBotaoAprova).toBe("Autorizar");
    expect(solicitacaoMock.solicitacoes_similares[0]).not.toHaveProperty(
      "collapsed",
    );
  });

  it("navega para o painel de gestão ao clicar em Voltar", async () => {
    setUrl(`?uuid=${UUID}`);
    getSolicitacaoKitLancheCEMEI.mockResolvedValue({
      status: HTTP_STATUS.OK,
      data: solicitacaoMock,
    });

    renderRelatorio();

    fireEvent.click(await screen.findByText("Voltar"));

    expect(mockNavigate).toHaveBeenCalledWith("/painel-gestao-alimentacao");
  });

  it("permite recarregar os dados através do fetchData repassado ao corpo", async () => {
    setUrl(`?uuid=${UUID}`);
    getSolicitacaoKitLancheCEMEI.mockResolvedValue({
      status: HTTP_STATUS.OK,
      data: solicitacaoMock,
    });

    renderRelatorio();
    await screen.findByTestId("corpo-relatorio");

    getSolicitacaoKitLancheCEMEI.mockResolvedValueOnce({
      status: HTTP_STATUS.OK,
      data: { ...solicitacaoMock, id_externo: "NOVO1" },
    });
    await act(async () => {
      await mockCorpoRelatorio.mock.calls.at(-1)[0].fetchData();
    });

    expect(
      await screen.findByText("Kit Lanche Passeio - Solicitação # NOVO1"),
    ).toBeInTheDocument();
    expect(getSolicitacaoKitLancheCEMEI).toHaveBeenCalledTimes(2);
  });

  it("exibe mensagem de erro quando a API não retorna status OK", async () => {
    setUrl(`?uuid=${UUID}`);
    getSolicitacaoKitLancheCEMEI.mockResolvedValue({
      status: HTTP_STATUS.BAD_REQUEST,
      data: {},
    });

    renderRelatorio();

    expect(
      await screen.findByText(
        "Erro ao carregar informações. Tente novamente mais tarde.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("corpo-relatorio")).not.toBeInTheDocument();
  });

  it("não chama a API nem renderiza o relatório quando não há uuid na URL", async () => {
    setUrl("");

    renderRelatorio();

    await waitFor(() => {
      expect(screen.queryByText("Carregando...")).not.toBeInTheDocument();
    });
    expect(getSolicitacaoKitLancheCEMEI).not.toHaveBeenCalled();
    expect(screen.queryByText(/Kit Lanche Passeio/)).not.toBeInTheDocument();
    expect(screen.queryByTestId("corpo-relatorio")).not.toBeInTheDocument();
  });
});
