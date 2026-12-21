import React from "react";
import { InputErroMensagem } from "src/components/Shareable/Input/InputErroMensagem";
import { HelpText } from "src/components/Shareable/HelpText";
import "../style.scss";

const encontrarProximoIndiceRegex = (mascara, inicio) => {
  for (let i = inicio; i < mascara.length; i += 1) {
    if (mascara[i] instanceof RegExp) {
      return i;
    }
  }
  return -1;
};

const existeCaractereCompativel = (texto, inicio, regex) => {
  for (let i = inicio; i < texto.length; i += 1) {
    if (regex.test(texto[i])) {
      return true;
    }
  }
  return false;
};

export const aplicarMascara = (valor, mask) => {
  if (valor === null || valor === undefined) {
    return "";
  }
  const textoBruto = String(valor);
  if (!textoBruto || !mask) {
    return textoBruto;
  }

  const mascaraResolvida = typeof mask === "function" ? mask(textoBruto) : mask;
  if (!Array.isArray(mascaraResolvida) || mascaraResolvida.length === 0) {
    return textoBruto;
  }

  let resultado = "";
  let indiceTexto = 0;

  for (let i = 0; i < mascaraResolvida.length; i += 1) {
    if (indiceTexto >= textoBruto.length) {
      break;
    }

    const token = mascaraResolvida[i];
    if (typeof token === "string") {
      if (textoBruto[indiceTexto] === token) {
        resultado += token;
        indiceTexto += 1;
      } else {
        const proximoRegexIdx = encontrarProximoIndiceRegex(
          mascaraResolvida,
          i + 1,
        );
        if (
          proximoRegexIdx !== -1 &&
          existeCaractereCompativel(
            textoBruto,
            indiceTexto,
            mascaraResolvida[proximoRegexIdx],
          )
        ) {
          resultado += token;
        } else {
          break;
        }
      }
      continue;
    }

    if (token instanceof RegExp) {
      while (
        indiceTexto < textoBruto.length &&
        !token.test(textoBruto[indiceTexto])
      ) {
        indiceTexto += 1;
      }
      if (indiceTexto < textoBruto.length) {
        resultado += textoBruto[indiceTexto];
        indiceTexto += 1;
      } else {
        break;
      }
    }
  }

  return resultado;
};

const MaskedInputText = ({
  name,
  id,
  input = {},
  label,
  required,
  helpText,
  meta,
  className = "",
  placeholder,
  mask,
  disabled,
  inputOnChange,
  dataTestId,
}) => {
  const valorFormatado = aplicarMascara(input.value ?? "", mask);

  const handleChange = (e) => {
    const novoValor = aplicarMascara(e.target.value, mask);
    e.target.value = novoValor;
    if (input.onChange) {
      input.onChange(e);
    }
    if (inputOnChange) {
      inputOnChange(e);
    }
  };

  return (
    <div className="input">
      {label && [
        required && (
          <span key={0} className="required-asterisk">
            *
          </span>
        ),
        <label key={1} htmlFor={name} className={`col-form-label`}>
          {label}
        </label>,
      ]}
      <input
        {...input}
        value={valorFormatado}
        name={name}
        id={id}
        data-testid={dataTestId}
        className={`form-control ${className} ${
          meta &&
          meta.touched &&
          (meta.error || meta.warning) &&
          "invalid-field"
        }`}
        required={required}
        placeholder={placeholder}
        disabled={disabled}
        onChange={handleChange}
      />
      <HelpText helpText={helpText} />
      <InputErroMensagem meta={meta} />
    </div>
  );
};

export default MaskedInputText;
