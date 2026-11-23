import "@testing-library/jest-dom";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import mock from "src/services/_mock";
import { PeriodoLancamentoEscolaAberta } from "..";

const solicitacao = {
  uuid: "1e1ca513-5b44-44e4-9c3b-ad5307613466",
  escola_uuid: "3c32be8e-f191-468d-a4e2-3dd8751e5e7a",
  mes: "10",
  ano: "2026",
};

const cadastro = {
  possui_cadastro: true,
  cadastro: {
    uuid: "0b5f0f48-0e3d-4d05-9f19-1f3e6d10b5f8",
    data_inicial: "01/10/2026",
    data_final: "31/10/2026",
    dias_semana: ["0", "2"],
    num_participantes: 50,
    tipos_alimentacao: [
      { uuid: "uuid-lanche-4h", nome: "Lanche 4h" },
      { uuid: "uuid-lanche", nome: "Lanche" },
    ],
  },
};

const renderComponente = () =>
  render(
    <MemoryRouter
      initialEntries={[
        {
          pathname:
            "/lancamento-inicial/lancamento-medicao-inicial/periodo-lancamento",
          search: `?uuid=${solicitacao.uuid}`,
          state: {
            grupo: "Escola Aberta",
            solicitacaoMedicaoInicial: solicitacao,
          },
        },
      ]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <PeriodoLancamentoEscolaAberta />
      <ToastContainer />
    </MemoryRouter>,
  );

const renderSomenteLeitura = () =>
  render(
    <MemoryRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <PeriodoLancamentoEscolaAberta solicitacao={solicitacao} somenteLeitura />
      <ToastContainer />
    </MemoryRouter>,
  );

const renderComRotas = () =>
  render(
    <MemoryRouter
      initialEntries={[
        { pathname: "/tela-anterior" },
        {
          pathname:
            "/lancamento-inicial/lancamento-medicao-inicial/periodo-lancamento",
          search: `?uuid=${solicitacao.uuid}`,
          state: {
            grupo: "Escola Aberta",
            solicitacaoMedicaoInicial: solicitacao,
          },
        },
      ]}
      initialIndex={1}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <Routes>
        <Route path="/tela-anterior" element={<div>Tela anterior</div>} />
        <Route
          path="/lancamento-inicial/lancamento-medicao-inicial/periodo-lancamento"
          element={<PeriodoLancamentoEscolaAberta />}
        />
      </Routes>
      <ToastContainer />
    </MemoryRouter>,
  );

const renderFluxoCorrecao = () =>
  render(
    <MemoryRouter
      initialEntries={[
        {
          pathname:
            "/lancamento-inicial/lancamento-medicao-inicial/periodo-lancamento",
          search: `?uuid=${solicitacao.uuid}`,
          state: {
            grupo: "Escola Aberta",
            solicitacaoMedicaoInicial: solicitacao,
            status_periodo: "MEDICAO_CORRECAO_SOLICITADA",
            status_solicitacao: "MEDICAO_CORRECAO_SOLICITADA",
            justificativa_periodo: "<p>Corrigir o lançamento do dia 05</p>",
          },
        },
      ]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <Routes>
        <Route
          path="/lancamento-inicial/lancamento-medicao-inicial/periodo-lancamento"
          element={<PeriodoLancamentoEscolaAberta />}
        />
        <Route
          path="/medicao-inicial/detalhamento-do-lancamento"
          element={<div>Detalhamento do Lançamento</div>}
        />
      </Routes>
      <ToastContainer />
    </MemoryRouter>,
  );

describe("PeriodoLancamentoEscolaAberta", () => {
  beforeEach(() => {
    mock.reset();
    mock.onGet("/escola-aberta/por-escola/").reply(200, cadastro);
    mock
      .onGet("/medicao-inicial/categorias-medicao/")
      .reply(200, [{ id: 1, uuid: "uuid-categoria", nome: "ALIMENTAÇÃO" }]);
    mock.onGet("/medicao-inicial/valores-medicao/").reply(200, []);
  });

  afterEach(() => {
    cleanup();
    mock.reset();
    jest.restoreAllMocks();
  });

  it("renderiza mês, período, semanas e tipos de alimentação do cadastro", async () => {
    renderComponente();

    expect(await screen.findByText("Participantes")).toBeInTheDocument();
    expect(screen.getByText("Lanche 4h")).toBeInTheDocument();
    expect(screen.getByText("Lanche")).toBeInTheDocument();
    expect(screen.getByText("Observações")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Outubro / 2026")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Escola Aberta")).toBeInTheDocument();
    expect(screen.getByText("Semana 1")).toBeInTheDocument();
    expect(screen.getByText("Semana 5")).toBeInTheDocument();
    expect(screen.getAllByDisplayValue("Mês anterior").length).toBeGreaterThan(
      0,
    );
  });

  it("renderiza em modo somente leitura, sem ações de edição", async () => {
    renderSomenteLeitura();
    await screen.findByText("Participantes");

    fireEvent.click(screen.getByText("Semana 2"));

    const inputLanche = await screen.findByTestId(
      "lanche__dia_05__categoria_1",
    );

    expect(inputLanche).toBeDisabled();
    expect(screen.queryByText("Salvar Lançamentos")).not.toBeInTheDocument();
    expect(screen.queryByText("Voltar")).not.toBeInTheDocument();
    expect(screen.queryByText("Mês do Lançamento")).not.toBeInTheDocument();
    expect(screen.queryByText("Período de Lançamento")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Legenda das Informações:"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByDisplayValue("Outubro / 2026"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(
        "Semanas do Período para Lançamento da Medição Inicial",
      ),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Participantes").closest(".card")).toBeNull();
  });

  it("exibe checkboxes no modo correção e notifica a seleção do dia", async () => {
    const onChangeDiaCorrecao = jest.fn();

    render(
      <MemoryRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <PeriodoLancamentoEscolaAberta
          solicitacao={solicitacao}
          somenteLeitura
          modoCorrecao
          onChangeDiaCorrecao={onChangeDiaCorrecao}
        />
        <ToastContainer />
      </MemoryRouter>,
    );

    await screen.findByText("Participantes");
    fireEvent.click(screen.getByText("Semana 2"));

    const checkbox = await screen.findByTestId("ckbox-escola-aberta-dia-05");
    fireEvent.click(checkbox);

    expect(onChangeDiaCorrecao).toHaveBeenCalledWith(
      {
        dia: "05",
        categoria_medicao_uuid: "uuid-categoria",
        uuids: [],
      },
      true,
    );
  });

  it("destaca em vermelho o dia selecionado para correção", async () => {
    render(
      <MemoryRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <PeriodoLancamentoEscolaAberta
          solicitacao={solicitacao}
          somenteLeitura
          modoCorrecao
          diasParaCorrecao={[{ dia: "05" }]}
        />
        <ToastContainer />
      </MemoryRouter>,
    );

    await screen.findByText("Participantes");
    fireEvent.click(screen.getByText("Semana 2"));

    const inputLanche = await screen.findByTestId(
      "lanche__dia_05__categoria_1",
    );

    expect(
      inputLanche.closest(".dia-selecionado-correcao"),
    ).toBeInTheDocument();
    expect(
      screen
        .getByTestId("ckbox-escola-aberta-dia-05")
        .closest(".dia-selecionado-correcao"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("observacao-escola-aberta-05")).not.toHaveClass(
      "dia-selecionado-correcao",
    );
  });

  it("não exibe a última atualização no modo somente leitura", async () => {
    mock.reset();
    mock.onGet("/escola-aberta/por-escola/").reply(200, cadastro);
    mock
      .onGet("/medicao-inicial/categorias-medicao/")
      .reply(200, [{ id: 1, uuid: "uuid-categoria", nome: "ALIMENTAÇÃO" }]);
    mock.onGet("/medicao-inicial/valores-medicao/").reply(200, [
      {
        nome_campo: "lanche",
        dia: "05",
        valor: "10",
        categoria_medicao: 1,
        medicao_uuid: "uuid-medicao",
        medicao_alterado_em: "11/11/2026, às 15:18:23",
      },
    ]);

    renderSomenteLeitura();
    await screen.findByText("Participantes");

    expect(
      screen.queryByText(
        "Lançamento do período Escola Aberta salvo em 11/11/2026, às 15:18:23",
      ),
    ).not.toBeInTheDocument();
  });

  it("habilita somente as datas previstas no cadastro de Escola Aberta", async () => {
    renderComponente();
    await screen.findByText("Participantes");

    fireEvent.click(screen.getByText("Semana 2"));

    const inputSegunda = await screen.findByTestId(
      "lanche__dia_05__categoria_1",
    );
    const inputTerca = screen.getByTestId("lanche__dia_06__categoria_1");

    expect(inputSegunda).not.toBeDisabled();
    expect(inputTerca).toBeDisabled();
    expect(screen.getAllByDisplayValue("50")).toHaveLength(2);
  });

  it("abre e fecha o modal de observação de uma data habilitada", async () => {
    renderComponente();
    await screen.findByText("Participantes");

    fireEvent.click(screen.getByText("Semana 2"));
    fireEvent.click(
      await screen.findByTestId("botao-observacao-escola-aberta-05"),
    );

    expect(await screen.findByText("Observação Diária")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("botao-voltar"));

    await waitFor(() => {
      expect(screen.queryByText("Observação Diária")).not.toBeInTheDocument();
    });
  });

  it("bloqueia Salvar Lançamentos quando o valor excede os participantes", async () => {
    renderComponente();
    await screen.findByText("Participantes");

    fireEvent.click(screen.getByText("Semana 2"));

    const inputLanche = await screen.findByTestId(
      "lanche__dia_05__categoria_1",
    );
    fireEvent.change(inputLanche, { target: { value: "51" } });

    await waitFor(() => {
      expect(inputLanche).toHaveClass("invalid-field");
    });

    expect(
      screen.getByText("Salvar Lançamentos").closest("button"),
    ).toBeDisabled();
    expect(screen.getByTestId("icone-tooltip-info")).toHaveClass(
      "icone-info-invalid",
    );
  });

  it("não permite trocar de semana quando há erro de preenchimento", async () => {
    renderComponente();
    await screen.findByText("Participantes");

    fireEvent.click(screen.getByText("Semana 2"));

    const inputLanche = await screen.findByTestId(
      "lanche__dia_05__categoria_1",
    );
    fireEvent.change(inputLanche, { target: { value: "51" } });

    await waitFor(() => {
      expect(inputLanche).toHaveClass("invalid-field");
    });

    fireEvent.click(screen.getByText("Semana 3"));

    expect(await screen.findByText("Aviso de Erro")).toBeInTheDocument();
    expect(screen.getByText("Semana 2").closest(".ant-tabs-tab")).toHaveClass(
      "ant-tabs-tab-active",
    );
  });

  it("envia os lançamentos da semana atual ao trocar de aba", async () => {
    let payloadSalvo;

    mock.onPost("/medicao-inicial/medicao/").reply((config) => {
      payloadSalvo = JSON.parse(config.data);
      return [201, { valores_medicao: [] }];
    });

    renderComponente();
    await screen.findByText("Participantes");

    fireEvent.click(screen.getByText("Semana 2"));

    const inputLanche = await screen.findByTestId(
      "lanche__dia_05__categoria_1",
    );
    fireEvent.change(inputLanche, { target: { value: "10" } });

    fireEvent.click(screen.getByText("Semana 3"));

    await waitFor(() => {
      expect(payloadSalvo).toBeTruthy();
    });

    expect(payloadSalvo.valores_medicao).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          dia: "05",
          valor: "10",
          nome_campo: "lanche",
        }),
        expect.objectContaining({
          dia: "07",
          valor: "50",
          nome_campo: "participantes",
        }),
      ]),
    );
    expect(screen.getByText("Semana 3").closest(".ant-tabs-tab")).toHaveClass(
      "ant-tabs-tab-active",
    );
  });

  it("salva automaticamente após 3 minutos quando há alterações", async () => {
    let payloadSalvo;

    mock.onPost("/medicao-inicial/medicao/").reply((config) => {
      payloadSalvo = JSON.parse(config.data);
      return [201, { valores_medicao: [] }];
    });

    const setIntervalSpy = jest.spyOn(global, "setInterval");

    renderComponente();
    await screen.findByText("Participantes");

    fireEvent.click(screen.getByText("Semana 2"));

    const inputLanche = await screen.findByTestId(
      "lanche__dia_05__categoria_1",
    );
    fireEvent.change(inputLanche, { target: { value: "10" } });

    const chamadasIntervalo = setIntervalSpy.mock.calls.filter(
      ([, intervalo]) => intervalo === 180000,
    );
    const callbackSalvamento =
      chamadasIntervalo[chamadasIntervalo.length - 1][0];

    await act(async () => {
      callbackSalvamento();
    });

    await waitFor(() => {
      expect(payloadSalvo).toBeTruthy();
    });

    expect(payloadSalvo.valores_medicao).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          dia: "05",
          valor: "10",
          nome_campo: "lanche",
        }),
      ]),
    );
  });

  it("exibe a data da última atualização após salvar", async () => {
    mock.onPost("/medicao-inicial/medicao/").reply(201, {
      valores_medicao: [
        {
          nome_campo: "lanche",
          medicao_alterado_em: "13/11/2026, às 15:30:00",
        },
      ],
    });

    renderComponente();
    await screen.findByText("Participantes");

    fireEvent.click(screen.getByText("Semana 2"));

    const inputLanche = await screen.findByTestId(
      "lanche__dia_05__categoria_1",
    );
    fireEvent.change(inputLanche, { target: { value: "10" } });
    fireEvent.click(screen.getByText("Salvar Lançamentos"));

    expect(
      await screen.findByText(
        "Lançamento do período Escola Aberta salvo em 13/11/2026, às 15:30:00",
      ),
    ).toBeInTheDocument();
  });

  it("carrega valores salvos e atualiza a medição existente", async () => {
    let payloadAtualizacao;

    mock.onGet("/medicao-inicial/valores-medicao/").reply(200, [
      {
        nome_campo: "lanche",
        dia: "05",
        valor: "10",
        categoria_medicao: 1,
        medicao_uuid: "uuid-medicao",
      },
    ]);
    mock.onPatch("/medicao-inicial/medicao/uuid-medicao/").reply((config) => {
      payloadAtualizacao = JSON.parse(config.data);
      return [200, { valores_medicao: [] }];
    });

    renderComponente();
    await screen.findByText("Participantes");

    fireEvent.click(screen.getByText("Semana 2"));

    const inputLanche = await screen.findByTestId(
      "lanche__dia_05__categoria_1",
    );

    expect(inputLanche).toHaveValue("10");

    fireEvent.change(inputLanche, { target: { value: "12" } });
    fireEvent.click(screen.getByText("Salvar Lançamentos"));

    await waitFor(() => {
      expect(payloadAtualizacao).toBeTruthy();
    });

    expect(payloadAtualizacao.valores_medicao).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          dia: "05",
          valor: "12",
          nome_campo: "lanche",
          tipo_alimentacao: "uuid-lanche",
        }),
      ]),
    );
  });

  it("envia remoção ao apagar um valor já salvo", async () => {
    let payloadAtualizacao;

    mock.onGet("/medicao-inicial/valores-medicao/").reply(200, [
      {
        nome_campo: "lanche",
        dia: "05",
        valor: "10",
        categoria_medicao: 1,
        medicao_uuid: "uuid-medicao",
      },
    ]);
    mock.onPatch("/medicao-inicial/medicao/uuid-medicao/").reply((config) => {
      payloadAtualizacao = JSON.parse(config.data);
      return [200, { valores_medicao: [] }];
    });

    renderComponente();
    await screen.findByText("Participantes");

    fireEvent.click(screen.getByText("Semana 2"));

    const inputLanche = await screen.findByTestId(
      "lanche__dia_05__categoria_1",
    );
    expect(inputLanche).toHaveValue("10");

    fireEvent.change(inputLanche, { target: { value: "" } });
    fireEvent.click(screen.getByText("Salvar Lançamentos"));

    await waitFor(() => {
      expect(payloadAtualizacao).toBeTruthy();
    });

    expect(payloadAtualizacao.valores_medicao).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          dia: "05",
          valor: "-1",
          nome_campo: "lanche",
          tipo_alimentacao: "uuid-lanche",
        }),
      ]),
    );
  });

  it("volta direto quando não há alterações não salvas", async () => {
    renderComRotas();
    await screen.findByText("Participantes");

    fireEvent.click(screen.getByText("Voltar"));

    expect(await screen.findByText("Tela anterior")).toBeInTheDocument();
  });

  it("pede confirmação ao voltar com alterações não salvas", async () => {
    renderComRotas();
    await screen.findByText("Participantes");

    fireEvent.click(screen.getByText("Semana 2"));

    const inputLanche = await screen.findByTestId(
      "lanche__dia_05__categoria_1",
    );
    fireEvent.change(inputLanche, { target: { value: "5" } });

    fireEvent.click(screen.getByText("Voltar"));

    expect(
      await screen.findByText(
        'Deseja realmente sair da página de lançamento em edição? Caso opte por "Sim", você poderá perder os dados inseridos!',
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("Sim"));

    expect(await screen.findByText("Tela anterior")).toBeInTheDocument();
  });

  it("fecha a confirmação e permanece na edição ao escolher Não", async () => {
    renderComRotas();
    await screen.findByText("Participantes");

    fireEvent.click(screen.getByText("Semana 2"));

    const inputLanche = await screen.findByTestId(
      "lanche__dia_05__categoria_1",
    );
    fireEvent.change(inputLanche, { target: { value: "5" } });

    fireEvent.click(screen.getByText("Voltar"));

    expect(
      await screen.findByText(
        'Deseja realmente sair da página de lançamento em edição? Caso opte por "Sim", você poderá perder os dados inseridos!',
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("Não"));

    await waitFor(() => {
      expect(
        screen.queryByText(
          'Deseja realmente sair da página de lançamento em edição? Caso opte por "Sim", você poderá perder os dados inseridos!',
        ),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByText("Semana 2")).toBeInTheDocument();
  });

  it("preenche participantes somente nas datas habilitadas e salva a semana", async () => {
    let payloadSalvo;

    mock.onPost("/medicao-inicial/medicao/").reply((config) => {
      payloadSalvo = JSON.parse(config.data);
      return [201, { valores_medicao: [] }];
    });

    renderComponente();
    await screen.findByText("Participantes");

    fireEvent.click(screen.getByText("Semana 2"));

    await waitFor(() => {
      expect(screen.getAllByDisplayValue("50")).toHaveLength(2);
    });

    fireEvent.click(screen.getByText("Salvar Lançamentos"));

    await waitFor(() => {
      expect(payloadSalvo).toBeTruthy();
    });

    expect(payloadSalvo.grupo).toBe("Escola Aberta");
    expect(payloadSalvo.solicitacao_medicao_inicial).toBe(solicitacao.uuid);
    expect(payloadSalvo.valores_medicao).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          dia: "05",
          valor: "50",
          nome_campo: "participantes",
          categoria_medicao: 1,
        }),
        expect.objectContaining({
          dia: "07",
          valor: "50",
          nome_campo: "participantes",
          categoria_medicao: 1,
        }),
      ]),
    );
  });

  it("no fluxo de correção, exibe o motivo e libera somente os dias retornados", async () => {
    mock
      .onGet("/medicao-inicial/dias-para-corrigir/")
      .reply(200, [
        { dia: "05", categoria_medicao: 1, medicao: "uuid-medicao" },
      ]);
    mock.onGet("/medicao-inicial/valores-medicao/").reply(200, [
      {
        nome_campo: "lanche",
        dia: "05",
        valor: "10",
        categoria_medicao: 1,
        medicao_uuid: "uuid-medicao",
      },
      {
        nome_campo: "lanche",
        dia: "07",
        valor: "8",
        categoria_medicao: 1,
        medicao_uuid: "uuid-medicao",
      },
    ]);

    renderFluxoCorrecao();
    await screen.findByText("Participantes");

    expect(
      screen.getByText("Correções solicitadas pela DRE:"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("Semana 2"));

    const inputDiaLiberado = await screen.findByTestId(
      "lanche__dia_05__categoria_1",
    );
    const inputDiaBloqueado = screen.getByTestId("lanche__dia_07__categoria_1");

    expect(inputDiaLiberado).not.toBeDisabled();
    expect(inputDiaBloqueado).toBeDisabled();
    expect(screen.getByText("Salvar Correções")).toBeInTheDocument();
    expect(screen.queryByText("Salvar Lançamentos")).not.toBeInTheDocument();
  });

  it("no fluxo de correção, exige preenchimento dos campos do dia liberado", async () => {
    mock
      .onGet("/medicao-inicial/dias-para-corrigir/")
      .reply(200, [
        { dia: "05", categoria_medicao: 1, medicao: "uuid-medicao" },
      ]);
    mock.onGet("/medicao-inicial/valores-medicao/").reply(200, []);

    renderFluxoCorrecao();
    await screen.findByText("Participantes");

    fireEvent.click(screen.getByText("Semana 2"));

    const botaoSalvar = screen.getByText("Salvar Correções").closest("button");

    await waitFor(() => {
      expect(botaoSalvar).toBeDisabled();
    });

    fireEvent.change(screen.getByTestId("lanche_4h__dia_05__categoria_1"), {
      target: { value: "0" },
    });

    await waitFor(() => {
      expect(botaoSalvar).toBeDisabled();
    });

    fireEvent.change(screen.getByTestId("lanche__dia_05__categoria_1"), {
      target: { value: "10" },
    });

    await waitFor(() => {
      expect(botaoSalvar).not.toBeDisabled();
    });
  });

  it("no fluxo de correção, confirma no modal e envia os valores corrigidos", async () => {
    let payloadCorrecao;

    mock
      .onGet("/medicao-inicial/dias-para-corrigir/")
      .reply(200, [
        { dia: "05", categoria_medicao: 1, medicao: "uuid-medicao" },
      ]);
    mock.onGet("/medicao-inicial/valores-medicao/").reply(200, [
      {
        nome_campo: "lanche",
        dia: "05",
        valor: "10",
        categoria_medicao: 1,
        medicao_uuid: "uuid-medicao",
      },
    ]);
    mock
      .onPatch("/medicao-inicial/medicao/uuid-medicao/escola-corrige-medicao/")
      .reply((config) => {
        payloadCorrecao = JSON.parse(config.data);
        return [200, { valores_medicao: [] }];
      });

    renderFluxoCorrecao();
    await screen.findByText("Participantes");

    fireEvent.click(screen.getByText("Semana 2"));

    const inputLanche = await screen.findByTestId(
      "lanche__dia_05__categoria_1",
    );
    fireEvent.change(inputLanche, { target: { value: "12" } });
    fireEvent.change(screen.getByTestId("lanche_4h__dia_05__categoria_1"), {
      target: { value: "0" },
    });

    fireEvent.click(screen.getByText("Salvar Correções"));

    expect(
      await screen.findByText(
        "Deseja salvar as correções realizadas no Período Escola Aberta?",
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("Sim"));

    await waitFor(() => {
      expect(payloadCorrecao).toBeTruthy();
    });

    expect(payloadCorrecao).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          dia: "05",
          valor: "12",
          nome_campo: "lanche",
          categoria_medicao: 1,
          tipo_alimentacao: "uuid-lanche",
        }),
      ]),
    );
    expect(
      payloadCorrecao.find((valor) => valor.nome_campo === "participantes"),
    ).toBeUndefined();
    expect(
      payloadCorrecao.find(
        (valor) => valor.nome_campo === "observacoes" && valor.valor === "-1",
      ),
    ).toBeUndefined();

    expect(
      await screen.findByText("Detalhamento do Lançamento"),
    ).toBeInTheDocument();
  });

  it("no fluxo de correção, usa a medição dos dias liberados quando não há valores salvos", async () => {
    let payloadCorrecao;

    mock
      .onGet("/medicao-inicial/dias-para-corrigir/")
      .reply(200, [
        { dia: "05", categoria_medicao: 1, medicao: "uuid-medicao" },
      ]);
    mock.onGet("/medicao-inicial/valores-medicao/").reply(200, []);
    mock
      .onPatch("/medicao-inicial/medicao/uuid-medicao/escola-corrige-medicao/")
      .reply((config) => {
        payloadCorrecao = JSON.parse(config.data);
        return [200, { valores_medicao: [] }];
      });

    renderFluxoCorrecao();
    await screen.findByText("Participantes");

    fireEvent.click(screen.getByText("Semana 2"));

    const inputLanche = await screen.findByTestId(
      "lanche__dia_05__categoria_1",
    );
    fireEvent.change(inputLanche, { target: { value: "7" } });
    fireEvent.change(screen.getByTestId("lanche_4h__dia_05__categoria_1"), {
      target: { value: "0" },
    });

    fireEvent.click(screen.getByText("Salvar Correções"));
    fireEvent.click(await screen.findByText("Sim"));

    await waitFor(() => {
      expect(payloadCorrecao).toBeTruthy();
    });

    expect(payloadCorrecao).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          dia: "05",
          valor: "7",
          nome_campo: "lanche",
          categoria_medicao: 1,
        }),
      ]),
    );
  });
});
