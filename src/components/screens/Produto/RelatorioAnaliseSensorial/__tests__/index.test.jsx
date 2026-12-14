import "@testing-library/jest-dom";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { API_URL } from "src/constants/config";
import { deepCopy } from "src/helpers/utilities";
import { mockGetHomologacao } from "src/mocks/services/produto.service/mockGetHomologacao";
import { mockGetInformacoesGrupo } from "src/mocks/services/produto.service/mockGetInformacoesGrupo";
import mock from "src/services/_mock";
import RelatorioAnaliseSensorial from "..";

const UUID_HOMOLOGACAO = mockGetHomologacao.uuid;
const UUID_PRODUTO = mockGetHomologacao.produto.uuid;
const URL_HOMOLOGACAO = `/homologacoes-produtos/${UUID_HOMOLOGACAO}/`;
const URL_INFORMACOES = "/informacoes-nutricionais/agrupadas/";
const URL_GERAR_PDF = `/homologacoes-produtos/${UUID_HOMOLOGACAO}/gerar-pdf/`;
const URL_RELATORIO = `${API_URL}/produtos/${UUID_PRODUTO}/relatorio-analise-sensorial/`;
const URL_RELATORIO_RECEBIMENTO = `${API_URL}/produtos/${UUID_PRODUTO}/relatorio-analise-sensorial-recebimento/`;
const NOME_ARQUIVO_PDF = `relatorio_produto_${mockGetHomologacao.produto.id_externo}.pdf`;
const BLOB_URL = "blob:relatorio-analise-sensorial";
const NOME_TERCEIRIZADA = "EMPRESA TERCEIRIZADA TESTE";

const ultimaAnaliseAguardandoResposta = {
  status: "AGUARDANDO_RESPOSTA",
  terceirizada: { nome_fantasia: NOME_TERCEIRIZADA },
};

const montarHomologacao = ({ produto = {}, ...overrides } = {}) => {
  const homologacao = deepCopy(mockGetHomologacao);
  return {
    ...homologacao,
    ...overrides,
    produto: { ...homologacao.produto, ...produto },
  };
};

describe("Testes - RelatorioAnaliseSensorial", () => {
  const setup = async (homologacao = montarHomologacao()) => {
    mock.onGet(URL_HOMOLOGACAO).reply(200, homologacao);
    mock.onGet(URL_INFORMACOES).reply(200, deepCopy(mockGetInformacoesGrupo));

    await act(async () => {
      render(
        <MemoryRouter>
          <RelatorioAnaliseSensorial />
        </MemoryRouter>,
      );
    });

    await waitFor(() =>
      expect(screen.queryByText("Carregando...")).not.toBeInTheDocument(),
    );
  };

  const getBotaoGrupo = (nomeGrupo) =>
    within(screen.getByText(nomeGrupo).parentElement).getByRole("button");

  beforeEach(() => {
    mock.resetHandlers();
    mock.resetHistory();
    window.history.pushState({}, "", `/?uuid=${UUID_HOMOLOGACAO}`);
  });

  afterEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("deve exibir o carregamento enquanto os dados não forem retornados", async () => {
    mock.onGet(URL_HOMOLOGACAO).reply(() => new Promise(() => {}));

    await act(async () => {
      render(
        <MemoryRouter>
          <RelatorioAnaliseSensorial />
        </MemoryRouter>,
      );
    });

    expect(screen.getByText("Carregando...")).toBeInTheDocument();
    expect(
      screen.queryByText("Solicitação de análise sensorial"),
    ).not.toBeInTheDocument();
  });

  it("deve buscar a homologação pelo uuid da URL e exibir os dados do produto", async () => {
    await setup(
      montarHomologacao({
        protocolo_analise_sensorial: "AS-00001",
        produto: {
          nome: "PRODUTO TESTE",
          eh_para_alunos_com_dieta: true,
          tem_gluten: true,
          numero_registro: "REG-123",
          tipo: "TIPO 1",
          outras_informacoes: "Outras informações do produto",
        },
      }),
    );

    expect(mock.history.get[0].url).toBe(URL_HOMOLOGACAO);
    expect(
      screen.getByText("Solicitação de análise sensorial"),
    ).toBeInTheDocument();
    expect(screen.getByText("AS-00001")).toBeInTheDocument();
    expect(
      screen.getByText("BUTANTA 07.03.2025/1100, PENHA 07.03.2025/1200"),
    ).toBeInTheDocument();
    expect(screen.getByText("PRODUTO TESTE")).toBeInTheDocument();
    expect(screen.getAllByText("FRIBOI")).toHaveLength(2);
    expect(screen.getAllByText("FRIBOY")).toHaveLength(2);
    expect(screen.getByText("07/03/2025")).toBeInTheDocument();
    expect(
      screen.getByText("ALIMENTAR GESTÃO DE SERVIÇOS LTDA"),
    ).toBeInTheDocument();
    expect(screen.getByText("11 42339311")).toBeInTheDocument();
    expect(screen.getByText("terceirizada@admin.com")).toBeInTheDocument();
    expect(screen.getAllByText("SIM")).toHaveLength(2);
    expect(screen.getByText("200 ML")).toBeInTheDocument();
    expect(screen.getByText("1 COPO")).toBeInTheDocument();
    expect(screen.getByText("REG-123")).toBeInTheDocument();
    expect(screen.getByText("3 ANOS")).toBeInTheDocument();
    expect(screen.getByText("TIPO 1")).toBeInTheDocument();
    expect(screen.getByText("SADADSD")).toBeInTheDocument();
    expect(
      screen.getByText("Outras informações do produto"),
    ).toBeInTheDocument();
    expect(screen.getByText("Anexo 1")).toHaveAttribute(
      "href",
      mockGetHomologacao.produto.imagens[0].arquivo,
    );
  });

  it("deve exibir os textos padrão quando o produto não possuir registro, prazo e classificação", async () => {
    await setup(
      montarHomologacao({
        produto: { numero_registro: "", prazo_validade: "", tipo: "" },
      }),
    );

    expect(screen.getByText("Sem registro")).toBeInTheDocument();
    expect(screen.getByText("Sem prazo")).toBeInTheDocument();
    expect(screen.getByText("Sem classificação")).toBeInTheDocument();
    expect(screen.getAllByText("NÃO")).toHaveLength(3);
    expect(screen.queryByText("Quais?")).not.toBeInTheDocument();
  });

  it("deve exibir os aditivos alergênicos quando o produto possuir", async () => {
    await setup(
      montarHomologacao({
        produto: {
          tem_aditivos_alergenicos: true,
          aditivos: "LEITE E DERIVADOS",
        },
      }),
    );

    expect(screen.getByText("Quais?")).toBeInTheDocument();
    expect(screen.getByText("LEITE E DERIVADOS")).toBeInTheDocument();
  });

  it("deve exibir a tabela de especificações quando o produto não possuir embalagem", async () => {
    await setup();

    expect(screen.getByTestId("produto-tabela")).toBeInTheDocument();
    expect(screen.getByText("LITRO")).toBeInTheDocument();
    expect(screen.getByText("GARRAFA")).toBeInTheDocument();
    expect(screen.queryByText("Embalagem primária")).not.toBeInTheDocument();
  });

  it("deve exibir a embalagem primária quando o produto possuir embalagem", async () => {
    await setup(montarHomologacao({ produto: { embalagem: "PLÁSTICO" } }));

    expect(screen.getByText("Embalagem primária")).toBeInTheDocument();
    expect(screen.getByText("PLÁSTICO")).toBeInTheDocument();
    expect(screen.queryByTestId("produto-tabela")).not.toBeInTheDocument();
  });

  describe("Informações nutricionais", () => {
    it("deve expandir e recolher o grupo de informações nutricionais ao clicar", async () => {
      await setup();
      const botaoCaloria = getBotaoGrupo("CALORIA");

      expect(botaoCaloria).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByText("VALOR ENERGÉTICO")).not.toBeInTheDocument();

      fireEvent.click(botaoCaloria);

      expect(botaoCaloria).toHaveAttribute("aria-expanded", "true");
      expect(botaoCaloria).toHaveClass("fa-angle-up");
      expect(screen.getByText("VALOR ENERGÉTICO")).toBeInTheDocument();
      expect(screen.getByText("1 KCAL")).toBeInTheDocument();
      expect(screen.getByText("1 %")).toBeInTheDocument();

      fireEvent.click(botaoCaloria);

      expect(botaoCaloria).toHaveAttribute("aria-expanded", "false");
      expect(botaoCaloria).toHaveClass("fa-angle-down");
      expect(screen.queryByText("VALOR ENERGÉTICO")).not.toBeInTheDocument();
    });

    it("deve exibir *** para as informações não preenchidas no produto", async () => {
      await setup();

      fireEvent.click(getBotaoGrupo("PROTEÍNAS"));

      expect(screen.getByText("*** G")).toBeInTheDocument();
      expect(screen.getByText("*** %")).toBeInTheDocument();
    });

    it("deve expandir o grupo ao pressionar Enter", async () => {
      await setup();
      const botaoCaloria = getBotaoGrupo("CALORIA");

      fireEvent.keyDown(botaoCaloria, { key: "Enter" });

      expect(botaoCaloria).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByText("VALOR ENERGÉTICO")).toBeInTheDocument();
    });
  });

  describe("Botões de ação", () => {
    const fetchOriginal = global.fetch;
    const createObjectURLOriginal = URL.createObjectURL;
    let anchorClickSpy;

    beforeEach(() => {
      global.fetch = jest.fn().mockResolvedValue({
        blob: () => Promise.resolve(new Blob(["pdf"])),
      });
      URL.createObjectURL = jest.fn().mockReturnValue(BLOB_URL);
      anchorClickSpy = jest
        .spyOn(HTMLAnchorElement.prototype, "click")
        .mockImplementation(() => {});
    });

    afterEach(() => {
      global.fetch = fetchOriginal;
      URL.createObjectURL = createObjectURLOriginal;
      anchorClickSpy.mockRestore();
    });

    const expectDownloadDoPdf = async () => {
      await waitFor(() => expect(anchorClickSpy).toHaveBeenCalledTimes(1));
      const linkDownload = anchorClickSpy.mock.contexts[0];
      expect(linkDownload.href).toBe(BLOB_URL);
      expect(linkDownload.download).toBe(NOME_ARQUIVO_PDF);
    };

    it("deve gerar o documento de entrega e sinalizar o PDF como gerado", async () => {
      mock.onPost(URL_GERAR_PDF).reply(200, {});
      await setup();

      fireEvent.click(screen.getByText("Documento de entrega"));

      await waitFor(() => expect(mock.history.post).toHaveLength(1));
      expect(mock.history.post[0].url).toBe(URL_GERAR_PDF);
      expect(global.fetch).toHaveBeenCalledWith(
        URL_RELATORIO_RECEBIMENTO,
        expect.objectContaining({ method: "GET" }),
      );
      await expectDownloadDoPdf();
    });

    it("deve imprimir o relatório de análise sensorial", async () => {
      await setup();

      fireEvent.click(screen.getByTitle("imprimir"));

      expect(global.fetch).toHaveBeenCalledWith(
        URL_RELATORIO,
        expect.objectContaining({ method: "GET" }),
      );
      await expectDownloadDoPdf();
    });

    it("deve desabilitar o botão Responder quando não houver análise sensorial", async () => {
      await setup(montarHomologacao({ ultima_analise: null }));

      expect(screen.getByText("Responder").closest("button")).toBeDisabled();
    });

    it("deve desabilitar o botão Responder quando a análise não estiver aguardando resposta", async () => {
      localStorage.setItem("nome_instituicao", `"${NOME_TERCEIRIZADA}"`);
      await setup(
        montarHomologacao({
          ultima_analise: {
            ...ultimaAnaliseAguardandoResposta,
            status: "RESPONDIDA",
          },
        }),
      );

      expect(screen.getByText("Responder").closest("button")).toBeDisabled();
    });

    it("deve desabilitar o botão Responder quando a análise for de outra terceirizada", async () => {
      localStorage.setItem("nome_instituicao", '"OUTRA TERCEIRIZADA"');
      await setup(
        montarHomologacao({ ultima_analise: ultimaAnaliseAguardandoResposta }),
      );

      expect(screen.getByText("Responder").closest("button")).toBeDisabled();
    });

    it("deve abrir e fechar o modal de resposta quando a análise for da terceirizada logada", async () => {
      localStorage.setItem("nome_instituicao", `"${NOME_TERCEIRIZADA}"`);
      await setup(
        montarHomologacao({ ultima_analise: ultimaAnaliseAguardandoResposta }),
      );
      const botaoResponder = screen.getByText("Responder").closest("button");

      expect(botaoResponder).toBeEnabled();

      fireEvent.click(botaoResponder);

      expect(
        await screen.findByText("Responder análise sensorial"),
      ).toBeInTheDocument();

      fireEvent.click(screen.getByText("Voltar"));

      await waitFor(() =>
        expect(
          screen.queryByText("Responder análise sensorial"),
        ).not.toBeInTheDocument(),
      );
    });
  });

  it("deve formatar os protocolos de dieta separando por ponto e vírgula e finalizando com ponto", () => {
    const instance = new RelatorioAnaliseSensorial({});
    const lista = [{ nome: "Dieta A" }, { nome: "Dieta B" }];

    render(instance.exibir_protocolo_dieta(lista[0], 0, lista));
    expect(screen.getByText("Dieta A;")).toBeInTheDocument();

    render(instance.exibir_protocolo_dieta(lista[1], 1, lista));
    expect(screen.getByText("Dieta B.")).toBeInTheDocument();
  });
});
