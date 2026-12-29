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

const processarTokenTexto = (
  token,
  mascara,
  indiceToken,
  texto,
  indiceTexto,
) => {
  if (texto[indiceTexto] === token) {
    return { caractere: token, indiceTexto: indiceTexto + 1 };
  }
  const proximoRegexIdx = encontrarProximoIndiceRegex(mascara, indiceToken + 1);
  if (
    proximoRegexIdx !== -1 &&
    existeCaractereCompativel(texto, indiceTexto, mascara[proximoRegexIdx])
  ) {
    return { caractere: token, indiceTexto };
  }
  return null;
};

const processarTokenRegex = (token, texto, indiceTexto) => {
  let indice = indiceTexto;
  while (indice < texto.length && !token.test(texto[indice])) {
    indice += 1;
  }
  if (indice < texto.length) {
    return { caractere: texto[indice], indiceTexto: indice + 1 };
  }
  return null;
};

const processarToken = (mascara, indiceToken, texto, indiceTexto) => {
  const token = mascara[indiceToken];
  if (typeof token === "string") {
    return processarTokenTexto(token, mascara, indiceToken, texto, indiceTexto);
  }
  if (token instanceof RegExp) {
    return processarTokenRegex(token, texto, indiceTexto);
  }
  return { caractere: "", indiceTexto };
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

    const passo = processarToken(mascaraResolvida, i, textoBruto, indiceTexto);
    if (!passo) {
      break;
    }
    resultado += passo.caractere;
    indiceTexto = passo.indiceTexto;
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
