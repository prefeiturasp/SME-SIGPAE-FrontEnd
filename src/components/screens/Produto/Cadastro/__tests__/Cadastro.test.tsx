import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import React from "react";
import { Provider } from "react-redux";
import configureStore from "redux-mock-store";
import thunk from "redux-thunk";
import {
  submitProduto,
  updateProduto,
  produtoJaExiste,
  excluirImagemDoProduto,
} from "../../../../../services/produto.service";
import { toastError, toastSuccess } from "../../../../Shareable/Toast/dialogs";
import CadastroProduto from "../index";

jest.mock("../../../../../services/produto.service", () => ({
  submitProduto: jest.fn(() => Promise.resolve({ status: 201 })),
  updateProduto: jest.fn(() => Promise.resolve({ status: 200 })),
  getInformacoesGrupo: jest.fn(() =>
    Promise.resolve({ data: { results: [] } }),
  ),
  getRascunhosDeProduto: jest.fn(() =>
    Promise.resolve({ data: { results: [] } }),
  ),
  produtoJaExiste: jest.fn(() =>
    Promise.resolve({ status: 200, data: { produto_existe: false } }),
  ),
  excluirRascunhoDeProduto: jest.fn(),
  excluirImagemDoProduto: jest.fn(),
  getUnidadesDeMedidaProduto: jest.fn(() =>
    Promise.resolve({ data: { results: [] } }),
  ),
  getEmbalagensProduto: jest.fn(() =>
    Promise.resolve({ data: { results: [] } }),
  ),
  getNomesUnicosProdutos: jest.fn(() =>
    Promise.resolve({ data: { results: [] } }),
  ),
  getNomesUnicosMarcas: jest.fn(() =>
    Promise.resolve({ data: { results: [] } }),
  ),
  getNomesUnicosFabricantes: jest.fn(() =>
    Promise.resolve({ data: { results: [] } }),
  ),
}));

jest.mock("../../../../Shareable/Toast/dialogs", () => ({
  toastSuccess: jest.fn(),
  toastError: jest.fn(),
}));

jest.mock("../helpers", () => ({
  validaFormularioStep1: jest.fn(() => Promise.resolve([])),
  retornaPayloadDefault: jest.fn(() => ({})),
}));

jest.mock("../../../../../helpers/utilities", () => ({
  getError: jest.fn((data) => JSON.stringify(data)),
  deepCopy: jest.fn((obj) => JSON.parse(JSON.stringify(obj))),
}));

const getComponentInstance = (element: any): any => {
  for (const key in element) {
    if (
      key.startsWith("__reactFiber$") ||
      key.startsWith("__reactInternalInstance$")
    ) {
      let node = element[key].return;
      while (node) {
        if (node.stateNode && node.stateNode.setState) return node.stateNode;
        node = node.return;
      }
    }
  }
  throw new Error("Não foi possível acessar a instância do componente");
};

describe("CadastroProduto - Submit", () => {
  const mockStore = configureStore([thunk]);
  let store;

  beforeEach(() => {
    jest.clearAllMocks();

    store = mockStore({
      cadastroProduto: {
        data: {
          nome: "Produto Teste",
          tipo: "tipo_teste",
          embalagem: "embalagem_teste",
          prazo_validade: "30 dias",
          info_armazenamento: "Local seco",
          outras_informacoes: "Nenhuma",
          numero_registro: "123456",
          componentes: "Componente A, B, C",
          tem_gluten: "0",
          especificacoes: [{}],
        },
      },
      form: {
        cadastroProduto: {
          values: {
            nome: "Produto Teste",
            tipo: "tipo_teste",
            embalagem: "embalagem_teste",
            prazo_validade: "30 dias",
            info_armazenamento: "Local seco",
            outras_informacoes: "Nenhuma",
            numero_registro: "123456",
            componentes: "Componente A",
            tem_gluten: "0",
            especificacoes: [{}],
          },
        },
      },
    });
  });

  it("não deve permitir múltiplos envios ao clicar várias vezes rapidamente no botão 'Enviar' (BUG atual)", async () => {
    const { container } = render(
      <Provider store={store}>
        <CadastroProduto />
      </Provider>,
    );

    await waitFor(() => {
      expect(container).toBeInTheDocument();
    });

    const instance = getComponentInstance(container.firstChild);
    instance.setState({
      currentStep: 2,
      renderBuscaProduto: false,
      payload: {
        uuid: null,
        nome: "Produto Teste",
        marca: "marca-uuid",
        fabricante: "fabricante-uuid",
        componentes: "Componente A",
        tem_gluten: false,
        informacoes_nutricionais: [{ informacao_nutricional: "info-uuid" }],
        tipo: "tipo_teste",
        embalagem: "embalagem_teste",
        prazo_validade: "30 dias",
        info_armazenamento: "Local seco",
        outras_informacoes: "Nenhuma",
        numero_registro: "123456",
        especificacoes: [],
        tem_aditivos_alergenicos: false,
      },
    });

    const botaoEnviar = await screen.findByTestId("botao-enviar");

    fireEvent.click(botaoEnviar);
    fireEvent.click(botaoEnviar);
    fireEvent.click(botaoEnviar);

    await waitFor(() => {
      expect(submitProduto).toHaveBeenCalledTimes(1);
    });
  });

  it("deve chamar submitProduto apenas uma vez após implementar isSubmitting", async () => {
    const { container } = render(
      <Provider store={store}>
        <CadastroProduto />
      </Provider>,
    );

    await waitFor(() => {
      expect(container).toBeInTheDocument();
    });

    const instance = getComponentInstance(container.firstChild);
    instance.setState({
      currentStep: 2,
      renderBuscaProduto: false,
      isSubmitting: false,
      payload: {
        uuid: null,
        nome: "Produto Teste",
        marca: "marca-uuid",
        fabricante: "fabricante-uuid",
        componentes: "Componente A",
        tem_gluten: false,
        informacoes_nutricionais: [{ informacao_nutricional: "info-uuid" }],
        tipo: "tipo_teste",
        embalagem: "embalagem_teste",
        prazo_validade: "30 dias",
        info_armazenamento: "Local seco",
        outras_informacoes: "Nenhuma",
        numero_registro: "123456",
        especificacoes: [],
        tem_aditivos_alergenicos: false,
      },
    });

    const botaoEnviar = await screen.findByTestId("botao-enviar");

    fireEvent.click(botaoEnviar);
    fireEvent.click(botaoEnviar);
    fireEvent.click(botaoEnviar);

    await waitFor(() => {
      expect(submitProduto).toHaveBeenCalledTimes(1);
    });
  });

  it("deve normalizar volume com virgula antes de enviar para API", async () => {
    const { container } = render(
      <Provider store={store}>
        <CadastroProduto />
      </Provider>,
    );

    await waitFor(() => {
      expect(container).toBeInTheDocument();
    });

    const instance = getComponentInstance(container.firstChild);
    instance.setState({
      payload: {
        uuid: null,
        nome: "Produto Teste",
        marca: "marca-uuid",
        fabricante: "fabricante-uuid",
        componentes: "Componente A",
        tem_gluten: false,
        informacoes_nutricionais: [{ informacao_nutricional: "info-uuid" }],
        tipo: "tipo_teste",
        embalagem: "embalagem_teste",
        prazo_validade: "30 dias",
        info_armazenamento: "Local seco",
        outras_informacoes: "Nenhuma",
        numero_registro: "123456",
        especificacoes: [],
        tem_aditivos_alergenicos: false,
      },
      isSubmitting: false,
    });

    await instance.onSubmit({
      nome: "Produto Teste+extra",
      tipo: "tipo_teste",
      embalagem: "embalagem_teste",
      prazo_validade: "30 dias",
      info_armazenamento: "Local seco",
      outras_informacoes: "Nenhuma",
      numero_registro: "123456",
      componentes: "Componente A",
      tem_gluten: false,
      especificacoes: [
        {
          volume: "1,75",
          unidade_de_medida: "u1",
          embalagem_produto: "e1",
        },
      ],
    });

    expect(submitProduto).toHaveBeenCalledTimes(1);
    expect(submitProduto).toHaveBeenCalledWith(
      expect.objectContaining({
        especificacoes: [
          expect.objectContaining({
            volume: 1.75,
          }),
        ],
      }),
    );
  });
});

describe("CadastroProduto - handlers e fluxos adicionais", () => {
  const mockStore = configureStore([thunk]);
  let store: any;

  const payloadBase = () => ({
    uuid: null,
    nome: "Produto Teste",
    marca: "marca-uuid",
    fabricante: "fabricante-uuid",
    componentes: "Componente A",
    tem_gluten: false,
    informacoes_nutricionais: [{ informacao_nutricional: "info-uuid" }],
    tipo: "tipo_teste",
    embalagem: "embalagem_teste",
    prazo_validade: "30 dias",
    info_armazenamento: "Local seco",
    outras_informacoes: "Nenhuma",
    numero_registro: "123456",
    especificacoes: [],
    tem_aditivos_alergenicos: false,
    imagens: [],
    imagens_salvas: [],
  });

  const montar = async () => {
    const { container } = render(
      <Provider store={store}>
        <CadastroProduto />
      </Provider>,
    );
    await waitFor(() => expect(container).toBeInTheDocument());
    return getComponentInstance(container.firstChild);
  };

  const valoresRascunho = {
    nome: "Produto",
    tipo: "tipo",
    embalagem: "e",
    prazo_validade: "30",
    info_armazenamento: "info",
    outras_informacoes: "nenhuma",
    numero_registro: "1",
    especificacoes: [{}],
    tem_gluten: "1",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    store = mockStore({
      cadastroProduto: { data: {} },
      form: { cadastroProduto: { values: {} } },
    });
  });

  it("registra as informações nutricionais preenchidas no passo 2", async () => {
    const instance = await montar();
    instance.setaValoresStep2({
      informacoes_nutricionais: [{ uuid: "info-1" }],
      porcao: "100g",
      unidade_caseira: "1 colher",
    });
    expect(instance.state.payload.porcao).toBe("100g");
    expect(instance.state.blockProximoStep3).toBe(false);
  });

  it("guarda os erros de validação do primeiro passo", async () => {
    const instance = await montar();
    await act(async () => {
      instance.setArrayErrosStep1(["erro"]);
    });
    expect(instance.state.arrayErrosStep1).toEqual(["erro"]);
  });

  it("bloqueia o botão próximo quando não há informação nutricional preenchida", async () => {
    const instance = await montar();
    await act(async () => {
      instance.setBlockProximo();
    });
    expect(instance.state.blockProximoStep3).toBe(true);
  });

  it("guarda o nome, marca e fabricante padrão do primeiro passo", async () => {
    const instance = await montar();
    await act(async () => {
      instance.setDefaultNomeDeProdutosEditalStep1("Arroz");
      instance.setDefaultMarcaStep1({ uuid: "m" });
      instance.setDefaultFabricanteStep1({ uuid: "f" });
    });
    expect(instance.state.defaultNomeDeProdutosEditalStep1).toBe("Arroz");
    expect(instance.state.defaultMarcaStep1).toEqual({ uuid: "m" });
    expect(instance.state.defaultFabricanteStep1).toEqual({ uuid: "f" });
  });

  it("limpa os campos de marca e fabricante ao fechar o modal", async () => {
    const instance = await montar();
    const change = jest.fn();
    instance.props = { ...instance.props, change };
    instance.resetModal();
    expect(change).toHaveBeenCalledWith("nome_marca", null);
    expect(change).toHaveBeenCalledWith("nome_fabricante", null);
  });

  it("remove a imagem selecionada da lista de anexos", async () => {
    const instance = await montar();
    await act(async () => {
      instance.setState({
        payload: {
          ...payloadBase(),
          imagens: [
            { nome: "a", arquivo: "a" },
            { nome: "b", arquivo: "b" },
          ],
        },
      });
    });
    await act(async () => {
      instance.removeFile(0);
    });
    expect(instance.state.payload.imagens).toEqual([
      { nome: "b", arquivo: "b" },
    ]);
  });

  it("guarda as imagens anexadas pelo usuário", async () => {
    const instance = await montar();
    instance.setFiles([{ base64: "abc", nome: "foto.png" }]);
    expect(instance.state.payload.imagens).toEqual([
      { arquivo: "abc", nome: "foto.png" },
    ]);
  });

  it("avisa quando o campo contém glúten não foi preenchido", async () => {
    const instance = await montar();
    instance.setState({ payload: payloadBase() });
    await instance.onSubmit({
      nome: "P",
      componentes: "C",
      tem_gluten: null,
      especificacoes: [{}],
    });
    expect(toastError).toHaveBeenCalledWith(
      "O campo contém glúten é obrigatório",
    );
    expect(submitProduto).not.toHaveBeenCalled();
  });

  it("avisa quando os componentes do produto não foram preenchidos", async () => {
    const instance = await montar();
    instance.setState({ payload: payloadBase() });
    await instance.onSubmit({
      nome: "P",
      componentes: "",
      tem_gluten: "0",
      especificacoes: [{}],
    });
    expect(toastError).toHaveBeenCalledWith(
      "Informe os componentes do produto",
    );
  });

  it("avisa quando o envio do produto falha", async () => {
    (submitProduto as jest.Mock).mockResolvedValueOnce({
      status: 500,
      data: { detail: "erro" },
    });
    const instance = await montar();
    instance.setState({ payload: payloadBase() });
    await instance.onSubmit({
      nome: "P",
      componentes: "C",
      tem_gluten: "0",
      especificacoes: [{}],
    });
    expect(toastError).toHaveBeenCalledWith(
      expect.stringContaining("Erro ao criar produto"),
    );
    expect(instance.state.isSubmitting).toBe(false);
  });

  it("remove o anexo do rascunho quando a exclusão dá certo", async () => {
    const confirmSpy = jest.spyOn(window, "confirm").mockReturnValue(true);
    (excluirImagemDoProduto as jest.Mock).mockResolvedValueOnce({
      status: 204,
    });
    const instance = await montar();
    instance.setState({
      payload: {
        ...payloadBase(),
        imagens_salvas: [
          { nome: "a", uuid: "1" },
          { nome: "b", uuid: "2" },
        ],
      },
    });
    await instance.removerAnexo("1", 0);
    await waitFor(() =>
      expect(toastSuccess).toHaveBeenCalledWith(
        "Arquivo excluído do rascunho com sucesso!",
      ),
    );
    expect(instance.state.payload.imagens_salvas).toEqual([
      { nome: "b", uuid: "2" },
    ]);
    confirmSpy.mockRestore();
  });

  it("avisa quando a exclusão do anexo falha", async () => {
    const confirmSpy = jest.spyOn(window, "confirm").mockReturnValue(true);
    (excluirImagemDoProduto as jest.Mock).mockRejectedValueOnce(new Error("x"));
    const instance = await montar();
    instance.setState({ payload: payloadBase() });
    await instance.removerAnexo("1", 0);
    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("Erro ao excluir o arquivo"),
    );
    confirmSpy.mockRestore();
  });

  it("avisa quando o produto já existe no cadastro", async () => {
    (produtoJaExiste as jest.Mock).mockResolvedValueOnce({
      status: 200,
      data: { produto_existe: true },
    });
    const instance = await montar();
    await act(async () => {
      instance.setState({ payload: payloadBase(), currentStep: 0 });
    });
    await instance.updateOrCreateProduto(valoresRascunho);
    expect(toastError).toHaveBeenCalledWith(
      "Produto já existente, não é permitido cadastro em duplicidade.",
    );
  });

  it("salva um novo rascunho e avisa que deu certo", async () => {
    (submitProduto as jest.Mock).mockResolvedValueOnce({
      status: 201,
      data: { uuid: "novo" },
    });
    const instance = await montar();
    await act(async () => {
      instance.setState({
        payload: { ...payloadBase(), uuid: null },
        currentStep: 2,
      });
    });
    await instance.updateOrCreateProduto(valoresRascunho);
    await waitFor(() =>
      expect(toastSuccess).toHaveBeenCalledWith("Rascunho salvo com sucesso."),
    );
  });

  it("atualiza o rascunho e avisa quando já existe uuid", async () => {
    (updateProduto as jest.Mock).mockResolvedValueOnce({ status: 200 });
    const instance = await montar();
    await act(async () => {
      instance.setState({
        payload: { ...payloadBase(), uuid: "existe" },
        currentStep: 2,
      });
    });
    await instance.updateOrCreateProduto(valoresRascunho);
    await waitFor(() =>
      expect(toastSuccess).toHaveBeenCalledWith(
        "Rascunho atualizado com sucesso.",
      ),
    );
  });
});
