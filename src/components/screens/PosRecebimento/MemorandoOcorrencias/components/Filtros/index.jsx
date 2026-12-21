import React, { useEffect, useMemo, useState } from "react";
import HTTP_STATUS from "http-status-codes";
import moment from "moment";
import { Field } from "react-final-form";
import { useNavigate } from "react-router-dom";

import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import CollapseFiltros from "src/components/Shareable/CollapseFiltros";
import { InputComData } from "src/components/Shareable/DatePicker";
import MultiSelect from "src/components/Shareable/FinalForm/MultiSelect";
import { InputText } from "src/components/Shareable/Input/InputText";
import Select from "src/components/Shareable/Select";
import { toastError } from "src/components/Shareable/Toast/dialogs";
import {
  MEMORANDO_OCORRENCIAS,
  POS_RECEBIMENTO,
  REGISTRAR_MEMORANDO_OCORRENCIA,
} from "src/configs/constants";
import { getDiretoriaregionalSimplissima } from "src/services/diretoriaRegional.service";
import { getEscolasParaFiltros } from "src/services/escola.service";

import "./styles.scss";

const mapearOpcoesMultiSelect = (opcoes = []) =>
  opcoes.map(({ valor, label }) => ({
    value: valor,
    label,
  }));

const normalizarListaSelecionada = (valor) => {
  if (!Array.isArray(valor)) {
    return [];
  }
  return valor.flat().filter(Boolean);
};

export const obterTiposPermitidosPorCategorias = (
  categoriasSelecionadas,
  opcoesMemorando,
) => {
  const categorias = normalizarListaSelecionada(categoriasSelecionadas);
  const todosOsTipos = opcoesMemorando.tipos_ocorrencia || [];

  if (categorias.length === 0) {
    return new Set(todosOsTipos.map((opcao) => opcao.valor));
  }

  const tiposPorCategoria = opcoesMemorando.tipos_por_categoria || {};
  const permitidos = new Set();
  categorias.forEach((categoria) => {
    (tiposPorCategoria[categoria] || []).forEach((tipo) =>
      permitidos.add(tipo),
    );
  });
  return permitidos;
};

const CAMPOS_OPCIONAIS = [
  "categoria",
  "produto",
  "tipo_ocorrencia",
  "status",
  "data_inicial",
  "data_final",
];

const limparCamposOpcionais = (form) => {
  CAMPOS_OPCIONAIS.forEach((campo) => form.change(campo, undefined));
};

const validarObrigatorio = (valor) => {
  if (valor === undefined || valor === null || valor === "") {
    return "Campo obrigatório";
  }
  if (Array.isArray(valor) && valor.flat().filter(Boolean).length === 0) {
    return "Campo obrigatório";
  }
  return undefined;
};

export const parsearDataFiltro = (valor) => {
  if (!valor) {
    return null;
  }
  const data = moment(valor, "DD/MM/YYYY", true);
  return data.isValid() ? data.toDate() : null;
};

export const normalizarFiltrosSubmetidos = (values = {}) => {
  const filtros = {};

  if (values.dre) {
    filtros.dre = values.dre;
  }

  const unidades = normalizarListaSelecionada(values.unidades_educacionais);
  if (unidades.length > 0) {
    filtros.unidades_educacionais = unidades;
  }

  const categoria = normalizarListaSelecionada(values.categoria);
  if (categoria.length > 0) {
    filtros.categoria = categoria;
  }

  const produto = (values.produto || "").trim();
  if (produto) {
    filtros.produto = produto;
  }

  const tipoOcorrencia = normalizarListaSelecionada(values.tipo_ocorrencia);
  if (tipoOcorrencia.length > 0) {
    filtros.tipo_ocorrencia = tipoOcorrencia;
  }

  if (values.data_inicial) {
    filtros.data_inicial = values.data_inicial;
  }

  if (values.data_final) {
    filtros.data_final = values.data_final;
  }

  const status = normalizarListaSelecionada(values.status);
  if (status.length > 0) {
    filtros.status = status;
  }

  return filtros;
};

const Filtros = ({ opcoesMemorando, onFiltrar, onLimpar, modo }) => {
  const navigate = useNavigate();
  const ehAnalise = modo === "analise";

  const [diretoriasRegionais, setDiretoriasRegionais] = useState([]);
  const [unidadesEducacionais, setUnidadesEducacionais] = useState([]);
  const [carregandoUEs, setCarregandoUEs] = useState(false);

  useEffect(() => {
    if (!ehAnalise) return undefined;
    let ativo = true;
    (async () => {
      const resp = await getDiretoriaregionalSimplissima();
      if (!ativo) return;
      if (resp?.status === HTTP_STATUS.OK) {
        const ordenadas = [...resp.data.results].sort((a, b) =>
          a.nome.localeCompare(b.nome, "pt-BR"),
        );
        setDiretoriasRegionais(ordenadas);
      } else {
        toastError(
          "Não foi possível carregar as Diretorias Regionais de Educação.",
        );
      }
    })();
    return () => {
      ativo = false;
    };
  }, [ehAnalise]);

  const carregarUEsPorDre = async (dreUuid) => {
    setUnidadesEducacionais([]);
    if (!dreUuid) return;
    setCarregandoUEs(true);
    const response = await getEscolasParaFiltros({
      diretoria_regional__uuid: dreUuid,
    });
    const results =
      response?.status === HTTP_STATUS.OK && Array.isArray(response.data)
        ? response.data
        : [];
    const ordenadas = [...results]
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
      .map((ue) => ({
        value: ue.uuid,
        label: ue.codigo_eol ? `${ue.codigo_eol} - ${ue.nome}` : ue.nome,
      }));
    setUnidadesEducacionais(ordenadas);
    setCarregandoUEs(false);
  };

  const opcoesCategoria = useMemo(
    () => mapearOpcoesMultiSelect(opcoesMemorando.categorias),
    [opcoesMemorando.categorias],
  );

  const opcoesTipoOcorrenciaTodas = useMemo(
    () => mapearOpcoesMultiSelect(opcoesMemorando.tipos_ocorrencia),
    [opcoesMemorando.tipos_ocorrencia],
  );

  const opcoesStatus = useMemo(
    () => mapearOpcoesMultiSelect(opcoesMemorando.status),
    [opcoesMemorando.status],
  );

  const onSubmit = (values) => {
    onFiltrar(normalizarFiltrosSubmetidos(values));
  };

  return (
    <div className="filtros-memorando-ocorrencias">
      <CollapseFiltros
        titulo={
          ehAnalise ? "Filtrar Memorando de Ocorrências" : "Filtrar Ocorrências"
        }
        onSubmit={onSubmit}
        onClear={onLimpar}
      >
        {(values, form) => {
          const tiposPermitidos = obterTiposPermitidosPorCategorias(
            values.categoria,
            opcoesMemorando,
          );
          const opcoesTipoOcorrencia = opcoesTipoOcorrenciaTodas.filter(
            (opcao) => tiposPermitidos.has(opcao.value),
          );

          const handleAlterarCategoria = (categoriasSelecionadas) => {
            const novosTiposPermitidos = obterTiposPermitidosPorCategorias(
              categoriasSelecionadas,
              opcoesMemorando,
            );
            const tiposAtuais = normalizarListaSelecionada(
              values.tipo_ocorrencia,
            );
            const tiposValidos = tiposAtuais.filter((tipo) =>
              novosTiposPermitidos.has(tipo),
            );
            if (tiposValidos.length !== tiposAtuais.length) {
              form.change(
                "tipo_ocorrencia",
                tiposValidos.length > 0 ? tiposValidos : undefined,
              );
            }
          };

          const uesSelecionadas = normalizarListaSelecionada(
            values.unidades_educacionais,
          );
          const demaisFiltrosHabilitados =
            !ehAnalise || (Boolean(values.dre) && uesSelecionadas.length > 0);

          return (
            <>
              {ehAnalise && (
                <div className="row">
                  <div className="col-6 mt-2">
                    <Field
                      component={Select}
                      name="dre"
                      label="Filtrar por DRE"
                      placeholder="Selecione uma DRE"
                      naoDesabilitarPrimeiraOpcao
                      required
                      validate={validarObrigatorio}
                      usarDirty
                      options={[
                        { nome: "Selecione uma DRE", uuid: "" },
                        ...diretoriasRegionais,
                      ]}
                      onChangeEffect={(e) => {
                        const novaDre = e.target.value;
                        form.change("unidades_educacionais", undefined);
                        form.resetFieldState("unidades_educacionais");
                        limparCamposOpcionais(form);
                        carregarUEsPorDre(novaDre);
                      }}
                    />
                  </div>

                  <div className="col-6 mt-2">
                    <Field
                      component={MultiSelect}
                      options={unidadesEducacionais}
                      label="Filtrar por UE"
                      name="unidades_educacionais"
                      nomeDoItemNoPlural="Unidades Educacionais"
                      pluralFeminino
                      placeholder={
                        carregandoUEs
                          ? "Carregando Unidades..."
                          : "Selecione as Unidades"
                      }
                      required
                      validate={validarObrigatorio}
                      disabled={!values.dre || carregandoUEs}
                      onChangeEffect={(selecionadas) => {
                        const total =
                          normalizarListaSelecionada(selecionadas).length;
                        if (total === 0) {
                          limparCamposOpcionais(form);
                        }
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="row">
                <div className="col-6 mt-2">
                  <Field
                    component={MultiSelect}
                    disableSearch
                    options={opcoesCategoria}
                    label="Filtrar por Categoria"
                    name="categoria"
                    nomeDoItemNoPlural="Categorias"
                    pluralFeminino
                    placeholder="Selecione uma Categoria"
                    onChangeEffect={handleAlterarCategoria}
                    disabled={!demaisFiltrosHabilitados}
                  />
                </div>

                <div className="col-6 mt-2">
                  <Field
                    component={InputText}
                    label="Filtrar por Produto"
                    name="produto"
                    dataTestId="filtro-produto"
                    placeholder="Digite aqui o Nome do Produto"
                    className="input-busca-memorando"
                    disabled={!demaisFiltrosHabilitados}
                  />
                </div>
              </div>

              <div className="row mt-2">
                <div className="col-6">
                  <Field
                    component={MultiSelect}
                    disableSearch
                    options={opcoesTipoOcorrencia}
                    label="Filtrar por Tipo de Ocorrência"
                    name="tipo_ocorrencia"
                    nomeDoItemNoPlural="Tipos de Ocorrência"
                    placeholder="Selecione um Tipo de Ocorrência"
                    disabled={!demaisFiltrosHabilitados}
                  />
                </div>

                <div className="col-6">
                  <Field
                    component={MultiSelect}
                    disableSearch
                    options={opcoesStatus}
                    label="Filtrar por Status"
                    name="status"
                    nomeDoItemNoPlural="Status"
                    placeholder="Selecione os Status"
                    disabled={!demaisFiltrosHabilitados}
                  />
                </div>
              </div>

              <div className="row mt-2">
                <div className="col-3">
                  <Field
                    component={InputComData}
                    label="Período"
                    name="data_inicial"
                    className="data-field-memorando"
                    placeholder="De"
                    minDate={null}
                    maxDate={
                      parsearDataFiltro(values.data_final) ||
                      (ehAnalise ? new Date() : null)
                    }
                    disabled={!demaisFiltrosHabilitados}
                  />
                </div>

                <div className="col-3">
                  <Field
                    component={InputComData}
                    label="&nbsp;"
                    name="data_final"
                    className="data-field-memorando"
                    popperPlacement="bottom-end"
                    placeholder="Até"
                    minDate={parsearDataFiltro(values.data_inicial)}
                    maxDate={ehAnalise ? new Date() : null}
                    disabled={!demaisFiltrosHabilitados}
                  />
                </div>
              </div>
            </>
          );
        }}
      </CollapseFiltros>

      {!ehAnalise && (
        <div className="pt-4 pb-3 d-flex justify-content-start">
          <Botao
            texto="Registrar Ocorrência"
            type={BUTTON_TYPE.BUTTON}
            style={BUTTON_STYLE.GREEN}
            dataTestId="registrar-ocorrencia"
            onClick={() =>
              navigate(
                `/${POS_RECEBIMENTO}/${MEMORANDO_OCORRENCIAS}/${REGISTRAR_MEMORANDO_OCORRENCIA}`,
              )
            }
          />
        </div>
      )}
    </div>
  );
};

export default Filtros;
