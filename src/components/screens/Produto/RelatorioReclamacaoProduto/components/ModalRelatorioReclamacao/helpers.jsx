import moment from "moment";

const getConfigCabecarioFiltroComposto = (filtros) => {
  const camposNome = ["nome_produto", "nome_marca", "nome_fabricante"];
  for (const campo of camposNome) {
    if (filtros[campo]) {
      return {
        cabecario_tipo: "CABECARIO_POR_NOME",
        nome_busca: filtros[campo],
        titulo: `Veja os resultados para "${filtros[campo]}"`,
      };
    }
  }
  if (filtros.data_inicial_reclamacao) {
    return {
      cabecario_tipo: "CABECARIO_POR_DATA",
      data_final_reclamacao: moment().format("DD/MM/YYYY"),
      titulo: `Veja os resultados a partir de "${filtros.data_inicial_reclamacao}":`,
    };
  }
  if (filtros.data_final_reclamacao) {
    return {
      cabecario_tipo: "CABECARIO_POR_DATA",
      titulo: `Veja os resultados até "${filtros.data_final_reclamacao}":`,
    };
  }
  return null;
};

export const getConfigCabecario = (filtros) => {
  const qtde_filtros = Object.keys(filtros).length;
  const qtde_filtro_status = filtros.status_reclamacao.length;

  if (qtde_filtros > 2 && qtde_filtro_status === 1) {
    return {
      cabecario_tipo: "CABECARIO_REDUZIDO",
      titulo: "Veja os resultados para a busca:",
    };
  }
  if (qtde_filtros === 1 && qtde_filtro_status === 1) {
    const status = retornaStatusFrontend(filtros.status_reclamacao[0]);
    return {
      cabecario_tipo: "CABECARIO_POR_STATUS",
      status_cabecario: status,
      titulo: `Veja os resultados para "${status}"`,
    };
  }
  if (qtde_filtros === 2 && qtde_filtro_status !== 1) {
    const configComposta = getConfigCabecarioFiltroComposto(filtros);
    if (configComposta) {
      return configComposta;
    }
  }

  if (filtros.data_inicial_reclamacao && filtros.data_final_reclamacao) {
    return {
      cabecario_tipo: "CABECARIO_POR_DATA",
      titulo: `Veja os resultados para o período de ${filtros.data_inicial_reclamacao} à ${filtros.data_final_reclamacao}:`,
    };
  }
  return {
    cabecario_tipo: "CABECARIO_REDUZIDO",
    titulo: "Veja os resultados para a busca:",
  };
};

const retornaStatusFrontend = (status) => {
  switch (status) {
    case "AGUARDANDO_AVALIACAO":
      return "Aguardando avaliação da CODAE";
    case "AGUARDANDO_RESPOSTA_TERCEIRIZADA":
      return "Aguardando resposta da terceirizada";
    case "RESPONDIDO_TERCEIRIZADA":
      return "Respondido pela terceirizada";
    case "CODAE_ACEITOU":
      return "CODAE aceitou";
    case "CODAE_RECUSOU":
      return "CODAE recusou";
    case "CODAE_RESPONDEU":
      return "CODAE respondeu";
    default:
      return "STATUS NÃO ENCONTRADO";
  }
};
