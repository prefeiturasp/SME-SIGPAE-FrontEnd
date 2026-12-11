import React, { useMemo } from "react";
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
import {
  MEMORANDO_OCORRENCIAS,
  POS_RECEBIMENTO,
  REGISTRAR_MEMORANDO_OCORRENCIA,
} from "src/configs/constants";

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

export const parsearDataFiltro = (valor) => {
  if (!valor) {
    return null;
  }
  const data = moment(valor, "DD/MM/YYYY", true);
  return data.isValid() ? data.toDate() : null;
};

export const normalizarFiltrosSubmetidos = (values = {}) => {
  const filtros = {};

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

const Filtros = ({ opcoesMemorando, onFiltrar, onLimpar }) => {
  const navigate = useNavigate();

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
        titulo="Filtrar Ocorrências"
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

          return (
            <>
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
                    maxDate={parsearDataFiltro(values.data_final)}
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
                    maxDate={null}
                  />
                </div>
              </div>
            </>
          );
        }}
      </CollapseFiltros>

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
    </div>
  );
};

export default Filtros;
