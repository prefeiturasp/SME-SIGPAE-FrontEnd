import HTTP_STATUS from "http-status-codes";
import { Component, Fragment } from "react";
import { Field, reduxForm } from "redux-form";
import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import { InputHorario } from "src/components/Shareable/Input/InputHorario";
import { ModalPadraoSimNao } from "src/components/Shareable/ModalPadraoSimNao";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import { getError } from "src/helpers/utilities";
import { salvarHorariosAlimentacao } from "src/services/cadastroTipoAlimentacao.service";
import { todosOsCamposValidos } from "./helpers/helper";
import { montarDadosHorarios } from "./helpers/horariosAlimentacao";
import "./style.scss";

class CadastroHorarioComboAlimentacao extends Component {
  constructor(props) {
    super(props);
    this.state = {
      vinculosDeHorarios: null,
      salvando: false,
      meusDados: null,
      exibirModalConfirmacao: false,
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
      vinculosDeHorarios?.some((vinculo) =>
        vinculo.horarios_alimentacao.some((horario) => !horario.uuid),
      ) &&
      vinculosDeHorarios.every(
        (vinculo, indicePeriodo) =>
          vinculo.horarios_alimentacao.length > 0 &&
          vinculo.horarios_alimentacao.every(
            (horario, indiceHorario) =>
              Boolean(horario.uuid) ||
              todosOsCamposValidos(
                vinculosDeHorarios,
                indicePeriodo,
                indiceHorario,
              ),
          ),
      )
    );
  };

  atualizarHorariosCadastrados = (horariosSalvos) => {
    this.setState(({ vinculosDeHorarios }) => ({
      vinculosDeHorarios: vinculosDeHorarios.map((vinculo) => ({
        ...vinculo,
        horarios_alimentacao: vinculo.horarios_alimentacao.map((horario) => {
          const horarioSalvo = horariosSalvos.find(
            (salvo) =>
              salvo.periodo_escolar.uuid === horario.periodo_escolar &&
              (horario.eh_lancamento_especial
                ? salvo.alimentacao_lancamento_especial?.uuid ===
                  horario.alimentacao_lancamento_especial
                : salvo.tipo_alimentacao?.uuid === horario.tipo_alimentacao),
          );
          return horarioSalvo
            ? {
                ...horario,
                uuid: horarioSalvo.uuid,
                hora_inicial: horarioSalvo.hora_inicial,
                hora_final: horarioSalvo.hora_final,
              }
            : horario;
        }),
      })),
    }));
  };

  abrirConfirmacao = () => {
    if (this.state.salvando || !this.horariosValidos()) return;
    this.setState({ exibirModalConfirmacao: true });
  };

  fecharConfirmacao = () => {
    if (this.state.salvando) return;
    this.setState({ exibirModalConfirmacao: false });
  };

  enviarHorarios = async () => {
    const { vinculosDeHorarios, salvando, exibirModalConfirmacao } = this.state;
    if (salvando || !exibirModalConfirmacao) return;

    if (!this.horariosValidos()) {
      toastError(
        "Preencha todos os novos horários, com o início anterior ao término.",
      );
      return;
    }

    this.setState({ salvando: true });

    try {
      const dados = montarDadosHorarios(vinculosDeHorarios);
      const resposta = await salvarHorariosAlimentacao(dados);
      if (resposta?.status !== HTTP_STATUS.OK) {
        const dadosErro = Array.isArray(resposta?.data)
          ? resposta.data.find((erro) => erro && Object.keys(erro).length > 0)
          : resposta?.data;
        throw new Error(
          dadosErro
            ? getError(dadosErro)
            : "Não foi possível salvar os horários. Tente novamente.",
        );
      }
      if (!Array.isArray(resposta.data)) {
        throw new Error("Não foi possível carregar os horários salvos.");
      }
      this.atualizarHorariosCadastrados(resposta.data);
      this.setState({ exibirModalConfirmacao: false });

      toastSuccess("Histórico de Alimentação salvo com sucesso!");
    } catch (erro) {
      toastError(erro.message);
    } finally {
      this.setState({ salvando: false });
    }
  };

  render() {
    const { vinculosDeHorarios, salvando, meusDados, exibirModalConfirmacao } =
      this.state;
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

    const horarios =
      vinculosDeHorarios?.flatMap((vinculo) => vinculo.horarios_alimentacao) ??
      [];
    const exibirHistorico =
      horarios.length > 0 && horarios.every((horario) => Boolean(horario.uuid));

    return !vinculosDeHorarios ? (
      !naoPermitido && !meusDados ? (
        <div>Carregando...</div>
      ) : (
        <div>Voce não tem permissão</div>
      )
    ) : (
      <form
        className="card mt-3"
        onSubmit={this.props.handleSubmit(this.abrirConfirmacao)}
      >
        <article className="grid-box cadastro-horarios-novo">
          <div className="cabecalho-periodos">
            <header className="titulo-verde">Períodos</header>
            <section className="acoes-periodos">
              <Botao
                texto={exibirHistorico ? "Histórico" : "Salvar"}
                disabled={
                  exibirHistorico || salvando || !this.horariosValidos()
                }
                type={exibirHistorico ? BUTTON_TYPE.BUTTON : BUTTON_TYPE.SUBMIT}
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
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                <h2 className="titulo-periodo">
                  {vinculo.periodo_escolar.nome}
                </h2>
                {vinculo.horarios_alimentacao.some(
                  (horario) => horario.uuid,
                ) && (
                  <Botao
                    texto="Editar"
                    type={BUTTON_TYPE.BUTTON}
                    style={BUTTON_STYLE.GREEN_OUTLINE}
                    disabled
                  />
                )}
              </div>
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
                          disabled={salvando || Boolean(horario.uuid)}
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
                          disabled={salvando || Boolean(horario.uuid)}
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
        <ModalPadraoSimNao
          showModal={exibirModalConfirmacao}
          closeModal={this.fecharConfirmacao}
          tituloModal="Salvar"
          descricaoModal="Deseja Salvar as informações de Horário de Fornecimento de Alimentação?"
          funcaoSim={this.enviarHorarios}
          desabilitaSim={salvando}
        />
      </form>
    );
  }
}

CadastroHorarioComboAlimentacao = reduxForm({
  form: "cadastroHorarioCombosAlimentacao",
})(CadastroHorarioComboAlimentacao);

export default CadastroHorarioComboAlimentacao;
