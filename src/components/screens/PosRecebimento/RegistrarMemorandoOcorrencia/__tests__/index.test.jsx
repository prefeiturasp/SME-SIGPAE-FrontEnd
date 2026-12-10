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

import mock from "src/services/_mock";
import { mockListaUnidadesMedidaLogistica } from "src/mocks/cronograma.service/mockGetUnidadesDeMedidaLogistica";

import RegistrarMemorandoOcorrencia from "../index";

const mockNavigate = jest.fn();

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

jest.mock("src/components/Shareable/Toast/dialogs");

const URL_UNIDADES = "/unidades-medida-logistica/lista-nomes-abreviacoes/";
const URL_OPCOES = "/pos-recebimento/memorandos-ocorrencia/opcoes/";
const URL_CADASTRO = "/pos-recebimento/memorandos-ocorrencia/";

const UUID_KG = "9fec9127-c22f-49c5-b8f4-633039bc6b7f";
const UUID_GRAMA = "757d6fb9-bfc7-47fe-84ca-4cc5ef952c72";

const TIPO_RETIRADA = "RETIRADA_IMPROPRIO_CONSUMO";
const TIPO_OUTRO = "RECLAMACAO_QUALIDADE";
const MOTIVO_CARACTERISTICAS_ALTERADAS = "CARACTERISTICAS_ALTERADAS";
const LABEL_CARACTERISTICAS_ALTERADAS =
  "COM CARACTERÍSTICAS ALTERADAS - ESPECIFICAR NO CAMPO ABAIXO";

const mockOpcoesFlv = {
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
    { valor: TIPO_OUTRO, label: "Reclamação de Qualidade" },
    {
      valor: TIPO_RETIRADA,
      label: "Retirada de Alimento Impróprio para o Consumo",
    },
    {
      valor: "DEVOLUCAO_ALIMENTO_PROPRIO",
      label: "Devolução de Alimento Próprio para o Consumo",
    },
  ],
  motivos: [
    {
      valor: MOTIVO_CARACTERISTICAS_ALTERADAS,
      label: LABEL_CARACTERISTICAS_ALTERADAS,
    },
    {
      valor: "ALTERACAO_TEXTURA",
      label:
        "ALTERAÇÃO TEXTURA (OU CONSISTÊNCIA), ODOR, SABOR, APARÊNCIA, ETC...",
    },
    {
      valor: "OUTROS",
      label: "OUTROS - ESPECIFICAR NO CAMPO ABAIXO",
    },
  ],
  tipos_por_categoria: {
    NAO_PERECIVEIS: [TIPO_OUTRO, TIPO_RETIRADA, "DEVOLUCAO_ALIMENTO_PROPRIO"],
    PERECIVEIS_RESFRIADOS_CONGELADOS: [TIPO_OUTRO],
    FLV: [TIPO_OUTRO],
    LEVE_LEITE: [TIPO_OUTRO, TIPO_RETIRADA, "DEVOLUCAO_ALIMENTO_PROPRIO"],
  },
  motivos_por_categoria_e_tipo: {
    FLV: {
      [TIPO_OUTRO]: [MOTIVO_CARACTERISTICAS_ALTERADAS],
    },
    PERECIVEIS_RESFRIADOS_CONGELADOS: {
      [TIPO_OUTRO]: [MOTIVO_CARACTERISTICAS_ALTERADAS],
    },
    NAO_PERECIVEIS: {
      [TIPO_OUTRO]: ["ALTERACAO_TEXTURA", "OUTROS"],
      [TIPO_RETIRADA]: ["ALTERACAO_TEXTURA", "OUTROS"],
    },
    LEVE_LEITE: {
      [TIPO_OUTRO]: ["ALTERACAO_TEXTURA", "OUTROS"],
    },
  },
  motivos_que_exigem_descricao: [MOTIVO_CARACTERISTICAS_ALTERADAS, "OUTROS"],
  tipos_que_exigem_quantidade_minima: [TIPO_RETIRADA],
  quantidade_minima_retirada_kg: 10,
  categorias_sem_lote: ["FLV"],
};

const mockOpcoesComRetirada = {
  categorias: [{ valor: "NAO_PERECIVEIS", label: "Não Perecíveis" }],
  tipos_ocorrencia: [
    {
      valor: TIPO_RETIRADA,
      label: "Retirada de Alimento Impróprio para Consumo",
    },
    { valor: TIPO_OUTRO, label: "Reclamação de Qualidade" },
  ],
  motivos: [],
  tipos_por_categoria: { NAO_PERECIVEIS: [TIPO_RETIRADA, TIPO_OUTRO] },
  motivos_por_categoria_e_tipo: {},
  motivos_que_exigem_descricao: [],
  tipos_que_exigem_quantidade_minima: [TIPO_RETIRADA],
  quantidade_minima_retirada_kg: 10,
};

const setup = async () => {
  render(
    <MemoryRouter>
      <RegistrarMemorandoOcorrencia />
    </MemoryRouter>,
  );
  await waitFor(() => {
    const unidadeSelect = screen
      .getByTestId("unidade-medida")
      .querySelector("select");
    expect(
      unidadeSelect.querySelector(`option[value="${UUID_KG}"]`),
    ).toBeTruthy();
  });
};

const setupComOpcoes = async (opcoes = mockOpcoesFlv) => {
  mock.onGet(URL_OPCOES).reply(200, opcoes);
  await setup();
  await waitFor(() => {
    const categoriaSelect = screen
      .getByTestId("categoria")
      .querySelector("select");
    expect(
      categoriaSelect.querySelector('option[value="NAO_PERECIVEIS"]'),
    ).toBeTruthy();
  });
};

const selecionar = (testId, value, escopo = document.body) => {
  fireEvent.change(within(escopo).getByTestId(testId).querySelector("select"), {
    target: { value },
  });
};

const preencherLote = (index, escopo = document.body, quantidade = "10") => {
  const query = within(escopo);
  fireEvent.change(query.getByTestId(`lote-${index}`), {
    target: { value: `LOTE ${index}` },
  });
  fireEvent.change(query.getByTestId(`marca-${index}`), {
    target: { value: `MARCA ${index}` },
  });
  fireEvent.change(
    query.getByTestId(`data-fabricacao-${index}`).querySelector("input"),
    { target: { value: "01/01/2026" } },
  );
  fireEvent.change(
    query.getByTestId(`data-validade-${index}`).querySelector("input"),
    { target: { value: "01/01/2027" } },
  );
  fireEvent.change(query.getByTestId(`quantidade-${index}`), {
    target: { value: quantidade },
  });
};

const preencherDadosProduto = (
  escopo = document.body,
  categoria = "NAO_PERECIVEIS",
  produto = "ARROZ TIPO 1",
) => {
  selecionar("categoria", categoria, escopo);
  fireEvent.change(within(escopo).getByTestId("produto"), {
    target: { value: produto },
  });
};

const anexarFoto = async (escopo = document.body, nomeArquivo = "foto.png") => {
  const arquivo = new File(["img"], nomeArquivo, { type: "image/png" });
  fireEvent.change(within(escopo).getByTestId("anexos"), {
    target: { files: [arquivo] },
  });
  await waitFor(() => {
    expect(within(escopo).getByText(nomeArquivo)).toBeInTheDocument();
  });
};

const preencherOcorrenciaNaoPerecivelCompleta = async (
  escopo,
  {
    produto = "ARROZ TIPO 1",
    motivo = "ALTERACAO_TEXTURA",
    nomeFoto = "arroz.png",
  } = {},
) => {
  preencherDadosProduto(escopo, "NAO_PERECIVEIS", produto);
  preencherLote(0, escopo);
  selecionar("unidade-medida", UUID_KG, escopo);
  selecionar("tipo-ocorrencia", TIPO_OUTRO, escopo);
  selecionar("motivo", motivo, escopo);
  await anexarFoto(escopo, nomeFoto);
};

describe("RegistrarMemorandoOcorrencia", () => {
  beforeEach(() => {
    mock.reset();
    mockNavigate.mockClear();
    mock.onGet(URL_UNIDADES).reply(200, mockListaUnidadesMedidaLogistica);
  });

  it("exibe os campos e placeholders do formulário", async () => {
    await setup();

    expect(screen.getByText("Dados do Produto")).toBeInTheDocument();
    expect(screen.getByText("Categoria")).toBeInTheDocument();
    expect(screen.getByText("Selecione a Categoria")).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Digite aqui o Nome do Produto"),
    ).toBeInTheDocument();
    expect(screen.getByText("Tipo de Ocorrência")).toBeInTheDocument();
    expect(screen.getByText("Unidade de Medida")).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Digite aqui o Lote do Produto"),
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Digite aqui a Marca do Produto"),
    ).toBeInTheDocument();
    expect(screen.getAllByPlaceholderText("Selecione a data")).toHaveLength(2);
    expect(
      screen.getByText("Quantidade com Problema / Devolução"),
    ).toBeInTheDocument();
    expect(screen.getByText("+ Adicionar Novo Lote")).toBeInTheDocument();
    expect(
      screen.getByText("+ Adicionar Produto/Ocorrência"),
    ).toBeInTheDocument();
  });

  it("mantém o botão de adicionar lote desabilitado até o lote atual estar completo e a unidade de medida selecionada", async () => {
    await setup();

    const botaoAdicionar = screen.getByTestId("adicionar-lote");
    expect(botaoAdicionar).toBeDisabled();

    preencherLote(0);
    expect(screen.getByTestId("adicionar-lote")).toBeDisabled();

    selecionar("unidade-medida", UUID_KG);
    expect(screen.getByTestId("adicionar-lote")).not.toBeDisabled();
  });

  it("exibe o tooltip do botão de adicionar lote apenas quando ele está desabilitado", async () => {
    await setup();

    const botaoDesabilitado = screen.getByTestId("adicionar-lote");
    expect(botaoDesabilitado).toBeDisabled();

    fireEvent.mouseEnter(botaoDesabilitado.parentElement);

    expect(
      await screen.findByText(
        "Preencha os dados do lote atual para adicionar um novo lote.",
      ),
    ).toBeInTheDocument();

    preencherLote(0);
    selecionar("unidade-medida", UUID_KG);
    expect(screen.getByTestId("adicionar-lote")).not.toBeDisabled();

    fireEvent.mouseEnter(screen.getByTestId("adicionar-lote"));

    await waitFor(() => {
      expect(
        screen.queryByText(
          "Preencha os dados do lote atual para adicionar um novo lote.",
        ),
      ).not.toBeInTheDocument();
    });
  });

  it("padroniza produto e marca em maiúsculas sem acentos", async () => {
    await setup();

    fireEvent.change(screen.getByTestId("produto"), {
      target: { value: "Açúcar cristal" },
    });
    fireEvent.change(screen.getByTestId("marca-0"), {
      target: { value: "Tio João" },
    });

    expect(screen.getByTestId("produto")).toHaveValue("ACUCAR CRISTAL");
    expect(screen.getByTestId("marca-0")).toHaveValue("TIO JOAO");
  });

  it("adiciona um novo lote preservando os dados do anterior e mostra a abreviação da unidade no suffix dos lotes adicionais", async () => {
    await setup();
    preencherLote(0);
    selecionar("unidade-medida", UUID_KG);
    fireEvent.click(screen.getByTestId("adicionar-lote"));

    expect(screen.getByTestId("lote-1")).toBeInTheDocument();
    expect(screen.getByTestId("lote-0")).toHaveValue("LOTE 0");
    expect(screen.getByTestId("remover-lote-1")).toBeInTheDocument();
    expect(screen.queryByTestId("remover-lote-0")).not.toBeInTheDocument();

    const containerQuantidade1 = screen
      .getByTestId("quantidade-1")
      .closest(".input-com-sufixo");
    expect(containerQuantidade1).toHaveTextContent("kg");
  });

  it("bloqueia o envio e exibe a mensagem quando há lotes duplicados", async () => {
    await setup();
    preencherDadosProduto();
    selecionar("unidade-medida", UUID_KG);
    preencherLote(0);
    fireEvent.click(screen.getByTestId("adicionar-lote"));

    fireEvent.change(screen.getByTestId("lote-1"), {
      target: { value: "LOTE 0" },
    });
    fireEvent.change(screen.getByTestId("marca-1"), {
      target: { value: "MARCA 0" },
    });
    fireEvent.change(
      screen.getByTestId("data-fabricacao-1").querySelector("input"),
      { target: { value: "01/01/2026" } },
    );
    fireEvent.change(
      screen.getByTestId("data-validade-1").querySelector("input"),
      { target: { value: "01/01/2027" } },
    );
    fireEvent.change(screen.getByTestId("quantidade-1"), {
      target: { value: "5" },
    });

    expect(
      await screen.findByTestId("erro-lote-duplicado-1"),
    ).toHaveTextContent(
      "Este lote já foi informado para o produto. Verifique os dados e tente novamente.",
    );
    expect(screen.getByTestId("salvar-ocorrencia")).toBeDisabled();
  });

  it("não exclui o lote ao cancelar o modal", async () => {
    await setup();
    preencherLote(0);
    selecionar("unidade-medida", UUID_KG);
    fireEvent.click(screen.getByTestId("adicionar-lote"));
    fireEvent.click(screen.getByTestId("remover-lote-1"));

    expect(screen.getByText("Excluir Lote")).toBeInTheDocument();
    expect(
      screen.getByText("Deseja realmente excluir o Lote?"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("Não"));

    expect(screen.getByTestId("lote-1")).toBeInTheDocument();
  });

  it("exclui somente o lote selecionado ao confirmar", async () => {
    await setup();
    preencherLote(0);
    selecionar("unidade-medida", UUID_KG);
    fireEvent.click(screen.getByTestId("adicionar-lote"));
    fireEvent.click(screen.getByTestId("remover-lote-1"));

    await act(async () => {
      fireEvent.click(screen.getByText("Sim"));
    });

    await waitFor(() => {
      expect(screen.queryByTestId("lote-1")).not.toBeInTheDocument();
    });
    expect(screen.getByTestId("lote-0")).toHaveValue("LOTE 0");
  });

  it("mantém o envio desabilitado com campos obrigatórios vazios", async () => {
    await setup();
    expect(screen.getByTestId("salvar-ocorrencia")).toBeDisabled();
  });

  describe("Seção Dados da Ocorrência e Anexos", () => {
    it("renderiza a seção com Tipo e Motivo desabilitados sem categoria", async () => {
      await setup();
      expect(screen.getByText("Dados da Ocorrência")).toBeInTheDocument();
      expect(
        screen.getByTestId("tipo-ocorrencia").querySelector("select"),
      ).toBeDisabled();
      expect(
        screen.getByTestId("motivo").querySelector("select"),
      ).toBeDisabled();
    });

    it("não renderiza o campo Descrição detalhada inicialmente", async () => {
      await setup();
      expect(
        screen.queryByTestId("descricao-detalhada"),
      ).not.toBeInTheDocument();
    });

    it("renderiza a seção de Anexos com texto obrigatório, botão e help text", async () => {
      await setup();
      expect(screen.getByText("Anexos")).toBeInTheDocument();
      expect(
        screen.getByText("Obrigatório anexar Fotos do Produto"),
      ).toBeInTheDocument();
      expect(screen.getByText("Anexar Fotos do Produto")).toBeInTheDocument();
      expect(
        screen.getByText(
          "Extensões permitidas: PDF, PNG, JPG, JPEG. Tamanho máximo: 10MB.",
        ),
      ).toBeInTheDocument();
    });

    it("renderiza o texto de responsabilidade com citações legais", async () => {
      await setup();
      const texto = screen.getByText(/responsabilidade do Diretor/i);
      expect(texto).toHaveTextContent("Decreto n° 29.692");
      expect(texto).toHaveTextContent("Portaria intersecretarial 001/2008");
    });
  });

  describe("Validação de quantidade mínima", () => {
    const preparar = async (uuidUnidade = UUID_KG) => {
      mock.onGet(URL_OPCOES).reply(200, mockOpcoesComRetirada);
      await setup();
      selecionar("categoria", "NAO_PERECIVEIS");
      selecionar("unidade-medida", uuidUnidade);
      selecionar("tipo-ocorrencia", TIPO_RETIRADA);
    };

    it("exibe alerta laranja ao selecionar o tipo de retirada", async () => {
      await preparar();
      expect(
        await screen.findByTestId("alerta-quantidade-minima"),
      ).toBeInTheDocument();
    });

    it("exibe erro de quantidade mínima e bloqueia o envio quando total < 10 kg", async () => {
      await preparar();
      expect(
        await screen.findByTestId("erro-quantidade-minima"),
      ).toHaveTextContent("Quantidade mínima para retirada é de 10 kg");
      expect(screen.getByTestId("salvar-ocorrencia")).toBeDisabled();
    });

    it("não exibe erro quando a unidade de medida não é kg", async () => {
      await preparar(UUID_GRAMA);
      expect(
        screen.queryByTestId("erro-quantidade-minima"),
      ).not.toBeInTheDocument();
    });

    it("oculta alerta e erro ao trocar para outro tipo de ocorrência", async () => {
      await preparar();
      selecionar("tipo-ocorrencia", TIPO_OUTRO);
      await waitFor(() => {
        expect(
          screen.queryByTestId("alerta-quantidade-minima"),
        ).not.toBeInTheDocument();
      });
      expect(
        screen.queryByTestId("erro-quantidade-minima"),
      ).not.toBeInTheDocument();
    });
  });

  describe("Categoria FLV (História 161118)", () => {
    const setupFlv = async () => {
      await setupComOpcoes(mockOpcoesFlv);
    };

    it("exibe apenas os campos de FLV e oculta lote, marca, datas, quantidade total e botão de adicionar lote", async () => {
      await setupFlv();
      selecionar("categoria", "FLV");

      expect(screen.getByText("Dados do Produto")).toBeInTheDocument();
      expect(screen.getByText("Dados da Ocorrência")).toBeInTheDocument();
      expect(screen.getByTestId("categoria")).toBeInTheDocument();
      expect(
        screen.getByPlaceholderText("Digite aqui o Nome do Produto"),
      ).toBeInTheDocument();
      expect(screen.getByTestId("quantidade-0")).toBeInTheDocument();
      expect(screen.getByTestId("unidade-medida")).toBeInTheDocument();

      expect(screen.queryByTestId("lote-0")).not.toBeInTheDocument();
      expect(screen.queryByTestId("marca-0")).not.toBeInTheDocument();
      expect(screen.queryByTestId("data-fabricacao-0")).not.toBeInTheDocument();
      expect(screen.queryByTestId("data-validade-0")).not.toBeInTheDocument();
      expect(screen.queryByTestId("quantidade-total")).not.toBeInTheDocument();
      expect(screen.queryByTestId("adicionar-lote")).not.toBeInTheDocument();
    });

    it("aplica padronização automática de escrita no campo Produto para FLV", async () => {
      await setupFlv();
      selecionar("categoria", "FLV");

      fireEvent.change(screen.getByTestId("produto"), {
        target: { value: "Maçã-fuji orgânica!" },
      });

      expect(screen.getByTestId("produto")).toHaveValue("MACA FUJI ORGANICA");
    });

    it("habilita Tipo de Ocorrência apenas com Reclamação de Qualidade e Motivo com Características Alteradas", async () => {
      await setupFlv();

      const selectTipo = screen
        .getByTestId("tipo-ocorrencia")
        .querySelector("select");
      const selectMotivo = screen.getByTestId("motivo").querySelector("select");
      expect(selectTipo).toBeDisabled();
      expect(selectMotivo).toBeDisabled();

      selecionar("categoria", "FLV");
      expect(selectTipo).not.toBeDisabled();
      expect(selectMotivo).toBeDisabled();

      const opcoesTipo = Array.from(selectTipo.querySelectorAll("option")).map(
        (opt) => opt.textContent,
      );
      expect(opcoesTipo).toEqual([
        "Selecione o Tipo de Ocorrência",
        "Reclamação de Qualidade",
      ]);

      selecionar("tipo-ocorrencia", TIPO_OUTRO);
      expect(selectMotivo).not.toBeDisabled();

      const opcoesMotivo = Array.from(
        selectMotivo.querySelectorAll("option"),
      ).map((opt) => opt.textContent);
      expect(opcoesMotivo).toEqual([
        "Selecione o Motivo / Justificativa",
        LABEL_CARACTERISTICAS_ALTERADAS,
      ]);
    });

    it("exibe descrição detalhada obrigatória em col-12 para FLV e limpa ao remover seleção do motivo", async () => {
      await setupFlv();
      selecionar("categoria", "FLV");
      selecionar("tipo-ocorrencia", TIPO_OUTRO);

      expect(
        screen.queryByTestId("descricao-detalhada"),
      ).not.toBeInTheDocument();

      const placeholderMotivo = screen
        .getByTestId("motivo")
        .querySelector('option[value=""]');
      expect(placeholderMotivo).not.toBeDisabled();

      selecionar("motivo", MOTIVO_CARACTERISTICAS_ALTERADAS);

      const campoDescricao = await screen.findByTestId("descricao-detalhada");
      expect(campoDescricao).toHaveAttribute(
        "placeholder",
        "Digite aqui a descrição detalhada do motivo / justificativa da ocorrência",
      );
      expect(campoDescricao.closest(".col-12")).toBeInTheDocument();

      fireEvent.change(campoDescricao, {
        target: { value: "Alimento amassado e com odor alterado." },
      });
      expect(campoDescricao).toHaveValue(
        "Alimento amassado e com odor alterado.",
      );

      selecionar("motivo", "");
      await waitFor(() => {
        expect(
          screen.queryByTestId("descricao-detalhada"),
        ).not.toBeInTheDocument();
      });

      selecionar("motivo", MOTIVO_CARACTERISTICAS_ALTERADAS);
      expect(await screen.findByTestId("descricao-detalhada")).toHaveValue("");
    });

    it("ao alternar para FLV aproveita a quantidade do primeiro lote, remove lotes extras e limpa lote/marca/datas", async () => {
      await setupFlv();
      selecionar("categoria", "NAO_PERECIVEIS");
      preencherLote(0);
      fireEvent.change(screen.getByTestId("quantidade-0"), {
        target: { value: "25,5" },
      });
      selecionar("unidade-medida", UUID_KG);
      fireEvent.click(screen.getByTestId("adicionar-lote"));
      expect(screen.getByTestId("lote-1")).toBeInTheDocument();

      selecionar("categoria", "FLV");

      await waitFor(() => {
        expect(screen.queryByTestId("lote-0")).not.toBeInTheDocument();
      });
      expect(screen.getByTestId("quantidade-0")).toHaveValue("25,5");

      selecionar("categoria", "NAO_PERECIVEIS");

      expect(await screen.findByTestId("lote-0")).toHaveValue("");
      expect(screen.getByTestId("marca-0")).toHaveValue("");
      expect(screen.getByTestId("quantidade-0")).toHaveValue("25,5");
      expect(screen.queryByTestId("lote-1")).not.toBeInTheDocument();
    });

    it("mantém anexos, texto de responsabilidade, botões e envia payload FLV em ocorrencias sem campos de lote", async () => {
      let payloadEnviado = null;
      mock.onPost(URL_CADASTRO).reply((config) => {
        payloadEnviado = JSON.parse(config.data);
        return [201, { uuid: "novo-uuid" }];
      });

      await setupFlv();
      selecionar("categoria", "FLV");
      fireEvent.change(screen.getByTestId("produto"), {
        target: { value: "TOMATE" },
      });
      fireEvent.change(screen.getByTestId("quantidade-0"), {
        target: { value: "12,5" },
      });
      selecionar("unidade-medida", UUID_KG);
      selecionar("tipo-ocorrencia", TIPO_OUTRO);
      selecionar("motivo", MOTIVO_CARACTERISTICAS_ALTERADAS);
      fireEvent.change(await screen.findByTestId("descricao-detalhada"), {
        target: { value: "Tomates muito maduros" },
      });

      expect(
        screen.getByText(/responsabilidade do Diretor/i),
      ).toBeInTheDocument();
      expect(screen.getByTestId("cancelar")).toBeInTheDocument();
      expect(screen.getByTestId("salvar-ocorrencia")).toBeDisabled();

      await anexarFoto(document.body, "tomate.png");

      await waitFor(() => {
        expect(screen.getByTestId("salvar-ocorrencia")).not.toBeDisabled();
      });

      await act(async () => {
        fireEvent.click(screen.getByTestId("salvar-ocorrencia"));
      });

      await waitFor(() => {
        expect(payloadEnviado).not.toBeNull();
      });
      expect(payloadEnviado).toEqual({
        ocorrencias: [
          {
            categoria: "FLV",
            produto: "TOMATE",
            unidade_medida: UUID_KG,
            tipo_ocorrencia: TIPO_OUTRO,
            motivo: MOTIVO_CARACTERISTICAS_ALTERADAS,
            descricao_detalhada: "Tomates muito maduros",
            lotes: [{ quantidade_problema_devolucao: "12.50" }],
            anexos: [
              {
                nome: "tomate.png",
                arquivo: expect.any(String),
              },
            ],
          },
        ],
      });
      expect(payloadEnviado.ocorrencias[0].lotes[0]).not.toHaveProperty("lote");
      expect(payloadEnviado.ocorrencias[0].lotes[0]).not.toHaveProperty(
        "marca",
      );
      expect(payloadEnviado.ocorrencias[0].lotes[0]).not.toHaveProperty(
        "data_fabricacao",
      );
      expect(payloadEnviado.ocorrencias[0].lotes[0]).not.toHaveProperty(
        "data_validade",
      );
      expect(mockNavigate).toHaveBeenCalledWith(
        "/pos-recebimento/memorando-ocorrencias",
      );
    });
  });

  describe("Múltiplos Produtos/Ocorrências (História 161117)", () => {
    it("Cenários 1 e 2: mantém '+ Adicionar Produto/Ocorrência' desabilitado até concluir todos os obrigatórios, descrição condicional e fotos", async () => {
      await setupComOpcoes(mockOpcoesFlv);

      const botaoAdicionar = screen.getByTestId("adicionar-ocorrencia");
      expect(botaoAdicionar).toBeDisabled();

      const bloco0 = screen.getByTestId("ocorrencia-0");
      preencherDadosProduto(bloco0, "NAO_PERECIVEIS", "FEIJAO CARIOCA");
      preencherLote(0, bloco0);
      selecionar("unidade-medida", UUID_KG, bloco0);
      selecionar("tipo-ocorrencia", TIPO_OUTRO, bloco0);
      selecionar("motivo", "OUTROS", bloco0);

      expect(botaoAdicionar).toBeDisabled();

      fireEvent.change(
        await within(bloco0).findByTestId("descricao-detalhada"),
        {
          target: { value: "Pacotes com furos." },
        },
      );
      expect(botaoAdicionar).toBeDisabled();

      await anexarFoto(bloco0, "feijao.png");

      await waitFor(() => {
        expect(screen.getByTestId("adicionar-ocorrencia")).not.toBeDisabled();
      });

      fireEvent.click(screen.getByTestId("adicionar-ocorrencia"));

      expect(screen.getByTestId("ocorrencia-1")).toBeInTheDocument();
      expect(screen.getByTestId("adicionar-ocorrencia")).toBeDisabled();
    });

    it("habilita '+ Adicionar Produto/Ocorrência' pelo preenchimento dos obrigatórios mesmo com quantidade abaixo do mínimo de 10 kg (que bloqueia o envio)", async () => {
      await setupComOpcoes(mockOpcoesFlv);
      const bloco0 = screen.getByTestId("ocorrencia-0");

      preencherDadosProduto(bloco0, "NAO_PERECIVEIS", "ACUCAR CRISTAL");
      preencherLote(0, bloco0, "5");
      selecionar("unidade-medida", UUID_KG, bloco0);
      selecionar("tipo-ocorrencia", TIPO_RETIRADA, bloco0);
      selecionar("motivo", "ALTERACAO_TEXTURA", bloco0);
      await anexarFoto(bloco0, "acucar.png");

      await waitFor(() => {
        expect(screen.getByTestId("adicionar-ocorrencia")).not.toBeDisabled();
      });
      expect(screen.getByTestId("salvar-ocorrencia")).toBeDisabled();
    });

    it("Cenários 3, 4, 5 e 6: preserva registros anteriores e mantém lotes, dados da ocorrência, cálculos e anexos independentes entre blocos", async () => {
      await setupComOpcoes(mockOpcoesFlv);

      const bloco0 = screen.getByTestId("ocorrencia-0");
      await preencherOcorrenciaNaoPerecivelCompleta(bloco0, {
        produto: "ARROZ TIPO 1",
        nomeFoto: "arroz.png",
      });

      fireEvent.click(screen.getByTestId("adicionar-ocorrencia"));

      const bloco1 = screen.getByTestId("ocorrencia-1");
      preencherDadosProduto(bloco1, "LEVE_LEITE", "LEITE INTEGRAL");
      preencherLote(0, bloco1, "4");
      selecionar("unidade-medida", UUID_GRAMA, bloco1);
      fireEvent.click(within(bloco1).getByTestId("adicionar-lote"));
      preencherLote(1, bloco1, "3");
      selecionar("tipo-ocorrencia", TIPO_OUTRO, bloco1);
      selecionar("motivo", "ALTERACAO_TEXTURA", bloco1);
      await anexarFoto(bloco1, "leite.png");

      expect(within(bloco0).getByTestId("produto")).toHaveValue("ARROZ TIPO 1");
      expect(within(bloco0).getByTestId("quantidade-total")).toHaveValue(
        "10,00",
      );
      expect(within(bloco0).queryByTestId("lote-1")).not.toBeInTheDocument();

      expect(within(bloco1).getByTestId("produto")).toHaveValue(
        "LEITE INTEGRAL",
      );
      expect(within(bloco1).getByTestId("quantidade-total")).toHaveValue(
        "7,00",
      );

      // Excluir lote no bloco 1 não altera o bloco 0
      fireEvent.click(within(bloco1).getByTestId("remover-lote-1"));
      await act(async () => {
        fireEvent.click(screen.getByText("Sim"));
      });
      await waitFor(() => {
        expect(within(bloco1).queryByTestId("lote-1")).not.toBeInTheDocument();
      });
      expect(within(bloco0).getByTestId("lote-0")).toHaveValue("LOTE 0");

      // Remover anexo no bloco 1 não remove o anexo do bloco 0
      fireEvent.click(within(bloco1).getByTestId("delete-file-0"));
      await waitFor(() => {
        expect(within(bloco1).queryByText("leite.png")).not.toBeInTheDocument();
      });
      expect(within(bloco0).getByText("arroz.png")).toBeInTheDocument();
      expect(screen.getByTestId("salvar-ocorrencia")).toBeDisabled();
    });

    it("Cenários 7, 8 e 9: permite categorias diferentes no mesmo memorando mantendo texto de responsabilidade e botões finais únicos e envia payload consolidado", async () => {
      let payloadEnviado = null;
      mock.onPost(URL_CADASTRO).reply((config) => {
        payloadEnviado = JSON.parse(config.data);
        return [201, { uuid: "memorando-multi-uuid" }];
      });

      await setupComOpcoes(mockOpcoesFlv);

      // Produto/Ocorrência 1: Não Perecíveis com 2 lotes
      const bloco0 = screen.getByTestId("ocorrencia-0");
      preencherDadosProduto(bloco0, "NAO_PERECIVEIS", "ARROZ TIPO 1");
      preencherLote(0, bloco0, "10");
      selecionar("unidade-medida", UUID_KG, bloco0);
      fireEvent.click(within(bloco0).getByTestId("adicionar-lote"));
      preencherLote(1, bloco0, "2,5");
      selecionar("tipo-ocorrencia", TIPO_OUTRO, bloco0);
      selecionar("motivo", "ALTERACAO_TEXTURA", bloco0);
      await anexarFoto(bloco0, "arroz.png");

      await waitFor(() => {
        expect(screen.getByTestId("adicionar-ocorrencia")).not.toBeDisabled();
      });
      fireEvent.click(screen.getByTestId("adicionar-ocorrencia"));

      // Produto/Ocorrência 2: FLV (estrutura sem lote, sem alterar bloco 0)
      const bloco1 = screen.getByTestId("ocorrencia-1");
      preencherDadosProduto(bloco1, "FLV", "BANANA NANICA");
      expect(within(bloco0).getByTestId("lote-0")).toBeInTheDocument();
      expect(within(bloco0).getByTestId("lote-1")).toBeInTheDocument();
      expect(within(bloco1).queryByTestId("lote-0")).not.toBeInTheDocument();

      fireEvent.change(within(bloco1).getByTestId("quantidade-0"), {
        target: { value: "8,5" },
      });
      selecionar("unidade-medida", UUID_KG, bloco1);
      selecionar("tipo-ocorrencia", TIPO_OUTRO, bloco1);
      selecionar("motivo", MOTIVO_CARACTERISTICAS_ALTERADAS, bloco1);
      fireEvent.change(
        await within(bloco1).findByTestId("descricao-detalhada"),
        { target: { value: "Bananas amassadas." } },
      );
      await anexarFoto(bloco1, "banana.png");

      // Cenários 7 e 8: texto de responsabilidade e botões de finalização únicos
      expect(screen.getAllByText(/responsabilidade do Diretor/i)).toHaveLength(
        1,
      );
      expect(screen.getAllByTestId("cancelar")).toHaveLength(1);
      expect(screen.getAllByTestId("salvar-ocorrencia")).toHaveLength(1);
      expect(screen.getAllByTestId("adicionar-ocorrencia")).toHaveLength(1);

      await waitFor(() => {
        expect(screen.getByTestId("salvar-ocorrencia")).not.toBeDisabled();
      });

      await act(async () => {
        fireEvent.click(screen.getByTestId("salvar-ocorrencia"));
      });

      await waitFor(() => {
        expect(payloadEnviado).not.toBeNull();
      });

      expect(payloadEnviado).toEqual({
        ocorrencias: [
          {
            categoria: "NAO_PERECIVEIS",
            produto: "ARROZ TIPO 1",
            unidade_medida: UUID_KG,
            tipo_ocorrencia: TIPO_OUTRO,
            motivo: "ALTERACAO_TEXTURA",
            descricao_detalhada: undefined,
            lotes: [
              {
                lote: "LOTE 0",
                marca: "MARCA 0",
                data_fabricacao: "01/01/2026",
                data_validade: "01/01/2027",
                quantidade_problema_devolucao: "10.00",
              },
              {
                lote: "LOTE 1",
                marca: "MARCA 1",
                data_fabricacao: "01/01/2026",
                data_validade: "01/01/2027",
                quantidade_problema_devolucao: "2.50",
              },
            ],
            anexos: [{ nome: "arroz.png", arquivo: expect.any(String) }],
          },
          {
            categoria: "FLV",
            produto: "BANANA NANICA",
            unidade_medida: UUID_KG,
            tipo_ocorrencia: TIPO_OUTRO,
            motivo: MOTIVO_CARACTERISTICAS_ALTERADAS,
            descricao_detalhada: "Bananas amassadas.",
            lotes: [{ quantidade_problema_devolucao: "8.50" }],
            anexos: [{ nome: "banana.png", arquivo: expect.any(String) }],
          },
        ],
      });
      expect(mockNavigate).toHaveBeenCalledWith(
        "/pos-recebimento/memorando-ocorrencias",
      );
    });
  });
});
