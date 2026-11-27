import "@testing-library/jest-dom";
import {
  render,
  screen,
  waitFor,
  act,
  fireEvent,
  within,
} from "@testing-library/react";
import React from "react";
import mock from "src/services/_mock";
import { MemoryRouter } from "react-router-dom";
import RelatorioCronograma from "../index";
import { mockCronogramasResponse } from "src/mocks/cronograma.service/mockGetListagemRelatorio";
import { mockCronogramasResponsePag2 } from "src/mocks/cronograma.service/mockGetListagemRelatorio";
import { mockCronogramasResponseVazio } from "src/mocks/cronograma.service/mockGetListagemRelatorio";
import { mockMeusDadosCEI } from "src/mocks/meusDados/escola/CEI";

import { mockTerceirizadasEmpresasCronomagramas } from "src/mocks/cronograma.service/mockGetListaTerceirizadasEmpresasCronomagramas";
import { mockCadProdEditalCompletaLog } from "src/mocks/cronograma.service/mockGetListaCadProdEditalCompletaLog";
import { mockListaCronomagramasCadastro } from "src/mocks/cronograma.service/mockGetListaCronomagramasCadastro";

describe("Relatório Cronograma - Integração", () => {
  const renderComponent = () => {
    render(
      <MemoryRouter>
        <RelatorioCronograma />
      </MemoryRouter>,
    );
  };

  const clicarBotaoFiltrar = async () => {
    const botaoFiltrar = screen.getByTestId("botao-filtrar");
    await act(async () => {
      fireEvent.click(botaoFiltrar);
    });
  };

  const expandirPrimeiroCronograma = async () => {
    const iconeExpandir = screen.getAllByTestId("icone-expandir")[0];
    await act(async () => {
      fireEvent.click(iconeExpandir);
    });
  };

  const clicarBotaoLimparFiltros = async () => {
    const botaoFiltrar = screen.getByText("Limpar Filtros");
    await act(async () => {
      fireEvent.click(botaoFiltrar);
    });
  };

  const obterFiltro = (rotulo: string) => {
    const filtro = screen
      .getByText(rotulo)
      .closest<HTMLDivElement>(".final-form-multi-select");

    if (!filtro) {
      throw new Error(`Filtro não encontrado: ${rotulo}`);
    }

    return within(filtro);
  };

  const abrirFiltro = (rotulo: string, placeholder: string) => {
    const filtro = obterFiltro(rotulo);
    fireEvent.click(filtro.getByText(placeholder));
    return filtro;
  };

  const selecionarNovosFiltros = () => {
    const programas = abrirFiltro(
      "Filtrar por Tipo de Programa",
      "Selecione os Programas",
    );
    fireEvent.click(
      programas.getByRole("checkbox", { name: "Alimentação Escolar" }),
    );

    const modalidades = abrirFiltro(
      "Filtrar por Modalidade/Tipo",
      "Selecione as Modalidades/Tipos",
    );
    fireEvent.click(
      modalidades.getByRole("checkbox", { name: "Não Informado" }),
    );
  };

  const obterConsultas = () =>
    mock.history.get.filter(
      (requisicao) => requisicao.url === "/cronogramas/listagem-relatorio/",
    );

  beforeEach(async () => {
    // Mock global do HTMLCanvasElement
    (global.HTMLCanvasElement.prototype.getContext as jest.Mock) = jest.fn(
      () => ({
        font: "",
        measureText: jest.fn(() => ({ width: 100 })),
      }),
    );

    mock.reset();
    mock
      .onGet("/terceirizadas/lista-empresas-cronograma/")
      .reply(200, mockTerceirizadasEmpresasCronomagramas);
    mock
      .onGet("/cadastro-produtos-edital/lista-completa-logistica/")
      .reply(200, mockCadProdEditalCompletaLog);

    mock
      .onGet("/cronogramas/lista-cronogramas-cadastro/")
      .reply(200, mockListaCronomagramasCadastro);

    mock.onGet("/usuarios/meus-dados/").reply(200, mockMeusDadosCEI);

    mock
      .onGet("/cronogramas/listagem-relatorio/")
      .reply(200, mockCronogramasResponse);

    await act(async () => {
      renderComponent();
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("Deve renderizar cronogramas e totalizadores após aplicar filtro", async () => {
    await clicarBotaoFiltrar();

    await waitFor(() => {
      expect(
        screen.getByText("Total de Cronogramas Criados"),
      ).toBeInTheDocument();
    });
  });

  it("Exibir mensagem após aplicar filtro com retorno vazio", async () => {
    mock
      .onGet("/cronogramas/listagem-relatorio/")
      .reply(200, mockCronogramasResponseVazio);

    await clicarBotaoFiltrar();

    await waitFor(() => {
      expect(
        screen.getByText("Nenhum resultado encontrado"),
      ).toBeInTheDocument();
    });
  });

  it("Limpar filtros", async () => {
    await clicarBotaoLimparFiltros();

    await waitFor(() => {
      expect(
        screen.getByText("Total de Cronogramas Criados"),
      ).toBeInTheDocument();
    });
  });

  it("Deve renderizar cronogramas e totalizadores após aplicar filtro", async () => {
    await clicarBotaoFiltrar();

    await waitFor(() => {
      expect(
        screen.getByText("Total de Cronogramas Criados"),
      ).toBeInTheDocument();
    });
  });

  it("Paginação deve buscar nova página", async () => {
    mock
      .onGet("/cronogramas/listagem-relatorio/")
      .reply(200, mockCronogramasResponsePag2);

    await clicarBotaoFiltrar();

    const paginaDois = document.querySelector(
      ".ant-pagination .ant-pagination-item-2",
    );
    fireEvent.click(paginaDois);

    await waitFor(() => {
      expect(screen.getAllByText("PITANGA").length).toBeGreaterThan(0);
      expect(screen.getAllByText("180/2024A").length).toBeGreaterThan(0);
    });
  });

  it("Exportar em PDF", async () => {
    mock
      .onGet("/cronogramas/gerar-relatorio-pdf-async/")
      .reply(200, { status: 200 });

    await clicarBotaoFiltrar();

    const botaoDonwloadPdf = screen.getByText("Baixar em PDF");
    await act(async () => {
      fireEvent.click(botaoDonwloadPdf);
    });

    await waitFor(() => {
      expect(
        screen.getAllByText("Geração solicitada com sucesso.").length,
      ).toBeGreaterThan(0);
    });
  });

  it("Exportar em Excel", async () => {
    mock
      .onGet("/cronogramas/gerar-relatorio-xlsx-async/")
      .reply(200, { status: 200 });

    await clicarBotaoFiltrar();

    const botaoDonwloadPdf = screen.getByText("Baixar em Excel");
    await act(async () => {
      fireEvent.click(botaoDonwloadPdf);
    });

    await waitFor(() => {
      expect(
        screen.getAllByText("Geração solicitada com sucesso.").length,
      ).toBeGreaterThan(0);
    });
  });

  it("Deve expandir cronograma e renderizar tabela de etapas", async () => {
    await clicarBotaoFiltrar();

    await waitFor(() => {
      expect(screen.getByText("203/2025A")).toBeInTheDocument();
    });

    await expandirPrimeiroCronograma();

    // Verifica se os headers da tabela de etapas aparecem
    await waitFor(() => {
      expect(screen.getByText("Etapa")).toBeInTheDocument();
      expect(screen.getByText("Parte")).toBeInTheDocument();
      expect(screen.getByText("Data programada")).toBeInTheDocument();
      expect(screen.getByText("Total de Embalagens")).toBeInTheDocument();
      expect(screen.getByText("Situação")).toBeInTheDocument();
    });
  });

  it("Deve renderizar fichas de recebimento com situações corretas", async () => {
    await clicarBotaoFiltrar();
    await expandirPrimeiroCronograma();

    await waitFor(() => {
      expect(screen.getAllByText("Recebido").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Ocorrência").length).toBeGreaterThan(0);
      expect(screen.getAllByText("A receber").length).toBeGreaterThan(0);
    });
  });

  it("Links de ocorrência devem ser clicáveis", async () => {
    await clicarBotaoFiltrar();
    await expandirPrimeiroCronograma();

    await waitFor(() => {
      const linksOcorrencia = screen.getAllByText("Ocorrência");
      const primeiroLink = linksOcorrencia.find((el) => el.tagName === "A");

      if (primeiroLink) {
        expect(primeiroLink).toHaveClass("link-ocorrencia");
        expect(primeiroLink).toHaveAttribute("href", "#");
      }
    });
  });

  it("Deve renderizar múltiplas linhas para etapa com múltiplas fichas de recebimento", async () => {
    await clicarBotaoFiltrar();
    await expandirPrimeiroCronograma();

    await waitFor(() => {
      const ocorrencias = screen.getAllByText("Ocorrência");
      const recebidos = screen.getAllByText("Recebido");

      expect(ocorrencias.length).toBe(4);
      expect(recebidos.length).toBe(3);
    });
  });

  it("Deve renderizar filtro de situação com as 3 opções corretas", async () => {
    await waitFor(() => {
      expect(screen.getByText("Filtrar por Situação")).toBeInTheDocument();
    });

    const filtroSituacao = screen.getByText("Selecione as situações");
    await act(async () => {
      fireEvent.click(filtroSituacao);
    });

    await waitFor(() => {
      expect(screen.getByText("Recebido")).toBeInTheDocument();
      expect(screen.getByText("Ocorrência")).toBeInTheDocument();
      expect(screen.getByText("A Receber")).toBeInTheDocument();
    });

    const opcaoRecebido = screen.getByText("Recebido");
    await act(async () => {
      fireEvent.click(opcaoRecebido);
    });

    await clicarBotaoFiltrar();

    await waitFor(() => {
      expect(
        screen.getByText("Total de Cronogramas Criados"),
      ).toBeInTheDocument();
    });
  });

  describe("Filtros de programa e modalidade", () => {
    const filtros = [
      {
        rotulo: "Filtrar por Tipo de Programa",
        placeholder: "Selecione os Programas",
        selecionarTodos: "Todos",
        parametro: "tipo_programa",
        opcoes: ["Alimentação Escolar", "Leve Leite"],
      },
      {
        rotulo: "Filtrar por Modalidade/Tipo",
        placeholder: "Selecione as Modalidades/Tipos",
        selecionarTodos: "Todas",
        parametro: "modalidade",
        opcoes: [
          "Chamada Pública",
          "Contratação Direta",
          "Não Informado",
          "Pregão Eletrônico",
        ],
      },
    ];

    it("apresenta os novos filtros após Situação, na ordem prevista na historia", () => {
      const rotulos = [
        "Filtrar por Situação",
        "Filtrar por Tipo de Programa",
        "Filtrar por Modalidade/Tipo",
      ].map((rotulo) => screen.getByText(rotulo));

      expect(
        rotulos[0].compareDocumentPosition(rotulos[1]) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(
        rotulos[1].compareDocumentPosition(rotulos[2]) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(screen.getByText("Selecione os Programas")).toBeInTheDocument();
      expect(
        screen.getByText("Selecione as Modalidades/Tipos"),
      ).toBeInTheDocument();
    });

    it.each(filtros)(
      "$rotulo: apresenta as opções e permite selecionar e desmarcar todas",
      async ({ rotulo, placeholder, selecionarTodos, parametro, opcoes }) => {
        const filtro = abrirFiltro(rotulo, placeholder);
        const todasAsOpcoes = filtro.getByRole("checkbox", {
          name: selecionarTodos,
        });

        expect(filtro.getAllByRole("checkbox")).toHaveLength(opcoes.length + 1);
        for (const opcao of opcoes) {
          expect(
            filtro.getByRole("checkbox", { name: opcao }),
          ).not.toBeChecked();
        }

        fireEvent.click(todasAsOpcoes);

        for (const checkbox of filtro.getAllByRole("checkbox")) {
          expect(checkbox).toBeChecked();
        }

        await clicarBotaoFiltrar();
        const consultas = obterConsultas();
        expect(consultas[consultas.length - 1].params.has(parametro)).toBe(
          false,
        );

        fireEvent.click(todasAsOpcoes);

        for (const checkbox of filtro.getAllByRole("checkbox")) {
          expect(checkbox).not.toBeChecked();
        }
        expect(filtro.getByText(placeholder)).toBeInTheDocument();
      },
    );

    it.each([
      ["Alimentação Escolar", "tipo_programa", "ALIMENTACAO_ESCOLAR"],
      ["Leve Leite", "tipo_programa", "LEVE_LEITE"],
      ["Chamada Pública", "modalidade", "CHAMADA_PUBLICA"],
      ["Contratação Direta", "modalidade", "CONTRATACAO_DIRETA"],
      ["Não Informado", "modalidade", "NAO_INFORMADO"],
      ["Pregão Eletrônico", "modalidade", "PREGAO_ELETRONICO"],
    ])("envia o valor de %s na consulta", async (opcao, parametro, valor) => {
      const configuracao = filtros.find(
        (filtro) => filtro.parametro === parametro,
      );
      if (!configuracao) {
        throw new Error(`Configuração não encontrada: ${parametro}`);
      }
      const filtro = abrirFiltro(configuracao.rotulo, configuracao.placeholder);
      fireEvent.click(filtro.getByRole("checkbox", { name: opcao }));

      await clicarBotaoFiltrar();

      const consultas = obterConsultas();
      const parametros = consultas[consultas.length - 1].params;
      expect(parametros.getAll(parametro)).toEqual([valor]);
    });

    it("não restringe a consulta quando os novos filtros de tipo de programa e modalidade estão vazios", async () => {
      await clicarBotaoFiltrar();

      const consultas = obterConsultas();
      const parametros = consultas[consultas.length - 1].params;
      expect(parametros.has("tipo_programa")).toBe(false);
      expect(parametros.has("modalidade")).toBe(false);
      expect(
        screen.getByText("Total de Cronogramas Criados"),
      ).toBeInTheDocument();
    });

    it("limpa os novos filtros e remove seus parâmetros da consulta", async () => {
      selecionarNovosFiltros();
      await clicarBotaoFiltrar();
      await clicarBotaoLimparFiltros();

      expect(screen.getByText("Selecione os Programas")).toBeInTheDocument();
      expect(
        screen.getByText("Selecione as Modalidades/Tipos"),
      ).toBeInTheDocument();
      await clicarBotaoFiltrar();

      const consultas = obterConsultas();
      const parametros = consultas[consultas.length - 1].params;
      expect(parametros.has("tipo_programa")).toBe(false);
      expect(parametros.has("modalidade")).toBe(false);
    });

    it("mantém os novos filtros ao mudar de página", async () => {
      selecionarNovosFiltros();
      await clicarBotaoFiltrar();

      const segundaPagina = document.querySelector<HTMLLIElement>(
        ".ant-pagination .ant-pagination-item-2",
      );
      if (!segundaPagina) {
        throw new Error("Segunda página não encontrada");
      }
      fireEvent.click(segundaPagina);

      await waitFor(() => {
        const consultas = obterConsultas();
        const parametros = consultas[consultas.length - 1].params;
        expect(parametros.get("page")).toBe("2");
        expect(parametros.getAll("tipo_programa")).toEqual([
          "ALIMENTACAO_ESCOLAR",
        ]);
        expect(parametros.getAll("modalidade")).toEqual(["NAO_INFORMADO"]);
      });
    });
  });
});
