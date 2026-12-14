import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import mock from "src/services/_mock";
import MemorandoOcorrencias from "src/components/screens/PosRecebimento/MemorandoOcorrencias";
import {
  normalizarFiltrosSubmetidos,
  obterTiposPermitidosPorCategorias,
  parsearDataFiltro,
} from "src/components/screens/PosRecebimento/MemorandoOcorrencias/components/Filtros";
import {
  MEMORANDO_OCORRENCIAS,
  POS_RECEBIMENTO,
  REGISTRAR_MEMORANDO_OCORRENCIA,
} from "src/configs/constants";

const mockNavigate = jest.fn();

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

const OPCOES_MOCK = {
  categorias: [
    { valor: "NAO_PERECIVEIS", label: "Não Perecíveis" },
    {
      valor: "PERECIVEIS_RESFRIADOS_CONGELADOS",
      label: "Perecíveis - Resfriados e Congelados",
    },
    { valor: "FLV", label: "FLV" },
    { valor: "LEVE_LEITE", label: "Leve Leite" },
  ],
  tipos_ocorrencia: [
    { valor: "RECLAMACAO_QUALIDADE", label: "Reclamação de Qualidade" },
    {
      valor: "RETIRADA_ALIMENTO_IMPROPRIO",
      label: "Retirada de Alimento Impróprio para o Consumo",
    },
    {
      valor: "DEVOLUCAO_ALIMENTO_PROPRIO",
      label: "Devolução de Alimento Próprio para o Consumo",
    },
  ],
  motivos: [],
  status: [
    { valor: "AGUARDANDO_ANALISE", label: "Aguardando Análise" },
    { valor: "APROVADO", label: "Aprovado" },
    { valor: "PENDENTE_CORRECAO", label: "Pendente de Correção" },
    { valor: "REPROVADO", label: "Reprovado" },
    { valor: "APROVADO_PARCIALMENTE", label: "Aprovado Parcialmente" },
  ],
  tipos_por_categoria: {
    NAO_PERECIVEIS: [
      "RECLAMACAO_QUALIDADE",
      "RETIRADA_ALIMENTO_IMPROPRIO",
      "DEVOLUCAO_ALIMENTO_PROPRIO",
    ],
    PERECIVEIS_RESFRIADOS_CONGELADOS: ["RECLAMACAO_QUALIDADE"],
    FLV: ["RECLAMACAO_QUALIDADE"],
    LEVE_LEITE: [
      "RECLAMACAO_QUALIDADE",
      "RETIRADA_ALIMENTO_IMPROPRIO",
      "DEVOLUCAO_ALIMENTO_PROPRIO",
    ],
  },
  motivos_por_categoria_e_tipo: {},
  motivos_que_exigem_descricao: [],
  tipos_que_exigem_quantidade_minima: [],
  quantidade_minima_retirada_kg: 10,
};

const MEMORANDO_MULTIPLO = {
  uuid: "uuid-mem-1",
  numero: "MEM/0001",
  categorias: ["Não Perecíveis", "Perecíveis - Resfriados e Congelados"],
  produtos: ["ARROZ BRANCO TIPO 1", "FILE DE TILAPIA"],
  tipos_ocorrencia: [
    "Retirada de Alimento Impróprio para o Consumo",
    "Reclamação de Qualidade",
  ],
  data_registro: "01/04/2026",
  status: "AGUARDANDO_ANALISE",
  status_display: "Aguardando Análise",
};

const MEMORANDO_FLV = {
  uuid: "uuid-mem-2",
  numero: "MEM/0002",
  categorias: ["FLV"],
  produtos: ["BANANA PRATA"],
  tipos_ocorrencia: ["Reclamação de Qualidade"],
  data_registro: "15/04/2026",
  status: "APROVADO",
  status_display: "Aprovado",
};

const renderTela = () =>
  render(
    <MemoryRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <MemorandoOcorrencias />
    </MemoryRouter>,
  );

describe("MemorandoOcorrencias (listagem e filtros)", () => {
  beforeEach(() => {
    mock.reset();
    jest.clearAllMocks();
    mock
      .onGet("/pos-recebimento/memorandos-ocorrencia/opcoes/")
      .reply(200, OPCOES_MOCK);
  });

  it("exibe estado inicial com seção Filtrar Ocorrências, campos, placeholders e grid carregada", async () => {
    mock
      .onGet("/pos-recebimento/memorandos-ocorrencia/")
      .reply(200, { count: 1, results: [MEMORANDO_MULTIPLO] });

    renderTela();

    expect(screen.getByText("Filtrar Ocorrências")).toBeInTheDocument();
    expect(screen.getByText("Selecione uma Categoria")).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Digite aqui o Nome do Produto"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Selecione um Tipo de Ocorrência"),
    ).toBeInTheDocument();
    expect(screen.getByPlaceholderText("De")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Até")).toBeInTheDocument();
    expect(screen.getByText("Selecione os Status")).toBeInTheDocument();
    expect(screen.getByText("Limpar Filtros")).toBeInTheDocument();
    expect(screen.getByText("Filtrar")).toBeInTheDocument();
    expect(screen.getByTestId("registrar-ocorrencia")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Ocorrências Registradas")).toBeInTheDocument();
    });

    expect(screen.getByText("Nº da Ocorrência")).toBeInTheDocument();
    expect(screen.getByText("Categoria")).toBeInTheDocument();
    expect(screen.getByText("Produto")).toBeInTheDocument();
    expect(screen.getByText("Tipo de Ocorrência")).toBeInTheDocument();
    expect(screen.getByText("Data do Registro")).toBeInTheDocument();
    expect(screen.getByText("Status")).toBeInTheDocument();
    expect(screen.getByText("Ações")).toBeInTheDocument();

    expect(screen.getByText("MEM/0001")).toBeInTheDocument();
    expect(
      screen.getByText("Não Perecíveis; Perecíveis - Resfriados e Congelados"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("ARROZ BRANCO TIPO 1; FILE DE TILAPIA"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Retirada de Alimento Impróprio para o Consumo; Reclamação de Qualidade",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("01/04/2026")).toBeInTheDocument();
    expect(screen.getByText("Aguardando Análise")).toBeInTheDocument();
    expect(screen.getByTestId("btn-visualizar-memorando")).toBeDisabled();
    expect(screen.getByTestId("btn-imprimir-memorando")).toBeDisabled();
  });

  it("exibe estrutura da grid e mensagem quando não existem ocorrências registradas", async () => {
    mock
      .onGet("/pos-recebimento/memorandos-ocorrencia/")
      .reply(200, { count: 0, results: [] });

    renderTela();

    await waitFor(() => {
      expect(screen.getByTestId("mensagem-vazia")).toHaveTextContent(
        "Ainda não existe nenhum memorando de ocorrência registrado.",
      );
    });

    expect(screen.getByText("Ocorrências Registradas")).toBeInTheDocument();
    expect(screen.getByText("Nº da Ocorrência")).toBeInTheDocument();
    expect(screen.getByText("Ações")).toBeInTheDocument();
  });

  it("envia filtros combinados e exibe mensagem específica quando filtros não retornam registros", async () => {
    const chamadas = [];
    mock.onGet("/pos-recebimento/memorandos-ocorrencia/").reply((config) => {
      const qs = config.params ? config.params.toString() : "";
      chamadas.push(qs);
      if (qs.includes("produto=INEXISTENTE")) {
        return [200, { count: 0, results: [] }];
      }
      return [200, { count: 2, results: [MEMORANDO_MULTIPLO, MEMORANDO_FLV] }];
    });

    renderTela();

    await waitFor(() => {
      expect(screen.getByText("MEM/0001")).toBeInTheDocument();
    });

    const campoProduto = screen.getByTestId("filtro-produto");
    fireEvent.change(campoProduto, { target: { value: "INEXISTENTE" } });
    fireEvent.click(screen.getByTestId("botao-filtrar"));

    await waitFor(() => {
      expect(screen.getByTestId("mensagem-vazia")).toHaveTextContent(
        "Nenhum memorando de ocorrência encontrado para os filtros informados.",
      );
    });

    expect(chamadas[chamadas.length - 1]).toContain("produto=INEXISTENTE");
    expect(campoProduto.value).toBe("INEXISTENTE");
  });

  it("limpa todos os filtros e recarrega todas as ocorrências ao clicar em Limpar Filtros", async () => {
    const chamadas = [];
    mock.onGet("/pos-recebimento/memorandos-ocorrencia/").reply((config) => {
      const qs = config.params ? config.params.toString() : "";
      chamadas.push(qs);
      if (qs.includes("produto=BANANA")) {
        return [200, { count: 1, results: [MEMORANDO_FLV] }];
      }
      return [200, { count: 2, results: [MEMORANDO_MULTIPLO, MEMORANDO_FLV] }];
    });

    renderTela();

    await waitFor(() => {
      expect(screen.getByText("MEM/0001")).toBeInTheDocument();
    });

    const campoProduto = screen.getByTestId("filtro-produto");
    fireEvent.change(campoProduto, { target: { value: "BANANA" } });
    fireEvent.click(screen.getByTestId("botao-filtrar"));

    await waitFor(() => {
      expect(screen.queryByText("MEM/0001")).not.toBeInTheDocument();
      expect(screen.getByText("MEM/0002")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Limpar Filtros"));

    await waitFor(() => {
      expect(screen.getByText("MEM/0001")).toBeInTheDocument();
      expect(screen.getByText("MEM/0002")).toBeInTheDocument();
    });

    expect(campoProduto.value).toBe("");
    expect(chamadas[chamadas.length - 1]).toBe("page=1");
  });

  it("permite filtrar sem preencher nenhum campo exibindo todas as ocorrências", async () => {
    let totalRequisicoes = 0;
    mock.onGet("/pos-recebimento/memorandos-ocorrencia/").reply(() => {
      totalRequisicoes += 1;
      return [200, { count: 1, results: [MEMORANDO_MULTIPLO] }];
    });

    renderTela();

    await waitFor(() => {
      expect(totalRequisicoes).toBe(1);
    });

    fireEvent.click(screen.getByTestId("botao-filtrar"));

    await waitFor(() => {
      expect(totalRequisicoes).toBe(2);
    });
    expect(screen.getByText("MEM/0001")).toBeInTheDocument();
  });

  it("filtra opções de Tipo de Ocorrência conforme as categorias selecionadas e limpa tipos inválidos", async () => {
    const chamadas = [];
    mock.onGet("/pos-recebimento/memorandos-ocorrencia/").reply((config) => {
      chamadas.push(config.params ? config.params.toString() : "");
      return [200, { count: 1, results: [MEMORANDO_FLV] }];
    });

    renderTela();

    await waitFor(() => {
      expect(screen.getByText("MEM/0002")).toBeInTheDocument();
    });

    // Seleciona um tipo exclusivo de Não Perecíveis / Leve Leite antes de escolher Categoria
    fireEvent.click(screen.getByText("Selecione um Tipo de Ocorrência"));
    fireEvent.click(
      screen.getByText("Retirada de Alimento Impróprio para o Consumo", {
        selector: "span",
      }),
    );
    // Fecha o dropdown de Tipo de Ocorrência após selecionar
    fireEvent.click(
      screen.getAllByText("Retirada de Alimento Impróprio para o Consumo", {
        selector: "span",
      })[0],
    );

    // Abre dropdown de Categoria e seleciona FLV (que só aceita Reclamação de Qualidade)
    fireEvent.click(screen.getByText("Selecione uma Categoria"));
    fireEvent.click(screen.getByText("FLV", { selector: "span" }));

    // Tipo incompatível deve ter sido limpo automaticamente (placeholder volta)
    expect(
      screen.getByText("Selecione um Tipo de Ocorrência"),
    ).toBeInTheDocument();

    // Abre dropdown de Tipo de Ocorrência: deve listar apenas Reclamação de Qualidade
    fireEvent.click(screen.getByText("Selecione um Tipo de Ocorrência"));
    expect(
      screen.getByText("Reclamação de Qualidade", { selector: "span" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Retirada de Alimento Impróprio para o Consumo", {
        selector: "span",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Devolução de Alimento Próprio para o Consumo", {
        selector: "span",
      }),
    ).not.toBeInTheDocument();

    // Submete com categoria FLV e garante que tipo_ocorrencia inválido não é enviado
    fireEvent.click(screen.getByTestId("botao-filtrar"));
    await waitFor(() => {
      expect(chamadas[chamadas.length - 1]).toContain("categoria=FLV");
    });
    expect(chamadas[chamadas.length - 1]).not.toContain("tipo_ocorrencia=");
  });

  it("navega para o cadastro ao acionar o botão Registrar Ocorrência", async () => {
    mock
      .onGet("/pos-recebimento/memorandos-ocorrencia/")
      .reply(200, { count: 0, results: [] });

    renderTela();

    await waitFor(() => {
      expect(screen.getByTestId("registrar-ocorrencia")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("registrar-ocorrencia"));

    expect(mockNavigate).toHaveBeenCalledWith(
      `/${POS_RECEBIMENTO}/${MEMORANDO_OCORRENCIAS}/${REGISTRAR_MEMORANDO_OCORRENCIA}`,
    );
  });

  it("helpers de filtro calculam tipos permitidos e normalizam payload corretamente", () => {
    expect(
      Array.from(obterTiposPermitidosPorCategorias([], OPCOES_MOCK)),
    ).toEqual([
      "RECLAMACAO_QUALIDADE",
      "RETIRADA_ALIMENTO_IMPROPRIO",
      "DEVOLUCAO_ALIMENTO_PROPRIO",
    ]);
    expect(
      Array.from(obterTiposPermitidosPorCategorias(["FLV"], OPCOES_MOCK)),
    ).toEqual(["RECLAMACAO_QUALIDADE"]);
    expect(
      Array.from(
        obterTiposPermitidosPorCategorias(["FLV", "LEVE_LEITE"], OPCOES_MOCK),
      ),
    ).toEqual([
      "RECLAMACAO_QUALIDADE",
      "RETIRADA_ALIMENTO_IMPROPRIO",
      "DEVOLUCAO_ALIMENTO_PROPRIO",
    ]);

    expect(
      normalizarFiltrosSubmetidos({
        categoria: ["FLV"],
        produto: "  BANANA  ",
        tipo_ocorrencia: ["RECLAMACAO_QUALIDADE"],
        data_inicial: "01/10/2026",
        data_final: "",
        status: ["AGUARDANDO_ANALISE", "APROVADO"],
      }),
    ).toEqual({
      categoria: ["FLV"],
      produto: "BANANA",
      tipo_ocorrencia: ["RECLAMACAO_QUALIDADE"],
      data_inicial: "01/10/2026",
      status: ["AGUARDANDO_ANALISE", "APROVADO"],
    });

    const dataValida = parsearDataFiltro("01/10/2026");
    expect(dataValida).toBeInstanceOf(Date);
    expect(dataValida.getFullYear()).toBe(2026);
    expect(dataValida.getMonth()).toBe(9);
    expect(dataValida.getDate()).toBe(1);
    expect(parsearDataFiltro("")).toBeNull();
    expect(parsearDataFiltro("99/99/2026")).toBeNull();
    expect(parsearDataFiltro("01/10/")).toBeNull();
  });

  it("ignora resposta antiga fora de ordem quando uma nova busca já foi disparada", async () => {
    let resolverAntiga;
    let chamada = 0;

    mock.onGet("/pos-recebimento/memorandos-ocorrencia/").reply(() => {
      chamada += 1;
      if (chamada === 1) {
        return new Promise((resolve) => {
          resolverAntiga = () =>
            resolve([200, { count: 1, results: [MEMORANDO_MULTIPLO] }]);
        });
      }
      return [200, { count: 1, results: [MEMORANDO_FLV] }];
    });

    renderTela();

    // Dispara segunda requisição antes de a primeira responder
    fireEvent.click(screen.getByTestId("botao-filtrar"));

    await waitFor(() => {
      expect(screen.getByText("MEM/0002")).toBeInTheDocument();
    });

    // Resposta atrasada da 1ª requisição não deve sobrescrever a grid
    resolverAntiga();
    await waitFor(() => {
      expect(screen.getByText("MEM/0002")).toBeInTheDocument();
      expect(screen.queryByText("MEM/0001")).not.toBeInTheDocument();
    });
  });
});
