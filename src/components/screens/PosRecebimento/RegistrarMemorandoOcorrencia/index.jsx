import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Spin, Tooltip } from "antd";
import arrayMutators from "final-form-arrays";
import { Field, Form } from "react-final-form";
import { FieldArray } from "react-final-form-arrays";
import { useNavigate } from "react-router-dom";

import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import { InputComData } from "src/components/Shareable/DatePicker";
import InputFile from "src/components/Shareable/Input/InputFile";
import InputText from "src/components/Shareable/Input/InputText";
import ModalGenerico from "src/components/Shareable/ModalGenerico";
import Select from "src/components/Shareable/Select";
import { TextArea } from "src/components/Shareable/TextArea/TextArea";
import { toastSuccess } from "src/components/Shareable/Toast/dialogs";
import { MEMORANDO_OCORRENCIAS, POS_RECEBIMENTO } from "src/configs/constants";
import { required } from "src/helpers/fieldValidators";
import { DEZ_MB } from "src/constants/shared";
import { exibeError, formataMilharDecimal } from "src/helpers/utilities";
import {
  cadastraMemorandoOcorrencia,
  getOpcoesMemorandoOcorrencia,
} from "src/services/posRecebimento.service";
import { getUnidadesDeMedidaLogistica } from "src/services/cronograma.service";

import {
  calcularQuantidadeTotal,
  criarLote,
  ehCategoriaSemLote,
  indicesLotesDuplicados,
  loteEstaCompleto,
  mapearOpcoes,
  montarPayload,
  MSG_LOTE_DUPLICADO,
  opcoesMotivoPorCategoriaETipo,
  opcoesTipoPorCategoria,
  padronizarTextoMaiusculoSemAcento,
  PLACEHOLDER_CATEGORIA,
  quantidadeValida,
} from "./helpers";

import "./styles.scss";

const TOOLTIP_ADICIONAR_LOTE =
  "Preencha os dados do lote atual para adicionar um novo lote.";

const PLACEHOLDER_UNIDADE_MEDIDA = {
  uuid: "",
  nome: "Selecione uma unidade de medida",
};

const LimparCamposDependentes = ({
  categoria,
  tipoOcorrencia,
  motivo,
  motivosQueExigemDescricao,
  semLote,
  onEntrarModoSemLote,
  form,
}) => {
  const anterior = useRef({ categoria, tipoOcorrencia, motivo });
  useEffect(() => {
    if (anterior.current.categoria !== categoria) {
      form.change("tipo_ocorrencia", undefined);
      form.change("motivo", undefined);
      form.change("descricao_detalhada", undefined);
      if (semLote) {
        const lotesAtuais = form.getState().values.lotes || [];
        const quantidadeAtual =
          lotesAtuais[0]?.quantidade_problema_devolucao ?? "0";
        form.change("lotes", [
          { ...criarLote(), quantidade_problema_devolucao: quantidadeAtual },
        ]);
        onEntrarModoSemLote?.();
      }
    } else if (anterior.current.tipoOcorrencia !== tipoOcorrencia) {
      form.change("motivo", undefined);
      form.change("descricao_detalhada", undefined);
    } else if (
      anterior.current.motivo !== motivo &&
      !motivosQueExigemDescricao.includes(motivo)
    ) {
      form.change("descricao_detalhada", undefined);
    }
    anterior.current = { categoria, tipoOcorrencia, motivo };
  }, [
    categoria,
    tipoOcorrencia,
    motivo,
    motivosQueExigemDescricao,
    semLote,
    onEntrarModoSemLote,
    form,
  ]);
  return null;
};

const RegistrarMemorandoOcorrencia = () => {
  const navigate = useNavigate();
  const valoresIniciais = useMemo(() => ({ lotes: [criarLote()] }), []);
  const [carregando, setCarregando] = useState(false);
  const [loteParaExcluir, setLoteParaExcluir] = useState(null);
  const [opcoesUnidadeMedida, setOpcoesUnidadeMedida] = useState([
    PLACEHOLDER_UNIDADE_MEDIDA,
  ]);
  const [opcoesMemorando, setOpcoesMemorando] = useState({
    categorias: [],
    tipos_ocorrencia: [],
    motivos: [],
    tipos_por_categoria: {},
    motivos_por_categoria_e_tipo: {},
    motivos_que_exigem_descricao: [],
    tipos_que_exigem_quantidade_minima: [],
    quantidade_minima_retirada_kg: 0,
    categorias_sem_lote: [],
  });
  const [anexos, setAnexos] = useState([]);

  useEffect(() => {
    const carregarUnidadesDeMedida = async () => {
      try {
        const response = await getUnidadesDeMedidaLogistica();
        const unidades = (response.data?.results || []).map((unidade) => ({
          uuid: unidade.uuid,
          nome: unidade.abreviacao,
        }));
        setOpcoesUnidadeMedida([PLACEHOLDER_UNIDADE_MEDIDA, ...unidades]);
      } catch {
        // O serviço já exibe o toast de erro.
      }
    };
    const carregarOpcoesMemorando = async () => {
      try {
        const response = await getOpcoesMemorandoOcorrencia();
        setOpcoesMemorando(response.data);
      } catch {
        // O serviço já exibe o toast de erro.
      }
    };
    carregarUnidadesDeMedida();
    carregarOpcoesMemorando();
  }, []);

  const opcoesCategoria = useMemo(
    () => [PLACEHOLDER_CATEGORIA, ...mapearOpcoes(opcoesMemorando.categorias)],
    [opcoesMemorando.categorias],
  );
  const opcoesTipoOcorrenciaMapeadas = useMemo(
    () => mapearOpcoes(opcoesMemorando.tipos_ocorrencia),
    [opcoesMemorando.tipos_ocorrencia],
  );
  const opcoesMotivoMapeadas = useMemo(
    () => mapearOpcoes(opcoesMemorando.motivos),
    [opcoesMemorando.motivos],
  );

  const voltarParaListagem = () =>
    navigate(`/${POS_RECEBIMENTO}/${MEMORANDO_OCORRENCIAS}`);

  const handleEntrarModoSemLote = useCallback(
    () => setLoteParaExcluir(null),
    [],
  );

  const enviar = async (values) => {
    try {
      setCarregando(true);
      const semLote = ehCategoriaSemLote(
        values.categoria,
        opcoesMemorando.categorias_sem_lote,
      );
      const response = await cadastraMemorandoOcorrencia(
        montarPayload(values, anexos, semLote),
      );

      if (response.status === 201) {
        toastSuccess("Ocorrência registrada com sucesso!");
        voltarParaListagem();
      } else {
        exibeError(response, "Ocorreu um erro ao registrar a ocorrência");
      }
    } catch {
      // O serviço já exibe o toast de erro.
    } finally {
      setCarregando(false);
    }
  };

  const confirmarExclusao = (form) => {
    form.mutators.remove("lotes", loteParaExcluir);
    setLoteParaExcluir(null);
  };

  const handleRemoverLote = (index) => () => setLoteParaExcluir(index);

  return (
    <Spin tip="Carregando..." spinning={carregando}>
      <div className="card mt-3 card-registrar-memorando-ocorrencia">
        <div className="card-body">
          <Form
            onSubmit={enviar}
            initialValues={valoresIniciais}
            mutators={{ ...arrayMutators }}
            render={({ handleSubmit, values, errors, form }) => {
              const semLote = ehCategoriaSemLote(
                values.categoria,
                opcoesMemorando.categorias_sem_lote,
              );
              const indicesDuplicados = semLote
                ? new Set()
                : indicesLotesDuplicados(values.lotes);
              const temDuplicados = indicesDuplicados.size > 0;
              const quantidadeTotal = calcularQuantidadeTotal(values.lotes);
              const abreviacaoUnidade =
                opcoesUnidadeMedida.find(
                  (opcao) => opcao.uuid === values.unidade_medida,
                )?.nome || "";
              const exigeQuantidadeMinima =
                opcoesMemorando.tipos_que_exigem_quantidade_minima.includes(
                  values.tipo_ocorrencia,
                ) && abreviacaoUnidade.toLowerCase() === "kg";
              const abaixoDoMinimo =
                !semLote &&
                exigeQuantidadeMinima &&
                quantidadeTotal < opcoesMemorando.quantidade_minima_retirada_kg;
              const exigeDescricao =
                opcoesMemorando.motivos_que_exigem_descricao.includes(
                  values.motivo,
                );
              return (
                <form onSubmit={handleSubmit}>
                  <LimparCamposDependentes
                    categoria={values.categoria}
                    tipoOcorrencia={values.tipo_ocorrencia}
                    motivo={values.motivo}
                    motivosQueExigemDescricao={
                      opcoesMemorando.motivos_que_exigem_descricao
                    }
                    semLote={semLote}
                    onEntrarModoSemLote={handleEntrarModoSemLote}
                    form={form}
                  />
                  <ModalGenerico
                    show={loteParaExcluir !== null}
                    titulo="Excluir Lote"
                    texto="Deseja realmente excluir o Lote?"
                    handleClose={() => setLoteParaExcluir(null)}
                    handleSim={() => confirmarExclusao(form)}
                  />

                  <div className="row">
                    <p className="head-green">
                      <b>Dados do Produto</b>
                    </p>
                  </div>

                  <div className="row">
                    <div className="col-4">
                      <Field
                        component={Select}
                        name="categoria"
                        label="Categoria"
                        options={opcoesCategoria}
                        required
                        validate={required}
                        dataTestId="categoria"
                      />
                    </div>
                    <div className="col-4">
                      <Field
                        component={InputText}
                        name="produto"
                        label="Produto"
                        placeholder="Digite aqui o Nome do Produto"
                        required
                        validate={required}
                        parse={padronizarTextoMaiusculoSemAcento}
                        dataTestId="produto"
                      />
                    </div>
                  </div>

                  <FieldArray name="lotes">
                    {({ fields }) => {
                      if (semLote) {
                        return (
                          <div className="row mt-3">
                            <div className="col-4">
                              <Field
                                component={InputText}
                                name="lotes[0].quantidade_problema_devolucao"
                                label="Quantidade com Problema / Devolução"
                                placeholder="0"
                                required
                                validate={quantidadeValida}
                                agrupadorMilharComDecimal
                                dataTestId="quantidade-0"
                              />
                            </div>
                            <div className="col-4">
                              <Field
                                component={Select}
                                name="unidade_medida"
                                label="Unidade de Medida"
                                options={opcoesUnidadeMedida}
                                required
                                validate={required}
                                dataTestId="unidade-medida"
                              />
                            </div>
                          </div>
                        );
                      }

                      const abreviacaoUnidadeMedida =
                        opcoesUnidadeMedida.find(
                          (opcao) => opcao.uuid === values.unidade_medida,
                        )?.nome || "";
                      const loteAtualCompleto =
                        loteEstaCompleto(
                          values.lotes?.[values.lotes.length - 1],
                        ) && Boolean(values.unidade_medida);

                      const botaoAdicionarLote = (
                        <Botao
                          texto="+ Adicionar Novo Lote"
                          type={BUTTON_TYPE.BUTTON}
                          style={BUTTON_STYLE.GREEN_OUTLINE}
                          dataTestId="adicionar-lote"
                          disabled={!loteAtualCompleto}
                          onClick={() => fields.push(criarLote())}
                        />
                      );

                      return (
                        <>
                          {fields.map((name, index) => (
                            <div key={name} className="lote-memorando">
                              {index > 0 && (
                                <div className="d-flex justify-content-end">
                                  <Botao
                                    texto=""
                                    type={BUTTON_TYPE.BUTTON}
                                    style={BUTTON_STYLE.GREEN_OUTLINE}
                                    icon="fas fa-trash"
                                    tooltipExterno="Remover Lote"
                                    dataTestId={`remover-lote-${index}`}
                                    onClick={handleRemoverLote(index)}
                                  />
                                </div>
                              )}

                              <div className="row mt-3">
                                <div className="col-4">
                                  <Field
                                    component={InputText}
                                    name={`${name}.lote`}
                                    label="Lote"
                                    placeholder="Digite aqui o Lote do Produto"
                                    required
                                    validate={required}
                                    dataTestId={`lote-${index}`}
                                  />
                                </div>
                                <div className="col-4">
                                  <Field
                                    component={InputText}
                                    name={`${name}.marca`}
                                    label="Marca"
                                    placeholder="Digite aqui a Marca do Produto"
                                    required
                                    validate={required}
                                    parse={padronizarTextoMaiusculoSemAcento}
                                    dataTestId={`marca-${index}`}
                                  />
                                </div>
                                <div className="col-4">
                                  <Field
                                    component={InputComData}
                                    name={`${name}.data_fabricacao`}
                                    label="Data de Fabricação"
                                    placeholder="Selecione a data"
                                    required
                                    validate={required}
                                    minDate={null}
                                    maxDate={null}
                                    dataTestId={`data-fabricacao-${index}`}
                                  />
                                </div>
                              </div>

                              <div className="row mt-3">
                                <div className="col-4">
                                  <Field
                                    component={InputComData}
                                    name={`${name}.data_validade`}
                                    label="Data de Validade"
                                    placeholder="Selecione a data"
                                    required
                                    validate={required}
                                    minDate={null}
                                    maxDate={null}
                                    dataTestId={`data-validade-${index}`}
                                  />
                                </div>
                                <div className="col-4">
                                  <Field
                                    component={InputText}
                                    name={`${name}.quantidade_problema_devolucao`}
                                    label="Quantidade com Problema / Devolução"
                                    placeholder="0"
                                    required
                                    validate={quantidadeValida}
                                    agrupadorMilharComDecimal
                                    suffix={
                                      index > 0 ? abreviacaoUnidadeMedida : null
                                    }
                                    dataTestId={`quantidade-${index}`}
                                  />
                                </div>
                                {index === 0 && (
                                  <div className="col-4">
                                    <Field
                                      component={Select}
                                      name="unidade_medida"
                                      label="Unidade de Medida"
                                      options={opcoesUnidadeMedida}
                                      required
                                      validate={required}
                                      dataTestId="unidade-medida"
                                    />
                                  </div>
                                )}
                              </div>
                              {indicesDuplicados.has(index) && (
                                <div
                                  className="erro-lote-duplicado mt-2"
                                  data-testid={`erro-lote-duplicado-${index}`}
                                >
                                  {MSG_LOTE_DUPLICADO}
                                </div>
                              )}
                            </div>
                          ))}

                          <div className="text-center mt-3">
                            {loteAtualCompleto ? (
                              botaoAdicionarLote
                            ) : (
                              <Tooltip title={TOOLTIP_ADICIONAR_LOTE}>
                                <span className="d-inline-block">
                                  {botaoAdicionarLote}
                                </span>
                              </Tooltip>
                            )}
                          </div>
                        </>
                      );
                    }}
                  </FieldArray>

                  <hr />

                  <div className="row">
                    <p className="head-green">
                      <b>Dados da Ocorrência</b>
                    </p>
                  </div>

                  <div className="row">
                    <div className="col-6">
                      <Field
                        component={Select}
                        name="tipo_ocorrencia"
                        label="Tipo de Ocorrência"
                        options={opcoesTipoPorCategoria(
                          values.categoria,
                          opcoesTipoOcorrenciaMapeadas,
                          opcoesMemorando.tipos_por_categoria,
                        )}
                        disabled={!values.categoria}
                        required
                        validate={required}
                        dataTestId="tipo-ocorrencia"
                      />
                    </div>
                    <div className="col-6">
                      <Field
                        component={Select}
                        name="motivo"
                        label="Motivo / Justificativa"
                        options={opcoesMotivoPorCategoriaETipo(
                          values.categoria,
                          values.tipo_ocorrencia,
                          opcoesMotivoMapeadas,
                          opcoesMemorando.motivos_por_categoria_e_tipo,
                        )}
                        naoDesabilitarPrimeiraOpcao
                        disabled={!values.categoria || !values.tipo_ocorrencia}
                        required
                        validate={required}
                        dataTestId="motivo"
                      />
                    </div>
                  </div>

                  {(exigeDescricao || !semLote) && (
                    <div className="row mt-3">
                      {exigeDescricao && (
                        <div className={semLote ? "col-12" : "col-8"}>
                          <Field
                            component={TextArea}
                            name="descricao_detalhada"
                            label="Descreva detalhadamente o Motivo / Justificativa da Ocorrência"
                            placeholder="Digite aqui a descrição detalhada do motivo / justificativa da ocorrência"
                            required
                            validate={required}
                            dataTestId="descricao-detalhada"
                          />
                        </div>
                      )}
                      {!semLote && (
                        <div
                          className={`col-4 ${
                            abaixoDoMinimo ? "quantidade-total-com-erro" : ""
                          }`}
                        >
                          <InputText
                            label="Quantidade Total com Problema / Devolução"
                            disabled
                            valorInicial={formataMilharDecimal(quantidadeTotal)}
                            suffix={abreviacaoUnidade}
                            dataTestId="quantidade-total"
                          />
                          {abaixoDoMinimo && (
                            <div
                              className="erro-quantidade-minima"
                              data-testid="erro-quantidade-minima"
                            >
                              Quantidade mínima para retirada é de 10 kg
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {!semLote &&
                    opcoesMemorando.tipos_que_exigem_quantidade_minima.includes(
                      values.tipo_ocorrencia,
                    ) && (
                      <div className="row mt-3">
                        <div className="col-12">
                          <div
                            className="alerta-quantidade-minima"
                            data-testid="alerta-quantidade-minima"
                          >
                            <i className="fas fa-exclamation-triangle" />
                            <span>
                              A quantidade mínima para retirada de não
                              perecíveis é de 10 kg. Quantidades inferiores da
                              indicada, solicitamos entrar em contato com o
                              cogestor ou Setor de Alimentação da DRE para
                              maiores esclarecimentos e orientações.
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                  <div className="row mt-4">
                    <p className="head-green">
                      <b>Anexos</b>
                    </p>
                    <div className="col-3">
                      <p className="anexos-obrigatorio mb-2">
                        <span className="required-asterisk">*</span>
                        Obrigatório anexar Fotos do Produto
                      </p>
                      <InputFile
                        name="anexos"
                        className="inputfile"
                        alignLeft
                        texto="Anexar Fotos do Produto"
                        accept=".pdf,.png,.jpg,.jpeg"
                        helpText="Extensões permitidas: PDF, PNG, JPG, JPEG. Tamanho máximo: 10MB."
                        limiteTamanho={DEZ_MB}
                        concatenarNovosArquivos
                        input={{ name: "anexos", multiple: true }}
                        setFiles={(novos) => setAnexos(novos)}
                        removeFile={(index) =>
                          setAnexos((atuais) =>
                            atuais.filter((_, i) => i !== index),
                          )
                        }
                        dataTestId="anexos"
                      />
                    </div>
                  </div>

                  <div className="row mt-3">
                    <div className="col-12">
                      <p className="texto-responsabilidade">
                        Os dados apontados neste relatório são de
                        responsabilidade do Diretor (Decreto n° 29.692, de 23 de
                        abril de 1991 e Portaria intersecretarial
                        001/2008/SMGSME) e de suma importância para o
                        abastecimento da unidade, caso ocorra algum erro no seu
                        preenchimento, poderá acarretar o envio inadequado do(s)
                        alimento(s).
                      </p>
                    </div>
                  </div>

                  <hr />

                  <div className="mt-4 mb-4">
                    <Botao
                      texto="Registrar Ocorrência"
                      type={BUTTON_TYPE.SUBMIT}
                      style={BUTTON_STYLE.GREEN}
                      className="float-end ms-3"
                      dataTestId="salvar-ocorrencia"
                      disabled={
                        Object.keys(errors).length > 0 ||
                        temDuplicados ||
                        anexos.length === 0 ||
                        abaixoDoMinimo
                      }
                    />
                    <Botao
                      texto="Cancelar"
                      type={BUTTON_TYPE.BUTTON}
                      style={BUTTON_STYLE.GREEN_OUTLINE}
                      className="float-end ms-3"
                      dataTestId="cancelar"
                      onClick={voltarParaListagem}
                    />
                  </div>
                </form>
              );
            }}
          />
        </div>
      </div>
    </Spin>
  );
};

export default RegistrarMemorandoOcorrencia;
