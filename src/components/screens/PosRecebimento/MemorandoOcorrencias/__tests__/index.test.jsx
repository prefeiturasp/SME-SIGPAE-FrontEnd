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

const URL_LISTAGEM = "/pos-recebimento/memorandos-ocorrencia/listagem/";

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

const MEMORANDO_ANALISE_1 = {
  uuid: "uuid-ana-1",
  numero: "MEM/0010",
  categorias: ["Não Perecíveis"],
  produtos: ["COUVE FLOR"],
  tipos_ocorrencia: ["Reclamação de Qualidade"],
  data_registro: "02/12/2026",
  status: "AGUARDANDO_ANALISE",
  status_display: "Aguardando Análise",
  dre: "DIRETORIA REGIONAL DE EDUCACAO IPIRANGA",
  ue: "EMEF PERICLES EUGENIO DA SILVA RAMOS",
};

const DRES_MOCK = {
  results: [
    {
      uuid: "dre-uuid-1",
      nome: "DIRETORIA REGIONAL DE EDUCACAO IPIRANGA",
    },
    {
      uuid: "dre-uuid-2",
      nome: "DIRETORIA REGIONAL DE EDUCACAO BUTANTA",
    },
  ],
};

const UES_MOCK = [
  {
    uuid: "ue-uuid-1",
    nome: "EMEF PERICLES EUGENIO DA SILVA RAMOS",
    codigo_eol: "200589",
  },
  {
    uuid: "ue-uuid-2",
    nome: "EMEF ALFREDO BRESSER",
    codigo_eol: "200123",
  },
];

const parseBody = (config) => {
  if (!config.data) return {};
  try {
    return JSON.parse(config.data);
  } catch {
    return {};
  }
};

const renderTela = (props = {}) =>
  render(
    <MemoryRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <MemorandoOcorrencias {...props} />
    </MemoryRouter>,
  );

describe("MemorandoOcorrencias (listagem e filtros - fluxo Escola)", () => {
  beforeEach(() => {
    mock.reset();
    jest.clearAllMocks();
    mock
      .onGet("/pos-recebimento/memorandos-ocorrencia/opcoes/")
      .reply(200, OPCOES_MOCK);
  });

  it("exibe estado inicial com seção Filtrar Ocorrências, campos, placeholders e grid carregada", async () => {
    mock
      .onPost(URL_LISTAGEM)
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
    mock.onPost(URL_LISTAGEM).reply(200, { count: 0, results: [] });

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
    mock.onPost(URL_LISTAGEM).reply((config) => {
      const body = parseBody(config);
      chamadas.push(body);
      if (body.produto === "INEXISTENTE") {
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
        "Nenhum Memorando de Ocorrências encontrado para os filtros informados.",
      );
    });

    expect(chamadas[chamadas.length - 1].produto).toBe("INEXISTENTE");
    expect(campoProduto.value).toBe("INEXISTENTE");
  });

  it("limpa todos os filtros e recarrega todas as ocorrências ao clicar em Limpar Filtros", async () => {
    const chamadas = [];
    mock.onPost(URL_LISTAGEM).reply((config) => {
      const body = parseBody(config);
      chamadas.push(body);
      if (body.produto === "BANANA") {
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
    expect(chamadas[chamadas.length - 1]).toEqual({ page: 1 });
  });

  it("permite filtrar sem preencher nenhum campo exibindo todas as ocorrências", async () => {
    let totalRequisicoes = 0;
    mock.onPost(URL_LISTAGEM).reply(() => {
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
    mock.onPost(URL_LISTAGEM).reply((config) => {
      chamadas.push(parseBody(config));
      return [200, { count: 1, results: [MEMORANDO_FLV] }];
    });

    renderTela();

    await waitFor(() => {
      expect(screen.getByText("MEM/0002")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Selecione um Tipo de Ocorrência"));
    fireEvent.click(
      screen.getByText("Retirada de Alimento Impróprio para o Consumo", {
        selector: "span",
      }),
    );
    fireEvent.click(
      screen.getAllByText("Retirada de Alimento Impróprio para o Consumo", {
        selector: "span",
      })[0],
    );

    fireEvent.click(screen.getByText("Selecione uma Categoria"));
    fireEvent.click(screen.getByText("FLV", { selector: "span" }));

    expect(
      screen.getByText("Selecione um Tipo de Ocorrência"),
    ).toBeInTheDocument();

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

    fireEvent.click(screen.getByTestId("botao-filtrar"));
    await waitFor(() => {
      const ultima = chamadas[chamadas.length - 1];
      expect(ultima.categoria).toEqual(["FLV"]);
    });
    expect(chamadas[chamadas.length - 1].tipo_ocorrencia).toBeUndefined();
  });

  it("navega para o cadastro ao acionar o botão Registrar Ocorrência", async () => {
    mock.onPost(URL_LISTAGEM).reply(200, { count: 0, results: [] });

    renderTela();

    await waitFor(() => {
      expect(screen.getByTestId("registrar-ocorrencia")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("registrar-ocorrencia"));

    expect(mockNavigate).toHaveBeenCalledWith(
      `/${POS_RECEBIMENTO}/${MEMORANDO_OCORRENCIAS}/${REGISTRAR_MEMORANDO_OCORRENCIA}`,
    );
  });

  it("ignora resposta antiga fora de ordem quando uma nova busca já foi disparada", async () => {
    let resolverAntiga;
    let chamada = 0;

    mock.onPost(URL_LISTAGEM).reply(() => {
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

    fireEvent.click(screen.getByTestId("botao-filtrar"));

    await waitFor(() => {
      expect(screen.getByText("MEM/0002")).toBeInTheDocument();
    });

    resolverAntiga();
    await waitFor(() => {
      expect(screen.getByText("MEM/0002")).toBeInTheDocument();
      expect(screen.queryByText("MEM/0001")).not.toBeInTheDocument();
    });
  });
});

describe("MemorandoOcorrencias helpers de filtro", () => {
  it("calcula tipos permitidos e normaliza payload corretamente", () => {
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
        dre: "dre-uuid-1",
        unidades_educacionais: ["ue-uuid-1", "ue-uuid-2"],
        categoria: ["FLV"],
        produto: "  BANANA  ",
        tipo_ocorrencia: ["RECLAMACAO_QUALIDADE"],
        data_inicial: "01/10/2026",
        data_final: "",
        status: ["AGUARDANDO_ANALISE", "APROVADO"],
      }),
    ).toEqual({
      dre: "dre-uuid-1",
      unidades_educacionais: ["ue-uuid-1", "ue-uuid-2"],
      categoria: ["FLV"],
      produto: "BANANA",
      tipo_ocorrencia: ["RECLAMACAO_QUALIDADE"],
      data_inicial: "01/10/2026",
      status: ["AGUARDANDO_ANALISE", "APROVADO"],
    });

    expect(normalizarFiltrosSubmetidos({})).toEqual({});

    const dataValida = parsearDataFiltro("01/10/2026");
    expect(dataValida).toBeInstanceOf(Date);
    expect(dataValida.getFullYear()).toBe(2026);
    expect(dataValida.getMonth()).toBe(9);
    expect(dataValida.getDate()).toBe(1);
    expect(parsearDataFiltro("")).toBeNull();
    expect(parsearDataFiltro("99/99/2026")).toBeNull();
    expect(parsearDataFiltro("01/10/")).toBeNull();
  });
});

describe("MemorandoOcorrencias (fluxo Análise)", () => {
  beforeEach(() => {
    mock.reset();
    jest.clearAllMocks();
    mock
      .onGet("/pos-recebimento/memorandos-ocorrencia/opcoes/")
      .reply(200, OPCOES_MOCK);
    mock.onGet(/diretorias-regionais-simplissima/).reply(200, DRES_MOCK);
    mock.onGet(/escolas-para-filtros/).reply(200, UES_MOCK);
  });

  it("não exibe o botão Registrar Ocorrência e não chama a listagem no mount", async () => {
    let totalRequisicoes = 0;
    mock.onPost(URL_LISTAGEM).reply(() => {
      totalRequisicoes += 1;
      return [200, { count: 0, results: [] }];
    });

    renderTela({ modo: "analise" });

    await waitFor(() => {
      expect(
        screen.getByText("Filtrar Memorando de Ocorrências"),
      ).toBeInTheDocument();
    });

    expect(
      screen.queryByTestId("registrar-ocorrencia"),
    ).not.toBeInTheDocument();

    // Dá tempo para qualquer requisição involuntária acontecer
    await new Promise((r) => setTimeout(r, 30));
    expect(totalRequisicoes).toBe(0);
    expect(
      screen.queryByText("Ocorrências Registradas"),
    ).not.toBeInTheDocument();
  });

  it("mantém campos opcionais desabilitados até DRE e UE serem selecionadas", async () => {
    mock.onPost(URL_LISTAGEM).reply(200, { count: 0, results: [] });

    renderTela({ modo: "analise" });

    await waitFor(() => {
      expect(screen.getByText("Selecione uma DRE")).toBeInTheDocument();
    });

    const campoProduto = screen.getByTestId("filtro-produto");
    expect(campoProduto).toBeDisabled();
  });

  it("limpar filtros em modo análise não chama o endpoint e oculta a seção de resultados", async () => {
    const chamadas = [];
    mock.onPost(URL_LISTAGEM).reply((config) => {
      chamadas.push(parseBody(config));
      return [200, { count: 1, results: [MEMORANDO_ANALISE_1] }];
    });

    renderTela({ modo: "analise" });

    await waitFor(() => {
      expect(screen.getByText("Selecione uma DRE")).toBeInTheDocument();
    });

    // Sem resultados visíveis inicialmente
    expect(
      screen.queryByText("Ocorrências Registradas"),
    ).not.toBeInTheDocument();

    // Clicar Limpar Filtros não deve disparar POST
    fireEvent.click(screen.getByText("Limpar Filtros"));
    await new Promise((r) => setTimeout(r, 30));
    expect(chamadas.length).toBe(0);
    expect(
      screen.queryByText("Ocorrências Registradas"),
    ).not.toBeInTheDocument();
  });

  it("renderiza linhas com DRE e UE como string no modo análise", () => {
    const Listagem =
      require("src/components/screens/PosRecebimento/MemorandoOcorrencias/components/Listagem").default;

    render(
      <Listagem
        objetos={[MEMORANDO_ANALISE_1]}
        mensagemVazia="vazio"
        modo="analise"
      />,
    );

    expect(screen.getByText("Nº do Memorando")).toBeInTheDocument();
    expect(screen.getByText("DRE")).toBeInTheDocument();
    expect(screen.getByText("UE")).toBeInTheDocument();
    expect(screen.queryByText("Data do Registro")).not.toBeInTheDocument();

    expect(screen.getByText("MEM/0010")).toBeInTheDocument();
    expect(
      screen.getByText("DIRETORIA REGIONAL DE EDUCACAO IPIRANGA"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("EMEF PERICLES EUGENIO DA SILVA RAMOS"),
    ).toBeInTheDocument();

    // Ações sem botões no modo análise
    expect(
      screen.queryByTestId("btn-visualizar-memorando"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("btn-imprimir-memorando"),
    ).not.toBeInTheDocument();
  });

  it("exibe mensagem vazia específica quando a consulta em modo análise retorna 0 resultados", async () => {
    render(
      (() => {
        const Listagem =
          require("src/components/screens/PosRecebimento/MemorandoOcorrencias/components/Listagem").default;
        return (
          <Listagem
            objetos={[]}
            mensagemVazia="Nenhum Memorando de Ocorrências encontrado para os filtros informados."
            modo="analise"
          />
        );
      })(),
    );

    expect(screen.getByTestId("mensagem-vazia")).toHaveTextContent(
      "Nenhum Memorando de Ocorrências encontrado para os filtros informados.",
    );
  });
});
