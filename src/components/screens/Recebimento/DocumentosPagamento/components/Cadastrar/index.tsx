import React, { ChangeEvent, useEffect, useRef, useState } from "react";
import { Spin } from "antd";
import { Field, Form } from "react-final-form";
import { FormApi } from "final-form";
import { useNavigate } from "react-router-dom";

import AutoCompleteSelectField from "src/components/Shareable/AutoCompleteSelectField";
import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import MultiSelect from "src/components/Shareable/FinalForm/MultiSelect";
import InputFile from "src/components/Shareable/Input/InputFile";
import InputText from "src/components/Shareable/Input/InputText";
import { ModalPadraoSimNao } from "src/components/Shareable/ModalPadraoSimNao";
import TagLeveLeite from "src/components/Shareable/PreRecebimento/TagLeveLeite";
import Select from "src/components/Shareable/Select";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import { DOCUMENTOS_PAGAMENTO, RECEBIMENTO } from "src/configs/constants";
import { DEZ_MB } from "src/constants/shared";
import { getListaFiltradaAutoCompleteSelect } from "src/helpers/autoCompleteSelect";
import { required } from "src/helpers/fieldValidators";
import { exibeError } from "src/helpers/utilities";
import { ArquivoForm } from "src/interfaces/pre_recebimento.interface";
import {
  cadastraDocumentoPagamento,
  getCronogramasDocumentosPagamento,
  getOpcoesCronogramaPagamento,
} from "src/services/documentosPagamento.service";

import {
  MENSAGEM_ANEXO_SUCESSO,
  MENSAGEM_CADASTRO_SUCESSO,
  MENSAGEM_DUPLICIDADE_NF,
  OUTROS_DOCUMENTOS_PAGAMENTO_OPTIONS,
} from "../../constants";
import {
  CronogramaDocumentoPagamento,
  DocumentoPagamentoPayload,
  DocumentosPagamentoState,
  NotaFiscalBlocoState,
  OpcaoCronogramaSemanal,
  OpcaoEtapaCronograma,
  TipoDocumentoPagamentoChoice,
  TipoDocumentoPagamentoPayload,
} from "../../interfaces";
import InserirDocumentoPagamento from "../InserirDocumentoPagamento";
import "./styles.scss";

const obterTipoPorNumeroCronograma = (
  cronograma?: CronogramaDocumentoPagamento,
): "A" | "P" | null => {
  if (!cronograma) return null;
  const numero = (cronograma.numero || "").trim().toUpperCase();
  if (numero.endsWith("A")) return "A";
  if (numero.endsWith("P")) return "P";
  return cronograma.ponto_a_ponto ? "P" : "A";
};

const INITIAL_VALUES = {
  cronograma: "",
  etapa_cronograma: "",
  cronograma_semanal: "",
  nome_produto: "",
  tipos_de_documentos: [],
  descricao_documento: "",
};

const contarNumerosNf = (notas: NotaFiscalBlocoState[]) => {
  const contagem: Record<string, number> = {};
  notas.forEach((nota) => {
    const normalizado = nota.numero.trim();
    if (normalizado) {
      contagem[normalizado] = (contagem[normalizado] || 0) + 1;
    }
  });
  return contagem;
};

export const CadastrarDocumentosPagamento: React.FC = () => {
  const navigate = useNavigate();
  const [carregando, setCarregando] = useState<boolean>(true);
  const [enviando, setEnviando] = useState<boolean>(false);
  const [cronogramas, setCronogramas] = useState<
    CronogramaDocumentoPagamento[]
  >([]);
  const [tipoCronograma, setTipoCronograma] = useState<"A" | "P" | null>(null);
  const [opcoesEtapas, setOpcoesEtapas] = useState<OpcaoEtapaCronograma[]>([]);
  const [opcoesCronogramasSemanais, setOpcoesCronogramasSemanais] = useState<
    OpcaoCronogramaSemanal[]
  >([]);
  const [notasFiscais, setNotasFiscais] = useState<NotaFiscalBlocoState[]>([
    { id: 1, numero: "", arquivo: null, resetKey: 0 },
  ]);
  const [documentos, setDocumentos] = useState<DocumentosPagamentoState>({});
  const [resetOutrosKey, setResetOutrosKey] = useState<number>(0);
  const [notaParaExcluir, setNotaParaExcluir] = useState<number | null>(null);
  const [showModalCancelar, setShowModalCancelar] = useState<boolean>(false);

  const proximoIdNotaRef = useRef<number>(2);
  const cronogramaAtualRef = useRef<string | null>(null);
  const campoDependenteAtualRef = useRef<string>("");
  const requisicaoOpcoesIdRef = useRef<number>(0);

  const voltarParaListagem = () =>
    navigate(`/${RECEBIMENTO}/${DOCUMENTOS_PAGAMENTO}`);

  const buscaCronogramas = async (): Promise<void> => {
    setCarregando(true);
    try {
      const response = await getCronogramasDocumentosPagamento();
      setCronogramas(response?.data?.results || []);
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    buscaCronogramas();
  }, []);

  const limparCamposPreenchidos = (form: FormApi): void => {
    setNotasFiscais((anteriores) =>
      anteriores.map((nota) => ({
        ...nota,
        numero: "",
        arquivo: null,
        resetKey: nota.resetKey + 1,
      })),
    );
    setDocumentos({});
    setResetOutrosKey((prev) => prev + 1);
    form.change("tipos_de_documentos", []);
    form.change("descricao_documento", "");
  };

  const carregarOpcoesDoCronograma = async (
    cronograma: CronogramaDocumentoPagamento,
    form: FormApi,
  ): Promise<void> => {
    const reqId = ++requisicaoOpcoesIdRef.current;
    setCarregando(true);
    try {
      const response = await getOpcoesCronogramaPagamento(cronograma.uuid);
      if (reqId !== requisicaoOpcoesIdRef.current) return;

      const dados = response?.data;
      if (dados) {
        setTipoCronograma(dados.tipo);
        setOpcoesEtapas(dados.etapas || []);
        setOpcoesCronogramasSemanais(dados.cronogramas_semanais || []);
        if (dados.nome_produto !== undefined) {
          form.change("nome_produto", dados.nome_produto || "");
        }
        form.change("programa_leve_leite", Boolean(dados.programa_leve_leite));
      }
    } finally {
      if (reqId === requisicaoOpcoesIdRef.current) {
        setCarregando(false);
      }
    }
  };

  const aoAlterarCronograma = (valor: string, form: FormApi): void => {
    const cronogramaEncontrado = cronogramas.find((c) => c.numero === valor);
    const uuidNovo = cronogramaEncontrado?.uuid || null;

    if (cronogramaAtualRef.current === uuidNovo) {
      return;
    }

    const haviaCronogramaAnterior = cronogramaAtualRef.current !== null;
    cronogramaAtualRef.current = uuidNovo;
    campoDependenteAtualRef.current = "";

    form.change("etapa_cronograma", "");
    form.change("cronograma_semanal", "");
    setOpcoesEtapas([]);
    setOpcoesCronogramasSemanais([]);

    if (haviaCronogramaAnterior) {
      limparCamposPreenchidos(form);
    }

    if (!cronogramaEncontrado) {
      setTipoCronograma(null);
      form.change("nome_produto", "");
      form.change("programa_leve_leite", false);
      return;
    }

    const tipo = obterTipoPorNumeroCronograma(cronogramaEncontrado);
    setTipoCronograma(tipo);
    form.change("nome_produto", cronogramaEncontrado.nome_produto || "");
    form.change(
      "programa_leve_leite",
      Boolean(cronogramaEncontrado.programa_leve_leite),
    );

    carregarOpcoesDoCronograma(cronogramaEncontrado, form);
  };

  const aoAlterarCampoDependente = (novoValor: string, form: FormApi): void => {
    const valorAnterior = campoDependenteAtualRef.current;
    if (valorAnterior && valorAnterior !== novoValor) {
      limparCamposPreenchidos(form);
    }
    campoDependenteAtualRef.current = novoValor;
  };

  const alterarNumeroNotaFiscal = (id: number, novoNumero: string): void => {
    setNotasFiscais((anteriores) =>
      anteriores.map((nota) =>
        nota.id === id ? { ...nota, numero: novoNumero } : nota,
      ),
    );
  };

  const anexarArquivoNotaFiscal = (
    id: number,
    files: Array<ArquivoForm>,
  ): void => {
    const primeiro = files[0];
    setNotasFiscais((anteriores) =>
      anteriores.map((nota) =>
        nota.id === id
          ? {
              ...nota,
              arquivo: primeiro
                ? { nome: primeiro.nome, arquivo: primeiro.base64 }
                : null,
            }
          : nota,
      ),
    );
  };

  const removerArquivoNotaFiscal = (id: number): void => {
    setNotasFiscais((anteriores) =>
      anteriores.map((nota) =>
        nota.id === id ? { ...nota, arquivo: null } : nota,
      ),
    );
  };

  const adicionarBlocoNotaFiscal = (): void => {
    const novoId = proximoIdNotaRef.current++;
    setNotasFiscais((anteriores) => [
      ...anteriores,
      { id: novoId, numero: "", arquivo: null, resetKey: 0 },
    ]);
  };

  const confirmarExclusaoNotaFiscal = (): void => {
    if (notaParaExcluir === null) return;
    setNotasFiscais((anteriores) =>
      anteriores.filter((nota) => nota.id !== notaParaExcluir),
    );
    setNotaParaExcluir(null);
  };

  const setFilesDocumentos = (files: Array<ArquivoForm>, key: string): void => {
    const arquivosAtualizados = files.map((arquivo: ArquivoForm) => ({
      nome: arquivo.nome,
      arquivo: arquivo.base64,
    }));
    setDocumentos((anteriores) => ({
      ...anteriores,
      [key]: arquivosAtualizados,
    }));
  };

  const removeFileDocumentos = (index: number, key: string): void => {
    setDocumentos((anteriores) => {
      const listaAtual = [...(anteriores[key] || [])];
      listaAtual.splice(index, 1);
      return {
        ...anteriores,
        [key]: listaAtual,
      };
    });
  };

  const aoAlterarOutrosDocumentos = (
    novosTipos: string[],
    form: FormApi,
  ): void => {
    const tiposSelecionados = novosTipos || [];
    setDocumentos((anteriores) => {
      const atualizados: DocumentosPagamentoState = {};
      tiposSelecionados.forEach((tipo) => {
        if (anteriores[tipo]) {
          atualizados[tipo] = anteriores[tipo];
        }
      });
      return atualizados;
    });

    if (!tiposSelecionados.includes("OUTROS")) {
      form.change("descricao_documento", "");
    }
  };

  const contagemNumerosNf = contarNumerosNf(notasFiscais);
  const existeNfDuplicada = Object.values(contagemNumerosNf).some(
    (qtd) => qtd > 1,
  );

  const camposPrincipaisPreenchidos = (
    values: Record<string, any>,
  ): boolean => {
    const cronogramaEncontrado = cronogramas.find(
      (c) => c.numero === values.cronograma,
    );
    if (!cronogramaEncontrado || !values.nome_produto?.trim()) {
      return false;
    }
    if (tipoCronograma === "A") {
      return Boolean(values.etapa_cronograma);
    }
    if (tipoCronograma === "P") {
      return Boolean(values.cronograma_semanal);
    }
    return false;
  };

  const todasNotasFiscaisValidas = (): boolean => {
    if (notasFiscais.length === 0 || existeNfDuplicada) {
      return false;
    }
    return notasFiscais.every(
      (nota) => Boolean(nota.numero.trim()) && Boolean(nota.arquivo),
    );
  };

  const podeAdicionarNotaFiscal = (values: Record<string, any>): boolean => {
    return camposPrincipaisPreenchidos(values) && todasNotasFiscaisValidas();
  };

  const outrosDocumentosValidos = (values: Record<string, any>): boolean => {
    const tipos: string[] = values.tipos_de_documentos || [];
    if (tipos.length === 0) {
      return false;
    }
    if (tipos.includes("OUTROS") && !values.descricao_documento?.trim()) {
      return false;
    }
    return tipos.every((tipo) => (documentos[tipo]?.length || 0) > 0);
  };

  const formularioValido = (values: Record<string, any>): boolean => {
    return (
      podeAdicionarNotaFiscal(values) &&
      outrosDocumentosValidos(values) &&
      !enviando
    );
  };

  const formataPayload = (
    values: Record<string, any>,
  ): DocumentoPagamentoPayload => {
    const cronogramaSelecionado = cronogramas.find(
      (c) => c.numero === values.cronograma,
    );

    const tiposPayload: TipoDocumentoPagamentoPayload[] = (
      values.tipos_de_documentos || []
    ).map((tipo: TipoDocumentoPagamentoChoice) => {
      const item: TipoDocumentoPagamentoPayload = {
        tipo_documento: tipo,
        arquivos_do_tipo_de_documento: documentos[tipo],
      };
      if (tipo === "OUTROS") {
        item.descricao_documento = values.descricao_documento.trim();
      }
      return item;
    });

    const payload: DocumentoPagamentoPayload = {
      cronograma: cronogramaSelecionado.uuid,
      notas_fiscais: notasFiscais.map((nota) => ({
        numero: nota.numero.trim(),
        arquivo: nota.arquivo.arquivo,
        nome_arquivo: nota.arquivo.nome,
      })),
      tipos_de_documentos: tiposPayload,
    };

    if (tipoCronograma === "A") {
      payload.etapa_cronograma = values.etapa_cronograma;
    } else if (tipoCronograma === "P") {
      payload.cronograma_semanal = values.cronograma_semanal;
    }

    return payload;
  };

  const onSubmit = async (values: Record<string, any>): Promise<void> => {
    if (!formularioValido(values)) return;

    setEnviando(true);
    setCarregando(true);
    try {
      const payload = formataPayload(values);
      const response = await cadastraDocumentoPagamento(payload);
      if (response?.status === 201 || response?.status === 200) {
        toastSuccess(MENSAGEM_CADASTRO_SUCESSO);
        voltarParaListagem();
      } else {
        toastError("Ocorreu um erro ao salvar o Documento de Pagamento.");
      }
    } catch (error) {
      exibeError(error, "Ocorreu um erro ao salvar o Documento de Pagamento.");
    } finally {
      setEnviando(false);
      setCarregando(false);
    }
  };

  const optionsCronograma = (values: Record<string, any>) =>
    getListaFiltradaAutoCompleteSelect(
      cronogramas.map(({ numero }) => numero),
      values.cronograma,
      true,
    );

  const obterErroDuplicidadeNota = (nota: NotaFiscalBlocoState): string => {
    const normalizado = nota.numero.trim();
    if (normalizado && contagemNumerosNf[normalizado] > 1) {
      return MENSAGEM_DUPLICIDADE_NF;
    }
    return "";
  };

  return (
    <Spin tip="Carregando..." spinning={carregando}>
      <div className="card mt-3 card-cadastro-documento-pagamento">
        <div className="card-body cadastro-documento-pagamento">
          <ModalPadraoSimNao
            showModal={notaParaExcluir !== null}
            closeModal={() => setNotaParaExcluir(null)}
            tituloModal="Excluir Nota Fiscal"
            descricaoModal="Deseja realmente excluir a Nota Fiscal?"
            funcaoSim={confirmarExclusaoNotaFiscal}
          />
          <ModalPadraoSimNao
            showModal={showModalCancelar}
            closeModal={() => setShowModalCancelar(false)}
            tituloModal="Cancelar Cadastro"
            descricaoModal="Deseja realmente cancelar o cadastro dos documentos de pagamento?"
            funcaoSim={() => {
              setShowModalCancelar(false);
              voltarParaListagem();
            }}
          />

          <Form
            onSubmit={onSubmit}
            initialValues={INITIAL_VALUES}
            render={({ handleSubmit, values, form }) => (
              <form onSubmit={handleSubmit}>
                <div className="subtitulo">Dados da Nota Fiscal</div>

                <div className="row">
                  <div className="col-6">
                    <Field
                      component={AutoCompleteSelectField}
                      dataTestId="cronograma"
                      options={optionsCronograma(values)}
                      label="Nº do Cronograma"
                      name="cronograma"
                      className="input-busca-produto"
                      placeholder="Digite o Nº do Cronograma"
                      required
                      validate={required}
                      onChange={(value: string) => {
                        aoAlterarCronograma(value, form);
                      }}
                    />
                  </div>

                  {tipoCronograma === "A" && (
                    <div className="col-6">
                      <Field
                        component={Select}
                        options={[
                          {
                            nome: "Selecione o Nº da Etapa - Parte",
                            uuid: "",
                          },
                          ...opcoesEtapas,
                        ]}
                        label="Nº da Etapa - Parte"
                        name="etapa_cronograma"
                        dataTestId="etapa-cronograma"
                        required
                        validate={required}
                        onChangeEffect={(e: ChangeEvent<HTMLSelectElement>) => {
                          aoAlterarCampoDependente(e.target.value, form);
                        }}
                      />
                    </div>
                  )}

                  {tipoCronograma === "P" && (
                    <div className="col-6">
                      <Field
                        component={Select}
                        options={[
                          {
                            nome: "Selecione o Nº do Cronograma Semanal",
                            uuid: "",
                          },
                          ...opcoesCronogramasSemanais,
                        ]}
                        label="Nº do Cronograma Semanal"
                        name="cronograma_semanal"
                        dataTestId="cronograma-semanal"
                        required
                        validate={required}
                        onChangeEffect={(e: ChangeEvent<HTMLSelectElement>) => {
                          aoAlterarCampoDependente(e.target.value, form);
                        }}
                      />
                    </div>
                  )}
                </div>

                {notasFiscais.map((nota, index) => {
                  const erroDuplicidade = obterErroDuplicidadeNota(nota);
                  const ehPrimeiroBloco = index === 0;

                  return (
                    <div
                      key={nota.id}
                      className="bloco-nota-fiscal"
                      data-testid={`bloco-nota-fiscal-${index}`}
                    >
                      {!ehPrimeiroBloco && (
                        <div className="divisor-nota-adicional">
                          <hr className="flex-grow-1" />
                          <button
                            type="button"
                            className="btn-excluir-nota"
                            onClick={() => setNotaParaExcluir(nota.id)}
                            aria-label={`Excluir Nota Fiscal ${index + 1}`}
                            data-testid={`excluir-nota-fiscal-${index}`}
                          >
                            <i className="fas fa-trash-alt" />
                          </button>
                        </div>
                      )}

                      <div className="row">
                        {ehPrimeiroBloco && (
                          <div className="col-6">
                            <Field
                              component={InputText}
                              dataTestId="nome-produto"
                              label="Nome do Produto"
                              name="nome_produto"
                              placeholder="Nome do Produto"
                              required
                              disabled={true}
                              suffix={
                                values.programa_leve_leite && <TagLeveLeite />
                              }
                            />
                          </div>
                        )}

                        <div className="col-6">
                          <InputText
                            dataTestId={`numero-nota-fiscal-${index}`}
                            label="Nº da Nota Fiscal"
                            name={`numero_nota_fiscal_${nota.id}`}
                            placeholder="Nº da Nota Fiscal"
                            required
                            maxlength={100}
                            input={{
                              name: `numero_nota_fiscal_${nota.id}`,
                              value: nota.numero,
                              onChange: (e: ChangeEvent<HTMLInputElement>) =>
                                alterarNumeroNotaFiscal(
                                  nota.id,
                                  e.target.value,
                                ),
                              onBlur: () => {},
                            }}
                            meta={{
                              touched: Boolean(erroDuplicidade),
                              error: erroDuplicidade,
                            }}
                          />
                        </div>
                      </div>

                      <div
                        className="row mt-2"
                        data-testid={`upload-nota-fiscal-${index}`}
                      >
                        <InputFile
                          key={`nf-${nota.id}-${nota.resetKey}`}
                          className="inputfile"
                          dataTestId={`input-file-nota-fiscal-${index}`}
                          texto="Anexar Nota Fiscal"
                          name={`arquivo_nota_fiscal_${nota.id}`}
                          accept=".pdf"
                          setFiles={(files: Array<ArquivoForm>) =>
                            anexarArquivoNotaFiscal(nota.id, files)
                          }
                          removeFile={() => removerArquivoNotaFiscal(nota.id)}
                          toastSuccess={MENSAGEM_ANEXO_SUCESSO}
                          alignLeft
                          multiple={false}
                          limiteTamanho={DEZ_MB}
                          concatenarNovosArquivos={false}
                          disabled={Boolean(nota.arquivo)}
                          iconeRemover="fa-times"
                        />

                        <label
                          className="col-12 label-imagem"
                          data-testid={`label-arquivo-nota-fiscal-${index}`}
                        >
                          <span className="red">*Campo Obrigatório: </span>
                          Envie um arquivo no formato PDF com até 10 MB
                        </label>
                      </div>
                    </div>
                  );
                })}

                <hr />

                <div className="acoes-adicionar-nf">
                  <Botao
                    texto="+ Adicionar Nota Fiscal"
                    type={BUTTON_TYPE.BUTTON}
                    style={BUTTON_STYLE.GREEN_OUTLINE}
                    disabled={!podeAdicionarNotaFiscal(values)}
                    onClick={adicionarBlocoNotaFiscal}
                    dataTestId="botao-adicionar-nota-fiscal"
                  />
                </div>

                <hr />

                <div className="subtitulo">Outros Documentos</div>
                <div className="row mb-3">
                  <div className="col-12">
                    <Field
                      label="Selecione o Documento"
                      component={MultiSelect}
                      disableSearch
                      name="tipos_de_documentos"
                      multiple
                      required
                      nomeDoItemNoPlural="documentos"
                      options={OUTROS_DOCUMENTOS_PAGAMENTO_OPTIONS}
                      placeholder="Selecione os Documentos"
                      onChangeEffect={(novosTipos: string[]) =>
                        aoAlterarOutrosDocumentos(novosTipos, form)
                      }
                    />
                  </div>
                </div>

                {values.tipos_de_documentos?.map((tipo: string) => (
                  <InserirDocumentoPagamento
                    key={tipo}
                    tipoDocumento={tipo}
                    resetKey={resetOutrosKey}
                    setFiles={(files: Array<ArquivoForm>) =>
                      setFilesDocumentos(files, tipo)
                    }
                    removeFile={(index: number) =>
                      removeFileDocumentos(index, tipo)
                    }
                  />
                ))}

                <hr />

                <div className="acoes-formulario mt-4 mb-2">
                  <Botao
                    texto="Cancelar"
                    type={BUTTON_TYPE.BUTTON}
                    style={BUTTON_STYLE.GREEN_OUTLINE}
                    onClick={() => setShowModalCancelar(true)}
                  />
                  <Botao
                    texto="Salvar e Enviar"
                    type={BUTTON_TYPE.SUBMIT}
                    style={BUTTON_STYLE.GREEN}
                    disabled={!formularioValido(values)}
                  />
                </div>
              </form>
            )}
          />
        </div>
      </div>
    </Spin>
  );
};

export default CadastrarDocumentosPagamento;
