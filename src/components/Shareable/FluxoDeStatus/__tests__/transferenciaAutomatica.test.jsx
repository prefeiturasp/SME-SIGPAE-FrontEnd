import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import React from "react";
import { FluxoDeStatus } from "../index";
import { fluxoDietaEspecialPartindoEscola, tipoDeStatus } from "../helper";
import FluxoDeStatusDieta from "src/components/screens/DietaEspecial/Relatorio/componentes/CorpoRelatorio/FluxoDeStatusDieta";

const logsDieta = [
  {
    status_evento_explicacao: "Solicitação Realizada",
    criado_em: "15/12/2026 15:56:02",
    usuario: {
      tipo_usuario: "escola",
      registro_funcional: "44331733637",
      nome: "escola emef teste",
    },
  },
  {
    status_evento_explicacao: "Transferida automaticamente",
    criado_em: "16/12/2026 21:33:01",
    usuario: {
      tipo_usuario: "codae",
      registro_funcional: "",
      nome: "System Admin",
    },
  },
];

describe("Transferência automática - FluxoDeStatus", () => {
  it("mantém o evento Transferida automaticamente como prosseguimento", () => {
    expect(tipoDeStatus("Transferida automaticamente")).toBe("prosseguiu");
  });

  it("exibe o nome da escola de origem na bolinha de Solicitação Realizada", () => {
    render(
      <FluxoDeStatus
        listaDeStatus={logsDieta}
        fluxo={fluxoDietaEspecialPartindoEscola}
        eh_dieta_especial
        nome_escola_origem="EMEF PERICLES EUGENIO DA SILVA RAMOS"
      />,
    );

    expect(
      screen.getByText("EMEF PERICLES EUGENIO DA SILVA RAMOS"),
    ).toBeInTheDocument();
    expect(screen.queryByText("escola emef teste")).not.toBeInTheDocument();
    expect(screen.queryByText(/44331733637/)).not.toBeInTheDocument();
    expect(screen.getByText("System Admin")).toBeInTheDocument();
  });

  it("mantém os dados do usuário quando não é dieta transferida", () => {
    render(
      <FluxoDeStatus
        listaDeStatus={logsDieta}
        fluxo={fluxoDietaEspecialPartindoEscola}
        eh_dieta_especial
      />,
    );

    const progressbar = screen.getByTestId("progressbar");
    expect(progressbar).toHaveTextContent("RF: 44331733637");
    expect(progressbar).toHaveTextContent("escola emef teste");
  });

  it("não exibe nome da escola de origem para logs que não são Solicitação Realizada", () => {
    render(
      <FluxoDeStatus
        listaDeStatus={logsDieta}
        fluxo={fluxoDietaEspecialPartindoEscola}
        eh_dieta_especial
        nome_escola_origem="EMEF PERICLES EUGENIO DA SILVA RAMOS"
      />,
    );

    expect(screen.getByText("System Admin")).toBeInTheDocument();
    expect(screen.queryByText("RF:")).not.toBeInTheDocument();
  });

  it("FluxoDeStatusDieta passa o nome apenas quando dieta_origem existe", () => {
    const { rerender } = render(
      <FluxoDeStatusDieta
        logs={logsDieta}
        dieta_origem={123}
        nome_escola_dieta_origem="EMEF PERICLES EUGENIO DA SILVA RAMOS"
      />,
    );

    expect(
      screen.getByText("EMEF PERICLES EUGENIO DA SILVA RAMOS"),
    ).toBeInTheDocument();

    rerender(
      <FluxoDeStatusDieta
        logs={logsDieta}
        dieta_origem={null}
        nome_escola_dieta_origem="EMEF PERICLES EUGENIO DA SILVA RAMOS"
      />,
    );

    expect(screen.getByTestId("progressbar")).toHaveTextContent(
      "escola emef teste",
    );
  });
});
