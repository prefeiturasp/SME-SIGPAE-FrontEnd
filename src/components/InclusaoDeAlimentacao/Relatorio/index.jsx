import { Spin } from "antd";
import { Botao } from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import ModalAutorizarAposQuestionamento from "src/components/Shareable/ModalAutorizarAposQuestionamento";
import ModalMarcarConferencia from "src/components/Shareable/ModalMarcarConferencia";
import RelatorioHistoricoJustificativaEscola from "src/components/Shareable/RelatorioHistoricoJustificativaEscola";
import RelatorioHistoricoQuestionamento from "src/components/Shareable/RelatorioHistoricoQuestionamento";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import { DRE } from "src/configs/constants";
import {
  statusEnum,
  TIPO_PERFIL,
  TIPO_SOLICITACAO,
} from "src/constants/shared";
import { MeusDadosContext } from "src/context/MeusDadosContext";
import {
  getDataObj,
  prazoDoPedidoMensagem,
  usuarioEhEscolaTerceirizadaQualquerPerfil,
  visualizaBotoesDoFluxo,
} from "src/helpers/utilities";
import HTTP_STATUS from "http-status-codes";
import React, { useContext, useEffect, useState } from "react";
import { Form } from "react-final-form";
import { getInclusaoDeAlimentacao } from "src/services/inclusaoDeAlimentacao";
import { getDiasUteis } from "src/services/diasUteis.service";
import { CorpoRelatorio } from "./componentes/CorpoRelatorio";
import { HistoricoCancelamento } from "./componentes/HistoricoCancelamento";
import { HistoricoAlteracao } from "./componentes/HistoricoAlteracao";
import { ModalCancelarInclusaoContinua } from "./componentes/ModalCancelarInclusaoContinua";
import {
  exibeBotaoAprovar,
  exibeBotaoNaoAprovar,
  exibirBotaoMarcarConferencia,
  exibirBotaoQuestionamento,
  exibirModalAutorizacaoAposQuestionamento,
} from "src/components/GestaoDeAlimentacao/Relatorios/logicaExibirBotoes.helper";

export const Relatorio = ({ ...props }) => {
  const { meusDados } = useContext(MeusDadosContext);

  const [uuid, setUuid] = useState();
  const [tipoSolicitacao, setTipoSolicitacao] = useState();
  const [inclusaoDeAlimentacao, setInclusaoDeAlimentacao] = useState();
  const [prazoMensagem, setPrazoMensagem] = useState();
  const [respostaSimNao, setRespostaSimNao] = useState();

  const [showNaoAprovaModal, setShowNaoAprovaModal] = useState(false);
  const [showAutorizarModal, setShowAutorizarModal] = useState(false);
  const [showModalCodaeAutorizar, setShowModalCodaeAutorizar] = useState(false);
  const [showModalMarcarConferencia, setShowModalMarcarConferencia] =
    useState(false);
  const [showQuestionamentoModal, setShowQuestionamentoModal] = useState(false);

  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [erro, setErro] = useState("");
  const [proximosDoisDiasUteis, setProximosDoisDiasUteis] = useState(null);

  const {
    endpointAprovaSolicitacao,
    visao,
    textoBotaoNaoAprova,
    textoBotaoAprova,
    endpointNaoAprovaSolicitacao,
    endpointQuestionamento,
    ModalNaoAprova,
    ModalQuestionamento,
    motivosDREnaoValida,
    ModalCodaeAutoriza,
    toastAprovaMensagem,
    toastAprovaMensagemErro,
  } = props;

  const getSolicitacaoAsync = async (
    uuid_ = uuid,
    tipoSolicitacao_ = tipoSolicitacao,
  ) => {
    setLoading(true);
    const response = await getInclusaoDeAlimentacao(uuid_, tipoSolicitacao_);
    if (response.status === HTTP_STATUS.OK) {
      setInclusaoDeAlimentacao(response.data);
      setPrazoMensagem(prazoDoPedidoMensagem(response.data.prioridade));
    } else {
      setErro(
        "Erro ao carregar Inclusão de Alimentação. Tente novamente mais tarde.",
      );
    }
    setLoading(false);
  };

  const getDiasUteisAsync = async () => {
    const response = await getDiasUteis({
      escola_uuid: meusDados.vinculo_atual.instituicao.uuid,
    });
    if (response.status === HTTP_STATUS.OK) {
      const [ano, mes, dia] = response.data.proximos_dois_dias_uteis.split("-");
      setProximosDoisDiasUteis(
        new Date(Number(ano), Number(mes) - 1, Number(dia)),
      );
    }
  };

  useEffect(() => {
    if (meusDados && usuarioEhEscolaTerceirizadaQualquerPerfil()) {
      getDiasUteisAsync();
    }
  }, [meusDados]);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const uuid_ = urlParams.get("uuid");
    const tipoSolicitacao_ = urlParams.get("tipoSolicitacao");

    if (!uuid_) {
      setErro(
        "Parâmetro `uuid` é obrigatório na URL para carregar a página corretamente.",
      );
      return;
    }

    if (!tipoSolicitacao_) {
      setErro(
        "Parâmetro `tipoSolicitacao` é obrigatório na URL para carregar a página corretamente.",
      );
      return;
    }

    setUuid(uuid_);
    setTipoSolicitacao(tipoSolicitacao_);
    getSolicitacaoAsync(uuid_, tipoSolicitacao_);
  }, []);

  const onSubmit = async (values) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const response = await endpointAprovaSolicitacao(
        uuid,
        values.justificativa,
        tipoSolicitacao,
      );
      if (response.status === HTTP_STATUS.OK) {
        toastSuccess(toastAprovaMensagem);
        await getSolicitacaoAsync();
      } else {
        toastError(toastAprovaMensagemErro);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const BotaoMarcarConferencia = () => {
    return (
      <Botao
        texto="Marcar Conferência"
        type={BUTTON_TYPE.BUTTON}
        style={BUTTON_STYLE.GREEN}
        className="ms-3"
        onClick={() => {
          setShowModalMarcarConferencia(true);
        }}
        disabled={loading}
      />
    );
  };

  const ehEscolaEInclusaoContinua = () => {
    return (
      usuarioEhEscolaTerceirizadaQualquerPerfil() &&
      tipoSolicitacao === TIPO_SOLICITACAO.SOLICITACAO_CONTINUA
    );
  };

  const ComponenteModalNaoAprova = ehEscolaEInclusaoContinua()
    ? ModalCancelarInclusaoContinua
    : ModalNaoAprova;

  const exibirAlterar = (() => {
    if (
      !ehEscolaEInclusaoContinua() ||
      !inclusaoDeAlimentacao?.data_inicial ||
      !proximosDoisDiasUteis
    )
      return false;
    const [dia, mes, ano] = inclusaoDeAlimentacao.data_inicial.split("/");
    const dataInicial = new Date(Number(ano), Number(mes) - 1, Number(dia));
    return proximosDoisDiasUteis > dataInicial;
  })();

  const todasQPCanceladasOuEncerradas =
    ehEscolaEInclusaoContinua() &&
    !!inclusaoDeAlimentacao?.quantidades_periodo?.length &&
    inclusaoDeAlimentacao.quantidades_periodo.every(
      (qp) => qp.cancelado || qp.encerrado_a_partir_de,
    );

  const dataFinalJaPassou = (() => {
    if (!ehEscolaEInclusaoContinua() || !inclusaoDeAlimentacao?.data_final) {
      return false;
    }

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    return getDataObj(inclusaoDeAlimentacao.data_final) < hoje;
  })();

  const tipoPerfil = localStorage.getItem("tipo_perfil");

  const obterEndpoint = () => {
    if (tipoSolicitacao === TIPO_SOLICITACAO.SOLICITACAO_CEI)
      return "inclusoes-alimentacao-da-cei";
    if (tipoSolicitacao === TIPO_SOLICITACAO.SOLICITACAO_NORMAL)
      return "grupos-inclusao-alimentacao-normal";
    return "inclusoes-alimentacao-continua";
  };
  return (
    <div className="report">
      {ModalNaoAprova && showNaoAprovaModal && (
        <ComponenteModalNaoAprova
          showModal={showNaoAprovaModal}
          closeModal={() => setShowNaoAprovaModal(false)}
          endpoint={endpointNaoAprovaSolicitacao}
          solicitacao={inclusaoDeAlimentacao}
          loadSolicitacao={getSolicitacaoAsync}
          resposta_sim_nao={respostaSimNao}
          uuid={uuid}
          tipoSolicitacao={tipoSolicitacao}
          motivosDREnaoValida={motivosDREnaoValida}
          exibirAlterar={exibirAlterar}
        />
      )}
      {ModalQuestionamento && (
        <ModalQuestionamento
          closeModal={() => setShowQuestionamentoModal(false)}
          showModal={showQuestionamentoModal}
          uuid={uuid}
          loadSolicitacao={getSolicitacaoAsync}
          resposta_sim_nao={respostaSimNao}
          endpoint={endpointQuestionamento}
          tipoSolicitacao={tipoSolicitacao}
        />
      )}
      {inclusaoDeAlimentacao && (
        <ModalMarcarConferencia
          showModal={showModalMarcarConferencia}
          closeModal={() => setShowModalMarcarConferencia(false)}
          onMarcarConferencia={getSolicitacaoAsync}
          uuid={uuid}
          endpoint={obterEndpoint()}
        />
      )}
      {ModalCodaeAutoriza && (
        <ModalCodaeAutoriza
          showModal={showModalCodaeAutorizar}
          loadSolicitacao={getSolicitacaoAsync}
          closeModal={() => setShowModalCodaeAutorizar(false)}
          endpoint={endpointAprovaSolicitacao}
          uuid={uuid}
          ehInclusao={true}
          tipoSolicitacao={tipoSolicitacao}
        />
      )}
      {erro && <div>{erro}</div>}
      {!erro && (
        <Spin tip="Carregando..." spinning={loading || !inclusaoDeAlimentacao}>
          {inclusaoDeAlimentacao && (
            <Form onSubmit={onSubmit}>
              {({ handleSubmit, values, submitting }) => (
                <form onSubmit={handleSubmit}>
                  {endpointAprovaSolicitacao && (
                    <ModalAutorizarAposQuestionamento
                      showModal={showAutorizarModal}
                      loadSolicitacao={getSolicitacaoAsync}
                      closeModal={() => setShowAutorizarModal(false)}
                      endpoint={endpointAprovaSolicitacao}
                      uuid={uuid}
                      tipoSolicitacao={tipoSolicitacao}
                    />
                  )}
                  <span className="page-title">
                    Inclusão de Alimentação - Solicitação #{" "}
                    {inclusaoDeAlimentacao.id_externo}
                  </span>
                  <div className="card mt-3">
                    <div className="card-body">
                      <CorpoRelatorio
                        inclusaoDeAlimentacao={inclusaoDeAlimentacao}
                        solicitacoesSimilares={
                          inclusaoDeAlimentacao.solicitacoes_similares
                        }
                        prazoDoPedidoMensagem={prazoMensagem}
                        tipoSolicitacao={tipoSolicitacao}
                        meusDados={meusDados}
                      />
                      <HistoricoCancelamento
                        inclusaoDeAlimentacao={inclusaoDeAlimentacao}
                      />
                      <HistoricoAlteracao
                        inclusaoDeAlimentacao={inclusaoDeAlimentacao}
                      />
                      {inclusaoDeAlimentacao.status !== "ESCOLA_CANCELOU" && (
                        <RelatorioHistoricoJustificativaEscola
                          solicitacao={inclusaoDeAlimentacao}
                        />
                      )}
                      <RelatorioHistoricoQuestionamento
                        solicitacao={inclusaoDeAlimentacao}
                      />
                      {visualizaBotoesDoFluxo(inclusaoDeAlimentacao) && (
                        <div className="row mt-4 me-3">
                          <div className="col-12 text-end">
                            {exibeBotaoNaoAprovar(
                              inclusaoDeAlimentacao,
                              textoBotaoNaoAprova,
                            ) && (
                              <Botao
                                texto={`${textoBotaoNaoAprova}${ehEscolaEInclusaoContinua() && exibirAlterar && inclusaoDeAlimentacao.status === "CODAE_AUTORIZADO" ? "/Alterar" : ""}`}
                                className="ms-3"
                                onClick={() => {
                                  setRespostaSimNao("Não");
                                  setShowNaoAprovaModal(true);
                                }}
                                type={BUTTON_TYPE.BUTTON}
                                style={BUTTON_STYLE.GREEN_OUTLINE}
                                disabled={
                                  todasQPCanceladasOuEncerradas ||
                                  dataFinalJaPassou
                                }
                              />
                            )}
                            {exibeBotaoAprovar(
                              inclusaoDeAlimentacao,
                              visao,
                              textoBotaoAprova,
                            ) && (
                              <Botao
                                texto={textoBotaoAprova}
                                type={BUTTON_TYPE.BUTTON}
                                onClick={() => {
                                  if (visao === DRE) {
                                    onSubmit(values);
                                  } else if (
                                    exibirModalAutorizacaoAposQuestionamento(
                                      inclusaoDeAlimentacao,
                                      visao,
                                    )
                                  ) {
                                    setShowAutorizarModal(true);
                                  } else {
                                    setShowModalCodaeAutorizar(true);
                                  }
                                }}
                                disabled={submitting || isSubmitting}
                                style={BUTTON_STYLE.GREEN}
                                className="ms-3"
                              />
                            )}
                            {exibirBotaoQuestionamento(
                              inclusaoDeAlimentacao,
                              visao,
                              tipoPerfil,
                            ) && (
                              <>
                                {inclusaoDeAlimentacao.status ===
                                  statusEnum.CODAE_QUESTIONADO &&
                                tipoPerfil === TIPO_PERFIL.TERCEIRIZADA ? (
                                  <Botao
                                    key="1"
                                    texto="Não"
                                    type={BUTTON_TYPE.BUTTON}
                                    onClick={() => {
                                      setRespostaSimNao("Não");
                                      setShowQuestionamentoModal(true);
                                    }}
                                    style={BUTTON_STYLE.GREEN_OUTLINE}
                                    className="ms-3"
                                  />
                                ) : (
                                  <></>
                                )}
                                <Botao
                                  key="2"
                                  texto={
                                    tipoPerfil ===
                                    TIPO_PERFIL.GESTAO_ALIMENTACAO_TERCEIRIZADA
                                      ? "Questionar"
                                      : "Sim"
                                  }
                                  type={BUTTON_TYPE.BUTTON}
                                  onClick={() => {
                                    setRespostaSimNao("Sim");
                                    setShowQuestionamentoModal(true);
                                  }}
                                  style={BUTTON_STYLE.GREEN}
                                  className="ms-3"
                                />
                              </>
                            )}
                            {exibirBotaoMarcarConferencia(
                              inclusaoDeAlimentacao,
                              visao,
                            ) && (
                              <div className="form-group float-end mt-4">
                                {inclusaoDeAlimentacao.terceirizada_conferiu_gestao ? (
                                  <label className="ms-3 conferido">
                                    <i className="fas fa-check me-2" />
                                    {"Solicitação Conferida"}
                                  </label>
                                ) : (
                                  <BotaoMarcarConferencia
                                    uuid={inclusaoDeAlimentacao.uuid}
                                  />
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </form>
              )}
            </Form>
          )}
        </Spin>
      )}
    </div>
  );
};
