import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import arrayMutators from "final-form-arrays";
import fs from "fs";
import path from "path";
import React from "react";
import { Form } from "react-final-form";
import SubstituicoesField from "../SubstituicoesField";

const alimentos = [
  { id: 648, nome: "CARNE SUÍNA", ativo: true },
  { id: 489, nome: "ABACATE", ativo: true },
];

const produtos = [
  {
    id: 496,
    nome: "CARNE BOVINA",
    uuid: "cd5bc863-a165-401a-8fbc-e3ffff013b4f",
    ativo: true,
  },
  {
    id: 722,
    nome: "OVO",
    uuid: "8bb2e937-a82c-4e97-bd9a-c54cfb7a1ce6",
    ativo: true,
  },
];

const initialValues = {
  substituicoes: [
    {
      id: 1,
      alimento: "648",
      tipo: "S",
      substitutos: ["cd5bc863-a165-401a-8fbc-e3ffff013b4f"],
    },
  ],
};

const renderWithForm = (values = initialValues) =>
  render(
    <Form
      onSubmit={jest.fn()}
      initialValues={values}
      mutators={{ ...arrayMutators }}
      render={({ form, handleSubmit, values: formValues }) => (
        <form onSubmit={handleSubmit}>
          <SubstituicoesField
            alimentos={alimentos}
            produtos={produtos}
            form={form}
            values={formValues}
            required
          />
        </form>
      )}
    />,
  );

const resolverCaminhoFrontend = (caminhoRelativo) => {
  const caminhoDireto = path.resolve(process.cwd(), caminhoRelativo);
  if (fs.existsSync(caminhoDireto)) {
    return caminhoDireto;
  }
  return path.resolve(process.cwd(), "SME-SIGPAE-FrontEnd", caminhoRelativo);
};

describe("FormAutorizaDietaEspecial - SubstituicoesField", () => {
  it("exibe 'Campo obrigatório' em Alimento e Isenção/Substituição na nova linha após clicar em Adicionar Item e submeter", async () => {
    const { container } = renderWithForm();

    const addButton = screen.getByRole("button", { name: "Adicionar Item" });
    fireEvent.click(addButton);

    const formElement = container.querySelector("form");
    fireEvent.submit(formElement);

    await waitFor(() => {
      const linhas = container.querySelectorAll(".substituicoes-item-row");
      expect(linhas).toHaveLength(2);

      expect(
        linhas[0].querySelector(".select-produto .ant-form-item-explain-error"),
      ).toBeNull();
      expect(linhas[0].querySelector(".select .error-message")).toBeNull();

      const erroAlimento = linhas[1].querySelector(
        ".select-produto .ant-form-item-explain-error",
      );
      const erroTipo = linhas[1].querySelector(".select .error-message");

      expect(erroAlimento).toHaveTextContent("Campo obrigatório");
      expect(erroTipo).toHaveTextContent("Campo obrigatório");
    });
  });

  it("exibe mensagens de validação simultaneamente em múltiplos novos itens sem comprometer os itens existentes", async () => {
    const { container } = renderWithForm();

    const addButton = screen.getByRole("button", { name: "Adicionar Item" });
    fireEvent.click(addButton);
    fireEvent.click(addButton);

    const formElement = container.querySelector("form");
    fireEvent.submit(formElement);

    await waitFor(() => {
      const linhas = container.querySelectorAll(".substituicoes-item-row");
      expect(linhas).toHaveLength(3);

      expect(
        linhas[0].querySelector(".select-produto .ant-form-item-explain-error"),
      ).toBeNull();
      expect(linhas[0].querySelector(".select .error-message")).toBeNull();

      [linhas[1], linhas[2]].forEach((linha) => {
        expect(
          linha.querySelector(".select-produto .ant-form-item-explain-error"),
        ).toHaveTextContent("Campo obrigatório");
        expect(linha.querySelector(".select .error-message")).toHaveTextContent(
          "Campo obrigatório",
        );
      });
    });
  });

  it("padroniza o posicionamento e a tipografia da validação do campo Alimento nos estilos de SubstituicoesField", () => {
    const estilos = [
      "src/components/screens/DietaEspecial/Relatorio/componentes/FormAutorizaDietaEspecial/componentes/SubstituicoesField/style.scss",
      "src/components/screens/DietaEspecial/CadastroProtocoloPadraoDietaEsp/componentes/SubstituicoesField/style.scss",
    ];

    estilos.forEach((caminhoRelativo) => {
      const conteudo = fs.readFileSync(
        resolverCaminhoFrontend(caminhoRelativo),
        "utf8",
      );

      expect(conteudo).not.toMatch(
        /\.ant-form-item-control\s*\{[^}]*line-height:\s*0/s,
      );
      expect(conteudo).toContain(".substituicoes-item-row");
      expect(conteudo).toMatch(
        /\.ant-select-selector\s*\{[^}]*margin-top:\s*0;[^}]*height:\s*38px;/s,
      );
      expect(conteudo).toMatch(
        /\.ant-form-item-explain\s*\{[^}]*padding-top:\s*5px;[^}]*font-size:\s*12px;[^}]*line-height:\s*1\.5;[^}]*font-family:\s*"Roboto",\s*sans-serif;/s,
      );
      expect(conteudo).toMatch(
        /\.ant-form-item-explain-error\s*\{[^}]*color:\s*\$red;/s,
      );
    });
  });
});
