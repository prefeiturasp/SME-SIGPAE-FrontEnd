import {
  ehCategoriaSemLote,
  indicesLotesDuplicados,
  loteEstaCompleto,
  montarPayload,
  padronizarTextoMaiusculoSemAcento,
  quantidadeValida,
} from "../helpers";

describe("helpers do Memorando de Ocorrências", () => {
  it("considera a quantidade zero como preenchida", () => {
    expect(quantidadeValida("0")).toBeUndefined();
  });

  it("rejeita quantidade vazia, negativa ou não numérica", () => {
    expect(quantidadeValida("")).toBe("Campo obrigatório");
    expect(quantidadeValida("-1")).toBe(
      "Informe um valor maior ou igual a zero",
    );
    expect(quantidadeValida("abc")).toBe("Informe um número válido");
    expect(quantidadeValida("...")).toBe("Informe um número válido");
    expect(quantidadeValida("1,2,3")).toBe("Informe um número válido");
  });

  it("aceita quantidades no formato brasileiro", () => {
    expect(quantidadeValida("10")).toBeUndefined();
    expect(quantidadeValida("10,5")).toBeUndefined();
    expect(quantidadeValida("1.234")).toBeUndefined();
    expect(quantidadeValida("1.234,56")).toBeUndefined();
  });

  it("identifica lote completo somente com todos os campos preenchidos", () => {
    const lote = {
      lote: "L1",
      marca: "Marca A",
      data_fabricacao: "01/01/2026",
      data_validade: "01/01/2027",
      quantidade_problema_devolucao: "0",
    };

    expect(loteEstaCompleto(lote)).toBe(true);
    expect(loteEstaCompleto({ ...lote, marca: "" })).toBe(false);
    expect(loteEstaCompleto({ ...lote, data_validade: "" })).toBe(false);
    expect(loteEstaCompleto()).toBe(false);
  });

  it("monta o payload com os campos da ocorrência, anexos e textos sem espaços", () => {
    const payload = montarPayload(
      {
        categoria: "NAO_PERECIVEIS",
        produto: "  ARROZ  ",
        unidade_medida: "uuid-kg",
        tipo_ocorrencia: "RETIRADA_IMPROPRIO_CONSUMO",
        motivo: "OUTROS",
        descricao_detalhada: "  detalhe  ",
        lotes: [
          {
            lote: "  L1 ",
            marca: " MARCA A ",
            data_fabricacao: "01/01/2026",
            data_validade: "01/01/2027",
            quantidade_problema_devolucao: "1.234,50",
          },
        ],
      },
      [{ nome: "foto.jpg", arquivo: "base64", base64: "base64" }],
    );

    expect(payload).toEqual({
      categoria: "NAO_PERECIVEIS",
      produto: "ARROZ",
      unidade_medida: "uuid-kg",
      tipo_ocorrencia: "RETIRADA_IMPROPRIO_CONSUMO",
      motivo: "OUTROS",
      descricao_detalhada: "detalhe",
      lotes: [
        {
          lote: "L1",
          marca: "MARCA A",
          data_fabricacao: "01/01/2026",
          data_validade: "01/01/2027",
          quantidade_problema_devolucao: "1234.50",
        },
      ],
      anexos: [{ nome: "foto.jpg", arquivo: "base64" }],
    });
  });

  describe("valida a padronização dos textos de produto e marca", () => {
    it.each([
      ["Arroz branco tipo 1", "ARROZ BRANCO TIPO 1"],
      ["Açúcar cristal", "ACUCAR CRISTAL"],
      ["Tio João", "TIO JOAO"],
      ["São José", "SAO JOSE"],
      ["Couve-flor", "COUVE FLOR"],
      ["Arroz@123!", "ARROZ123"],
    ])("converte %s para %s", (entrada, saida) => {
      expect(padronizarTextoMaiusculoSemAcento(entrada)).toBe(saida);
    });
  });

  describe("verifica o helper ehCategoriaSemLote e montarPayload para FLV", () => {
    it("identifica categoria sem lote pela lista da API ou fallback FLV", () => {
      expect(ehCategoriaSemLote("FLV", ["FLV"])).toBe(true);
      expect(ehCategoriaSemLote("NAO_PERECIVEIS", ["FLV"])).toBe(false);
      expect(ehCategoriaSemLote("FLV", [])).toBe(true);
      expect(ehCategoriaSemLote("NAO_PERECIVEIS", [])).toBe(false);
      expect(ehCategoriaSemLote("", ["FLV"])).toBe(false);
    });

    it("monta payload para FLV com único item de quantidade e sem campos de lote", () => {
      const payload = montarPayload(
        {
          categoria: "FLV",
          produto: "  BANANA NANICA  ",
          unidade_medida: "uuid-kg",
          tipo_ocorrencia: "RECLAMACAO_QUALIDADE",
          motivo: "CARACTERISTICAS_ALTERADAS",
          descricao_detalhada: "  Frutas amassadas  ",
          lotes: [
            {
              lote: "L1",
              marca: "MARCA A",
              data_fabricacao: "01/01/2026",
              data_validade: "01/01/2027",
              quantidade_problema_devolucao: "12,50",
            },
          ],
        },
        [{ nome: "foto.png", arquivo: "base64" }],
        true,
      );

      expect(payload).toEqual({
        categoria: "FLV",
        produto: "BANANA NANICA",
        unidade_medida: "uuid-kg",
        tipo_ocorrencia: "RECLAMACAO_QUALIDADE",
        motivo: "CARACTERISTICAS_ALTERADAS",
        descricao_detalhada: "Frutas amassadas",
        lotes: [{ quantidade_problema_devolucao: "12.50" }],
        anexos: [{ nome: "foto.png", arquivo: "base64" }],
      });
      expect(payload.lotes[0]).not.toHaveProperty("lote");
      expect(payload.lotes[0]).not.toHaveProperty("marca");
      expect(payload.lotes[0]).not.toHaveProperty("data_fabricacao");
      expect(payload.lotes[0]).not.toHaveProperty("data_validade");
    });
  });

  describe("verifica o helper indicesLotesDuplicados", () => {
    const base = {
      lote: "Lote 1",
      marca: "MARCA",
      data_fabricacao: "01/01/2026",
      data_validade: "01/01/2027",
    };

    it("retorna vazio quando não há duplicatas", () => {
      const set = indicesLotesDuplicados([base, { ...base, lote: "Lote 2" }]);
      expect(set.size).toBe(0);
    });

    it("sinaliza apenas as ocorrências após a primeira", () => {
      const set = indicesLotesDuplicados([base, { ...base }, { ...base }]);
      expect(Array.from(set)).toEqual([1, 2]);
    });

    it("ignora lotes com algum campo em branco", () => {
      const set = indicesLotesDuplicados([base, { ...base, marca: "" }]);
      expect(set.size).toBe(0);
    });
  });
});
