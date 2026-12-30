export const filtraPrioritarios = (pedidos) => {
  return pedidos.filter((pedido) => {
    return pedido.prioridade === "PRIORITARIO";
  });
};

export const filtraNoLimite = (pedidos) => {
  return pedidos.filter((pedido) => {
    return pedido.prioridade === "LIMITE";
  });
};

export const filtraRegular = (pedidos) => {
  return pedidos.filter((pedido) => {
    return pedido.prioridade === "REGULAR";
  });
};
