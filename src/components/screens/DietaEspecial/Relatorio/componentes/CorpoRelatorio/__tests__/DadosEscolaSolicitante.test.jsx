import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import React from "react";
import { Form } from "react-final-form";
import DadosEscolaSolicitante from "../DadosEscolaSolicitante";

const initialValues = {
  escola: {
    nome: "EMEF PERICLES EUGENIO DA SILVA RAMOS",
    contato: {
      telefone: "1111111111",
      email: "pericles@sme.prefeitura.sp.gov.br",
    },
    diretoria_regional: { nome: "DRE IPIRANGA" },
    lote: { nome: "LOTE ORIGEM" },
    tipo_gestao: { nome: "TERC TOTAL" },
  },
  escola_destino: {
    nome: "EMEBS DESTINO",
    contato: {
      telefone: "2222222222",
      email: "destino@sme.prefeitura.sp.gov.br",
    },
    diretoria_regional: { nome: "DRE SANTO AMARO" },
    lote: { nome: "LOTE DESTINO" },
    tipo_gestao: { nome: "DIRETA" },
  },
};

const renderComponent = (dieta_origem) =>
  render(
    <Form
      onSubmit={jest.fn()}
      initialValues={initialValues}
      render={() => <DadosEscolaSolicitante dieta_origem={dieta_origem} />}
    />,
  );

describe("DadosEscolaSolicitante", () => {
  it("exibe título e dados da escola solicitante em dieta comum", () => {
    renderComponent(null);

    expect(screen.getByText("Dados da Escola Solicitante")).toBeInTheDocument();
    expect(
      screen.getByDisplayValue("EMEF PERICLES EUGENIO DA SILVA RAMOS"),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("1111111111")).toBeInTheDocument();
    expect(
      screen.getByDisplayValue("pericles@sme.prefeitura.sp.gov.br"),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("DRE IPIRANGA")).toBeInTheDocument();
    expect(screen.getByDisplayValue("LOTE ORIGEM")).toBeInTheDocument();
    expect(screen.getByDisplayValue("TERC TOTAL")).toBeInTheDocument();
  });

  it("exibe título de unidade de atendimento e dados da escola de destino em dieta transferida", () => {
    renderComponent(123);

    expect(
      screen.getByText("Dados da Unidade Educacional de Atendimento"),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("EMEBS DESTINO")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2222222222")).toBeInTheDocument();
    expect(
      screen.getByDisplayValue("destino@sme.prefeitura.sp.gov.br"),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("DRE SANTO AMARO")).toBeInTheDocument();
    expect(screen.getByDisplayValue("LOTE DESTINO")).toBeInTheDocument();
    expect(screen.getByDisplayValue("DIRETA")).toBeInTheDocument();

    expect(
      screen.queryByDisplayValue("EMEF PERICLES EUGENIO DA SILVA RAMOS"),
    ).not.toBeInTheDocument();
  });
});
