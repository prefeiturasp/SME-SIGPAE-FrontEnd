import "@testing-library/jest-dom";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MODULO_GESTAO, PERFIL, TIPO_PERFIL } from "src/constants/shared";
import { MeusDadosContext } from "src/context/MeusDadosContext";
import { mockDiasUteis } from "src/mocks/diasUseisMock";
import { localStorageMock } from "src/mocks/localStorageMock";
import { mockMeusDadosEscolaCEMEI } from "src/mocks/meusDados/escola/CEMEI";
import { mockMotivosAlteracaoCardapio } from "src/mocks/services/alteracaoCardapio.service/motivosAlteracaoCardapio";
import { mockQuantidadeAlunoCEMEIporCEIEMEI } from "src/mocks/services/aluno.service/CEMEI/quantidadeAlunoCEMEIporCEIEMEI";
import { mockGetVinculosTipoAlimentacaoPorEscolaCEMEI } from "src/mocks/services/cadastroTipoAlimentacao.service/CEMEI/vinculosTipoAlimentacaoPeriodoEscolar";
import { mockAlteracoesCEMEIRascunho } from "src/mocks/services/escola.service/CEMEI/alteracoesCEMEIRascunho";
import { AlteracaoDeCardapioCEMEIPage } from "src/pages/Escola/AlteracaoDeCardapioCEMEIPage";
import { MemoryRouter } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import mock from "src/services/_mock";

describe("Teste Formulário Alteração de Cardápio - Rascunho Lanche Emergencial - CEMEI", () => {
  const escolaUuid = mockMeusDadosEscolaCEMEI.vinculo_atual.instituicao.uuid;

  const rascunhoLancheEmergencial = {
    ...mockAlteracoesCEMEIRascunho.results[0],
    id_externo: "LANCHE1",
    motivo: mockMotivosAlteracaoCardapio.results.find(
      (motivo) => motivo.nome === "Lanche Emergencial",
    ),
  };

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
    mock
      .onGet("/alteracoes-cardapio-cemei/")
      .reply(200, { results: [rascunhoLancheEmergencial] });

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

  it("carrega rascunho de Lanche Emergencial com substituições de CEI e EMEI", async () => {
    const botaoCarregarRascunho = screen.getByTestId(
      "botao-carregar-rascunho-LANCHE1",
    );

    await act(async () => {
      fireEvent.click(botaoCarregarRascunho);
    });

    expect(screen.getByText("Solicitação # LANCHE1")).toBeInTheDocument();
    expect(screen.getByText("Alunos CEI")).toBeInTheDocument();
    expect(screen.getByText("Alunos EMEI")).toBeInTheDocument();

    const selectAlterarAlimentacaoDeCEI = screen.getByTestId(
      "select-alterar-alimentacao-de-CEI",
    );
    expect(selectAlterarAlimentacaoDeCEI).toHaveTextContent("Almoço");

    const selectAlterarAlimentacaoDeEMEI = screen.getByTestId(
      "select-alterar-alimentacao-de-EMEI",
    );
    expect(selectAlterarAlimentacaoDeEMEI).toHaveTextContent("Sobremesa");
  });
});
