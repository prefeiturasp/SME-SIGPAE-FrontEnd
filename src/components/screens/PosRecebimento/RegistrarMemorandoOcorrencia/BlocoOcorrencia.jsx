import React, { useEffect, useRef } from "react";
import { Tooltip } from "antd";
import { Field } from "react-final-form";
import { FieldArray } from "react-final-form-arrays";

import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import { InputComData } from "src/components/Shareable/DatePicker";
import InputFile from "src/components/Shareable/Input/InputFile";
import InputText from "src/components/Shareable/Input/InputText";
import Select from "src/components/Shareable/Select";
import { TextArea } from "src/components/Shareable/TextArea/TextArea";
import { DEZ_MB } from "src/constants/shared";
import { required } from "src/helpers/fieldValidators";
import { formataMilharDecimal } from "src/helpers/utilities";

import {
  calcularQuantidadeTotal,
  criarLote,
  ehCategoriaSemLote,
  indicesLotesDuplicados,
  loteEstaCompleto,
  MSG_LOTE_DUPLICADO,
  ocorrenciaAbaixoDoMinimo,
  opcoesMotivoPorCategoriaETipo,
  opcoesTipoPorCategoria,
  padronizarTextoMaiusculoSemAcento,
  quantidadeValida,
} from "./helpers";

const TOOLTIP_ADICIONAR_LOTE =
  "Preencha os dados do lote atual para adicionar um novo lote.";

const LimparCamposDependentes = ({
  prefix,
  ocorrenciaIndex,
  categoria,
  tipoOcorrencia,
  motivo,
  motivosQueExigemDescricao,
  semLote,
  quantidadePrimeiroLote,
  onEntrarModoSemLote,
  form,
}) => {
  const anterior = useRef({
    categoria,
    tipoOcorrencia,
    motivo,
    semLote,
    quantidadePrimeiroLote,
  });
  useEffect(() => {
    if (anterior.current.categoria !== categoria) {
      form.change(`${prefix}.tipo_ocorrencia`, undefined);
      form.change(`${prefix}.motivo`, undefined);
      form.change(`${prefix}.descricao_detalhada`, undefined);
      const quantidadePreservada =
        anterior.current.quantidadePrimeiroLote ??
        form.getState().values.ocorrencias?.[ocorrenciaIndex]?.lotes?.[0]
          ?.quantidade_problema_devolucao ??
        "0";
      if (semLote) {
        form.change(`${prefix}.lotes`, [
          {
            ...criarLote(),
            quantidade_problema_devolucao: quantidadePreservada,
          },
        ]);
        onEntrarModoSemLote?.(ocorrenciaIndex);
      } else if (anterior.current.semLote) {
        form.change(
          `${prefix}.lotes[0].quantidade_problema_devolucao`,
          quantidadePreservada,
        );
      }
    } else if (anterior.current.tipoOcorrencia !== tipoOcorrencia) {
      form.change(`${prefix}.motivo`, undefined);
      form.change(`${prefix}.descricao_detalhada`, undefined);
    } else if (
      anterior.current.motivo !== motivo &&
      !motivosQueExigemDescricao.includes(motivo)
    ) {
      form.change(`${prefix}.descricao_detalhada`, undefined);
    }
    anterior.current = {
      categoria,
      tipoOcorrencia,
      motivo,
      semLote,
      quantidadePrimeiroLote:
        anterior.current.categoria !== categoria &&
        (semLote || anterior.current.semLote)
          ? anterior.current.quantidadePrimeiroLote
          : quantidadePrimeiroLote,
    };
  }, [
    prefix,
    ocorrenciaIndex,
    categoria,
    tipoOcorrencia,
    motivo,
    motivosQueExigemDescricao,
    semLote,
    quantidadePrimeiroLote,
    onEntrarModoSemLote,
    form,
  ]);
  return null;
};

const BlocoOcorrencia = ({
  name,
  ocorrenciaIndex,
  ocorrencia,
  opcoesCategoria,
  opcoesTipoOcorrenciaMapeadas,
  opcoesMotivoMapeadas,
  opcoesUnidadeMedida,
  opcoesMemorando,
  form,
  onRemoverLote,
  onEntrarModoSemLote,
  onAtualizarAnexos,
  onRemoverAnexo,
}) => {
  const semLote = ehCategoriaSemLote(
    ocorrencia?.categoria,
    opcoesMemorando.categorias_sem_lote,
  );
  const indicesDuplicados = semLote
    ? new Set()
    : indicesLotesDuplicados(ocorrencia?.lotes);
  const quantidadeTotal = calcularQuantidadeTotal(ocorrencia?.lotes);
  const abreviacaoUnidade =
    opcoesUnidadeMedida.find(
      (opcao) => opcao.uuid === ocorrencia?.unidade_medida,
    )?.nome || "";
  const abaixoDoMinimo = ocorrenciaAbaixoDoMinimo(
    ocorrencia,
    opcoesUnidadeMedida,
    opcoesMemorando,
  );
  const exigeDescricao = opcoesMemorando.motivos_que_exigem_descricao.includes(
    ocorrencia?.motivo,
  );

  return (
    <div
      className="ocorrencia-memorando"
      data-testid={`ocorrencia-${ocorrenciaIndex}`}
    >
      <div className="row">
        <p className="head-green">
          <b>Dados do Produto</b>
        </p>
      </div>

      <div className="row">
        <div className="col-4">
          <Field
            component={Select}
            name={`${name}.categoria`}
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
            name={`${name}.produto`}
            label="Produto"
            placeholder="Digite aqui o Nome do Produto"
            required
            validate={required}
            parse={padronizarTextoMaiusculoSemAcento}
            dataTestId="produto"
          />
        </div>
      </div>

      <FieldArray name={`${name}.lotes`}>
        {({ fields }) => {
          if (semLote) {
            return (
              <div className="row mt-3">
                <div className="col-4">
                  <Field
                    component={InputText}
                    name={`${name}.lotes[0].quantidade_problema_devolucao`}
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
                    name={`${name}.unidade_medida`}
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

          const loteAtualCompleto =
            loteEstaCompleto(
              ocorrencia?.lotes?.[ocorrencia.lotes.length - 1],
            ) && Boolean(ocorrencia?.unidade_medida);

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
              {fields.map((loteName, index) => (
                <div key={loteName} className="lote-memorando">
                  {index > 0 && (
                    <div className="d-flex justify-content-end">
                      <Botao
                        texto=""
                        type={BUTTON_TYPE.BUTTON}
                        style={BUTTON_STYLE.GREEN_OUTLINE}
                        icon="fas fa-trash"
                        tooltipExterno="Remover Lote"
                        dataTestId={`remover-lote-${index}`}
                        onClick={onRemoverLote(ocorrenciaIndex, index)}
                      />
                    </div>
                  )}

                  <div className="row mt-3">
                    <div className="col-4">
                      <Field
                        component={InputText}
                        name={`${loteName}.lote`}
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
                        name={`${loteName}.marca`}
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
                        name={`${loteName}.data_fabricacao`}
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
                        name={`${loteName}.data_validade`}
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
                        name={`${loteName}.quantidade_problema_devolucao`}
                        label="Quantidade com Problema / Devolução"
                        placeholder="0"
                        required
                        validate={quantidadeValida}
                        agrupadorMilharComDecimal
                        suffix={index > 0 ? abreviacaoUnidade : null}
                        dataTestId={`quantidade-${index}`}
                      />
                    </div>
                    {index === 0 && (
                      <div className="col-4">
                        <Field
                          component={Select}
                          name={`${name}.unidade_medida`}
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
                    <span className="d-inline-block">{botaoAdicionarLote}</span>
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
            name={`${name}.tipo_ocorrencia`}
            label="Tipo de Ocorrência"
            options={opcoesTipoPorCategoria(
              ocorrencia?.categoria,
              opcoesTipoOcorrenciaMapeadas,
              opcoesMemorando.tipos_por_categoria,
            )}
            disabled={!ocorrencia?.categoria}
            required
            validate={required}
            dataTestId="tipo-ocorrencia"
          />
        </div>
        <div className="col-6">
          <Field
            component={Select}
            name={`${name}.motivo`}
            label="Motivo / Justificativa"
            options={opcoesMotivoPorCategoriaETipo(
              ocorrencia?.categoria,
              ocorrencia?.tipo_ocorrencia,
              opcoesMotivoMapeadas,
              opcoesMemorando.motivos_por_categoria_e_tipo,
            )}
            naoDesabilitarPrimeiraOpcao
            disabled={!ocorrencia?.categoria || !ocorrencia?.tipo_ocorrencia}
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
                name={`${name}.descricao_detalhada`}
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
          ocorrencia?.tipo_ocorrencia,
        ) && (
          <div className="row mt-3">
            <div className="col-12">
              <div
                className="alerta-quantidade-minima"
                data-testid="alerta-quantidade-minima"
              >
                <i className="fas fa-exclamation-triangle" />
                <span>
                  A quantidade mínima para retirada de não perecíveis é de 10
                  kg. Quantidades inferiores da indicada, solicitamos entrar em
                  contato com o cogestor ou Setor de Alimentação da DRE para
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
            name={`${name}.anexos`}
            className="inputfile"
            alignLeft
            texto="Anexar Fotos do Produto"
            accept=".pdf,.png,.jpg,.jpeg"
            helpText="Extensões permitidas: PDF, PNG, JPG, JPEG. Tamanho máximo: 10MB."
            limiteTamanho={DEZ_MB}
            concatenarNovosArquivos
            input={{ name: `${name}.anexos`, multiple: true }}
            setFiles={(novos) => onAtualizarAnexos(ocorrenciaIndex, novos)}
            removeFile={(fileIndex) =>
              onRemoverAnexo(ocorrenciaIndex, fileIndex)
            }
            dataTestId="anexos"
          />
        </div>
      </div>
      <LimparCamposDependentes
        prefix={name}
        ocorrenciaIndex={ocorrenciaIndex}
        categoria={ocorrencia?.categoria}
        tipoOcorrencia={ocorrencia?.tipo_ocorrencia}
        motivo={ocorrencia?.motivo}
        motivosQueExigemDescricao={opcoesMemorando.motivos_que_exigem_descricao}
        semLote={semLote}
        quantidadePrimeiroLote={
          ocorrencia?.lotes?.[0]?.quantidade_problema_devolucao
        }
        onEntrarModoSemLote={onEntrarModoSemLote}
        form={form}
      />
    </div>
  );
};

export default BlocoOcorrencia;
