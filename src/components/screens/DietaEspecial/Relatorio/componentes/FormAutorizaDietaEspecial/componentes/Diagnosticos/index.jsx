import React, { useEffect, useMemo, useState } from "react";
import { Checkbox, Select } from "antd";
import { Field } from "react-final-form";
import { slugify } from "../../../../../../helper";

const compararPorNome = (a, b) => {
  if (a.nome > b.nome) return 1;
  if (b.nome > a.nome) return -1;
  return 0;
};

const Diagnosticos = ({
  diagnosticos = [],
  setDiagnosticosSelecionados,
  selectedValues,
  alergiasError,
  setAlergiasError,
}) => {
  const [uuidsSelecionados, setUuidsSelecionados] = useState(() =>
    Array.isArray(selectedValues)
      ? selectedValues.map((item) => String(item.uuid))
      : [],
  );

  useEffect(() => {
    if (Array.isArray(selectedValues)) {
      setUuidsSelecionados(selectedValues.map((item) => String(item.uuid)));
    }
  }, [selectedValues]);

  const opcoesOrdenadas = useMemo(() => {
    const selecionadosSet = new Set(uuidsSelecionados);
    const selecionadas = diagnosticos
      .filter((op) => selecionadosSet.has(String(op.uuid)))
      .sort(compararPorNome);
    const naoSelecionadas = diagnosticos
      .filter((op) => !selecionadosSet.has(String(op.uuid)))
      .sort(compararPorNome);
    return [...selecionadas, ...naoSelecionadas];
  }, [diagnosticos, uuidsSelecionados]);

  const handleAlterarSelecao = (novosUuids, inputOnChange) => {
    const idsNormalizados = novosUuids.map((id) => String(id));
    if (alergiasError && idsNormalizados.length > 0) {
      setAlergiasError(false);
    }
    setUuidsSelecionados(idsNormalizados);
    setDiagnosticosSelecionados(idsNormalizados);
    if (inputOnChange) {
      const objetosSelecionados = diagnosticos.filter((op) =>
        idsNormalizados.includes(String(op.uuid)),
      );
      inputOnChange(objetosSelecionados);
    }
  };

  return (
    <div className="row">
      <div className="col-12 pt-2 input title">
        <span className="required-asterisk">*</span>
        <label htmlFor="diagnosticos-select">Relação por Diagnóstico</label>
      </div>
      <div className="col-12">
        <Field name="alergias_intolerancias">
          {({ input }) => (
            <Select
              id="diagnosticos-select"
              data-testid="diagnosticos-select"
              mode="multiple"
              showSearch
              style={{ width: "100%" }}
              placeholder=""
              value={uuidsSelecionados}
              onChange={(novosUuids) =>
                handleAlterarSelecao(novosUuids, input.onChange)
              }
              notFoundContent="Nenhuma opção encontrada"
              filterOption={(inputValue, option) => {
                const termo = slugify((inputValue || "").toLowerCase());
                const texto = slugify(
                  String(option?.label || "").toLowerCase(),
                );
                return texto.includes(termo);
              }}
              optionLabelProp="label"
              options={opcoesOrdenadas.map((op) => ({
                value: String(op.uuid),
                label: op.nome,
              }))}
              optionRender={(option) => {
                const selecionado = uuidsSelecionados.includes(
                  String(option.value),
                );
                return (
                  <div
                    className="d-flex align-items-center gap-2"
                    style={{ fontWeight: selecionado ? 900 : 400 }}
                  >
                    <Checkbox checked={selecionado} tabIndex={-1} />
                    <span>{option.label}</span>
                  </div>
                );
              }}
            />
          )}
        </Field>
        {alergiasError && (
          <p className="mt-2" style={{ color: "#a50e05", fontSize: "12px" }}>
            Campo obrigatório
          </p>
        )}
      </div>
    </div>
  );
};

export default Diagnosticos;
