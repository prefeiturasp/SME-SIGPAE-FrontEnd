import "@testing-library/jest-dom";
import React from "react";
import { Provider } from "react-redux";
import { combineReducers, createStore } from "redux";
import { reducer as formReducer } from "redux-form";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { FiltroEnum, TIPODECARD } from "src/constants/shared";

const mockGetCODAEPedidosSolicitacoesUnificadas = jest.fn();
const mockGetLotesSimples = jest.fn();
const mockGetDiretoriaregionalSimplissima = jest.fn();
const mockUsuarioEhCODAEGestaoAlimentacao = jest.fn();
const mockCardPendenteAcao = jest.fn();

jest.mock("src/services/solicitacaoUnificada.service", () => ({
  getCODAEPedidosSolicitacoesUnificadas: (...args) =>
    mockGetCODAEPedidosSolicitacoesUnificadas(...args),
}));

jest.mock("src/services/lote.service", () => ({
  getLotesSimples: (...args) => mockGetLotesSimples(...args),
}));

jest.mock("src/services/diretoriaRegional.service", () => ({
  getDiretoriaregionalSimplissima: (...args) =>
    mockGetDiretoriaregionalSimplissima(...args),
}));

jest.mock("src/helpers/utilities", () => {
  const actualUtilities = jest.requireActual("src/helpers/utilities");

  return {
    ...actualUtilities,
    dataAtualDDMMYYYY: jest.fn(() => "09/06/2026"),
    formatarOpcoesLote: jest.fn((lotes) =>
      lotes.map((lote) => ({ value: lote.uuid, label: lote.nome })),
    ),
    formatarOpcoesDRE: jest.fn((dres) =>
      dres.map((dre) => ({ value: dre.uuid, label: dre.nome })),
    ),
    usuarioEhCODAEGestaoAlimentacao: () =>
      mockUsuarioEhCODAEGestaoAlimentacao(),
  };
});

jest.mock("src/components/Shareable/MakeField", () => {
  const React = require("react");

  return {
    ASelect: ({ input, filterOption, children }) => {
      const opcoes = React.Children.toArray(children);
      const filtroAceita = filterOption("socorro", {
        props: { children: "DRE Capela do SOCORRO" },
      });
      const filtroRejeita = filterOption("socorro", {
        props: { children: "DRE Butantã" },
      });

      return React.createElement(
        "div",
        {},
        React.createElement("input", {
          "data-testid": `select-${input.name}`,
          value: input.value || "",
          onChange: (event) => input.onChange(event.target.value),
          onBlur: (event) => input.onBlur(event),
        }),
        React.createElement(
          "span",
          { "data-testid": `filtro-${input.name}` },
          `${filtroAceita}-${filtroRejeita}`,
        ),
        React.createElement(
          "ul",
          { "data-testid": `opcoes-${input.name}` },
          opcoes.map((opcao) =>
            React.createElement("li", { key: opcao.key }, opcao.props.children),
          ),
        ),
      );
    },
  };
});

jest.mock("src/components/Shareable/Select", () => {
  const React = require("react");

  return function Select({ input, options = [] }) {
    return React.createElement(
      "select",
      {
        "data-testid": "select-visao-por",
        value: input.value || "",
        onChange: (event) => input.onChange(event),
      },
      [
        React.createElement("option", { key: "empty", value: "" }, "Filtro"),
        ...options.map((option) =>
          React.createElement(
            "option",
            { key: option.value, value: option.value },
            option.label,
          ),
        ),
      ],
    );
  };
});

jest.mock(
  "src/components/SolicitacaoUnificada/components/CardPendenteAcao",
  () => {
    const React = require("react");

    return {
      CardPendenteAcao: (props) => {
        mockCardPendenteAcao(props);

        return React.createElement(
          "section",
          { "data-testid": `card-${props.tipoDeCard}` },
          React.createElement("h2", {}, props.titulo),
          React.createElement(
            "span",
            { "data-testid": `quantidade-${props.tipoDeCard}` },
            props.pedidos.length,
          ),
        );
      },
    };
  },
);

const PainelPedidos = require("../../CODAE/PainelPedidos").default;

describe("PainelPedidos - Solicitação Unificada (CODAE)", () => {
  const dreUuid = "8f1da4a7-11b6-4a09-9eaa-6633d066f26b";
  const loteUuid = "f9cb1f30-7b86-4cc2-9f5f-d9e7d81c1234";

  const pedidos = [
    {
      uuid: "p1",
      id_externo: "AAA01",
      prioridade: "PRIORITARIO",
      data: "10/06/2026",
    },
    {
      uuid: "p2",
      id_externo: "BBB02",
      prioridade: "PRIORITARIO",
      data: "11/06/2026",
    },
    {
      uuid: "l1",
      id_externo: "CCC03",
      prioridade: "LIMITE",
      data: "15/06/2026",
    },
    {
      uuid: "r1",
      id_externo: "DDD04",
      prioridade: "REGULAR",
      data: "20/06/2026",
    },
    {
      uuid: "r2",
      id_externo: "EEE05",
      prioridade: "REGULAR",
      data: "21/06/2026",
    },
    {
      uuid: "r3",
      id_externo: "FFF06",
      prioridade: "REGULAR",
      data: "22/06/2026",
    },
  ];

  const visaoPorCombo = [
    { value: FiltroEnum.SEM_FILTRO, label: "Sem filtro" },
    { value: FiltroEnum.DAQUI_A_7_DIAS, label: "Próximos 7 dias" },
  ];

  const renderPainelPedidos = (props = {}) => {
    const store = createStore(combineReducers({ form: formReducer }));

    return render(
      <Provider store={store}>
        <PainelPedidos visaoPorCombo={visaoPorCombo} {...props} />
      </Provider>,
    );
  };

  const aguardarCarregamento = () => screen.findByText("Data: 09/06/2026");

  const ultimasPropsDoCard = (tipoDeCard) =>
    [...mockCardPendenteAcao.mock.calls]
      .map((chamada) => chamada[0])
      .reverse()
      .find((props) => props.tipoDeCard === tipoDeCard);

  beforeEach(() => {
    jest.clearAllMocks();

    mockUsuarioEhCODAEGestaoAlimentacao.mockReturnValue(true);
    mockGetLotesSimples.mockResolvedValue({
      status: 200,
      data: { results: [{ uuid: loteUuid, nome: "CS - 04" }] },
    });
    mockGetDiretoriaregionalSimplissima.mockResolvedValue({
      status: 200,
      data: { results: [{ uuid: dreUuid, nome: "DRE CAPELA DO SOCORRO" }] },
    });
    mockGetCODAEPedidosSolicitacoesUnificadas.mockResolvedValue({
      results: pedidos,
    });
  });

  it("exibe 'Carregando...' antes de os pedidos serem carregados", async () => {
    renderPainelPedidos();

    expect(screen.getByText("Carregando...")).toBeInTheDocument();

    await aguardarCarregamento();
    expect(screen.queryByText("Carregando...")).not.toBeInTheDocument();
  });

  it("busca pedidos sem filtro, lotes e DREs ao montar a tela", async () => {
    renderPainelPedidos();
    await aguardarCarregamento();

    expect(mockGetCODAEPedidosSolicitacoesUnificadas).toHaveBeenCalledWith(
      FiltroEnum.SEM_FILTRO,
      { lote: [], diretoria_regional: [] },
    );
    expect(mockGetLotesSimples).toHaveBeenCalledTimes(1);
    expect(mockGetDiretoriaregionalSimplissima).toHaveBeenCalledTimes(1);
  });

  it("distribui os pedidos nos cards conforme a prioridade", async () => {
    renderPainelPedidos();
    await aguardarCarregamento();

    expect(
      screen.getByText(
        "Solicitações próximas ao prazo de vencimento (2 dias ou menos)",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Solicitações no prazo limite"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Solicitações no prazo regular"),
    ).toBeInTheDocument();

    expect(
      screen.getByTestId(`quantidade-${TIPODECARD.PRIORIDADE}`),
    ).toHaveTextContent("2");
    expect(
      screen.getByTestId(`quantidade-${TIPODECARD.NO_LIMITE}`),
    ).toHaveTextContent("1");
    expect(
      screen.getByTestId(`quantidade-${TIPODECARD.REGULAR}`),
    ).toHaveTextContent("3");

    const cardPrioridade = ultimasPropsDoCard(TIPODECARD.PRIORIDADE);
    expect(cardPrioridade.ultimaColunaLabel).toBe("Data da Inclusão");
    expect(
      cardPrioridade.pedidos.every((p) => p.prioridade === "PRIORITARIO"),
    ).toBe(true);
  });

  it("renderiza as opções de DRE e lote com a opção padrão", async () => {
    renderPainelPedidos();
    await aguardarCarregamento();

    await waitFor(() => {
      expect(screen.getByTestId("opcoes-diretoria_regional")).toHaveTextContent(
        "Filtrar por DRE",
      );
    });
    expect(screen.getByTestId("opcoes-diretoria_regional")).toHaveTextContent(
      "DRE CAPELA DO SOCORRO",
    );
    expect(screen.getByTestId("opcoes-lote")).toHaveTextContent(
      "Filtrar por Lote",
    );
    expect(screen.getByTestId("opcoes-lote")).toHaveTextContent("CS - 04");
  });

  it("filtra as opções dos selects ignorando maiúsculas e minúsculas", async () => {
    renderPainelPedidos();
    await aguardarCarregamento();

    expect(screen.getByTestId("filtro-diretoria_regional")).toHaveTextContent(
      "true-false",
    );
    expect(screen.getByTestId("filtro-lote")).toHaveTextContent("true-false");
  });

  it("mantém apenas a opção padrão quando lotes e DREs não retornam status OK", async () => {
    mockGetLotesSimples.mockResolvedValue({ status: 400, data: {} });
    mockGetDiretoriaregionalSimplissima.mockResolvedValue({
      status: 400,
      data: {},
    });

    renderPainelPedidos();
    await aguardarCarregamento();

    expect(screen.getByTestId("opcoes-lote")).toBeEmptyDOMElement();
    expect(
      screen.getByTestId("opcoes-diretoria_regional"),
    ).toBeEmptyDOMElement();
  });

  it("usa os filtros recebidos por props na busca inicial e preenche o formulário", async () => {
    const filtros = { diretoria_regional: dreUuid, lote: loteUuid };

    renderPainelPedidos({ filtros });
    await aguardarCarregamento();

    expect(mockGetCODAEPedidosSolicitacoesUnificadas).toHaveBeenCalledWith(
      FiltroEnum.SEM_FILTRO,
      filtros,
    );
    expect(screen.getByTestId("select-diretoria_regional")).toHaveValue(
      dreUuid,
    );
    expect(screen.getByTestId("select-lote")).toHaveValue(loteUuid);
  });

  it("refaz a busca ao selecionar DRE e depois lote, acumulando os filtros", async () => {
    renderPainelPedidos();
    await aguardarCarregamento();
    mockGetCODAEPedidosSolicitacoesUnificadas.mockClear();

    fireEvent.change(screen.getByTestId("select-diretoria_regional"), {
      target: { value: dreUuid },
    });

    await waitFor(() => {
      expect(
        mockGetCODAEPedidosSolicitacoesUnificadas,
      ).toHaveBeenLastCalledWith(FiltroEnum.SEM_FILTRO, {
        diretoria_regional: dreUuid,
        lote: undefined,
      });
    });

    fireEvent.change(screen.getByTestId("select-lote"), {
      target: { value: loteUuid },
    });

    await waitFor(() => {
      expect(
        mockGetCODAEPedidosSolicitacoesUnificadas,
      ).toHaveBeenLastCalledWith(FiltroEnum.SEM_FILTRO, {
        diretoria_regional: dreUuid,
        lote: loteUuid,
      });
    });
  });

  it("envia undefined quando DRE e lote são limpos", async () => {
    renderPainelPedidos({
      filtros: { diretoria_regional: dreUuid, lote: loteUuid },
    });
    await aguardarCarregamento();
    mockGetCODAEPedidosSolicitacoesUnificadas.mockClear();

    fireEvent.change(screen.getByTestId("select-diretoria_regional"), {
      target: { value: "" },
    });

    await waitFor(() => {
      expect(
        mockGetCODAEPedidosSolicitacoesUnificadas,
      ).toHaveBeenLastCalledWith(FiltroEnum.SEM_FILTRO, {
        diretoria_regional: undefined,
        lote: loteUuid,
      });
    });

    fireEvent.change(screen.getByTestId("select-lote"), {
      target: { value: "" },
    });

    await waitFor(() => {
      expect(
        mockGetCODAEPedidosSolicitacoesUnificadas,
      ).toHaveBeenLastCalledWith(FiltroEnum.SEM_FILTRO, {
        diretoria_regional: undefined,
        lote: undefined,
      });
    });
  });

  it("não quebra ao perder o foco dos selects de DRE e lote", async () => {
    renderPainelPedidos();
    await aguardarCarregamento();

    fireEvent.blur(screen.getByTestId("select-diretoria_regional"));
    fireEvent.blur(screen.getByTestId("select-lote"));

    expect(screen.getByTestId("select-diretoria_regional")).toBeInTheDocument();
    expect(screen.getByTestId("select-lote")).toBeInTheDocument();
  });

  describe("quando o usuário não é CODAE Gestão Alimentação", () => {
    beforeEach(() => {
      mockUsuarioEhCODAEGestaoAlimentacao.mockReturnValue(false);
    });

    it("exibe o select 'visão por' no lugar dos filtros de DRE e lote", async () => {
      renderPainelPedidos();
      await aguardarCarregamento();

      expect(screen.getByTestId("select-visao-por")).toBeInTheDocument();
      expect(
        screen.queryByTestId("select-diretoria_regional"),
      ).not.toBeInTheDocument();
      expect(screen.queryByTestId("select-lote")).not.toBeInTheDocument();
    });

    it("refaz a busca com o filtro selecionado e os filtros atuais", async () => {
      const filtros = { diretoria_regional: dreUuid, lote: loteUuid };
      renderPainelPedidos({ filtros });
      await aguardarCarregamento();
      mockGetCODAEPedidosSolicitacoesUnificadas.mockClear();

      fireEvent.change(screen.getByTestId("select-visao-por"), {
        target: { value: FiltroEnum.DAQUI_A_7_DIAS },
      });

      await waitFor(() => {
        expect(mockGetCODAEPedidosSolicitacoesUnificadas).toHaveBeenCalledWith(
          FiltroEnum.DAQUI_A_7_DIAS,
          filtros,
        );
      });
    });
  });
});
