import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { TemaContext } from "src/context/TemaContext";
import Breadcrumb from "../index";

const mockNavigate = jest.fn();

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

describe("Breadcrumb", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("marca o link Início como ativo quando não há item atual", () => {
    render(
      <MemoryRouter>
        <Breadcrumb home="/" atual={undefined} />
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: /Início/i })).toHaveClass(
      "home",
      "is-active",
    );
  });

  it("navega ao clicar em um item anterior com navigate_to", () => {
    render(
      <MemoryRouter>
        <Breadcrumb
          home="/"
          anteriores={[
            {
              titulo: "Anterior com navegação",
              href: "#",
              navigate_to: -1,
            },
            { titulo: "Anterior sem navegação", href: "#" },
          ]}
          atual={{ href: "#", titulo: "Atual" }}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText("Anterior com navegação"));
    expect(mockNavigate).toHaveBeenCalledWith(-1);

    mockNavigate.mockClear();
    fireEvent.click(screen.getByText("Anterior sem navegação"));
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("alterna o tema pelo clique e pelo teclado no botão Contraste", () => {
    const mudarTema = jest.fn();

    render(
      <TemaContext.Provider value={{ tema: "light-content", mudarTema }}>
        <MemoryRouter>
          <Breadcrumb home="/" atual={{ href: "#", titulo: "Atual" }} />
        </MemoryRouter>
      </TemaContext.Provider>,
    );

    const botaoContraste = screen
      .getByText("Contraste")
      .closest('[role="button"]');

    fireEvent.click(botaoContraste);
    expect(mudarTema).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(botaoContraste, { key: "Enter" });
    expect(mudarTema).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(botaoContraste, { key: " " });
    expect(mudarTema).toHaveBeenCalledTimes(3);

    fireEvent.keyDown(botaoContraste, { key: "a" });
    expect(mudarTema).toHaveBeenCalledTimes(3);
  });
});
