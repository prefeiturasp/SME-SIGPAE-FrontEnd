import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Spin } from "antd";
import arrayMutators from "final-form-arrays";
import { Form } from "react-final-form";
import { FieldArray } from "react-final-form-arrays";
import { useNavigate } from "react-router-dom";

import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import ModalGenerico from "src/components/Shareable/ModalGenerico";
import { toastSuccess } from "src/components/Shareable/Toast/dialogs";
import { MEMORANDO_OCORRENCIAS, POS_RECEBIMENTO } from "src/configs/constants";
import { exibeError } from "src/helpers/utilities";
import { getUnidadesDeMedidaLogistica } from "src/services/cronograma.service";
import {
  cadastraMemorandoOcorrencia,
  getOpcoesMemorandoOcorrencia,
} from "src/services/posRecebimento.service";

import BlocoOcorrencia from "./BlocoOcorrencia";
import {
  criarOcorrencia,
  ehCategoriaSemLote,
  indicesLotesDuplicados,
  mapearOpcoes,
  montarPayload,
  ocorrenciaAbaixoDoMinimo,
  ocorrenciaEstaCompleta,
  PLACEHOLDER_CATEGORIA,
} from "./helpers";

import "./styles.scss";

const PLACEHOLDER_UNIDADE_MEDIDA = {
  uuid: "",
  nome: "Selecione uma unidade de medida",
};

const removerItemPorIndice = (lista, indice) =>
  lista.filter((_, i) => i !== indice);

const RegistrarMemorandoOcorrencia = () => {
  const navigate = useNavigate();
  const valoresIniciais = useMemo(
    () => ({ ocorrencias: [criarOcorrencia()] }),
    [],
  );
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
  const [anexosPorOcorrencia, setAnexosPorOcorrencia] = useState([[]]);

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

  const handleEntrarModoSemLote = useCallback((ocorrenciaIndex) => {
    setLoteParaExcluir((atual) =>
      atual?.ocorrenciaIndex === ocorrenciaIndex ? null : atual,
    );
  }, []);

  const adicionarListaAnexos = useCallback(() => {
    setAnexosPorOcorrencia((atuais) => [...atuais, []]);
  }, []);

  const atualizarAnexos = useCallback((ocorrenciaIndex, novos) => {
    setAnexosPorOcorrencia((atuais) =>
      atuais.map((lista, index) => (index === ocorrenciaIndex ? novos : lista)),
    );
  }, []);

  const removerAnexo = useCallback((ocorrenciaIndex, fileIndex) => {
    setAnexosPorOcorrencia((atuais) =>
      atuais.map((lista, index) =>
        index === ocorrenciaIndex
          ? removerItemPorIndice(lista, fileIndex)
          : lista,
      ),
    );
  }, []);

  const enviar = async (values) => {
    try {
      setCarregando(true);
      const response = await cadastraMemorandoOcorrencia(
        montarPayload(
          values,
          anexosPorOcorrencia,
          opcoesMemorando.categorias_sem_lote,
        ),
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
    if (!loteParaExcluir) return;
    form.mutators.remove(
      `ocorrencias[${loteParaExcluir.ocorrenciaIndex}].lotes`,
      loteParaExcluir.loteIndex,
    );
    setLoteParaExcluir(null);
  };

  const handleRemoverLote = (ocorrenciaIndex, loteIndex) => () =>
    setLoteParaExcluir({ ocorrenciaIndex, loteIndex });

  return (
    <Spin tip="Carregando..." spinning={carregando}>
      <div className="card mt-3 card-registrar-memorando-ocorrencia">
        <div className="card-body">
          <Form
            onSubmit={enviar}
            initialValues={valoresIniciais}
            mutators={{ ...arrayMutators }}
            render={({ handleSubmit, values, invalid, form }) => {
              const ocorrencias = values.ocorrencias || [];
              const ultimoIndice = ocorrencias.length - 1;
              const ocorrenciaAtualCompleta =
                ultimoIndice >= 0 &&
                ocorrenciaEstaCompleta(
                  ocorrencias[ultimoIndice],
                  anexosPorOcorrencia[ultimoIndice] || [],
                  opcoesMemorando,
                );
              const temErroValidacao = ocorrencias.some((ocorrencia, index) => {
                const semLote = ehCategoriaSemLote(
                  ocorrencia?.categoria,
                  opcoesMemorando.categorias_sem_lote,
                );
                const temDuplicados =
                  !semLote &&
                  indicesLotesDuplicados(ocorrencia?.lotes).size > 0;
                const abaixoDoMinimo = ocorrenciaAbaixoDoMinimo(
                  ocorrencia,
                  opcoesUnidadeMedida,
                  opcoesMemorando,
                );
                const semAnexos =
                  (anexosPorOcorrencia[index] || []).length === 0;
                return temDuplicados || abaixoDoMinimo || semAnexos;
              });

              return (
                <form onSubmit={handleSubmit}>
                  <ModalGenerico
                    show={loteParaExcluir !== null}
                    titulo="Excluir Lote"
                    texto="Deseja realmente excluir o Lote?"
                    handleClose={() => setLoteParaExcluir(null)}
                    handleSim={() => confirmarExclusao(form)}
                  />

                  <FieldArray name="ocorrencias">
                    {({ fields }) => (
                      <>
                        {fields.map((name, ocorrenciaIndex) => (
                          <BlocoOcorrencia
                            key={name}
                            name={name}
                            ocorrenciaIndex={ocorrenciaIndex}
                            ocorrencia={ocorrencias[ocorrenciaIndex]}
                            opcoesCategoria={opcoesCategoria}
                            opcoesTipoOcorrenciaMapeadas={
                              opcoesTipoOcorrenciaMapeadas
                            }
                            opcoesMotivoMapeadas={opcoesMotivoMapeadas}
                            opcoesUnidadeMedida={opcoesUnidadeMedida}
                            opcoesMemorando={opcoesMemorando}
                            form={form}
                            onRemoverLote={handleRemoverLote}
                            onEntrarModoSemLote={handleEntrarModoSemLote}
                            onAtualizarAnexos={atualizarAnexos}
                            onRemoverAnexo={removerAnexo}
                          />
                        ))}

                        <div className="text-center mt-4">
                          <Botao
                            texto="+ Adicionar Produto/Ocorrência"
                            type={BUTTON_TYPE.BUTTON}
                            style={BUTTON_STYLE.GREEN_OUTLINE}
                            dataTestId="adicionar-ocorrencia"
                            disabled={!ocorrenciaAtualCompleta}
                            onClick={() => {
                              fields.push(criarOcorrencia());
                              adicionarListaAnexos();
                            }}
                          />
                        </div>
                      </>
                    )}
                  </FieldArray>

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
                      disabled={invalid || temErroValidacao}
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
