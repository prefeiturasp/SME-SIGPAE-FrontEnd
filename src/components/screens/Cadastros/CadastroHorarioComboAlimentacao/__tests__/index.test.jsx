import React from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import CadastroHorarioComboAlimentacao from "..";
import { todosOsCamposValidos } from "../helpers/helper";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import {
  obterHistoricoHorariosAlimentacao,
  salvarHorariosAlimentacao,
} from "src/services/cadastroTipoAlimentacao.service";

jest.mock("redux-form", () => {
  const React = require("react");

  return {
    reduxForm: () => (Componente) => (props) =>
      React.createElement(Componente, {
        ...props,
        handleSubmit: (funcao) => (evento) => {
          evento.preventDefault();
          return funcao();
        },
      }),
    Field: ({ name, placeholder, onChange, disabled, horaAtual }) =>
      React.createElement(
        "button",
        {
          type: "button",
          "data-testid": name,
          "data-horario": horaAtual,
          disabled,
          onClick: () =>
            onChange({
              format: () =>
                placeholder === "Hora Inicial" ? "08:00" : "10:00",
            }),
        },
        placeholder,
      ),
  };
});

jest.mock("src/components/Shareable/Botao", () => {
  const React = require("react");

  return function Botao({ texto, disabled, type, onClick }) {
    return React.createElement(
      "button",
      {
        type,
        disabled,
        onClick,
      },
      texto,
    );
  };
});

jest.mock("src/components/Shareable/Toast/dialogs", () => ({
  toastError: jest.fn(),
  toastSuccess: jest.fn(),
}));

jest.mock("src/services/cadastroTipoAlimentacao.service", () => ({
  obterHistoricoHorariosAlimentacao: jest.fn(),
  salvarHorariosAlimentacao: jest.fn(),
}));

jest.mock("../helpers/helper", () => ({
  todosOsCamposValidos: jest.fn(),
}));

jest.mock("src/helpers/utilities", () => ({
  getError: jest.fn(() => "Erro de validação"),
}));

const UUID_PERIODO = "123e4567-e89b-42d3-a456-426614174001";
const UUID_ESCOLA = "123e4567-e89b-42d3-a456-426614174002";
const UUID_ALIMENTACAO = "123e4567-e89b-42d3-a456-426614174003";
const UUID_HORARIO = "123e4567-e89b-42d3-a456-426614174004";
const UUID_NOVO_HORARIO = "123e4567-e89b-42d3-a456-426614174005";
const UUID_ALIMENTACAO_ESPECIAL = "123e4567-e89b-42d3-a456-426614174006";
const UUID_LANCHE_4H = "123e4567-e89b-42d3-a456-426614174007";
const UUID_PERIODO_TARDE = "123e4567-e89b-42d3-a456-426614174008";
const UUID_HORARIO_TARDE = "123e4567-e89b-42d3-a456-426614174009";

const criarHorario = (dados = {}) => ({
  uuid: null,
  identificador: UUID_ALIMENTACAO,
  tipo_alimentacao: UUID_ALIMENTACAO,
  alimentacao_lancamento_especial: null,
  periodo_escolar: UUID_PERIODO,
  escola: UUID_ESCOLA,
  hora_inicial: "07:00",
  hora_final: "09:00",
  label: "Lanche",
  eh_lancamento_especial: false,
  ...dados,
});

const criarVinculo = (horarios = [criarHorario()]) => ({
  periodo_escolar: {
    uuid: UUID_PERIODO,
    nome: "MANHA",
  },
  quantidade_alunos: {
    quantidade_alunos_anterior: 30,
    quantidade_alunos_atual: 35,
  },
  horarios_alimentacao: horarios,
});

const criarHorarioSalvo = (dados = {}) => {
  const horario = criarHorario(dados);

  return {
    uuid: horario.uuid || UUID_NOVO_HORARIO,
    escola: { uuid: UUID_ESCOLA },
    periodo_escolar: {
      uuid: horario.periodo_escolar,
      nome: horario.periodo_escolar === UUID_PERIODO_TARDE ? "TARDE" : "MANHA",
    },
    tipo_alimentacao: horario.tipo_alimentacao
      ? { uuid: horario.tipo_alimentacao, nome: horario.label }
      : null,
    alimentacao_lancamento_especial: horario.alimentacao_lancamento_especial
      ? {
          uuid: horario.alimentacao_lancamento_especial,
          nome: "2ª Refeição 1ª oferta",
          name: "2_refeicao_1_oferta",
        }
      : null,
    hora_inicial: horario.hora_inicial + ":00",
    hora_final: horario.hora_final + ":00",
  };
};

const criarRegistroHistorico = (dados = {}) => ({
  uuid: "123e4567-e89b-42d3-a456-426614174010",
  tipo_acao: "PRIMEIRO_CADASTRO",
  tipo_acao_descricao: "Primeiro cadastro",
  nome_escola: "EMEF ESCOLA DE TESTE",
  nome_responsavel: "Maria da Silva",
  perfil_responsavel: "DIRETOR_UE",
  registro_funcional_responsavel: "1234567",
  data_acao: "07/12/2026 09:30",
  ...dados,
});

const renderizarComVinculos = (vinculos = [criarVinculo()]) => {
  const propriedades = {
    vinculosDeHorarios: [],
    meusDados: {},
    naoPermitido: false,
    erroConsultaPermissoes: false,
  };

  const resultado = render(
    <CadastroHorarioComboAlimentacao {...propriedades} />,
  );

  resultado.rerender(
    <CadastroHorarioComboAlimentacao
      {...propriedades}
      vinculosDeHorarios={vinculos}
    />,
  );

  return resultado;
};

const clicarSalvar = () => {
  fireEvent.click(
    screen.getByRole("button", {
      name: "Salvar",
    }),
  );
};

const confirmarSalvamento = async () => {
  clicarSalvar();
  const modal = await screen.findByRole("dialog");
  fireEvent.click(within(modal).getByRole("button", { name: "Sim" }));
};

describe("CadastroHorarioComboAlimentacao", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    todosOsCamposValidos.mockReturnValue(true);
    obterHistoricoHorariosAlimentacao.mockReset();
    obterHistoricoHorariosAlimentacao.mockResolvedValue({
      status: 200,
      data: { results: [] },
    });
    salvarHorariosAlimentacao.mockReset();
    salvarHorariosAlimentacao.mockResolvedValue({
      status: 200,
      data: [criarHorarioSalvo()],
    });
  });

  it("deve exibir mensagem de carregamento inicialmente", () => {
    render(
      <CadastroHorarioComboAlimentacao
        vinculosDeHorarios={[]}
        naoPermitido={false}
        erroConsultaPermissoes={false}
      />,
    );

    expect(screen.getByText("Carregando...")).toBeInTheDocument();
  });

  it("deve exibir mensagem quando o usuário não possui permissão", () => {
    render(
      <CadastroHorarioComboAlimentacao
        vinculosDeHorarios={[]}
        naoPermitido
        erroConsultaPermissoes={false}
      />,
    );

    expect(screen.getByText("Voce não tem permissão")).toBeInTheDocument();
  });

  it("deve exibir erro quando a consulta de permissões falhar", () => {
    render(
      <CadastroHorarioComboAlimentacao
        vinculosDeHorarios={[]}
        naoPermitido={false}
        erroConsultaPermissoes
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível consultar as permissões de alimentação da escola.",
    );
  });

  it("deve informar quando não existem períodos disponíveis", () => {
    renderizarComVinculos([]);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Não há períodos disponíveis para cadastrar os horários de alimentação",
    );
  });

  it("deve renderizar o período, a quantidade de alunos e os horários", () => {
    renderizarComVinculos();

    expect(screen.getByText("MANHA")).toBeInTheDocument();
    expect(screen.getByText("30")).toBeInTheDocument();
    expect(screen.getByText("Lanche")).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Hora Inicial" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Hora Término" }),
    ).toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
  });

  it("deve utilizar a quantidade atual quando a anterior não existir", () => {
    const vinculo = criarVinculo();

    vinculo.quantidade_alunos.quantidade_alunos_anterior = null;

    renderizarComVinculos([vinculo]);

    expect(screen.getByText("35")).toBeInTheDocument();
  });

  it("deve desabilitar o botão quando os horários forem inválidos", () => {
    todosOsCamposValidos.mockReturnValue(false);

    renderizarComVinculos();

    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();

    expect(salvarHorariosAlimentacao).not.toHaveBeenCalled();
  });

  it("deve abrir a confirmação sem enviar os horários", async () => {
    renderizarComVinculos();

    clicarSalvar();

    const modal = await screen.findByRole("dialog");
    expect(within(modal).getByText("Salvar")).toBeInTheDocument();
    expect(
      within(modal).getByText(
        "Deseja Salvar as informações de Horário de Fornecimento de Alimentação?",
      ),
    ).toBeInTheDocument();
    expect(within(modal).getByRole("button", { name: "Não" })).toBeEnabled();
    expect(within(modal).getByRole("button", { name: "Sim" })).toBeEnabled();
    expect(salvarHorariosAlimentacao).not.toHaveBeenCalled();
  });

  it.each(["Não", "Close"])(
    "deve cancelar pelo botão %s sem perder os horários preenchidos",
    async (botao) => {
      renderizarComVinculos();
      fireEvent.click(screen.getByRole("button", { name: "Hora Inicial" }));
      fireEvent.click(screen.getByRole("button", { name: "Hora Término" }));

      clicarSalvar();
      const modal = await screen.findByRole("dialog");
      fireEvent.click(within(modal).getByRole("button", { name: botao }));

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(
        screen.getByRole("button", { name: "Hora Inicial" }),
      ).toHaveAttribute("data-horario", "08:00");
      expect(
        screen.getByRole("button", { name: "Hora Término" }),
      ).toHaveAttribute("data-horario", "10:00");
      expect(salvarHorariosAlimentacao).not.toHaveBeenCalled();
    },
  );

  it("deve enviar os horários alterados somente após a confirmação", async () => {
    salvarHorariosAlimentacao.mockResolvedValue({
      status: 200,
      data: [criarHorarioSalvo({ hora_inicial: "08:00", hora_final: "10:00" })],
    });
    renderizarComVinculos();
    fireEvent.click(screen.getByRole("button", { name: "Hora Inicial" }));
    fireEvent.click(screen.getByRole("button", { name: "Hora Término" }));

    await confirmarSalvamento();

    await waitFor(() => {
      expect(salvarHorariosAlimentacao).toHaveBeenCalledWith([
        {
          tipo_alimentacao: UUID_ALIMENTACAO,
          alimentacao_lancamento_especial: null,
          periodo_escolar: UUID_PERIODO,
          hora_inicial: "08:00",
          hora_final: "10:00",
        },
      ]);
    });
  });

  it("deve salvar horários de períodos diferentes em uma única chamada", async () => {
    const horarioTarde = criarHorario({
      periodo_escolar: UUID_PERIODO_TARDE,
      hora_inicial: "12:00",
      hora_final: "13:00",
    });
    const vinculoTarde = {
      ...criarVinculo([horarioTarde]),
      periodo_escolar: { uuid: UUID_PERIODO_TARDE, nome: "TARDE" },
    };
    salvarHorariosAlimentacao.mockResolvedValue({
      status: 200,
      data: [
        criarHorarioSalvo(),
        criarHorarioSalvo({ ...horarioTarde, uuid: UUID_HORARIO_TARDE }),
      ],
    });
    renderizarComVinculos([criarVinculo(), vinculoTarde]);

    await confirmarSalvamento();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Histórico" })).toBeEnabled();
      expect(
        screen.queryByRole("button", { name: "Salvar" }),
      ).not.toBeInTheDocument();
    });
    expect(salvarHorariosAlimentacao).toHaveBeenCalledTimes(1);
    expect(salvarHorariosAlimentacao).toHaveBeenCalledWith([
      {
        periodo_escolar: UUID_PERIODO,
        tipo_alimentacao: UUID_ALIMENTACAO,
        alimentacao_lancamento_especial: null,
        hora_inicial: "07:00",
        hora_final: "09:00",
      },
      {
        periodo_escolar: UUID_PERIODO_TARDE,
        tipo_alimentacao: UUID_ALIMENTACAO,
        alimentacao_lancamento_especial: null,
        hora_inicial: "12:00",
        hora_final: "13:00",
      },
    ]);
    expect(toastSuccess).toHaveBeenCalledWith(
      "Histórico de Alimentação salvo com sucesso!",
    );
    screen.getAllByRole("button", { name: "Hora Inicial" }).forEach((campo) => {
      expect(campo).toBeDisabled();
    });
    expect(screen.getAllByRole("button", { name: "Editar" })).toHaveLength(2);
  });

  it("mantém horários bloqueados e permite editar", () => {
    renderizarComVinculos([
      criarVinculo([criarHorario({ uuid: UUID_HORARIO })]),
    ]);

    expect(screen.getByRole("button", { name: "Hora Inicial" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Hora Término" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Histórico" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Editar" })).toBeEnabled();
    expect(
      screen.queryByRole("button", { name: "Salvar" }),
    ).not.toBeInTheDocument();
    expect(salvarHorariosAlimentacao).not.toHaveBeenCalled();
  });

  it("consulta o histórico e abre a modal com os registros", async () => {
    const primeiroCadastro = criarRegistroHistorico();
    const ultimaAlteracao = criarRegistroHistorico({
      uuid: "123e4567-e89b-42d3-a456-426614174011",
      tipo_acao: "ULTIMA_ALTERACAO",
      tipo_acao_descricao: "Última alteração",
      data_acao: "07/12/2026 10:45",
    });
    obterHistoricoHorariosAlimentacao.mockResolvedValue({
      status: 200,
      data: { results: [primeiroCadastro, ultimaAlteracao] },
    });
    renderizarComVinculos([
      criarVinculo([criarHorario({ uuid: UUID_HORARIO })]),
    ]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(obterHistoricoHorariosAlimentacao).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Histórico" }));

    const modal = await screen.findByRole("dialog", { name: "Histórico" });
    expect(obterHistoricoHorariosAlimentacao).toHaveBeenCalledTimes(1);
    expect(obterHistoricoHorariosAlimentacao).toHaveBeenCalledWith();
    expect(
      within(modal).getByRole("heading", { name: "Usuário" }),
    ).toBeInTheDocument();
    expect(
      within(modal).getByRole("heading", { name: "Ações" }),
    ).toBeInTheDocument();
    const cadastro = within(modal).getByRole("button", {
      name: /Primeiro cadastro/,
    });
    const alteracao = within(modal).getByRole("button", {
      name: /Última alteração/,
    });
    expect(cadastro).toHaveTextContent(primeiroCadastro.nome_escola);
    expect(cadastro).toHaveTextContent("07/12/2026");
    expect(cadastro).toHaveTextContent("09:30");
    expect(alteracao).toHaveTextContent(ultimaAlteracao.nome_escola);
    expect(alteracao).toHaveTextContent("10:45");
    expect(salvarHorariosAlimentacao).not.toHaveBeenCalled();
    expect(toastError).not.toHaveBeenCalled();
  });

  it("mostra os detalhes do registro selecionado no histórico", async () => {
    const primeiroCadastro = criarRegistroHistorico();
    const ultimaAlteracao = criarRegistroHistorico({
      uuid: "123e4567-e89b-42d3-a456-426614174011",
      tipo_acao: "ULTIMA_ALTERACAO",
      tipo_acao_descricao: "Última alteração",
      nome_responsavel: "João Santos",
      registro_funcional_responsavel: "7654321",
      data_acao: "07/12/2026 10:45",
    });
    obterHistoricoHorariosAlimentacao.mockResolvedValue({
      status: 200,
      data: { results: [primeiroCadastro, ultimaAlteracao] },
    });
    renderizarComVinculos([
      criarVinculo([criarHorario({ uuid: UUID_HORARIO })]),
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Histórico" }));
    const modal = await screen.findByRole("dialog", { name: "Histórico" });
    const cadastro = within(modal).getByRole("button", {
      name: /Primeiro cadastro/,
    });
    const alteracao = within(modal).getByRole("button", {
      name: /Última alteração/,
    });

    await waitFor(() => {
      expect(cadastro).toHaveAttribute("aria-pressed", "true");
    });
    expect(
      within(modal).getByRole("heading", { name: "Primeiro cadastro" }),
    ).toBeInTheDocument();
    expect(within(modal).getByText(/Maria da Silva/)).toBeInTheDocument();
    expect(within(modal).getByText("1234567")).toBeInTheDocument();

    fireEvent.click(alteracao);

    expect(alteracao).toHaveAttribute("aria-pressed", "true");
    expect(cadastro).toHaveAttribute("aria-pressed", "false");
    expect(
      within(modal).getByRole("heading", { name: "Última alteração" }),
    ).toBeInTheDocument();
    expect(within(modal).getByText(/João Santos/)).toBeInTheDocument();
    expect(within(modal).getByText("7654321")).toBeInTheDocument();
    expect(within(modal).queryByText(/Maria da Silva/)).not.toBeInTheDocument();

    fireEvent.click(cadastro);

    expect(cadastro).toHaveAttribute("aria-pressed", "true");
    expect(alteracao).toHaveAttribute("aria-pressed", "false");
    expect(
      within(modal).getByRole("heading", { name: "Primeiro cadastro" }),
    ).toBeInTheDocument();
    expect(within(modal).getByText(/Maria da Silva/)).toBeInTheDocument();
    expect(within(modal).queryByText(/João Santos/)).not.toBeInTheDocument();
    expect(
      within(modal).getAllByRole("button", {
        name: /Primeiro cadastro|Última alteração/,
      }),
    ).toEqual([cadastro, alteracao]);
    expect(obterHistoricoHorariosAlimentacao).toHaveBeenCalledTimes(1);
  });

  it("exibe os dados do responsável no histórico", async () => {
    const registro = criarRegistroHistorico();
    obterHistoricoHorariosAlimentacao.mockResolvedValue({
      status: 200,
      data: { results: [registro] },
    });
    renderizarComVinculos([
      criarVinculo([criarHorario({ uuid: UUID_HORARIO })]),
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Histórico" }));

    const modal = await screen.findByRole("dialog", { name: "Histórico" });
    const acoes = within(
      within(modal).getByRole("heading", { name: "Ações" }).closest("section"),
    );
    const responsavel = await acoes.findByText(registro.nome_responsavel);
    const rf = acoes.getByText(registro.registro_funcional_responsavel);
    expect(acoes.getByText(registro.nome_escola)).toBeInTheDocument();
    expect(acoes.getByText(registro.perfil_responsavel)).toBeInTheDocument();
    expect(
      acoes.getByRole("heading", { name: "Primeiro cadastro" }),
    ).toBeInTheDocument();
    expect(responsavel.compareDocumentPosition(rf)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );

    const cabecalho = within(
      acoes.getByText(registro.nome_escola).closest("header"),
    );
    expect(cabecalho.getByText("07/12/2026")).toBeInTheDocument();
    expect(cabecalho.getByText("09:30")).toBeInTheDocument();
    expect(acoes.getByText("Data:").closest("p")).toHaveTextContent(
      "Data: 07/12/2026",
    );
    expect(toastError).not.toHaveBeenCalled();
  });

  it("informa os dados ausentes no histórico antigo", async () => {
    const registro = criarRegistroHistorico({
      nome_responsavel: "",
      perfil_responsavel: "",
      registro_funcional_responsavel: "",
      data_acao: null,
    });
    obterHistoricoHorariosAlimentacao.mockResolvedValue({
      status: 200,
      data: { results: [registro] },
    });
    renderizarComVinculos([
      criarVinculo([criarHorario({ uuid: UUID_HORARIO })]),
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Histórico" }));

    const modal = await screen.findByRole("dialog", { name: "Histórico" });
    const cadastro = within(modal).getByRole("button", {
      name: /Primeiro cadastro/,
    });
    expect(cadastro).toHaveTextContent(registro.nome_escola);
    expect(cadastro).toHaveTextContent("Não informada");
    const acoes = within(
      within(modal).getByRole("heading", { name: "Ações" }).closest("section"),
    );
    await waitFor(() => {
      expect(acoes.getByText("Responsável:").closest("p")).toHaveTextContent(
        "Responsável: Não informado",
      );
    });
    expect(acoes.getByText("RF:").closest("p")).toHaveTextContent(
      "RF: Não informado",
    );
    expect(acoes.getByText("Perfil:").closest("p")).toHaveTextContent(
      "Perfil: Não informado",
    );
    expect(acoes.getByText("Data:").closest("p")).toHaveTextContent(
      "Data: Não informada",
    );
    expect(acoes.getByText(registro.nome_escola)).toBeInTheDocument();
    expect(toastError).not.toHaveBeenCalled();
  });

  it("informa quando o histórico está vazio", async () => {
    obterHistoricoHorariosAlimentacao.mockResolvedValue({
      status: 200,
      data: { results: [] },
    });
    renderizarComVinculos([
      criarVinculo([criarHorario({ uuid: UUID_HORARIO })]),
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Histórico" }));

    const modal = await screen.findByRole("dialog", { name: "Histórico" });
    expect(within(modal).getByRole("status")).toHaveTextContent(
      "Não há informações de histórico disponíveis para estes horários.",
    );
    expect(
      within(modal).queryByRole("button", { name: /Primeiro cadastro/ }),
    ).not.toBeInTheDocument();
    expect(
      within(modal).queryByRole("button", { name: /Última alteração/ }),
    ).not.toBeInTheDocument();
    expect(within(modal).getByRole("button", { name: "Fechar" })).toBeEnabled();
    expect(obterHistoricoHorariosAlimentacao).toHaveBeenCalledTimes(1);
    expect(toastError).not.toHaveBeenCalled();
    expect(salvarHorariosAlimentacao).not.toHaveBeenCalled();
  });

  it("permite tentar novamente quando a consulta do histórico falha", async () => {
    const registro = criarRegistroHistorico();
    obterHistoricoHorariosAlimentacao.mockRejectedValueOnce(
      new Error("Erro de conexão"),
    );
    obterHistoricoHorariosAlimentacao.mockResolvedValueOnce({
      status: 200,
      data: { results: [registro] },
    });
    renderizarComVinculos([
      criarVinculo([criarHorario({ uuid: UUID_HORARIO })]),
    ]);
    const historico = screen.getByRole("button", { name: "Histórico" });

    fireEvent.click(historico);

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith(
        "Não foi possível carregar o histórico. Tente novamente.",
      );
      expect(historico).toBeEnabled();
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(obterHistoricoHorariosAlimentacao).toHaveBeenCalledTimes(1);

    fireEvent.click(historico);

    const modal = await screen.findByRole("dialog", { name: "Histórico" });
    expect(
      within(modal).getByRole("button", { name: /Primeiro cadastro/ }),
    ).toHaveTextContent(registro.nome_escola);
    expect(obterHistoricoHorariosAlimentacao).toHaveBeenCalledTimes(2);
    expect(toastError).toHaveBeenCalledTimes(1);
    expect(salvarHorariosAlimentacao).not.toHaveBeenCalled();
  });

  it("libera os horários após confirmar a edição", async () => {
    renderizarComVinculos([
      criarVinculo([criarHorario({ uuid: UUID_HORARIO })]),
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Editar" }));

    const modal = await screen.findByRole("dialog");
    expect(
      within(modal).getByText("Editar Horário de Fornecimento de Alimentação"),
    ).toBeInTheDocument();
    expect(
      within(modal).getByText("Deseja continuar com a edição?"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hora Inicial" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Hora Término" })).toBeDisabled();
    expect(salvarHorariosAlimentacao).not.toHaveBeenCalled();

    fireEvent.click(within(modal).getByRole("button", { name: "Sim" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Hora Inicial" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Hora Término" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Editar" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Histórico" })).toBeEnabled();
    expect(salvarHorariosAlimentacao).not.toHaveBeenCalled();
  });

  it.each(["Não", "Close"])(
    "restaura os horários ao cancelar pelo botão %s",
    async (botao) => {
      renderizarComVinculos([
        criarVinculo([criarHorario({ uuid: UUID_HORARIO })]),
      ]);
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      const modalEdicao = await screen.findByRole("dialog");
      fireEvent.click(within(modalEdicao).getByRole("button", { name: "Sim" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole("button", { name: "Hora Inicial" }));
      fireEvent.click(screen.getByRole("button", { name: "Hora Término" }));
      expect(
        screen.getByRole("button", { name: "Hora Inicial" }),
      ).toHaveAttribute("data-horario", "08:00");
      expect(
        screen.getByRole("button", { name: "Hora Término" }),
      ).toHaveAttribute("data-horario", "10:00");

      clicarSalvar();
      const modalSalvar = await screen.findByRole("dialog");
      fireEvent.click(within(modalSalvar).getByRole("button", { name: botao }));

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      const horaInicial = screen.getByRole("button", { name: "Hora Inicial" });
      const horaFinal = screen.getByRole("button", { name: "Hora Término" });
      expect(horaInicial).toHaveAttribute("data-horario", "07:00");
      expect(horaFinal).toHaveAttribute("data-horario", "09:00");
      expect(horaInicial).toBeDisabled();
      expect(horaFinal).toBeDisabled();
      expect(screen.getByRole("button", { name: "Editar" })).toBeEnabled();
      expect(screen.getByRole("button", { name: "Histórico" })).toBeEnabled();
      expect(
        screen.queryByRole("button", { name: "Salvar" }),
      ).not.toBeInTheDocument();
      expect(salvarHorariosAlimentacao).not.toHaveBeenCalled();
    },
  );

  it("salva os horários editados após confirmar", async () => {
    salvarHorariosAlimentacao.mockResolvedValue({
      status: 200,
      data: [
        criarHorarioSalvo({
          uuid: UUID_HORARIO,
          hora_inicial: "08:00",
          hora_final: "10:00",
        }),
      ],
    });
    renderizarComVinculos([
      criarVinculo([criarHorario({ uuid: UUID_HORARIO })]),
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    const modalEdicao = await screen.findByRole("dialog");
    fireEvent.click(within(modalEdicao).getByRole("button", { name: "Sim" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Hora Inicial" }));
    fireEvent.click(screen.getByRole("button", { name: "Hora Término" }));
    clicarSalvar();
    const modalSalvar = await screen.findByRole("dialog");
    expect(salvarHorariosAlimentacao).not.toHaveBeenCalled();

    fireEvent.click(within(modalSalvar).getByRole("button", { name: "Sim" }));

    await waitFor(() => {
      expect(toastSuccess).toHaveBeenCalledWith(
        "Histórico de Alimentação alterado com sucesso!",
      );
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(salvarHorariosAlimentacao).toHaveBeenCalledTimes(1);
    expect(salvarHorariosAlimentacao).toHaveBeenCalledWith([
      {
        periodo_escolar: UUID_PERIODO,
        tipo_alimentacao: UUID_ALIMENTACAO,
        alimentacao_lancamento_especial: null,
        hora_inicial: "08:00",
        hora_final: "10:00",
      },
    ]);
    const horaInicial = screen.getByRole("button", { name: "Hora Inicial" });
    const horaFinal = screen.getByRole("button", { name: "Hora Término" });
    expect(horaInicial).toHaveAttribute("data-horario", "08:00:00");
    expect(horaFinal).toHaveAttribute("data-horario", "10:00:00");
    expect(horaInicial).toBeDisabled();
    expect(horaFinal).toBeDisabled();
    expect(screen.getByRole("button", { name: "Editar" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Histórico" })).toBeEnabled();
    expect(
      screen.queryByRole("button", { name: "Salvar" }),
    ).not.toBeInTheDocument();
    expect(toastError).not.toHaveBeenCalled();
  });

  it("libera somente o período selecionado", async () => {
    const horarioTarde = criarHorario({
      uuid: UUID_HORARIO_TARDE,
      periodo_escolar: UUID_PERIODO_TARDE,
      hora_inicial: "12:00",
      hora_final: "13:00",
    });
    const vinculoTarde = {
      ...criarVinculo([horarioTarde]),
      periodo_escolar: { uuid: UUID_PERIODO_TARDE, nome: "TARDE" },
    };
    renderizarComVinculos([
      criarVinculo([criarHorario({ uuid: UUID_HORARIO })]),
      vinculoTarde,
    ]);
    const cartaoManha = within(
      screen.getByRole("heading", { name: "MANHA" }).closest("article"),
    );
    const cartaoTarde = within(
      screen.getByRole("heading", { name: "TARDE" }).closest("article"),
    );

    fireEvent.click(cartaoManha.getByRole("button", { name: "Editar" }));
    const modal = await screen.findByRole("dialog");
    fireEvent.click(within(modal).getByRole("button", { name: "Sim" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    const inicioManha = cartaoManha.getByRole("button", {
      name: "Hora Inicial",
    });
    expect(inicioManha).toBeEnabled();
    expect(
      cartaoManha.getByRole("button", { name: "Hora Término" }),
    ).toBeEnabled();
    expect(cartaoManha.getByRole("button", { name: "Editar" })).toBeDisabled();
    fireEvent.click(inicioManha);
    expect(inicioManha).toHaveAttribute("data-horario", "08:00");

    const inicioTarde = cartaoTarde.getByRole("button", {
      name: "Hora Inicial",
    });
    const fimTarde = cartaoTarde.getByRole("button", { name: "Hora Término" });
    expect(inicioTarde).toBeDisabled();
    expect(fimTarde).toBeDisabled();
    expect(inicioTarde).toHaveAttribute("data-horario", "12:00");
    expect(fimTarde).toHaveAttribute("data-horario", "13:00");
    expect(cartaoTarde.getByRole("button", { name: "Editar" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
    expect(salvarHorariosAlimentacao).not.toHaveBeenCalled();
  });

  it("mantém a edição quando falha ao salvar", async () => {
    salvarHorariosAlimentacao.mockRejectedValueOnce(
      new Error("Erro de conexão"),
    );
    salvarHorariosAlimentacao.mockResolvedValueOnce({
      status: 200,
      data: [
        criarHorarioSalvo({
          uuid: UUID_HORARIO,
          hora_inicial: "08:00",
          hora_final: "10:00",
        }),
      ],
    });
    renderizarComVinculos([
      criarVinculo([criarHorario({ uuid: UUID_HORARIO })]),
    ]);
    const editar = screen.getByRole("button", { name: "Editar" });
    fireEvent.click(editar);
    const modalEdicao = await screen.findByRole("dialog");
    fireEvent.click(within(modalEdicao).getByRole("button", { name: "Sim" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    const horaInicial = screen.getByRole("button", { name: "Hora Inicial" });
    const horaFinal = screen.getByRole("button", { name: "Hora Término" });
    const salvar = screen.getByRole("button", { name: "Salvar" });
    fireEvent.click(horaInicial);
    fireEvent.click(horaFinal);
    await confirmarSalvamento();

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith("Erro de conexão");
      expect(salvar).toBeEnabled();
    });
    expect(salvarHorariosAlimentacao).toHaveBeenCalledTimes(1);
    expect(toastSuccess).not.toHaveBeenCalled();
    expect(horaInicial).toHaveAttribute("data-horario", "08:00");
    expect(horaFinal).toHaveAttribute("data-horario", "10:00");
    expect(horaInicial).toBeEnabled();
    expect(horaFinal).toBeEnabled();
    expect(editar).toBeDisabled();

    const modalSalvar = screen.getByRole("dialog");
    const confirmar = within(modalSalvar).getByRole("button", { name: "Sim" });
    expect(confirmar).toBeEnabled();
    fireEvent.click(confirmar);

    await waitFor(() => {
      expect(toastSuccess).toHaveBeenCalledWith(
        "Histórico de Alimentação alterado com sucesso!",
      );
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(salvarHorariosAlimentacao).toHaveBeenCalledTimes(2);
    expect(horaInicial).toBeDisabled();
    expect(horaFinal).toBeDisabled();
    expect(editar).toBeEnabled();
  });

  it("bloqueia o salvamento com horários inválidos na edição", async () => {
    renderizarComVinculos([
      criarVinculo([criarHorario({ uuid: UUID_HORARIO })]),
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    const modal = await screen.findByRole("dialog");
    fireEvent.click(within(modal).getByRole("button", { name: "Sim" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();

    todosOsCamposValidos.mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Hora Inicial" }));

    const salvar = screen.getByRole("button", { name: "Salvar" });
    expect(salvar).toBeDisabled();
    expect(screen.getByRole("button", { name: "Hora Inicial" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Hora Término" })).toBeEnabled();
    fireEvent.click(salvar);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(salvarHorariosAlimentacao).not.toHaveBeenCalled();

    todosOsCamposValidos.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Hora Término" }));

    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
    expect(salvarHorariosAlimentacao).not.toHaveBeenCalled();
  });

  it("salva a edição de uma alimentação especial", async () => {
    const especial = criarHorario({
      uuid: UUID_HORARIO,
      identificador: "2_refeicao_1_oferta",
      tipo_alimentacao: null,
      alimentacao_lancamento_especial: UUID_ALIMENTACAO_ESPECIAL,
      label: "2ª Refeição",
      eh_lancamento_especial: true,
    });
    salvarHorariosAlimentacao.mockResolvedValue({
      status: 200,
      data: [
        criarHorarioSalvo({
          ...especial,
          hora_inicial: "08:00",
          hora_final: "10:00",
        }),
      ],
    });
    renderizarComVinculos([criarVinculo([especial])]);
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    const modalEdicao = await screen.findByRole("dialog");
    fireEvent.click(within(modalEdicao).getByRole("button", { name: "Sim" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Hora Inicial" }));
    fireEvent.click(screen.getByRole("button", { name: "Hora Término" }));
    await confirmarSalvamento();

    await waitFor(() => {
      expect(toastSuccess).toHaveBeenCalledWith(
        "Histórico de Alimentação alterado com sucesso!",
      );
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(salvarHorariosAlimentacao).toHaveBeenCalledTimes(1);
    expect(salvarHorariosAlimentacao).toHaveBeenCalledWith([
      {
        periodo_escolar: UUID_PERIODO,
        tipo_alimentacao: null,
        alimentacao_lancamento_especial: UUID_ALIMENTACAO_ESPECIAL,
        hora_inicial: "08:00",
        hora_final: "10:00",
      },
    ]);
    const horaInicial = screen.getByRole("button", { name: "Hora Inicial" });
    const horaFinal = screen.getByRole("button", { name: "Hora Término" });
    expect(horaInicial).toHaveAttribute("data-horario", "08:00:00");
    expect(horaFinal).toHaveAttribute("data-horario", "10:00:00");
    expect(horaInicial).toBeDisabled();
    expect(horaFinal).toBeDisabled();
    expect(screen.getByText("2ª Refeição")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Editar" })).toBeEnabled();
    expect(toastError).not.toHaveBeenCalled();
  });

  it("deve salvar uma alimentação especial com seu UUID próprio", async () => {
    const especial = criarHorario({
      identificador: "2_refeicao_1_oferta",
      tipo_alimentacao: null,
      alimentacao_lancamento_especial: UUID_ALIMENTACAO_ESPECIAL,
      label: "2ª Refeição",
      eh_lancamento_especial: true,
    });
    salvarHorariosAlimentacao.mockResolvedValue({
      status: 200,
      data: [criarHorarioSalvo(especial)],
    });
    renderizarComVinculos([criarVinculo([especial])]);

    await confirmarSalvamento();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Histórico" })).toBeEnabled();
      expect(
        screen.queryByRole("button", { name: "Salvar" }),
      ).not.toBeInTheDocument();
    });
    expect(salvarHorariosAlimentacao).toHaveBeenCalledWith([
      {
        periodo_escolar: UUID_PERIODO,
        tipo_alimentacao: null,
        alimentacao_lancamento_especial: UUID_ALIMENTACAO_ESPECIAL,
        hora_inicial: "07:00",
        hora_final: "09:00",
      },
    ]);
    expect(toastError).not.toHaveBeenCalled();
  });

  it("deve salvar um horário adicionado depois sem reenviar os já cadastrados", async () => {
    const horarioSalvo = criarHorario({
      uuid: UUID_HORARIO,
      hora_inicial: "00:00",
      hora_final: "00:00",
    });
    const horarioNovo = criarHorario({
      identificador: UUID_LANCHE_4H,
      tipo_alimentacao: UUID_LANCHE_4H,
      label: "Lanche 4h",
    });
    salvarHorariosAlimentacao.mockResolvedValue({
      status: 200,
      data: [criarHorarioSalvo(horarioNovo)],
    });
    renderizarComVinculos([criarVinculo([horarioSalvo, horarioNovo])]);

    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
    expect(
      screen.getByTestId(`hora_inicial_${UUID_PERIODO}_${UUID_ALIMENTACAO}`),
    ).toBeDisabled();
    expect(
      screen.getByTestId(`hora_inicial_${UUID_PERIODO}_${UUID_LANCHE_4H}`),
    ).toBeEnabled();
    expect(todosOsCamposValidos).not.toHaveBeenCalledWith(
      expect.any(Array),
      0,
      0,
    );

    await confirmarSalvamento();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Histórico" })).toBeEnabled();
      expect(
        screen.queryByRole("button", { name: "Salvar" }),
      ).not.toBeInTheDocument();
    });
    expect(salvarHorariosAlimentacao).toHaveBeenCalledWith([
      {
        periodo_escolar: UUID_PERIODO,
        tipo_alimentacao: UUID_LANCHE_4H,
        alimentacao_lancamento_especial: null,
        hora_inicial: "07:00",
        hora_final: "09:00",
      },
    ]);
  });

  it("deve exibir erro quando o serviço lançar uma exceção", async () => {
    salvarHorariosAlimentacao.mockRejectedValue(new Error("Erro de conexão"));
    renderizarComVinculos();

    await confirmarSalvamento();

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith("Erro de conexão");
    });
    expect(toastSuccess).not.toHaveBeenCalled();
    expect(
      screen.getByTestId(`hora_inicial_${UUID_PERIODO}_${UUID_ALIMENTACAO}`),
    ).toBeEnabled();
  });

  it("deve exibir erro quando a resposta não possuir status", async () => {
    salvarHorariosAlimentacao.mockResolvedValue({});
    renderizarComVinculos();

    await confirmarSalvamento();

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith(
        "Não foi possível salvar os horários. Tente novamente.",
      );
    });
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it("deve apresentar o erro de validação retornado pelo serviço", async () => {
    salvarHorariosAlimentacao.mockResolvedValue({
      status: 400,
      data: { detail: "Erro de validação" },
    });
    renderizarComVinculos();

    await confirmarSalvamento();

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith("Erro de validação");
    });
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it("deve exibir erro quando o retorno de sucesso não contiver a lista de horários", async () => {
    salvarHorariosAlimentacao.mockResolvedValue({ status: 200, data: {} });
    renderizarComVinculos();

    await confirmarSalvamento();

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith(
        "Não foi possível carregar os horários salvos.",
      );
    });
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it("deve impedir novos envios enquanto estiver salvando", async () => {
    let finalizarRequisicao;
    salvarHorariosAlimentacao.mockImplementationOnce(
      () =>
        new Promise((resolver) => {
          finalizarRequisicao = resolver;
        }),
    );
    renderizarComVinculos();
    const salvar = screen.getByRole("button", { name: "Salvar" });
    const horaInicial = screen.getByRole("button", { name: "Hora Inicial" });
    const horaFinal = screen.getByRole("button", { name: "Hora Término" });
    clicarSalvar();
    const modal = await screen.findByRole("dialog");
    const confirmar = within(modal).getByRole("button", { name: "Sim" });

    fireEvent.click(confirmar);

    expect(salvarHorariosAlimentacao).toHaveBeenCalledTimes(1);
    expect(confirmar).toBeDisabled();
    expect(salvar).toBeDisabled();
    expect(horaInicial).toBeDisabled();
    expect(horaFinal).toBeDisabled();
    fireEvent.click(confirmar);
    expect(salvarHorariosAlimentacao).toHaveBeenCalledTimes(1);

    await act(async () => {
      finalizarRequisicao({ status: 200, data: [criarHorarioSalvo()] });
    });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Histórico" })).toBeEnabled();
      expect(
        screen.queryByRole("button", { name: "Salvar" }),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Hora Inicial" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Hora Término" })).toBeDisabled();
    expect(salvarHorariosAlimentacao).toHaveBeenCalledTimes(1);
  });
});
