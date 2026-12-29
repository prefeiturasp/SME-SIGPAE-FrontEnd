import "@testing-library/jest-dom";

import React from "react";
import { render, screen, cleanup } from "@testing-library/react";
import ConferenciaDeGuiaComOcorrenciaPage from "../ConferenciaDeGuiaComOcorrenciaPage";

jest.mock("src/components/Shareable/Breadcrumb", () => () => (
  <div data-testid="breadcrumb">Breadcrumb</div>
));

jest.mock(
  "src/components/Shareable/Page/Page",
  () =>
    ({ children, ...props }) => (
      <div
        data-testid="page"
        data-voltar-para={props.voltarPara}
        data-titulo={props.titulo}
      >
        {children}
      </div>
    ),
);

jest.mock(
  "src/components/screens/Logistica/ConferenciaDeGuiaComOcorrencia",
  () => () => (
    <div data-testid="conferencia-de-guia">Conteúdo da Conferência</div>
  ),
);

describe("ConferenciaDeGuiaComOcorrenciaPage", () => {
  afterEach(() => {
    cleanup();
    jest.clearAllMocks();
    window.history.replaceState({}, "", "/");
  });

  it("deve renderizar corretamente com uuid na URL", () => {
    window.history.replaceState({}, "", "/?uuid=123");

    render(<ConferenciaDeGuiaComOcorrenciaPage />);

    expect(screen.getByTestId("page")).toBeInTheDocument();
    expect(screen.getByTestId("breadcrumb")).toBeInTheDocument();
    expect(screen.getByTestId("conferencia-de-guia")).toBeInTheDocument();

    expect(screen.getByTestId("page").getAttribute("data-voltar-para")).toBe(
      "/logistica/conferir-entrega",
    );
    expect(screen.getByTestId("page").getAttribute("data-titulo")).toBe(
      "Conferência da guia de remessa",
    );
  });

  it("deve renderizar corretamente mesmo sem uuid na URL", () => {
    window.history.replaceState({}, "", "/");

    render(<ConferenciaDeGuiaComOcorrenciaPage />);

    expect(screen.getByTestId("page")).toBeInTheDocument();
    expect(screen.getByTestId("breadcrumb")).toBeInTheDocument();
    expect(screen.getByTestId("conferencia-de-guia")).toBeInTheDocument();

    expect(screen.getByTestId("page").getAttribute("data-voltar-para")).toBe(
      "/logistica/conferir-entrega",
    );
    expect(screen.getByTestId("page").getAttribute("data-titulo")).toBe(
      "Conferência da guia de remessa",
    );
  });
});
