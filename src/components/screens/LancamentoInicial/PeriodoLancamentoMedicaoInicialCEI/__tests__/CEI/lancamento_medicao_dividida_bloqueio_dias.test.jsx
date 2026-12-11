import "@testing-library/jest-dom";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { MODULO_GESTAO, PERFIL, TIPO_PERFIL } from "src/constants/shared";
import { MeusDadosContext } from "src/context/MeusDadosContext";
import { mockFaixasEtarias } from "src/mocks/faixaEtaria.service/mockGetFaixasEtarias";
import { localStorageMock } from "src/mocks/localStorageMock";
import { mockCategoriasMedicao } from "src/mocks/medicaoInicial/PeriodoLancamentoMedicaoInicial/categoriasMedicao";
import { mockDiasCalendarioCEIDezembro2025 } from "src/mocks/medicaoInicial/PeriodoLancamentoMedicaoInicialCEI/CEI/Dezembro2025/diasCalendario";
import { mockLogAlunosMatriculadosFaixaEtariaDiaCEIDezembro2025 } from "src/mocks/medicaoInicial/PeriodoLancamentoMedicaoInicialCEI/CEI/Dezembro2025/logAlunosMatriculadosFaixaEtariaDia";
import { mockLogQuantidadeDietasAutorizadasCEIDezembro2025 } from "src/mocks/medicaoInicial/PeriodoLancamentoMedicaoInicialCEI/CEI/Dezembro2025/logQuantidadeDietasAutorizadasCEI";
import { mockStateIntegralCEIDezembro2025 } from "src/mocks/medicaoInicial/PeriodoLancamentoMedicaoInicialCEI/CEI/Dezembro2025/stateINTEGRAL";
import { mockMeusDadosCEI } from "src/mocks/meusDados/escola/CEI";
import { PeriodoLancamentoMedicaoInicialCEIPage } from "src/pages/LancamentoMedicaoInicial/PeriodoLancamentoMedicaoInicialCEIPage";
import mock from "src/services/_mock";

const FAIXA = "e3030bd1-2e85-4676-87b3-96b4032370d4";
const CATEGORIA_ALIMENTACAO = 1;
const CATEGORIA_DIETA_A = 2;

const inputFrequencia = (dia, categoria = CATEGORIA_ALIMENTACAO) =>
  screen.getByTestId(
    `frequencia__faixa_${FAIXA}__dia_${dia}__categoria_${categoria}`,
  );

const montarStateMedicaoDividida = (nomeFantasia, inicio, fim) => ({
  ...mockStateIntegralCEIDezembro2025,
  solicitacaoMedicaoInicial: {
    ...mockStateIntegralCEIDezembro2025.solicitacaoMedicaoInicial,
    eh_medicao_dividida: true,
    terceirizada_responsavel: { uuid: "t-1", nome_fantasia: nomeFantasia },
    data_inicio_apontamento: inicio,
    data_fim_apontamento: fim,
  },
});

describe("Lançamento CEI - Medição dividida por transferência de lote - bloqueio de dias", () => {
  beforeEach(() => {
    mock.onGet("/dias-letivos/calendario/").reply(200, []);
    mock.onGet("/dias-suspensao-atividades/lista-dias/").reply(200, []);
    mock.onGet("/usuarios/meus-dados/").reply(200, mockMeusDadosCEI);
    mock.onGet("/faixas-etarias/").reply(200, mockFaixasEtarias);
    mock
      .onGet("/medicao-inicial/dias-sobremesa-doce/lista-dias/")
      .reply(200, []);
    mock
      .onGet("/escola-solicitacoes/inclusoes-autorizadas/")
      .reply(200, { results: [] });
    mock
      .onGet("/escola-solicitacoes/alteracoes-alimentacao-autorizadas/")
      .reply(200, { results: [] });
    mock
      .onGet("/escola-solicitacoes/suspensoes-autorizadas/")
      .reply(200, { results: [] });
    mock
      .onGet("/medicao-inicial/categorias-medicao/")
      .reply(200, mockCategoriasMedicao);
    mock
      .onGet("/dias-calendario/")
      .reply(200, mockDiasCalendarioCEIDezembro2025);
    mock
      .onGet("/log-alunos-matriculados-faixa-etaria-dia/")
      .reply(200, mockLogAlunosMatriculadosFaixaEtariaDiaCEIDezembro2025);
    mock
      .onGet("/log-quantidade-dietas-autorizadas-cei/")
      .reply(200, mockLogQuantidadeDietasAutorizadasCEIDezembro2025);
    mock.onGet("/medicao-inicial/valores-medicao/").reply(200, []);
    mock.onGet("/medicao-inicial/dias-para-corrigir/").reply(200, []);
    mock
      .onGet("/medicao-inicial/medicao/feriados-no-mes/")
      .reply(200, { results: ["25"] });

    Object.defineProperty(global, "localStorage", { value: localStorageMock });
    localStorage.setItem("nome_instituicao", `"CEI DIRET MONUMENTO"`);
    localStorage.setItem("tipo_perfil", TIPO_PERFIL.ESCOLA);
    localStorage.setItem("perfil", PERFIL.DIRETOR_UE);
    localStorage.setItem("modulo_gestao", MODULO_GESTAO.TERCEIRIZADA);

    window.history.pushState(
      {},
      "",
      `?uuid=${mockStateIntegralCEIDezembro2025.solicitacaoMedicaoInicial.uuid}`,
    );
  });

  const renderizar = async (state) => {
    await act(async () => {
      render(
        <MemoryRouter
          initialEntries={[{ pathname: "/", state }]}
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <MeusDadosContext.Provider
            value={{
              meusDados: mockMeusDadosCEI,
              setMeusDados: jest.fn(),
            }}
          >
            <PeriodoLancamentoMedicaoInicialCEIPage />
          </MeusDadosContext.Provider>
        </MemoryRouter>,
      );
    });
  };

  it("controle: em medição normal os dias 01 e 02 ficam liberados", async () => {
    await renderizar(mockStateIntegralCEIDezembro2025);

    expect(screen.getByTestId("input-mes-lancamento")).toHaveAttribute(
      "value",
      "Dezembro / 2025",
    );
    expect(inputFrequencia("01")).toBeEnabled();
    expect(inputFrequencia("02")).toBeEnabled();
  });

  it("Empresa Y (a partir de 03/12): bloqueia alimentação e dietas nos dias anteriores ao início", async () => {
    await renderizar(
      montarStateMedicaoDividida("EMPRESA Y", "03/12/2025", "31/12/2025"),
    );

    expect(screen.getByTestId("input-mes-lancamento")).toHaveAttribute(
      "value",
      "Dezembro / 2025 (EMPRESA Y)",
    );
    expect(inputFrequencia("01")).toBeDisabled();
    expect(inputFrequencia("02")).toBeDisabled();
    expect(inputFrequencia("01", CATEGORIA_DIETA_A)).toBeDisabled();
    expect(inputFrequencia("03")).toBeEnabled();

    const celulaObservacaoDia01 = screen.getByTestId(
      `div-botao-add-obs-01-${CATEGORIA_ALIMENTACAO}-observacoes`,
    );
    expect(celulaObservacaoDia01).toHaveClass("input-desabilitado");
    expect(celulaObservacaoDia01.querySelector("button")).toBeNull();
  });

  it("Empresa X (até 02/12): bloqueia os dias posteriores ao fim do contrato", async () => {
    await renderizar(
      montarStateMedicaoDividida("EMPRESA X", "01/12/2025", "02/12/2025"),
    );

    expect(screen.getByTestId("input-mes-lancamento")).toHaveAttribute(
      "value",
      "Dezembro / 2025 (EMPRESA X)",
    );
    expect(inputFrequencia("01")).toBeEnabled();
    expect(inputFrequencia("02")).toBeEnabled();
    expect(inputFrequencia("03")).toBeDisabled();
    expect(inputFrequencia("03", CATEGORIA_DIETA_A)).toBeDisabled();
  });

  it("Empresa Y: não envia valores dos dias fora do período ao salvar", async () => {
    let payloadEnviado = null;
    mock.onPost("/medicao-inicial/medicao/").reply((config) => {
      payloadEnviado = JSON.parse(config.data);
      return [201, { valores_medicao: [] }];
    });

    await renderizar(
      montarStateMedicaoDividida("EMPRESA Y", "03/12/2025", "31/12/2025"),
    );

    fireEvent.change(inputFrequencia("03"), { target: { value: "1" } });

    const botaoSalvar = screen
      .getByText("Salvar Lançamentos")
      .closest("button");
    await act(async () => {
      fireEvent.click(botaoSalvar);
    });

    expect(payloadEnviado).not.toBeNull();
    const dias = payloadEnviado.valores_medicao.map((valor) => valor.dia);
    expect(dias).toContain("03");
    expect(dias).not.toContain("01");
    expect(dias).not.toContain("02");
  });
});
