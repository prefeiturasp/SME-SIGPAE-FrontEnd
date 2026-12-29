import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ComponenteLogin } from "../components/Login";

describe("Testes do componente de Login", () => {
  const setup = () => {
    const setComponenteRenderizado = jest.fn();
    const setTexto = jest.fn();

    render(
      <MemoryRouter>
        <ComponenteLogin
          setComponenteRenderizado={setComponenteRenderizado}
          setTexto={setTexto}
        />
      </MemoryRouter>,
    );

    return { setComponenteRenderizado, setTexto };
  };

  it("abre e fecha o modal Como Acessar", async () => {
    setup();

    expect(screen.queryByText("Como acessar o SIGPAE")).not.toBeInTheDocument();

    fireEvent.click(screen.getByText("Como Acessar?"));

    expect(
      await screen.findByText("Como acessar o SIGPAE"),
    ).toBeInTheDocument();

    fireEvent.click(document.querySelector(".btn-close"));

    await waitFor(() => {
      expect(
        screen.queryByText("Como acessar o SIGPAE"),
      ).not.toBeInTheDocument();
    });
  });

  it("navega para a recuperação de senha ao clicar em Esqueci minha senha", () => {
    const { setComponenteRenderizado, setTexto } = setup();

    fireEvent.click(screen.getByText("Esqueci minha senha"));

    expect(setComponenteRenderizado).toHaveBeenCalledWith("recuperarSenha");
    expect(setTexto).toHaveBeenCalledWith("Recuperação de Senha");
  });
});
