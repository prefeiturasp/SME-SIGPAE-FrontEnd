import HTTP_STATUS from "http-status-codes";
import { Component } from "react";
import { Form } from "react-final-form";
import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import { ModalPadraoSimNao } from "src/components/Shareable/ModalPadraoSimNao";
import { ModalHistoricoHorarioDeFornecimentoDeAlimentacao } from "src/components/Shareable/ModalHistoricoHorarioDeFornecimentoDeAlimentacao";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import { getError } from "src/helpers/utilities";
import {
  salvarHorariosAlimentacao,
  obterHistoricoHorariosAlimentacao,
} from "src/services/cadastroTipoAlimentacao.service";
import { todosOsCamposValidos } from "./helpers/helper";
import { montarDadosHorarios } from "./helpers/horariosAlimentacao";
import { CartaoPeriodo } from "./components/CartaoPeriodo";
import "./style.scss";

const ehMesmoHorarioSalvo = (salvo, horario) =>
  salvo.periodo_escolar.uuid === horario.periodo_escolar &&
  (horario.eh_lancamento_especial
    ? salvo.alimentacao_lancamento_especial?.uuid ===
      horario.alimentacao_lancamento_especial
    : salvo.tipo_alimentacao?.uuid === horario.tipo_alimentacao);

const mesclarHorarioSalvo = (horario, horariosSalvos) => {
  const horarioSalvo = horariosSalvos.find((salvo) =>
    ehMesmoHorarioSalvo(salvo, horario),
  );
  return horarioSalvo
    ? {
        ...horario,
        uuid: horarioSalvo.uuid,
        hora_inicial: horarioSalvo.hora_inicial,
        hora_final: horarioSalvo.hora_final,
      }
    : horario;
};

class CadastroHorarioComboAlimentacao extends Component {
  constructor(props) {
    super(props);
    this.state = {
      vinculosDeHorarios: null,
      salvando: false,
      meusDados: null,
      exibirModalConfirmacao: false,
      exibirModalEdicao: false,
      periodoParaEdicao: null,
      historico: [],
      carregandoHistorico: false,
      exibirModalHistorico: false,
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

  abrirHistorico = async () => {
    if (this.state.carregandoHistorico) return;
    this.setState({ carregandoHistorico: true });

    try {
      const resposta = await obterHistoricoHorariosAlimentacao();
      if (
        resposta?.status !== HTTP_STATUS.OK ||
        !Array.isArray(resposta.data?.results)
      ) {
        throw new Error("Não foi possível carregar o histórico.");
      }
      this.setState({
        historico: resposta.data.results,
        exibirModalHistorico: true,
      });
    } catch {
      toastError("Não foi possível carregar o histórico. Tente novamente.");
    } finally {
      this.setState({ carregandoHistorico: false });
    }
  };

  fecharHistorico = () => {
    this.setState({ exibirModalHistorico: false });
  };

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
        vinculo.horarios_alimentacao.some(
          (horario) => !horario.uuid || vinculo.em_edicao,
        ),
      ) &&
      vinculosDeHorarios.every(
        (vinculo, indicePeriodo) =>
          vinculo.horarios_alimentacao.length > 0 &&
          vinculo.horarios_alimentacao.every(
            (horario, indiceHorario) =>
              (Boolean(horario.uuid) && !vinculo.em_edicao) ||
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
        em_edicao: false,
        horarios_originais: undefined,
        horarios_alimentacao: vinculo.horarios_alimentacao.map((horario) =>
          mesclarHorarioSalvo(horario, horariosSalvos),
        ),
      })),
    }));
  };

  abrirConfirmacao = () => {
    if (this.state.salvando || !this.horariosValidos()) return;
    this.setState({ exibirModalConfirmacao: true });
  };

  abrirConfirmacaoEdicao = (uuidPeriodo) => {
    if (this.state.salvando) return;
    this.setState({
      exibirModalEdicao: true,
      periodoParaEdicao: uuidPeriodo,
    });
  };

  fecharConfirmacao = () => {
    if (this.state.salvando) return;

    this.setState(({ vinculosDeHorarios }) => ({
      exibirModalConfirmacao: false,
      vinculosDeHorarios: vinculosDeHorarios.map((vinculo) => {
        if (!vinculo.em_edicao || !vinculo.horarios_originais) {
          return vinculo;
        }

        return {
          ...vinculo,
          horarios_alimentacao: vinculo.horarios_originais,
          horarios_originais: undefined,
          em_edicao: false,
        };
      }),
    }));
  };

  fecharConfirmacaoEdicao = () => {
    if (this.state.salvando) return;

    this.setState({
      exibirModalEdicao: false,
      periodoParaEdicao: null,
    });
  };

  confirmarEdicao = () => {
    const { salvando, periodoParaEdicao } = this.state;
    if (salvando || !periodoParaEdicao) return;

    this.setState(({ vinculosDeHorarios }) => ({
      vinculosDeHorarios: vinculosDeHorarios.map((vinculo) =>
        vinculo.periodo_escolar.uuid === periodoParaEdicao
          ? {
              ...vinculo,
              em_edicao: true,
              horarios_originais: vinculo.horarios_alimentacao.map(
                (horario) => ({ ...horario }),
              ),
            }
          : vinculo,
      ),
      exibirModalEdicao: false,
      periodoParaEdicao: null,
    }));
  };

  enviarHorarios = async () => {
    const { vinculosDeHorarios, salvando, exibirModalConfirmacao } = this.state;
    if (salvando || !exibirModalConfirmacao) return;
    const emEdicao = vinculosDeHorarios.some((vinculo) => vinculo.em_edicao);

    if (!this.horariosValidos()) {
      toastError(
        emEdicao
          ? "Preencha todos os horários em edição, com o início anterior ao término."
          : "Preencha todos os novos horários, com o início anterior ao término.",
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

      toastSuccess(
        emEdicao
          ? "Histórico de Alimentação alterado com sucesso!"
          : "Histórico de Alimentação salvo com sucesso!",
      );
    } catch (erro) {
      toastError(erro.message);
    } finally {
      this.setState({ salvando: false });
    }
  };

  render() {
    const {
      vinculosDeHorarios,
      salvando,
      meusDados,
      exibirModalConfirmacao,
      exibirModalEdicao,
    } = this.state;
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

    if (!vinculosDeHorarios) {
      if (naoPermitido || meusDados) {
        return <div>Voce não tem permissão</div>;
      }
      return <div>Carregando...</div>;
    }

    const horarios = vinculosDeHorarios.flatMap(
      (vinculo) => vinculo.horarios_alimentacao,
    );
    const emEdicao = vinculosDeHorarios.some((vinculo) => vinculo.em_edicao);
    const exibirHistorico = horarios.some((horario) => Boolean(horario.uuid));
    const exibirSalvar = emEdicao || horarios.some((horario) => !horario.uuid);

    return (
      <Form
        onSubmit={this.abrirConfirmacao}
        render={({ handleSubmit }) => (
          <form className="card mt-3" onSubmit={handleSubmit}>
            <article className="grid-box cadastro-horarios-novo">
              <div className="cabecalho-periodos">
                <header className="titulo-verde">Períodos</header>
                <section className="acoes-periodos">
                  {exibirHistorico && (
                    <Botao
                      texto="Histórico"
                      disabled={salvando || this.state.carregandoHistorico}
                      type={BUTTON_TYPE.BUTTON}
                      style={BUTTON_STYLE.GREEN_OUTLINE}
                      onClick={this.abrirHistorico}
                    />
                  )}
                  {exibirSalvar && (
                    <Botao
                      texto="Salvar"
                      disabled={
                        salvando ||
                        this.state.carregandoHistorico ||
                        !this.horariosValidos()
                      }
                      type={BUTTON_TYPE.SUBMIT}
                      style={BUTTON_STYLE.GREEN_OUTLINE}
                    />
                  )}
                </section>
              </div>
              {vinculosDeHorarios.map((vinculo, indicePeriodo) => (
                <CartaoPeriodo
                  key={vinculo.periodo_escolar.uuid}
                  vinculo={vinculo}
                  indicePeriodo={indicePeriodo}
                  salvando={salvando}
                  aoEditar={this.abrirConfirmacaoEdicao}
                  aoAlterarHoraInicio={this.obterHoraInicio}
                  aoAlterarHoraFim={this.obterHoraFim}
                />
              ))}
            </article>
            <ModalHistoricoHorarioDeFornecimentoDeAlimentacao
              exibir={this.state.exibirModalHistorico}
              historico={this.state.historico}
              aoFechar={this.fecharHistorico}
            />
            <ModalPadraoSimNao
              showModal={exibirModalConfirmacao}
              closeModal={this.fecharConfirmacao}
              tituloModal="Salvar"
              descricaoModal="Deseja Salvar as informações de Horário de Fornecimento de Alimentação?"
              funcaoSim={this.enviarHorarios}
              desabilitaSim={salvando}
            />
            <ModalPadraoSimNao
              showModal={exibirModalEdicao}
              closeModal={this.fecharConfirmacaoEdicao}
              tituloModal="Editar Horário de Fornecimento de Alimentação"
              descricaoModal={
                <p className="mb-0">Deseja continuar com a edição?</p>
              }
              funcaoSim={this.confirmarEdicao}
              desabilitaSim={salvando}
            />
          </form>
        )}
      />
    );
  }
}

export default CadastroHorarioComboAlimentacao;
