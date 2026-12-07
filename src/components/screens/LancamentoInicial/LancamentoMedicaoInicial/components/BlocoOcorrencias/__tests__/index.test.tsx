import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import React from "react";
import { BlocoOcorrencias } from "..";
import { buscarOcorrenciasDiretor } from "src/services/imr/relatorioFiscalizacaoTerceirizadas";
import { excluirOcorrenciasSolicitacaoMedicaoInicial } from "src/services/medicaoInicial/solicitacaoMedicaoInicial.service";

jest.mock("src/services/imr/relatorioFiscalizacaoTerceirizadas", () => ({
  buscarOcorrenciasDiretor: jest.fn(),
}));

jest.mock(
  "src/services/medicaoInicial/solicitacaoMedicaoInicial.service",
  () => ({
    excluirOcorrenciasSolicitacaoMedicaoInicial: jest.fn(),
  }),
);

const buscarOcorrenciasDiretorMock = buscarOcorrenciasDiretor as jest.Mock;
const excluirOcorrenciasMock =
  excluirOcorrenciasSolicitacaoMedicaoInicial as jest.Mock;

const escolaSimples = {
  uuid: "escola-uuid",
  nome: "EMEF Teste",
  codigo_eol: "000546",
  lote: {
    uuid: "lote-uuid",
    nome: "Lote 1",
    contratos_do_lote: [
      {
        uuid: "contrato-uuid",
        encerrado: false,
        edital: "edital-uuid",
      },
    ],
  },
} as any;

const renderizar = (comOcorrencias: string) => {
  const setComOcorrencias = jest.fn();
  const setErrosAoSalvar = jest.fn();

  render(
    <MemoryRouter>
      <BlocoOcorrencias
        comOcorrencias={comOcorrencias}
        setComOcorrencias={setComOcorrencias}
        errosAoSalvar={[]}
        setErrosAoSalvar={setErrosAoSalvar}
        ano="2026"
        mes="09"
        escolaSimples={escolaSimples}
        solicitacaoMedicaoInicialUuid="solicitacao-uuid"
      />
    </MemoryRouter>,
  );

  return { setComOcorrencias, setErrosAoSalvar };
};

const clicarSemOcorrencias = () => {
  fireEvent.click(
    screen.getByRole("radio", {
      name: "Serviço prestado sem ocorrências",
    }),
  );
};

describe("BlocoOcorrencias", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    buscarOcorrenciasDiretorMock.mockResolvedValue({
      status: 200,
      data: { count: 0 },
    });
    excluirOcorrenciasMock.mockResolvedValue({ status: 204 });
  });

  it("seleciona 'Com ocorrências' quando com_ocorrencias é true", () => {
    renderizar("true");

    expect(
      screen.getByRole("radio", { name: "Com ocorrências" }),
    ).toBeChecked();
    expect(
      screen.getByRole("radio", {
        name: "Serviço prestado sem ocorrências",
      }),
    ).not.toBeChecked();
  });

  it("não seleciona nenhuma opção quando com_ocorrencias é false", () => {
    renderizar("");

    expect(
      screen.getByRole("radio", { name: "Com ocorrências" }),
    ).not.toBeChecked();
    expect(
      screen.getByRole("radio", {
        name: "Serviço prestado sem ocorrências",
      }),
    ).not.toBeChecked();
  });

  it("atualiza a seleção ao escolher 'Serviço prestado sem ocorrências'", () => {
    const { setComOcorrencias } = renderizar("");

    clicarSemOcorrencias();

    expect(setComOcorrencias).toHaveBeenCalledWith("false");
    expect(buscarOcorrenciasDiretorMock).not.toHaveBeenCalled();
  });

  it("altera diretamente quando não há ocorrências registradas", async () => {
    const { setComOcorrencias } = renderizar("true");

    clicarSemOcorrencias();

    await waitFor(() => {
      expect(setComOcorrencias).toHaveBeenCalledWith("false");
    });
    expect(
      screen.queryByText("Alterar Avaliação do Serviço"),
    ).not.toBeInTheDocument();
  });

  it("abre o modal e só altera após confirmar quando há ocorrências", async () => {
    buscarOcorrenciasDiretorMock.mockResolvedValue({
      status: 200,
      data: { count: 1 },
    });
    const { setComOcorrencias } = renderizar("true");

    clicarSemOcorrencias();

    expect(
      await screen.findByText("Alterar Avaliação do Serviço"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Deseja alterar a avaliação do serviço/),
    ).toBeInTheDocument();
    expect(setComOcorrencias).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Sim" }));

    await waitFor(() => {
      expect(excluirOcorrenciasMock).toHaveBeenCalledWith("solicitacao-uuid");
      expect(setComOcorrencias).toHaveBeenCalledWith("false");
    });
  });

  it("fecha o modal sem alterar ao clicar em 'Não'", async () => {
    buscarOcorrenciasDiretorMock.mockResolvedValue({
      status: 200,
      data: { count: 1 },
    });
    const { setComOcorrencias } = renderizar("true");

    clicarSemOcorrencias();
    await screen.findByText("Alterar Avaliação do Serviço");

    fireEvent.click(screen.getByRole("button", { name: "Não" }));

    await waitFor(() => {
      expect(
        screen.queryByText("Alterar Avaliação do Serviço"),
      ).not.toBeInTheDocument();
    });
    expect(setComOcorrencias).not.toHaveBeenCalled();
    expect(excluirOcorrenciasMock).not.toHaveBeenCalled();
  });
});
