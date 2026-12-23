import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter } from "react-router-dom";

import MenuRecebimento from "../MenuRecebimento";
import { SidebarContent } from "../../SidebarContent";
import {
  DOCUMENTOS_PAGAMENTO,
  FICHA_RECEBIMENTO,
  RECEBIMENTO,
} from "src/configs/constants";
import { PERFIL, TIPO_SERVICO } from "src/constants/shared";

describe("MenuRecebimento e SidebarContent - Documentos de Pagamento", () => {
  afterEach(() => {
    localStorage.clear();
  });

  it.each([
    { nome: "ADMINISTRADOR_EMPRESA", perfil: PERFIL.ADMINISTRADOR_EMPRESA },
    { nome: "USUARIO_EMPRESA", perfil: PERFIL.USUARIO_EMPRESA },
  ])(
    "exibe menu Recebimento com apenas Documentos de Pagamento para fornecedor $nome",
    ({ perfil }) => {
      localStorage.setItem("perfil", perfil);
      localStorage.setItem("tipo_servico", TIPO_SERVICO.FORNECEDOR);

      render(
        <MemoryRouter>
          <SidebarContent />
        </MemoryRouter>,
      );

      expect(screen.getByText("Recebimento")).toBeInTheDocument();
      const linkPagamento = screen.getByText("Documentos de Pagamento");
      expect(linkPagamento.closest("a")).toHaveAttribute(
        "href",
        `/${RECEBIMENTO}/${DOCUMENTOS_PAGAMENTO}`,
      );
      expect(
        screen.queryByText("Ficha de Recebimento"),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText("Questões por Produto"),
      ).not.toBeInTheDocument();
    },
  );

  it("não exibe Documentos de Pagamento para DILOG_QUALIDADE e mantém Ficha de Recebimento", () => {
    localStorage.setItem("perfil", PERFIL.DILOG_QUALIDADE);

    render(
      <MemoryRouter>
        <MenuRecebimento activeMenu="" onSubmenuClick={jest.fn()} />
      </MemoryRouter>,
    );

    expect(
      screen.queryByText("Documentos de Pagamento"),
    ).not.toBeInTheDocument();
    const linkFicha = screen.getByText("Ficha de Recebimento");
    expect(linkFicha.closest("a")).toHaveAttribute(
      "href",
      `/${RECEBIMENTO}/${FICHA_RECEBIMENTO}`,
    );
  });

  it("não exibe menu Recebimento para terceirizada não fornecedora", () => {
    localStorage.setItem("perfil", PERFIL.ADMINISTRADOR_EMPRESA);
    localStorage.setItem("tipo_servico", TIPO_SERVICO.TERCEIRIZADA);

    render(
      <MemoryRouter>
        <SidebarContent />
      </MemoryRouter>,
    );

    expect(
      screen.queryByText("Documentos de Pagamento"),
    ).not.toBeInTheDocument();
  });
});
