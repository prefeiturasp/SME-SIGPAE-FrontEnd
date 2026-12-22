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
import { ToggleButton, ToggleButtonGroup } from "react-bootstrap";
import {
  EXIBIR_REGISTRO_OCORRENCIAS,
  ModoOcorrencias,
} from "./modoOcorrencias";
import { EscolaSimplesInterface } from "src/interfaces/escola.interface";
import { buscarOcorrenciasDiretor } from "src/services/imr/relatorioFiscalizacaoTerceirizadas";
import { excluirOcorrenciasSolicitacaoMedicaoInicial } from "src/services/medicaoInicial/solicitacaoMedicaoInicial.service";
import InputFile from "src/components/Shareable/Input/InputFile";
import { ArquivoFormInterface } from "src/interfaces/imr.interface";
import { baixarAnexoOcorrencia } from "src/services/medicaoInicial/anexosOcorrencia.service";

type LogOcorrenciaType = {
  anexos: Array<{ nome: string; arquivo_url: string }>;
};

type BlocoOcorrenciasType = {
  modoOcorrencias?: ModoOcorrencias;
  setModoOcorrencias?: (_modo: ModoOcorrencias) => void;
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
  statusSolicitacao: string;
  logsOcorrencia: LogOcorrenciaType[];
  editalMedicaoUuid?: string | null;
  arquivos: ArquivoFormInterface[];
  setArquivos: (_arquivos: ArquivoFormInterface[]) => void;
};

export const BlocoOcorrencias = ({ ...props }: BlocoOcorrenciasType) => {
  const {
    modoOcorrencias = "anexos",
    setModoOcorrencias,
    comOcorrencias,
    setComOcorrencias,
    errosAoSalvar,
    setErrosAoSalvar,
    ano,
    mes,
    escolaSimples,
    solicitacaoMedicaoInicialUuid,
    statusSolicitacao,
    logsOcorrencia,
    editalMedicaoUuid,
    arquivos,
    setArquivos,
  } = props;

  const permiteEditar =
    statusSolicitacao === "MEDICAO_EM_ABERTO_PARA_PREENCHIMENTO_UE";

  const ultimoLogComAnexos = logsOcorrencia
    .slice()
    .reverse()
    .find((log) => log.anexos.length > 0);

  const arquivosSalvos: ArquivoFormInterface[] = (
    ultimoLogComAnexos?.anexos || []
  ).map((anexo) => ({
    nome: anexo.nome,
    arquivo: anexo.arquivo_url,
    base64: "",
  }));

  const arquivosExibidos =
    permiteEditar || arquivosSalvos.length === 0 ? arquivos : arquivosSalvos;

  const obterEditalUuid = (): string =>
    editalMedicaoUuid ||
    escolaSimples.lote.contratos_do_lote.find((contrato) => !contrato.encerrado)
      .edital;

  const [temOcorrenciasRegistradas, setTemOcorrenciasRegistradas] =
    useState(false);
  const navigate: NavigateFunction = useNavigate();
  const [showModalAlterarAvaliacao, setShowModalAlterarAvaliacao] =
    useState(false);
  const [modoPendente, setModoPendente] = useState<ModoOcorrencias | null>(
    null,
  );
  const [excluindoOcorrencias, setExcluindoOcorrencias] = useState(false);

  const removerErroDeOcorrencias = () => {
    setErrosAoSalvar(
      errosAoSalvar.filter((obj) => obj.periodo_escolar !== "OCORRENCIAS"),
    );
  };

  const aplicarServicoSemOcorrencias = () => {
    setComOcorrencias("false");
    setArquivos([]);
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
    if (!permiteEditar) {
      return;
    }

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
    if (!permiteEditar) {
      return;
    }

    if (modoPendente === "registro") {
      setArquivos([]);
    } else {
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

      setTemOcorrenciasRegistradas(false);
      toastSuccess("Ocorrências excluídas com sucesso!");
    }

    setShowModalAlterarAvaliacao(false);
    if (modoPendente) {
      setModoOcorrencias?.(modoPendente);
      removerErroDeOcorrencias();
      setModoPendente(null);
    } else {
      aplicarServicoSemOcorrencias();
    }
  };

  const alterarModo = async (modo: ModoOcorrencias) => {
    if (modo === modoOcorrencias) return;

    if (modo === "registro" && arquivos.length > 0) {
      setModoPendente(modo);
      setShowModalAlterarAvaliacao(true);
      return;
    }

    if (modo === "anexos") {
      const possuiOcorrencias = await possuiOcorrenciasRegistradas();
      if (possuiOcorrencias === null) {
        toastError(
          "Não foi possível verificar as ocorrências registradas. Tente novamente.",
        );
        return;
      }
      if (possuiOcorrencias) {
        setModoPendente(modo);
        setShowModalAlterarAvaliacao(true);
        return;
      }
    }

    setModoOcorrencias?.(modo);
    removerErroDeOcorrencias();
  };

  useEffect(() => {
    if (!EXIBIR_REGISTRO_OCORRENCIAS) return;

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

  const baixarArquivo = async (
    arquivo: ArquivoFormInterface,
  ): Promise<void> => {
    try {
      await baixarAnexoOcorrencia(arquivo);
    } catch {
      toastError("Não foi possível baixar o arquivo. Tente novamente.");
    }
  };

  const obterExtensao = (nome: string): string => {
    return nome.split(".").pop()?.toLowerCase() || "";
  };

  const atualizarArquivos = (arquivos: ArquivoFormInterface[]): void => {
    if (!permiteEditar) {
      return;
    }

    setArquivos(arquivos);

    const possuiPdf = arquivos.some(
      (anexo) => obterExtensao(anexo.nome) === "pdf",
    );

    const possuiExcel = arquivos.some((anexo) =>
      ["xls", "xlsx", "xlsm"].includes(obterExtensao(anexo.nome)),
    );

    const errosAtualizados = errosAoSalvar.filter((erro) => {
      if (erro.periodo_escolar !== "OCORRENCIAS") {
        return true;
      }

      if (erro.erro === "Falta anexar o arquivo em PDF" && possuiPdf) {
        return false;
      }

      if (erro.erro === "Falta anexar o arquivo em Excel" && possuiExcel) {
        return false;
      }

      return true;
    });

    setErrosAoSalvar(errosAtualizados);
  };

  const removerArquivo = (indice: number): void => {
    const arquivosRestantes = arquivos.filter(
      (_, indiceArquivo) => indiceArquivo !== indice,
    );

    atualizarArquivos(arquivosRestantes);
  };

  return (
    <div className="bloco-ocorrencias mb-3">
      <div className="d-flex align-items-center flex-wrap gap-3 pb-3">
        <b className="section-title">Ocorrências</b>
        {EXIBIR_REGISTRO_OCORRENCIAS && permiteEditar && (
          <ToggleButtonGroup
            type="radio"
            name="modo_ocorrencias"
            aria-label="Modo de ocorrências"
            size="sm"
            value={modoOcorrencias}
            onChange={alterarModo}
          >
            <ToggleButton
              id="modo-anexos"
              variant="outline-success"
              value="anexos"
            >
              Anexos
            </ToggleButton>
            <ToggleButton
              id="modo-registro"
              variant="outline-success"
              value="registro"
            >
              Registro
            </ToggleButton>
          </ToggleButtonGroup>
        )}
      </div>
      <div
        className={`box ${
          errosAoSalvar &&
          errosAoSalvar.find((erro) => erro.periodo_escolar === "OCORRENCIAS")
            ? "border-danger"
            : ""
        }`}
      >
        <div className="avaliacao-servico">
          <span className="me-3">Avaliação do Serviço: </span>
          <input
            name="com_ocorrencias"
            disabled={!permiteEditar}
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
            disabled={!permiteEditar}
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
        {EXIBIR_REGISTRO_OCORRENCIAS &&
          (permiteEditar
            ? modoOcorrencias === "registro"
            : temOcorrenciasRegistradas) && (
            <div className="registro-ocorrencias">
              <Botao
                className="botao-ocorrencias"
                texto={
                  temOcorrenciasRegistradas
                    ? "Visualizar/ Registrar Ocorrências"
                    : "Registrar Ocorrências"
                }
                onClick={() => {
                  if (permiteEditar)
                    sessionStorage.setItem("modoOcorrencias", "registro");
                  navigate({
                    pathname: `/${LANCAMENTO_INICIAL}/${LANCAMENTO_MEDICAO_INICIAL}/${REGISTRAR_OCORRENCIAS}`,
                    search: createSearchParams({
                      ano,
                      mes,
                      editalUuid: obterEditalUuid(),
                      solicitacaoMedicaoInicialUuid,
                    }).toString(),
                  });
                }}
                disabled={comOcorrencias !== "true"}
                type={BUTTON_TYPE.BUTTON}
                style={BUTTON_STYLE.RED_OUTLINE}
              />
            </div>
          )}
        <div className="anexos-ocorrencias">
          {!(
            EXIBIR_REGISTRO_OCORRENCIAS &&
            !permiteEditar &&
            temOcorrenciasRegistradas
          ) &&
            (!permiteEditar ||
              !EXIBIR_REGISTRO_OCORRENCIAS ||
              modoOcorrencias === "anexos") && (
              <InputFile
                key={`${solicitacaoMedicaoInicialUuid}-${permiteEditar}-${comOcorrencias}`}
                input={{ name: "anexosOcorrencia" }}
                name="anexosOcorrencia"
                className="inputfile"
                dataTestId="input-anexar-arquivos-ocorrencias"
                texto="Anexar arquivos"
                accept=".pdf,.xls,.xlsx,.xlsm"
                alignLeft={true}
                arquivosPreCarregados={
                  comOcorrencias === "true" ? arquivosExibidos : []
                }
                setFiles={atualizarArquivos}
                onAbrirArquivo={baixarArquivo}
                removeFile={removerArquivo}
                permiteExcluir={permiteEditar && comOcorrencias === "true"}
                concatenarNovosArquivos={true}
                quantidadeMaximaArquivos={2}
                ehPlanilhaMedicaoInicial={true}
                validationFile={{ touched: false }}
                toastSuccess="Arquivos anexados com sucesso!"
                disabled={
                  !permiteEditar ||
                  comOcorrencias !== "true" ||
                  arquivos.length >= 2
                }
              />
            )}

          {errosAoSalvar
            .filter((erro) => erro.periodo_escolar === "OCORRENCIAS")
            .map((erro, indice) => (
              <div className="mensagem-erro" key={indice}>
                {erro.erro}
              </div>
            ))}
        </div>
      </div>
      <ModalPadraoSimNao
        showModal={showModalAlterarAvaliacao}
        closeModal={() => {
          setShowModalAlterarAvaliacao(false);
          setModoPendente(null);
        }}
        tituloModal="Alterar Avaliação do Serviço"
        descricaoModal={
          modoPendente ? (
            <p>
              {modoPendente === "registro"
                ? "Deseja remover os arquivos selecionados e mudar para Registro?"
                : "Deseja excluir as ocorrências registradas e mudar para Anexos?"}
            </p>
          ) : (
            <div>
              <p>
                Deseja alterar a avaliação do serviço para &apos;Serviço
                prestado sem ocorrências&apos;?
              </p>
              <p>
                Ao confirmar esta alteração, todas as ocorrências registradas
                para este período de medição serão excluídas permanentemente.
              </p>
            </div>
          )
        }
        funcaoSim={confirmarAlteracaoAvaliacao}
        desabilitaSim={excluindoOcorrencias || !permiteEditar}
      />
    </div>
  );
};
