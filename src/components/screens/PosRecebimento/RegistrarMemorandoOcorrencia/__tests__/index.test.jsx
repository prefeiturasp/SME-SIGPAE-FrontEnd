import "@testing-library/jest-dom";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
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

const UUID_KG = "9fec9127-c22f-49c5-b8f4-633039bc6b7f";
const UUID_GRAMA = "757d6fb9-bfc7-47fe-84ca-4cc5ef952c72";

const TIPO_RETIRADA = "RETIRADA_IMPROPRIO_CONSUMO";
const TIPO_OUTRO = "RECLAMACAO_QUALIDADE";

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

const selecionar = (testId, value) => {
  fireEvent.change(screen.getByTestId(testId).querySelector("select"), {
    target: { value },
  });
};

const preencherLote = (index) => {
  fireEvent.change(screen.getByTestId(`lote-${index}`), {
    target: { value: `LOTE ${index}` },
  });
  fireEvent.change(screen.getByTestId(`marca-${index}`), {
    target: { value: `MARCA ${index}` },
  });
  fireEvent.change(
    screen.getByTestId(`data-fabricacao-${index}`).querySelector("input"),
    { target: { value: "01/01/2026" } },
  );
  fireEvent.change(
    screen.getByTestId(`data-validade-${index}`).querySelector("input"),
    { target: { value: "01/01/2027" } },
  );
  fireEvent.change(screen.getByTestId(`quantidade-${index}`), {
    target: { value: "10" },
  });
};

const preencherDadosProduto = () => {
  selecionar("categoria", "NAO_PERECIVEIS");
  fireEvent.change(screen.getByTestId("produto"), {
    target: { value: "ARROZ TIPO 1" },
  });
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
});
