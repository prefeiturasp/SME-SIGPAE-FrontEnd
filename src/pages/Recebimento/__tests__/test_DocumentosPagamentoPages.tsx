import "@testing-library/jest-dom";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import DocumentosPagamentoPage from "src/pages/Recebimento/DocumentosPagamento/DocumentosPagamentoPage";
import CadastroDocumentosPagamentoPage from "src/pages/Recebimento/DocumentosPagamento/CadastroDocumentosPagamentoPage";
import {
  CADASTRO_DOCUMENTOS_PAGAMENTO,
  DOCUMENTOS_PAGAMENTO,
  RECEBIMENTO,
} from "src/configs/constants";
import mock from "src/services/_mock";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

describe("Páginas de Documentos de Pagamento", () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    mock
      .onGet(/\/documentos-de-pagamento\/cronogramas\/?/)
      .reply(200, { results: [] });
  });

  afterEach(() => {
    mock.reset();
  });

  it("renderiza DocumentosPagamentoPage com título, breadcrumb, botão Voltar e botão Cadastrar Pagamentos", async () => {
    await act(async () => {
      render(
        <MemoryRouter>
          <DocumentosPagamentoPage />
        </MemoryRouter>,
      );
    });

    expect(
      document.querySelector(".page-title .texto-titulo"),
    ).toHaveTextContent("Documentos de Pagamento");
    expect(screen.getByText("Início")).toBeInTheDocument();
    expect(screen.getByText("Recebimento")).toBeInTheDocument();

    const botaoVoltar = screen.getByText("Voltar").closest("button");
    expect(botaoVoltar).toBeEnabled();
    fireEvent.click(botaoVoltar);
    expect(mockNavigate).toHaveBeenCalledWith("/");

    const botaoCadastrar = screen
      .getByText("Cadastrar Pagamentos")
      .closest("button");
    expect(botaoCadastrar).toBeEnabled();
    expect(botaoCadastrar.closest("a")).toHaveAttribute(
      "href",
      `/${RECEBIMENTO}/${CADASTRO_DOCUMENTOS_PAGAMENTO}`,
    );
  });

  it("renderiza CadastroDocumentosPagamentoPage com título, breadcrumb e botão Voltar", async () => {
    await act(async () => {
      render(
        <MemoryRouter>
          <CadastroDocumentosPagamentoPage />
        </MemoryRouter>,
      );
    });

    expect(
      document.querySelector(".page-title .texto-titulo"),
    ).toHaveTextContent("Cadastrar Documentos de Pagamento");
    expect(screen.getByText("Início")).toBeInTheDocument();
    expect(screen.getByText("Recebimento")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Documentos de Pagamento" }),
    ).not.toBeInTheDocument();

    const botaoVoltar = screen.getByText("Voltar").closest("button");
    expect(botaoVoltar).toBeEnabled();
    fireEvent.click(botaoVoltar);
    expect(mockNavigate).toHaveBeenCalledWith(
      `/${RECEBIMENTO}/${DOCUMENTOS_PAGAMENTO}`,
    );
  });
});
