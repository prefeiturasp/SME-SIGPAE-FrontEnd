import React from "react";
import InputErroMensagem from "../../Input/InputErroMensagem";
import { ContadorCaracteres } from "../../ContadorCaracteres";
import TooltipIcone from "../../TooltipIcone";
import "../style.scss";

/**
 * @typedef {Object} TextAreaProps
 * @property {string} [className]
 * @property {boolean} [disabled]
 * @property {string} [helpText]
 * @property {Object} [input]
 * @property {string} [label]
 * @property {Object} [meta]
 * @property {string} [name]
 * @property {string} [placeholder]
 * @property {boolean} [required]
 * @property {number} [contador]
 * @property {string} [valorInicial]
 * @property {string} [tooltipText]
 * @property {string} [height]
 * @property {number} [maxLength]
 * @property {Function} [inputOnChange]
 * @property {string} [dataTestId]
 */

/**
 * @param {TextAreaProps} props
 */
export const TextArea = (props) => {
  const {
    className,
    disabled,
    helpText,
    input,
    label,
    meta,
    name,
    placeholder,
    required,
    maxLength,
    contador,
    valorInicial,
    height,
    inputOnChange,
    dataTestId,
    tooltipText,
  } = props;

  const inputProps = {
    ...input,
    onChange: (e) => {
      input?.onChange(e);
      inputOnChange && inputOnChange(e);
    },
  };

  return (
    <div className="textarea" data-testid="textarea-div">
      {label && [
        required && (
          <span key={1} className="required-asterisk">
            *
          </span>
        ),
        <label key={2} htmlFor={name} className="col-form-label">
          {label}
        </label>,
      ]}
      {tooltipText && <TooltipIcone tooltipText={tooltipText} />}
      <textarea
        style={height && { height: height + "px" }}
        {...input}
        {...inputProps}
        className={`form-control ${className} ${
          meta?.touched && meta?.error && "invalid-field"
        }`}
        data-testid={dataTestId}
        disabled={disabled}
        name={name}
        placeholder={placeholder}
        maxLength={maxLength}
        required={required}
        value={valorInicial || input?.value}
      />
      {contador ? (
        <ContadorCaracteres atual={input?.value.length} max={contador} />
      ) : null}
      <div className="help-text">{helpText}</div>
      <InputErroMensagem meta={meta} />
    </div>
  );
};
