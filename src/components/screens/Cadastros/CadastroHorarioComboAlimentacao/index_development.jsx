import HTTP_STATUS from "http-status-codes";
import { Component, Fragment } from "react";
import { Field, reduxForm } from "redux-form";
import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import { InputHorario } from "src/components/Shareable/Input/InputHorario";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import { getError } from "src/helpers/utilities";
import {
  postHorariosCombosPorEscola,
  putHorariosCombosPorEscola,
} from "src/services/cadastroTipoAlimentacao.service";
import { todosOsCamposValidos } from "./helpers/helper";
import "./style.scss";

class CadastroHorarioComboAlimentacao extends Component {
  constructor(props) {
    super(props);
    this.state = {
      vinculosDeHorarios: null,
      salvando: false,
      meusDados: null,
    };
  }

  componentDidUpdate(prevProps) {
    const { vinculosDeHorarios, meusDados } = this.props;
    if (prevProps.vinculosDeHorarios !== vinculosDeHorarios) {
      this.setState({
        vinculosDeHorarios,
        meusDados,
      });
    }
  }

  atualizarHorario = (indicePeriodo, indiceHorario, campo, valor) => {
    this.setState(({ vinculosDeHorarios }) => ({
      vinculosDeHorarios: vinculosDeHorarios.map((vinculo, indice) => {
        if (indice !== indicePeriodo) return vinculo;

        return {
          ...vinculo,
          horarios_alimentacao: vinculo.horarios_alimentacao.map(
            (horario, indice) =>
              indice === indiceHorario
                ? { ...horario, [campo]: valor }
                : horario,
          ),
        };
      }),
    }));
  };

  obterHoraInicio = (hora, indicePeriodo, indiceHorario) => {
    const horario = hora ? hora.format("HH:mm") : "00:00";
    this.atualizarHorario(
      indicePeriodo,
      indiceHorario,
      "hora_inicial",
      horario,
    );
  };

  obterHoraFim = (hora, indicePeriodo, indiceHorario) => {
    const horario = hora ? hora.format("HH:mm") : "00:00";
    this.atualizarHorario(indicePeriodo, indiceHorario, "hora_final", horario);
  };

  horariosValidos = () => {
    const { vinculosDeHorarios } = this.state;

    return (
      vinculosDeHorarios.length > 0 &&
      vinculosDeHorarios.every(
        (vinculo, indicePeriodo) =>
          vinculo.horarios_alimentacao.length > 0 &&
          vinculo.horarios_alimentacao.every((_horario, indiceHorario) =>
            todosOsCamposValidos(
              vinculosDeHorarios,
              indicePeriodo,
              indiceHorario,
            ),
          ),
      )
    );
  };

  salvarHorario = async (horario) => {
    const dados = {
      tipo_alimentacao: horario.tipo_alimentacao,
      periodo_escolar: horario.periodo_escolar,
      escola: horario.escola,
      hora_inicial: horario.hora_inicial,
      hora_final: horario.hora_final,
    };
    let resposta;

    try {
      resposta = horario.uuid
        ? await putHorariosCombosPorEscola(dados, horario.uuid)
        : await postHorariosCombosPorEscola(dados);
    } catch {
      throw new Error(
        "Não foi possível salvar os horários. Verifique sua conexão e tente novamente.",
      );
    }

    if (!resposta.status) {
      throw new Error(
        "Não foi possível salvar os horários. Verifique sua conexão e tente novamente.",
      );
    }

    const statusEsperado = horario.uuid ? HTTP_STATUS.OK : HTTP_STATUS.CREATED;
    if (resposta.status !== statusEsperado) {
      throw new Error(
        `Erro ao salvar horário de ${horario.label}: ${getError(resposta.data || resposta)}`,
      );
    }

    return horario.uuid || resposta.data.uuid;
  };

  enviarHorarios = async () => {
    const { vinculosDeHorarios, salvando } = this.state;
    if (salvando) return;

    if (!this.horariosValidos()) {
      toastError(
        "Preencha todos os horários dos períodos, com o início anterior ao término.",
      );
      return;
    }

    const possuiAlimentacaoEspecial = vinculosDeHorarios.some((vinculo) =>
      vinculo.horarios_alimentacao.some(
        (horario) => horario.eh_lancamento_especial,
      ),
    );
    if (possuiAlimentacaoEspecial) {
      toastError(
        "O envio de horários de lançamentos especiais ainda não está disponível.",
      );
      return;
    }

    this.setState({ salvando: true });

    try {
      for (const [indicePeriodo, vinculo] of vinculosDeHorarios.entries()) {
        const horarios = vinculo.horarios_alimentacao;
        for (const [indiceHorario, horario] of horarios.entries()) {
          const uuid = await this.salvarHorario(horario);
          this.atualizarHorario(indicePeriodo, indiceHorario, "uuid", uuid);
        }
      }

      toastSuccess("Horários de alimentação salvos com sucesso.");
    } catch (erro) {
      toastError(erro.message);
    } finally {
      this.setState({ salvando: false });
    }
  };

  render() {
    const { vinculosDeHorarios, salvando, meusDados } = this.state;
    const { naoPermitido, erroConsultaPermissoes } = this.props;

    if (erroConsultaPermissoes) {
      return (
        <div className="card card-body mt-3" role="alert">
          Não foi possível consultar as permissões de alimentação da escola.
          Atualize a página para tentar novamente.
        </div>
      );
    }

    if (vinculosDeHorarios?.length === 0) {
      return (
        <section className="card mt-3">
          <article className="grid-box cadastro-horarios-novo">
            <div className="cabecalho-periodos">
              <header className="titulo-verde">Períodos</header>
            </div>
            <p className="mt-3 mb-0" role="status">
              Não há períodos disponíveis para cadastrar os horários de
              alimentação desta Unidade Educacional.
            </p>
          </article>
        </section>
      );
    }

    return !vinculosDeHorarios ? (
      !naoPermitido && !meusDados ? (
        <div>Carregando...</div>
      ) : (
        <div>Voce não tem permissão</div>
      )
    ) : (
      <form
        className="card mt-3"
        onSubmit={this.props.handleSubmit(this.enviarHorarios)}
      >
        <article className="grid-box cadastro-horarios-novo">
          <div className="cabecalho-periodos">
            <header className="titulo-verde">Períodos</header>
            <section className="acoes-periodos">
              <Botao
                texto="Salvar e Enviar"
                disabled={salvando || !this.horariosValidos()}
                type={BUTTON_TYPE.SUBMIT}
                style={BUTTON_STYLE.GREEN_OUTLINE}
              />
            </section>
          </div>
          {vinculosDeHorarios.map((vinculo, indicePeriodo) => (
            <article
              className="cartao-periodo"
              data-periodo={vinculo.periodo_escolar.nome.toUpperCase()}
              key={vinculo.periodo_escolar.uuid}
            >
              <h2 className="titulo-periodo">{vinculo.periodo_escolar.nome}</h2>
              <section className="conteudo-wizard">
                <article className="numero-alunos">
                  <section className="form-qtd-alunos">
                    <header className="mb-2">N° de estudantes</header>
                    <article className="grid-form-alunos">
                      <div className="quantidade-alunos-box">
                        {vinculo.quantidade_alunos.quantidade_alunos_anterior ??
                          vinculo.quantidade_alunos.quantidade_alunos_atual ??
                          0}
                      </div>
                    </article>
                  </section>
                </article>
                <article className="horarios-alimentacao">
                  <nav className="mb-2">Tipo de alimentação</nav>
                  <nav className="mb-2">Horário de Início</nav>
                  <nav className="mb-2">Horário de Término </nav>
                  {vinculo.horarios_alimentacao.map(
                    (horario, indiceHorario) => (
                      <Fragment
                        key={horario.identificador || horario.tipo_alimentacao}
                      >
                        <div className="combo-tipo-alimentacao combo-atual mb-3">
                          <nav>{horario.label}</nav>
                        </div>
                        <Field
                          name={`hora_inicial_${vinculo.periodo_escolar.uuid}_${horario.identificador || horario.tipo_alimentacao}`}
                          className="combo-ativo"
                          disabled={salvando}
                          placeholder="Hora Inicial"
                          horaAtual={horario.hora_inicial}
                          component={InputHorario}
                          habilitarCorrecaoHorario={this.props.usarNovoFluxo}
                          onChange={(hora) =>
                            this.obterHoraInicio(
                              hora,
                              indicePeriodo,
                              indiceHorario,
                            )
                          }
                        />
                        <Field
                          name={`hora_final_${vinculo.periodo_escolar.uuid}_${horario.identificador || horario.tipo_alimentacao}`}
                          className="combo-ativo"
                          disabled={salvando}
                          placeholder="Hora Término"
                          horaAtual={horario.hora_final}
                          component={InputHorario}
                          habilitarCorrecaoHorario={this.props.usarNovoFluxo}
                          onChange={(hora) =>
                            this.obterHoraFim(
                              hora,
                              indicePeriodo,
                              indiceHorario,
                            )
                          }
                        />
                      </Fragment>
                    ),
                  )}
                </article>
              </section>
            </article>
          ))}
        </article>
      </form>
    );
  }
}

CadastroHorarioComboAlimentacao = reduxForm({
  form: "cadastroHorarioCombosAlimentacao",
})(CadastroHorarioComboAlimentacao);

export default CadastroHorarioComboAlimentacao;
