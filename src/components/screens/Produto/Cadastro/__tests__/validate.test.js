import validate from "../validate";

describe("validate do Cadastro de Produto", () => {
  it("retorna erro global quando especificacoes está ausente", () => {
    expect(validate({}).especificacoes._error).toBe(
      "Os campos de especificações são obrigatórios",
    );
  });

  it("retorna erro global quando especificacoes tem apenas um item vazio", () => {
    expect(validate({ especificacoes: [{}] }).especificacoes._error).toBe(
      "Os campos de especificações são obrigatórios",
    );
  });

  it("não retorna erro quando todas as especificações estão completas", () => {
    expect(
      validate({
        especificacoes: [
          {
            volume: "1",
            unidade_de_medida: "u1",
            embalagem_produto: "e1",
          },
        ],
      }),
    ).toEqual({});
  });

  it("marca os campos faltantes por índice de especificação", () => {
    const erros = validate({
      especificacoes: [
        { volume: "1", unidade_de_medida: "u1", embalagem_produto: "" },
        { volume: "2", unidade_de_medida: "u1", embalagem_produto: "e1" },
      ],
    });
    expect(erros.especificacoes[0]).toEqual({
      embalagem_produto: "Campo obrigatório",
    });
    expect(erros.especificacoes[1]).toBeUndefined();
  });

  it("trata placeholders de unidade e embalagem como valor vazio", () => {
    const erros = validate({
      especificacoes: [
        {
          volume: "1",
          unidade_de_medida: "Selecione a Unidade de Medida",
          embalagem_produto: "Selecione a Embalagem",
        },
      ],
    });
    expect(erros.especificacoes[0]).toEqual({
      unidade_de_medida: "Campo obrigatório",
      embalagem_produto: "Campo obrigatório",
    });
  });
});
