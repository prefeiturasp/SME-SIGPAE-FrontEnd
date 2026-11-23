import PropTypes from "prop-types";
import React from "react";
import { InputErroMensagem } from "../InputErroMensagem";
import { HelpText } from "../../../Shareable/HelpText";
import { ContadorCaracteres } from "../../ContadorCaracteres";
import "../style.scss";
import TooltipIcone from "../../TooltipIcone";
import {
  agruparMilharDecimal,
  agruparMilharInteirosPositivos,
} from "./helpers";
import { formataMilhar } from "src/helpers/utilities";

export const InputText = (props) => {
  const {
    acrescentarAppend,
    className,
    disabled,
    esconderAsterisco,
    helpText,
    input,
    label,
    labelClassName,
    meta,
    min,
    step,
    max,
    name,
    placeholder,
    required,
    title,
    tooltipText,
    tooltipIcone,
    maxlength,
    pattern,
    icone,
    contador,
    toUppercaseActive,
    toLowerCaseActive,
    apenasNumeros,
    id,
    proibeLetras,
    proibeNumeros,
    agrupadorMilhar,
    agrupadorMilharComDecimal,
    agrupadorMilharPositivo,
    valorInicial,
    inputOnChange,
    prefix,
    suffix,
    onBlur,
    dataTestId,
    dataTestIdDiv,
    inputMode,
  } = props;

  const inputProps = {
    ...input,
    onChange: (e) => {
      input?.onChange(e);
      inputOnChange && inputOnChange(e);
    },
    onBlur: (e) => {
      input?.onBlur(e);
      onBlur && onBlur(e);
    },
  };

  return (
    <div
      className={`input ${icone && "icon"}`}
      data-testid={dataTestIdDiv || "input-div"}
    >
      {label && [
        required && !esconderAsterisco && (
          <span key={0} className="required-asterisk">
            *
          </span>
        ),
        <label
          key={1}
          htmlFor={id || name || input?.name}
          className={`col-form-label ${labelClassName}`}
        >
          {label}
        </label>,
      ]}
      {tooltipText && (
        <TooltipIcone tooltipText={tooltipText} icone={tooltipIcone} />
      )}
      <div
        className={`${prefix ? "input-com-prefixo" : suffix ? "input-com-sufixo" : ""}`}
      >
        {prefix && <span className="prefix">{prefix}</span>}
        <input
          {...input}
          {...inputProps}
          className={`form-control ${className} ${
            meta &&
            (meta.touched || meta.submitFailed) &&
            (meta.error || meta.warning) &&
            "invalid-field"
          }`}
          id={id}
          data-testid={dataTestId}
          disabled={disabled}
          min={min}
          max={max}
          step={step}
          name={name}
          data-cy={input?.name}
          placeholder={placeholder}
          required={required}
          type={input?.type || "text"}
          inputMode={inputMode}
          title={title}
          pattern={pattern}
          maxLength={maxlength}
          value={valorInicial || input?.value}
          onInput={(e) => {
            e.target.value = toUppercaseActive
              ? e.target.value.toUpperCase()
              : e.target.value;
            e.target.value = toLowerCaseActive
              ? e.target.value.toLowerCase()
              : e.target.value;
            e.target.value = apenasNumeros
              ? e.target.value.replace(/\D/g, "")
              : e.target.value;
            e.target.value = proibeLetras
              ? e.target.value.replace(/[A-Za-z]/, "")
              : e.target.value;
            e.target.value = proibeNumeros
              ? e.target.value.replace(/[0-9]/, "")
              : e.target.value;
            e.target.value = agrupadorMilhar
              ? formataMilhar(e.target.value)
              : e.target.value;
            e.target.value = agrupadorMilharComDecimal
              ? agruparMilharDecimal(e.target.value)
              : e.target.value;
            e.target.value = agrupadorMilharPositivo
              ? agruparMilharInteirosPositivos(e.target.value)
              : e.target.value;
          }}
        />
        {suffix && <div className="suffix">{suffix}</div>}
      </div>
      {acrescentarAppend && (
        <div className="input-group-append">
          <span className="input-group-text" id="basic-addon1">
            {acrescentarAppend}
          </span>
        </div>
      )}
      {icone && <i className={icone} />}
      {contador && (
        <ContadorCaracteres atual={input?.value.length} max={contador} />
      )}
      <HelpText helpText={helpText} />
      <InputErroMensagem meta={meta} />
    </div>
  );
};

InputText.propTypes = {
  acrescentarAppend: PropTypes.node,
  apenasNumeros: PropTypes.bool,
  agrupadorMilhar: PropTypes.bool,
  agrupadorMilharComDecimal: PropTypes.bool,
  agrupadorMilharPositivo: PropTypes.bool,
  className: PropTypes.string,
  contador: PropTypes.number,
  dataTestId: PropTypes.string,
  dataTestIdDiv: PropTypes.string,
  disabled: PropTypes.bool,
  esconderAsterisco: PropTypes.bool,
  helpText: PropTypes.string,
  icone: PropTypes.string,
  id: PropTypes.string,
  input: PropTypes.object,
  inputMode: PropTypes.string,
  inputOnChange: PropTypes.func,
  label: PropTypes.string,
  labelClassName: PropTypes.string,
  max: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  maxlength: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  meta: PropTypes.object,
  min: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  name: PropTypes.string,
  onBlur: PropTypes.func,
  pattern: PropTypes.string,
  placeholder: PropTypes.string,
  prefix: PropTypes.node,
  proibeLetras: PropTypes.bool,
  proibeNumeros: PropTypes.bool,
  required: PropTypes.bool,
  step: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  suffix: PropTypes.node,
  title: PropTypes.string,
  toLowerCaseActive: PropTypes.bool,
  tooltipIcone: PropTypes.string,
  tooltipText: PropTypes.string,
  toUppercaseActive: PropTypes.bool,
  type: PropTypes.string,
  valorInicial: PropTypes.string,
};

export default InputText;
