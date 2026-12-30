import "@testing-library/jest-dom";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MODULO_GESTAO, PERFIL, TIPO_PERFIL } from "src/constants/shared";
import { MeusDadosContext } from "src/context/MeusDadosContext";
import { mockDiasUteis } from "src/mocks/diasUseisMock";
import { localStorageMock } from "src/mocks/localStorageMock";
import { mockMeusDadosEscolaCEMEI } from "src/mocks/meusDados/escola/CEMEI";
import { mockMotivosAlteracaoCardapio } from "src/mocks/services/alteracaoCardapio.service/motivosAlteracaoCardapio";
import { mockQuantidadeAlunoCEMEIporCEIEMEI } from "src/mocks/services/aluno.service/CEMEI/quantidadeAlunoCEMEIporCEIEMEI";
import { mockGetVinculosTipoAlimentacaoPorEscolaCEMEI } from "src/mocks/services/cadastroTipoAlimentacao.service/CEMEI/vinculosTipoAlimentacaoPeriodoEscolar";
import { AlteracaoDeCardapioCEMEIPage } from "src/pages/Escola/AlteracaoDeCardapioCEMEIPage";
import { MemoryRouter } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import mock from "src/services/_mock";

describe("Teste Formulário Alteração de Cardápio - Lanche Emergencial - CEMEI", () => {
  const escolaUuid = mockMeusDadosEscolaCEMEI.vinculo_atual.instituicao.uuid;

  beforeEach(async () => {
    mock.onGet("/usuarios/meus-dados/").reply(200, mockMeusDadosEscolaCEMEI);
    mock
      .onGet("/motivos-alteracao-cardapio/")
      .reply(200, mockMotivosAlteracaoCardapio);
    mock.onGet("/dias-uteis/").reply(200, mockDiasUteis);
    mock
      .onGet("/alunos/quantidade-cemei-por-cei-emei/")
      .reply(200, mockQuantidadeAlunoCEMEIporCEIEMEI);
    mock
      .onGet(
        `/vinculos-tipo-alimentacao-u-e-periodo-escolar/escola/${escolaUuid}/`,
      )
      .reply(200, mockGetVinculosTipoAlimentacaoPorEscolaCEMEI);
    mock.onGet("/alteracoes-cardapio-cemei/").reply(200, []);
    mock
      .onPost("/alteracoes-cardapio-cemei/")
      .reply(201, { uuid: "475907b7-0b66-436d-a624-e18bffe65eb3" });

    Object.defineProperty(global, "localStorage", { value: localStorageMock });
    localStorage.setItem("nome_instituicao", `"CEMEI SUZANA CAMPOS TAUIL"`);
    localStorage.setItem("tipo_perfil", TIPO_PERFIL.ESCOLA);
    localStorage.setItem("perfil", PERFIL.DIRETOR_UE);
    localStorage.setItem("modulo_gestao", MODULO_GESTAO.TERCEIRIZADA);
    localStorage.setItem("eh_cemei", "true");

    await act(async () => {
      render(
        <MemoryRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <MeusDadosContext.Provider
            value={{
              meusDados: mockMeusDadosEscolaCEMEI,
              setMeusDados: jest.fn(),
            }}
          >
            <AlteracaoDeCardapioCEMEIPage />
            <ToastContainer />
          </MeusDadosContext.Provider>
        </MemoryRouter>,
      );
    });
  });

  it("renderiza título da página e o breadcrumb `Alteração do Tipo de Alimentação`", async () => {
    expect(
      screen.queryAllByText("Alteração do Tipo de Alimentação").length,
    ).toBe(2);
  });

  it("renderiza bloco com número de matriculados", async () => {
    expect(screen.getByText("Total de Matriculados")).toBeInTheDocument();
    expect(screen.getByText("187")).toBeInTheDocument();

    expect(screen.getByText("Matriculados CEI")).toBeInTheDocument();
    expect(screen.getByText("79")).toBeInTheDocument();

    expect(screen.getByText("Matriculados EMEI")).toBeInTheDocument();
    expect(screen.getByText("108")).toBeInTheDocument();

    expect(
      screen.getByText(
        "Informação automática disponibilizada pelo Cadastro da Unidade Escolar",
      ),
    ).toBeInTheDocument();
  });

  const selecionaAlunos = (valor) => {
    const selectAlunosDiv = screen.getByTestId(
      "div-select-alunos-cei-e-ou-emei",
    );
    const selectElementAlunos = selectAlunosDiv.querySelector("select");
    fireEvent.change(selectElementAlunos, {
      target: { value: valor },
    });
  };

  const selecionaAlunosEMEI = () => selecionaAlunos("EMEI");

  const selecionaMotivoLancheEmergencial = () => {
    const selectMotivoDiv = screen.getByTestId("div-select-motivo");
    const selectElementMotivo = selectMotivoDiv.querySelector("select");
    const uuidLancheEmergencial = mockMotivosAlteracaoCardapio.results.find(
      (motivo) => motivo.nome.includes("Lanche Emergencial"),
    ).uuid;
    fireEvent.change(selectElementMotivo, {
      target: { value: uuidLancheEmergencial },
    });
  };

  it("Testa Alteração - Motivo Lanche Emergencial", async () => {
    selecionaAlunosEMEI();
    selecionaMotivoLancheEmergencial();
    expect(screen.getByText("Alterar dia")).toBeInTheDocument();

    const divInputDataInicial = screen.getByTestId("div-input-data-inicial");
    const inputElementDataInicial = divInputDataInicial.querySelector("input");
    fireEvent.change(inputElementDataInicial, {
      target: { value: "30/01/2025" },
    });

    const divInputDataFinal = screen.getByTestId("div-input-data-final");
    const inputElementDataFinal = divInputDataFinal.querySelector("input");
    fireEvent.change(inputElementDataFinal, {
      target: { value: "01/02/2025" },
    });

    expect(screen.getByText("INTEGRAL")).toBeInTheDocument();

    const divCheckboxINTEGRAL = screen.getByTestId("div-checkbox-INTEGRAL");
    const spanElement = divCheckboxINTEGRAL.querySelector("span");
    const inputCheckboxtElement = spanElement.querySelector("input");

    // check período INTEGRAL

    fireEvent.click(inputCheckboxtElement);

    expect(screen.queryByText("Alunos CEI")).not.toBeInTheDocument();
    expect(screen.getByText("Alunos EMEI")).toBeInTheDocument();

    const selectAlterarAlimentacaoDeEMEI = screen.getByTestId(
      "select-alterar-alimentacao-de-EMEI",
    );
    expect(
      selectAlterarAlimentacaoDeEMEI.querySelector("select"),
    ).not.toBeInTheDocument();
    const comboboxDe = within(selectAlterarAlimentacaoDeEMEI).getByRole(
      "combobox",
    );
    expect(
      screen
        .getByTestId("select-alterar-alimentacao-para-EMEI")
        .querySelector("select"),
    ).toBeInTheDocument();
    fireEvent.mouseDown(comboboxDe);
    expect(
      within(selectAlterarAlimentacaoDeEMEI).getByText("Refeição"),
    ).toBeInTheDocument();
    expect(
      within(selectAlterarAlimentacaoDeEMEI).getByText("Sobremesa"),
    ).toBeInTheDocument();
    expect(
      within(selectAlterarAlimentacaoDeEMEI).getByText("Todos"),
    ).toBeInTheDocument();
    expect(
      within(selectAlterarAlimentacaoDeEMEI).queryByText(
        "Refeição e Sobremesa",
      ),
    ).not.toBeInTheDocument();
    fireEvent.click(
      within(selectAlterarAlimentacaoDeEMEI).getByText("Refeição"),
    );

    const selectAlterarAlimentacaoParaEMEI = screen.getByTestId(
      "select-alterar-alimentacao-para-EMEI",
    );
    fireEvent.change(selectAlterarAlimentacaoParaEMEI.querySelector("select"), {
      target: { value: "c4255a14-85fd-412f-b35f-30828215e4d5" },
    });

    const inputElementNumeroAlunosEMEI = screen.getByTestId(
      `substituicoes[0][emei][quantidade_alunos]`,
    );
    fireEvent.change(inputElementNumeroAlunosEMEI, {
      target: { value: "1" },
    });

    const botaoSalvarRascunho = screen
      .getByText("Salvar rascunho")
      .closest("button");
    fireEvent.click(botaoSalvarRascunho);
  });

  it("preenche substituições de CEI e EMEI no motivo Lanche Emergencial", async () => {
    selecionaAlunos("TODOS");
    await act(async () => {
      selecionaMotivoLancheEmergencial();
    });

    const divInputDataInicial = screen.getByTestId("div-input-data-inicial");
    const inputElementDataInicial = divInputDataInicial.querySelector("input");
    fireEvent.change(inputElementDataInicial, {
      target: { value: "30/01/2025" },
    });

    const divInputDataFinal = screen.getByTestId("div-input-data-final");
    const inputElementDataFinal = divInputDataFinal.querySelector("input");
    fireEvent.change(inputElementDataFinal, {
      target: { value: "01/02/2025" },
    });

    const divCheckboxINTEGRAL = screen.getByTestId("div-checkbox-INTEGRAL");
    const inputCheckboxIntegral = divCheckboxINTEGRAL
      .querySelector("span")
      .querySelector("input");
    fireEvent.click(inputCheckboxIntegral);

    expect(screen.getByText("Alunos CEI")).toBeInTheDocument();
    expect(screen.getByText("Alunos EMEI")).toBeInTheDocument();

    await act(async () => {
      fireEvent.change(
        screen.getByTestId("substituicoes[0][emei][quantidade_alunos]"),
        { target: { value: "1" } },
      );
    });

    const selectAlterarAlimentacaoDeCEI = screen.getByTestId(
      "select-alterar-alimentacao-de-CEI",
    );
    const comboboxDeCEI = within(selectAlterarAlimentacaoDeCEI).getByRole(
      "combobox",
    );
    fireEvent.mouseDown(comboboxDeCEI);
    fireEvent.click(within(selectAlterarAlimentacaoDeCEI).getByText("Almoço"));

    await act(async () => {
      fireEvent.change(
        screen.getByTestId(
          "substituicoes[0][cei][faixas_etarias][2][quantidade_alunos]",
        ),
        { target: { value: "1" } },
      );
      await Promise.resolve();
      await Promise.resolve();
    });
    await act(async () => {});
  });

  it("Limpa a data inicial", () => {
    selecionaAlunosEMEI();
    selecionaMotivoLancheEmergencial();

    const divInputDataInicial = screen.getByTestId("div-input-data-inicial");
    const inputElementDataInicial = divInputDataInicial.querySelector("input");
    fireEvent.change(inputElementDataInicial, {
      target: { value: "30/01/2025" },
    });

    const botaoLimparDataInicial = divInputDataInicial.querySelector(
      ".react-datepicker__close-icon",
    );
    fireEvent.click(botaoLimparDataInicial);
  });

  it("Limpa a data final", () => {
    selecionaAlunosEMEI();
    selecionaMotivoLancheEmergencial();

    const divInputDataInicial = screen.getByTestId("div-input-data-inicial");
    const inputElementDataInicial = divInputDataInicial.querySelector("input");
    fireEvent.change(inputElementDataInicial, {
      target: { value: "30/01/2025" },
    });

    const divInputDataFinal = screen.getByTestId("div-input-data-final");
    const inputElementDataFinal = divInputDataFinal.querySelector("input");
    fireEvent.change(inputElementDataFinal, {
      target: { value: "31/01/2025" },
    });

    const botaoLimparDataFinal = divInputDataFinal.querySelector(
      ".react-datepicker__close-icon",
    );
    fireEvent.click(botaoLimparDataFinal);
  });
});
