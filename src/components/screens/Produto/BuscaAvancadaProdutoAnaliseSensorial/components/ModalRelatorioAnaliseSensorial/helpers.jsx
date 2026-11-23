const TITULOS_FILTRO_UNICO = [
  {
    campo: "nome_produto",
    montarTitulo: (v) => `Veja os resultados para "${v}"`,
  },
  {
    campo: "nome_terceirizada",
    montarTitulo: (v) => `Veja os resultados para "${v}"`,
  },
  {
    campo: "nome_marca",
    montarTitulo: (v) => `Veja os resultados para "${v}"`,
  },
  {
    campo: "nome_fabricante",
    montarTitulo: (v) => `Veja os resultados para "${v}"`,
  },
  {
    campo: "data_analise_inicial",
    montarTitulo: (v) => `Veja os resultados a partir de "${v}":`,
  },
  {
    campo: "data_analise_final",
    montarTitulo: (v) => `Veja os resultados até "${v}"`,
  },
];

const getTituloFiltroUnico = (filtros) => {
  const encontrado = TITULOS_FILTRO_UNICO.find(({ campo }) =>
    Boolean(filtros[campo]),
  );
  return encontrado ? encontrado.montarTitulo(filtros[encontrado.campo]) : null;
};

export const getTituloRelatorio = (filtros) => {
  const qtde_filtros = Object.keys(filtros).length;

  if (qtde_filtros === 0 || qtde_filtros > 2)
    return "Veja os resultados para a busca:";

  if (qtde_filtros === 1) {
    const tituloUnico = getTituloFiltroUnico(filtros);
    if (tituloUnico) return tituloUnico;
  }

  if (filtros.data_analise_inicial && filtros.data_analise_final) {
    return `Veja os resultados para o período de ${filtros.data_analise_inicial} à ${filtros.data_analise_final}:`;
  }
  return "Veja os resultados para a busca:";
};
