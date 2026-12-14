import { cabecalhoDieta, formataJustificativa } from "../helpers";

describe("test cabecalhoDieta", () => {
  test("retorna com id_externo", async () => {
    const dietaEspecial = {
      status_solicitacao: "CODAE_A_AUTORIZAR",
    };
    expect(cabecalhoDieta(dietaEspecial)).toEqual(
      "Dieta Especial - Solicitação de Inclusão",
    );
  });
});

describe("formataJustificativa - ESCOLA_CANCELOU", () => {
  test("retorna a justificativa do log 'Escola cancelou' quando o cancelamento foi feito por usuário tipo escola", () => {
    const dietaEspecial = {
      status_solicitacao: "ESCOLA_CANCELOU",
      logs: [
        {
          status_evento_explicacao: "Solicitação Realizada",
          justificativa: "",
        },
        {
          status_evento_explicacao: "Escola cancelou",
          justificativa: "<p>Teste 1</p>",
        },
      ],
    };
    expect(formataJustificativa(dietaEspecial)).toEqual("<p>Teste 1</p>");
  });

  test("retorna a justificativa do log 'CODAE autorizou o cancelamento' quando o cancelamento foi feito por usuário não-escola", () => {
    const dietaEspecial = {
      status_solicitacao: "ESCOLA_CANCELOU",
      logs: [
        {
          status_evento_explicacao: "Solicitação Realizada",
          justificativa: "",
        },
        { status_evento_explicacao: "CODAE autorizou", justificativa: "" },
        {
          status_evento_explicacao: "CODAE autorizou o cancelamento",
          justificativa: "<p>Teste 2</p>",
        },
      ],
    };
    expect(formataJustificativa(dietaEspecial)).toEqual("<p>Teste 2</p>");
  });
});
