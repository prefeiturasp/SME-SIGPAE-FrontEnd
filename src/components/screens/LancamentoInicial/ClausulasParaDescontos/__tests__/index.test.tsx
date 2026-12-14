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
import { AxiosHeaders, AxiosResponse } from "axios";
import { MemoryRouter } from "react-router-dom";
import {
  ClausulaInterface,
  ResponseClausulasInterface,
} from "src/interfaces/clausulas_para_descontos.interface";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import { getNumerosEditais } from "src/services/edital.service";
import {
  deletaClausulaParaDesconto,
  getClausulasParaDescontos,
} from "src/services/medicaoInicial/clausulasParaDescontos.service";
import { ClausulasParaDescontos } from "../index";

jest.mock("src/services/edital.service", () => ({
  getNumerosEditais: jest.fn(),
}));

jest.mock("src/services/medicaoInicial/clausulasParaDescontos.service", () => ({
  getClausulasParaDescontos: jest.fn(),
  deletaClausulaParaDesconto: jest.fn(),
}));

jest.mock("src/components/Shareable/Toast/dialogs", () => ({
  toastError: jest.fn(),
  toastSuccess: jest.fn(),
}));

jest.mock("antd", () => ({
  ...jest.requireActual("antd"),
  Spin: ({
    spinning,
    children,
  }: {
    spinning: boolean;
    children: React.ReactNode;
  }) => (
    <div data-testid="carregamento-clausulas" aria-busy={spinning}>
      {children}
    </div>
  ),
}));

jest.mock("../components/Filtros", () => ({
  Filtros: ({
    onSubmit,
    onClear,
    editais,
  }: {
    onSubmit: (_filtros: { numero_clausula: string }) => void;
    onClear: () => void;
    editais: { uuid: string; numero: string }[];
  }) => (
    <section aria-label="Filtros de cláusulas">
      {editais.map((edital) => (
        <span key={edital.uuid}>{edital.numero}</span>
      ))}
      <button
        type="button"
        onClick={() => onSubmit({ numero_clausula: "4.1" })}
      >
        Filtrar
      </button>
      <button type="button" onClick={onClear}>
        Limpar Filtros
      </button>
    </section>
  ),
}));

jest.mock("src/components/Shareable/Paginacao", () => ({
  Paginacao: ({
    current,
    onChange,
  }: {
    current: number;
    onChange: (_pagina: number) => void;
  }) => (
    <nav aria-label="Paginação de cláusulas">
      <span>Página {current}</span>
      <button type="button" onClick={() => onChange(2)}>
        Ir para página 2
      </button>
    </nav>
  ),
}));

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
const dadosPrimeiraPagina: ResponseClausulasInterface = {
  count: 3,
  page_size: 2,
  next: "/medicao-inicial/clausulas-de-descontos/?page=2",
  previous: null,
  results: [primeiraClausula, segundaClausula],
};
const dadosSegundaPagina: ResponseClausulasInterface = {
  ...dadosPrimeiraPagina,
  next: null,
  previous: "/medicao-inicial/clausulas-de-descontos/?page=1",
  results: [terceiraClausula],
};

const criarResposta = <Dados,>(data: Dados): AxiosResponse<Dados> => ({
  data,
  status: 200,
  statusText: "OK",
  headers: {},
  config: { headers: new AxiosHeaders() },
});

const criarPromessaControlada = <Resposta,>() => {
  let resolver: (_resposta: Resposta) => void;
  const promessa = new Promise<Resposta>((concluir) => {
    resolver = concluir;
  });
  return { promessa, resolver };
};

const buscarClausulas = jest.mocked(getClausulasParaDescontos);
const buscarEditais = jest.mocked(getNumerosEditais);
const excluirClausula = jest.mocked(deletaClausulaParaDesconto);

const renderizarTela = () =>
  render(
    <MemoryRouter>
      <ClausulasParaDescontos />
    </MemoryRouter>,
  );

const aguardarCarregamento = () =>
  waitFor(() =>
    expect(screen.getByTestId("carregamento-clausulas")).toHaveAttribute(
      "aria-busy",
      "false",
    ),
  );

const clicarBotao = async (nome: string) => {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: nome }));
  });
};

const abrirExclusao = async () => {
  const linha = screen.getByText(primeiraClausula.descricao).closest("tr");
  fireEvent.click(within(linha).getByTitle("Excluir Cláusula"));
  return screen.findByRole("dialog");
};

describe("Tela de Cláusulas para Descontos", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    buscarClausulas.mockResolvedValue(criarResposta(dadosPrimeiraPagina));
    buscarEditais.mockResolvedValue({
      status: 200,
      data: { results: [edital] },
    });
    excluirClausula.mockResolvedValue(criarResposta(null));
  });

  it("encerra o carregamento somente quando as cláusulas e os editais chegam", async () => {
    const requisicaoClausulas =
      criarPromessaControlada<
        Awaited<ReturnType<typeof getClausulasParaDescontos>>
      >();
    const requisicaoEditais =
      criarPromessaControlada<Awaited<ReturnType<typeof getNumerosEditais>>>();
    buscarClausulas.mockReturnValueOnce(requisicaoClausulas.promessa);
    buscarEditais.mockReturnValueOnce(requisicaoEditais.promessa);
    renderizarTela();

    expect(screen.getByTestId("carregamento-clausulas")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(
      screen.queryByText("Nenhum resultado encontrado"),
    ).not.toBeInTheDocument();

    await act(async () => {
      requisicaoClausulas.resolver(criarResposta(dadosPrimeiraPagina));
    });
    expect(screen.getByText(primeiraClausula.descricao)).toBeInTheDocument();
    expect(screen.getByTestId("carregamento-clausulas")).toHaveAttribute(
      "aria-busy",
      "true",
    );

    await act(async () => {
      requisicaoEditais.resolver({ status: 200, data: { results: [edital] } });
    });
    await aguardarCarregamento();

    expect(buscarClausulas).toHaveBeenCalledWith(null, null);
    expect(buscarEditais).toHaveBeenCalledTimes(1);
    expect(
      within(
        screen.getByRole("region", { name: "Filtros de cláusulas" }),
      ).getByText(edital.numero),
    ).toBeInTheDocument();
    expect(screen.getByText(segundaClausula.descricao)).toBeInTheDocument();
    expect(screen.getByText("12,5%")).toBeInTheDocument();
    expect(screen.getByText("5%")).toBeInTheDocument();
  });

  it("mostra a mensagem de resultado vazio ao concluir uma consulta sem cláusulas", async () => {
    buscarClausulas.mockResolvedValueOnce(
      criarResposta({
        count: 0,
        page_size: 2,
        next: null,
        previous: null,
        results: [],
      }),
    );
    renderizarTela();
    await aguardarCarregamento();

    expect(screen.getByText("Nenhum resultado encontrado")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cadastrar Cláusulas" }),
    ).toBeInTheDocument();
  });

  it("mostra o erro da consulta de cláusulas e encerra o carregamento", async () => {
    buscarClausulas.mockRejectedValueOnce(new Error("Falha na consulta"));
    renderizarTela();
    await aguardarCarregamento();

    expect(
      screen.getByText(/Erro ao carregar cláusulas para descontos/),
    ).toHaveTextContent("Falha na consulta");
  });

  it("mostra o erro da consulta de editais e mantém as cláusulas recebidas", async () => {
    buscarEditais.mockRejectedValueOnce(new Error("Falha nos editais"));
    renderizarTela();
    await aguardarCarregamento();

    expect(screen.getByText(/Erro ao carregar editais/)).toHaveTextContent(
      "Falha nos editais",
    );
    expect(screen.getByText(primeiraClausula.descricao)).toBeInTheDocument();
  });

  it("aponta os links de cadastro e edição para os endereços corretos", async () => {
    renderizarTela();
    await aguardarCarregamento();

    expect(
      screen.getByRole("button", { name: "Cadastrar Cláusulas" }).closest("a"),
    ).toHaveAttribute(
      "href",
      "/medicao-inicial/clausulas-para-descontos/cadastro-de-clausula/",
    );
    const linha = screen.getByText(segundaClausula.descricao).closest("tr");
    expect(
      within(linha).getByTitle("Editar Cláusula").closest("a"),
    ).toHaveAttribute(
      "href",
      `/medicao-inicial/clausulas-para-descontos/editar-clausula/?uuid=${segundaClausula.uuid}`,
    );
  });

  it("consulta a primeira página ao filtrar e preserva os filtros na próxima página", async () => {
    renderizarTela();
    await aguardarCarregamento();
    await clicarBotao("Filtrar");
    await aguardarCarregamento();

    expect(buscarClausulas).toHaveBeenLastCalledWith(1, {
      numero_clausula: "4.1",
    });
    buscarClausulas.mockResolvedValueOnce(criarResposta(dadosSegundaPagina));
    await clicarBotao("Ir para página 2");
    await aguardarCarregamento();

    expect(buscarClausulas).toHaveBeenLastCalledWith(2, {
      numero_clausula: "4.1",
    });
    expect(screen.getByText("Página 2")).toBeInTheDocument();
    expect(screen.getByText(terceiraClausula.descricao)).toBeInTheDocument();
    expect(
      screen.queryByText(primeiraClausula.descricao),
    ).not.toBeInTheDocument();
  });

  it("retorna à primeira página sem filtros ao limpar a pesquisa", async () => {
    renderizarTela();
    await aguardarCarregamento();
    await clicarBotao("Filtrar");
    await clicarBotao("Ir para página 2");
    expect(screen.getByText("Página 2")).toBeInTheDocument();

    await clicarBotao("Limpar Filtros");
    await aguardarCarregamento();

    expect(buscarClausulas).toHaveBeenLastCalledWith(1, {});
    expect(screen.getByText("Página 1")).toBeInTheDocument();
  });

  it.each(["Não", "Close"])(
    "cancela a exclusão pelo botão %s",
    async (nome) => {
      renderizarTela();
      await aguardarCarregamento();
      const modal = await abrirExclusao();
      fireEvent.click(within(modal).getByRole("button", { name: nome }));

      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(excluirClausula).not.toHaveBeenCalled();
      expect(screen.getByText(primeiraClausula.descricao)).toBeInTheDocument();
    },
  );

  it("remove somente a cláusula confirmada e mostra a mensagem de sucesso", async () => {
    renderizarTela();
    await aguardarCarregamento();
    const modal = await abrirExclusao();
    fireEvent.click(within(modal).getByRole("button", { name: "Sim" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(excluirClausula).toHaveBeenCalledTimes(1);
    expect(excluirClausula).toHaveBeenCalledWith(primeiraClausula.uuid);
    expect(
      screen.queryByText(primeiraClausula.descricao),
    ).not.toBeInTheDocument();
    expect(screen.getByText(segundaClausula.descricao)).toBeInTheDocument();
    expect(toastSuccess).toHaveBeenCalledWith("Cláusula excluída com sucesso!");
    expect(toastError).not.toHaveBeenCalled();
  });

  it("desabilita a confirmação enquanto aguarda a exclusão", async () => {
    const requisicao =
      criarPromessaControlada<
        Awaited<ReturnType<typeof deletaClausulaParaDesconto>>
      >();
    excluirClausula.mockReturnValueOnce(requisicao.promessa);
    renderizarTela();
    await aguardarCarregamento();
    const modal = await abrirExclusao();
    const confirmar = within(modal).getByRole("button", { name: "Sim" });
    fireEvent.click(confirmar);

    await waitFor(() => expect(confirmar).toBeDisabled());
    fireEvent.click(confirmar);
    expect(excluirClausula).toHaveBeenCalledTimes(1);

    await act(async () => {
      requisicao.resolver(criarResposta(null));
    });
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("mantém a cláusula após uma falha e permite tentar excluir novamente", async () => {
    excluirClausula.mockRejectedValueOnce(new Error("Falha na exclusão"));
    renderizarTela();
    await aguardarCarregamento();
    const modal = await abrirExclusao();
    fireEvent.click(within(modal).getByRole("button", { name: "Sim" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(toastError).toHaveBeenCalledWith(
      "Erro ao excluir cláusula. Tente novamente mais tarde.Error: Falha na exclusão",
    );
    expect(toastSuccess).not.toHaveBeenCalled();
    expect(screen.getByText(primeiraClausula.descricao)).toBeInTheDocument();

    const novaModal = await abrirExclusao();
    expect(
      within(novaModal).getByRole("button", { name: "Sim" }),
    ).toBeEnabled();
  });
});
