import "@testing-library/jest-dom";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Form } from "react-final-form";
import { TabelaFaixasCEMEI } from "../../componentes/TabelaFaixasCEMEI";

describe("TabelaFaixasCEMEI", () => {
  const periodoUuid = "periodo-integral";
  const periodo = {
    nome: "INTEGRAL",
    background: "#ffffff",
    borderColor: "#000000",
    EMEI: "2",
    CEI: [
      {
        uuid: "faixa-0",
        faixa: "0 a 11 meses",
        inicio: 0,
        quantidade_alunos: 2,
      },
      {
        uuid: "faixa-1",
        faixa: "01 ano a 03 anos e 11 meses",
        inicio: 12,
        quantidade_alunos: 3,
      },
    ],
  };
  const vinculos = [
    {
      tipo_unidade_escolar: { iniciais: "CEI DIRET" },
      periodo_escolar: { nome: "INTEGRAL", uuid: periodoUuid },
    },
    {
      tipo_unidade_escolar: { iniciais: "EMEI" },
      periodo_escolar: { nome: "INTEGRAL", uuid: periodoUuid },
    },
  ];
  const alimentos = [
    {
      periodo_escolar: { nome: "INTEGRAL" },
      tipos_alimentacao: [{ nome: "Almoço", uuid: "alimento-1" }],
    },
  ];
  const substitutos = [
    {
      periodo_escolar: { nome: "INTEGRAL" },
      tipos_alimentacao: [{ nome: "Lanche", uuid: "substituto-1" }],
    },
  ];
  const initialValues = {
    alunos_cei_e_ou_emei: "TODOS",
    motivo: "motivo-lanche-emergencial",
    alterar_dia: "01/01/2030",
    substituicoes: [
      {
        checked: true,
        periodo_uuid: periodoUuid,
        cei: {
          tipos_alimentacao_de: ["alimento-1"],
          faixas_etarias: [],
        },
        emei: {
          tipos_alimentacao_de: ["alimento-1"],
          quantidade_alunos: "0",
        },
      },
    ],
  };

  it("atualiza a validação após informar quantidades de CEI e EMEI", async () => {
    render(
      <Form onSubmit={jest.fn()} initialValues={initialValues}>
        {({ form, values }) => (
          <TabelaFaixasCEMEI
            values={values}
            form={form}
            periodo={periodo}
            periodoIndice={0}
            vinculos={vinculos}
            alimentosCEI={alimentos}
            alimentosEMEI={alimentos}
            substitutosCEI={substitutos}
            substitutosEMEI={substitutos}
            ehLancheEmergencial={true}
          />
        )}
      </Form>,
    );

    await act(async () => {
      fireEvent.change(
        screen.getByTestId(
          "substituicoes[0][cei][faixas_etarias][1][quantidade_alunos]",
        ),
        { target: { value: "1" } },
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    await act(async () => {
      fireEvent.change(
        screen.getByTestId("substituicoes[0][emei][quantidade_alunos]"),
        { target: { value: "1" } },
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(
      screen.getByTestId(
        "substituicoes[0][cei][faixas_etarias][1][quantidade_alunos]",
      ),
    ).toHaveValue(1);
    expect(
      screen.getByTestId("substituicoes[0][emei][quantidade_alunos]"),
    ).toHaveValue(1);
  });
});
