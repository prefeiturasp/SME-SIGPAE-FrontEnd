import "@testing-library/jest-dom";
import React from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import {
  ClausulaInterface,
  ResponseClausulasInterface,
} from "src/interfaces/clausulas_para_descontos.interface";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import mock from "src/services/_mock";
import { ClausulasParaDescontos } from "../index";

jest.mock("src/components/Shareable/Toast/dialogs", () => ({
  toastError: jest.fn(),
  toastSuccess: jest.fn(),
}));

const URL_CLAUSULAS = "/medicao-inicial/clausulas-de-descontos/";
const URL_EDITAIS = "/editais/lista-numeros/";
const edital = {
  uuid: "859f12b4-3b81-4af4-a8e0-0c853614c26d",
  numero: "78/SME/2026",
};
const primeiraClausula: ClausulaInterface = {
  uuid: "f68c8eb2-5191-4c32-b1c0-87283faf21ad",
  edital,
  numero_clausula: "4.1",
  item_clausula: "A",
  porcentagem_desconto: 12.5,
  descricao: "Desconto por atraso na entrega",
};
const segundaClausula: ClausulaInterface = {
  uuid: "2e6e6cfa-43c0-4c30-b62c-7751725c0d2a",
  edital,
  numero_clausula: "4.1",
  item_clausula: "B",
  porcentagem_desconto: 5,
  descricao: "Desconto por quantidade inferior à contratada",
};
const terceiraClausula: ClausulaInterface = {
  uuid: "93f6356e-74fd-484e-a180-0f59805db2a1",
  edital,
  numero_clausula: "4.1",
  item_clausula: "C",
  porcentagem_desconto: 2,
  descricao: "Desconto por descumprimento do horário",
};
const respostaClausulas: ResponseClausulasInterface = {
  count: 3,
  page_size: 2,
  next: `${URL_CLAUSULAS}?page=2`,
  previous: null,
  results: [primeiraClausula, segundaClausula],
};

const criarPromessaControlada = <Resposta,>() => {
  let resolver: (_resposta: Resposta) => void;
  const promessa = new Promise<Resposta>((concluir) => {
    resolver = concluir;
  });
  return { promessa, resolver };
};

const renderizarTela = () =>
  render(
    <MemoryRouter>
      <ClausulasParaDescontos />
    </MemoryRouter>,
  );

const aguardarClausulas = () => screen.findByText(primeiraClausula.descricao);

const obterConsultas = () =>
  mock.history.get.filter((requisicao) => requisicao.url === URL_CLAUSULAS);

const filtrarClausulas = async () => {
  fireEvent.change(screen.getByPlaceholderText("Digite uma cláusula"), {
    target: { value: "4.1" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Filtrar" }));
  await waitFor(() => {
    const consultas = obterConsultas();
    expect(consultas[consultas.length - 1].params).toEqual({
      page: 1,
      numero_clausula: "4.1",
    });
  });
};

const abrirExclusao = async () => {
  await aguardarClausulas();
  fireEvent.click(screen.getAllByTitle("Excluir Cláusula")[0]);
  return screen.findByRole("dialog");
};

describe("Tela de Cláusulas para Descontos", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mock.reset();
    mock.onGet(URL_CLAUSULAS).reply(200, respostaClausulas);
    mock.onGet(URL_EDITAIS).reply(200, { results: [edital] });
  });

  it("aguarda as consultas iniciais e apresenta cláusulas, editais e percentuais", async () => {
    const requisicao =
      criarPromessaControlada<[number, ResponseClausulasInterface]>();
    mock.onGet(URL_CLAUSULAS).reply(() => requisicao.promessa);
    const { container } = renderizarTela();

    expect(container.querySelector(".ant-spin-spinning")).toBeInTheDocument();
    expect(
      screen.queryByText("Nenhum resultado encontrado"),
    ).not.toBeInTheDocument();

    await act(async () => {
      requisicao.resolver([200, respostaClausulas]);
    });

    await aguardarClausulas();
    await waitFor(() => {
      expect(
        container.querySelector(".ant-spin-spinning"),
      ).not.toBeInTheDocument();
    });
    expect(obterConsultas()).toHaveLength(1);
    expect(obterConsultas()[0].params).toEqual({ page: null });
    expect(
      mock.history.get.filter((requisicao) => requisicao.url === URL_EDITAIS),
    ).toHaveLength(1);
    expect(screen.getByText(segundaClausula.descricao)).toBeInTheDocument();
    expect(screen.getByText("12,5%")).toBeInTheDocument();
    expect(screen.getByText("5%")).toBeInTheDocument();
    expect(
      screen.getByRole("columnheader", { name: "Nº do Edital" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("columnheader", { name: "Descrição" }),
    ).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByRole("combobox"));
    expect(
      await screen.findByRole("option", { name: edital.numero }),
    ).toBeInTheDocument();
  });

  it("apresenta mensagem quando a consulta não retorna cláusulas", async () => {
    mock.onGet(URL_CLAUSULAS).reply(200, {
      count: 0,
      page_size: 2,
      next: null,
      previous: null,
      results: [],
    });
    renderizarTela();

    expect(
      await screen.findByText("Nenhum resultado encontrado"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cadastrar Cláusulas" }),
    ).toBeInTheDocument();
  });

  it("apresenta o erro recebido ao carregar as cláusulas", async () => {
    mock.onGet(URL_CLAUSULAS).networkError();
    renderizarTela();

    expect(
      await screen.findByText(/Erro ao carregar cláusulas para descontos/),
    ).toHaveTextContent("Network Error");
  });

  it("apresenta erro ao carregar os editais sem perder as cláusulas carregadas", async () => {
    mock.onGet(URL_EDITAIS).networkError();
    renderizarTela();

    expect(
      await screen.findByText(/Erro ao carregar editais/),
    ).toBeInTheDocument();
    await aguardarClausulas();
    expect(screen.getByText(segundaClausula.descricao)).toBeInTheDocument();
  });

  it("direciona os links para cadastro e edição da cláusula selecionada", async () => {
    renderizarTela();
    await aguardarClausulas();

    expect(
      screen.getByRole("button", { name: "Cadastrar Cláusulas" }).closest("a"),
    ).toHaveAttribute(
      "href",
      "/medicao-inicial/clausulas-para-descontos/cadastro-de-clausula/",
    );
    expect(
      screen.getAllByTitle("Editar Cláusula")[0].closest("a"),
    ).toHaveAttribute(
      "href",
      `/medicao-inicial/clausulas-para-descontos/editar-clausula/?uuid=${primeiraClausula.uuid}`,
    );
    expect(
      screen.getAllByTitle("Editar Cláusula")[1].closest("a"),
    ).toHaveAttribute(
      "href",
      `/medicao-inicial/clausulas-para-descontos/editar-clausula/?uuid=${segundaClausula.uuid}`,
    );
  });

  it("envia os filtros na primeira página e os mantém ao paginar", async () => {
    renderizarTela();
    await aguardarClausulas();
    await filtrarClausulas();
    mock.onGet(URL_CLAUSULAS).reply(200, {
      ...respostaClausulas,
      next: null,
      previous: `${URL_CLAUSULAS}?page=1`,
      results: [terceiraClausula],
    });

    const segundaPagina = document.querySelector(".ant-pagination-item-2");
    if (!segundaPagina) throw new Error("Segunda página não encontrada");
    fireEvent.click(segundaPagina);

    expect(
      await screen.findByText(terceiraClausula.descricao),
    ).toBeInTheDocument();
    const consultas = obterConsultas();
    expect(consultas[consultas.length - 1].params).toEqual({
      page: 2,
      numero_clausula: "4.1",
    });
    expect(
      screen.queryByText(primeiraClausula.descricao),
    ).not.toBeInTheDocument();
  });

  it("limpa os filtros e consulta novamente a primeira página", async () => {
    renderizarTela();
    await aguardarClausulas();
    await filtrarClausulas();

    fireEvent.click(screen.getByRole("button", { name: "Limpar Filtros" }));

    await waitFor(() => {
      const consultas = obterConsultas();
      expect(consultas[consultas.length - 1].params).toEqual({ page: 1 });
    });
    expect(screen.getByPlaceholderText("Digite uma cláusula")).toHaveValue("");
  });

  it.each(["Não", "Close"])(
    "fecha a confirmação por %s sem excluir a cláusula",
    async (botao) => {
      renderizarTela();
      const modal = await abrirExclusao();
      fireEvent.click(within(modal).getByRole("button", { name: botao }));

      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(mock.history.delete).toHaveLength(0);
      expect(screen.getByText(primeiraClausula.descricao)).toBeInTheDocument();
    },
  );

  it("exclui somente a cláusula confirmada e apresenta a mensagem de sucesso", async () => {
    mock.onDelete(`${URL_CLAUSULAS}${primeiraClausula.uuid}/`).reply(204);
    renderizarTela();
    const modal = await abrirExclusao();
    fireEvent.click(within(modal).getByRole("button", { name: "Sim" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(mock.history.delete).toHaveLength(1);
    expect(mock.history.delete[0].url).toBe(
      `${URL_CLAUSULAS}${primeiraClausula.uuid}/`,
    );
    expect(
      screen.queryByText(primeiraClausula.descricao),
    ).not.toBeInTheDocument();
    expect(screen.getByText(segundaClausula.descricao)).toBeInTheDocument();
    expect(toastSuccess).toHaveBeenCalledWith("Cláusula excluída com sucesso!");
    expect(toastError).not.toHaveBeenCalled();
  });

  it("bloqueia uma nova confirmação enquanto a exclusão está sendo processada", async () => {
    const requisicao = criarPromessaControlada<[number, object]>();
    mock
      .onDelete(`${URL_CLAUSULAS}${primeiraClausula.uuid}/`)
      .reply(() => requisicao.promessa);
    renderizarTela();
    const modal = await abrirExclusao();
    const confirmar = within(modal).getByRole("button", { name: "Sim" });
    fireEvent.click(confirmar);

    await waitFor(() => expect(confirmar).toBeDisabled());
    fireEvent.click(confirmar);
    expect(mock.history.delete).toHaveLength(1);

    await act(async () => {
      requisicao.resolver([204, {}]);
    });
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(toastSuccess).toHaveBeenCalledTimes(1);
  });

  it("informa a falha na exclusão, fecha a modal e permite tentar novamente", async () => {
    mock.onDelete(`${URL_CLAUSULAS}${primeiraClausula.uuid}/`).networkError();
    renderizarTela();
    const modal = await abrirExclusao();
    fireEvent.click(within(modal).getByRole("button", { name: "Sim" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(toastError).toHaveBeenCalledWith(
      "Erro ao excluir cláusula. Tente novamente mais tarde.Error: Network Error",
    );
    expect(toastSuccess).not.toHaveBeenCalled();
    expect(screen.getByText(primeiraClausula.descricao)).toBeInTheDocument();

    const novaModal = await abrirExclusao();
    expect(
      within(novaModal).getByRole("button", { name: "Sim" }),
    ).toBeEnabled();
  });
});
