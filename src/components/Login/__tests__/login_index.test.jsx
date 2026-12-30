import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Login } from "../index";

describe("Componente Login", () => {
  const renderLogin = (search = "") => {
    window.history.pushState({}, "", search || "/");
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );
  };

  afterEach(() => {
    window.history.pushState({}, "", "/");
  });

  it("renderiza o primeiro acesso quando o parâmetro é informado na URL", () => {
    renderLogin("?componenteRenderizado=primeiroAcesso");

    expect(screen.getByText("Primeiro Acesso")).toBeInTheDocument();
    expect(
      screen.getByText("Atualize sua senha de acesso:"),
    ).toBeInTheDocument();
  });

  it("renderiza o login como fallback para componente desconhecido", () => {
    renderLogin("?componenteRenderizado=desconhecido");

    expect(screen.getByText("Como Acessar?")).toBeInTheDocument();
    expect(screen.getByText("Acessar")).toBeInTheDocument();
  });
});
