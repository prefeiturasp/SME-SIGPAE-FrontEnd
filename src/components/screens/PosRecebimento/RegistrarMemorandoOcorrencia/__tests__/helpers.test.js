import {
  criarLote,
  criarOcorrencia,
  ehCategoriaSemLote,
  indicesLotesDuplicados,
  loteEstaCompleto,
  montarPayload,
  ocorrenciaAbaixoDoMinimo,
  ocorrenciaEstaCompleta,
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

  it("cria ocorrência inicial com um lote vazio", () => {
    expect(criarOcorrencia()).toEqual({ lotes: [criarLote()] });
  });

  it("monta o payload com múltiplas ocorrências, lotes, anexos e textos sem espaços", () => {
    const payload = montarPayload(
      {
        ocorrencias: [
          {
            categoria: "NAO_PERECIVEIS",
            produto: "  ARROZ  ",
            unidade_medida: "uuid-kg",
            tipo_ocorrencia: "RETIRADA_ALIMENTO_IMPROPRIO",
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
          {
            categoria: "FLV",
            produto: "  BANANA NANICA  ",
            unidade_medida: "uuid-kg",
            tipo_ocorrencia: "RECLAMACAO_QUALIDADE",
            motivo: "CARACTERISTICAS_ALTERADAS",
            descricao_detalhada: "  Frutas amassadas  ",
            lotes: [
              {
                lote: "LOTE-RESIDUO",
                marca: "MARCA RESIDUO",
                data_fabricacao: "01/01/2026",
                data_validade: "01/01/2027",
                quantidade_problema_devolucao: "12,50",
              },
            ],
          },
        ],
      },
      [
        [{ nome: "foto.jpg", arquivo: "base64-1", base64: "base64-1" }],
        [{ nome: "foto2.png", arquivo: "base64-2" }],
      ],
      ["FLV"],
    );

    expect(payload).toEqual({
      ocorrencias: [
        {
          categoria: "NAO_PERECIVEIS",
          produto: "ARROZ",
          unidade_medida: "uuid-kg",
          tipo_ocorrencia: "RETIRADA_ALIMENTO_IMPROPRIO",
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
          anexos: [{ nome: "foto.jpg", arquivo: "base64-1" }],
        },
        {
          categoria: "FLV",
          produto: "BANANA NANICA",
          unidade_medida: "uuid-kg",
          tipo_ocorrencia: "RECLAMACAO_QUALIDADE",
          motivo: "CARACTERISTICAS_ALTERADAS",
          descricao_detalhada: "Frutas amassadas",
          lotes: [{ quantidade_problema_devolucao: "12.50" }],
          anexos: [{ nome: "foto2.png", arquivo: "base64-2" }],
        },
      ],
    });
    expect(payload.ocorrencias[1].lotes[0]).not.toHaveProperty("lote");
    expect(payload.ocorrencias[1].lotes[0]).not.toHaveProperty("marca");
    expect(payload.ocorrencias[1].lotes[0]).not.toHaveProperty(
      "data_fabricacao",
    );
    expect(payload.ocorrencias[1].lotes[0]).not.toHaveProperty("data_validade");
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

  describe("verifica o helper ehCategoriaSemLote", () => {
    it("identifica categoria sem lote pela lista da API ou fallback FLV", () => {
      expect(ehCategoriaSemLote("FLV", ["FLV"])).toBe(true);
      expect(ehCategoriaSemLote("NAO_PERECIVEIS", ["FLV"])).toBe(false);
      expect(ehCategoriaSemLote("FLV", [])).toBe(true);
      expect(ehCategoriaSemLote("NAO_PERECIVEIS", [])).toBe(false);
      expect(ehCategoriaSemLote("", ["FLV"])).toBe(false);
    });
  });

  describe("verifica ocorrenciaEstaCompleta e ocorrenciaAbaixoDoMinimo", () => {
    const opcoes = {
      motivos_que_exigem_descricao: ["OUTROS", "CARACTERISTICAS_ALTERADAS"],
      categorias_sem_lote: ["FLV"],
      tipos_que_exigem_quantidade_minima: ["RETIRADA_ALIMENTO_IMPROPRIO"],
      quantidade_minima_retirada_kg: 10,
    };
    const anexosValidos = [{ nome: "foto.png", arquivo: "base64" }];
    const ocorrenciaPadrao = {
      categoria: "NAO_PERECIVEIS",
      produto: "ARROZ",
      unidade_medida: "uuid-kg",
      tipo_ocorrencia: "RECLAMACAO_QUALIDADE",
      motivo: "PRESENCA_BOLOR",
      lotes: [
        {
          lote: "L1",
          marca: "MARCA A",
          data_fabricacao: "01/01/2026",
          data_validade: "01/01/2027",
          quantidade_problema_devolucao: "5",
        },
      ],
    };

    it("exige todos os campos obrigatórios e anexos para ocorrência padrão", () => {
      expect(
        ocorrenciaEstaCompleta(ocorrenciaPadrao, anexosValidos, opcoes),
      ).toBe(true);
      expect(ocorrenciaEstaCompleta(ocorrenciaPadrao, [], opcoes)).toBe(false);
      expect(
        ocorrenciaEstaCompleta(
          { ...ocorrenciaPadrao, produto: "   " },
          anexosValidos,
          opcoes,
        ),
      ).toBe(false);
      expect(
        ocorrenciaEstaCompleta(
          {
            ...ocorrenciaPadrao,
            lotes: [{ ...ocorrenciaPadrao.lotes[0], marca: "" }],
          },
          anexosValidos,
          opcoes,
        ),
      ).toBe(false);
    });

    it("exige descrição detalhada apenas quando o motivo requer", () => {
      expect(
        ocorrenciaEstaCompleta(
          { ...ocorrenciaPadrao, motivo: "OUTROS", descricao_detalhada: "" },
          anexosValidos,
          opcoes,
        ),
      ).toBe(false);
      expect(
        ocorrenciaEstaCompleta(
          {
            ...ocorrenciaPadrao,
            motivo: "OUTROS",
            descricao_detalhada: "Motivo detalhado",
          },
          anexosValidos,
          opcoes,
        ),
      ).toBe(true);
    });

    it("valida completude de FLV sem exigir campos de lote", () => {
      const ocorrenciaFlv = {
        categoria: "FLV",
        produto: "TOMATE",
        unidade_medida: "uuid-kg",
        tipo_ocorrencia: "RECLAMACAO_QUALIDADE",
        motivo: "CARACTERISTICAS_ALTERADAS",
        descricao_detalhada: "Tomates amassados",
        lotes: [{ quantidade_problema_devolucao: "8" }],
      };

      expect(ocorrenciaEstaCompleta(ocorrenciaFlv, anexosValidos, opcoes)).toBe(
        true,
      );
      expect(
        ocorrenciaEstaCompleta(
          { ...ocorrenciaFlv, lotes: [{ quantidade_problema_devolucao: "" }] },
          anexosValidos,
          opcoes,
        ),
      ).toBe(false);
    });

    it("calcula mínimo de 10 kg apenas para a própria ocorrência", () => {
      const unidades = [{ uuid: "uuid-kg", nome: "kg" }];
      expect(
        ocorrenciaAbaixoDoMinimo(
          {
            ...ocorrenciaPadrao,
            tipo_ocorrencia: "RETIRADA_ALIMENTO_IMPROPRIO",
          },
          unidades,
          opcoes,
        ),
      ).toBe(true);
      expect(
        ocorrenciaAbaixoDoMinimo(
          {
            ...ocorrenciaPadrao,
            tipo_ocorrencia: "RETIRADA_ALIMENTO_IMPROPRIO",
            lotes: [
              {
                ...ocorrenciaPadrao.lotes[0],
                quantidade_problema_devolucao: "10",
              },
            ],
          },
          unidades,
          opcoes,
        ),
      ).toBe(false);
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
