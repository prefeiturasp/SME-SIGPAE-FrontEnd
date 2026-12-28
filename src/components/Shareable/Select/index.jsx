import React from "react";
import "./style.scss";
import { InputErroMensagem } from "../Input/InputErroMensagem";
import { HelpText } from "../../Shareable/HelpText";
import TooltipIcone from "src/components/Shareable/TooltipIcone";

/**
 * @typedef {Object} SelectProps
 * @property {string} [className]
 * @property {string} [labelClassName]
 * @property {boolean} [disabled]
 * @property {string} [helpText]
 * @property {Object} [input]
 * @property {string} [label]
 * @property {Object} [meta]
 * @property {string} [name]
 * @property {boolean} [naoDesabilitarPrimeiraOpcao]
 * @property {Function} [onChange]
 * @property {Array<{ nome?: string, uuid?: string, disable?: boolean, disabled?: boolean, selected?: boolean }>} [options]
 * @property {string} [tooltipText]
 * @property {string} [iconeTooltip]
 * @property {boolean} [required]
 * @property {number} [width]
 * @property {boolean} [usarDirty]
 * @property {Function} [onChangeEffect]
 * @property {string} [dataTestId]
 * @property {string} [id]
 */

/**
 * @param {SelectProps} props
 */
export const Select = (props) => {
  const {
    className,
    labelClassName,
    disabled,
    helpText,
    input,
    label,
    meta,
    name,
    naoDesabilitarPrimeiraOpcao,
    onChange,
    options,
    tooltipText,
    iconeTooltip,
    required,
    width,
    usarDirty,
    onChangeEffect,
    dataTestId,
    id,
  } = props;
  return (
    <div className="select" data-testid={dataTestId}>
      {label && [
        required && !disabled && (
          <span key={0} className="required-asterisk">
            *
          </span>
        ),
        <label
          key={1}
          htmlFor={id || name}
          className={`${labelClassName || "col-form-label"}`}
        >
          {label}
        </label>,
        tooltipText && (
          <TooltipIcone
            key={2}
            tooltipText={tooltipText}
            icone={iconeTooltip}
          />
        ),
      ]}
      <select
        {...input}
        className={`form-control ${className} ${
          meta &&
          (usarDirty ? meta.dirty || meta.touched : meta.touched) &&
          meta.error &&
          "invalid-field"
        }`}
        disabled={disabled}
        data-cy={label}
        required={required}
        onChange={(e) => {
          if (input) input.onChange(e);
          else onChange(e);

          if (onChangeEffect) onChangeEffect(e);
        }}
        name={name}
        id={id || name}
        style={width ? { width: width - 12 } : undefined}
      >
        {options &&
          options.length > 0 &&
          options.map((e, key) => {
            return (
              <option
                key={key}
                value={e.uuid}
                disabled={
                  e.disabled || (key === 0 && !naoDesabilitarPrimeiraOpcao)
                }
              >
                {e.nome}
              </option>
            );
          })}
      </select>
      <HelpText helpText={helpText} />
      <InputErroMensagem meta={meta} dirtyValidation={usarDirty} />
    </div>
  );
};

export default Select;
