import React from "react";
import { FiltrosPainelPedidos, PainelPedidos } from ".";

interface ContainerProps {
  filtros?: FiltrosPainelPedidos;
}

const Container = ({ ...props }: ContainerProps) => {
  const { filtros } = props;

  return <PainelPedidos filtrosProps={filtros} />;
};

export default Container;
