import React from "react";
import { PainelPedidos } from ".";

/**
 * @typedef {Object} ContainerProps
 * @property {Object} [filtros]
 * @property {string} [filtros.diretoria_regional]
 * @property {string} [filtros.lote]
 */

/**
 * @param {ContainerProps} props
 */
const Container = ({ ...props }) => {
  const { filtros } = props;

  return (
    <PainelPedidos
      pedidosAutorizados={[]}
      pedidosReprovados={[]}
      filtrosProps={filtros}
    />
  );
};

export default Container;
