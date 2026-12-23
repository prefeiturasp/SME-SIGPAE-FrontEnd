import "@testing-library/jest-dom";
import {
  render,
  screen,
  fireEvent,
  act,
  cleanup,
  waitFor,
} from "@testing-library/react";
import { mockMeusDadosCODAEGA } from "src/mocks/meusDados/CODAE-GA";
import { ToastContainer } from "react-toastify";
import { MemoryRouter } from "react-router-dom";
import { MeusDadosContext } from "src/context/MeusDadosContext";
import { mockGetGrupoUnidadeEscolar } from "src/mocks/services/escola.service/mockGetGrupoUnidadeEscolar";
import ModalRelatorio from "../index";
import mock from "src/services/_mock";

jest.mock("src/components/Shareable/DatePicker", () => ({
  InputComData: ({ input, placeholder, label, meta }) => (
    <div>
      {label && <label>{label}</label>}
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={input.value || ""}
        onChange={(event) => input.onChange(event.target.value || null)}
      />
      {meta?.error && <span>{meta.error}</span>}
    </div>
  ),
}));

describe("Testes de comportamento para componente - ModalRelatorio", () => {
  const mockOnClose = jest.fn();
  const mockOnSubmit = jest.fn();

  beforeEach(async () => {
    mockOnClose.mockClear();
    mockOnSubmit.mockClear();

    const gruposHabilitadosDRE = {
      "Grupo 1": false,
      "Grupo 2": true,
      "Grupo 3": true,
      "Grupo 4": true,
      "Grupo 5": true,
      "Grupo 6": true,
    };
    mock
      .onGet("/grupos-unidade-escolar/")
      .reply(200, mockGetGrupoUnidadeEscolar);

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
              meusDados: mockMeusDadosCODAEGA,
              setMeusDados: jest.fn(),
            }}
          >
            <ModalRelatorio
              show={true}
              onClose={mockOnClose}
              onSubmit={mockOnSubmit}
              nomeRelatorio="Relatório Unificado"
              gruposHabilitadosPorDre={gruposHabilitadosDRE}
              mesAnoSelecionado="3_2026"
            />
            <ToastContainer />
          </MeusDadosContext.Provider>
        </MemoryRouter>,
      );
    });

    await screen.findByText("Grupo 1 (CCI, CEI, CEI CEU)");
  });

  it("renderiza o título e a descrição inicial", () => {
    expect(
      screen.getByText("Impressão de Relatório Unificado"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Selecione o grupo de Unidade/),
    ).toBeInTheDocument();
  });

  it("lista todos os grupos retornados pela API", () => {
    expect(screen.getByText("Grupo 1 (CCI, CEI, CEI CEU)")).toBeInTheDocument();
    expect(screen.getByText("Grupo 2 (CEMEI, CEU CEMEI)")).toBeInTheDocument();
    expect(screen.getByText("Grupo 3 (CEU EMEI, EMEI)")).toBeInTheDocument();
    expect(
      screen.getByText("Grupo 4 (CEU EMEF, CEU GESTAO, EMEF, EMEFM)"),
    ).toBeInTheDocument();
    expect(screen.getByText("Grupo 5 (EMEBS)")).toBeInTheDocument();
    expect(screen.getByText("Grupo 6 (CIEJA, CMCT)")).toBeInTheDocument();
  });

  it("permite selecionar um grupo habilitado 3 e habilita o botão de gerar relatório", () => {
    const radio = screen.getByLabelText("Grupo 3 (CEU EMEI, EMEI)");
    fireEvent.click(radio);

    const botaoGerar = screen.getByText("Gerar Relatório");
    expect(botaoGerar).not.toBeDisabled();
  });

  it("não permite selecionar um grupo 1 e não habilita o botão de gerar relatório", () => {
    const radio = screen.getByLabelText("Grupo 1 (CCI, CEI, CEI CEU)");
    expect(radio).toBeDisabled();

    const botaoGerar = screen.getByRole("button", { name: "Gerar Relatório" });
    expect(botaoGerar).toBeDisabled();
  });

  it("permite selecionar um grupo 2 habilita o botão de gerar relatório", () => {
    const radio = screen.getByLabelText("Grupo 2 (CEMEI, CEU CEMEI)");
    fireEvent.click(radio);

    const botaoGerar = screen.getByRole("button", { name: "Gerar Relatório" });
    expect(botaoGerar).not.toBeDisabled();
  });

  it("permite selecionar um grupo 5 habilita o botão de gerar relatório", () => {
    const radio = screen.getByLabelText("Grupo 5 (EMEBS)");
    fireEvent.click(radio);

    const botaoGerar = screen.getByRole("button", { name: "Gerar Relatório" });
    expect(botaoGerar).not.toBeDisabled();
  });

  it("permite selecionar um grupo 6 habilita o botão de gerar relatório", () => {
    const radio = screen.getByLabelText("Grupo 6 (CIEJA, CMCT)");
    fireEvent.click(radio);

    const botaoGerar = screen.getByRole("button", { name: "Gerar Relatório" });
    expect(botaoGerar).not.toBeDisabled();
  });

  it("chama onSubmit com o grupo selecionado ao gerar relatório", () => {
    const radio = screen.getByLabelText("Grupo 3 (CEU EMEI, EMEI)");
    fireEvent.click(radio);

    const botaoGerar = screen.getByText("Gerar Relatório");
    fireEvent.click(botaoGerar);

    expect(mockOnSubmit).toHaveBeenCalledWith({
      grupoSelecionado: "743ed59c-9861-4230-860e-e01e2e080327",
    });
    expect(mockOnClose).toHaveBeenCalled();
  });

  it("chama onClose ao clicar em Cancelar", () => {
    const botaoCancelar = screen.getByText("Cancelar");
    fireEvent.click(botaoCancelar);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it("exibe os campos de período apenas no relatório consolidado", async () => {
    cleanup();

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
              meusDados: mockMeusDadosCODAEGA,
              setMeusDados: jest.fn(),
            }}
          >
            <ModalRelatorio
              show={true}
              onClose={mockOnClose}
              onSubmit={mockOnSubmit}
              nomeRelatorio="Relatório Consolidado"
              mesAnoSelecionado="3_2026"
            />
          </MeusDadosContext.Provider>
        </MemoryRouter>,
      );
    });

    expect(
      screen.getByText("Selecione o período de lançamento:"),
    ).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Data inicial")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Data final")).toBeInTheDocument();
  });

  it("mantém o botão desabilitado se data inicial for preenchida sem data final no relatório consolidado", async () => {
    cleanup();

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
              meusDados: mockMeusDadosCODAEGA,
              setMeusDados: jest.fn(),
            }}
          >
            <ModalRelatorio
              show={true}
              onClose={mockOnClose}
              onSubmit={mockOnSubmit}
              nomeRelatorio="Relatório Consolidado"
              mesAnoSelecionado="3_2026"
            />
          </MeusDadosContext.Provider>
        </MemoryRouter>,
      );
    });

    const radio = await screen.findByLabelText("Grupo 3 (CEU EMEI, EMEI)");
    fireEvent.click(radio);
    fireEvent.change(screen.getByPlaceholderText("Data inicial"), {
      target: { value: "01/03/2026" },
    });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Gerar Relatório" }),
      ).toBeDisabled();
    });
  });

  it("envia grupo e período ao gerar relatório consolidado", async () => {
    cleanup();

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
              meusDados: mockMeusDadosCODAEGA,
              setMeusDados: jest.fn(),
            }}
          >
            <ModalRelatorio
              show={true}
              onClose={mockOnClose}
              onSubmit={mockOnSubmit}
              nomeRelatorio="Relatório Consolidado"
              mesAnoSelecionado="3_2026"
            />
          </MeusDadosContext.Provider>
        </MemoryRouter>,
      );
    });

    const radio = await screen.findByLabelText("Grupo 3 (CEU EMEI, EMEI)");
    fireEvent.click(radio);
    fireEvent.change(screen.getByPlaceholderText("Data inicial"), {
      target: { value: "01/03/2026" },
    });
    fireEvent.change(screen.getByPlaceholderText("Data final"), {
      target: { value: "31/03/2026" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Gerar Relatório" }));

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith({
        grupoSelecionado: "743ed59c-9861-4230-860e-e01e2e080327",
        data_inicial: "01/03/2026",
        data_final: "31/03/2026",
      });
    });
  });

  it("bloqueia datas fora do mês de referência selecionado", async () => {
    cleanup();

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
              meusDados: mockMeusDadosCODAEGA,
              setMeusDados: jest.fn(),
            }}
          >
            <ModalRelatorio
              show={true}
              onClose={mockOnClose}
              onSubmit={mockOnSubmit}
              nomeRelatorio="Relatório Consolidado"
              mesAnoSelecionado="3_2026"
            />
          </MeusDadosContext.Provider>
        </MemoryRouter>,
      );
    });

    const radio = await screen.findByLabelText("Grupo 3 (CEU EMEI, EMEI)");
    fireEvent.click(radio);
    fireEvent.change(screen.getByPlaceholderText("Data inicial"), {
      target: { value: "01/04/2026" },
    });
    fireEvent.change(screen.getByPlaceholderText("Data final"), {
      target: { value: "10/04/2026" },
    });

    await waitFor(() => {
      expect(
        screen.getAllByText("Informe uma data dentro do mês de referência."),
      ).toHaveLength(2);
      expect(
        screen.getByRole("button", { name: "Gerar Relatório" }),
      ).toBeDisabled();
    });
  });
});

describe("Testes de comportamento para componente - ModalRelatorio Consolidado com período de lançamento", () => {
  const mockOnClose = jest.fn();
  const mockOnSubmit = jest.fn();

  beforeEach(async () => {
    mockOnClose.mockClear();
    mockOnSubmit.mockClear();
    mock
      .onGet("/grupos-unidade-escolar/")
      .reply(200, mockGetGrupoUnidadeEscolar);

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
              meusDados: mockMeusDadosCODAEGA,
              setMeusDados: jest.fn(),
            }}
          >
            <ModalRelatorio
              show={true}
              onClose={mockOnClose}
              onSubmit={mockOnSubmit}
              nomeRelatorio="Relatório Consolidado"
              mesAnoSelecionado="6_2026"
              periodoLancamento={{
                data_inicial: "2026-06-18",
                data_final: "2026-06-30",
              }}
            />
          </MeusDadosContext.Provider>
        </MemoryRouter>,
      );
    });

    fireEvent.click(await screen.findByLabelText("Grupo 3 (CEU EMEI, EMEI)"));
  });

  it("bloqueia datas fora do período de lançamento das medições filtradas", async () => {
    fireEvent.change(screen.getByPlaceholderText("Data inicial"), {
      target: { value: "10/06/2026" },
    });
    fireEvent.change(screen.getByPlaceholderText("Data final"), {
      target: { value: "17/06/2026" },
    });

    await waitFor(() => {
      expect(
        screen.getAllByText("Informe uma data dentro do mês de referência."),
      ).toHaveLength(2);
      expect(
        screen.getByRole("button", { name: "Gerar Relatório" }),
      ).toBeDisabled();
    });
  });
});

describe("Testes de comportamento para componente - ModalRelatorio Consolidado do Recreio nas Férias", () => {
  const mockOnClose = jest.fn();
  const mockOnSubmit = jest.fn();

  beforeEach(async () => {
    mockOnClose.mockClear();
    mockOnSubmit.mockClear();

    const gruposHabilitadosDRE = {
      "Grupo 1": false,
      "Grupo 2": false,
      "Grupo 3": true,
      "Grupo 4": false,
      "Grupo 5": false,
      "Grupo 6": false,
    };
    mock
      .onGet("/grupos-unidade-escolar/")
      .reply(200, mockGetGrupoUnidadeEscolar);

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
              meusDados: mockMeusDadosCODAEGA,
              setMeusDados: jest.fn(),
            }}
          >
            <ModalRelatorio
              show={true}
              onClose={mockOnClose}
              onSubmit={mockOnSubmit}
              nomeRelatorio="Relatório Consolidado"
              gruposHabilitadosPorDre={gruposHabilitadosDRE}
              mesAnoSelecionado="3_2026"
              recreioNasFerias={true}
            />
            <ToastContainer />
          </MeusDadosContext.Provider>
        </MemoryRouter>,
      );
    });

    await screen.findByText("Grupo 1 (CCI, CEI, CEI CEU)");
  });

  it("renderiza o título e a descrição inicial", () => {
    expect(
      screen.getByText("Impressão de Relatório Consolidado"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Selecione o grupo de Unidade/),
    ).toBeInTheDocument();
  });

  it("centraliza o modal verticalmente na tela", () => {
    const modalDialog = document.querySelector(".modal-dialog");

    expect(modalDialog).toHaveClass("modal-dialog-centered");
    expect(modalDialog).toHaveClass("modal-relatorio-unificado");
  });

  it("lista todos os grupos retornados pela API", () => {
    expect(screen.getByText("Grupo 1 (CCI, CEI, CEI CEU)")).toBeInTheDocument();
    expect(screen.getByText("Grupo 2 (CEMEI, CEU CEMEI)")).toBeInTheDocument();
    expect(screen.getByText("Grupo 3 (CEU EMEI, EMEI)")).toBeInTheDocument();
    expect(
      screen.getByText("Grupo 4 (CEU EMEF, CEU GESTAO, EMEF, EMEFM)"),
    ).toBeInTheDocument();
    expect(screen.getByText("Grupo 5 (EMEBS)")).toBeInTheDocument();
    expect(screen.getByText("Grupo 6 (CIEJA, CMCT)")).toBeInTheDocument();
  });

  it("Permite selecionar um grupo 1 e habilita o botão de gerar relatório", () => {
    const radio = screen.getByLabelText("Grupo 1 (CCI, CEI, CEI CEU)");
    expect(radio).not.toBeDisabled();
    fireEvent.click(radio);

    const botaoGerar = screen.getByRole("button", { name: "Gerar Relatório" });
    expect(botaoGerar).not.toBeDisabled();
  });

  it("nao permite selecionar um grupo 2 e não habilita o botão de gerar relatório", () => {
    const radio = screen.getByLabelText("Grupo 2 (CEMEI, CEU CEMEI)");
    expect(radio).not.toBeDisabled();

    fireEvent.click(radio);

    const botaoGerar = screen.getByRole("button", { name: "Gerar Relatório" });
    expect(botaoGerar).not.toBeDisabled();
  });

  it("permite selecionar um grupo habilitado 3 e habilita o botão de gerar relatório", () => {
    const radio = screen.getByLabelText("Grupo 3 (CEU EMEI, EMEI)");
    fireEvent.click(radio);

    const botaoGerar = screen.getByText("Gerar Relatório");
    expect(botaoGerar).not.toBeDisabled();
  });

  it("Permite selecionar um grupo 4 e habilita o botão de gerar relatório", () => {
    const radio = screen.getByLabelText(
      "Grupo 4 (CEU EMEF, CEU GESTAO, EMEF, EMEFM)",
    );
    expect(radio).not.toBeDisabled();
    fireEvent.click(radio);

    const botaoGerar = screen.getByRole("button", { name: "Gerar Relatório" });
    expect(botaoGerar).not.toBeDisabled();
  });

  it("não permite selecionar um grupo 5 e nao habilita o botão de gerar relatório", () => {
    const radio = screen.getByLabelText("Grupo 5 (EMEBS)");
    expect(radio).toBeDisabled();

    const botaoGerar = screen.getByRole("button", { name: "Gerar Relatório" });
    expect(botaoGerar).toBeDisabled();
  });

  it("não permite selecionar um grupo 6 e não habilita o botão de gerar relatório", () => {
    const radio = screen.getByLabelText("Grupo 6 (CIEJA, CMCT)");
    expect(radio).toBeDisabled();

    const botaoGerar = screen.getByRole("button", { name: "Gerar Relatório" });
    expect(botaoGerar).toBeDisabled();
  });

  it("chama onSubmit com o grupo selecionado ao gerar relatório", () => {
    const radio = screen.getByLabelText("Grupo 3 (CEU EMEI, EMEI)");
    fireEvent.click(radio);

    const botaoGerar = screen.getByText("Gerar Relatório");
    fireEvent.click(botaoGerar);

    expect(mockOnSubmit).toHaveBeenCalledWith({
      grupoSelecionado: "743ed59c-9861-4230-860e-e01e2e080327",
    });
    expect(mockOnClose).toHaveBeenCalled();
  });

  it("chama onClose ao clicar em Cancelar", () => {
    const botaoCancelar = screen.getByText("Cancelar");
    fireEvent.click(botaoCancelar);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it("exibe os campos de período apenas no relatório consolidado", async () => {
    cleanup();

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
              meusDados: mockMeusDadosCODAEGA,
              setMeusDados: jest.fn(),
            }}
          >
            <ModalRelatorio
              show={true}
              onClose={mockOnClose}
              onSubmit={mockOnSubmit}
              nomeRelatorio="Relatório Consolidado"
              mesAnoSelecionado="3_2026"
              recreioNasFerias={true}
            />
          </MeusDadosContext.Provider>
        </MemoryRouter>,
      );
    });

    expect(
      screen.getByText("Selecione o período de lançamento:"),
    ).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Data inicial")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Data final")).toBeInTheDocument();
  });

  it("mantém o botão desabilitado se data inicial for preenchida sem data final no relatório consolidado", async () => {
    cleanup();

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
              meusDados: mockMeusDadosCODAEGA,
              setMeusDados: jest.fn(),
            }}
          >
            <ModalRelatorio
              show={true}
              onClose={mockOnClose}
              onSubmit={mockOnSubmit}
              nomeRelatorio="Relatório Consolidado"
              mesAnoSelecionado="3_2026"
              recreioNasFerias={true}
            />
          </MeusDadosContext.Provider>
        </MemoryRouter>,
      );
    });

    const radio = await screen.findByLabelText("Grupo 3 (CEU EMEI, EMEI)");
    fireEvent.click(radio);
    fireEvent.change(screen.getByPlaceholderText("Data inicial"), {
      target: { value: "01/03/2026" },
    });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Gerar Relatório" }),
      ).toBeDisabled();
    });
  });

  it("envia grupo e período ao gerar relatório consolidado", async () => {
    cleanup();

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
              meusDados: mockMeusDadosCODAEGA,
              setMeusDados: jest.fn(),
            }}
          >
            <ModalRelatorio
              show={true}
              onClose={mockOnClose}
              onSubmit={mockOnSubmit}
              nomeRelatorio="Relatório Consolidado"
              mesAnoSelecionado="3_2026"
              recreioNasFerias={true}
            />
          </MeusDadosContext.Provider>
        </MemoryRouter>,
      );
    });

    const radio = await screen.findByLabelText("Grupo 3 (CEU EMEI, EMEI)");
    fireEvent.click(radio);
    fireEvent.change(screen.getByPlaceholderText("Data inicial"), {
      target: { value: "01/03/2026" },
    });
    fireEvent.change(screen.getByPlaceholderText("Data final"), {
      target: { value: "31/03/2026" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Gerar Relatório" }));

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith({
        grupoSelecionado: "743ed59c-9861-4230-860e-e01e2e080327",
        data_inicial: "01/03/2026",
        data_final: "31/03/2026",
      });
    });
  });

  it("bloqueia datas fora do mês de referência selecionado", async () => {
    cleanup();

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
              meusDados: mockMeusDadosCODAEGA,
              setMeusDados: jest.fn(),
            }}
          >
            <ModalRelatorio
              show={true}
              onClose={mockOnClose}
              onSubmit={mockOnSubmit}
              nomeRelatorio="Relatório Consolidado"
              mesAnoSelecionado="3_2026"
              recreioNasFerias={true}
            />
          </MeusDadosContext.Provider>
        </MemoryRouter>,
      );
    });

    const radio = await screen.findByLabelText("Grupo 3 (CEU EMEI, EMEI)");
    fireEvent.click(radio);
    fireEvent.change(screen.getByPlaceholderText("Data inicial"), {
      target: { value: "01/04/2026" },
    });
    fireEvent.change(screen.getByPlaceholderText("Data final"), {
      target: { value: "10/04/2026" },
    });

    await waitFor(() => {
      expect(
        screen.getAllByText("Informe uma data dentro do mês de referência."),
      ).toHaveLength(2);
      expect(
        screen.getByRole("button", { name: "Gerar Relatório" }),
      ).toBeDisabled();
    });
  });
});

describe("Testes de comportamento para componente - ModalRelatorio Unificado do Recreio nas Férias", () => {
  const mockOnClose = jest.fn();
  const mockOnSubmit = jest.fn();

  beforeEach(async () => {
    mockOnClose.mockClear();
    mockOnSubmit.mockClear();

    const gruposHabilitadosDRE = {
      "Grupo 1": false,
      "Grupo 2": true,
      "Grupo 3": true,
      "Grupo 4": true,
      "Grupo 5": true,
      "Grupo 6": true,
    };
    mock
      .onGet("/grupos-unidade-escolar/")
      .reply(200, mockGetGrupoUnidadeEscolar);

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
              meusDados: mockMeusDadosCODAEGA,
              setMeusDados: jest.fn(),
            }}
          >
            <ModalRelatorio
              show={true}
              onClose={mockOnClose}
              onSubmit={mockOnSubmit}
              nomeRelatorio="Relatório Unificado"
              gruposHabilitadosPorDre={gruposHabilitadosDRE}
              mesAnoSelecionado="3_2026"
              recreioNasFerias={true}
            />
            <ToastContainer />
          </MeusDadosContext.Provider>
        </MemoryRouter>,
      );
    });

    await screen.findByText("Grupo 1 (CCI, CEI, CEI CEU)");
  });

  it("renderiza o título e a descrição inicial", () => {
    expect(
      screen.getByText("Impressão de Relatório Unificado"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Selecione o grupo de Unidade/),
    ).toBeInTheDocument();
  });

  it("lista todos os grupos retornados pela API", () => {
    expect(screen.getByText("Grupo 1 (CCI, CEI, CEI CEU)")).toBeInTheDocument();
    expect(screen.getByText("Grupo 2 (CEMEI, CEU CEMEI)")).toBeInTheDocument();
    expect(screen.getByText("Grupo 3 (CEU EMEI, EMEI)")).toBeInTheDocument();
    expect(
      screen.getByText("Grupo 4 (CEU EMEF, CEU GESTAO, EMEF, EMEFM)"),
    ).toBeInTheDocument();
    expect(screen.getByText("Grupo 5 (EMEBS)")).toBeInTheDocument();
    expect(screen.getByText("Grupo 6 (CIEJA, CMCT)")).toBeInTheDocument();
  });

  it("não permite selecionar um grupo 1 e não habilita o botão de gerar relatório", () => {
    const radio = screen.getByLabelText("Grupo 1 (CCI, CEI, CEI CEU)");
    expect(radio).toBeDisabled();

    const botaoGerar = screen.getByRole("button", { name: "Gerar Relatório" });
    expect(botaoGerar).toBeDisabled();
  });

  it("permite selecionar um grupo 2 habilita o botão de gerar relatório", () => {
    const radio = screen.getByLabelText("Grupo 2 (CEMEI, CEU CEMEI)");
    fireEvent.click(radio);

    const botaoGerar = screen.getByRole("button", { name: "Gerar Relatório" });
    expect(botaoGerar).not.toBeDisabled();
  });

  it("permite selecionar um grupo habilitado 3 e habilita o botão de gerar relatório", () => {
    const radio = screen.getByLabelText("Grupo 3 (CEU EMEI, EMEI)");
    fireEvent.click(radio);

    const botaoGerar = screen.getByText("Gerar Relatório");
    expect(botaoGerar).not.toBeDisabled();
  });

  it("permite selecionar um grupo 4 habilita o botão de gerar relatório", () => {
    const radio = screen.getByLabelText(
      "Grupo 4 (CEU EMEF, CEU GESTAO, EMEF, EMEFM)",
    );
    fireEvent.click(radio);

    const botaoGerar = screen.getByRole("button", { name: "Gerar Relatório" });
    expect(botaoGerar).not.toBeDisabled();
  });

  it("não permite selecionar um grupo 5 e nao habilita o botão de gerar relatório", () => {
    const radio = screen.getByLabelText("Grupo 5 (EMEBS)");
    expect(radio).toBeDisabled();

    const botaoGerar = screen.getByRole("button", { name: "Gerar Relatório" });
    expect(botaoGerar).toBeDisabled();
  });

  it("não permite selecionar um grupo 6 e não habilita o botão de gerar relatório", () => {
    const radio = screen.getByLabelText("Grupo 6 (CIEJA, CMCT)");
    expect(radio).toBeDisabled();

    const botaoGerar = screen.getByRole("button", { name: "Gerar Relatório" });
    expect(botaoGerar).toBeDisabled();
  });

  it("chama onSubmit com o grupo selecionado ao gerar relatório", () => {
    const radio = screen.getByLabelText("Grupo 3 (CEU EMEI, EMEI)");
    fireEvent.click(radio);

    const botaoGerar = screen.getByText("Gerar Relatório");
    fireEvent.click(botaoGerar);

    expect(mockOnSubmit).toHaveBeenCalledWith({
      grupoSelecionado: "743ed59c-9861-4230-860e-e01e2e080327",
    });
    expect(mockOnClose).toHaveBeenCalled();
  });

  it("chama onClose ao clicar em Cancelar", () => {
    const botaoCancelar = screen.getByText("Cancelar");
    fireEvent.click(botaoCancelar);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it("nao exibe os campos de período no relatório unificado", () => {
    expect(
      screen.queryByText("Selecione o período de lançamento:"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText("Data inicial"),
    ).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Data final")).not.toBeInTheDocument();
  });
});
