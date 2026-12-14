import React, { useState, useEffect } from "react";
import { Modal } from "antd";
import { truncarString, usuarioEhCogestorDRE } from "src/helpers/utilities";

import "./styles.scss";
import {
  documentoAnaliseSensorial,
  medicaoInicialExportarOcorrenciasPDF,
  medicaoInicialExportarOcorrenciasXLSX,
} from "src/services/relatorios";
import { BUTTON_ICON, BUTTON_STYLE } from "../Botao/constants";
import Botao from "../Botao";

const STATUS_VALIDOS_DOWNLOAD = [
  "Enviado pela UE",
  "Corrigido para DRE",
  "Corrigido para CODAE",
  "Terceirizada respondeu a análise",
];

const retornaIniciais = (log) => {
  const nome = log.usuario.nome.split(" ");
  let iniciais = "";
  nome.forEach((n, index) => {
    if (index <= 1) {
      iniciais = iniciais.concat(n.charAt(0)).toUpperCase();
    }
  });
  return iniciais;
};

const getAnexo = (log, ehExcel = false) => {
  if (!STATUS_VALIDOS_DOWNLOAD.includes(log.status_evento_explicacao)) {
    return "";
  }
  const tipoSolicitacao = log.tipo_solicitacao_explicacao;
  if (tipoSolicitacao === "Solicitação de medição inicial") {
    return (
      log.anexos.find((anexo) =>
        anexo.nome.toLowerCase().includes(ehExcel ? "xls" : "pdf"),
      ) || ""
    );
  }
  if (tipoSolicitacao === "Homologação de Produto" && log.anexos.length > 0) {
    return log.anexos[0];
  }
  return "";
};

const getTitulo = (log) => {
  if (!log) return undefined;
  if (log.status_evento_explicacao === "Correção solicitada") {
    return "Devolvido para ajustes pela DRE";
  }
  if (
    usuarioEhCogestorDRE() &&
    log.status_evento_explicacao === "Enviado pela UE"
  ) {
    return "Recebido para análise";
  }
  return log.status_evento_explicacao;
};

const obterRotuloJustificativa = (statusEvento) => {
  if (
    [
      "CODAE cancelou solicitação de correção",
      "Terceirizada cancelou solicitação de correção",
    ].includes(statusEvento)
  ) {
    return "Nome do Produto: ";
  }
  if (
    !["Vínculo do Edital ao Produto", "CODAE Atualizou o protocolo"].includes(
      statusEvento,
    )
  ) {
    return "Justificativa: ";
  }
  return null;
};

const DetalheLogProduto = ({ dadosProduto }) => (
  <article className="dados-do-produto-historico">
    <div className="dados-do-produto-empresa-container">
      <div className="dados-do-produto-empresa-label">Empresa:</div>
      <div className="dados-do-produto-empresa-valor">
        {dadosProduto.empresa}
      </div>
    </div>
    <div className="dados-do-produto-criado-em-container">
      <div className="dados-do-produto-criado-em-label">Criado em:</div>
      <div className="dados-do-produto-criado-em-valor">
        {dadosProduto.criado_em.split(" ")[0] +
          " - " +
          dadosProduto.criado_em.split(" ")[1]}
      </div>
    </div>
    <div className="dados-do-produto-produto-container">
      <div className="dados-do-produto-produto-label">Produto:</div>
      <div className="dados-do-produto-produto-valor">
        {dadosProduto.produto}
      </div>
    </div>
    <div className="dados-do-produto-marca-fabricante-container">
      <div className="dados-do-produto-marca-container">
        <div className="dados-do-produto-marca-label">Marca:</div>
        <div className="dados-do-produto-marca-valor">{dadosProduto.marca}</div>
      </div>
      <div className="dados-do-produto-fabricante-container">
        <div className="dados-do-produto-fabricante-label">Fabricante:</div>
        <div className="dados-do-produto-fabricante-valor">
          {dadosProduto.fabricante}
        </div>
      </div>
    </div>
    <div className="dados-do-produto-dieta-especial-container">
      <div className="dados-do-produto-dieta-especial-label">
        O produto se destina à alimentação de alunos com dieta especial?
      </div>
      <div className="dados-do-produto-dieta-especial-valor">
        {dadosProduto.eh_para_alunos_com_dieta ? "SIM" : "NÃO"}
      </div>
    </div>
    <div className="dados-do-produto-componentes-container">
      <div className="dados-do-produto-componentes-label">
        Componentes do Produto:
      </div>
      <div className="dados-do-produto-componentes-valor">
        {dadosProduto.componentes}
      </div>
    </div>
  </article>
);

const RodapeDownloadLog = ({ logSelecionado }) => {
  if (
    logSelecionado === null ||
    !STATUS_VALIDOS_DOWNLOAD.includes(logSelecionado.status_evento_explicacao)
  ) {
    return null;
  }

  return (
    <footer className="footer-historico">
      <article>
        {logSelecionado.status_evento_explicacao ===
        "Terceirizada respondeu a análise" ? (
          <Botao
            className="download-documento-entrega"
            style={BUTTON_STYLE.GREEN}
            texto="Download do documento de entrega"
            onClick={() => {
              const anexo = getAnexo(logSelecionado);
              documentoAnaliseSensorial(anexo.arquivo_url);
            }}
          />
        ) : (
          getAnexo(logSelecionado) && (
            <div className="row">
              <div className="col-6">
                <Botao
                  className="download-ocorrencias"
                  style={BUTTON_STYLE.GREEN}
                  icon={BUTTON_ICON.FILE_PDF}
                  texto="Formulário PDF"
                  onClick={() => {
                    const anexo = getAnexo(logSelecionado);
                    medicaoInicialExportarOcorrenciasPDF(anexo.arquivo_url);
                  }}
                />
              </div>
              <div className="col-6">
                <Botao
                  className="download-ocorrencias"
                  style={BUTTON_STYLE.GREEN}
                  icon={BUTTON_ICON.FILE_EXCEL}
                  texto="Formulário Excel"
                  onClick={() => {
                    const anexo = getAnexo(logSelecionado, true);
                    medicaoInicialExportarOcorrenciasXLSX(
                      anexo.arquivo_url,
                      anexo.nome,
                    );
                  }}
                />
              </div>
            </div>
          )
        )}
      </article>
    </footer>
  );
};

const ModalHistorico = ({
  visible,
  onOk,
  onCancel,
  getHistorico,
  titulo,
  logs: logsProps,
  motivoNegacao,
  justificativaNegacao,
  printHistorico,
  renderizarAcoesLog,
}) => {
  const [logs, setLogs] = useState([]);
  const [logSelecionado, setLogSelecionado] = useState(null);

  useEffect(() => {
    setLogs(logsProps);
  }, [logsProps]);

  useEffect(() => {
    const historico = getHistorico();
    if (
      logs.length !== historico.length ||
      logs[0]?.criado_em !== historico[0]?.criado_em ||
      logs[logs.length - 1]?.criado_em !==
        historico[historico.length - 1]?.criado_em
    ) {
      setLogs(historico);
      setLogSelecionado(null);
    }
  }, []);

  const itemLogAtivo = (index, ativo) => {
    const logs_ = [...logs];
    logs_.forEach((log) => {
      log.ativo = false;
    });

    if (!ativo) {
      logs_[index].ativo = true;
      setLogSelecionado(logs_[index]);
    } else {
      setLogSelecionado(null);
    }

    setLogs(logs_);
  };

  const acoesLog =
    logSelecionado && renderizarAcoesLog
      ? renderizarAcoesLog(logSelecionado)
      : null;

  const customStyle =
    logSelecionado?.status_evento_explicacao &&
    (STATUS_VALIDOS_DOWNLOAD.includes(
      logSelecionado.status_evento_explicacao,
    ) ||
      acoesLog)
      ? { maxHeight: "200px" }
      : { maxHeight: "250px" };

  const rotuloJustificativa = logSelecionado
    ? obterRotuloJustificativa(logSelecionado.status_evento_explicacao)
    : null;

  return (
    <Modal
      title={titulo || "Histórico"}
      open={visible}
      onOk={onOk}
      okText={"Fechar"}
      cancelText={"Cancelar"}
      onCancel={onCancel}
      width={800}
      maskClosable={false}
      cancelButtonProps={{ style: { background: "white", onHover: "none" } }}
      okButtonProps={{
        style: { background: "#198459", borderColor: "#198459" },
      }}
      footer={[
        <Botao
          key="imprimir"
          texto="Imprimir"
          style={BUTTON_STYLE.GREEN_OUTLINE}
          className="me-3"
          onClick={() => {
            if (printHistorico) {
              printHistorico();
            }
          }}
        />,
        <Botao
          key="fechar"
          type="button"
          className="me-2"
          style={BUTTON_STYLE.GREEN}
          onClick={onOk}
          texto={"Fechar"}
        />,
      ]}
    >
      <section className="body-modal-produto">
        <div>Usuário</div>
        <div>Ações</div>
        <article className="list-logs">
          <section className="body-logs">
            {logs.map((log, index) => {
              const { ativo } = log;
              const iniciais = retornaIniciais(log);
              const tipoUsuario = log.usuario.nome;

              return (
                <div
                  key={index}
                  className={`${ativo && "ativo-item"} grid-item-log`}
                  data-testid={`log-item-${index}`}
                  onClick={() => {
                    itemLogAtivo(index, ativo);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      itemLogAtivo(index, ativo);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-pressed={Boolean(ativo)}
                >
                  <div className="usuario">
                    <div>{iniciais}</div>
                  </div>
                  <div className="descricao">
                    <div
                      className="descicao-titulo"
                      title={log.status_evento_explicacao}
                    >
                      {truncarString(getTitulo(log), 19)}
                    </div>
                    <div className="break-column" />
                    <div className="descicao-entidade">{tipoUsuario}</div>
                  </div>
                  <div className="descricao">
                    <div className="hora">{log.criado_em.split(" ")[0]}</div>
                    <div className="hora">{log.criado_em.split(" ")[1]}</div>
                  </div>
                </div>
              );
            })}
          </section>
        </article>
        <article className="detail-log">
          <div />

          <div className="container-historico">
            <header>
              <div />
              {logSelecionado !== null ? (
                <div className="descricao-do-log">
                  <div className="header-log">
                    <div className="usuario">
                      <div>{retornaIniciais(logSelecionado)}</div>
                    </div>
                    <div className="nome-fantasia-empresa">
                      {logSelecionado.usuario.nome}
                    </div>
                    <div>
                      <div>{logSelecionado.criado_em.split(" ")[0]}</div>
                      <div>{logSelecionado.criado_em.split(" ")[1]}</div>
                    </div>
                  </div>
                  <div className="body-log-item" style={customStyle}>
                    <header>{getTitulo(logSelecionado)}</header>
                    <section>
                      {logSelecionado.dados_produto ? (
                        <DetalheLogProduto
                          dadosProduto={logSelecionado.dados_produto}
                        />
                      ) : (
                        <article>
                          {logSelecionado.usuario.tipo_usuario ===
                          "terceirizada" ? (
                            <div>CPF: {logSelecionado.usuario.cpf}</div>
                          ) : (
                            <div>
                              RF: {logSelecionado.usuario.registro_funcional}
                            </div>
                          )}
                          <div className="criado-em">
                            <div>Data:</div>
                            <div>{logSelecionado.criado_em.split(" ")[0]}</div>
                          </div>
                        </article>
                      )}
                      {motivoNegacao &&
                        [
                          "CODAE negou a Alteração de UE",
                          "CODAE negou cancelamento",
                        ].includes(logSelecionado.status_evento_explicacao) && (
                          <article>
                            <>
                              <div>Motivo:</div>
                              <div>
                                <p>{motivoNegacao}</p>
                              </div>
                            </>
                          </article>
                        )}
                      <article
                        className={
                          logSelecionado.dados_produto
                            ? "preenchimento preenchimento-dados-produto"
                            : "preenchimento"
                        }
                      >
                        {logSelecionado.justificativa !== "" && (
                          <>
                            {rotuloJustificativa && (
                              <div>{rotuloJustificativa}</div>
                            )}
                            <div
                              className={
                                logSelecionado.dados_produto
                                  ? "log-selecionado-justificativa-valor"
                                  : undefined
                              }
                              dangerouslySetInnerHTML={{
                                __html: logSelecionado.justificativa,
                              }}
                            />
                          </>
                        )}
                        {logSelecionado.justificativa === "" &&
                          justificativaNegacao &&
                          [
                            "CODAE negou a Alteração de UE",
                            "CODAE negou cancelamento",
                          ].includes(
                            logSelecionado.status_evento_explicacao,
                          ) && (
                            <>
                              <div>Justificativa: </div>
                              <div
                                dangerouslySetInnerHTML={{
                                  __html: justificativaNegacao,
                                }}
                              />
                            </>
                          )}
                      </article>
                    </section>
                  </div>
                </div>
              ) : (
                <div />
              )}
            </header>
            {acoesLog && (
              <footer className="footer-historico">
                <article>{acoesLog}</article>
              </footer>
            )}
            <RodapeDownloadLog logSelecionado={logSelecionado} />
          </div>
        </article>
      </section>
    </Modal>
  );
};

export default ModalHistorico;
