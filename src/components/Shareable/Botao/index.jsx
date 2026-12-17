import React, { useState } from "react";
import { Tooltip } from "antd";
import "./style.scss";

/**
 * @typedef {Object} BotaoProps
 * @property {string} [className]
 * @property {boolean} [disabled]
 * @property {Function} [onClick]
 * @property {string} [icon]
 * @property {string} [iconPosition]
 * @property {string} [iconId]
 * @property {string} [style]
 * @property {(string | React.ReactElement)} [texto]
 * @property {string} [titulo]
 * @property {string} [type]
 * @property {boolean} [exibirTooltip]
 * @property {string} [tooltipTitulo]
 * @property {string} [classTooltip]
 * @property {string} [dataTestId]
 * @property {string} [tooltipExterno]
 */

/**
 * @param {BotaoProps} props
 */
export const Botao = (props) => {
  const {
    accept,
    className,
    disabled,
    icon,
    iconPosition,
    iconId,
    onClick,
    style,
    titulo,
    texto,
    type,
    exibirTooltip,
    tooltipTitulo,
    classTooltip,
    tooltipExterno,
    tabindex,
    dataTestId,
  } = props;

  const [exibeMensagem, setExibeMensagem] = useState(false);

  const mostrarTooltip = () => {
    if (tooltipExterno || exibirTooltip) {
      setExibeMensagem(true);
    }
  };

  const esconderTooltip = () => {
    setExibeMensagem(false);
  };

  return (
    <button
      type={type}
      title={titulo}
      data-cy={texto}
      data-testid={dataTestId}
      className={`general-button ${style} ${className}`}
      onClick={onClick}
      onMouseOver={mostrarTooltip}
      onFocus={mostrarTooltip}
      onMouseOut={esconderTooltip}
      onBlur={esconderTooltip}
      disabled={disabled}
      accept={accept}
      tabIndex={tabindex}
    >
      {iconPosition !== "right" && icon && (
        <i id={iconId} className={`${icon} ${texto && "text-and-icon-left"}`} />
      )}
      <Tooltip
        open={exibeMensagem && tooltipExterno}
        title={tooltipExterno ? tooltipExterno : ""}
      >
        {texto}
      </Tooltip>
      {iconPosition === "right" && icon && (
        <i
          id={iconId}
          className={`${icon} ${texto && "text-and-icon-right"}`}
        />
      )}
      {exibirTooltip && (
        <Tooltip open={exibeMensagem} title={tooltipTitulo}>
          <i
            data-testid="icone-tooltip-info"
            className={`fas fa-info ${classTooltip}`}
          />
        </Tooltip>
      )}
    </button>
  );
};

export default Botao;
