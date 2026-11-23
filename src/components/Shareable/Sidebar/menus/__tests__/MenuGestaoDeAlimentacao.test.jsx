import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter } from "react-router-dom";
import {
  CODAE,
  DRE,
  ESCOLA,
  NUTRIMANIFESTACAO,
  NUTRISUPERVISAO,
  TERCEIRIZADA,
  USUARIO_RELATORIOS,
} from "src/configs/constants";
import { MODULO_GESTAO, PERFIL, TIPO_PERFIL } from "src/constants/shared";
import MenuGestaoDeAlimentacao, {
  obterPerfilGestaoAlimentacao,
} from "../MenuGestaoDeAlimentacao";

describe("MenuGestaoDeAlimentacao", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("mapeia todos os perfis corretamente em obterPerfilGestaoAlimentacao", () => {
    localStorage.setItem("perfil", PERFIL.DIRETOR_UE);
    localStorage.setItem("modulo_gestao", MODULO_GESTAO.TERCEIRIZADA);
    expect(obterPerfilGestaoAlimentacao()).toBe(ESCOLA);

    localStorage.clear();
    localStorage.setItem("tipo_perfil", TIPO_PERFIL.DIRETORIA_REGIONAL);
    expect(obterPerfilGestaoAlimentacao()).toBe(DRE);

    localStorage.clear();
    localStorage.setItem(
      "tipo_perfil",
      TIPO_PERFIL.GESTAO_ALIMENTACAO_TERCEIRIZADA,
    );
    expect(obterPerfilGestaoAlimentacao()).toBe(CODAE);

    localStorage.clear();
    localStorage.setItem("tipo_perfil", TIPO_PERFIL.NUTRICAO_MANIFESTACAO);
    expect(obterPerfilGestaoAlimentacao()).toBe(NUTRIMANIFESTACAO);

    localStorage.clear();
    localStorage.setItem("tipo_perfil", TIPO_PERFIL.SUPERVISAO_NUTRICAO);
    expect(obterPerfilGestaoAlimentacao()).toBe(NUTRISUPERVISAO);

    localStorage.clear();
    localStorage.setItem("perfil", PERFIL.USUARIO_RELATORIOS);
    expect(obterPerfilGestaoAlimentacao()).toBe(USUARIO_RELATORIOS);

    localStorage.clear();
    expect(obterPerfilGestaoAlimentacao()).toBe(TERCEIRIZADA);
  });

  it("renderiza o menu de gestão de alimentação para escola terceirizada", () => {
    localStorage.setItem("perfil", PERFIL.ADMINISTRADOR_UE);
    localStorage.setItem("modulo_gestao", MODULO_GESTAO.TERCEIRIZADA);

    render(
      <MemoryRouter>
        <MenuGestaoDeAlimentacao activeMenu="" onSubmenuClick={jest.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByText("Gestão de Alimentação")).toBeInTheDocument();
    expect(screen.getByText("Painel de Solicitações")).toBeInTheDocument();
    expect(screen.getByText("Novas Solicitações")).toBeInTheDocument();
  });
});
