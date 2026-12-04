import { categoriasParaExibir } from "src/components/screens/LancamentoInicial/PeriodoLancamentoMedicaoInicialCEI/helper";

const categoriasBase = {
  data: [
    { id: 1, nome: "ALIMENTAÇÃO" },
    { id: 2, nome: "DIETA ESPECIAL - TIPO A" },
    { id: 3, nome: "DIETA ESPECIAL - TIPO B" },
    {
      id: 4,
      nome: "DIETA ESPECIAL - TIPO A - ENTERAL / RESTRIÇÃO DE AMINOÁCIDOS",
    },
    { id: 5, nome: "SOLICITAÇÕES DE ALIMENTAÇÃO" },
  ],
};

const logCEI = { data: [] };
const ehSolicitacoesAlimentacao = false;

const nomes = (categorias) => categorias.map((c) => c.nome);

describe("categoriasParaExibir - Dieta Especial em Programas e Projetos (CEMEI)", () => {
  it("remove o bloco Tipo B em Programas e Projetos quando a inclusão contínua só tem Refeição", () => {
    const logEmeiDaCemei = [{ classificacao: "Tipo B", quantidade: 10 }];

    const resultado = categoriasParaExibir(
      false,
      true,
      categoriasBase,
      logCEI,
      ehSolicitacoesAlimentacao,
      logEmeiDaCemei,
      ["refeicao"],
    );

    expect(nomes(resultado)).not.toContain("DIETA ESPECIAL - TIPO B");
  });

  it("mantém o bloco Tipo B quando a inclusão tem Lanche e existe log de dieta Tipo B", () => {
    const logEmeiDaCemei = [{ classificacao: "Tipo B", quantidade: 5 }];

    const resultado = categoriasParaExibir(
      false,
      true,
      categoriasBase,
      logCEI,
      ehSolicitacoesAlimentacao,
      logEmeiDaCemei,
      ["refeicao", "lanche"],
    );

    expect(nomes(resultado)).toContain("DIETA ESPECIAL - TIPO B");
  });

  it("remove o bloco Tipo B mesmo com Lanche 4h na inclusão quando não há log de dieta Tipo B", () => {
    const logEmeiDaCemei = [{ classificacao: "Tipo A", quantidade: 5 }];

    const resultado = categoriasParaExibir(
      false,
      true,
      categoriasBase,
      logCEI,
      ehSolicitacoesAlimentacao,
      logEmeiDaCemei,
      ["lanche_4h"],
    );

    expect(nomes(resultado)).not.toContain("DIETA ESPECIAL - TIPO B");
  });

  it("mantém o bloco Enteral/Aminoácidos quando a inclusão tem só Refeição e há log correspondente", () => {
    const logEmeiDaCemei = [{ classificacao: "Tipo A ENTERAL", quantidade: 3 }];

    const resultado = categoriasParaExibir(
      false,
      true,
      categoriasBase,
      logCEI,
      ehSolicitacoesAlimentacao,
      logEmeiDaCemei,
      ["refeicao"],
    );

    expect(nomes(resultado)).toContain(
      "DIETA ESPECIAL - TIPO A - ENTERAL / RESTRIÇÃO DE AMINOÁCIDOS",
    );
  });

  it("remove o bloco Tipo A quando a inclusão não contempla Lanche nem Lanche 4h", () => {
    const logEmeiDaCemei = [{ classificacao: "Tipo A", quantidade: 8 }];

    const resultado = categoriasParaExibir(
      false,
      true,
      categoriasBase,
      logCEI,
      ehSolicitacoesAlimentacao,
      logEmeiDaCemei,
      ["refeicao"],
    );

    expect(nomes(resultado)).not.toContain("DIETA ESPECIAL - TIPO A");
  });

  it("em EMEI-da-CEMEI fora de Programas e Projetos, mantém o bloco pelo log sem olhar os tipos da inclusão", () => {
    const logEmeiDaCemei = [{ classificacao: "Tipo A", quantidade: 8 }];

    const resultado = categoriasParaExibir(
      true,
      false,
      categoriasBase,
      logCEI,
      ehSolicitacoesAlimentacao,
      logEmeiDaCemei,
      ["refeicao"],
    );

    expect(nomes(resultado)).toContain("DIETA ESPECIAL - TIPO A");
  });
});
