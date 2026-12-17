import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import React from "react";
import { BlocoOcorrencias } from "..";
import { buscarOcorrenciasDiretor } from "src/services/imr/relatorioFiscalizacaoTerceirizadas";

jest.mock("src/constants/config", () => ({
  ...jest.requireActual("src/constants/config"),
  ENVIRONMENT: "production",
}));

jest.mock("src/services/imr/relatorioFiscalizacaoTerceirizadas", () => ({
  buscarOcorrenciasDiretor: jest.fn(),
}));

jest.mock(
  "src/services/medicaoInicial/solicitacaoMedicaoInicial.service",
  () => ({
    excluirOcorrenciasSolicitacaoMedicaoInicial: jest.fn(),
  }),
);

const escolaSimples = {
  uuid: "53d62b6b-3844-42f1-b72d-564eaa089a01",
  nome: "EMEF Teste",
  codigo_eol: "000546",
  lote: {
    uuid: "1ad35cc6-24b4-4c8d-9eaf-67323bb7c902",
    nome: "Lote 1",
    contratos_do_lote: [
      {
        uuid: "a4f681c2-8a12-49a5-9556-16186c807903",
        encerrado: false,
        edital: "5376ef75-75ba-4f99-9fd6-3450fe3eb904",
      },
    ],
  },
} as any;

const renderizar = (comOcorrencias: string) =>
  render(
    <MemoryRouter>
      <BlocoOcorrencias
        comOcorrencias={comOcorrencias}
        setComOcorrencias={jest.fn()}
        errosAoSalvar={[]}
        setErrosAoSalvar={jest.fn()}
        ano="2026"
        mes="09"
        escolaSimples={escolaSimples}
        logsOcorrencia={[]}
        arquivos={[]}
        setArquivos={jest.fn()}
        statusSolicitacao="MEDICAO_EM_ABERTO_PARA_PREENCHIMENTO_UE"
        solicitacaoMedicaoInicialUuid="5ec9304b-544e-4c71-8cd2-2558b479a905"
      />
    </MemoryRouter>,
  );

describe("BlocoOcorrencias em produção", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("mostra somente anexos habilitados com ocorrências", () => {
    renderizar("true");

    expect(
      screen.queryByRole("button", { name: /Registrar Ocorrências/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Anexar arquivos" }),
    ).toBeEnabled();
    expect(buscarOcorrenciasDiretor).not.toHaveBeenCalled();
  });

  it.each([
    ["sem avaliação", ""],
    ["com serviço sem ocorrências", "false"],
  ])("mostra somente anexos desabilitados %s", (_, avaliacao) => {
    renderizar(avaliacao);

    expect(
      screen.queryByRole("button", { name: /Registrar Ocorrências/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Anexar arquivos" }),
    ).toBeDisabled();
    expect(buscarOcorrenciasDiretor).not.toHaveBeenCalled();
  });
});
