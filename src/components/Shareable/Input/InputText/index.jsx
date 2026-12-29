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

/**
 * @typedef {Object} InputTextProps
 * @property {React.ReactNode} [acrescentarAppend]
 * @property {boolean} [apenasNumeros]
 * @property {boolean} [agrupadorMilhar]
 * @property {boolean} [agrupadorMilharComDecimal]
 * @property {boolean} [agrupadorMilharPositivo]
 * @property {string} [className]
 * @property {number} [contador]
 * @property {string} [dataTestId]
 * @property {string} [dataTestIdDiv]
 * @property {boolean} [disabled]
 * @property {boolean} [esconderAsterisco]
 * @property {string} [helpText]
 * @property {string} [icone]
 * @property {string} [id]
 * @property {Object} [input]
 * @property {string} [inputMode]
 * @property {Function} [inputOnChange]
 * @property {string} [label]
 * @property {string} [labelClassName]
 * @property {(number | string)} [max]
 * @property {(number | string)} [maxlength]
 * @property {Object} [meta]
 * @property {(number | string)} [min]
 * @property {string} [name]
 * @property {Function} [onBlur]
 * @property {string} [pattern]
 * @property {string} [placeholder]
 * @property {React.ReactNode} [prefix]
 * @property {boolean} [proibeLetras]
 * @property {boolean} [proibeNumeros]
 * @property {boolean} [required]
 * @property {(number | string)} [step]
 * @property {React.ReactNode} [suffix]
 * @property {string} [title]
 * @property {boolean} [toLowerCaseActive]
 * @property {string} [tooltipIcone]
 * @property {string} [tooltipText]
 * @property {boolean} [toUppercaseActive]
 * @property {string} [type]
 * @property {string} [valorInicial]
 */

/**
 * @param {InputTextProps} props
 */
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

  const obterClasseComplemento = () => {
    if (prefix) return "input-com-prefixo";
    if (suffix) return "input-com-sufixo";
    return "";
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
      <div className={obterClasseComplemento()}>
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
      {contador ? (
        <ContadorCaracteres atual={input?.value.length} max={contador} />
      ) : null}
      <HelpText helpText={helpText} />
      <InputErroMensagem meta={meta} />
    </div>
  );
};

export default InputText;
