import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";

import { ModalCadastroEdital } from "../ModalCadastroEdital";

jest.mock("src/components/Shareable/Botao", () => {
  const React = require("react");
  return {
    __esModule: true,
    default: ({ texto, onClick, disabled, type }: any) =>
      React.createElement(
        "button",
        {
          type: type || "button",
          onClick,
          disabled,
        },
        texto,
      ),
  };
});

const LOTE_1_UUID = "11111111-1111-4111-8111-111111111111";
const LOTE_2_UUID = "22222222-2222-4222-8222-222222222222";
const DRE_1_UUID = "33333333-3333-4333-8333-333333333333";
const DRE_2_UUID = "44444444-4444-4444-8444-444444444444";
const EMPRESA_UUID = "55555555-5555-4555-8555-555555555555";

const lotes = [
  { uuid: LOTE_1_UUID, nome: "Lote 01" },
  { uuid: LOTE_2_UUID, nome: "Lote 02" },
] as any;

const DREs = [
  { uuid: DRE_1_UUID, nome: "DRE Norte" },
  { uuid: DRE_2_UUID, nome: "DRE Sul" },
] as any;

const empresas = [
  { uuid: EMPRESA_UUID, nome_fantasia: "Empresa de Teste" },
] as any;

const values = {
  tipo_contratacao: "Pregão",
  numero: "EDITAL-001",
  processo: "PROCESSO-001",
  objeto: "Fornecimento de alimentos",
  contratos: [
    {
      numero: "CONTRATO-001",
      processo: "PROCESSO-CONTRATO-001",
      data_proposta: "01/01/2026",
      lotes: [LOTE_1_UUID, LOTE_2_UUID],
      diretorias_regionais: [DRE_1_UUID],
      terceirizada: EMPRESA_UUID,
      vigencias: [
        { data_inicial: "01/01/2026", data_final: "31/12/2026" },
        { data_inicial: "01/01/2027", data_final: "31/12/2027" },
      ],
    },
  ],
} as any;

describe("ModalCadastroEdital", () => {
  let onSubmit: jest.Mock;
  let closeModal: jest.Mock;

  beforeEach(() => {
    onSubmit = jest.fn();
    closeModal = jest.fn();
  });

  const renderizar = (overrides: any = {}) =>
    render(
      <ModalCadastroEdital
        showModal
        closeModal={closeModal}
        submitting={false}
        values={values}
        onSubmit={onSubmit}
        lotes={lotes}
        DREs={DREs}
        empresas={empresas}
        {...overrides}
      />,
    );

  it("não renderiza quando showModal é falso", () => {
    renderizar({ showModal: false });

    expect(
      screen.queryByText("Deseja Cadastrar um novo contrato?"),
    ).not.toBeInTheDocument();
  });

  it("exibe o resumo do edital e dos contratos", () => {
    renderizar();

    expect(
      screen.getByText("Deseja Cadastrar um novo contrato?"),
    ).toBeInTheDocument();
    expect(screen.getByText("Pregão")).toBeInTheDocument();
    expect(screen.getByText("EDITAL-001")).toBeInTheDocument();
    expect(screen.getAllByText("PROCESSO-001").length).toBeGreaterThan(0);
    expect(screen.getByText("Fornecimento de alimentos")).toBeInTheDocument();

    expect(screen.getByText("CONTRATO-001")).toBeInTheDocument();
    expect(screen.getByText("PROCESSO-CONTRATO-001")).toBeInTheDocument();
    expect(screen.getByText("01/01/2026")).toBeInTheDocument();

    expect(screen.getByText(/Lote 01;/)).toBeInTheDocument();
    expect(screen.getByText(/Lote 02;/)).toBeInTheDocument();
    expect(screen.getByText(/DRE Norte;/)).toBeInTheDocument();
    expect(screen.getByText("Empresa de Teste")).toBeInTheDocument();

    expect(
      screen.getByText(/De 01\/01\/2026 até 31\/12\/2026/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/De 01\/01\/2027 até 31\/12\/2027/),
    ).toBeInTheDocument();
  });

  it("aciona closeModal ao clicar em Não", () => {
    renderizar();

    fireEvent.click(screen.getByRole("button", { name: "Não" }));

    expect(closeModal).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("aciona onSubmit com os valores ao clicar em Sim", () => {
    renderizar();

    fireEvent.click(screen.getByRole("button", { name: "Sim" }));

    expect(onSubmit).toHaveBeenCalledWith(values);
  });

  it("desabilita o botão Sim enquanto submitting é verdadeiro", () => {
    renderizar({ submitting: true });

    expect(screen.getByRole("button", { name: "Sim" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Não" })).not.toBeDisabled();
  });
});
