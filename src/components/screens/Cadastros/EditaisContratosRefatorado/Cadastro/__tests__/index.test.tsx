import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HTTP_STATUS from "http-status-codes";
import React from "react";

import mock from "src/services/_mock";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import { EditaisContratosRefatorado } from "..";

const mockNavigate = jest.fn();
let mockLocationState: any = null;

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
  useLocation: () => ({ state: mockLocationState }),
}));

jest.mock("src/components/Shareable/Toast/dialogs", () => ({
  toastSuccess: jest.fn(),
  toastError: jest.fn(),
}));

jest.mock(
  "src/components/screens/Cadastros/EditaisContratosRefatorado/Cadastro/components/FieldArrayContratos",
  () => {
    const React = require("react");
    return {
      FieldArrayContratos: () =>
        React.createElement(
          "div",
          { "data-testid": "field-array-contratos" },
          "FieldArrayContratos",
        ),
    };
  },
);

jest.mock(
  "src/components/screens/Cadastros/EditaisContratosRefatorado/Cadastro/components/ModalCadastroEdital",
  () => {
    const React = require("react");
    return {
      ModalCadastroEdital: ({
        showModal,
        onSubmit,
        values,
        closeModal,
      }: any) =>
        showModal
          ? React.createElement(
              "div",
              { "data-testid": "modal-cadastro-edital" },
              React.createElement(
                "button",
                {
                  type: "button",
                  onClick: () => onSubmit(values),
                  "data-testid": "modal-confirmar",
                },
                "Confirmar cadastro",
              ),
              React.createElement(
                "button",
                {
                  type: "button",
                  onClick: closeModal,
                  "data-testid": "modal-fechar",
                },
                "Fechar",
              ),
            )
          : null,
    };
  },
);

const LOTE_UUID = "11111111-1111-4111-8111-111111111111";
const DRE_UUID = "33333333-3333-4333-8333-333333333333";
const EMPRESA_UUID = "55555555-5555-4555-8555-555555555555";
const EDITAL_UUID = "77777777-7777-4777-8777-777777777777";

const lotesResponse = {
  results: [{ uuid: LOTE_UUID, nome: "Lote 01", iniciais: "L01" }],
};

const DREsResponse = {
  results: [{ uuid: DRE_UUID, nome: "DRE Norte", iniciais: "DRE-N" }],
};

const empresasResponse = {
  results: [{ uuid: EMPRESA_UUID, nome_fantasia: "Empresa Teste" }],
};

const editalExistente = {
  uuid: EDITAL_UUID,
  tipo_contratacao: "Pregão",
  numero: "EDITAL-001",
  processo: "PROCESSO-001",
  objeto: "Objeto do edital",
  eh_imr: true,
  contratos: [
    {
      uuid: "contrato-uuid",
      numero: "CONTRATO-001",
      processo: "PROC-CONT-001",
      data_proposta: "01/01/2026",
      terceirizada: { uuid: EMPRESA_UUID, nome_fantasia: "Empresa Teste" },
      diretorias_regionais: [{ uuid: DRE_UUID, nome: "DRE Norte" }],
      lotes: [{ uuid: LOTE_UUID, nome: "Lote 01" }],
      edital: "edital-ref",
      vigencias: [{ data_inicial: "01/01/2026", data_final: "31/12/2026" }],
    },
  ],
};

const configurarMocks = ({
  lotesStatus = 200,
  DREsStatus = 200,
  empresasStatus = 200,
  editalStatus = 200,
  criarStatus = HTTP_STATUS.CREATED,
  atualizarStatus = HTTP_STATUS.OK,
}: Partial<Record<string, number>> = {}) => {
  mock.reset();

  mock.onGet("/lotes-simples/").reply(lotesStatus, lotesResponse);
  mock
    .onGet("/diretorias-regionais-simplissima/")
    .reply(DREsStatus, DREsResponse);
  mock
    .onGet("/terceirizadas/lista-nomes/")
    .reply(empresasStatus, empresasResponse);
  mock
    .onGet(`/editais-contratos/${EDITAL_UUID}/`)
    .reply(editalStatus, editalExistente);
  mock.onPost("/editais-contratos/").reply(criarStatus, {});
  mock.onPut(`/editais-contratos/${EDITAL_UUID}/`).reply(atualizarStatus, {});
};

const renderizar = () => {
  const { MemoryRouter } = require("react-router-dom");
  return render(
    <MemoryRouter>
      <EditaisContratosRefatorado />
    </MemoryRouter>,
  );
};

describe("EditaisContratosRefatorado - Cadastro", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLocationState = null;
    configurarMocks();
  });

  afterEach(() => {
    mock.reset();
  });

  it("renderiza o formulário após carregar os dados em modo criação", async () => {
    renderizar();

    await waitFor(() => {
      expect(
        screen.getByText("Novo Cadastro de Editais e Contratos"),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText("Editais e Contratos Cadastrados"),
    ).toBeInTheDocument();
    expect(screen.getByText("Edital com IMR?")).toBeInTheDocument();
    expect(screen.getByTestId("field-array-contratos")).toBeInTheDocument();
    expect(
      screen.getByText("+ Adicionar outro contrato relacionado"),
    ).toBeInTheDocument();
  });

  it("não exibe o botão Editais Cadastrados em modo edição", async () => {
    mockLocationState = { uuid: EDITAL_UUID };
    renderizar();

    await waitFor(() => {
      expect(
        screen.getByText("Novo Cadastro de Editais e Contratos"),
      ).toBeInTheDocument();
    });

    expect(
      screen.queryByText("Editais e Contratos Cadastrados"),
    ).not.toBeInTheDocument();
  });

  it("exibe mensagem de erro quando a requisição de lotes falha", async () => {
    configurarMocks({ lotesStatus: 500 });
    renderizar();

    await waitFor(() => {
      expect(screen.getByText(/Erro ao carregar lotes/i)).toBeInTheDocument();
    });
  });

  it("exibe mensagem de erro quando a requisição de DREs falha", async () => {
    configurarMocks({ DREsStatus: 500 });
    renderizar();

    await waitFor(() => {
      expect(
        screen.getByText(/Erro ao carregar diretorias regionais/i),
      ).toBeInTheDocument();
    });
  });

  it("exibe mensagem de erro quando a requisição de empresas falha", async () => {
    configurarMocks({ empresasStatus: 500 });
    renderizar();

    await waitFor(() => {
      expect(
        screen.getByText(/Erro ao carregar empresas/i),
      ).toBeInTheDocument();
    });
  });

  it("exibe mensagem de erro quando a requisição do edital existente falha", async () => {
    mockLocationState = { uuid: EDITAL_UUID };
    configurarMocks({ editalStatus: 500 });
    renderizar();

    await waitFor(() => {
      expect(screen.getByText(/Erro ao carregar edital/i)).toBeInTheDocument();
    });
  });

  it("alterna o switch de IMR quando acionado", async () => {
    renderizar();

    await waitFor(() => {
      expect(screen.getByText("Edital com IMR?")).toBeInTheDocument();
    });

    const switchImr = screen
      .getByText("Edital com IMR?")
      .parentElement!.querySelector("button[role='switch']") as HTMLElement;

    expect(switchImr).toHaveAttribute("aria-checked", "false");

    fireEvent.click(switchImr);

    await waitFor(() => {
      expect(switchImr).toHaveAttribute("aria-checked", "true");
    });
  });

  it("navega ao clicar em Editais e Contratos Cadastrados", async () => {
    renderizar();

    await waitFor(() => {
      expect(
        screen.getByText("Editais e Contratos Cadastrados"),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Editais e Contratos Cadastrados"));

    expect(mockNavigate).toHaveBeenCalledWith(
      "/configuracoes/cadastros/editais-cadastrados",
    );
  });

  it("abre o modal de confirmação ao submeter em modo criação", async () => {
    renderizar();

    await waitFor(() => {
      expect(
        screen.getByText("Novo Cadastro de Editais e Contratos"),
      ).toBeInTheDocument();
    });

    preencherCamposObrigatorios();

    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => {
      expect(screen.getByTestId("modal-cadastro-edital")).toBeInTheDocument();
    });
  });

  it("cria o edital após confirmar no modal e navega para a listagem", async () => {
    renderizar();

    await waitFor(() => {
      expect(
        screen.getByText("Novo Cadastro de Editais e Contratos"),
      ).toBeInTheDocument();
    });

    preencherCamposObrigatorios();
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => {
      expect(screen.getByTestId("modal-cadastro-edital")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("modal-confirmar"));

    await waitFor(() => {
      expect(toastSuccess).toHaveBeenCalledWith("Edital salvo com sucesso");
      expect(mockNavigate).toHaveBeenCalledWith(
        "/configuracoes/cadastros/editais-cadastrados",
      );
    });
  });

  it("exibe toast de erro quando a criação do edital falha", async () => {
    configurarMocks({ criarStatus: HTTP_STATUS.BAD_REQUEST });
    renderizar();

    await waitFor(() => {
      expect(
        screen.getByText("Novo Cadastro de Editais e Contratos"),
      ).toBeInTheDocument();
    });

    preencherCamposObrigatorios();
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => {
      expect(screen.getByTestId("modal-cadastro-edital")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("modal-confirmar"));

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith(
        "Houve um erro ao salvar o edital",
      );
    });
  });

  it("atualiza o edital em modo edição sem abrir o modal", async () => {
    mockLocationState = { uuid: EDITAL_UUID };
    renderizar();

    await waitFor(() => {
      expect(
        screen.getByText("Novo Cadastro de Editais e Contratos"),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => {
      expect(toastSuccess).toHaveBeenCalledWith("Edição salva com sucesso!");
      expect(mockNavigate).toHaveBeenCalledWith(
        "/configuracoes/cadastros/editais-cadastrados",
      );
    });

    expect(
      screen.queryByTestId("modal-cadastro-edital"),
    ).not.toBeInTheDocument();
  });

  it("exibe toast de erro quando a atualização do edital falha", async () => {
    mockLocationState = { uuid: EDITAL_UUID };
    configurarMocks({ atualizarStatus: HTTP_STATUS.BAD_REQUEST });
    renderizar();

    await waitFor(() => {
      expect(
        screen.getByText("Novo Cadastro de Editais e Contratos"),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith(
        "Houve um erro ao atualizar o edital",
      );
    });
  });

  it("navega para trás ao cancelar em modo edição", async () => {
    mockLocationState = { uuid: EDITAL_UUID };
    renderizar();

    await waitFor(() => {
      expect(
        screen.getByText("Novo Cadastro de Editais e Contratos"),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(mockNavigate).toHaveBeenCalledWith(-1);
  });

  it("limpa os campos ao cancelar em modo criação", async () => {
    renderizar();

    await waitFor(() => {
      expect(
        screen.getByText("Novo Cadastro de Editais e Contratos"),
      ).toBeInTheDocument();
    });

    const tipoContratacao = screen.getByPlaceholderText(
      "Digite o tipo de contratação",
    ) as HTMLInputElement;
    fireEvent.change(tipoContratacao, { target: { value: "Pregão" } });
    expect(tipoContratacao.value).toBe("Pregão");

    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(tipoContratacao.value).toBe("");
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});

const preencherCamposObrigatorios = () => {
  fireEvent.change(
    screen.getByPlaceholderText("Digite o tipo de contratação"),
    { target: { value: "Pregão" } },
  );
  fireEvent.change(screen.getByPlaceholderText("Digite o número do edital"), {
    target: { value: "EDITAL-001" },
  });
  fireEvent.change(screen.getByPlaceholderText("Digite o número do processo"), {
    target: { value: "PROCESSO-001" },
  });
  const objetoTextarea = document.querySelector(
    "textarea",
  ) as HTMLTextAreaElement;
  if (objetoTextarea) {
    fireEvent.change(objetoTextarea, { target: { value: "Objeto resumido" } });
  }
};
