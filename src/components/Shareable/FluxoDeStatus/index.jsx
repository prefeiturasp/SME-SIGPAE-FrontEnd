import React from "react";
import {
  existeAlgumStatusFimDeFluxo,
  tipoDeStatusClasse,
  formatarLogs,
} from "./helper";
import "./style.scss";
import { deepCopy } from "../../../helpers/utilities";
import { TIPO_PERFIL } from "../../../constants/shared";
import { useEffect, useState, useRef } from "react";

const getTituloPorStatusEvento = (log, ehGestaoAlimentacao) => {
  if (log.status_evento_explicacao === "Escola solicitou cancelamento") {
    return "Escola solicitou cancelamento";
  }
  if (
    log.status_evento_explicacao === "Escola cancelou" &&
    log.usuario.tipo_usuario === "escola"
  ) {
    return "Escola cancelou";
  }
  if (
    log.status_evento_explicacao === "Escola cancelou" &&
    !ehGestaoAlimentacao
  ) {
    return "CODAE autorizou cancelamento";
  }
  if (log.status_evento_explicacao === "Correção solicitada") {
    return "Devolvido para ajustes pela DRE";
  }
  if (log.status_evento_explicacao === "Correção solicitada pela CODAE") {
    return "Devolvido para ajustes pela CODAE";
  }
  return log.status_evento_explicacao;
};

export const FluxoDeStatus = (props) => {
  const {
    listaDeStatus,
    fluxo,
    eh_gestao_alimentacao = false,
    eh_medicao_inicial = false,
    eh_dieta_especial = false,
    nome_escola_origem = null,
    exibirSetasNavegacao = false,
  } = props;
  let cloneListaDeStatus = deepCopy(listaDeStatus);
  cloneListaDeStatus = formatarLogs(cloneListaDeStatus);
  const fluxoNaoFinalizado =
    cloneListaDeStatus && existeAlgumStatusFimDeFluxo(cloneListaDeStatus);
  let fluxoUtilizado =
    fluxo.length > cloneListaDeStatus.length ? fluxo : cloneListaDeStatus;
  let ultimoStatus = cloneListaDeStatus.slice(-1)[0];
  let temStatusDeAnaliseSensorialCancelada = false;

  const scrollRef = useRef(null);

  const scroll = (offset) => {
    scrollRef.current?.scrollBy({ left: offset, behavior: "smooth" });
  };

  if (eh_medicao_inicial && !listaDeStatus.length) {
    fluxoUtilizado = fluxo;
  }

  if (
    cloneListaDeStatus.length > fluxo.length &&
    ultimoStatus.status_evento_explicacao === "Solicitação Realizada"
  ) {
    fluxoUtilizado.push({
      status_evento_explicacao: "CODAE",
      status: "",
      criado_em: "",
      usuario: null,
    });
    temStatusDeAnaliseSensorialCancelada = true;
  }

  const fluxoUtilizadoEFormatado = fluxoUtilizado.map((log) => {
    let logFormatado = log;
    if (log.status_evento_explicacao === "Escola solicitou cancelamento") {
      logFormatado = "Escola solicitou cancelamento";
    }
    return logFormatado;
  });

  const [isOverflowing, setIsOverflowing] = useState(false);

  useEffect(() => {
    const scrollEl = scrollRef.current;
    if (scrollEl) {
      const hasOverflow = scrollEl.scrollWidth > scrollEl.clientWidth;
      setIsOverflowing(hasOverflow);
    }
  }, [fluxoUtilizadoEFormatado.length]);

  // Ajuste para mover o scroll de logs o mais pra direita possível
  useEffect(() => {
    const scrollContainer = scrollRef.current;
    if (scrollContainer) {
      setTimeout(() => {
        scrollContainer.scrollLeft = scrollContainer.scrollWidth;
      }, 200);
    }
  }, []);

  const getTitulo = (log) => {
    if (!log) {
      return;
    }
    if (
      log.justificativa &&
      log.justificativa === "A solicitação não foi validada em tempo hábil"
    ) {
      return log.justificativa;
    }
    return getTituloPorStatusEvento(log, eh_gestao_alimentacao);
  };

  const RFouCPF = (key, novoStatus) => {
    return cloneListaDeStatus[key].usuario.tipo_usuario === "terceirizada"
      ? `CPF: ${novoStatus.usuario.cpf}`
      : novoStatus.usuario.registro_funcional
        ? `RF: ${novoStatus.usuario.registro_funcional || "sem RF"}`
        : "";
  };

  const tipoPerfil = localStorage.getItem("tipo_perfil");

  return (
    <div
      className={`fluxo-status-wrapper ${
        exibirSetasNavegacao ? "fluxo-status-wrapper-com-setas" : ""
      }`}
    >
      {!exibirSetasNavegacao && isOverflowing && (
        <i
          className="fas fa-chevron-left seta-esquerda"
          onClick={() => scroll(-300)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              scroll(-300);
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Visualizar status anteriores"
        />
      )}

      {exibirSetasNavegacao && isOverflowing && (
        <button
          type="button"
          className="seta-navegacao seta-esquerda"
          onClick={() => scroll(-300)}
          aria-label="Visualizar status anteriores"
        >
          <i className="fas fa-arrow-left" />
        </button>
      )}

      <div className="fluxo-scroll-container" ref={scrollRef}>
        <ul
          className="progressbar-titles fluxos"
          data-testid="progressbar-titles"
        >
          {fluxoUtilizadoEFormatado.map((status, key) => (
            <li key={key}>
              {cloneListaDeStatus[key]
                ? getTitulo(cloneListaDeStatus[key])
                : status.titulo}
            </li>
          ))}
        </ul>

        <ul className="progressbar" data-testid="progressbar">
          {fluxoUtilizadoEFormatado.map((status, key) => {
            let novoStatus = cloneListaDeStatus[key] || status;
            const ehSolicitacaoRealizadaComDietaOrigem =
              eh_dieta_especial &&
              novoStatus.status_evento_explicacao === "Solicitação Realizada" &&
              Boolean(nome_escola_origem);
            return (
              <li
                key={key}
                className={`${
                  tipoDeStatusClasse(novoStatus) !== "pending"
                    ? tipoDeStatusClasse(novoStatus)
                    : fluxoNaoFinalizado || temStatusDeAnaliseSensorialCancelada
                      ? "pending"
                      : ""
                }`}
              >
                {novoStatus.criado_em}
                <br />
                {ehSolicitacaoRealizadaComDietaOrigem ? (
                  <span>{nome_escola_origem}</span>
                ) : (
                  !(
                    eh_dieta_especial &&
                    status.status_evento_explicacao === "CODAE negou" &&
                    [
                      TIPO_PERFIL.ESCOLA,
                      TIPO_PERFIL.DIRETORIA_REGIONAL,
                      TIPO_PERFIL.TERCEIRIZADA,
                      TIPO_PERFIL.SUPERVISAO_NUTRICAO,
                      TIPO_PERFIL.NUTRICAO_MANIFESTACAO,
                      TIPO_PERFIL.GESTAO_ALIMENTACAO_TERCEIRIZADA,
                      TIPO_PERFIL.CODAE_GABINETE,
                    ].includes(tipoPerfil)
                  ) &&
                  novoStatus.usuario && (
                    <span>
                      {RFouCPF(key, novoStatus)}
                      {RFouCPF(key, novoStatus) && <br />}
                      {novoStatus.usuario && novoStatus.usuario.nome}
                    </span>
                  )
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {!exibirSetasNavegacao && isOverflowing && (
        <i
          className="fas fa-chevron-right seta-direita"
          onClick={() => scroll(300)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              scroll(300);
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Visualizar próximos status"
        />
      )}

      {exibirSetasNavegacao && isOverflowing && (
        <button
          type="button"
          className="seta-navegacao seta-direita"
          onClick={() => scroll(300)}
          aria-label="Visualizar próximos status"
        >
          <i className="fas fa-arrow-right" />
        </button>
      )}
    </div>
  );
};
