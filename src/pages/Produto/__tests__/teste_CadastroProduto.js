import "@testing-library/jest-dom";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { PERFIL, TIPO_PERFIL } from "src/constants/shared";
import { localStorageMock } from "src/mocks/localStorageMock";
import { Provider } from "react-redux";
import { applyMiddleware, createStore, combineReducers } from "redux";
import thunk from "redux-thunk";
import { reducer as formReducer } from "redux-form";
import loadProduto from "src/reducers/produto.reducer";

import { mockMeusDadosTerceirizada } from "src/mocks/meusDados/terceirizada";
import { mockGetRascunhosDeProduto } from "src/mocks/services/produto.service/mockGetRascunhosDeProduto";
import {
  mockListaFabricantes,
  mockListaMarcas,
  mockListaProdutos,
} from "src/mocks/Produto/BuscaAvancada/listas";
import { mockGetInformacoesGrupo } from "src/mocks/services/produto.service/mockGetInformacoesGrupo";
import { mockGetProdutosListagem } from "src/mocks/services/produto.service/mockGetProdutosListagemJujuba";
import { mockGetHomologacao } from "src/mocks/services/produto.service/mockGetHomologacao";

import CadastroProdutoPage from "src/pages/Produto/CadastroProdutoPage";
import { MeusDadosContext } from "src/context/MeusDadosContext";
import React from "react";
import { MemoryRouter } from "react-router-dom";
import mock from "src/services/_mock";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";

jest.mock("src/components/Shareable/Toast/dialogs", () => ({
  toastError: jest.fn(),
  toastSuccess: jest.fn(),
  toastWarn: jest.fn(),
  toastInfo: jest.fn(),
}));

const renderWithReduxForm = (component, initialState = {}) => {
  const rootReducer = combineReducers({
    form: formReducer,
    cadastroProduto: loadProduto,
  });
  const store = createStore(rootReducer, initialState, applyMiddleware(thunk));

  return render(
    <Provider store={store}>
      <MemoryRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <MeusDadosContext.Provider
          value={{
            meusDados: mockMeusDadosTerceirizada,
            setMeusDados: jest.fn(),
          }}
        >
          {component}
        </MeusDadosContext.Provider>
      </MemoryRouter>
    </Provider>,
  );
};

const UUID_RASCUNHO = "97a3b0bd-174e-4b3e-9a30-51ab81c9db4d";

describe("Testes na tela de Cadastro de Produto", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    Object.defineProperty(global, "localStorage", { value: localStorageMock });
    localStorage.setItem("tipo_perfil", TIPO_PERFIL.TERCEIRIZADA);
    localStorage.setItem("perfil", PERFIL.USUARIO_EMPRESA);

    const search = `?uuid=${mockGetHomologacao.uuid}`;
    window.history.pushState({}, "", search);

    mock.onGet("/usuarios/meus-dados/").reply(200, mockMeusDadosTerceirizada);
    mock
      .onGet("/informacoes-nutricionais/agrupadas/")
      .reply(200, mockGetInformacoesGrupo);
    mock
      .onGet(
        "/painel-gerencial-homologacoes-produtos/filtro-por-status/rascunho/",
      )
      .reply(200, mockGetRascunhosDeProduto);
    mock.onGet("/produtos/lista-nomes-unicos/").reply(200, mockListaProdutos);
    mock.onGet("/marcas/lista-nomes-unicos/").reply(200, mockListaMarcas);
    mock
      .onGet("/fabricantes/lista-nomes-unicos/")
      .reply(200, mockListaFabricantes);
    mock.onGet("/produtos/").reply(200, mockGetProdutosListagem);
    mock.onGet("/marcas/").reply(200, {
      results: [{ uuid: "marca-uuid", nome: "MARCA TESTE" }],
    });
    mock.onGet("/fabricantes/").reply(200, {
      results: [{ uuid: "fab-uuid", nome: "FAB TESTE" }],
    });
    mock.onGet("/nome-de-produtos-edital/").reply(200, {
      results: [{ uuid: "prod-uuid", nome: "PROD TESTE" }],
    });
    mock.onGet("/itens-cadastros/tipos/").reply(200, { results: [] });
    mock.onGet("/produtos/ja-existe/").reply(200, { produto_existe: false });
    mock.onGet("/unidades-medida/").reply(200, {
      results: [{ uuid: "um-uuid", nome: "Kg" }],
    });
    mock.onGet("/embalagens-produto/").reply(200, {
      results: [{ uuid: "emb-uuid", nome: "Saco" }],
    });

    await act(async () => {
      renderWithReduxForm(<CadastroProdutoPage />);
    });
  });

  it("Verifica renderização dos elementos", async () => {
    await waitFor(() => {
      expect(
        screen.getByText("Confira se produto já está cadastrado no sistema"),
      ).toBeInTheDocument();
    });

    const span = screen.getByText("Digite o nome do produto");
    const inputNome = within(span.closest(".ant-select-selector")).getByRole(
      "combobox",
    );

    fireEvent.mouseDown(inputNome);

    const jujuba = screen.getByText("JUJUBA");
    fireEvent.click(jujuba);

    await waitFor(() => {
      expect(screen.getByText("GOMETS")).toBeInTheDocument();
    });

    const gometsText = screen.getByText("GOMETS LTDA");
    const angleDownIcon = gometsText.querySelector("i.fa-angle-down");
    fireEvent.click(angleDownIcon);
    const todosLinks = screen.getAllByRole("link");
    const linkEditar = todosLinks.find((link) =>
      link.getAttribute("href").includes("/gestao-produto/editar"),
    );

    expect(linkEditar).toBeInTheDocument();

    const angleUpIcon = gometsText.querySelector("i.fa-angle-up");
    fireEvent.click(angleUpIcon);

    const fabricanteSegundaRow = screen.getByText("NUTRI BRASIL SA");
    const angleDownIcon2 =
      fabricanteSegundaRow.querySelector("i.fa-angle-down");
    fireEvent.click(angleDownIcon2);

    const linksEdicao = screen
      .queryAllByRole("link")
      .filter((link) =>
        link.getAttribute("href")?.includes("/gestao-produto/editar"),
      );

    expect(linksEdicao).toHaveLength(0);
  });

  it("exibe a seção Rascunhos com o produto carregado do mock", async () => {
    expect(await screen.findByText("Rascunhos")).toBeInTheDocument();
    expect(screen.getByText("Produto # 6AFB5")).toBeInTheDocument();
    expect(
      screen.getByText("Nome do produto: ARROZ SELVAGEM"),
    ).toBeInTheDocument();
    expect(screen.getByText("RASCUNHO")).toBeInTheDocument();
  });

  it("avança da busca para o formulário de cadastro ao clicar em Solicitar Homologação", async () => {
    const botaoSolicitar = await screen.findByText("Solicitar Homologação");
    await act(async () => {
      fireEvent.click(botaoSolicitar);
    });
    expect(screen.getByText("Identificação")).toBeInTheDocument();
    expect(screen.getByText("Informação Nutricional")).toBeInTheDocument();
    expect(screen.getByText("Informação do Produto")).toBeInTheDocument();
  });

  it("inicia o formulário na etapa Identificação com Anterior desabilitado e Próximo habilitado", async () => {
    const botaoSolicitar = await screen.findByText("Solicitar Homologação");
    await act(async () => {
      fireEvent.click(botaoSolicitar);
    });
    const botaoAnterior = screen.getByText("Anterior").closest("button");
    const botaoProximo = screen.getByText("Próximo").closest("button");
    expect(botaoAnterior).toBeDisabled();
    expect(botaoProximo).not.toBeDisabled();
    expect(screen.queryByText("Enviar")).not.toBeInTheDocument();
  });

  it("exclui rascunho com sucesso após confirmação", async () => {
    window.confirm = jest.fn().mockImplementation(() => true);
    mock.onDelete(`/homologacoes-produtos/${UUID_RASCUNHO}/`).reply(204);

    await screen.findByText("Produto # 6AFB5");
    const iconeLixeira = document.querySelector(".fa-trash");
    await act(async () => {
      fireEvent.click(iconeLixeira);
    });

    await waitFor(() => {
      expect(toastSuccess).toHaveBeenCalledWith(
        "Rascunho # 6AFB5 excluído com sucesso",
      );
    });
  });

  it("não exclui rascunho quando usuário cancela a confirmação", async () => {
    window.confirm = jest.fn().mockImplementation(() => false);

    await screen.findByText("Produto # 6AFB5");
    const iconeLixeira = document.querySelector(".fa-trash");
    await act(async () => {
      fireEvent.click(iconeLixeira);
    });

    expect(toastSuccess).not.toHaveBeenCalled();
    expect(toastError).not.toHaveBeenCalled();
  });

  it("mostra erro quando a exclusão do rascunho retorna status inesperado", async () => {
    window.confirm = jest.fn().mockImplementation(() => true);
    mock.onDelete(`/homologacoes-produtos/${UUID_RASCUNHO}/`).reply(200);

    await screen.findByText("Produto # 6AFB5");
    const iconeLixeira = document.querySelector(".fa-trash");
    await act(async () => {
      fireEvent.click(iconeLixeira);
    });

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith("Erro ao remover rascunho");
    });
  });

  it("mostra toast de erro quando a exclusão do rascunho falha", async () => {
    window.confirm = jest.fn().mockImplementation(() => true);
    mock.onDelete(`/homologacoes-produtos/${UUID_RASCUNHO}/`).reply(500);

    await screen.findByText("Produto # 6AFB5");
    const iconeLixeira = document.querySelector(".fa-trash");
    await act(async () => {
      fireEvent.click(iconeLixeira);
    });

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith(
        "Houve um erro ao excluir o rascunho",
      );
    });
  });

  it("carrega rascunho para edição ao clicar no ícone de editar", async () => {
    await screen.findByText("Produto # 6AFB5");
    const iconeEditar = document.querySelector(".fa-edit");
    await act(async () => {
      fireEvent.click(iconeEditar);
    });
    expect(screen.getByText("Identificação")).toBeInTheDocument();
    expect(
      screen.queryByText("Confira se produto já está cadastrado no sistema"),
    ).not.toBeInTheDocument();
  });

  const selecionaAntdOption = async (indice, textoOpcao) => {
    const seletores = document.querySelectorAll(".ant-select-selector");
    const combobox = within(seletores[indice]).getByRole("combobox");
    await act(async () => {
      fireEvent.mouseDown(combobox);
    });
    await act(async () => {
      fireEvent.click(await screen.findByText(textoOpcao));
    });
  };

  it("vai para informação nutricional depois de preencher a identificação", async () => {
    const botaoSolicitar = await screen.findByText("Solicitar Homologação");
    await act(async () => {
      fireEvent.click(botaoSolicitar);
    });
    await waitFor(() =>
      expect(document.querySelectorAll(".ant-select-selector").length).toBe(3),
    );

    await selecionaAntdOption(0, "PROD TESTE");
    await selecionaAntdOption(1, "MARCA TESTE");
    await selecionaAntdOption(2, "FAB TESTE");

    fireEvent.click(
      document.querySelector(
        'input[name="eh_para_alunos_com_dieta"][value="0"]',
      ),
    );
    fireEvent.change(document.querySelector("textarea"), {
      target: { value: "COMPONENTE A" },
    });
    fireEvent.click(
      document.querySelector(
        'input[name="tem_aditivos_alergenicos"][value="0"]',
      ),
    );
    fireEvent.click(
      document.querySelector('input[name="tem_gluten"][value="0"]'),
    );

    const botaoProximo = screen.getByText("Próximo").closest("button");
    await act(async () => {
      fireEvent.click(botaoProximo);
    });

    await waitFor(() => {
      expect(toastError).not.toHaveBeenCalled();
    });
  });

  it("salva rascunho após preencher a identificação", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 201,
      json: () => Promise.resolve({ uuid: "rascunho-criado" }),
    });

    const botaoSolicitar = await screen.findByText("Solicitar Homologação");
    await act(async () => {
      fireEvent.click(botaoSolicitar);
    });
    await waitFor(() =>
      expect(document.querySelectorAll(".ant-select-selector").length).toBe(3),
    );

    await selecionaAntdOption(0, "PROD TESTE");
    await selecionaAntdOption(1, "MARCA TESTE");
    await selecionaAntdOption(2, "FAB TESTE");
    fireEvent.click(
      document.querySelector(
        'input[name="eh_para_alunos_com_dieta"][value="0"]',
      ),
    );
    fireEvent.change(document.querySelector("textarea"), {
      target: { value: "COMPONENTE A" },
    });
    fireEvent.click(
      document.querySelector(
        'input[name="tem_aditivos_alergenicos"][value="0"]',
      ),
    );
    fireEvent.click(
      document.querySelector('input[name="tem_gluten"][value="0"]'),
    );

    const botaoSalvar = screen.getByText("Salvar Rascunho").closest("button");
    await act(async () => {
      fireEvent.click(botaoSalvar);
    });

    await waitFor(() => {
      expect(toastSuccess).toHaveBeenCalledWith("Rascunho salvo com sucesso.");
    });
    expect(global.fetch).toHaveBeenCalled();
  });

  it("mostra erro ao salvar rascunho quando o produto já existe", async () => {
    const botaoSolicitar = await screen.findByText("Solicitar Homologação");
    await act(async () => {
      fireEvent.click(botaoSolicitar);
    });
    await waitFor(() =>
      expect(document.querySelectorAll(".ant-select-selector").length).toBe(3),
    );

    await selecionaAntdOption(0, "PROD TESTE");
    await selecionaAntdOption(1, "MARCA TESTE");
    await selecionaAntdOption(2, "FAB TESTE");
    fireEvent.click(
      document.querySelector(
        'input[name="eh_para_alunos_com_dieta"][value="0"]',
      ),
    );
    fireEvent.change(document.querySelector("textarea"), {
      target: { value: "COMPONENTE A" },
    });
    fireEvent.click(
      document.querySelector(
        'input[name="tem_aditivos_alergenicos"][value="0"]',
      ),
    );
    fireEvent.click(
      document.querySelector('input[name="tem_gluten"][value="0"]'),
    );

    mock.reset();
    mock.onGet("/produtos/ja-existe/").reply(200, { produto_existe: true });

    const botaoSalvar = screen.getByText("Salvar Rascunho").closest("button");
    await act(async () => {
      fireEvent.click(botaoSalvar);
    });

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith(
        "Produto já existente, não é permitido cadastro em duplicidade.",
      );
    });
  });

  it("atualiza rascunho existente ao salvar", async () => {
    const UUID_PRODUTO = "6afb5b7a-783e-4e1c-9e40-bb876ebbd3d5";
    mock.onPatch(new RegExp(`/produtos/${UUID_PRODUTO}/`)).reply(200, {});

    await screen.findByText("Produto # 6AFB5");
    const iconeEditar = document.querySelector(".fa-edit");
    await act(async () => {
      fireEvent.click(iconeEditar);
    });

    const botaoSalvar = screen.getByText("Salvar Rascunho").closest("button");
    await act(async () => {
      fireEvent.click(botaoSalvar);
    });

    await waitFor(() => {
      expect(toastSuccess).toHaveBeenCalledWith(
        "Rascunho atualizado com sucesso.",
      );
    });
  });

  it("mostra toast com erros concatenados ao tentar avançar sem preencher o Step 1", async () => {
    const botaoSolicitar = await screen.findByText("Solicitar Homologação");
    await act(async () => {
      fireEvent.click(botaoSolicitar);
    });
    const botaoProximo = screen.getByText("Próximo").closest("button");
    await act(async () => {
      fireEvent.click(botaoProximo);
    });

    await waitFor(() => {
      expect(toastError).toHaveBeenCalled();
    });
    const mensagem = toastError.mock.calls[0][0];
    expect(mensagem).toContain("Informe o nome do produto.");
    expect(mensagem).toContain("Informe uma marca do produto.");
    expect(mensagem).toContain("Informe um fabricante do produto.");
    expect(mensagem).toMatch(/ - /);
  });
});
