import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Spin } from "antd";
import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_ICON,
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import { FluxoDeStatusPreRecebimento } from "src/components/Shareable/FluxoDeStatusPreRecebimento";
import { ModalAssinaturaUsuario } from "src/components/Shareable/ModalAssinaturaUsuario";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import { MSG_SENHA_INVALIDA } from "src/components/screens/helper";
import {
  fiscalAssinaTermo,
  getTermoRecebimentoProvisorio,
  imprimirTermoRecebimentoProvisorio,
} from "src/services/posRecebimento.service";
import {
  PAINEL_ASSINATURA_TERMOS_RECEBIMENTO,
  POS_RECEBIMENTO,
  TERMO_RECEBIMENTO_PROVISORIO,
} from "src/configs/constants";
import {
  formataMilharDecimal,
  usuarioPodeBaixarTermoRecebimentoProvisorio,
} from "src/helpers/utilities";
import HTTP_STATUS from "http-status-codes";
import { Parser } from "html-to-react";
import { CronogramaTermoItem, TermoRecebimentoDetalhe } from "../../interfaces";
import { STATUS_ASSINATURAS_CONCLUIDAS } from "../../constants";
import "./styles.scss";

const htmlParser = Parser();

const montarObjetoContrato = (
  cronogramas: CronogramaTermoItem[],
): React.ReactNode => {
  const itens = (cronogramas ?? []).filter(
    (item) => item.cronograma?.ficha_tecnica?.produto?.nome,
  );

  if (itens.length === 0) return null;

  return (
    <>
      Aquisição de{" "}
      {itens.map((item, index) => {
        // Junção: ", " entre os itens e " e " antes do último.
        let separador;
        if (index === 0) {
          separador = "";
        } else if (index === itens.length - 1) {
          separador = " e ";
        } else {
          separador = ", ";
        }
        const abreviacao = item.cronograma.unidade_medida?.abreviacao;
        const unidade = abreviacao ? ` ${abreviacao}` : "";
        return (
          <React.Fragment key={item.cronograma.uuid ?? index}>
            {separador}
            <b>
              {formataMilharDecimal(item.quantidade_total_recebida)}
              {unidade}
            </b>{" "}
            de <b>{item.cronograma.ficha_tecnica.produto.nome}</b>
          </React.Fragment>
        );
      })}
      , para atendimento ao Programa Nacional de Alimentação Escolar - PNAE.
    </>
  );
};

const DetalharTermoRecebimentoProvisorio: React.FC = () => {
  const urlParams = new URLSearchParams(window.location.search);
  const uuid = urlParams.get("uuid");
  const navigate = useNavigate();
  const [termo, setTermo] = useState<TermoRecebimentoDetalhe | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [showModalAssinatura, setShowModalAssinatura] = useState(false);
  const [loadingAssinatura, setLoadingAssinatura] = useState(false);
  const [carregandoPdf, setCarregandoPdf] = useState(false);

  const getDetalhes = async () => {
    if (uuid) {
      setCarregando(true);
      try {
        const response = await getTermoRecebimentoProvisorio(uuid);
        if (response.status === HTTP_STATUS.OK) {
          setTermo(response.data);
        }
      } catch {
        // Erro ao carregar termo de recebimento provisório
      } finally {
        setCarregando(false);
      }
    }
  };

  useEffect(() => {
    getDetalhes();
  }, [uuid]);

  const handleBack = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    navigate(`/${POS_RECEBIMENTO}/${TERMO_RECEBIMENTO_PROVISORIO}`);
  };

  const baixarTermoEmPdf = async () => {
    if (!termo?.uuid) return;
    setCarregandoPdf(true);
    try {
      await imprimirTermoRecebimentoProvisorio(termo.uuid);
    } finally {
      setCarregandoPdf(false);
    }
  };

  const assinaturasConcluidas =
    !!termo && STATUS_ASSINATURAS_CONCLUIDAS.includes(termo.status);
  const podeBaixarTermo = usuarioPodeBaixarTermoRecebimentoProvisorio();

  const handleAssinar = async (password: string) => {
    if (!uuid) return;
    setLoadingAssinatura(true);
    try {
      const response = await fiscalAssinaTermo(uuid, password);
      if (response.status === HTTP_STATUS.OK) {
        setShowModalAssinatura(false);
        setLoadingAssinatura(false);
        navigate(`/${POS_RECEBIMENTO}/${PAINEL_ASSINATURA_TERMOS_RECEBIMENTO}`);
        toastSuccess("Termo de Recebimento Provisório assinado com sucesso!");
      }
    } catch (error) {
      setLoadingAssinatura(false);
      if (error.response?.status === HTTP_STATUS.UNAUTHORIZED) {
        toastError(MSG_SENHA_INVALIDA);
      } else {
        toastError(
          error.response?.data?.detail ||
            "Ocorreu um erro ao assinar o Termo de Recebimento Provisório",
        );
      }
    }
  };

  return (
    <Spin tip="Carregando..." spinning={!termo || carregando}>
      <div className="card mt-3 card-detalhar-cronograma-semanal">
        <div className="card-body">
          {termo && (
            <div>
              {termo.logs && termo.logs.length > 0 && (
                <div className="row my-4">
                  <p className="head-green">
                    <b>Fluxo de Assinaturas do Termo</b>
                  </p>
                  <FluxoDeStatusPreRecebimento listaDeStatus={termo.logs} />
                </div>
              )}

              <div className="row detalhar-head my-3">
                <div>
                  <p>
                    <b>EMPRESA CONTRATADA:</b>
                  </p>
                  <p className="head-green">{termo.empresa?.nome_fantasia}</p>
                </div>
              </div>

              <hr />

              <div className="row my-3">
                <p>
                  <b>CRONOGRAMAS:</b>
                </p>
                <p className="head-green">
                  {termo.cronogramas
                    ?.map((item) => item.cronograma?.numero)
                    .join(" | ")}
                </p>
              </div>

              <hr />

              <div className="row my-3">
                <p className="head-green">
                  <b>Objeto do Contrato:</b>
                </p>
                <p className="objeto-contrato">
                  {montarObjetoContrato(termo.cronogramas)}
                </p>
              </div>

              <div className="dados-contrato">
                <div className="row">
                  <div className="col-4">
                    <p>
                      <b>PROCESSO SEI Nº:</b>
                    </p>
                    <p>{termo.contrato?.processo}</p>
                  </div>
                  <div className="col-4">
                    <p>
                      <b>TC Nº:</b>
                    </p>
                    <p>{termo.contrato?.numero}</p>
                  </div>
                  <div className="col-4">
                    <p>
                      <b>VALOR DO CONTRATO:</b>
                    </p>
                    <p>R$ {formataMilharDecimal(termo.valor_contrato ?? 0)}</p>
                  </div>
                </div>

                <div className="row mt-3">
                  <div className="col-12">
                    <p>
                      <b>QUANTIDADE TOTAL RECEBIDA:</b>
                    </p>
                    {termo.cronogramas
                      ?.filter(
                        (item) => item.cronograma?.ficha_tecnica?.produto?.nome,
                      )
                      .map((item, index) => {
                        const abreviacao =
                          item.cronograma.unidade_medida?.abreviacao;
                        return (
                          <p key={item.cronograma.uuid ?? index}>
                            {item.cronograma.numero} -{" "}
                            {item.cronograma.ficha_tecnica.produto.nome}:{" "}
                            <b>
                              {formataMilharDecimal(
                                item.quantidade_total_recebida,
                              )}
                              {abreviacao ? ` ${abreviacao}` : ""}
                            </b>
                          </p>
                        );
                      })}
                  </div>
                </div>
              </div>

              <hr />

              <div className="row my-3">
                <div>
                  {termo.texto_termo && htmlParser.parse(termo.texto_termo)}
                </div>
              </div>

              <div className="mt-4 mb-4 d-flex justify-content-end">
                {podeBaixarTermo && (
                  <Botao
                    texto={
                      carregandoPdf ? (
                        <img
                          src="/assets/image/ajax-loader.gif"
                          alt="ajax-loader"
                        />
                      ) : (
                        "Termo em PDF"
                      )
                    }
                    dataTestId="termo-em-pdf"
                    type={BUTTON_TYPE.BUTTON}
                    style={BUTTON_STYLE.GREEN}
                    icon={BUTTON_ICON.FILE_PDF}
                    className="me-3"
                    onClick={baixarTermoEmPdf}
                    disabled={!assinaturasConcluidas || carregandoPdf}
                  />
                )}
                <Botao
                  texto="Voltar"
                  dataTestId="voltar"
                  type={BUTTON_TYPE.BUTTON}
                  style={BUTTON_STYLE.GREEN_OUTLINE}
                  className="me-3"
                  onClick={() => handleBack()}
                />
                {termo.pode_assinar && (
                  <Botao
                    texto="Assinar Termo"
                    dataTestId="assinar-termo"
                    type={BUTTON_TYPE.BUTTON}
                    style={BUTTON_STYLE.GREEN}
                    onClick={() => setShowModalAssinatura(true)}
                  />
                )}
              </div>

              <ModalAssinaturaUsuario
                show={showModalAssinatura}
                handleClose={() => setShowModalAssinatura(false)}
                handleSim={handleAssinar}
                loading={loadingAssinatura}
                titulo="Assinar Termo de Recebimento Provisório"
                texto="Você confirma a leitura das informações apresentadas no Termo de Recebimento Provisório?"
                textoBotao="Sim, Assinar Termo"
                segundoTitulo="Assinatura"
                placeholderSenha="Digite sua Senha"
              />
            </div>
          )}
        </div>
      </div>
    </Spin>
  );
};

export default DetalharTermoRecebimentoProvisorio;
