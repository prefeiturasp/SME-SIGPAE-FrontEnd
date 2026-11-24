import React from "react";
import { ConfigProvider, TimePicker } from "antd";
import localePortuguesBrasil from "antd/lib/locale/pt_BR";
import { InputErroMensagem } from "../InputErroMensagem";
import { HelpText } from "../../../Shareable/HelpText";
import TooltipIcone from "../../TooltipIcone";

import "./style.scss";
import moment from "moment";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { ENVIRONMENT } from "src/constants/config";

const portuguesBrasil = localePortuguesBrasil.default ?? localePortuguesBrasil;
const HABILITAR_CORRECAO_HORARIO_PADRAO = !ENVIRONMENT.includes("production");

const format = "HH:mm";

const converterHorario = (hora, habilitarCorrecaoHorario) => {
  if (!habilitarCorrecaoHorario) {
    return hora === "00:00" ? null : moment(hora, format);
  }

  if (!hora || hora === "00:00") return null;

  const horario = dayjs(hora, [format, "HH:mm:ss"], true);
  return horario.isValid() ? horario : null;
};

export const InputHorario = (props) => {
  const {
    input: { onChange, onBlur },
  } = props;
  const {
    disabled,
    placeholder,
    size,
    className,
    helpText,
    meta,
    horaAtual,
    required,
    label,
    esconderAsterisco,
    labelClassName,
    name,
    onChangeFunction,
    functionComponent,
    tooltipText,
    writable,
    habilitarCorrecaoHorario = HABILITAR_CORRECAO_HORARIO_PADRAO,
  } = props;

  if (habilitarCorrecaoHorario) {
    dayjs.extend(customParseFormat);
  }

  const aoAlterar = functionComponent ? onChangeFunction : onChange;

  const alterarHorario = (hora, textoHora) => {
    const horario = hora ? moment(hora.toDate()) : null;
    aoAlterar(horario, textoHora);
  };

  const seletorHorario = (
    <TimePicker
      defaultOpenValue={
        habilitarCorrecaoHorario
          ? dayjs("00:00", format)
          : moment("00:00", format)
      }
      size={size}
      onChange={habilitarCorrecaoHorario ? alterarHorario : aoAlterar}
      placeholder={placeholder}
      onBlur={onBlur}
      disabled={disabled}
      format={format}
      inputReadOnly={writable === undefined ? false : !writable}
      className={`${
        meta && meta.touched && (meta.error || meta.warning) && "invalid-field"
      }`}
      value={converterHorario(horaAtual, habilitarCorrecaoHorario)}
    />
  );

  return (
    <div className={`input-horario ${className}`}>
      <div>
        {label && [
          required && !esconderAsterisco && (
            <span key={0} className="required-asterisk">
              *
            </span>
          ),
          <label
            key={1}
            htmlFor={name}
            className={`col-form-label ${labelClassName}`}
          >
            {label}
          </label>,
        ]}
      </div>
      <div>
        {tooltipText && <TooltipIcone tooltipText={tooltipText} />}
        {habilitarCorrecaoHorario ? (
          <ConfigProvider locale={portuguesBrasil}>
            {seletorHorario}
          </ConfigProvider>
        ) : (
          seletorHorario
        )}

        <HelpText helpText={helpText} />
        <InputErroMensagem meta={meta} />
      </div>
    </div>
  );
};
