import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import CadastroHorarioComboAlimentacao from "../index_development";
import { todosOsCamposValidos } from "../helpers/helper";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import {
  postHorariosCombosPorEscola,
  putHorariosCombosPorEscola,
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
    Field: ({ name, placeholder, onChange, disabled }) =>
      React.createElement(
        "button",
        {
          type: "button",
          "data-testid": name,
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

  return function Botao({ texto, disabled, type }) {
    return React.createElement(
      "button",
      {
        type,
        disabled,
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
  postHorariosCombosPorEscola: jest.fn(),
  putHorariosCombosPorEscola: jest.fn(),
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

const criarHorario = (dados = {}) => ({
  identificador: UUID_ALIMENTACAO,
  tipo_alimentacao: UUID_ALIMENTACAO,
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
      name: "Salvar e Enviar",
    }),
  );
};

describe("CadastroHorarioComboAlimentacao", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    todosOsCamposValidos.mockReturnValue(true);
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

    expect(
      screen.getByRole("button", { name: "Salvar e Enviar" }),
    ).toBeEnabled();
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

    expect(
      screen.getByRole("button", { name: "Salvar e Enviar" }),
    ).toBeDisabled();

    expect(postHorariosCombosPorEscola).not.toHaveBeenCalled();
    expect(putHorariosCombosPorEscola).not.toHaveBeenCalled();
  });

  it("deve atualizar os horários inicial e final antes de salvar", async () => {
    postHorariosCombosPorEscola.mockResolvedValue({
      status: 201,
      data: {
        uuid: UUID_NOVO_HORARIO,
      },
    });

    renderizarComVinculos();

    fireEvent.click(screen.getByRole("button", { name: "Hora Inicial" }));

    fireEvent.click(screen.getByRole("button", { name: "Hora Término" }));

    clicarSalvar();

    await waitFor(() => {
      expect(postHorariosCombosPorEscola).toHaveBeenCalledWith({
        tipo_alimentacao: UUID_ALIMENTACAO,
        periodo_escolar: UUID_PERIODO,
        escola: UUID_ESCOLA,
        hora_inicial: "08:00",
        hora_final: "10:00",
      });
    });
  });

  it("deve cadastrar um novo horário utilizando POST", async () => {
    postHorariosCombosPorEscola.mockResolvedValue({
      status: 201,
      data: {
        uuid: UUID_NOVO_HORARIO,
      },
    });

    renderizarComVinculos();

    clicarSalvar();

    await waitFor(() => {
      expect(postHorariosCombosPorEscola).toHaveBeenCalledWith({
        tipo_alimentacao: UUID_ALIMENTACAO,
        periodo_escolar: UUID_PERIODO,
        escola: UUID_ESCOLA,
        hora_inicial: "07:00",
        hora_final: "09:00",
      });

      expect(toastSuccess).toHaveBeenCalledWith(
        "Horários de alimentação salvos com sucesso.",
      );
    });

    expect(putHorariosCombosPorEscola).not.toHaveBeenCalled();
  });

  it("deve atualizar um horário existente utilizando PUT", async () => {
    putHorariosCombosPorEscola.mockResolvedValue({
      status: 200,
      data: {},
    });

    const horario = criarHorario({
      uuid: UUID_HORARIO,
    });

    renderizarComVinculos([criarVinculo([horario])]);

    clicarSalvar();

    await waitFor(() => {
      expect(putHorariosCombosPorEscola).toHaveBeenCalledWith(
        {
          tipo_alimentacao: UUID_ALIMENTACAO,
          periodo_escolar: UUID_PERIODO,
          escola: UUID_ESCOLA,
          hora_inicial: "07:00",
          hora_final: "09:00",
        },
        UUID_HORARIO,
      );

      expect(toastSuccess).toHaveBeenCalledWith(
        "Horários de alimentação salvos com sucesso.",
      );
    });

    expect(postHorariosCombosPorEscola).not.toHaveBeenCalled();
  });

  it("deve impedir o envio de lançamentos especiais", () => {
    const horario = criarHorario({
      eh_lancamento_especial: true,
    });

    renderizarComVinculos([criarVinculo([horario])]);

    clicarSalvar();

    expect(toastError).toHaveBeenCalledWith(
      "O envio de horários de lançamentos especiais ainda não está disponível.",
    );

    expect(postHorariosCombosPorEscola).not.toHaveBeenCalled();
    expect(putHorariosCombosPorEscola).not.toHaveBeenCalled();
  });

  it("deve exibir erro quando o serviço lançar uma exceção", async () => {
    postHorariosCombosPorEscola.mockRejectedValue(new Error("Erro de conexão"));

    renderizarComVinculos();

    clicarSalvar();

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith(
        "Não foi possível salvar os horários. Verifique sua conexão e tente novamente.",
      );
    });

    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it("deve exibir erro quando a resposta não possuir status", async () => {
    postHorariosCombosPorEscola.mockResolvedValue({
      data: {},
    });

    renderizarComVinculos();

    clicarSalvar();

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith(
        "Não foi possível salvar os horários. Verifique sua conexão e tente novamente.",
      );
    });

    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it("deve exibir erro quando o serviço retornar status inesperado", async () => {
    postHorariosCombosPorEscola.mockResolvedValue({
      status: 400,
      data: {
        detail: "Erro de validação",
      },
    });

    renderizarComVinculos();

    clicarSalvar();

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith(
        "Erro ao salvar horário de Lanche: Erro de validação",
      );
    });

    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it("deve impedir novos envios enquanto estiver salvando", async () => {
    let finalizarRequisicao;

    postHorariosCombosPorEscola.mockImplementation(
      () =>
        new Promise((resolve) => {
          finalizarRequisicao = resolve;
        }),
    );

    renderizarComVinculos();

    clicarSalvar();

    await waitFor(() => {
      expect(postHorariosCombosPorEscola).toHaveBeenCalledTimes(1);
    });

    expect(
      screen.getByRole("button", { name: "Salvar e Enviar" }),
    ).toBeDisabled();

    expect(screen.getByRole("button", { name: "Hora Inicial" })).toBeDisabled();

    expect(screen.getByRole("button", { name: "Hora Término" })).toBeDisabled();

    finalizarRequisicao({
      status: 201,
      data: {
        uuid: UUID_NOVO_HORARIO,
      },
    });

    await waitFor(() => {
      expect(toastSuccess).toHaveBeenCalledWith(
        "Horários de alimentação salvos com sucesso.",
      );
    });

    expect(
      screen.getByRole("button", { name: "Salvar e Enviar" }),
    ).toBeEnabled();

    expect(postHorariosCombosPorEscola).toHaveBeenCalledTimes(1);
  });
});
