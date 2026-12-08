import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import { ModalPadraoSimNao } from "src/components/Shareable/ModalPadraoSimNao";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import HTTP_STATUS from "http-status-codes";
import React, { useEffect, useState } from "react";
import {
  NavigateFunction,
  createSearchParams,
  useNavigate,
} from "react-router-dom";

import {
  LANCAMENTO_INICIAL,
  LANCAMENTO_MEDICAO_INICIAL,
  REGISTRAR_OCORRENCIAS,
} from "src/configs/constants";
import { ENVIRONMENT } from "src/constants/config";
import { EscolaSimplesInterface } from "src/interfaces/escola.interface";
import { buscarOcorrenciasDiretor } from "src/services/imr/relatorioFiscalizacaoTerceirizadas";
import { excluirOcorrenciasSolicitacaoMedicaoInicial } from "src/services/medicaoInicial/solicitacaoMedicaoInicial.service";

const EXIBIR_TEXTO_OCORRENCIAS_REGISTRADAS =
  !ENVIRONMENT.includes("production");

type BlocoOcorrenciasType = {
  comOcorrencias: string;
  setComOcorrencias: (_comOcorrencias: string) => void;
  errosAoSalvar: Array<{ erro: string; periodo_escolar: string }>;
  setErrosAoSalvar: (
    _errosAoSalvar: Array<{ erro: string; periodo_escolar: string }>,
  ) => void;
  ano: string;
  mes: string;
  escolaSimples: EscolaSimplesInterface;
  solicitacaoMedicaoInicialUuid: string;
};

export const BlocoOcorrencias = ({ ...props }: BlocoOcorrenciasType) => {
  const {
    comOcorrencias,
    setComOcorrencias,
    errosAoSalvar,
    setErrosAoSalvar,
    ano,
    mes,
    escolaSimples,
    solicitacaoMedicaoInicialUuid,
  } = props;

  const [temOcorrenciasRegistradas, setTemOcorrenciasRegistradas] =
    useState(false);
  const navigate: NavigateFunction = useNavigate();
  const [showModalAlterarAvaliacao, setShowModalAlterarAvaliacao] =
    useState(false);
  const [excluindoOcorrencias, setExcluindoOcorrencias] = useState(false);

  const removerErroDeOcorrencias = () => {
    setErrosAoSalvar(
      errosAoSalvar.filter((obj) => obj.periodo_escolar !== "OCORRENCIAS"),
    );
  };

  const aplicarServicoSemOcorrencias = () => {
    setComOcorrencias("false");
    removerErroDeOcorrencias();
  };

  const possuiOcorrenciasRegistradas = async (): Promise<boolean | null> => {
    const resposta = await buscarOcorrenciasDiretor({
      solicitacao_medicao_inicial: solicitacaoMedicaoInicialUuid,
      page: 1,
      page_size: 1,
    });
    if (resposta?.status !== HTTP_STATUS.OK) {
      return null;
    }
    return resposta.data.count > 0;
  };

  const onChangeSemOcorrencias = async () => {
    if (comOcorrencias !== "true") {
      aplicarServicoSemOcorrencias();
      return;
    }

    const possuiOcorrencias = await possuiOcorrenciasRegistradas();
    if (possuiOcorrencias === null) {
      toastError(
        "Não foi possível verificar as ocorrências registradas. Tente novamente.",
      );
      return;
    }

    if (possuiOcorrencias) {
      setShowModalAlterarAvaliacao(true);
      return;
    }

    aplicarServicoSemOcorrencias();
  };

  const confirmarAlteracaoAvaliacao = async () => {
    setExcluindoOcorrencias(true);
    const resposta = await excluirOcorrenciasSolicitacaoMedicaoInicial(
      solicitacaoMedicaoInicialUuid,
    );
    setExcluindoOcorrencias(false);

    if (resposta?.status !== HTTP_STATUS.NO_CONTENT) {
      toastError(
        "Não foi possível excluir as ocorrências. Tente novamente mais tarde.",
      );
      return;
    }

    setShowModalAlterarAvaliacao(false);
    aplicarServicoSemOcorrencias();
    toastSuccess("Ocorrências excluídas com sucesso!");
    setTemOcorrenciasRegistradas(false);
  };

  useEffect(() => {
    if (!EXIBIR_TEXTO_OCORRENCIAS_REGISTRADAS) return;

    possuiOcorrenciasRegistradas().then((possuiOcorrencias) => {
      if (possuiOcorrencias === null) {
        toastError(
          "Não foi possível verificar as ocorrências registradas. Tente novamente.",
        );
        return;
      }
      setTemOcorrenciasRegistradas(possuiOcorrencias);
    });
  }, [solicitacaoMedicaoInicialUuid]);

  return (
    <div className="bloco-ocorrencias mb-3">
      <div className="pb-3">
        <b className="section-title">Ocorrências</b>
      </div>
      <div
        className={`box row ${
          errosAoSalvar &&
          errosAoSalvar.find((erro) => erro.periodo_escolar === "OCORRENCIAS")
            ? "border-danger"
            : ""
        }`}
      >
        <div className="col-8 my-auto">
          <span className="me-3">Avaliação do Serviço: </span>
          <input
            name="com_ocorrencias"
            checked={comOcorrencias === "false"}
            onChange={onChangeSemOcorrencias}
            type="radio"
            value="false"
            id="false"
            required
          />
          <label className="ms-1" htmlFor="false">
            Serviço prestado sem ocorrências
          </label>
          <input
            name="com_ocorrencias"
            className="ms-3"
            checked={comOcorrencias === "true"}
            onChange={() => {
              setComOcorrencias("true");
              removerErroDeOcorrencias();
            }}
            type="radio"
            value="true"
            id="true"
            required
          />
          <label className="ms-1" htmlFor="true">
            Com ocorrências
          </label>
        </div>
        <div className="col-4">
          <div className="row">
            <div className="col-4">
              {errosAoSalvar &&
                errosAoSalvar
                  .filter((obj) => obj.periodo_escolar === "OCORRENCIAS")
                  .map((obj, idxErros) => {
                    return (
                      <span className="mt-auto mensagem-erro" key={idxErros}>
                        {obj.erro}
                      </span>
                    );
                  })}
            </div>
            <div className="col-8 text-end">
              <Botao
                texto={
                  EXIBIR_TEXTO_OCORRENCIAS_REGISTRADAS &&
                  temOcorrenciasRegistradas
                    ? "Visualizar/ Registrar Ocorrências"
                    : "Registrar Ocorrências"
                }
                onClick={() =>
                  navigate({
                    pathname: `/${LANCAMENTO_INICIAL}/${LANCAMENTO_MEDICAO_INICIAL}/${REGISTRAR_OCORRENCIAS}`,
                    search: createSearchParams({
                      ano,
                      mes,
                      editalUuid: escolaSimples.lote.contratos_do_lote.find(
                        (contrato) => !contrato.encerrado,
                      ).edital,
                      solicitacaoMedicaoInicialUuid,
                    }).toString(),
                  })
                }
                disabled={comOcorrencias !== "true"}
                type={BUTTON_TYPE.BUTTON}
                style={BUTTON_STYLE.RED_OUTLINE}
              />
            </div>
          </div>
        </div>
      </div>
      <ModalPadraoSimNao
        showModal={showModalAlterarAvaliacao}
        closeModal={() => setShowModalAlterarAvaliacao(false)}
        tituloModal="Alterar Avaliação do Serviço"
        descricaoModal={
          <div>
            <p>
              Deseja alterar a avaliação do serviço para &apos;Serviço prestado
              sem ocorrências&apos;?
            </p>
            <p>
              Ao confirmar esta alteração, todas as ocorrências registradas para
              este período de medição serão excluídas permanentemente.
            </p>
          </div>
        }
        funcaoSim={confirmarAlteracaoAvaliacao}
        desabilitaSim={excluindoOcorrencias}
      />
    </div>
  );
};
