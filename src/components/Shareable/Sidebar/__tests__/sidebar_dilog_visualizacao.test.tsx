import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { PERFIL, TIPO_PERFIL } from "src/constants/shared";
import { localStorageMock } from "src/mocks/localStorageMock";
import { SidebarContent } from "../SidebarContent";

describe("Menu lateral para DILOG_VISUALIZACAO", () => {
  beforeEach(() => {
    Object.defineProperty(global, "localStorage", { value: localStorageMock });
    localStorage.clear();
    localStorage.setItem("perfil", PERFIL.DILOG_VISUALIZACAO);
    localStorage.setItem("tipo_perfil", TIPO_PERFIL.PRE_RECEBIMENTO);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("exibe o link do relatório de cronogramas semanais para DILOG_VISUALIZACAO", () => {
    render(
      <MemoryRouter>
        <SidebarContent />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByTestId("pre-recebimento"));
    fireEvent.click(screen.getByTestId("relatorios-pr"));

    expect(
      screen.getByRole("link", { name: "Cronogramas Semanais", exact: true }),
    ).toHaveAttribute("href", "/pre-recebimento/relatorio-cronograma-semanal/");
  });
});
