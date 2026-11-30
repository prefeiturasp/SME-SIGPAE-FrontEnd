import {
  Step1EstaValido,
  retornaObjetoRequest,
  retornaPayloadDefault,
  validaFormularioStep1,
} from "../helpers";
import { produtoJaExiste } from "src/services/produto.service";

jest.mock("src/services/produto.service", () => ({
  produtoJaExiste: jest.fn(),
}));

describe("helpers do Cadastro de Produto", () => {
  const base = {
    nome: "X",
    marca: "M",
    fabricante: "F",
    tem_gluten: "0",
    componentes: "C",
  };

  describe("Step1EstaValido", () => {
    it("retorna true quando todos os campos estão preenchidos", () => {
      expect(Step1EstaValido(base)).toBe(true);
    });

    it("retorna false quando falta algum campo obrigatório", () => {
      expect(Step1EstaValido({ ...base, nome: null })).toBe(false);
      expect(Step1EstaValido({ ...base, marca: null })).toBe(false);
      expect(Step1EstaValido({ ...base, fabricante: null })).toBe(false);
      expect(Step1EstaValido({ ...base, tem_gluten: null })).toBe(false);
      expect(Step1EstaValido({ ...base, componentes: "" })).toBe(false);
    });
  });

  describe("retornaObjetoRequest", () => {
    it("mapeia os campos esperados sem perder nenhum", () => {
      const input = {
        eh_para_alunos_com_dieta: true,
        detalhes_da_dieta: "d",
        nome: "N",
        marca: "M",
        fabricante: "F",
        componentes: "C",
        tem_aditivos_alergenicos: false,
        tem_gluten: "0",
        aditivos: null,
      };
      expect(retornaObjetoRequest(input)).toEqual(input);
    });
  });

  describe("retornaPayloadDefault", () => {
    it("retorna estrutura com nulls e arrays vazios", () => {
      const p = retornaPayloadDefault();
      expect(p.imagens).toEqual([]);
      expect(p.informacoes_nutricionais).toEqual([]);
      expect(p.nome).toBeNull();
      expect(p.marca).toBeNull();
      expect(p.eh_para_alunos_com_dieta).toBeNull();
      expect(p.tem_gluten).toBeNull();
    });
  });

  describe("validaFormularioStep1", () => {
    const camposOK = {
      eh_para_alunos_com_dieta: true,
      nome: "N",
      marca: "M",
      fabricante: "F",
      componentes: "C",
      tem_aditivos_alergenicos: false,
      tem_gluten: "0",
      aditivos: null,
    };

    beforeEach(() => {
      produtoJaExiste.mockReset();
      produtoJaExiste.mockResolvedValue({
        status: 200,
        data: { produto_existe: false },
      });
    });

    it("coleta uma mensagem por campo obrigatório ausente", async () => {
      const erros = await validaFormularioStep1({
        eh_para_alunos_com_dieta: null,
        nome: null,
        marca: null,
        fabricante: null,
        tem_aditivos_alergenicos: null,
        tem_gluten: null,
      });
      expect(erros).toEqual(
        expect.arrayContaining([
          "Informe se produto se destina a alunos com dieta especial.",
          "Informe o nome do produto.",
          "Informe uma marca do produto.",
          "Informe um fabricante do produto.",
          "Informe se produto possui aditivos alergênicos.",
          "Informe se produto possui gluten.",
        ]),
      );
    });

    it("exige aditivos quando tem_aditivos_alergenicos é true", async () => {
      const erros = await validaFormularioStep1({
        ...camposOK,
        tem_aditivos_alergenicos: true,
        aditivos: null,
      });
      expect(erros).toContain("Informe os aditivos alergênicos.");
    });

    it("rejeita componentes com mais de 5000 caracteres", async () => {
      const erros = await validaFormularioStep1({
        ...camposOK,
        componentes: "a".repeat(5001),
      });
      expect(erros).toContain(
        'Sistema não permite campo "Nome dos componentes do produto" com mais de 5000 caracteres.',
      );
    });

    it("retorna array vazio quando tudo passa e produto não existe", async () => {
      expect(await validaFormularioStep1(camposOK)).toEqual([]);
      expect(produtoJaExiste).toHaveBeenCalled();
    });

    it("adiciona erro quando produto já existe", async () => {
      produtoJaExiste.mockResolvedValue({
        status: 200,
        data: { produto_existe: true },
      });
      const erros = await validaFormularioStep1(camposOK);
      expect(erros).toContain(
        "Produto já existente, não é permitido cadastro em duplicidade.",
      );
    });

    it("adiciona erro quando consulta de duplicidade falha", async () => {
      produtoJaExiste.mockResolvedValue({ status: 500 });
      const erros = await validaFormularioStep1(camposOK);
      expect(erros).toContain("Erro ao consultar se produto já existe.");
    });

    it("não consulta duplicidade quando há erros de campo", async () => {
      await validaFormularioStep1({ ...camposOK, nome: null });
      expect(produtoJaExiste).not.toHaveBeenCalled();
    });
  });
});
